from scapy.all import sniff
try:
    print("[*] Testing Scapy sniffing (requires admin)...")
    sniff(count=1, timeout=5)
    print("[+] Scapy test successful.")
except Exception as e:
    print(f"[-] Scapy test failed: {e}")
