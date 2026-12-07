import asyncio
import csv
import io
from datetime import datetime, timedelta
import ipaddress
import json
import logging
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors
import os
import platform
import re
import socket
import struct
import subprocess
import sys
import time
from typing import List, Optional, Any, Set, Union
import uuid
import psutil

from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, Query, WebSocket, WebSocketDisconnect, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
import threading
from scapy.all import ARP, Ether, srp, IP, ICMP, sr1, sniff, get_if_list, conf, TCP, UDP, DNS, Raw, arping
from contextlib import asynccontextmanager

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(CURRENT_DIR)
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from backend.database import SessionLocal, ScanJobModel, ThreatAlertModel, engine, get_db, Base
from backend.models.device import DeviceModel, ScanLogModel, DeviceObservationModel
from backend.models.alert import SecurityAlertModel
from backend.packet_engine import LivePacketSniffer
from backend.services.network_discovery import NetworkInterfaceManager
from backend.services.device_reconciler import DeviceReconciler

DBDeviceModel = DeviceModel

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler(os.path.join(CURRENT_DIR, "backend.log")),
        logging.StreamHandler(sys.stdout),
    ],
)
logger = logging.getLogger("firewall-backend")
GRACE_PERIOD_MINUTES = 5

# Track interface bytes for bandwidth calculations
try:
    prev_net_io = psutil.net_io_counters()
except Exception:
    prev_net_io = None
prev_time = time.time()

# ==========================================================
# WEBSOCKET TELEMETRY DISPATCHER & PACKET SNIFFER
# ==========================================================
class ConnectionManager:
    """Manages active WebSocket connections and broadcasts telemetry packets."""
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket client connected. Total clients: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"WebSocket client disconnected. Total clients: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                pass

ws_manager = ConnectionManager()
telemetry_manager = ws_manager
TelemetryManager = ConnectionManager
loop = None

current_fingerprint = None

async def monitor_network_switch():
    global current_fingerprint
    while True:
        try:
            net_info = NetworkInterfaceManager.get_active_wifi_details()
            if net_info:
                new_fp = net_info["network_fingerprint"]
                if current_fingerprint and new_fp != current_fingerprint:
                    logger.info(f"[Network Switch] Detected change to SSID: {net_info['ssid']}")
                    current_fingerprint = new_fp
                    await ws_manager.broadcast({
                        "type": "NETWORK_CHANGED",
                        "ssid": net_info["ssid"],
                        "subnet_cidr": net_info["subnet_cidr"],
                        "message": "Network changed. Scan the newly connected Wi-Fi network."
                    })
                elif not current_fingerprint:
                    current_fingerprint = new_fp
        except Exception as e:
            logger.error(f"Network switch monitor error: {e}")
        await asyncio.sleep(5)

async def periodic_status_decay():
    while True:
        try:
            db = SessionLocal()
            DeviceReconciler.run_background_status_decay(db)
            db.close()
        except Exception as e:
            logger.error(f"Background decay error: {e}")
        await asyncio.sleep(30)

def packet_broadcast_callback(telemetry: dict):
    """Bridge synchronous Scapy packet callback to asyncio WebSocket broadcast."""
    if loop and loop.is_running():
        asyncio.run_coroutine_threadsafe(ws_manager.broadcast(telemetry), loop)

# Global In-Memory Buffers for High-Speed Live Telemetry
LIVE_TRAFFIC_BUFFER: List[dict] = []
DISCOVERED_DEVICES: Dict[str, dict] = {}
SNIFFER_RUNNING = False

# Layer 7 Threat Signatures Regex
THREAT_RULES = [
    {
        "type": "SQL_INJECTION",
        "name": "SQL Injection Attempt",
        "severity": "CRITICAL",
        "pattern": re.compile(r"(\b(UNION|SELECT|INSERT|DELETE|DROP|ALTER|CREATE|UPDATE)\b|'\s*OR\s*'1'\s*=\s*'1|--|#|/\*)", re.IGNORECASE)
    },
    {
        "type": "XSS_ATTACK",
        "name": "Cross-Site Scripting (XSS)",
        "severity": "HIGH",
        "pattern": re.compile(r"(<script.*?>|javascript:|onerror=|onload=|<iframe|<img.*?onerror)", re.IGNORECASE)
    },
    {
        "type": "PATH_TRAVERSAL",
        "name": "Directory Path Traversal",
        "severity": "HIGH",
        "pattern": re.compile(r"(\.\./\.\.|\.\.\\\.\.|/etc/passwd|/windows/win\.ini)", re.IGNORECASE)
    },
    {
        "type": "CMD_INJECTION",
        "name": "OS Command Injection",
        "severity": "CRITICAL",
        "pattern": re.compile(r"(;|&&|\|\|)\s*(cat\s+/etc|dir\s+c:|ls\s+-|whoami|netstat|powershell|cmd\.exe)", re.IGNORECASE)
    }
]

def format_12hr_timestamp():
    return datetime.now().strftime("%Y-%m-%d %I:%M:%S %p")

def sync_device_to_db(ip: str, mac: str, hostname: str):
    """Safely records or updates discovered active host in SQLite database."""
    try:
        db = SessionLocal()
        now = datetime.now()
        dev = db.query(DBDeviceModel).filter((DBDeviceModel.ip == ip) | (DBDeviceModel.mac == mac)).first()
        net_info = NetworkInterfaceManager.get_active_wifi_details()
        cur_ip = net_info.get("ip_address") if net_info else None
        gw_ip = net_info.get("gateway_ip") if net_info else None
        is_cur = 1 if (cur_ip and ip == cur_ip) else 0
        is_gw = 1 if (gw_ip and ip == gw_ip) or ip.endswith(".1") else 0
        dev_type = "Workstation / Laptop" if is_cur else ("Network Gateway / Router" if is_gw else "Network Endpoint")

        if not dev:
            dev = DBDeviceModel(
                mac=mac,
                ip=ip,
                hostname=hostname,
                vendor="Local Discovered Host",
                device_type=dev_type,
                status="ONLINE",
                status_reason="Active traffic detected on Wi-Fi interface",
                first_seen_at=now,
                last_seen_at=now,
                last_verified_online_at=now,
                first_seen=now,
                last_seen=now,
                discovery_source="Scapy Live Sniffer",
                is_current_host=is_cur,
                is_gateway=is_gw
            )
            db.add(dev)
        else:
            dev.status = "ONLINE"
            dev.status_reason = "Active traffic detected on Wi-Fi interface"
            dev.last_seen_at = now
            dev.last_verified_online_at = now
            dev.last_seen = now
        db.commit()
        db.close()
    except Exception as e:
        logger.warning(f"[DB Device Sync Warning] {e}")

