import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship

from backend.database import Base
from backend.models.observation import DeviceObservationModel

def generate_uuid() -> str:
    return str(uuid.uuid4())

class DeviceModel(Base):
    __tablename__ = "devices"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, default=generate_uuid)
    mac = Column(String(17), nullable=True)
    ip = Column(String(45), nullable=True)
    hostname = Column(String(255), default="Unknown-Host")
    ip_address = Column(String(45), nullable=False, index=True)
    mac_address = Column(String(17), nullable=False, unique=True, index=True)
    vendor = Column(String(255), default="Unknown Vendor")
    device_type = Column(String(50), default="Generic Network Device")

    # Network Fingerprint & Context Fields
    network_fingerprint = Column(String(64), nullable=False, index=True)
    ssid = Column(String(255), nullable=False)
    subnet_cidr = Column(String(45), nullable=False)

    # Timestamps & Discovery Auditing
    first_seen_at = Column(DateTime, default=datetime.now)
    last_observed_at = Column(DateTime, default=datetime.now)
    last_verified_online_at = Column(DateTime, nullable=True)
    last_scan_seen_at = Column(DateTime, nullable=True)
    last_scan_id = Column(String(36), nullable=True)
    last_discovery_source = Column(String(50), default="INITIAL_DISCOVERY")

    # Status Values: ONLINE, RECENTLY_SEEN, OFFLINE, HISTORICAL, UNKNOWN, BLOCKED
    status = Column(String(30), default="UNKNOWN", index=True)
    status_reason = Column(Text, default="Initial record creation")
    status_updated_at = Column(DateTime, default=datetime.now)
    missed_scan_count = Column(Integer, default=0)
    confidence_score = Column(Float, default=0.5)

    is_current_host = Column(Boolean, default=False)
    is_gateway = Column(Boolean, default=False)

    observations = relationship(DeviceObservationModel, back_populates="device", cascade="all, delete-orphan")

    def __init__(self, **kwargs):
        if "mac_address" in kwargs and "mac" not in kwargs:
            kwargs["mac"] = kwargs["mac_address"]
        elif "mac" in kwargs and "mac_address" not in kwargs:
            kwargs["mac_address"] = kwargs["mac"]
        if "ip_address" in kwargs and "ip" not in kwargs:
            kwargs["ip"] = kwargs["ip_address"]
        elif "ip" in kwargs and "ip_address" not in kwargs:
            kwargs["ip_address"] = kwargs["ip"]
        super().__init__(**kwargs)

    @property
    def is_blocked(self) -> bool:
        return self.status == "BLOCKED"

    @is_blocked.setter
    def is_blocked(self, val: bool):
        if val:
            self.status = "BLOCKED"
            self.status_reason = "Device blocked by administrator policy"
        elif self.status == "BLOCKED":
            self.status = "OFFLINE"
            self.status_reason = "Device unblocked; awaiting verification"

    def to_dict(self) -> dict:
        f_seen = self.first_seen_at or datetime.now()
        l_obs = self.last_observed_at or datetime.now()
        first_s = f_seen.strftime("%Y-%m-%d %I:%M:%S %p") if isinstance(f_seen, datetime) else str(f_seen)
        last_s = l_obs.strftime("%Y-%m-%d %I:%M:%S %p") if isinstance(l_obs, datetime) else str(l_obs)
        last_verif_s = (
            self.last_verified_online_at.strftime("%Y-%m-%d %I:%M:%S %p")
            if self.last_verified_online_at else None
        )
        last_scan_s = (
            self.last_scan_seen_at.strftime("%Y-%m-%d %I:%M:%S %p")
            if self.last_scan_seen_at else None
        )
        status_upd_s = (
            self.status_updated_at.strftime("%Y-%m-%d %I:%M:%S %p")
            if self.status_updated_at else None
        )

        return {
            "id": self.id or self.mac_address,
            "hostname": self.hostname or "Unknown-Host",
            "ip_address": self.ip_address,
            "mac_address": self.mac_address,
            "ip": self.ip_address,
            "mac": self.mac_address,
            "vendor": self.vendor or "Unknown Vendor",
            "device_type": self.device_type or "Generic Network Device",
            "network_fingerprint": getattr(self, "network_fingerprint", "") or "",
            "ssid": getattr(self, "ssid", "") or "",
            "subnet_cidr": getattr(self, "subnet_cidr", "") or "",
            "status": self.status or "UNKNOWN",
            "status_reason": self.status_reason or "Initial record creation",
            "status_updated_at": status_upd_s,
            "first_seen_at": first_s,
            "last_observed_at": last_s,
            "last_seen_at": last_s,
            "last_verified_online_at": last_verif_s,
            "last_verified": last_verif_s or last_s,
            "last_scan_seen_at": last_scan_s,
            "last_scan_id": self.last_scan_id or "",
            "last_discovery_source": self.last_discovery_source or "INITIAL_DISCOVERY",
            "discovery_source": self.last_discovery_source or "INITIAL_DISCOVERY",
            "missed_scan_count": self.missed_scan_count or 0,
            "confidence_score": round(self.confidence_score or 0.5, 2),
            "is_current_host": bool(self.is_current_host),
            "is_gateway": bool(self.is_gateway),
            "is_blocked": bool(self.status == "BLOCKED"),
            "risk_level": "High" if self.status == "BLOCKED" else ("Normal" if (self.is_current_host or self.is_gateway) else "Low"),
            "risk_score": 80 if self.status == "BLOCKED" else 0
        }


class ScanLogModel(Base):
    __tablename__ = "scan_logs"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, default=generate_uuid)
    scan_id = Column(String(36), unique=True, index=True, default=generate_uuid)
    network_fingerprint = Column(String(64), nullable=False, index=True)
    started_at = Column(DateTime, default=datetime.now)
    completed_at = Column(DateTime, nullable=True)
    subnet_scanned = Column(String(45), nullable=False)
    interface_used = Column(String(255), nullable=False)
    status = Column(String(20), default="RUNNING")  # QUEUED, RUNNING, COMPLETED, FAILED, CANCELLED
    discovered_count = Column(Integer, default=0)
    verified_count = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    duration_seconds = Column(Float, default=0.0)

    def to_dict(self) -> dict:
        started_s = self.started_at.strftime("%Y-%m-%d %I:%M:%S %p") if self.started_at else None
        completed_s = self.completed_at.strftime("%Y-%m-%d %I:%M:%S %p") if self.completed_at else None
        return {
            "id": self.id,
            "scan_id": self.scan_id,
            "network_fingerprint": getattr(self, "network_fingerprint", "") or "",
            "started_at": started_s,
            "completed_at": completed_s,
            "subnet_scanned": self.subnet_scanned,
            "interface_used": self.interface_used,
            "status": self.status,
            "discovered_count": self.discovered_count,
            "verified_count": self.verified_count,
            "error_message": self.error_message,
            "duration_seconds": self.duration_seconds
        }


# Fully qualify bidirectional relationship with explicit class reference
DeviceObservationModel.device = relationship(DeviceModel, back_populates="observations")

__all__ = ["DeviceModel", "ScanLogModel", "DeviceObservationModel"]
