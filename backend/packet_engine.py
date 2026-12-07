import threading
import time
from typing import Callable, Optional
from scapy.all import sniff, IP, TCP, UDP, DNS, Raw

# Layer 7 Pattern Signature Engine
SIGNATURES = {
    "SQL_INJECTION": [b"SELECT", b"UNION", b"DROP TABLE", b"' OR '1'='1"],
    "XSS_ATTACK": [b"<script>", b"javascript:", b"onerror="],
    "PATH_TRAVERSAL": [b"../..", b"..\\.."],
    "CMD_INJECTION": [b"cat /etc", b"dir c:", b"; cat", b"&& dir"],
}

class LivePacketSniffer:
    def __init__(self, broadcast_callback: Callable[[dict], None]):
        self.broadcast_callback = broadcast_callback
        self.running = False
        self._thread: Optional[threading.Thread] = None

    def _inspect_payload(self, raw_bytes: bytes):
        """Scans packet payload bytes against signature rules."""
        if not raw_bytes:
            return "ALLOWED", "INFO", "Clean Traffic Pass"

        for rule_name, patterns in SIGNATURES.items():
            for pattern in patterns:
                if pattern.lower() in raw_bytes.lower():
                    return "BLOCKED", "DANGER", f"{rule_name} Signature Match"

        return "ALLOWED", "INFO", "Clean Traffic Pass"

    def _packet_handler(self, pkt):
        """Processes each captured raw frame into unified JSON telemetry."""
        if not pkt.haslayer(IP):
            return

        src_ip = pkt[IP].src
        dst_ip = pkt[IP].dst
        protocol = "OTHER"
        src_port = 0
        dst_port = 0

        if pkt.haslayer(TCP):
            protocol = "TCP"
            src_port = pkt[TCP].sport
            dst_port = pkt[TCP].dport
            if dst_port in [80, 8080]:
                protocol = "HTTP"
            elif dst_port == 443:
                protocol = "HTTPS"
            elif dst_port == 22:
                protocol = "SSH"
        elif pkt.haslayer(UDP):
            protocol = "UDP"
            src_port = pkt[UDP].sport
            dst_port = pkt[UDP].dport
            if dst_port == 53 or src_port == 53 or pkt.haslayer(DNS):
                protocol = "DNS"

        raw_payload = bytes(pkt[Raw].load) if pkt.haslayer(Raw) else b""
        status, threat_level, rule = self._inspect_payload(raw_payload)

        timestamp_str = time.strftime("%H:%M:%S", time.localtime())

        # Build telemetry payload matching Zustand/Next.js store contract
        telemetry = {
            "event_type": "PACKET_LOG",
            "timestamp": timestamp_str,
            "data": {
                "timestamp": timestamp_str,
                "src_ip": src_ip,
                "dst_ip": dst_ip,
                "src_port": src_port,
                "dst_port": dst_port,
                "protocol": protocol,
                "payload_len": len(raw_payload),
                "status": status,
                "threat_level": threat_level,
                "rule_triggered": rule,
            }
        }

        # Dispatch real packet out-of-band to WebSocket loop
        self.broadcast_callback(telemetry)

    def start(self, interface: Optional[str] = None):
        """Starts Scapy packet capture loop in a background thread."""
        self.running = True

        def capture_loop():
            print(f"[SOC Engine] Real packet capture thread active on interface: {interface or 'Default'}")
            try:
                sniff(
                    iface=interface,
                    prn=self._packet_handler,
                    stop_filter=lambda _: not self.running,
                    filter="ip",
                    store=False
                )
            except Exception as e:
                print(f"[SOC Engine] Scapy Sniffer Error: {e}. (Ensure script is run with Administrator/Sudo privileges).")

        self._thread = threading.Thread(target=capture_loop, daemon=True)
        self._thread.start()

    def stop(self):
        self.running = False
        if self._thread:
            self._thread.join(timeout=2.0)