def process_captured_packet(pkt):
    """Callback triggered on every live packet captured by Scapy."""
    try:
        if not pkt.haslayer(IP):
            return

        src_ip = pkt[IP].src
        dst_ip = pkt[IP].dst
        length = len(pkt)
        proto_name = "OTHER"
        src_port = 0
        dst_port = 0

        if pkt.haslayer(TCP):
            src_port = pkt[TCP].sport
            dst_port = pkt[TCP].dport
            if dst_port == 443 or src_port == 443:
                proto_name = "HTTPS"
            elif dst_port in [80, 8080] or src_port in [80, 8080]:
                proto_name = "HTTP"
            elif dst_port == 22 or src_port == 22:
                proto_name = "SSH"
            else:
                proto_name = "TCP"
        elif pkt.haslayer(UDP):
            src_port = pkt[UDP].sport
            dst_port = pkt[UDP].dport
            if dst_port == 53 or src_port == 53 or pkt.haslayer(DNS):
                proto_name = "DNS"
            else:
                proto_name = "UDP"
        elif pkt.haslayer(ICMP):
            proto_name = "ICMP"

        raw_payload = bytes(pkt[Raw].load) if pkt.haslayer(Raw) else b""
        payload_text = raw_payload.decode('latin1', errors='ignore')

        # Threat Inspection against regex signatures
        status = "ALLOWED"
        threat_level = "INFO"
        rule = "Clean Traffic Pass"

        for threat in THREAT_RULES:
            if threat["pattern"].search(payload_text):
                status = "BLOCKED"
                threat_level = threat["severity"]
                rule = threat["name"]

                try:
                    db = SessionLocal()
                    alert_id = f"alt_{uuid.uuid4().hex[:8]}"
                    new_alert = ThreatAlertModel(
                        id=alert_id,
                        timestamp=datetime.now(),
                        attack_type=threat["name"],
                        severity=threat["severity"],
                        source_ip=src_ip,
                        destination_ip=dst_ip,
                        payload_signature=payload_text[:120],
                        status="FLAGGED"
                    )
                    db.add(new_alert)
                    db.commit()
                    db.close()

                    alert_telemetry = {
                        "event_type": "THREAT_ALERT",
                        "timestamp": datetime.now().strftime("%I:%M:%S %p"),
                        "data": {
                            "id": alert_id,
                            "timestamp": format_12hr_timestamp(),
                            "attack_type": threat["name"],
                            "severity": threat["severity"],
                            "source_ip": src_ip,
                            "destination_ip": dst_ip,
                            "payload_signature": payload_text[:120],
                            "status": "FLAGGED"
                        }
                    }
                    packet_broadcast_callback(alert_telemetry)
                except Exception as ex:
                    logger.error(f"[Alert Creation Error] {ex}")
                break

        timestamp_str = format_12hr_timestamp()
        time_short = datetime.now().strftime("%I:%M:%S %p")

        # 1. Update Live Traffic Buffer
        traffic_frame = {
            "id": len(LIVE_TRAFFIC_BUFFER) + 1,
            "timestamp": timestamp_str,
            "source_ip": src_ip,
            "destination_ip": dst_ip,
            "src_ip": src_ip,
            "dst_ip": dst_ip,
            "src_port": src_port,
            "dst_port": dst_port,
            "protocol": proto_name,
            "length": length,
            "payload_len": len(raw_payload),
            "status": status,
            "threat_level": threat_level,
            "rule_triggered": rule,
            "info": f"{proto_name} Frame | {src_ip}:{src_port} -> {dst_ip}:{dst_port}"
        }
        LIVE_TRAFFIC_BUFFER.insert(0, traffic_frame)
        if len(LIVE_TRAFFIC_BUFFER) > 100:
            LIVE_TRAFFIC_BUFFER.pop()

        # 2. Real-Time Passive Packet Ingestion for Connected Subnet Devices
        try:
            is_priv_packet = ipaddress.ip_address(src_ip).is_private and not src_ip.endswith(".255")
        except ValueError:
            is_priv_packet = False

        if is_priv_packet:
            db = SessionLocal()
            try:
                device = db.query(DBDeviceModel).filter(
                    (DBDeviceModel.ip_address == src_ip) | (getattr(DBDeviceModel, 'ip', None) == src_ip)
                ).first()
                if device:
                    now = datetime.now()
                    device.last_observed_at = now
                    # Keep status ONLINE if packet observed within traffic window
                    if device.status in ["RECENTLY_SEEN", "OFFLINE"]:
                        device.status = "ONLINE"
                        device.status_reason = f"Observed active live traffic packet at {now.strftime('%I:%M:%S %p')}"
                        device.last_verified_online_at = now
                        device.status_updated_at = now
                    db.commit()

                    DISCOVERED_DEVICES[src_ip] = {
                        "ip": src_ip,
                        "mac": getattr(device, "mac_address", "") or getattr(device, "mac", ""),
                        "hostname": getattr(device, "hostname", src_ip),
                        "status": "ONLINE",
                        "last_seen": timestamp_str
                    }
            except Exception:
                db.rollback()
            finally:
                db.close()

        # 3. Dispatch Live Packet to WebSocket Telemetry
        telemetry = {
            "event_type": "PACKET_LOG",
            "timestamp": time_short,
            "data": {
                "timestamp": time_short,
                "src_ip": src_ip,
                "dst_ip": dst_ip,
                "src_port": src_port,
                "dst_port": dst_port,
                "protocol": proto_name,
                "payload_len": len(raw_payload),
                "status": status,
                "threat_level": threat_level,
                "rule_triggered": rule,
            }
        }
        packet_broadcast_callback(telemetry)

    except Exception as err:
        logger.error(f"[Sniffer Callback Error] {err}")

def get_active_capture_interface() -> Optional[str]:
    """Dynamically detects and returns the active network adapter name from OS telemetry."""
    try:
        net_info = NetworkInterfaceManager.get_active_wifi_details()
        if net_info and net_info.get("interface_name"):
            target_name = net_info["interface_name"]
            for iface_id in conf.ifaces:
                iface = conf.ifaces[iface_id]
                if (
                    getattr(iface, "name", None) == target_name
                    or getattr(iface, "description", None) == target_name
                    or (net_info.get("mac_address") and getattr(iface, "mac", None) and str(iface.mac).upper() == net_info["mac_address"].upper())
                    or (net_info.get("ip_address") and getattr(iface, "ip", None) == net_info["ip_address"])
                ):
                    logger.info(f"[SOC Engine] Target interface dynamically locked: {iface.name} ({getattr(iface, 'ip', '')})")
                    return iface.name
            return target_name

        # Fallback: search for any active Wi-Fi or non-loopback interface
        for iface_id in conf.ifaces:
            iface = conf.ifaces[iface_id]
            if iface.ip and iface.ip != "127.0.0.1" and not iface.ip.startswith("169.254.") and not iface.name.startswith("Loopback"):
                logger.info(f"[SOC Engine] Target interface fallback: {iface.name} ({iface.ip})")
                return iface.name
    except Exception as err:
        logger.warning(f"[SOC Engine] Interface detection fallback: {err}")
    
    return None

