import os
import sqlite3
from datetime import datetime
from sqlalchemy import create_engine, Column, String, Integer, DateTime, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

import sys

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(CURRENT_DIR)
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

DB_PATH = os.path.join(CURRENT_DIR, "homelab_soc.db")
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DB_PATH}")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Ensure single shared module instance in sys.modules to prevent dual-import DeclarativeBase conflicts
if "backend.database" not in sys.modules:
    sys.modules["backend.database"] = sys.modules[__name__]
if "database" not in sys.modules:
    sys.modules["database"] = sys.modules[__name__]


class ScanJobModel(Base):
    __tablename__ = "scan_jobs"

    id = Column(String, primary_key=True, index=True)
    status = Column(String, default="PENDING")        # PENDING, RUNNING, COMPLETED, FAILED
    progress = Column(Integer, default=0)             # 0 to 100
    target_subnet = Column(String)
    devices_found = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    def to_dict(self):
        started_s = self.started_at.strftime("%Y-%m-%d %H:%M:%S") if self.started_at else None
        completed_s = self.completed_at.strftime("%Y-%m-%d %H:%M:%S") if self.completed_at else None
        return {
            "id": self.id,
            "status": self.status,
            "progress": self.progress,
            "target_subnet": self.target_subnet,
            "devices_found": self.devices_found,
            "error_message": self.error_message,
            "started_at": started_s,
            "completed_at": completed_s
        }

class ThreatAlertModel(Base):
    __tablename__ = "threat_alerts"

    id = Column(String, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    attack_type = Column(String)
    severity = Column(String)
    source_ip = Column(String)
    destination_ip = Column(String)
    payload_signature = Column(String)
    status = Column(String, default="ACTIVE")

    def to_dict(self):
        return {
            "id": self.id,
            "timestamp": self.timestamp.strftime("%Y-%m-%d %H:%M:%S") if self.timestamp else "N/A",
            "attack_type": self.attack_type,
            "severity": self.severity,
            "source_ip": self.source_ip,
            "destination_ip": self.destination_ip,
            "payload_signature": self.payload_signature,
            "status": self.status
        }

def migrate_db():
    """Ensure SQLite table schema contains all newly declared columns for DeviceModel and ScanJobModel."""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Check existing columns in devices table
        cursor.execute("PRAGMA table_info(devices);")
        columns = [row[1] for row in cursor.fetchall()]
        
        new_columns = {
            "id": "TEXT",
            "ip_address": "TEXT",
            "mac_address": "TEXT",
            "network_fingerprint": "TEXT DEFAULT ''",
            "ssid": "TEXT DEFAULT ''",
            "subnet_cidr": "TEXT DEFAULT ''",
            "last_observed_at": "DATETIME",
            "status_updated_at": "DATETIME",
            "confidence_score": "FLOAT DEFAULT 0.5",
            "last_discovery_source": "TEXT DEFAULT 'INITIAL_DISCOVERY'",
            "first_seen_at": "DATETIME",
            "last_seen_at": "DATETIME",
            "last_scan_seen_at": "DATETIME",
            "last_verified_online_at": "DATETIME",
            "last_scan_id": "TEXT",
            "missed_scan_count": "INTEGER DEFAULT 0",
            "status_reason": "TEXT DEFAULT 'Initial record creation'",
            "related_alerts_count": "INTEGER DEFAULT 0",
            "first_seen": "DATETIME",
            "last_seen": "DATETIME",
            "risk_level": "TEXT DEFAULT 'Normal'",
            "notes": "TEXT DEFAULT ''",
            "open_ports": "TEXT DEFAULT '[]'",
            "is_blocked": "INTEGER DEFAULT 0",
            "is_current_host": "INTEGER DEFAULT 0",
            "is_gateway": "INTEGER DEFAULT 0"
        }
        
        for col, col_type in new_columns.items():
            if col not in columns and len(columns) > 0:
                try:
                    cursor.execute(f"ALTER TABLE devices ADD COLUMN {col} {col_type};")
                except Exception:
                    pass

        # Check existing columns in scan_logs table
        try:
            cursor.execute("PRAGMA table_info(scan_logs);")
            scan_columns = [row[1] for row in cursor.fetchall()]
            if "network_fingerprint" not in scan_columns and len(scan_columns) > 0:
                cursor.execute("ALTER TABLE scan_logs ADD COLUMN network_fingerprint TEXT DEFAULT '';")
        except Exception:
            pass
                    
        # Populate first_seen_at / last_seen_at from existing first_seen / last_seen if null
        try:
            cursor.execute("UPDATE devices SET id = mac WHERE (id IS NULL OR id = '') AND mac IS NOT NULL;")
            cursor.execute("UPDATE devices SET mac_address = mac WHERE (mac_address IS NULL OR mac_address = '') AND mac IS NOT NULL;")
            cursor.execute("UPDATE devices SET ip_address = ip WHERE (ip_address IS NULL OR ip_address = '') AND ip IS NOT NULL;")
            cursor.execute("UPDATE devices SET last_observed_at = last_seen_at WHERE last_observed_at IS NULL AND last_seen_at IS NOT NULL;")
            cursor.execute("UPDATE devices SET status_updated_at = last_seen_at WHERE status_updated_at IS NULL AND last_seen_at IS NOT NULL;")
            cursor.execute("UPDATE devices SET first_seen_at = first_seen WHERE first_seen_at IS NULL AND first_seen IS NOT NULL;")
            cursor.execute("UPDATE devices SET last_seen_at = last_seen WHERE last_seen_at IS NULL AND last_seen IS NOT NULL;")
            # Sanitize legacy open_ports string format to valid JSON
            cursor.execute("UPDATE devices SET open_ports = '[]' WHERE open_ports = '' OR open_ports IS NULL OR open_ports NOT LIKE '[%';")
        except Exception:
            pass

        conn.commit()
        conn.close()
    except Exception:
        pass

# Centralize Base Model Registration: import all models before creating database sessions or engine bindings
from backend.models.device import DeviceModel, ScanLogModel
from backend.models.observation import DeviceObservationModel
from backend.models.alert import SecurityAlertModel

__all__ = [
    "Base",
    "engine",
    "SessionLocal",
    "get_db",
    "ScanJobModel",
    "ThreatAlertModel",
    "DeviceModel",
    "ScanLogModel",
    "DeviceObservationModel",
    "SecurityAlertModel",
]

# Initialize schema tables and apply automated schema migrations
Base.metadata.create_all(bind=engine)
migrate_db()

def get_db():
    """Dependency helper to yield database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
