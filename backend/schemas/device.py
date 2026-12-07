from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class DeviceBase(BaseModel):
    hostname: Optional[str] = "Unknown-Host"
    ip_address: str
    mac_address: str
    vendor: Optional[str] = "Unknown Vendor"
    device_type: Optional[str] = "Generic Network Device"
    network_fingerprint: Optional[str] = ""
    ssid: Optional[str] = ""
    subnet_cidr: Optional[str] = ""
    status: Optional[str] = "UNKNOWN"
    status_reason: Optional[str] = "Initial record creation"
    confidence_score: Optional[float] = 0.5
    is_current_host: Optional[bool] = False
    is_gateway: Optional[bool] = False

class DeviceResponse(DeviceBase):
    id: str
    first_seen_at: datetime
    last_observed_at: datetime
    last_verified_online_at: Optional[datetime] = None
    last_scan_seen_at: Optional[datetime] = None
    last_scan_id: Optional[str] = None
    last_discovery_source: Optional[str] = "INITIAL_DISCOVERY"
    status_updated_at: Optional[datetime] = None
    missed_scan_count: Optional[int] = 0

    class Config:
        from_attributes = True

class DeviceSummaryResponse(BaseModel):
    total_inventory: int
    verified_online: int
    recently_seen: int
    offline: int
    historical: int
    unknown: int
    high_risk_flagged: int
    last_completed_scan_at: Optional[str] = None
    active_ssid: str
    active_subnet: str

class ScanStatusResponse(BaseModel):
    scan_id: str
    network_fingerprint: Optional[str] = ""
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    subnet_scanned: str
    interface_used: str
    discovered_count: int
    verified_count: int
    duration_seconds: float
    error_message: Optional[str] = None

    class Config:
        from_attributes = True

class NetworkInterfaceDetails(BaseModel):
    ssid: str
    interface_name: str
    interface_index: int
    ip_address: str
    subnet_cidr: str
    gateway_ip: str
    dns_servers: List[str]
    mac_address: str
    network_fingerprint: str
    is_rfc1918_private: bool

class DeviceObservationResponse(BaseModel):
    id: str
    device_id: str
    scan_id: Optional[str] = None
    timestamp: datetime
    discovery_source: str
    ip_address: str
    mac_address: str
    evidence_details: Optional[str] = None

    class Config:
        from_attributes = True