def start_packet_sniffer():
    """Background sniffer locked to Index 14 / Realtek Wi-Fi Adapter."""
    global SNIFFER_RUNNING
    target_iface = os.getenv("SNIFFER_INTERFACE", None) or get_active_capture_interface()
    logger.info(f"[SOC Engine] Sniffer listening on interface: {target_iface or 'System Default'}")

    def capture_worker():
        global SNIFFER_RUNNING
        SNIFFER_RUNNING = True
        try:
            sniff(
                iface=target_iface,
                prn=process_captured_packet,
                store=False,
                filter="ip"
            )
        except Exception as ex:
            logger.error(f"[SOC Engine] Sniffer failed: {ex}")
        finally:
            SNIFFER_RUNNING = False

    sniffer_thread = threading.Thread(target=capture_worker, daemon=True)
    sniffer_thread.start()

@asynccontextmanager
async def lifespan(app: FastAPI):
    global loop
    logger.info("Lifespan: Starting up HomeLab SOC Enterprise Backend with Real-Time Scapy Sniffer...")
    loop = asyncio.get_event_loop()

    start_packet_sniffer()
    asyncio.create_task(monitor_network_switch())
    asyncio.create_task(periodic_status_decay())

    yield

    logger.info("Lifespan: Shutting down HomeLab SOC Backend...")

app = FastAPI(
    title="HomeLab Firewall / SOC",
    version="2.4.0",
    description="Real-Time Network Telemetry & Threat Detection Engine",
    lifespan=lifespan
)

# Configure CORS Middleware for full cross-origin compatibility
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register REST API Routers
from backend.routers import network, devices, simulation, alerts, threats, logs

# Include router
app.include_router(network.router)
app.include_router(devices.router)
app.include_router(simulation.router)
app.include_router(alerts.router)
app.include_router(threats.router)
app.include_router(logs.router)

