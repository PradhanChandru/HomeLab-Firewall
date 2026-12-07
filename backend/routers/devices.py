import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.device import DeviceModel, ScanLogModel, DeviceObservationModel
from backend.schemas.device import (
    DeviceResponse, DeviceSummaryResponse, ScanStatusResponse, DeviceObservationResponse
)
from backend.services.network_discovery import NetworkInterfaceManager, Layer2ArpScanner
from backend.services.device_reconciler import DeviceReconciler

router = APIRouter(prefix="/api/devices", tags=["Device Inventory"])

@router.get("", response_model=List[DeviceResponse])
def get_device_inventory(network: str = Query("current"), db: Session = Depends(get_db)):
    """
    Returns devices. When network='current', filters strictly by the 
    SHA256 fingerprint of the active connected Wi-Fi interface.
    """
    net_info = NetworkInterfaceManager.get_active_wifi_details()
    if not net_info:
        return []

    if network == "current":
        return (
            db.query(DeviceModel)
            .filter(DeviceModel.network_fingerprint == net_info["network_fingerprint"])
            .order_by(DeviceModel.last_observed_at.desc())
            .all()
        )
    return db.query(DeviceModel).order_by(DeviceModel.last_observed_at.desc()).all()

@router.get("/summary", response_model=DeviceSummaryResponse)
def get_inventory_summary(network: str = Query("current"), db: Session = Depends(get_db)):
    net_info = NetworkInterfaceManager.get_active_wifi_details()
    active_ssid = net_info["ssid"] if net_info else "Disconnected"
    active_subnet = net_info["subnet_cidr"] if net_info else "None"
    fingerprint = net_info["network_fingerprint"] if net_info else ""

    if network == "current" and fingerprint:
        devices = db.query(DeviceModel).filter(DeviceModel.network_fingerprint == fingerprint).all()
    else:
        devices = db.query(DeviceModel).all()

    last_scan = db.query(ScanLogModel).filter(ScanLogModel.status == "COMPLETED").order_by(ScanLogModel.completed_at.desc()).first()
    last_scan_str = last_scan.completed_at.strftime("%Y-%m-%d %I:%M:%S %p") if last_scan and last_scan.completed_at else "Never"

    return {
        "total_inventory": len(devices),
        "verified_online": sum(1 for d in devices if d.status == "ONLINE"),
        "recently_seen": sum(1 for d in devices if d.status == "RECENTLY_SEEN"),
        "offline": sum(1 for d in devices if d.status == "OFFLINE"),
        "historical": sum(1 for d in devices if d.status == "HISTORICAL"),
        "unknown": sum(1 for d in devices if d.status == "UNKNOWN"),
        "high_risk_flagged": sum(1 for d in devices if d.status == "BLOCKED" or (d.confidence_score or 0.5) < 0.2),
        "last_completed_scan_at": last_scan_str,
        "active_ssid": active_ssid,
        "active_subnet": active_subnet
    }

@router.post("/scans", response_model=ScanStatusResponse)
def trigger_local_network_scan(db: Session = Depends(get_db)):
    net_info = NetworkInterfaceManager.get_active_wifi_details()
    if not net_info or not net_info["is_rfc1918_private"]:
        raise HTTPException(status_code=400, detail="Scan rejected: Active interface is not on a private RFC1918 subnet.")

    scan_id = str(uuid.uuid4())
    verified_hosts = Layer2ArpScanner.execute_subnet_scan(
        subnet_cidr=net_info["subnet_cidr"],
        active_ip=net_info["ip_address"],
        gateway_ip=net_info["gateway_ip"]
    )

    completed_log = DeviceReconciler.process_scan_results(
        db=db,
        scan_id=scan_id,
        net_info=net_info,
        verified_hosts=verified_hosts
    )

    return completed_log

# Alias for backward compatibility with frontend calling /api/devices/scan
@router.post("/scan", response_model=ScanStatusResponse, include_in_schema=False)
def trigger_local_network_scan_alias(db: Session = Depends(get_db)):
    return trigger_local_network_scan(db)

@router.get("/scans/{scan_id}", response_model=ScanStatusResponse)
def get_scan_status(scan_id: str, db: Session = Depends(get_db)):
    log = db.query(ScanLogModel).filter(ScanLogModel.scan_id == scan_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Scan record not found")
    return log

# Alias for backward compatibility with frontend calling /api/devices/scan-status
@router.get("/scan-status", response_model=ScanStatusResponse, include_in_schema=False)
def get_latest_scan_status_alias(db: Session = Depends(get_db)):
    latest_scan = db.query(ScanLogModel).order_by(ScanLogModel.started_at.desc()).first()
    if not latest_scan:
        raise HTTPException(status_code=404, detail="No scan logs found")
    return latest_scan

@router.get("/{device_id}", response_model=DeviceResponse)
def get_device_details(device_id: str, db: Session = Depends(get_db)):
    device = db.query(DeviceModel).filter(
        (DeviceModel.id == device_id) |
        (DeviceModel.mac_address == device_id.upper()) |
        (DeviceModel.ip_address == device_id)
    ).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device

@router.get("/{device_id}/observations", response_model=List[DeviceObservationResponse])
def get_device_observations(device_id: str, db: Session = Depends(get_db)):
    device = db.query(DeviceModel).filter(
        (DeviceModel.id == device_id) |
        (DeviceModel.mac_address == device_id.upper()) |
        (DeviceModel.ip_address == device_id)
    ).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    observations = (
        db.query(DeviceObservationModel)
        .filter(
            (DeviceObservationModel.device_id == device.id) |
            (DeviceObservationModel.mac_address == device.mac_address)
        )
        .order_by(DeviceObservationModel.timestamp.desc())
        .limit(100)
        .all()
    )
    return observations

@router.post("/{device_id}/toggle-block")
def toggle_device_block(device_id: str, db: Session = Depends(get_db)):
    device = db.query(DeviceModel).filter(
        (DeviceModel.id == device_id) |
        (DeviceModel.mac_address == device_id.upper()) |
        (DeviceModel.ip_address == device_id)
    ).first()
    if not device:
        raise HTTPException(status_code=404, detail=f"Device {device_id} not found in inventory.")

    if device.status == "BLOCKED":
        device.status = "OFFLINE"
        device.status_reason = "Device unblocked by administrator; awaiting next scan verification"
    else:
        device.status = "BLOCKED"
        device.status_reason = "Device blocked by administrator policy"
    
    device.status_updated_at = datetime.now()
    db.commit()
    db.refresh(device)
    return {
        "status": "SUCCESS",
        "message": f"Device {device.mac_address} {'blocked' if device.status == 'BLOCKED' else 'unblocked'} successfully.",
        "device": device.to_dict()
    }

@router.delete("/{mac}")
def delete_device(mac: str, db: Session = Depends(get_db)):
    device = db.query(DeviceModel).filter(
        (DeviceModel.mac_address == mac.upper()) | (DeviceModel.id == mac)
    ).first()
    if device:
        db.delete(device)
        db.commit()
        return {"status": "SUCCESS", "message": f"Device {mac} removed from inventory."}
    return {"status": "NOT_FOUND", "message": f"Device {mac} not found."}
