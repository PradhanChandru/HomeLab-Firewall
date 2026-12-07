import re

class DetectionLogic:
    def __init__(self):
        self.signatures = {
            "SQL Injection": [
                r"union.*select",
                r"select.*from",
                r"insert.*into",
                r"drop.*table",
                r"'.*or.*1=1"
            ],
            "XSS": [
                r"<script>",
                r"javascript:",
                r"onload=",
                r"alert\("
            ]
        }

    def analyze_payload(self, payload):
        if not payload:
            return None

        for pattern in self.signatures["SQL Injection"]:
            if re.search(pattern, payload, re.IGNORECASE):
                return "SQL Injection"

        for pattern in self.signatures["XSS"]:
            if re.search(pattern, payload, re.IGNORECASE):
                return "XSS"

        return None

    def check_packet(self, src_ip, dst_ip, port, payload=None):
        attack_type = self.analyze_payload(payload)
        if attack_type:
            return {
                "level": "blocked",
                "message": f"CRITICAL: {attack_type} detected from {src_ip} targeting port {port}.",
                "ip": src_ip,
                "port": port,
                "type": attack_type
            }
        return None