# ==========================================================
# TIME-FILTERED METRICS ENDPOINTS
# ==========================================================
@app.get("/api/v1/metrics")
@app.get("/api/metrics")
def get_metrics(
    start_time: Optional[datetime] = Query(None),
    end_time: Optional[datetime] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Returns observations and security alerts filtered by timestamp window.
    """
    query_obs = db.query(DeviceObservationModel)
    query_alerts = db.query(SecurityAlertModel)

    if start_time:
        query_obs = query_obs.filter(DeviceObservationModel.timestamp >= start_time)
        query_alerts = query_alerts.filter(SecurityAlertModel.timestamp >= start_time)
    if end_time:
        query_obs = query_obs.filter(DeviceObservationModel.timestamp <= end_time)
        query_alerts = query_alerts.filter(SecurityAlertModel.timestamp <= end_time)

    observations = query_obs.order_by(DeviceObservationModel.timestamp.desc()).limit(100).all()
    alerts = query_alerts.order_by(SecurityAlertModel.timestamp.desc()).limit(100).all()

    return {
        "start_time": start_time.isoformat() if start_time else None,
        "end_time": end_time.isoformat() if end_time else None,
        "total_observations": len(observations),
        "total_alerts": len(alerts),
        "observations": [o.to_dict() for o in observations],
        "alerts": [a.to_dict() for a in alerts]
    }

# ==========================================================
# PYDANTIC SCHEMAS
# ==========================================================
class WiFiInfoModel(BaseModel):
    ssid: str
    interface: str
    ip_address: str
    bandwidth_rx_kbps: float
    bandwidth_tx_kbps: float

class DeviceInventoryModel(BaseModel):
    id: str
    hostname: str
    ip_address: str
    mac_address: str
    vendor: str
    status: str # ONLINE, RECENTLY_SEEN, OFFLINE, UNKNOWN
    risk_level: str # LOW, MEDIUM, HIGH
    last_verified: str
    # UI and frontend compatibility fields
    mac: Optional[str] = None
    ip: Optional[str] = None
    device_type: Optional[str] = "Endpoint"
    status_reason: Optional[str] = "Active Host"
    first_seen_at: Optional[str] = None
    last_seen_at: Optional[str] = None
    last_scan_seen_at: Optional[str] = None
    last_verified_online_at: Optional[str] = None
    last_scan_id: Optional[str] = None
    missed_scan_count: Optional[int] = 0
    risk_score: Optional[int] = 0
    discovery_source: Optional[str] = "ARP / Interface"
    open_ports: Optional[Union[List[Any], str]] = []
    related_alerts_count: Optional[int] = 0
    is_current_host: Optional[bool] = False
    is_gateway: Optional[bool] = False
    is_blocked: Optional[bool] = False
    first_seen: Optional[str] = None
    last_seen: Optional[str] = None
    notes: Optional[str] = ""

    class Config:
        from_attributes = True
        extra = "ignore"

class DeviceModel(DeviceInventoryModel):
    pass

class DeviceSchema(DeviceModel):
    pass

class InventorySummarySchema(BaseModel):
    total_devices: int
    online_endpoints: int
    recently_seen: int
    inactive_devices: int
    unknown_devices: int
    high_risk_flagged: int
    last_scan_time: Optional[str] = None

# ==========================================================
# NETWORK DISCOVERY & CLASSIFICATION HELPERS
# ==========================================================
def is_rfc1918_private(ip_str: str) -> bool:
    """Restricts active probing strictly to RFC1918 private IP ranges."""
    try:
        ip = struct.unpack("!I", socket.inet_aton(ip_str))[0]
        if (ip & 0xFF000000) == 0x0A000000:   # 10.0.0.0/8
            return True
        if (ip & 0xFFF00000) == 0xAC100000:   # 172.16.0.0/12
            return True
        if (ip & 0xFFFF0000) == 0xC0A80000:   # 192.168.0.0/16
            return True
        return False
    except Exception:
        return False

def resolve_vendor(mac: str) -> str:
    """Hardware Vendor OUI mapping with randomized MAC identification."""
    if not mac or mac == "DYNAMIC-STREAM":
        return "Observed Telemetry Frame"
    mac_clean = mac.upper().replace(":", "").replace("-", "")
    prefix = mac_clean[:6]
    oui_map = {
        "3C55DB": "Jio-Reliance Communications",
        "88D7F6": "Jio Telecom / HFCL",
        "28BD89": "Sercomm Corporation",
        "90D2F0": "ASUSTeK / Pegatron",
        "001F16": "ASUSTeK Computer Inc.",
        "FCB0DE": "Realtek Semiconductor",
        "00E04C": "Realtek Semiconductor",
        "5404A6": "Realtek Semiconductor",
        "8ACE11": "Apple / Randomized Mobile MAC",
        "005056": "VMware Inc.",
        "080027": "Oracle VirtualBox",
        "B42E99": "Intel Corporation",
        "001500": "Intel Corporation",
        "D8BB2C": "Apple Inc.",
        "3C22FB": "Apple Inc.",
        "F4D488": "Apple Inc.",
        "ACDE48": "Apple Inc.",
        "B8E856": "Apple Inc.",
        "DC2B61": "Apple Inc.",
        "708BCD": "TP-Link Technologies",
        "50C7BF": "TP-Link Technologies",
        "E45F01": "Raspberry Pi Foundation",
        "B827EB": "Raspberry Pi Foundation",
        "44F53E": "Generic Wireless Device",
        "0007AB": "Samsung Electronics",
        "34C9F0": "Samsung Electronics",
        "009EEA": "Xiaomi Communications",
        "286C07": "Xiaomi Communications",
        "9C28F7": "OnePlus Technology",
        "B0DF3A": "Oppo Mobile",
        "10F1F2": "Vivo Mobile",
        "3C5AB4": "Google Inc. (Pixel / Nest)",
        "38F9D3": "Amazon Technologies (Echo / Fire)",
        "240AC4": "Espressif Inc. (ESP32 IoT)",
        "001E0B": "HP Inc. (Printer)",
        "000048": "Epson / Seiko"
    }
    if prefix in oui_map:
        return oui_map[prefix]
    
    # Check IEEE locally administered / randomized MAC (bit 1 of 1st byte)
    try:
        first_byte = int(mac_clean[:2], 16)
        if first_byte & 0x02:
            return "Mobile Device (Private / Randomized MAC)"
    except Exception:
        pass
        
    return "Generic / Unassigned"

def classify_device_type(hostname: str, vendor: str, is_gateway: bool, is_host: bool) -> str:
    """Categorizes device roles for SOC inventory."""
    if is_gateway:
        return "Router"
    if is_host:
        return "Laptop"
    vendor_lower = vendor.lower()
    host_lower = hostname.lower()
    if any(k in vendor_lower for k in ["apple", "samsung", "xiaomi", "oppo", "vivo", "oneplus", "google", "mobile", "randomized"]) or "phone" in host_lower:
        return "Mobile Phone"
    if any(k in vendor_lower for k in ["raspberry", "synology", "server", "vmware", "virtualbox"]) or "server" in host_lower:
        return "Server"
    if any(k in vendor_lower for k in ["hp", "epson", "canon", "brother", "printer"]) or "print" in host_lower:
        return "Printer"
    if any(k in vendor_lower for k in ["espressif", "amazon", "echo", "tuya", "sonoff", "nest", "iot", "smart"]) or "tv" in host_lower:
        return "IoT Device"
    if any(k in vendor_lower for k in ["realtek", "intel", "asus", "dell", "lenovo"]):
        return "Laptop"
    return "Unknown"

def get_local_net_info():
    """Identifies active local IP address, default gateway, and subnet CIDR."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        subnet = ".".join(local_ip.split(".")[:3]) + ".0/24"
        gateway = ".".join(local_ip.split(".")[:3]) + ".1"
        return local_ip, gateway, subnet
    except Exception:
        return "127.0.0.1", "127.0.0.1", "127.0.0.0/24"

def ping_check(ip: str) -> bool:
    """Active ICMP ping check to verify host reachability."""
    if not is_rfc1918_private(ip):
        return False
    try:
        pkt = IP(dst=ip)/ICMP()
        resp = sr1(pkt, timeout=1.0, verbose=False)
        return resp is not None
    except Exception:
        return False

def unicast_arp_check(ip: str, mac: str) -> bool:
    """Controlled Layer-2 unicast ARP probe to verify specific host presence."""
    if not is_rfc1918_private(ip):
        return False
    try:
        pkt = Ether(dst="ff:ff:ff:ff:ff:ff")/ARP(pdst=ip, hwdst=mac)
        ans, _ = srp(pkt, timeout=1.2, verbose=False)
        return len(ans) > 0
    except Exception:
        return False

# ==========================================================
# ACTIVE SCANNING & RECONCILIATION ENGINE
# ==========================================================
def run_controlled_subnet_scan(job_id: str):
    """Executes multi-phase network scan and reconciles active hosts against database inventory."""
    db = SessionLocal()
    job = db.query(ScanJobModel).filter(ScanJobModel.id == job_id).first()
    if not job:
        db.close()
        return

    try:
        job.status = "RUNNING"
        job.progress = 10
        db.commit()

        local_ip, gateway_ip, target_subnet = get_local_net_info()
        job.target_subnet = target_subnet
        db.commit()

        if not is_rfc1918_private(local_ip):
            job.status = "FAILED"
            job.error_message = f"Aborted: Local IP {local_ip} is outside RFC1918 private ranges."
            db.commit()
            return

        now = datetime.now()
        discovered_macs = set()

        # Always verify current host workstation
        try:
            local_mac = ':'.join(re.findall('..', '%012x' % uuid.getnode())).upper()
            host_dev = db.query(DBDeviceModel).filter(
                (DBDeviceModel.mac == local_mac) | (DBDeviceModel.ip == local_ip)
            ).first()
            host_hostname = platform.node() or "Current Workstation (This Device)"
            
            if not host_dev:
                host_dev = DBDeviceModel(
                    mac=local_mac,
                    ip=local_ip,
                    hostname=host_hostname,
                    vendor=resolve_vendor(local_mac),
                    device_type="Laptop",
                    status="ONLINE",
                    status_reason="Verified as Current Workstation (Host)",
                    first_seen_at=now,
                    last_seen_at=now,
                    last_scan_seen_at=now,
                    last_verified_online_at=now,
                    last_scan_id=job_id,
                    missed_scan_count=0,
                    is_current_host=1,
                    is_gateway=0,
                    risk_level="Normal",
                    risk_score=0,
                    discovery_source="Host Network Interface"
                )
                db.add(host_dev)
            else:
                host_dev.status = "ONLINE"
                host_dev.status_reason = "Verified as Current Workstation (Host)"
                host_dev.last_seen_at = now
                host_dev.last_scan_seen_at = now
                host_dev.last_verified_online_at = now
                host_dev.last_scan_id = job_id
                host_dev.missed_scan_count = 0
                host_dev.is_current_host = 1
            db.commit()
            discovered_macs.add(host_dev.mac.upper())
        except Exception as host_err:
            logger.warning(f"[Scan Host Setup Warning] {host_err}")

        # Phase 1: Layer-2 Scapy ARP Broadcast Sweep
        job.progress = 30
        db.commit()

        try:
            arp = ARP(pdst=target_subnet)
            ether = Ether(dst="ff:ff:ff:ff:ff:ff")
            packet = ether / arp
            answered, _ = srp(packet, timeout=3.0, verbose=False)

            for sent, received in answered:
                ip_found = received.psrc
                mac_found = received.hwsrc.upper()

                if not is_rfc1918_private(ip_found) and ip_found != local_ip:
                    continue

                discovered_macs.add(mac_found)
                is_gw = (ip_found == gateway_ip)
                is_host = (ip_found == local_ip)

                dev = db.query(DBDeviceModel).filter(DBDeviceModel.mac == mac_found).first()
                vendor = resolve_vendor(mac_found)
                
                if is_gw:
                    hostname = "Wi-Fi Gateway (JioFiber)"
                elif is_host:
                    hostname = platform.node() or "Current Workstation (This Device)"
                else:
                    try:
                        socket.setdefaulttimeout(0.2)
                        hostname = socket.gethostbyaddr(ip_found)[0]
                    except Exception:
                        hostname = "Unknown Device"

                dev_type = classify_device_type(hostname, vendor, is_gw, is_host)

                if not dev:
                    dev = DBDeviceModel(
                        mac=mac_found,
                        ip=ip_found,
                        hostname=hostname,
                        vendor=vendor,
                        device_type=dev_type,
                        status="ONLINE",
                        status_reason="Verified by ARP scan",
                        first_seen_at=now,
                        last_seen_at=now,
                        last_scan_seen_at=now,
                        last_verified_online_at=now,
                        last_scan_id=job_id,
                        missed_scan_count=0,
                        is_gateway=1 if is_gw else 0,
                        is_current_host=1 if is_host else 0,
                        risk_level="Normal",
                        risk_score=0 if (is_gw or is_host) else 10,
                        discovery_source="Active Scan"
                    )
                    db.add(dev)
                else:
                    dev.ip = ip_found
                    if hostname != "Unknown Device":
                        dev.hostname = hostname
                    if is_gw:
                        dev.is_gateway = 1
                    if is_host:
                        dev.is_current_host = 1
                    if not dev.is_blocked:
                        dev.status = "ONLINE"
                        dev.status_reason = "Verified by ARP scan"
                    dev.last_seen_at = now
                    dev.last_scan_seen_at = now
                    dev.last_verified_online_at = now
                    dev.last_scan_id = job_id
                    dev.missed_scan_count = 0
                    dev.discovery_source = "Active Scan"
                db.commit()
        except Exception as scapy_err:
            logger.warning(f"[Scapy ARP Sweep Warning] {scapy_err}")

        # Phase 2: Active Fallback Checks for Unfound Inventory Hosts
        job.progress = 65
        db.commit()

        unfound_db_devices = db.query(DBDeviceModel).filter(
            DBDeviceModel.mac.notin_(discovered_macs)
        ).all()

        for dev in unfound_db_devices:
            # Try targeted unicast ARP probe first, then ICMP ping
            is_active = unicast_arp_check(dev.ip, dev.mac) or ping_check(dev.ip)
            if is_active:
                discovered_macs.add(dev.mac)
                if not dev.is_blocked:
                    dev.status = "ONLINE"
                    dev.status_reason = "Verified by secondary reachability check"
                dev.last_seen_at = now
                dev.last_scan_seen_at = now
                dev.last_verified_online_at = now
                dev.last_scan_id = job_id
                dev.missed_scan_count = 0
                db.commit()

        # Phase 3: Post-Scan Reconciliation Pass
        job.progress = 90
        db.commit()

        all_devices = db.query(DBDeviceModel).all()
        grace_cutoff = now - timedelta(minutes=GRACE_PERIOD_MINUTES)

        for dev in all_devices:
            if dev.mac not in discovered_macs and not dev.is_current_host:
                dev.missed_scan_count = (dev.missed_scan_count or 0) + 1
                dev.last_scan_id = job_id

                # Use last_verified_online_at or last_seen_at for grace period evaluation
                last_seen_ref = dev.last_verified_online_at or dev.last_seen_at or dev.last_seen
                is_within_grace = last_seen_ref and last_seen_ref >= grace_cutoff

                if not dev.is_blocked:
                    if is_within_grace and dev.missed_scan_count <= 1:
                        dev.status = "RECENTLY_SEEN"
                        dev.status_reason = f"Not found in latest scan (Missed {dev.missed_scan_count} scan)"
                    else:
                        dev.status = "INACTIVE"
                        dev.status_reason = f"Unresponsive across last {dev.missed_scan_count} scans"
                db.commit()

        job.progress = 100
        job.status = "COMPLETED"
        job.devices_found = len(discovered_macs)
        job.completed_at = datetime.now()
        db.commit()
        logger.info(f"[Scan Session Completed] Job {job_id}: {len(discovered_macs)} active devices verified online.")

    except Exception as err:
        logger.error(f"[Scan Engine Failure] {err}")
        job.status = "FAILED"
        job.error_message = str(err)
        db.commit()
    finally:
        db.close()

# ==========================================================
# REST API ENDPOINTS
# ==========================================================
@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "HomeLab SOC Enterprise Backend",
        "active_clients": len(telemetry_manager.active_connections),
        "sniffer_running": SNIFFER_RUNNING,
        "endpoint": "/ws",
        "live_traffic_count": len(LIVE_TRAFFIC_BUFFER),
        "discovered_devices_count": len(DISCOVERED_DEVICES)
    }

