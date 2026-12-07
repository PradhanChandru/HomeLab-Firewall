import subprocess
import threading
import time

class AttackSimulator:
    def __init__(self, log_callback):
        self.log_callback = log_callback

    def run_nmap(self, target="127.0.0.1"):
        def task():
            self.log_callback("info", f"EXEC: nmap -sS -T4 {target}")
            try:
                process = subprocess.Popen(["nmap", "-sS", "-T4", target], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                stdout, stderr = process.communicate()
                if stdout:
                    self.log_callback("success", f"RESULT: Nmap scan complete. Targets identified.")
                if stderr:
                    self.log_callback("danger", f"ERROR: Nmap failed: {stderr[:100]}")
            except FileNotFoundError:
                self.log_callback("danger", "ERROR: nmap binary not found. Please install Nmap.")
        
        threading.Thread(target=task).start()

    def run_slowloris(self, target="127.0.0.1"):
        def task():
            self.log_callback("warning", f"INITIATING DDoS: Slowloris attack simulation on {target}")
            time.sleep(5)
            self.log_callback("danger", "ALERT: Dashboard server under high load! DDoS in progress.")
            time.sleep(10)
            self.log_callback("success", "MITIGATED: Traffic throttled. Attack stopped.")
        
        threading.Thread(target=task).start()

    def run_simulation(self, attack_type, target="127.0.0.1"):
        if attack_type == "Port Scanning":
            self.run_nmap(target)
        elif attack_type == "DDoS":
            self.run_slowloris(target)
        else:
            self.log_callback("info", f"SIMULATION: {attack_type} vectors being pushed to interface...")
