import logging
from datetime import datetime
from sqlalchemy.orm import Session

from backend.models.device import DeviceModel, ScanLogModel, DeviceObservationModel
from backend.config import settings

logger = logging.getLogger("firewall-backend")

class DeviceReconciler:
    @staticmethod
    def process_scan_results(
        db: Session,
        scan_id: str,
        net_info: dict,
        verified_hosts: list
    ) -> ScanLogModel:
        """
        Reconciles live discovered hosts against the active network fingerprint.
        - Responding devices are marked ONLINE with fresh local timestamps.
        - Missing devices on the active network enter RECENTLY_SEEN or OFFLINE state.
        - Devices from previous networks are isolated as HISTORICAL records.
        """
        now = datetime.now()
        fingerprint = net_info["network_fingerprint"]
        
        scan_log = db.query(ScanLogModel).filter(ScanLogModel.scan_id == scan_id).first()
        if not scan_log:
            scan_log = ScanLogModel(
                scan_id=scan_id,
                network_fingerprint=fingerprint,
                subnet_scanned=net_info["subnet_cidr"],
                interface_used=net_info["interface_name"],
                started_at=now
            )
            db.add(scan_log)

        verified_mac_set = set()

        # 1. Update/Create records for hosts responding in this live scan
        for host in verified_hosts:
            mac = host["mac_address"].upper()
            ip = host["ip_address"]
            verified_mac_set.add(mac)

            device = db.query(DeviceModel).filter(
                (DeviceModel.mac_address == mac) | (DeviceModel.id == mac)
            ).first()
            if not device:
                device = DeviceModel(
                    mac_address=mac,
                    ip_address=ip,
                    hostname=host.get("hostname", f"Host-{ip.split('.')[-1]}"),
                    vendor=host.get("vendor", "Generic Network Device"),
                    device_type=host.get("device_type", "Network Endpoint"),
                    network_fingerprint=fingerprint,
                    ssid=net_info["ssid"],
                    subnet_cidr=net_info["subnet_cidr"],
                    first_seen_at=now,
                    is_current_host=(ip == net_info.get("ip_address")),
                    is_gateway=(ip == net_info.get("gateway_ip") or ip.endswith(".1"))
                )
                db.add(device)
                db.flush()

            device.ip_address = ip
            if host.get("hostname"):
                device.hostname = host["hostname"]
            if host.get("vendor"):
                device.vendor = host["vendor"]
            if host.get("device_type"):
                device.device_type = host["device_type"]

            device.network_fingerprint = fingerprint
            device.ssid = net_info["ssid"]
            device.subnet_cidr = net_info["subnet_cidr"]
            device.last_observed_at = now
            device.last_verified_online_at = now
            device.last_scan_seen_at = now
            device.last_scan_id = scan_id
            device.last_discovery_source = host.get("discovery_source", "ACTIVE_SCAN")
            
            if getattr(device, "status", None) != "BLOCKED":
                device.status = "ONLINE"
                device.status_reason = f"Verified by active Layer-2 ARP reply at {now.strftime('%I:%M:%S %p')}"
            
            device.status_updated_at = now
            device.missed_scan_count = 0
            device.confidence_score = 1.0

            obs = DeviceObservationModel(
                device_id=device.id,
                scan_id=scan_id,
                timestamp=now,
                discovery_source="ACTIVE_SCAN",
                ip_address=ip,
                mac_address=mac,
                evidence_details="Direct ARP reply received during active scan"
            )
            db.add(obs)

        # 2. Process unobserved devices on the ACTIVE network fingerprint
        active_net_devices = db.query(DeviceModel).filter(DeviceModel.network_fingerprint == fingerprint).all()
        for device in active_net_devices:
            if device.mac_address.upper() not in verified_mac_set and device.status != "BLOCKED":
                device.missed_scan_count = (device.missed_scan_count or 0) + 1
                
                seconds_since = (now - device.last_verified_online_at).total_seconds() if device.last_verified_online_at else 9999
                grace_seconds = getattr(settings, "DEVICE_RECENTLY_SEEN_GRACE_SECONDS", 300)

                if seconds_since <= grace_seconds:
                    device.status = "RECENTLY_SEEN"
                    mins_left = round((grace_seconds - seconds_since) / 60, 1)
                    device.status_reason = f"Unresponsive in latest scan; within {mins_left}-min grace period"
                    device.confidence_score = 0.6
                else:
                    device.status = "OFFLINE"
                    mins_off = round(seconds_since / 60, 1)
                    device.status_reason = f"Not observed in active scans for {mins_off} minutes"
                    device.confidence_score = 0.1

                device.status_updated_at = now

        # 3. Archive devices belonging to previous network fingerprints as HISTORICAL
        previous_net_devices = db.query(DeviceModel).filter(DeviceModel.network_fingerprint != fingerprint).all()
        for device in previous_net_devices:
            if device.status in ["ONLINE", "RECENTLY_SEEN"]:
                device.status = "HISTORICAL"
                device.status_reason = f"Belongs to previous Wi-Fi connection ({getattr(device, 'ssid', 'Unknown')})"
                device.status_updated_at = now

        scan_log.status = "COMPLETED"
        scan_log.completed_at = now
        scan_log.discovered_count = len(active_net_devices)
        scan_log.verified_count = len(verified_mac_set)
        scan_log.duration_seconds = round((now - scan_log.started_at).total_seconds(), 2)

        db.commit()
        return scan_log

    @staticmethod
    def run_background_status_decay(db: Session):
        """
        Background worker task to continuously decay stale device statuses based on time elapsed.
        Transitions ONLINE devices without traffic to RECENTLY_SEEN, and RECENTLY_SEEN to OFFLINE.
        """
        now = datetime.now()
        devices = db.query(DeviceModel).filter(DeviceModel.status.in_(["ONLINE", "RECENTLY_SEEN"])).all()
        traffic_window = getattr(settings, "DEVICE_TRAFFIC_ONLINE_WINDOW_SECONDS", 120)
        offline_after = getattr(settings, "DEVICE_OFFLINE_AFTER_SECONDS", 900)

        for device in devices:
            ref_time = device.last_verified_online_at or device.last_observed_at
            if ref_time:
                seconds_since = (now - ref_time).total_seconds()
                
                if device.status == "ONLINE" and seconds_since > traffic_window:
                    device.status = "RECENTLY_SEEN"
                    device.status_reason = f"No active traffic seen for {round(seconds_since)}s; entering grace period"
                    device.status_updated_at = now

                if seconds_since > offline_after:
                    device.status = "OFFLINE"
                    device.status_reason = f"Not observed for {round(seconds_since / 60)} minutes"
                    device.status_updated_at = now

        db.commit()