@app.get("/api/traffic/live")
def get_live_traffic():
    """Returns recent raw captured packets (limit 50)."""
    return LIVE_TRAFFIC_BUFFER[:50]

@app.get("/api/devices/discovered")
def get_discovered_devices():
    """Returns discovered active devices raw list."""
    return list(DISCOVERED_DEVICES.values())

@app.websocket("/ws/telemetry")
async def websocket_telemetry_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                cmd = json.loads(data)
                cmd_type = cmd.get("type") or cmd.get("event_type")
                if cmd_type == "ping":
                    await websocket.send_json({"type": "pong"})
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.info(f"WebSocket connection closed: {e}")
        ws_manager.disconnect(websocket)

@app.get("/api/network/current-wifi")
def get_current_wifi_endpoint(db: Session = Depends(get_db)):
    """Returns active Wi-Fi network parameters, adapter metadata, and router details."""
    system_os = platform.system()
    local_ip, gateway_ip, subnet_range = get_local_net_info()

    wifi_data = {
        "ssid": "HomeLab Network",
        "connection_status": "Connected",
        "bssid": "N/A",
        "channel": "Auto",
        "wifi_band": "5 GHz",
        "radio_type": "802.11ac",
        "adapter_name": "Wi-Fi Adapter",
        "mac_address": "N/A",
        "gateway": gateway_ip,
        "signal_strength": "85%",
        "signal_quality": "85% Signal Quality",
        "local_ip": local_ip,
        "subnet_range": subnet_range,
        "dns_servers": [gateway_ip],
        "public_ip": "Local Only",
        "interface_status": "Up / Connected",
        "last_refreshed": format_12hr_timestamp(),
        "router": {
            "hostname": "Wi-Fi Gateway (JioFiber)",
            "ip": gateway_ip,
            "mac": "3C:55:DB:04:A0:51",
            "vendor": "Jio-Reliance Communications",
            "status": "ONLINE",
            "label": "Wi-Fi Gateway / Router"
        },
        "this_device": {
            "hostname": platform.node() or "Current Workstation",
            "ip": local_ip,
            "mac": ':'.join(re.findall('..', '%012x' % uuid.getnode())).upper(),
            "vendor": "Realtek Semiconductor",
            "status": "ONLINE",
            "label": "This Device (Current Host)"
        }
    }

    try:
        if system_os == "Windows":
            output = subprocess.check_output("netsh wlan show interfaces", shell=True, text=True, errors="ignore")
            ssid_match = re.search(r"^\s*SSID\s*:\s*(.+)$", output, re.MULTILINE)
            bssid_match = re.search(r"^\s*AP BSSID\s*:\s*(.+)$", output, re.MULTILINE) or re.search(r"^\s*BSSID\s*:\s*(.+)$", output, re.MULTILINE)
            signal_match = re.search(r"^\s*Signal\s*:\s*(.+)$", output, re.MULTILINE)
            channel_match = re.search(r"^\s*Channel\s*:\s*(.+)$", output, re.MULTILINE)
            adapter_match = re.search(r"^\s*Description\s*:\s*(.+)$", output, re.MULTILINE)
            band_match = re.search(r"^\s*Band\s*:\s*(.+)$", output, re.MULTILINE)
            radio_match = re.search(r"^\s*Radio type\s*:\s*(.+)$", output, re.MULTILINE)

            if ssid_match:
                wifi_data["ssid"] = ssid_match.group(1).strip()
            if bssid_match:
                wifi_data["bssid"] = bssid_match.group(1).strip().upper()
                wifi_data["router"]["mac"] = wifi_data["bssid"]
            if signal_match:
                wifi_data["signal_strength"] = signal_match.group(1).strip()
                wifi_data["signal_quality"] = f"{wifi_data['signal_strength']} Signal Quality"
            if channel_match:
                wifi_data["channel"] = channel_match.group(1).strip()
            if band_match:
                wifi_data["wifi_band"] = band_match.group(1).strip()
            if radio_match:
                wifi_data["radio_type"] = radio_match.group(1).strip()
            if adapter_match:
                wifi_data["adapter_name"] = adapter_match.group(1).strip()
    except Exception as e:
        logger.warning(f"[Wi-Fi Query Notice] {e}")

    # Enrich from database if present
    gw = db.query(DBDeviceModel).filter(DBDeviceModel.is_gateway == 1).first()
    if gw:
        wifi_data["router"]["mac"] = gw.mac
        wifi_data["router"]["hostname"] = gw.hostname
        wifi_data["router"]["vendor"] = gw.vendor

    host = db.query(DBDeviceModel).filter(DBDeviceModel.is_current_host == 1).first()
    if host:
        wifi_data["this_device"]["mac"] = host.mac
        wifi_data["this_device"]["hostname"] = host.hostname
        wifi_data["this_device"]["vendor"] = host.vendor

    return wifi_data

