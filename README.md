# HomeLab Firewall / SOC Monitoring Dashboard

> **Enterprise SOC Monitoring & Network Defense Platform for HomeLab & Local Networks**  
> Built with **Next.js 16 (React 19)**, **FastAPI**, **Scapy**, **WebSockets**, **Zustand**, and **SQLite3**.

---

## 📖 Comprehensive Project Documentation
For college viva presentation, technical architecture, detailed module breakdown, database schemas, and viva questions/answers, please see:
👉 **[PROJECT_DOCUMENTATION.md](./PROJECT_DOCUMENTATION.md)**

---

## 🚀 Quick Start Guide

### 1. Prerequisites
* **Operating System:** Windows 10/11 (64-bit)
* **Node.js:** v20+ with `npm`
* **Python:** 3.10+
* **Packet Capture Driver:** [Npcap](https://npcap.com/) (installed with *WinPcap API-compatible mode*)
* **mkcert:** Local SSL generator (`choco install mkcert` or `scoop install mkcert`)

### 2. Local SSL & Domain Setup
Open PowerShell as **Administrator**:
```powershell
mkcert -install
mkdir certificates -ErrorAction SilentlyContinue
mkcert -key-file certificates/dev-key.pem -cert-file certificates/dev.pem localhost 127.0.0.1 ::1 homelab-firewall.local
powershell -ExecutionPolicy Bypass -File scripts/setup-windows-ssl-and-hosts.ps1
```

### 3. Start the Backend Server (Terminal 1 - Administrator)
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8080 --ssl-keyfile ../certificates/dev-key.pem --ssl-certfile ../certificates/dev.pem --reload
```

### 4. Start the Frontend Dashboard (Terminal 2)
```powershell
npm install
npm run dev
```

Open your browser to:  
👉 **`https://localhost:3000`** or **`https://homelab-firewall.local:3000`**

---

## 🛡️ Core Features
* **Live Network Telemetry:** Sniffs physical Wi-Fi/Ethernet traffic via Scapy and streams frames over WebSockets.
* **Context-Aware Device Inventory:** Dynamic Layer-2 ARP sweeps and SHA256 network fingerprinting across Wi-Fi networks.
* **Evidence-Based Lifecycle:** Resolves device reachability into `ONLINE`, `RECENTLY_SEEN`, `OFFLINE`, and `HISTORICAL` states.
* **Threat Detection:** Real-time Layer-7 regex engine catching SQLi, XSS, Path Traversal, and Command Injection.
* **Attack Simulation Lab:** Safe synthetic loopback injection workbench to test IDS rules and alert triage.
* **Executive PDF & CSV Reports:** One-click compliance and audit export generation via ReportLab and jsPDF.
