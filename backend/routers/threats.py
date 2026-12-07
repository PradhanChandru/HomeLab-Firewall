import csv
import io
import logging
from typing import List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db, ThreatAlertModel
from backend.models.alert import SecurityAlertModel
from backend.models.device import DeviceModel, DeviceObservationModel
from backend.services.threat_engine import ThreatDetectionEngine

logger = logging.getLogger("firewall-backend")

router = APIRouter(prefix="/api/threats", tags=["Threat Detection Engine"])

class ThreatAlertResponse(BaseModel):
    id: str
    timestamp: str
    attack_type: str
    rule_name: Optional[str] = None
    severity: str
    source_ip: str
    destination_ip: str
    target_ip: Optional[str] = None
    vector: Optional[str] = None
    payload_signature: str
    payload_sample: Optional[str] = None
    status: str
    mitigation_action: Optional[str] = None

@router.get("/metrics")
@router.get("/summary")
def get_threat_detection_summary(db: Session = Depends(get_db)):
    """Returns real-time threat summary metrics compiled directly from SQLite alerts."""
    return ThreatDetectionEngine.analyze_realtime_telemetry(db)

@router.get("/events")
def get_recent_threat_events(db: Session = Depends(get_db)):
    """Returns the stream of real threat events."""
    data = ThreatDetectionEngine.analyze_realtime_telemetry(db)
    return data["recent_threats"]

@router.get("/alerts")
@router.get("/analytics")
def get_analytics_alerts(db: Session = Depends(get_db)):
    """
    Returns real alerts and aggregated severity counts for Security Analytics charts.
    """
    alerts = db.query(SecurityAlertModel).order_by(SecurityAlertModel.timestamp.desc()).all()
    
    # Severity Distribution
    severity_counts = {
        "CRITICAL": sum(1 for a in alerts if a.severity == "CRITICAL"),
        "HIGH": sum(1 for a in alerts if a.severity == "HIGH"),
        "MEDIUM": sum(1 for a in alerts if a.severity == "MEDIUM"),
        "LOW": sum(1 for a in alerts if a.severity == "LOW"),
    }

    # Attack Signatures Breakdown
    signatures = {}
    for a in alerts:
        rule_key = a.rule_name or a.vector or "General Alert"
        signatures[rule_key] = signatures.get(rule_key, 0) + 1

    signature_list = [{"rule": k, "count": v} for k, v in signatures.items()]

    # Time Trend Breakdown (Last 1 Hour)
    one_hour_ago = datetime.now() - timedelta(hours=1)
    recent_alerts = db.query(SecurityAlertModel).filter(SecurityAlertModel.timestamp >= one_hour_ago).all()
    
    trend_buckets = {}
    for a in recent_alerts:
        if a.timestamp and isinstance(a.timestamp, datetime):
            minute_key = a.timestamp.strftime("%I:%M %p")
        else:
            minute_key = str(a.timestamp or datetime.now().strftime("%I:%M %p"))
        trend_buckets[minute_key] = trend_buckets.get(minute_key, 0) + 1

    trend_list = [{"time": k, "events": v} for k, v in trend_buckets.items()]

    # Observation count from database
    try:
        total_observations = db.query(DeviceObservationModel).count()
    except Exception:
        total_observations = 0

    return {
        "total_alerts": len(alerts),
        "total_observations": total_observations,
        "severity_distribution": severity_counts,
        "attack_signatures": signature_list,
        "event_trends": trend_list,
        "raw_alerts": [
            {
                "id": a.id,
                "timestamp": a.timestamp.strftime("%Y-%m-%d %I:%M:%S %p") if isinstance(a.timestamp, datetime) else str(a.timestamp),
                "rule_name": a.rule_name,
                "attack_type": a.rule_name or a.vector or "General Threat",
                "severity": a.severity,
                "source_ip": a.source_ip,
                "target_ip": a.target_ip,
                "destination_ip": a.target_ip,
                "vector": a.vector,
                "payload_sample": a.payload_sample or "N/A",
                "payload_signature": a.payload_sample or "N/A",
                "status": a.status,
                "mitigation_action": a.mitigation_action or "Inspect Packet Stream"
            }
            for a in alerts[:50]
        ]
    }

get_threat_alerts = get_analytics_alerts