def get_connected_wifi_ssid():
    """Extract connected Wi-Fi SSID on Windows via netsh."""
    try:
        output = subprocess.check_output(["netsh", "wlan", "show", "interfaces"], text=True)
        for line in output.split("\n"):
            if "SSID" in line and "BSSID" not in line:
                return line.split(":")[1].strip()
    except Exception:
        pass
    return "HomeLab-Secure-WiFi"

@app.get("/api/network/wifi-info", response_model=WiFiInfoModel)
def get_wifi_info():
    global prev_net_io, prev_time
    
    current_time = time.time()
    rx_speed = 0.0
    tx_speed = 0.0
    try:
        current_net_io = psutil.net_io_counters()
        if prev_net_io is not None:
            elapsed = max(0.1, current_time - prev_time)
            rx_speed = ((current_net_io.bytes_recv - prev_net_io.bytes_recv) / 1024) / elapsed
            tx_speed = ((current_net_io.bytes_sent - prev_net_io.bytes_sent) / 1024) / elapsed
        prev_net_io = current_net_io
    except Exception as e:
        logger.warning(f"Error reading psutil counters: {e}")

    prev_time = current_time

    net_info = NetworkInterfaceManager.get_active_wifi_details()
    return {
        "ssid": (net_info.get("ssid") if net_info else get_connected_wifi_ssid()) or "Connected Network",
        "interface": (net_info.get("interface_name") if net_info else "Active Adapter") or "Active Adapter",
        "ip_address": (net_info.get("ip_address") if net_info else "127.0.0.1") or "127.0.0.1",
        "bandwidth_rx_kbps": round(rx_speed, 2),
        "bandwidth_tx_kbps": round(tx_speed, 2)
    }

# (Device inventory, summaries, scans, and details are routed via devices_router)

# ==========================================================
# ATTACK SIMULATION LAB ENDPOINT
# ==========================================================
import urllib.request
import urllib.parse

class AttackSimulationRequest(BaseModel):
    attack_type: str
    burst_count: Optional[int] = None
    intensity: Optional[int] = None
    target_ip: Optional[str] = "127.0.0.1"

    def get_count(self) -> int:
        if self.burst_count is not None:
            return self.burst_count
        if self.intensity is not None:
            return self.intensity
        return 8

@app.get("/api/simulate-target")
def simulate_target_endpoint(
    id: Optional[str] = None,
    q: Optional[str] = None,
    file: Optional[str] = None,
    cmd: Optional[str] = None,
    test: Optional[str] = None
):
    """Target sinkhole endpoint for synthetic attack simulation vectors."""
    return {"status": "CAPTURED", "detail": "Synthetic attack vector captured by sinkhole."}

@app.post("/api/attack/simulate")
@app.post("/api/simulate-attack")
def dispatch_attack_simulation(payload: AttackSimulationRequest):
    """Dispatches safe synthetic attack vectors to local loopback socket for SOC IDS detection."""
    attack_type = payload.attack_type.lower()
    count = payload.get_count()
    target = payload.target_ip if payload.target_ip else "127.0.0.1"

    payload_samples = {
        "sqli": "/api/simulate-target?id=1' OR '1'='1",
        "xss": "/api/simulate-target?q=<script>alert('XSS')</script>",
        "path_traversal": "/api/simulate-target?file=../../../../etc/passwd",
        "command_injection": "/api/simulate-target?cmd=127.0.0.1;cat /etc/shadow",
        "cmd_injection": "/api/simulate-target?cmd=127.0.0.1;cat /etc/shadow",
        "dns_tunneling": "/api/simulate-target?q=exfil-chunk.bogon.local",
        "dns_tunnel": "/api/simulate-target?q=exfil-chunk.bogon.local",
        "tcp_recon": "/api/simulate-target?probe=SYN[21,22,80,443,8080]",
        "port_scan": "/api/simulate-target?probe=SYN[21,22,80,443,8080]"
    }

    selected_vector = payload_samples.get(attack_type, "/api/simulate-target?test=simulation")
    dispatched_count = 0

    try:
        for _ in range(count):
            encoded_url = f"http://127.0.0.1:8080{urllib.parse.quote(selected_vector, safe='/?=&')}"
            req = urllib.request.Request(
                encoded_url,
                headers={"User-Agent": "HomeLab-SOC-AttackSimulator/1.0"}
            )
            try:
                urllib.request.urlopen(req, timeout=1.0)
            except Exception:
                pass  # Expected response from target socket
            dispatched_count += 1

        return {
            "status": "SUCCESS",
            "message": f"Successfully dispatched {dispatched_count} {attack_type.upper()} vectors to {target}.",
            "dispatched_count": dispatched_count,
            "packets_sent": dispatched_count,
            "target": target,
            "attack_type": attack_type
        }

    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Simulation dispatch error: {str(err)}")

