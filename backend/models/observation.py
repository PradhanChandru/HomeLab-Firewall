import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from backend.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class DeviceObservationModel(Base):
    __tablename__ = "device_observations"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, default=generate_uuid)
    device_id = Column(String(36), ForeignKey("devices.id"), nullable=False)
    scan_id = Column(String(36), nullable=True)
    timestamp = Column(DateTime, default=datetime.now)
    discovery_source = Column(String(50), nullable=False)
    ip_address = Column(String(45), nullable=False)
    mac_address = Column(String(17), nullable=False)
    evidence_details = Column(Text, nullable=True)

    device = relationship("backend.models.device.DeviceModel", back_populates="observations")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "device_id": self.device_id,
            "scan_id": self.scan_id,
            "timestamp": self.timestamp.strftime("%Y-%m-%d %H:%M:%S") if self.timestamp else None,
            "discovery_source": self.discovery_source,
            "ip_address": self.ip_address,
            "mac_address": self.mac_address,
            "evidence_details": self.evidence_details
        }
