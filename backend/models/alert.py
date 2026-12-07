import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Text

from backend.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class SecurityAlertModel(Base):
    __tablename__ = "security_alerts"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, default=generate_uuid)
    timestamp = Column(DateTime, default=datetime.now, index=True)
    rule_name = Column(String(100), nullable=False)
    severity = Column(String(20), nullable=False)  # CRITICAL, HIGH, MEDIUM, LOW
    source_ip = Column(String(45), nullable=False)
    target_ip = Column(String(45), nullable=False)
    vector = Column(String(50), nullable=False)
    payload_sample = Column(Text, nullable=True)
    status = Column(String(20), default="UNTRIAGED")  # UNTRIAGED, INVESTIGATING, RESOLVED, DISMISSED
    mitigation_action = Column(String(255), nullable=True)

    def to_dict(self) -> dict:
        t_str = self.timestamp.strftime("%Y-%m-%d %I:%M:%S %p") if isinstance(self.timestamp, datetime) else str(self.timestamp)
        return {
            "id": self.id,
            "timestamp": t_str,
            "rule_name": self.rule_name,
            "severity": self.severity,
            "source_ip": self.source_ip,
            "target_ip": self.target_ip,
            "vector": self.vector,
            "payload_sample": self.payload_sample,
            "status": self.status,
            "mitigation_action": self.mitigation_action
        }