@router.get("/export-csv")
def export_security_alerts_csv(db: Session = Depends(get_db)):
    """Exports all real security alert records as a downloadable CSV file."""
    alerts = db.query(SecurityAlertModel).order_by(SecurityAlertModel.timestamp.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Alert ID", "Timestamp", "Rule Name", "Severity", "Source IP", "Target IP", "Vector", "Status"])

    for a in alerts:
        timestamp_str = (
            a.timestamp.strftime("%Y-%m-%d %H:%M:%S")
            if a.timestamp and isinstance(a.timestamp, datetime)
            else str(a.timestamp or "")
        )
        writer.writerow([
            a.id,
            timestamp_str,
            a.rule_name,
            a.severity,
            a.source_ip,
            a.target_ip,
            a.vector,
            a.status
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=Homelab_SOC_Security_Report.csv"}
    )

class EvaluateThreatRequest(BaseModel):
    source_ip: str
    target_ip: str
    payload: str
    protocol: Optional[str] = "TCP"

@router.post("/evaluate")
async def evaluate_threat_signature(req: EvaluateThreatRequest, db: Session = Depends(get_db)):
    """
    Evaluates raw payload against threat signatures, stores security alert,
    updates device confidence score, and broadcasts THREAT_DETECTED over WebSockets.
    """
    try:
        from backend.main import ws_manager
    except ImportError:
        try:
            from main import ws_manager
        except ImportError:
            ws_manager = None

    now = datetime.now()
    payload_str = req.payload.lower()
    matched_rule = None
    severity = "LOW"
    vector = "ANOMALY"
    mitigation = "Log Socket Packet"

    if any(k in payload_str for k in ["union select", "or 1=1", "--", "drop table", "information_schema"]):
        matched_rule = "SQL Injection Pattern Detected (A03:2021)"
        severity = "CRITICAL"
        vector = "SQLI"
        mitigation = "Parameterized Query Enforcement & WAF Drop"
    elif any(k in payload_str for k in ["<script>", "alert(", "onerror=", "javascript:", "document.cookie"]):
        matched_rule = "Reflected Cross-Site Scripting (XSS)"
        severity = "HIGH"
        vector = "XSS"
        mitigation = "Sanitize Input & Apply CSP Header"
    elif any(k in payload_str for k in ["syn_ack_sweep", "port_scan", "nmap", "masscan"]):
        matched_rule = "Rapid TCP Port Scanning Sweep"
        severity = "MEDIUM"
        vector = "PORT_SCAN"
        mitigation = "Rate Limit Source IP & Temporary Blacklist"
    elif any(k in payload_str for k in ["failed_auth", "invalid password", "brute_force"]):
        matched_rule = "High-Frequency Authentication Failure"
        severity = "HIGH"
        vector = "BRUTE_FORCE"
        mitigation = "IP Lockout Policy & MFA Challenge"

    if not matched_rule:
        return {"status": "BENIGN", "message": "No known threat signature detected."}

    # Store in database
    alert = SecurityAlertModel(
        timestamp=now,
        rule_name=matched_rule,
        severity=severity,
        source_ip=req.source_ip,
        target_ip=req.target_ip,
        vector=vector,
        payload_sample=req.payload[:250],
        status="UNTRIAGED",
        mitigation_action=mitigation
    )
    db.add(alert)

    # Penalize device confidence score
    target_device = db.query(DeviceModel).filter(DeviceModel.ip_address == req.target_ip).first()
    if target_device:
        target_device.confidence_score = max(0.1, round((target_device.confidence_score or 1.0) - 0.2, 2))
        obs = DeviceObservationModel(
            device_id=target_device.id,
            timestamp=now,
            discovery_source="THREAT_ENGINE",
            ip_address=req.target_ip,
            mac_address=target_device.mac_address,
            evidence_details=f"Threat Detected [{vector}]: {req.payload[:80]}"
        )
        db.add(obs)

    db.commit()
    db.refresh(alert)

    # Broadcast THREAT_DETECTED WebSocket event
    event = {
        "type": "THREAT_DETECTED",
        "data": {
            "id": alert.id,
            "timestamp": now.strftime("%Y-%m-%d %I:%M:%S %p"),
            "rule_name": alert.rule_name,
            "severity": alert.severity,
            "source_ip": alert.source_ip,
            "target_ip": alert.target_ip,
            "vector": alert.vector,
            "payload_sample": alert.payload_sample,
            "status": alert.status,
            "mitigation_action": alert.mitigation_action
        }
    }
    if ws_manager:
        await ws_manager.broadcast(event)

    return {
        "status": "THREAT_DETECTED",
        "alert_id": alert.id,
        "rule_name": matched_rule,
        "severity": severity,
        "vector": vector,
        "target_ip": req.target_ip
    }