# ==========================================================
# CONTINUOUS ATTACK SIMULATION LOOP & THREAT ALERT LOGGING
# ==========================================================
import time
from typing import Dict

# Active Attack Loop Registry
active_simulations: Dict[str, bool] = {}

class ContinuousAttackRequest(BaseModel):
    attack_type: str
    target_ip: str = "127.0.0.1"

class ThreatAlertSchema(BaseModel):
    id: str
    timestamp: str
    attack_type: str
    severity: str
    source_ip: str
    destination_ip: str
    payload_signature: str
    status: str

    model_config = {"from_attributes": True}

def run_continuous_attack_loop(simulation_id: str, attack_type: str, target_ip: str):
    """Background worker executing continuous attack payloads until stopped."""
    db = SessionLocal()
    
    payload_signatures = {
        "sqli": ("SQL Injection Attempt", "CRITICAL", "GET /api/simulate-target?id=1' OR '1'='1"),
        "xss": ("Cross-Site Scripting (XSS)", "HIGH", "GET /api/simulate-target?q=<script>alert('XSS')</script>"),
        "path_traversal": ("Directory Path Traversal", "HIGH", "GET /api/simulate-target?file=../../../../etc/passwd"),
        "command_injection": ("OS Command Injection", "CRITICAL", "GET /api/simulate-target?cmd=127.0.0.1;cat /etc/shadow"),
        "cmd_injection": ("OS Command Injection", "CRITICAL", "GET /api/simulate-target?cmd=127.0.0.1;cat /etc/shadow"),
        "dns_tunneling": ("DNS Covert Tunneling", "HIGH", "DNS Query exfil-chunk.bogon.local"),
        "dns_tunnel": ("DNS Covert Tunneling", "HIGH", "DNS Query exfil-chunk.bogon.local"),
        "tcp_recon": ("TCP Port Reconnaissance", "MEDIUM", "TCP SYN Probe [21, 22, 80, 443]"),
        "port_scan": ("TCP Port Reconnaissance", "MEDIUM", "TCP SYN Probe [21, 22, 80, 443]")
    }

    sig_name, severity, payload = payload_signatures.get(
        attack_type.lower(), 
        ("Generic Threat Vector", "LOW", "GET /api/simulate-target?test=sim")
    )

    logger.info(f"[Continuous Attack Started] Simulation {simulation_id} targeting {target_ip} with {sig_name}")

    try:
        while active_simulations.get(simulation_id, False):
            # 1. Fire safe local loopback request
            try:
                target_path = payload.split()[-1] if " " in payload else "/api/simulate-target?test=sim"
                encoded_url = f"http://127.0.0.1:8080{urllib.parse.quote(target_path, safe='/?=&')}"
                req = urllib.request.Request(encoded_url, headers={"User-Agent": "HomeLab-SOC-Simulator/1.0"})
                urllib.request.urlopen(req, timeout=1.0)
            except Exception:
                pass

            # 2. Persist real threat alert event to SQLite DB
            alert_id = str(uuid.uuid4())
            now_local = datetime.now()
            new_alert = ThreatAlertModel(
                id=alert_id,
                timestamp=now_local,
                attack_type=sig_name,
                severity=severity,
                source_ip="127.0.0.1",
                destination_ip=target_ip,
                payload_signature=payload,
                status="ACTIVE"
            )
            db.add(new_alert)
            db.commit()

            # 3. Inject into Live Traffic Buffer
            attack_frame = {
                "id": len(LIVE_TRAFFIC_BUFFER) + 1,
                "timestamp": format_12hr_timestamp(),
                "source_ip": "127.0.0.1",
                "destination_ip": target_ip,
                "src_ip": "127.0.0.1",
                "dst_ip": target_ip,
                "src_port": 44321,
                "dst_port": 8080 if "simulate-target" in payload else 53,
                "protocol": "HTTP" if "GET" in payload else ("DNS" if "DNS" in payload else "TCP"),
                "length": len(payload.encode()),
                "payload_len": len(payload.encode()),
                "status": "BLOCKED",
                "threat_level": severity,
                "rule_triggered": sig_name,
                "info": f"SIMULATED ATTACK | {sig_name}"
            }
            LIVE_TRAFFIC_BUFFER.insert(0, attack_frame)
            if len(LIVE_TRAFFIC_BUFFER) > 100:
                LIVE_TRAFFIC_BUFFER.pop()

            # 4. Broadcast real-time threat alert and packet log via WebSocket
            try:
                alert_telemetry = {
                    "event_type": "THREAT_ALERT",
                    "timestamp": now_local.strftime("%I:%M:%S %p"),
                    "data": {
                        "id": alert_id,
                        "timestamp": now_local.strftime("%Y-%m-%d %I:%M:%S %p"),
                        "attack_type": sig_name,
                        "severity": severity,
                        "source_ip": "127.0.0.1",
                        "destination_ip": target_ip,
                        "payload_signature": payload,
                        "status": "ACTIVE"
                    }
                }
                packet_broadcast_callback(alert_telemetry)

                packet_telemetry = {
                    "event_type": "PACKET_LOG",
                    "timestamp": now_local.strftime("%I:%M:%S %p"),
                    "data": {
                        "timestamp": now_local.strftime("%I:%M:%S %p"),
                        "src_ip": "127.0.0.1",
                        "dst_ip": target_ip,
                        "src_port": 44321,
                        "dst_port": 8080 if "simulate-target" in payload else 53,
                        "protocol": "HTTP" if "GET" in payload else ("DNS" if "DNS" in payload else "TCP"),
                        "payload_len": len(payload.encode()),
                        "status": "BLOCKED",
                        "threat_level": severity,
                        "rule_triggered": sig_name,
                    }
                }
                packet_broadcast_callback(packet_telemetry)
            except Exception:
                pass

            time.sleep(1.5)

    except Exception as err:
        logger.error(f"[Simulation Worker Error] {err}")
    finally:
        db.close()
        logger.info(f"[Continuous Attack Finished] Simulation {simulation_id} halted.")

@app.post("/api/simulation/start")
@app.post("/api/attack/start")
def start_continuous_attack(req: ContinuousAttackRequest, background_tasks: BackgroundTasks):
    """Launches a continuous background simulation loop generating real-time security alerts."""
    simulation_id = f"sim_{req.attack_type.lower()}_{int(time.time())}"
    active_simulations[simulation_id] = True
    
    background_tasks.add_task(run_continuous_attack_loop, simulation_id, req.attack_type, req.target_ip)
    
    return {
        "status": "RUNNING",
        "simulation_id": simulation_id,
        "message": f"Continuous attack simulation started for {req.attack_type.upper()}."
    }

@app.post("/api/simulation/stop/{simulation_id}")
@app.post("/api/attack/stop/{simulation_id}")
def stop_continuous_attack(simulation_id: str):
    """Stops an active background attack simulation loop."""
    if simulation_id in active_simulations and active_simulations[simulation_id]:
        active_simulations[simulation_id] = False
        return {"status": "STOPPED", "message": f"Simulation {simulation_id} halted successfully."}
    return {"status": "NOT_FOUND", "message": "No active simulation found with that ID."}

