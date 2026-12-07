import socket
import subprocess
import platform
import re
from scapy.all import ARP, Ether, srp

def scan_real_network():
    # 1. Resolve Local Host IP & Private Subnet
    wifi_ssid = "Unknown / Ethernet"
    try:
        output = subprocess.check_output("netsh wlan show interfaces", shell=True, text=True, errors="ignore")
        ssid_match = re.search(r"^\s*SSID\s*:\s*(.+)$", output, re.MULTILINE)
        if ssid_match:
            wifi_ssid = ssid_match.group(1).strip()
    except Exception:
        pass

    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
    except Exception:
        local_ip = "127.0.0.1"
    
    subnet_range = ".".join(local_ip.split(".")[:3]) + ".0/24"
    gateway_ip = ".".join(local_ip.split(".")[:3]) + ".1"

    print("==================================================")
    print("      REAL-TIME NETWORK DISCOVERY TEST RUN       ")
    print("==================================================")
    print(f"[+] Active Wi-Fi SSID   : {wifi_ssid}")
    print(f"[+] Local Workstation IP: {local_ip}")
    print(f"[+] Default Gateway IP  : {gateway_ip}")
    print(f"[+] Target Subnet Range : {subnet_range}")
    print("--------------------------------------------------")
    print("[*] Emitting Scapy Layer-2 ARP Broadcast Probes...")

    # 2. Dispatch Scapy ARP Broadcast Packets
    try:
        arp = ARP(pdst=subnet_range)
        ether = Ether(dst="ff:ff:ff:ff:ff:ff")
        packet = ether / arp

        answered, _ = srp(packet, timeout=3, verbose=False)

        print(f"\n[+] DISCOVERED LIVE DEVICES ({len(answered)} Responsive Hosts):")
        print(f"{'IP ADDRESS':<16} | {'MAC ADDRESS':<18} | {'CLASSIFIED ROLE'}")
        print("-" * 65)

        for sent, received in answered:
            ip = received.psrc
            mac = received.hwsrc.upper()
            
            if ip == gateway_ip:
                role = "Gateway Router"
            elif ip == local_ip:
                role = "This Host Workstation"
            else:
                role = "Connected Wi-Fi Client / Smartphone / IoT"

            print(f"{ip:<16} | {mac:<18} | {role}")
            
    except Exception as err:
        print(f"\n[!] Error emitting raw ARP frames: {err}")
        print("[!] Ensure VS Code / Terminal is running with Administrator privileges and Npcap is installed.")

if __name__ == "__main__":
    scan_real_network()