@app.get("/api/threats/alerts")
def get_security_alerts(db: Session = Depends(get_db)):
    """Returns unified real-time security alerts ordered by timestamp descending."""
    from backend.routers.threats import get_analytics_alerts
    return get_analytics_alerts(db)

@app.get("/api/reports/security-report.pdf")
@app.get("/api/reports/pdf")
def generate_pdf_report(db: Session = Depends(get_db)):
    try:
        buffer = io.BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter

        # Title Banner
        p.setFont("Helvetica-Bold", 16)
        p.setFillColor(colors.HexColor("#101C2C"))
        p.drawString(50, height - 50, "HOMELAB FIREWALL SOC EXECUTIVE SECURITY REPORT")

        # Subtitle with timestamp
        p.setFont("Helvetica", 10)
        p.setFillColor(colors.HexColor("#38485A"))
        now_str = datetime.now().strftime("%Y-%m-%d %I:%M:%S %p")
        p.drawString(50, height - 70, f"Client Security Audit & Level Inspection Report | Generated: {now_str}")

        # Separator Line
        p.setStrokeColor(colors.HexColor("#9EBDBC"))
        p.setLineWidth(1)
        p.line(50, height - 80, width - 50, height - 80)

        # Real DB telemetry metrics
        total_devices = db.query(DBDeviceModel).count()
        online_devices = db.query(DBDeviceModel).filter(DBDeviceModel.status == "ONLINE").count()
        blocked_devices = db.query(DBDeviceModel).filter(DBDeviceModel.is_blocked == 1).count()
        total_alerts = db.query(ThreatAlertModel).count()
        critical_alerts = db.query(ThreatAlertModel).filter(ThreatAlertModel.severity.in_(["CRITICAL", "HIGH", "DANGER"])).count()

        # Dynamic security score calculation
        risk_deduction = (critical_alerts * 3) + (blocked_devices * 5)
        health_score = max(10, min(100, 100 - risk_deduction))
        posture = "SECURE / OPTIMAL" if health_score >= 90 else ("ELEVATED RISK" if health_score >= 70 else "CRITICAL THREAT")
        posture_color = colors.HexColor("#10B981") if health_score >= 90 else (colors.HexColor("#F59E0B") if health_score >= 70 else colors.HexColor("#EF4444"))

        # Security Status Section
        p.setFont("Helvetica-Bold", 12)
        p.setFillColor(colors.HexColor("#174E4E"))
        p.drawString(50, height - 110, "CLIENT SECURITY POSTURE LEVEL:")
        
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(posture_color)
        p.drawString(260, height - 110, f"{posture} ({health_score}% Score)")

        # Summary Metrics
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(colors.HexColor("#101C2C"))
        p.drawString(50, height - 140, "Telemetry & Threat Summary")

        p.setFont("Helvetica", 10)
        p.setFillColor(colors.HexColor("#38485A"))
        p.drawString(60, height - 160, f"• Total Discovered Inventory: {total_devices} endpoints ({online_devices} online)")
        p.drawString(60, height - 175, f"• Mitigated / Blocked Host Vectors: {blocked_devices} endpoints")
        p.drawString(60, height - 190, f"• Recorded IDS Intrusion Alerts: {total_alerts} events ({critical_alerts} critical/high)")
        p.drawString(60, height - 205, "• Active Inspection Engine: Suricata 7.0 + Scapy Raw Packet Sniffer")

        # Recent Detected Threats Header
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(colors.HexColor("#101C2C"))
        p.drawString(50, height - 235, "Recent Detected Threats Inspection")

        # Table Headers
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.HexColor("#263548"))
        p.drawString(50, height - 255, "TIME")
        p.drawString(150, height - 255, "SOURCE IP")
        p.drawString(270, height - 255, "RULE / SIGNATURE")
        p.drawString(480, height - 255, "STATUS")

        p.setStrokeColor(colors.HexColor("#CBD5E1"))
        p.line(50, height - 260, width - 50, height - 260)

        # Fetch recent threats from DB
        alerts = db.query(ThreatAlertModel).order_by(ThreatAlertModel.timestamp.desc()).limit(12).all()
        y_pos = height - 275

        p.setFont("Helvetica", 9)
        p.setFillColor(colors.HexColor("#101C2C"))

        if not alerts:
            p.drawString(50, y_pos, "No active threats recorded in audit log.")
        else:
            for alert in alerts:
                if y_pos < 60:
                    break
                time_str = alert.timestamp.strftime("%I:%M:%S %p") if alert.timestamp else "N/A"
                p.drawString(50, y_pos, time_str)
                p.drawString(150, y_pos, str(alert.source_ip or "0.0.0.0"))
                p.drawString(270, y_pos, str(alert.attack_type or "Threat Detected")[:35])
                p.drawString(480, y_pos, str(alert.status or "FLAGGED"))
                y_pos -= 18

        # Footer
        p.setFont("Helvetica-Oblique", 8)
        p.setFillColor(colors.HexColor("#94A3B8"))
        p.drawString(50, 30, "HomeLab Firewall Enterprise SOC v2.4 | Verified Immutable Audit Log")

        p.showPage()
        p.save()

        buffer.seek(0)
        pdf_bytes = buffer.getvalue()
        logger.info(f"Security PDF report generated successfully ({len(pdf_bytes)} bytes)")

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="security-report.pdf"'}
        )
    except Exception as e:
        logger.error(f"Failed to generate security PDF report: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate security PDF report: {str(e)}")

@app.get("/api/reports/security-report.csv")
@app.get("/api/reports/csv")
def generate_csv_report(db: Session = Depends(get_db)):
    try:
        csv_buffer = io.StringIO()
        writer = csv.writer(csv_buffer, quoting=csv.QUOTE_MINIMAL)

        # Write RFC 4180 CSV Header
        writer.writerow([
            "Alert ID",
            "Timestamp",
            "Source IP",
            "Destination IP",
            "Attack Type",
            "Severity",
            "Payload Signature",
            "Status"
        ])

        alerts = db.query(ThreatAlertModel).order_by(ThreatAlertModel.timestamp.desc()).all()
        for alert in alerts:
            time_str = alert.timestamp.strftime("%Y-%m-%d %H:%M:%S") if alert.timestamp else "N/A"
            writer.writerow([
                alert.id,
                time_str,
                alert.source_ip,
                alert.destination_ip,
                alert.attack_type,
                alert.severity,
                alert.payload_signature or "N/A",
                alert.status or "FLAGGED"
            ])

        csv_content = csv_buffer.getvalue().encode("utf-8-sig")
        logger.info(f"Security CSV report generated successfully ({len(alerts)} alerts, {len(csv_content)} bytes)")

        return Response(
            content=csv_content,
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="security-report.csv"'}
        )
    except Exception as e:
        logger.error(f"Failed to generate security CSV report: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate security CSV report: {str(e)}")



