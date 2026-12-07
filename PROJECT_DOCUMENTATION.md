# HomeLab Firewall & SOC Monitoring Dashboard: Comprehensive Architectural & Technical Documentation

> **Document Version:** 2.4.0  
> **Target Audience:** College Examination Committee, Viva Evaluators, Technical Recruiters, SOC Engineers, and System Architects  
> **Operating Environment:** Windows 10/11 (x64), Npcap / WinPcap, Node.js v20+, Python 3.10+  
> **Source Repository Location:** `c:\Users\pradh\Files\CIT - COLLEGE\PROJECT\HomeLab Firewall`

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Complete System Workflow](#3-complete-system-workflow)
4. [Technology Stack](#4-technology-stack)
5. [Frontend Implementation](#5-frontend-implementation)
6. [Backend Implementation](#6-backend-implementation)
7. [Detailed Module Documentation](#7-detailed-module-documentation)
8. [Comprehensive API Reference](#8-comprehensive-api-reference)
9. [Database Architecture & Schema](#9-database-architecture--schema)
10. [Security Design & Hardening](#10-security-design--hardening)
11. [Installation & Operational Run Guide](#11-installation--operational-run-guide)
12. [Real-Time Device Discovery & Network Context Engine](#12-real-time-device-discovery--network-context-engine)
13. [Testing & Quality Assurance](#13-testing--quality-assurance)
14. [Future Roadmap & Architectural Improvements](#14-future-roadmap--architectural-improvements)
15. [Academic Project Summary & Viva Examination Guide](#15-academic-project-summary--viva-examination-guide)

---

## 1. Project Overview

### 1.1 Project Name & Description
* **Project Name:** HomeLab Firewall & SOC Monitoring Dashboard (also known in backend telemetry logs as *HomeLab SOC Enterprise*).
* **Classification:** Network Security Operations Center (SOC) Monitoring Dashboard, Intrusion Detection System (IDS), and Active Defense Simulation Workbench.

### 1.2 Problem Solved
Traditional enterprise Security Information and Event Management (SIEM) systems (e.g., Splunk, IBM QRadar, Microsoft Sentinel) and industrial-grade hardware firewalls (e.g., Palo Alto Networks, Fortinet FortiGate) are inaccessible, computationally heavy, and excessively complex for homelab, student, and small-office environments. Furthermore, local networks frequently experience unmonitored lateral device connections, rogue endpoints, stale ARP cache discrepancies, and stealth attacks that standard consumer-grade ISP Wi-Fi routers silently ignore.

This project bridges that gap by providing a self-hosted, lightweight, high-performance SOC platform tailored for consumer and homelab environments. It runs natively on a host machine, captures live frames traversing local network adapters, correlates network device states across dynamic Wi-Fi networks, evaluates packet payloads against Layer-7 attack signatures, and delivers actionable security insights via a real-time reactive web interface.

### 1.3 Main Purpose
1. **Live Network Telemetry:** Capture and parse live packets (Ethernet, ARP, IPv4, TCP, UDP, ICMP, DNS, HTTP, HTTPS, SSH) directly from the host operating system's active network adapter using Scapy.
2. **Dynamic Context-Aware Device Discovery:** Inventory and audit connected local subnet devices using active Layer-2 ARP sweeps and passive packet sniffing, dynamically grouping assets by SHA256 network environment fingerprints.
3. **Deterministic State Lifecycle Management:** Resolve device reachability through a multi-tier state machine (`ONLINE`, `RECENTLY_SEEN`, `OFFLINE`, `HISTORICAL`, `BLOCKED`) to accurately differentiate between temporarily sleeping devices, permanently disconnected clients, and legacy networks.
4. **Signature-Based Threat Detection:** Inspect raw packet payloads against regular expression (regex) rules targeting OWASP Top 10 vulnerabilities (SQL Injection, Cross-Site Scripting, Path Traversal, Command Injection) and network reconnaissance sweeps.
5. **Safe Attack Simulation Workbench:** Provide controlled, self-contained synthetic attack injection to test intrusion detection rules, trigger automated alert triage workflows, and validate SOC response metrics without risking production network stability.
6. **Executive Audit & Compliance Reporting:** Generate formal, client-facing executive PDF security posture summaries and RFC 4180 compliant CSV audit logs for security compliance and incident forensics.

### 1.4 Target Users
* **Cybersecurity Students & Researchers:** Practicing network traffic analysis, packet header dissection, attack vector execution, and SIEM dashboard administration.
* **Homelab Administrators & Self-Hosters:** Monitoring local smart devices (IoT), workstations, laptops, virtual machines, and Wi-Fi guests.
* **SOC Analysts & Incident Responders:** Practicing alert triage, event correlation, false-positive mitigation, and policy enforcement.
* **Academic Reviewers & Viva Evaluators:** Assessing end-to-end full-stack systems engineering, computer networking protocols, asynchronous web architectures, and defensive cybersecurity paradigms.

### 1.5 Key Features
* **Real-Time Raw Packet Sniffing:** Background daemon utilizing Scapy to sniff raw link-layer frames, extracting source/destination IPs, source/destination ports, protocol categories, and byte lengths.
* **Sub-Second WebSocket Telemetry Streaming:** Asyncio WebSocket server broadcasting JSON event frames (`PACKET_LOG`, `THREAT_ALERT`, `NETWORK_CHANGED`) to connected browser clients with 100ms client-side batching.
* **Network Environment Fingerprinting:** Computes a SHA256 hash derived from the active Wi-Fi SSID, default gateway IP, and subnet CIDR mask, automatically isolating devices when switching wireless networks.
* **Layer-2/Layer-3 Active Hybrid Network Scanner:** Concurrent ARP broadcast emitter combined with a multithreaded ICMP/TCP socket prober designed to bypass host firewall silence and Wi-Fi AP isolation.
* **Device Inventory State Machine:** Evidence-based status reconciliation maintaining exact audit timestamps (`first_seen_at`, `last_observed_at`, `last_verified_online_at`), confidence scores (0.1 to 1.0), and missed scan counters.
* **Interactive Attack Simulation Workbench:** Controlled single-shot and continuous loop attack injection targeting synthetic sinkholes (`/api/simulate-target`) with instant terminal feedback.
* **Dynamic Security Posture Score:** Calculated weighted formula factoring total telemetry frames, blocked critical threats, and administrative host bans into a real-time health grade (0–100%).
* **Multi-Format Export Engine:** Server-side PDF generation using ReportLab, client-side PDF fallback via jsPDF, and streaming CSV data exports.
* **Local TLS/HTTPS Integration:** Custom HTTPS Node.js server and Next.js experimental HTTPS support backed by `mkcert` certificates for local domain encryption (`https://homelab-firewall.local:3000`).

### 1.6 Project Scope
* **Network Scope:** Local Area Networks (LAN) operating on private IPv4 address allocations defined by RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`).
* **Host Operating System:** Windows 10/11 x64 architecture (relies on Windows native `netsh wlan`, `route print`, `ping`, and Npcap packet drivers).
* **Transport Layer Security:** Local loopback and LAN TLS terminating via trusted development certificates.

### 1.7 Current Limitations
* **Vantage Point Packet Visibility:** Scapy running on a non-promiscuous Wi-Fi adapter on Windows can only capture unicast packets directed to/from the host machine itself, plus broadcast (ARP, DHCP) and multicast frames. Traffic routed between two external wireless devices is isolated by Wi-Fi access point switches and cannot be inspected without router port mirroring (SPAN) or ARP poisoning.
* **Privilege Requirement:** Raw packet sniffing via Scapy and raw ARP socket emissions require Windows Administrator privileges and the Npcap driver running in WinPcap compatibility mode.
* **Synthetic Attack Redirection:** Attack simulations dispatch HTTP/TCP payloads against local loopback sinkholes (`127.0.0.1:8080/api/simulate-target`) rather than weaponized exploit targets.
* **Detection Engine:** The threat engine relies on deterministic regex pattern matching and signature lists; it does not incorporate machine learning anomaly clustering, stateful TCP stream reassembly, or encrypted payload deep-packet inspection (DPI).
* **Authentication:** User authentication (JWT, OAuth2, RBAC) is currently omitted; all API endpoints and WebSocket channels are unauthenticated within the local development context.
* **Third-Party Integration Stubs:** Labels referencing *Suricata 7.0* or *Zeek DNS* in the UI reflect homelab architectural intent and signature format compatibility; actual runtime detection is handled natively by the Python regex engine and Scapy. Similarly, the router client polling provider (`RouterClientProvider`) is an extensible stub defaulted to disabled (`ROUTER_INTEGRATION_ENABLED=false`).

---

## 2. System Architecture

The project implements a modern, decoupled client-server architecture consisting of an asynchronous Python FastAPI backend, a reactive Next.js 16 frontend, an embedded SQLite database managed by SQLAlchemy, and a Scapy-based network packet sniffer daemon.

### 2.1 Complete Architectural Diagram (Mermaid)

```mermaid
flowchart TB
    subgraph Physical_Network["Physical Local Area Network (Wi-Fi / Ethernet)"]
        Router["ISP / HomeLab Wi-Fi Router (Default Gateway)"]
        Workstation["Host Workstation (HomeLab SOC Machine)"]
        Endpoints["Connected Local Devices (Phones, Laptops, IoT)"]
        Router <--> Workstation
        Router <--> Endpoints
    end

    subgraph Host_OS["Host Operating System (Windows 10/11)"]
        Npcap["Npcap / WinPcap Kernel Driver"]
        Netsh["Windows netsh WLAN & Route Table"]
        LocalSockets["Loopback Sockets (127.0.0.1)"]
    end

    subgraph Backend_Engine["FastAPI Enterprise Backend (Port 8080)"]
        Lifecycle["Lifespan Startup & Background Daemon Manager"]
        
        subgraph Sniffer_Module["Packet Capture & Inspection"]
            ScapySniffer["Scapy Sniffer Thread (LivePacketSniffer)"]
            PacketCallback["process_captured_packet() Callback"]
            ThreatRegex["Layer-7 Regex Signature Engine"]
            LiveBuffer["In-Memory Live Traffic Buffer (100 frames)"]
        end

        subgraph Discovery_Module["Network Context & Discovery"]
            NetManager["NetworkInterfaceManager (SSID / Fingerprint)"]
            ArpScanner["Layer2ArpScanner (ARP Sweep + Ping Probes)"]
            Reconciler["DeviceReconciler (State Machine & Decay)"]
        end

        subgraph Simulation_Module["Attack Simulation Engine"]
            SimRouter["Simulation Router (/api/simulation/attack)"]
            ContinuousLoop["run_continuous_attack_loop() Worker"]
            Sinkhole["Sinkhole Target (/api/simulate-target)"]
        end

        subgraph WS_Dispatch["Real-Time Dispatcher"]
            WSManager["ConnectionManager (/ws, /ws/telemetry)"]
        end

        subgraph Reporting_Engine["Reporting Services"]
            PDFGen["ReportLab PDF Generator (/api/reports/pdf)"]
            CSVGen["Streaming CSV Generator (/api/reports/csv)"]
        end

        subgraph REST_Routers["FastAPI Routers"]
            DevRouter["/api/devices"]
            NetRouter["/api/network"]
            AlertsRouter["/api/alerts"]
            ThreatsRouter["/api/threats"]
            LogsRouter["/api/logs"]
        end
    end

    subgraph Persistence["Storage Layer (SQLite3)"]
        SQLiteDB[("homelab_soc.db")]
        T_Devices["devices"]
        T_ScanLogs["scan_logs"]
        T_Observations["device_observations"]
        T_Alerts["security_alerts / threat_alerts"]
        T_Jobs["scan_jobs"]
        SQLiteDB --- T_Devices
        SQLiteDB --- T_ScanLogs
        SQLiteDB --- T_Observations
        SQLiteDB --- T_Alerts
        SQLiteDB --- T_Jobs
    end

    subgraph Frontend_App["Next.js 16 Frontend Dashboard (Port 3000)"]
        ClientShell["ClientShell & Layout Wrapper"]
        WSProvider["WebSocketProvider (100ms Batch Queue)"]
        
        subgraph State_Stores["Zustand Stores"]
            SOCStore["useSOCStore (Live Logs, Counts, Packet Stream)"]
            DeviceStore["useDeviceStore (Devices, Summary, Scan Status)"]
            FirewallStore["useFirewallStore (Shell, UI Rules, Settings)"]
        end

        subgraph UI_Pages["Pages & Dashboard Views"]
            PageOverview["/overview (System Posture & Threat Summary)"]
            PageTraffic["/traffic (Live Telemetry & Recharts)"]
            PageThreats["/threats (Detection Feed & Vectors)"]
            PageAlerts["/alerts (Security Incident Triage)"]
            PageDevices["/devices (Inventory & Evidence Status)"]
            PageSim["/simulation (Attack Simulator & Terminal)"]
            PageLogs["/logs (Immutable Audit Event Stream)"]
            PageAnalytics["/analytics (Security Analytics & Metrics)"]
            PageRules["/rules (Detection Rules & Signatures)"]
            PageSettings["/settings (Platform Settings & Buffer)"]
        end

        subgraph Client_Export["Client Export Utilities"]
            ClientPDF["jsPDF Report Generator"]
            ClientCSV["Universal CSV Exporter"]
        end
    end

    %% Network to OS
    Workstation -.-> Npcap
    Workstation -.-> Netsh

    %% OS to Backend
    Npcap --> ScapySniffer
    Netsh --> NetManager
    LocalSockets <--> Simulation_Module

    %% Backend Internal Flows
    Lifecycle --> ScapySniffer
    Lifecycle --> WSManager
    ScapySniffer --> PacketCallback
    PacketCallback --> ThreatRegex
    PacketCallback --> LiveBuffer
    PacketCallback --> WSManager
    PacketCallback --> T_Observations
    ThreatRegex --> T_Alerts
    ThreatRegex --> WSManager

    NetManager --> ArpScanner
    ArpScanner --> Reconciler
    Reconciler --> T_Devices
    Reconciler --> T_ScanLogs
    Reconciler --> T_Observations

    Simulation_Module --> Sinkhole
    Simulation_Module --> T_Alerts
    Simulation_Module --> WSManager

    REST_Routers <--> SQLiteDB
    Reporting_Engine <--> SQLiteDB

    %% Backend to Frontend (WS & HTTP)
    WSManager == "WebSocket: Telemetry & Alerts" ==> WSProvider
    REST_Routers == "HTTPS / REST API" ==> Frontend_App

    %% Frontend Internal
    WSProvider --> SOCStore
    WSProvider --> DeviceStore
    SOCStore --> UI_Pages
    DeviceStore --> UI_Pages
    FirewallStore --> UI_Pages
    UI_Pages --> Client_Export
    UI_Pages --> Reporting_Engine
```

### 2.2 End-to-End Data Flow Architecture

Data flows through three synchronized pipelines:

#### Pipeline 1: Real-Time Passive Telemetry Stream
1. **Network Frame Capture:** The host physical Wi-Fi network interface receives raw IEEE 802.11/Ethernet frames. The Windows Npcap kernel driver exposes these frames to the backend.
2. **Kernel-to-Userland Ingestion:** The Scapy `sniff()` loop running in a dedicated Python background worker thread captures frames with an `ip` BPF filter.
3. **Packet Header Parsing:** `process_captured_packet(pkt)` parses Layer-3 (`IP.src`, `IP.dst`, packet length) and Layer-4 (`TCP.sport`, `TCP.dport`, `UDP.sport`, `UDP.dport`, `ICMP`). Protocol names are categorized into `HTTPS`, `HTTP`, `SSH`, `DNS`, `TCP`, `UDP`, or `ICMP`.
4. **Deep Payload Inspection (DPI):** Raw byte payloads (`pkt[Raw].load`) are extracted and decoded via Latin-1 encoding. The string is evaluated against compiled regex signatures in `THREAT_RULES`.
5. **Intrusion Flagging & Alert Generation:** If a threat signature matches (e.g., `' OR '1'='1`):
   * An alert record is persisted to SQLite (`ThreatAlertModel` and `SecurityAlertModel`).
   * A high-priority `THREAT_ALERT` JSON frame is created.
6. **In-Memory Buffer Update:** The packet is pushed into `LIVE_TRAFFIC_BUFFER` (a sliding FIFO queue capped at 100 frames).
7. **Thread-Safe WebSocket Emission:** Synchronous Scapy threads bridge into the asynchronous event loop via `asyncio.run_coroutine_threadsafe()`. `ConnectionManager.broadcast()` broadcasts the JSON event to all connected browser WebSockets (`/ws` and `/ws/telemetry`).
8. **Client Ingestion & Batch Rendering:** The Next.js `WebSocketProvider` buffers incoming frames in a local array and flushes them in batches every 100ms into the Zustand store (`useSOCStore`), preventing browser re-render thrashing.
9. **UI Display:** Live traffic tables and Recharts area charts update smoothly in real time.

#### Pipeline 2: Evidence-Based Active Device Discovery & Reconciliation
1. **Triggering Discovery:** A scan is triggered automatically on startup or manually by the user clicking **Scan Local Network** on `/devices`.
2. **Context Determination:** `NetworkInterfaceManager` runs `netsh wlan show interfaces` to obtain the active Wi-Fi SSID and queries Scapy's OS routing table (`conf.route.routes`) to determine the active RFC 1918 private IP, gateway IP, and subnet CIDR (e.g., `192.168.1.0/24`). A SHA256 fingerprint of `ssid|gateway_ip|subnet_cidr` is computed.
3. **Layer-2 ARP Sweep:** `Layer2ArpScanner.execute_subnet_scan()` dispatches Scapy `arping()` broadcast probes across the `/24` subnet.
4. **Multithreaded Fallback Probing:** To identify endpoints that block raw ARP or reside behind Wi-Fi AP isolation (such as Android/iOS smartphones), a `ThreadPoolExecutor(max_workers=32)` concurrently issues fast Windows ICMP pings (`ping -n 1 -w 250`) and TCP handshakes across common ports (`80, 443, 8080, 53, 22`).
5. **State Reconciliation:** `DeviceReconciler.process_scan_results()` compares discovered MAC addresses against the SQLite database:
   * **Found Devices:** Updated to `ONLINE`, timestamps refreshed, confidence set to `1.0`, and direct audit evidence recorded in `device_observations`.
   * **Missing Active Network Devices:** If previously verified within `DEVICE_RECENTLY_SEEN_GRACE_SECONDS` (300s), transitioned to `RECENTLY_SEEN`. If exceeded, marked `OFFLINE`.
   * **Foreign Devices:** Devices possessing a different network fingerprint are transitioned to `HISTORICAL`.
6. **Persistence & Broadcast:** Changes are committed to `devices` and `scan_logs`, and the UI updates via store hydration.

#### Pipeline 3: Synthetic Attack Simulation Loop
1. **Simulation Dispatch:** A user selects an attack vector (e.g., SQL Injection) on `/simulation` and clicks **Transmit Vector** or **Start Attack Loop**.
2. **Local Loopback Injection:** The backend dispatches safe synthetic HTTP payloads against the local sinkhole endpoint `http://127.0.0.1:8080/api/simulate-target?...`.
3. **Sniffer Interception:** Scapy intercepts the outbound frame on the loopback socket, the regex engine flags the malicious pattern, creates a `SecurityAlertModel` record in SQLite, and fires a WebSocket `THREAT_ALERT`.
4. **Triage Interface Update:** The frontend instantly displays the new incident in `/alerts` with an `UNTRIAGED` status, ready for analyst review.

---

## 3. Complete System Workflow

The following step-by-step walkthrough describes the end-to-end operation of the platform:

```
+---------------------------------------------------------------------------------------------------+
|                                  SYSTEM STARTUP & INITIALIZATION                                  |
+---------------------------------------------------------------------------------------------------+
  1. Backend starts (uvicorn main:app --port 8080 --ssl-keyfile ... --ssl-certfile ...)
     ├── Initializes SQLite database (homelab_soc.db) and applies automated schema migrations.
     ├── Identifies physical Wi-Fi interface (e.g., Realtek Wi-Fi Adapter) from OS route table.
     ├── Spawns daemon thread running Scapy packet capture loop.
     ├── Spawns asyncio background worker: monitor_network_switch() (checks SSID every 5s).
     └── Spawns asyncio background worker: periodic_status_decay() (runs decay worker every 30s).

  2. Frontend starts (npm run dev --experimental-https or node server-https.js)
     └── Node.js loads TLS certificates, compiles Next.js App Router pages, listens on port 3000.

+---------------------------------------------------------------------------------------------------+
|                                    USER INTERACTION & DASHBOARD                                   |
+---------------------------------------------------------------------------------------------------+
  3. User navigates to https://homelab-firewall.local:3000
     ├── Root layout (layout.tsx) initializes ClientProviders.
     ├── WebSocketProvider establishes persistent TLS WebSocket to wss://127.0.0.1:8080/ws.
     ├── Header hook (useHeaderTelemetry) fetches /api/network/current and /api/alerts.
     └── Header displays: Active SSID, Subnet CIDR, Local IP, Shield Status (Active), Unread Alerts.

  4. Telemetry Stream Ingestion
     ├── Active Wi-Fi packets (DNS lookups, HTTPS sessions, ARP frames) are sniffed by Scapy.
     ├── Payloads are regex-scanned against SQLi, XSS, Path Traversal, and Command Injection rules.
     ├── Live frames are pushed into LIVE_TRAFFIC_BUFFER and broadcast over WebSocket.
     └── Frontend buffers packets in a 100ms queue, flushing them to useSOCStore.

  5. Threat Detection & Alert Creation
     ├── If malicious payload detected, backend logs ThreatAlertModel to SQLite.
     ├── WebSocket broadcasts THREAT_ALERT event.
     ├── Frontend Overview and Threat pages update counters (Critical Threats, High Threats).
     └── Alert Triage (/alerts) displays new UNTRIAGED alert with source/target IP and payload snippet.

  6. Device Inventory & Scanning Workflow
     ├── User opens /devices page.
     ├── Initial fetch retrieves inventory filtered by active network fingerprint (/api/devices?network=current).
     ├── User clicks "Scan Local Network".
     ├── Backend verifies active subnet is private RFC 1918.
     ├── Layer2ArpScanner issues ARP broadcast requests + concurrent ICMP/TCP ping sweeps.
     ├── Discovered endpoints are reconciled:
     │     ├── Responding host -> status: ONLINE, confidence: 1.0, audit log created.
     │     ├── Missed active host (<5 min) -> status: RECENTLY_SEEN.
     │     ├── Missed active host (>15 min) -> status: OFFLINE.
     │     └── Other network devices -> status: HISTORICAL.
     └── Device table refreshes showing Hostname, IP, MAC, Vendor OUI, Status, and Reason.

  7. Dynamic Wi-Fi Network Switching
     ├── Host workstation disconnects from "Home-Wi-Fi" and connects to "Mobile-Hotspot".
     ├── monitor_network_switch() detects changed SSID and new gateway IP.
     ├── Computes new SHA256 network fingerprint.
     ├── Backend broadcasts NETWORK_CHANGED event via WebSocket.
     └── Frontend displays an animated alert banner: "Network changed. Scan the newly connected Wi-Fi network."

  8. Attack Simulation Workflow
     ├── User opens /simulation, selects "SQL Injection Attempt", sets target 127.0.0.1.
     ├── Clicks "Start Attack Loop".
     ├── Background loop sends requests to /api/simulate-target?id=1' OR '1'='1 every 1.5s.
     ├── Live terminal console in browser displays transmitted bytes and HTTP 200/404 responses.
     └── Scapy sniffer detects the vector, creating live alerts on /alerts in real time.

  9. Report Generation Workflow
     ├── CSV Export: User clicks "Export CSV" on /traffic, /threats, or /logs.
     │   └── Triggers backend /api/reports/csv or client exportToCSV() for instant download.
     └── PDF Export: User clicks "Export PDF Report" in header.
         └── downloadReport() calls /api/reports/pdf. ReportLab renders executive posture,
             health score, metric summaries, and threat tables into an encrypted PDF stream.

 10. Reconnect & Error Handling
     ├── If the backend restarts, the frontend WebSocket onclose handler triggers.
     ├── Connection status flips to DISCONNECTED (red header indicator).
     ├── Reconnect loop attempts socket restoration every 3 seconds.
     └── Upon backend availability, status flips to CONNECTED; full state is re-synchronized.
+---------------------------------------------------------------------------------------------------+
```

---

## 4. Technology Stack

The following table provides an exhaustive list of all verified technologies, frameworks, and libraries implemented across the project:

| Technology / Tool | Version / Spec | Architecture Layer | Where It Is Used | Purpose & Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **Next.js** | `16.1.6` | Frontend Framework | `package.json`, `src/app/` | React framework providing App Router, server-side rendering, client component separation, and route rewrites. |
| **React** | `19.2.3` | UI Core Library | `package.json`, `src/` | Declarative UI rendering, hooks lifecycle management, and virtual DOM reconciliation. |
| **TypeScript** | `^5.0.0` | Type System | `tsconfig.json`, `src/**/*.ts` | Enforces static type safety across API responses, device states, and component contracts. |
| **Zustand** | `^5.0.11` | State Management | `src/lib/store.ts`, `src/store/` | Lightweight, un-opinionated state stores (`useSOCStore`, `useDeviceStore`, `useFirewallStore`) without Redux boilerplate. |
| **Tailwind CSS** | `^4.0.0` | Styling Engine | `src/app/globals.css`, `package.json` | Utility-first CSS framework utilizing modern design tokens, custom colors (`#101C2C`, `#174E4E`), and responsive layouts. |
| **Python** | `3.10+` | Backend Runtime | `backend/` | High-level language supporting networking sockets, multi-threading, and systems libraries. |
| **FastAPI** | `>=0.110.0` | REST API Framework | `backend/main.py`, `backend/routers/` | Asynchronous ASGI web framework providing rapid route execution, automated OpenAPI docs, and dependency injection. |
| **Uvicorn** | `>=0.28.0` | ASGI Web Server | `backend/requirements.txt` | High-performance asynchronous web server powering FastAPI with HTTP/1.1 and WebSocket protocol support. |
| **WebSockets** | `>=12.0` | Real-Time Protocol | `backend/main.py`, `src/components/ClientProviders.tsx` | Full-duplex communication channel for sub-second packet telemetry and alert dispatching. |
| **SQLite3** | `3.x Embedded` | Relational Database | `backend/homelab_soc.db`, `backend/database.py` | Serverless, zero-configuration embedded database storing device assets, audit observations, and security alerts. |
| **SQLAlchemy** | `>=2.0.0` | ORM & Query Builder | `backend/database.py`, `backend/models/` | Python Object Relational Mapper for model declarations, session management, and automated table migrations. |
| **Pydantic** | `>=2.7.0` | Data Validation | `backend/schemas/`, `backend/config.py` | Enforces strict schema typing and automated validation on API request/response models. |
| **Scapy** | `>=2.5.0` | Packet Manipulation Engine | `backend/packet_engine.py`, `backend/services/network_discovery.py` | Low-level packet capture, frame dissection, BPF filtering, and Layer-2 raw ARP socket generation. |
| **psutil** | `>=5.9.0` | System Process & Telemetry | `backend/main.py` | Inspects system-level interface metrics, RX/TX bandwidth throughput, and CPU/memory utilization. |
| **ReportLab** | `>=4.0.0` | PDF Generation Engine | `backend/main.py` (`generate_pdf_report`) | Programmatic vector PDF creation generating executive security reports with custom geometry and tables. |
| **jsPDF** | `^4.2.1` | Client PDF Generation | `src/lib/pdfReportGenerator.ts` | Client-side vector PDF generation fallback executing directly in the browser via Blob URLs. |
| **html2canvas** | `^1.4.1` | DOM Rasterizer | `package.json` | Rasterizes HTML/DOM elements into canvas elements for client-side visual report exports. |
| **Recharts** | `^3.7.0` | Data Visualization | `src/app/traffic/page.tsx`, `src/components/charts/` | Declarative charting library rendering SVG-based network throughput area charts and protocol pie charts. |
| **Lucide React** | `^0.577.0` | Iconography | `src/app/`, `src/components/` | Consistent, lightweight SVG iconography across all SOC views and navigation bars. |
| **Radix UI** | `^1.1.x – 2.1.x` | Accessible Primitives | `package.json` | Unstyled, accessible UI components (Dialogs, Dropdown Menus, Tabs, Tooltips, Progress, Switches). |
| **Framer Motion** | `^12.35.0` | Animation Library | `package.json`, `src/components/animations/` | Production-ready motion and gesture animation library for smooth UI transitions and dialog popups. |
| **Anime.js** | `^3.2.2` | Micro-Animation Engine | `package.json`, `src/components/animations/` | Lightweight JavaScript animation engine for metric counters and radar sweeps. |
| **mkcert** | Local CA CLI | TLS/HTTPS Infrastructure | `certificates/`, `server-https.js` | Generates locally-trusted SSL/TLS certificates for localhost, LAN IPs, and custom domain names. |
| **Windows Netsh & Route** | OS Native Tools | Network Context Discovery | `backend/services/network_discovery.py` | Extracts active connected Wi-Fi SSID, radio type, signal quality, and OS routing table configurations. |

---

## 5. Frontend Implementation

### 5.1 Directory Structure
```
src/
├── app/
│   ├── alerts/page.tsx               # Security Incident & Alert Triage view
│   ├── analytics/                    # Route alias to security-analytics
│   ├── attack/                       # Route alias to attack-simulation
│   ├── attack-simulation/page.tsx    # Attack Simulation lab redirect/re-export
│   ├── components/
│   │   ├── DashboardHeader.tsx       # Universal SOC top bar with live telemetry & time picker
│   │   └── DashboardLayout.tsx       # Standard application layout wrapper
│   ├── dashboard/                    # Route alias to overview
│   ├── detection-rules/page.tsx      # IDS Detection Rules management & signature toggle
│   ├── devices/page.tsx              # Evidence-based Devices & Network Inventory workbench
│   ├── events/                       # Route alias to logs
│   ├── firewall/                     # Reserved firewall rules view
│   ├── globals.css                   # Tailwind v4 theme, font variables, and custom scrollbars
│   ├── heatmap/                      # Network traffic activity heatmap view
│   ├── layout.tsx                    # Next.js root layout with Inter & JetBrains Mono fonts
│   ├── live-traffic/page.tsx         # Route re-export to traffic
│   ├── loading.tsx                   # Accessible fallback spinner & skeleton loader
│   ├── logs/page.tsx                 # Event Logs & Audit Stream with search/export
│   ├── overview/page.tsx             # Primary Security Overview dashboard (posture & quick directives)
│   ├── page.tsx                      # Application root (renders SecurityOverviewPage)
│   ├── platform-settings/page.tsx    # Engine buffer, retention, and webhook configuration
│   ├── reports/                      # Compliance and audit report exports
│   ├── rules/                        # Route alias to detection-rules
│   ├── security-alerts/page.tsx      # Route alias to alerts
│   ├── security-analytics/page.tsx   # Visual threat distributions, signature metrics, and trends
│   ├── settings/page.tsx             # Underlying platform settings component implementation
│   ├── simulation/page.tsx           # Attack Simulation execution engine with terminal logger
│   ├── threat/                       # Route alias to threats
│   ├── threat-detection/page.tsx     # Threat Workbench inspecting active vector feeds
│   ├── threats/page.tsx              # Underlying threat detection page implementation
│   └── traffic/page.tsx              # Live Network Traffic stream with Recharts visualizations
├── components/
│   ├── animations/                   # Cyber radar and micro-animation primitives
│   ├── charts/                       # Reusable Recharts charting wrappers
│   ├── dashboard/                    # Overview dashboard card components
│   ├── soc/
│   │   ├── ChartTooltip.tsx          # Custom dark tooltips for Recharts components
│   │   ├── ClientShell.tsx           # Responsive sidebar/main-content shell layout
│   │   ├── GlobalSearchModal.tsx     # Cmd+K global search popup for cross-portal navigation
│   │   ├── Header.tsx                # Legacy SOC header wrapper
│   │   ├── Navbar.tsx                # Top navigation component
│   │   ├── SeverityBadge.tsx         # Color-coded severity indicators (Critical, High, Medium, Low)
│   │   ├── Sidebar.tsx               # Primary collateral navigation bar with live status indicators
│   │   ├── SocCard.tsx               # Styled surface container for dashboard metrics
│   │   ├── SocTable.tsx              # Enterprise table wrapper with borders and zebra striping
│   │   ├── TelemetryBridge.tsx       # Live status heartbeat sync component
│   │   └── TopHeader.tsx             # Contextual header with breadcrumbs and telemetry counters
│   ├── ClientProviders.tsx           # Root provider wrapping WebSocketProvider & TimeRangeProvider
│   ├── Header.tsx                    # Fallback header component
│   └── Navbar.tsx                    # Minimal navigation bar
├── context/
│   └── TimeRangeContext.tsx          # React Context providing global time-filter state (15m, 1h, 24h, etc.)
├── hooks/
│   └── useHeaderTelemetry.ts         # Centralized hook polling network telemetry & managing WebSocket
├── lib/
│   ├── api.ts                        # Protocol-aware API and WebSocket URL resolver
│   ├── exportUtils.ts                # Client CSV generator and PDF export wrapper
│   ├── pdfReportGenerator.ts         # Pure jsPDF client-side security audit report generator
│   ├── reportDownloader.ts           # Reusable blob downloader extracting filenames from HTTP headers
│   ├── store.ts                      # Zustand state stores (useSOCStore and useFirewallStore)
│   └── utils.ts                      # ClassName merger (clsx + tailwind-merge)
├── store/
│   └── useDeviceStore.ts             # Dedicated Zustand store for device inventory, scan jobs, and Wi-Fi context
└── types/
    ├── device.ts                     # TypeScript definitions for devices, scans, and observations
    └── header.ts                     # TypeScript definitions for header telemetry and WebSocket status
```

### 5.2 Key Frontend Components & State Architecture

#### 1. WebSocket Ingestion Provider (`src/components/ClientProviders.tsx`)
Rather than forcing individual pages to manage duplicate WebSockets, `ClientProviders.tsx` registers a singleton `WebSocketProvider`. It connects to `wss://homelab-firewall.local:8080/ws` (or fallback `127.0.0.1`). Incoming `PACKET_LOG` events are pushed into an internal memory queue and flushed in 100ms intervals to `useSOCStore.addLogs()`. This prevents React component tree re-render saturation during heavy packet bursts.

#### 2. Header Telemetry Hook (`src/hooks/useHeaderTelemetry.ts`)
Controls the universal status bar in `DashboardHeader.tsx`. It issues concurrent REST requests to `/api/network/current` and `/api/alerts`, tracking the active Wi-Fi SSID, private subnet CIDR, IP address, unread triage alert count, and firewall shield status. It also listens to WebSocket alerts, instantly refreshing telemetry when an incident is logged.

#### 3. Zustand State Stores (`src/lib/store.ts` & `src/store/useDeviceStore.ts`)
* `useSOCStore`: Manages the high-speed live packet stream (`logs`), packet counters (`totalPackets`, `blockedCount`, `allowedCount`), and playback state (`isLive: boolean`).
* `useDeviceStore`: Manages network device inventory (`devices: Device[]`), network context (`summary: Summary`, `networkDetails`), scanning flags (`isScanning: boolean`), and dynamic network change notifications.
* `useFirewallStore`: Manages shell UI states (sidebar collapse, search modal, active time ranges), mocked baseline incident data, and platform settings.

#### 4. Navigation & Layout Shell (`src/components/soc/Sidebar.tsx` & `src/app/components/DashboardLayout.tsx`)
Implements an enterprise SOC dark-palette layout. The sidebar links all 10 core views with visual severity badges and real-time connection dots, featuring full responsive collapse support for mobile and tablet viewports.

---

## 6. Backend Implementation

### 6.1 Directory Structure
```
backend/
├── models/
│   ├── __init__.py                   # Centralizes database model exports
│   ├── alert.py                      # SecurityAlertModel definition (SQLAlchemy)
│   ├── device.py                     # DeviceModel and ScanLogModel definitions
│   └── observation.py                # DeviceObservationModel audit trail definition
├── routers/
│   ├── __init__.py                   # Package initialization exporting all router modules
│   ├── alerts.py                     # Incident triage endpoints (/api/alerts)
│   ├── devices.py                    # Device inventory, scan trigger, and blocking endpoints
│   ├── logs.py                       # Audit log aggregation and CSV streaming (/api/logs)
│   ├── network.py                    # Current active Wi-Fi interface details (/api/network/current)
│   ├── simulation.py                 # Single-shot attack execution endpoint (/api/simulation/attack)
│   └── threats.py                    # Threat metrics, vector breakdown, and alert analytics
├── schemas/
│   ├── __init__.py                   # Pydantic validation schemas export
│   └── device.py                     # Request/Response schemas for devices, scans, and interfaces
├── services/
│   ├── __init__.py                   # Package initialization for business logic services
│   ├── device_reconciler.py          # State machine logic, confidence scoring, and status decay
│   ├── network_discovery.py          # OS network resolution, OUI vendor lookup, Layer-2 ARP scanner
│   └── threat_engine.py              # Aggregates threat intelligence metrics from database alerts
├── __init__.py                       # Package initialization
├── config.py                         # Pydantic BaseSettings loading environment configuration
├── database.py                       # SQLAlchemy engine, SessionLocal, Base, and schema migration
├── detection_logic.py                # Legacy standalone detection regex helper
├── homelab_soc.db                    # Primary persistent SQLite database file
├── main.py                           # Application entry point, Scapy sniffer daemon, WebSockets, routes
├── packet_engine.py                  # LivePacketSniffer background thread implementation
├── requirements.txt                  # Strict Python dependency specification
├── simulator.py                      # Standalone background attack script (Nmap / Slowloris)
├── test_net_scan.py                  # Standalone CLI validation script for Scapy ARP sweeps
└── test_scapy.py                     # Fast smoke-test script verifying Scapy capture permissions
```

### 6.2 Core Backend Services & Business Logic

#### 1. FastAPI Application & Lifespan Daemon (`backend/main.py`)
`main.py` is the application entry point. Using FastAPI's async `lifespan` context manager, it orchestrates background operations:
* Initializes the database schema (`Base.metadata.create_all` and `migrate_db()`).
* Automatically identifies the primary active Wi-Fi interface via `get_active_capture_interface()`.
* Spawns `start_packet_sniffer()`, running the Scapy capture loop in a background daemon thread.
* Spawns `monitor_network_switch()`, polling `netsh` every 5 seconds to detect Wi-Fi network roaming.
* Spawns `periodic_status_decay()`, invoking `DeviceReconciler.run_background_status_decay()` every 30 seconds.

#### 2. Network Discovery Service (`backend/services/network_discovery.py`)
* `NetworkInterfaceManager`: Parses `netsh wlan show interfaces` output to capture SSID, BSSID, radio type, and signal quality. It iterates over Scapy's route table (`conf.route.routes`) to find the default gateway and active private RFC 1918 IPv4 address, filtering out virtual adapters (VirtualBox, VMware, Docker, Hyper-V, VPN tunnels). It computes a unique SHA256 network fingerprint:
  $$\text{Fingerprint} = \text{SHA256}(\text{SSID} \parallel \text{Gateway IP} \parallel \text{Subnet CIDR})$$
* `Layer2ArpScanner`: Dispatches an ARP request packet (`Ether(dst="ff:ff:ff:ff:ff:ff")/ARP(pdst=subnet)`) using Scapy's `arping()`. In parallel, candidate IPs are probed via ICMP ping and common TCP socket ports using a 32-worker `ThreadPoolExecutor`.
* `DynamicVendorResolver`: Resolves the first 3 octets (OUI) of discovered MAC addresses against known hardware manufacturers (Apple, Realtek, TP-Link, JioFiber, Intel, etc.).

#### 3. Device Reconciliation & State Machine (`backend/services/device_reconciler.py`)
Maintains deterministic asset lifecycles across dynamic network environments:
* **`ONLINE`:** Device responded to the active Layer-2 ARP sweep or generated live packet traffic within `DEVICE_TRAFFIC_ONLINE_WINDOW_SECONDS` (120s). Confidence score = `1.0`.
* **`RECENTLY_SEEN`:** Device failed to respond in the latest scan but was verified within `DEVICE_RECENTLY_SEEN_GRACE_SECONDS` (300s). Confidence score = `0.6`.
* **`OFFLINE`:** Device has not been observed for longer than `DEVICE_OFFLINE_AFTER_SECONDS` (900s). Confidence score = `0.1`.
* **`HISTORICAL`:** Device was recorded under a different network fingerprint (preserved for historical auditing, isolated from the current network inventory).
* **`BLOCKED`:** Device was administratively isolated via `/api/devices/{device_id}/toggle-block`.

#### 4. Threat Detection Engine (`backend/services/threat_engine.py`)
Aggregates live security posture by analyzing records in `SecurityAlertModel`:
* Computes severity distributions (Critical, High, Medium, Low).
* Groups attack vector occurrences (SQLi, XSS, Path Traversal, Command Injection, Port Scanning).
* Identifies top-targeted destination IPs and dynamically penalizes device confidence scores for compromised hosts.

---

## 7. Detailed Module Documentation

### 7.1 Security Overview
* **Purpose:** Acts as the executive summary cockpit for the entire SOC platform, providing instant visibility into overall security posture, traffic volume, threat counts, protocol breakdowns, and recent critical events.
* **Inputs:** Aggregated metrics from `/api/threats/summary`, alert feeds from `/api/alerts`, and real-time WebSocket events.
* **Processing Logic:** Computes a composite health score from threat volume and host blocks. Calculates protocol percentage distribution (HTTPS, DNS, ARP, etc.).
* **Backend Endpoints:** `GET /api/threats/summary`, `GET /api/alerts`.
* **Frontend Component:** `src/app/overview/page.tsx`.
* **Output Shown to Users:** System Health Posture card (100% Optimal / Elevated / Critical), Total Ingested Packets, Threat Interceptions, IDS Rule Hits, Protocol Composition progress bars, Quick Directives navigation shortcuts, and Recent High-Risk Activity table.
* **Limitations:** The health posture formula uses basic threat subtraction arithmetic rather than a full CVSS 3.1 environmental vector scoring model.

### 7.2 Live Traffic
* **Purpose:** Real-time visibility into every raw packet frame traversing the host network adapter.
* **Inputs:** Live packet ingestion from `GET /api/traffic/live` and high-speed streaming via `wss://.../ws`.
* **Processing Logic:** Parses source/destination IP and port pairs, protocol types, payload lengths, threat tags (`ALLOWED` vs `BLOCKED`), and rule triggers. Feeds an SVG area chart tracking packet rates over time.
* **Backend Endpoints:** `GET /api/traffic/live`, WebSocket `/ws`.
* **Frontend Component:** `src/app/traffic/page.tsx` (re-exported at `src/app/live-traffic/page.tsx`).
* **Output Shown to Users:** Stream control buttons (Pause / Resume), Protocol filter tabs (ALL, TCP, UDP, HTTPS, HTTP, DNS, SSH), search bar, real-time Recharts throughput area chart, protocol breakdown donut chart, and raw frame table.
* **Limitations:** Packet capture is limited to frames visible to the host adapter; encrypted TLS payload contents are not decrypted.

### 7.3 Threat Detection
* **Purpose:** Dedicated analyst workbench for monitoring and dissecting active intrusion detections and malicious packet signatures.
* **Inputs:** Data from `/api/threats/summary`, `/api/threats/events`, and WebSocket `THREAT_ALERT` messages.
* **Processing Logic:** Filters packet streams for non-`INFO` threat levels, aggregates attacks by category, and links alerts to mitigation recommendations.
* **Backend Endpoints:** `GET /api/threats/summary`, `GET /api/threats/events`.
* **Frontend Component:** `src/app/threats/page.tsx` (and `src/app/threat-detection/page.tsx`).
* **Output Shown to Users:** Active Threat Vectors cards, Severity distribution bars (Critical, High, Medium, Low), and a live threat inspection feed displaying timestamps, attack signatures, source/target IPs, and enforcement status.
* **Limitations:** Detection relies on pre-configured regex strings; evasion techniques like character encoding, polymorphism, or packet fragmentation are not reassembled.

### 7.4 Security Alerts (Incident Triage)
* **Purpose:** Formal alert triage workbench allowing SOC analysts to track, investigate, update, and close security incidents.
* **Inputs:** Real security incident records from `GET /api/alerts`.
* **Processing Logic:** Renders triaged incidents with status tracking (`UNTRIAGED`, `INVESTIGATING`, `RESOLVED`, `DISMISSED`). Analysts can mutate alert status via HTTP `PATCH`.
* **Backend Endpoints:** `GET /api/alerts`, `PATCH /api/alerts/{alert_id}`.
* **Frontend Component:** `src/app/alerts/page.tsx` (re-exported at `src/app/security-alerts/page.tsx`).
* **Output Shown to Users:** Triage alert table with color-coded severity badges, source/target IP mappings, triggered OWASP rules, raw payload snippet inspection, and triage status dropdown controls.
* **Limitations:** Single-analyst model; does not enforce multi-user audit locking or automated ticketing system (e.g., Jira, ServiceNow) webhooks.

### 7.5 Devices & Network Inventory
* **Purpose:** Discovers, inventories, and audits all local subnet endpoints connected to the active Wi-Fi network.
* **Inputs:** Device records from `GET /api/devices?network=current`, scan summary from `GET /api/devices/summary`, and scan triggers via `POST /api/devices/scans`.
* **Processing Logic:** Groups devices strictly by SHA256 network fingerprint. Executes active Layer-2 ARP scans and ping sweeps. Manages state decay transitions. Provides administrative blocking capabilities.
* **Backend Endpoints:** `GET /api/devices`, `GET /api/devices/summary`, `POST /api/devices/scans`, `GET /api/devices/{device_id}`, `POST /api/devices/{device_id}/toggle-block`, `DELETE /api/devices/{mac}`.
* **Frontend Component:** `src/app/devices/page.tsx`.
* **Output Shown to Users:** Active Wi-Fi banner with SSID and subnet CIDR, metric cards (Active Inventory, Verified Online, Recently Seen, High Risk Flagged), search and filter bar, and device inventory table displaying Hostname, IP, MAC, Vendor, Status, and Last Verified Online timestamp.
* **Limitations:** Does not actively perform deep Nmap OS fingerprinting during routine discovery; relies on MAC OUI resolution and reachability probes.

### 7.6 Attack Simulation
* **Purpose:** Provides a controlled security lab to launch safe, synthetic attack vectors against the local environment to test IDS rules and alert triage.
* **Inputs:** User selection of attack vector and target IP address.
* **Processing Logic:** Submits `POST /api/simulation/attack` or starts a background attack loop. Dispatches HTTP requests containing known attack payloads to the loopback sinkhole (`/api/simulate-target`).
* **Backend Endpoints:** `POST /api/simulation/attack`, `POST /api/attack/simulate`, `POST /api/simulation/start`, `POST /api/simulation/stop/{simulation_id}`, `GET /api/simulate-target`.
* **Frontend Component:** `src/app/simulation/page.tsx` (re-exported at `src/app/attack-simulation/page.tsx`).
* **Output Shown to Users:** Vector selector (SQL Injection, Cross-Site Scripting, Port Scanning, Path Traversal, Command Injection, DNS Tunneling), Target IP input, Single-Shot execution button, Continuous Loop toggle, and live terminal console showing execution logs.
* **Limitations:** Target must be a local loopback (`127.0.0.1`) or private RFC 1918 IP address; external public targeting is blocked by code validation.

### 7.7 Event Logs & Audit Stream
* **Purpose:** Serves as the centralized, immutable system event log stream, consolidating security alerts and clean packet observations for compliance review.
* **Inputs:** Unified audit records from `GET /api/logs?action_filter={filter}`.
* **Processing Logic:** Interleaves security alerts (marked `BLOCKED` or `ALERT`) with clean packet observations (marked `PERMITTED`). Supports filtering by action type and free-text search.
* **Backend Endpoints:** `GET /api/logs`, `GET /api/logs/export-csv`.
* **Frontend Component:** `src/app/logs/page.tsx` (re-exported at `src/app/events/page.tsx`).
* **Output Shown to Users:** Ingestion status indicator, total event counter, blocked events counter, category filter tabs (ALL, BLOCKED, ALERTS, PERMITTED), export CSV button, and audit event stream table.
* **Limitations:** Logs are queried directly from SQLite; high-volume production deployments would require partition rotation or an external time-series database.

### 7.8 Security Analytics
* **Purpose:** Visualizes historical threat trends, severity proportions, and targeted attack signatures over selectable time windows.
* **Inputs:** Analytics metrics from `GET /api/threats/alerts` (aliased to `/api/threats/analytics`).
* **Processing Logic:** Aggregates incident counts into severity distributions, identifies the most frequently triggered signatures, and charts event volume over time.
* **Backend Endpoints:** `GET /api/threats/alerts`, `GET /api/threats/analytics`.
* **Frontend Component:** `src/app/security-analytics/page.tsx` (accessible via `/analytics`).
* **Output Shown to Users:** Metric cards for Total Alerts, Critical Ratios, Top Threat Vector, and Active Signatures, accompanied by Recharts bar and line charts.
* **Limitations:** Data is compiled in-memory from existing database alerts rather than pre-aggregated in OLAP roll-up tables.

### 7.9 Detection Rules
* **Purpose:** Displays the active rule catalog, allowing analysts to view detection signatures and toggle rule enforcement.
* **Inputs:** Local rule configuration from `src/lib/store.ts` (`INITIAL_RULES`).
* **Processing Logic:** Provides client-side searching, categorization (Web App, Reconnaissance, Network Protocol, Exfiltration), and toggle switches for enabling/disabling rule evaluation.
* **Backend Endpoints:** Synchronized with `THREAT_RULES` in `backend/main.py`.
* **Frontend Component:** `src/app/detection-rules/page.tsx` (accessible via `/rules`).
* **Output Shown to Users:** Rule inventory table listing Rule Code, Rule Name, Category, Target Port, Severity, Regex Pattern snippet, and Enabled state switch.
* **Limitations:** Rule toggles in the frontend currently update local Zustand state; runtime hot-reloading of backend Python regex structures is not yet implemented.

### 7.10 Platform Settings
* **Purpose:** Configuration dashboard for tuning packet buffers, telemetry sampling, notification preferences, and memory retention policies.
* **Inputs:** User configuration forms.
* **Processing Logic:** Updates client storage parameters and allows exporting system diagnostics as a JSON bundle.
* **Backend Endpoints:** Synchronized with `backend/config.py` environment variables.
* **Frontend Component:** `src/app/settings/page.tsx` (re-exported at `src/app/platform-settings/page.tsx`).
* **Output Shown to Users:** Sliders for In-Memory Buffer Limit (100–5000), Telemetry Sampling Rate dropdown, Webhook URL input, Alert Severity Threshold dropdown, Clear In-Memory Buffer button, and Export Telemetry JSON dump button.
* **Limitations:** Configuration settings persist within client session state; dynamic writes to the backend `.env` file are intentionally restricted for security.

### 7.11 CSV Export Engine
* **Purpose:** Generates structured tabular data exports for incident response, offline spreadsheet auditing, and evidentiary archiving.
* **Inputs:** In-memory store logs or direct database queries.
* **Processing Logic:** 
  * **Backend:** Formats database records using Python's `csv.writer` with RFC 4180 quoting, returning a `StreamingResponse` or `Response` with `text/csv; charset=utf-8` and `Content-Disposition` attachment headers.
  * **Frontend:** Utility `exportToCSV()` wraps records in a UTF-8 BOM (`\uFEFF`) blob and programmatically triggers a browser download.
* **Backend Endpoints:** `GET /api/reports/csv`, `GET /api/reports/security-report.csv`, `GET /api/threats/export-csv`, `GET /api/logs/export-csv`.
* **Frontend Utilities:** `src/lib/exportUtils.ts` (`exportTelemetryCSV`, `exportThreatsCSV`, `exportDevicesCSV`).
* **Output Shown to Users:** Downloadable `.csv` files timestamped with the current generation date.
* **Limitations:** Export row counts are capped at recent database records (up to 1,000) to prevent backend memory exhaustion during massive packet captures.

### 7.12 PDF Security Report
* **Purpose:** Produces an executive-ready, client-facing PDF audit report suitable for management review, compliance audits, or academic grading.
* **Inputs:** Real-time database metrics (total devices, online hosts, blocked hosts, total alerts, critical alerts, recent threat events).
* **Processing Logic:**
  * **Backend (ReportLab):** Dynamically constructs an A4/Letter vector PDF document using `reportlab.pdfgen.canvas`. It computes a dynamic posture score, draws the navy executive banner, renders status boxes, and builds a tabular threat log.
  * **Frontend (jsPDF):** Client-side fallback (`generateClientSecurityPDF`) renders an identical PDF structure directly in the browser if the backend is unreachable.
* **Backend Endpoints:** `GET /api/reports/pdf`, `GET /api/reports/security-report.pdf`.
* **Frontend Utilities:** `src/lib/reportDownloader.ts` (`downloadReport`), `src/lib/pdfReportGenerator.ts`.
* **Output Shown to Users:** High-resolution vector PDF named `security-report.pdf` featuring the formal *HomeLab Firewall SOC Executive Security Report*, client posture badge, telemetry summaries, and threat table.
* **Limitations:** The PDF report renders up to the 12 most recent detected threats on a single page to maintain executive-summary formatting without multi-page pagination.

---

## 8. Comprehensive API Reference

The following table documents all REST API endpoints and WebSocket channels implemented in the backend application:

| HTTP Method | Endpoint URI | Component / Router | Purpose & Description | Request Parameters / Body | Response Payload Structure | Auth Required | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Root (`main.py`) | Backend health check, sniffer status, and active client count. | None | `{"status": "online", "service": "HomeLab SOC...", "active_clients": int, "sniffer_running": bool, ...}` | No | None |
| `GET` | `/api/traffic/live` | Traffic (`main.py`) | Returns up to 50 most recent raw frames from in-memory buffer. | None | `[{"id": int, "timestamp": str, "src_ip": str, "dst_ip": str, "protocol": str, "status": str, ...}]` | No | `500` |
| `GET` | `/api/devices/discovered` | Devices (`main.py`) | Returns raw un-reconciled host dictionary from sniffer memory. | None | `[{"ip": str, "mac": str, "hostname": str, "status": str, "last_seen": str}]` | No | `500` |
| `GET` | `/api/network/current-wifi` | Network (`main.py`) | Detailed Windows netsh adapter telemetry, radio type, and router data. | None | `{"ssid": str, "bssid": str, "channel": str, "signal_strength": str, "router": {...}, "this_device": {...}}` | No | `500` |
| `GET` | `/api/network/wifi-info` | Network (`main.py`) | Minimal Wi-Fi metrics (SSID, interface name, IP, RX/TX bandwidth). | None | `{"ssid": str, "interface": str, "ip_address": str, "bandwidth_rx_kbps": float, "bandwidth_tx_kbps": float}` | No | `500` |
| `GET` | `/api/network/current` | Network Router (`network.py`) | Active physical adapter details, gateway, CIDR subnet, and fingerprint. | None | `{"ssid": str, "interface_name": str, "ip_address": str, "subnet_cidr": str, "gateway_ip": str, "network_fingerprint": str}` | No | `500` |
| `GET` | `/api/devices` | Devices Router (`devices.py`) | Returns reconciled devices. Default filters by active network fingerprint. | `?network=current` or `all` | `[{"id": str, "hostname": str, "ip_address": str, "mac_address": str, "vendor": str, "status": str, "confidence_score": float, ...}]` | No | `500` |
| `GET` | `/api/devices/summary` | Devices Router (`devices.py`) | Aggregate counts of online, recently seen, offline, and historical hosts. | `?network=current` | `{"total_inventory": int, "verified_online": int, "recently_seen": int, "offline": int, "historical": int, "active_ssid": str, ...}` | No | `500` |
| `POST` | `/api/devices/scans` | Devices Router (`devices.py`) | Triggers active Layer-2 ARP broadcast sweep and ICMP/TCP ping probes. | None | `{"id": str, "scan_id": str, "status": "COMPLETED", "discovered_count": int, "verified_count": int, "duration_seconds": float}` | No | `400, 500` |
| `POST` | `/api/devices/scan` | Devices Router (`devices.py`) | Compatibility alias for triggering active network scan. | None | Matches `/api/devices/scans` response. | No | `400, 500` |
| `GET` | `/api/devices/scans/{scan_id}` | Devices Router (`devices.py`) | Retrieves status and metrics of a specific historical scan execution. | `scan_id` (Path str) | Scan log record dictionary. | No | `404, 500` |
| `GET` | `/api/devices/scan-status` | Devices Router (`devices.py`) | Compatibility alias returning the most recently executed scan log. | None | Latest scan log record dictionary. | No | `404, 500` |
| `GET` | `/api/devices/{device_id}` | Devices Router (`devices.py`) | Retrieves detailed profile for a specific host by ID, MAC, or IP. | `device_id` (Path str) | Full Device record dictionary. | No | `404, 500` |
| `GET` | `/api/devices/{device_id}/observations` | Devices Router (`devices.py`) | Returns historical audit trail observations for a specific device. | `device_id` (Path str) | `[{"id": str, "timestamp": str, "discovery_source": str, "evidence_details": str, ...}]` | No | `404, 500` |
| `POST` | `/api/devices/{device_id}/toggle-block` | Devices Router (`devices.py`) | Administratively toggles host status between `BLOCKED` and `OFFLINE`. | `device_id` (Path str) | `{"status": "SUCCESS", "message": str, "device": {...}}` | No | `404, 500` |
| `DELETE` | `/api/devices/{mac}` | Devices Router (`devices.py`) | Removes a device record permanently from the SQLite inventory. | `mac` (Path str) | `{"status": "SUCCESS", "message": str}` | No | `404, 500` |
| `GET` | `/api/alerts` | Alerts Router (`alerts.py`) | Returns all persistent security incidents ordered newest first. | None | `[{"id": str, "timestamp": str, "rule_name": str, "severity": str, "source_ip": str, "target_ip": str, "status": str, ...}]` | No | `500` |
| `PATCH` | `/api/alerts/{alert_id}` | Alerts Router (`alerts.py`) | Updates analyst triage status (`INVESTIGATING`, `RESOLVED`, `DISMISSED`). | Body: `{"status": str}` | Updated alert record. | No | `404, 500` |
| `GET` | `/api/threats/summary` | Threats Router (`threats.py`) | Real-time threat intelligence metrics compiled from database alerts. | None | `{"summary": {"total_threats_detected": int, "critical_threats": int, ...}, "vector_breakdown": {...}, "recent_threats": [...]}` | No | `500` |
| `GET` | `/api/threats/metrics` | Threats Router (`threats.py`) | Route alias to `/api/threats/summary`. | None | Matches `/api/threats/summary` response. | No | `500` |
| `GET` | `/api/threats/events` | Threats Router (`threats.py`) | Returns recent 50 threat events feed. | None | `[{"id": str, "timestamp": str, "rule_name": str, "severity": str, ...}]` | No | `500` |
| `GET` | `/api/threats/alerts` | Threats Router (`threats.py`) | Detailed distribution metrics and time-series trends for analytics view. | None | `{"total_alerts": int, "severity_distribution": {...}, "attack_signatures": [...], "event_trends": [...]}` | No | `500` |
| `GET` | `/api/threats/analytics` | Threats Router (`threats.py`) | Route alias to `/api/threats/alerts`. | None | Matches `/api/threats/alerts` response. | No | `500` |
| `GET` | `/api/threats/export-csv` | Threats Router (`threats.py`) | Streams threat alerts formatted as an RFC 4180 CSV file attachment. | None | Streaming CSV file (`threat_detections.csv`). | No | `500` |
| `GET` | `/api/logs` | Logs Router (`logs.py`) | Centralized audit stream merging alerts and clean packet observations. | `?action_filter=ALL\|BLOCKED\|ALERTS\|PERMITTED` | `{"summary": {...}, "logs": [{"event_id": str, "timestamp": str, "facility": str, "action": str, "source": str, ...}]}` | No | `500` |
| `GET` | `/api/logs/export-csv` | Logs Router (`logs.py`) | Streams audit logs formatted as an RFC 4180 CSV file attachment. | None | Streaming CSV file (`audit_logs.csv`). | No | `500` |
| `POST` | `/api/simulation/attack` | Sim Router (`simulation.py`) | Executes live attack payload, logs alert to SQLite, and fires WebSocket. | Body: `{"vector": "SQLI"\|"XSS"\|"PORT_SCAN", "target_ip": str}` | `{"status": "SUCCESS", "vector": str, "target_ip": str, "payload_bytes": int, "rule_triggered": str, "alert_id": str}` | No | `400, 500` |
| `POST` | `/api/attack/simulate` | Simulation (`main.py`) | Dispatches single-shot synthetic attack vectors to loopback sinkhole. | Body: `{"attack_type": str, "count": int, "target_ip": str}` | `{"status": "SUCCESS", "dispatched_count": int, "target": str, "attack_type": str}` | No | `400, 500` |
| `POST` | `/api/simulate-attack` | Simulation (`main.py`) | Route alias to `/api/attack/simulate`. | Body matches `/api/attack/simulate` | Matches `/api/attack/simulate` response. | No | `400, 500` |
| `POST` | `/api/simulation/start` | Simulation (`main.py`) | Spawns background thread running continuous attack loop every 1.5s. | Body: `{"attack_type": str, "target_ip": str}` | `{"status": "STARTED", "simulation_id": str, "message": str}` | No | `500` |
| `POST` | `/api/attack/start` | Simulation (`main.py`) | Route alias to `/api/simulation/start`. | Body matches `/api/simulation/start` | Matches `/api/simulation/start` response. | No | `500` |
| `POST` | `/api/simulation/stop/{id}` | Simulation (`main.py`) | Terminates an active continuous attack simulation loop worker thread. | `id` (Path str: simulation ID) | `{"status": "STOPPED", "simulation_id": str}` | No | `404, 500` |
| `POST` | `/api/attack/stop/{id}` | Simulation (`main.py`) | Route alias to `/api/simulation/stop/{id}`. | `id` (Path str: simulation ID) | Matches `/api/simulation/stop/{id}` response. | No | `404, 500` |
| `GET` | `/api/simulate-target` | Simulation (`main.py`) | Safe sinkhole endpoint capturing synthetic vectors without side-effects. | Query params: `?id=...&q=...&cmd=...` | `{"status": "CAPTURED", "detail": "Synthetic attack vector captured by sinkhole."}` | No | None |
| `GET` | `/api/reports/pdf` | Reports (`main.py`) | Programmatically renders executive PDF report via ReportLab canvas. | None | Binary PDF stream (`application/pdf`, filename="security-report.pdf"). | No | `500` |
| `GET` | `/api/reports/security-report.pdf` | Reports (`main.py`) | Direct endpoint alias to `/api/reports/pdf`. | None | Binary PDF stream. | No | `500` |
| `GET` | `/api/reports/csv` | Reports (`main.py`) | Generates security incident CSV export with UTF-8 BOM encoding. | None | CSV stream (`text/csv; charset=utf-8`, filename="security-report.csv"). | No | `500` |
| `GET` | `/api/reports/security-report.csv` | Reports (`main.py`) | Direct endpoint alias to `/api/reports/csv`. | None | CSV stream. | No | `500` |
| `GET` | `/api/v1/metrics` | Metrics (`main.py`) | Time-filtered query returning observations and alerts within time window. | `?start_time=ISO&end_time=ISO` | `{"total_observations": int, "total_alerts": int, "observations": [...], "alerts": [...]}` | No | `500` |
| `GET` | `/api/metrics` | Metrics (`main.py`) | Route alias to `/api/v1/metrics`. | `?start_time=ISO&end_time=ISO` | Matches `/api/v1/metrics` response. | No | `500` |
| `WS` | `/ws` | WebSocket (`main.py`) | Real-time full-duplex telemetry stream with ping/pong heartbeat handling. | WebSocket connection | JSON messages: `PACKET_LOG`, `THREAT_ALERT`, `NETWORK_CHANGED`. | No | Disconnect |
| `WS` | `/ws/telemetry` | WebSocket (`main.py`) | Dedicated telemetry broadcasting endpoint for header and overview feeds. | WebSocket connection | JSON messages: `PACKET_LOG`, `ALERT_GENERATED`, `THREAT_ALERT`. | No | Disconnect |

### 8.1 WebSocket Event Message Schemas

#### Event 1: `PACKET_LOG` (High-Speed Frame Broadcast)
```json
{
  "event_type": "PACKET_LOG",
  "timestamp": "02:14:32 PM",
  "data": {
    "timestamp": "02:14:32 PM",
    "src_ip": "192.168.1.45",
    "dst_ip": "1.1.1.1",
    "src_port": 53120,
    "dst_port": 53,
    "protocol": "DNS",
    "payload_len": 68,
    "status": "ALLOWED",
    "threat_level": "INFO",
    "rule_triggered": "Clean Traffic Pass"
  }
}
```

#### Event 2: `THREAT_ALERT` / `ALERT_GENERATED` (Intrusion Event)
```json
{
  "event_type": "THREAT_ALERT",
  "type": "ALERT_GENERATED",
  "timestamp": "02:15:01 PM",
  "data": {
    "id": "alt_8f2ac41e",
    "timestamp": "2026-09-19 02:15:01 PM",
    "attack_type": "SQL Injection Attempt",
    "severity": "CRITICAL",
    "source_ip": "192.168.1.88",
    "destination_ip": "127.0.0.1",
    "payload_signature": "GET /api/simulate-target?id=1' OR '1'='1",
    "status": "FLAGGED"
  }
}
```

#### Event 3: `NETWORK_CHANGED` (Wi-Fi Roaming Context Shift)
```json
{
  "type": "NETWORK_CHANGED",
  "ssid": "JioFiber-5G-Guest",
  "subnet_cidr": "192.168.29.0/24",
  "message": "Network changed. Scan the newly connected Wi-Fi network."
}
```

---

## 9. Database Architecture & Schema

The persistent storage tier uses an embedded SQLite database (`backend/homelab_soc.db`) managed via SQLAlchemy 2.0. The schema is normalized into five core models:

```mermaid
erDiagram
    devices ||--o{ device_observations : "has many"
    devices ||--o{ scan_logs : "discovered in"
    
    devices {
        string id PK "UUID or MAC"
        string mac_address UK "Hardware MAC (Index)"
        string ip_address "IPv4 Address (Index)"
        string hostname "Resolved NetBIOS/DNS Name"
        string vendor "Hardware Manufacturer OUI"
        string device_type "Host Role Classification"
        string network_fingerprint "SHA256 Environment Fingerprint"
        string ssid "Wi-Fi Network Name"
        string subnet_cidr "CIDR Notation Subnet"
        datetime first_seen_at "Initial Ingestion Timestamp"
        datetime last_observed_at "Most Recent Traffic Timestamp"
        datetime last_verified_online_at "Last Direct ARP Confirmation"
        datetime last_scan_seen_at "Timestamp of Last Scan Match"
        string last_scan_id "Foreign Scan Identifier"
        string last_discovery_source "ACTIVE_SCAN or LIVE_SNIFFER"
        string status "ONLINE | RECENTLY_SEEN | OFFLINE | HISTORICAL | BLOCKED"
        text status_reason "Deterministic Evidence String"
        datetime status_updated_at "Last State Transition Timestamp"
        integer missed_scan_count "Sequential Failed Scan Passes"
        float confidence_score "Reachability Probability (0.1 to 1.0)"
        boolean is_current_host "Flag: Workstation Running SOC"
        boolean is_gateway "Flag: Subnet Default Gateway Router"
    }

    scan_logs {
        string id PK "UUID"
        string scan_id UK "Unique Scan Run Identifier (Index)"
        string network_fingerprint "SHA256 Environment Fingerprint"
        datetime started_at "Scan Initiation Timestamp"
        datetime completed_at "Scan Completion Timestamp"
        string subnet_scanned "Target CIDR Range"
        string interface_used "Adapter Name Executing Scan"
        string status "RUNNING | COMPLETED | FAILED"
        integer discovered_count "Total Active Network Assets"
        integer verified_count "Directly Responding Hosts"
        text error_message "Failure Diagnostic String"
        float duration_seconds "Elapsed Execution Time"
    }

    device_observations {
        string id PK "UUID"
        string device_id FK "References devices.id"
        string scan_id "Associated Scan Execution ID"
        datetime timestamp "Evidence Collection Timestamp"
        string discovery_source "ACTIVE_SCAN | LIVE_TRAFFIC | PING"
        string ip_address "Observed IPv4 Address"
        string mac_address "Observed Hardware MAC"
        text evidence_details "Raw Audit Diagnostic String"
    }

    security_alerts {
        string id PK "UUID"
        datetime timestamp "Detection Timestamp (Index)"
        string rule_name "Triggered IDS Policy Name"
        string severity "CRITICAL | HIGH | MEDIUM | LOW"
        string source_ip "Attacker / Source IPv4"
        string target_ip "Target / Victim IPv4"
        string vector "Attack Category Classification"
        text payload_sample "Decoded ASCII Payload Snippet"
        string status "UNTRIAGED | INVESTIGATING | RESOLVED | DISMISSED"
        string mitigation_action "Analyst Recommended Remediation"
    }

    threat_alerts {
        string id PK "Short ID alt_xxxxxxxx"
        datetime timestamp "Detection Timestamp"
        string attack_type "Attack Signature Title"
        string severity "CRITICAL | HIGH | DANGER | WARNING"
        string source_ip "Attacking Host IPv4"
        string destination_ip "Target Host IPv4"
        string payload_signature "Raw Frame Excerpt"
        string status "ACTIVE | FLAGGED"
    }

    scan_jobs {
        string id PK "Job UUID"
        string status "PENDING | RUNNING | COMPLETED | FAILED"
        integer progress "Execution Percentage (0 to 100)"
        string target_subnet "Target Subnet Notation"
        integer devices_found "Number of Hosts Discovered"
        text error_message "Diagnostic Error String"
        datetime started_at "Job Start Timestamp"
        datetime completed_at "Job Completion Timestamp"
    }
```

### 9.1 Automated Schema Migration (`migrate_db()`)
In `backend/database.py`, the system implements an automated, self-healing SQLite schema migration function. Upon every backend boot:
1. It queries `PRAGMA table_info(devices)` and `PRAGMA table_info(scan_logs)`.
2. It verifies the presence of all current columns (including `network_fingerprint`, `confidence_score`, `last_verified_online_at`, `status_reason`, etc.).
3. If missing from an older database version, it dynamically executes `ALTER TABLE ... ADD COLUMN` statements without requiring external migration tooling like Alembic.
4. It sanitizes legacy data (e.g., ensuring `open_ports` conforms to valid JSON array syntax `[]`).

---

## 10. Security Design & Hardening

### 10.1 Transport Layer Security (TLS/HTTPS Architecture)
To eliminate browser mixed-content security blocks and ensure enterprise-grade transport security:
* **Certificate Authority:** Generated via `mkcert`, creating a locally trusted Root CA and wildcards for `localhost`, `127.0.0.1`, and `homelab-firewall.local`.
* **Node.js Frontend Server:** Runs via `server-https.js` or `next dev --experimental-https` backed by `./certificates/dev.pem` and `./certificates/dev-key.pem`.
* **Backend TLS:** Configured with matching PEM keys, ensuring all REST requests and WebSocket channels negotiate `https://` and `wss://`.
* **Local DNS Resolution:** A PowerShell automation script (`scripts/setup-windows-ssl-and-hosts.ps1`) maps `192.168.56.1` and `127.0.0.1` to `homelab-firewall.local` in `C:\Windows\System32\drivers\etc\hosts`.

### 10.2 Cross-Origin Resource Sharing (CORS) Policy
Configured in `backend/main.py`:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```
Allows the dashboard running on port 3000 to interact with backend endpoints and WebSocket sockets on port 8080.

### 10.3 Scan Boundary Protection & Subnet Validation
Active Layer-2 ARP scanning and ping sweeps pose potential risks if accidentally directed at external public networks. The platform implements multi-layer boundary constraints:
1. **RFC 1918 Private Address Validation:** Before issuing scan sweeps, `is_rfc1918_private()` and `ipaddress.ip_address(ip).is_private` check that the target belongs exclusively to private subnets (`10.0.0.0/8`, `172.16.0.0/12`, or `192.168.0.0/16`).
2. **Exclusion of Virtual & Tunnel Adapters:** `NetworkInterfaceManager.EXCLUDED_ADAPTER_KEYWORDS` explicitly skips adapters belonging to VirtualBox, VMware, Docker, Hyper-V, WireGuard, OpenVPN, and Tailscale to prevent cross-subnet scan pollution.
3. **Attack Simulation Target Validation:** `/api/simulation/attack` rejects any target IP address that does not strictly begin with `127.`, `192.168.`, or `10.`, returning HTTP 400 Bad Request.

### 10.4 Known Security Limitations (Transparency Disclosure)
* **Lack of Authentication:** There is currently no authentication or role-based access control (RBAC); anyone with network access to port 8080 or port 3000 can view telemetry or trigger scans.
* **Client Device Blocking:** The *Block Device* feature toggles an administrative flag in the SQLite database (`status = "BLOCKED"`), raising risk scores and adjusting reports. It does not actively inject Layer-2 IEEE 802.11 deauthentication frames or rewrite local Windows `nftables`/Windows Defender Firewall rules.

---

## 11. Installation & Operational Run Guide

### 11.1 Prerequisites
1. **Operating System:** Windows 10 or Windows 11 (64-bit).
2. **Node.js:** Node.js v20.x or higher with `npm`.
3. **Python:** Python 3.10, 3.11, or 3.12 (with `pip` and virtual environment support).
4. **Packet Capture Driver:** **Npcap** installed with *WinPcap API-compatible mode* enabled (download from [npcap.com](https://npcap.com/)).
5. **Local SSL Tool:** **mkcert** (installable via Chocolatey: `choco install mkcert` or Scoop: `scoop install mkcert`).

---

### 11.2 Step-by-Step Installation

#### Step 1: Clone Repository & Set Up Certificates
Open PowerShell as **Administrator**:
```powershell
# Navigate to project root
cd "c:\Users\pradh\Files\CIT - COLLEGE\PROJECT\HomeLab Firewall"

# Initialize mkcert Root CA
mkcert -install

# Create certificates directory and generate local certificates
mkdir certificates -ErrorAction SilentlyContinue
mkcert -key-file certificates/dev-key.pem -cert-file certificates/dev.pem localhost 127.0.0.1 ::1 homelab-firewall.local

# Run automated Windows hosts and CA setup script
powershell -ExecutionPolicy Bypass -File scripts/setup-windows-ssl-and-hosts.ps1
```

#### Step 2: Configure Environment Variables
Create or verify `.env` in the project root:
```env
DEVICE_SCAN_TIMEOUT_SECONDS=3
DEVICE_SCAN_CONCURRENCY=16
DEVICE_RECENTLY_SEEN_GRACE_SECONDS=300
DEVICE_OFFLINE_AFTER_SECONDS=900
DEVICE_TRAFFIC_ONLINE_WINDOW_SECONDS=120
DEVICE_SCAN_MIN_INTERVAL_SECONDS=60
ROUTER_INTEGRATION_ENABLED=false
ROUTER_HOST=192.168.1.1
```

Create or verify `.env.local` for the frontend:
```env
NEXT_PUBLIC_API_URL=https://127.0.0.1:8080
NEXT_PUBLIC_WS_URL=wss://127.0.0.1:8080/ws
BACKEND_INTERNAL_URL=https://127.0.0.1:8080
NODE_EXTRA_CA_CERTS=./certificates/rootCA.pem
```

#### Step 3: Install Frontend Dependencies
```powershell
npm install
```

#### Step 4: Install Backend Dependencies
```powershell
# Navigate to backend directory
cd backend

# Create virtual environment if not already present
python -m venv .venv

# Activate virtual environment
.venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt
```

---

### 11.3 Starting the Platform

#### Terminal 1: Start FastAPI Backend (Must Run as Administrator)
```powershell
cd "c:\Users\pradh\Files\CIT - COLLEGE\PROJECT\HomeLab Firewall\backend"
.venv\Scripts\Activate.ps1

# Start Uvicorn with TLS enabled on port 8080
uvicorn main:app --host 0.0.0.0 --port 8080 --ssl-keyfile ../certificates/dev-key.pem --ssl-certfile ../certificates/dev.pem --reload
```
*Verification:* Look for `[SOC Engine] Real packet capture thread active on interface` and `Uvicorn running on https://0.0.0.0:8080`.

#### Terminal 2: Start Next.js Frontend
```powershell
cd "c:\Users\pradh\Files\CIT - COLLEGE\PROJECT\HomeLab Firewall"

# Start Next.js with HTTPS development server
npm run dev
```
*Verification:* Open `https://localhost:3000` or `https://homelab-firewall.local:3000` in Google Chrome or Microsoft Edge.

---

### 11.4 Operational Troubleshooting

| Symptom / Error | Root Cause | Solution |
| :--- | :--- | :--- |
| **`PermissionError: [WinError 10013]` or Scapy sniffing fails** | Terminal does not have Administrator privileges. | Close PowerShell and reopen using **Run as Administrator**. |
| **`Scapy test failed: No Npcap or WinPcap found`** | Npcap kernel driver is missing. | Download and install Npcap from `npcap.com`. Ensure *Install Npcap in WinPcap API-compatible Mode* is checked. |
| **Browser shows `NET::ERR_CERT_AUTHORITY_INVALID`** | `mkcert -install` was not run, or browser root store needs refresh. | Run `mkcert -install` in Administrator terminal and restart the browser. |
| **WebSocket shows `DISCONNECTED` (Red Indicator in Header)** | Backend is offline or port 8080 TLS certificate mismatch. | Check Terminal 1 logs. Ensure backend is running with matching certificates. |
| **No devices appear on `/devices`** | Subnet has not been scanned yet, or interface is inactive. | Click **Scan Local Network** on the `/devices` page to trigger an ARP sweep. |

---

## 12. Real-Time Device Discovery & Network Context Engine

### 12.1 How the Application Detects Active Wi-Fi Networks
Rather than using hardcoded network defaults, the application inspects the host operating system dynamically via `NetworkInterfaceManager.get_active_wifi_details()`:
1. **SSID Extraction:** Executes `netsh wlan show interfaces` via `subprocess.check_output()`. Regex parses the active `SSID`, `Signal`, `Radio type`, and `Band` (e.g., 5 GHz).
2. **Physical Adapter Identification:** Iterates through Scapy's internal routing table (`conf.route.routes`), locating the default route (`dest == 0`, `gw != "0.0.0.0"`). It maps the gateway to the primary physical network adapter, filtering out virtual machine interfaces.
3. **Subnet Calculation:** Reads the workstation's assigned IP (e.g., `192.168.1.45`), truncates the final octet, and computes the `/24` subnet CIDR: `192.168.1.0/24`.
4. **Environment Fingerprinting:** Creates an immutable SHA256 digest of `ssid|gateway_ip|subnet_cidr`. When the user roams between Wi-Fi networks (e.g., moving from home Wi-Fi to a phone hotspot), the fingerprint changes, triggering automated asset isolation.

### 12.2 How Local Devices are Discovered
Discovery combines two complementary techniques:
* **Active Discovery (Layer-2 ARP Sweeps):** Transmits ARP request broadcasts across all 254 hosts on the subnet. Every responsive device returns an ARP reply containing its hardware MAC address and IP address.
* **Passive Discovery (Packet Header Telemetry):** The Scapy sniffer continuously inspects every passing packet. When an incoming or outgoing frame contains a private RFC 1918 source IP, `process_captured_packet()` automatically updates that device's `last_observed_at` timestamp in SQLite.

### 12.3 ARP Tables & The "Stale Disconnected Phone" Phenomenon
In local networking, hosts maintain an in-memory **ARP cache** mapping IP addresses to MAC addresses. 
* When a smartphone or guest laptop disconnects from the Wi-Fi network, its entry often lingers in the operating system or router ARP cache for several minutes (typically 120–900 seconds depending on OS cache expiration timers).
* If a network monitoring tool queries only the OS ARP table (`arp -a`), it will falsely report disconnected devices as active.
* **How this project solves it:** The platform issues fresh raw Layer-2 ARP request frames directly onto the wire and requires an explicit, timely ARP reply. If a device fails to reply, it is immediately transitioned to `RECENTLY_SEEN`, and then decayed to `OFFLINE` once the grace period expires.

### 12.4 Device Status Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> UNKNOWN : Initial Discovery

    UNKNOWN --> ONLINE : Layer-2 ARP Reply Received
    RECENTLY_SEEN --> ONLINE : Live Packet Traffic Observed
    OFFLINE --> ONLINE : Active Scan Verification

    ONLINE --> RECENTLY_SEEN : No Traffic for 120s / Missed in Scan
    RECENTLY_SEEN --> OFFLINE : Exceeded 300s Grace Period

    ONLINE --> HISTORICAL : Network Fingerprint Mismatch (SSID Switch)
    RECENTLY_SEEN --> HISTORICAL : Network Fingerprint Mismatch (SSID Switch)
    OFFLINE --> HISTORICAL : Network Fingerprint Mismatch (SSID Switch)

    ONLINE --> BLOCKED : Administrator Policy Block
    RECENTLY_SEEN --> BLOCKED : Administrator Policy Block
    OFFLINE --> BLOCKED : Administrator Policy Block

    BLOCKED --> OFFLINE : Administrator Unblock (Awaiting Scan)
```

### 12.5 Real-World Physical Network Constraints
* **Wi-Fi Access Point Isolation (AP Isolation):** Many public, enterprise, or guest Wi-Fi networks enable AP client isolation, preventing wireless clients from exchanging packets with one another. In such environments, ARP sweeps between two mobile clients are dropped at the access point. The platform mitigates this by using active multithreaded ICMP ping sweeps and TCP gateway probing.
* **Randomized / Private MAC Addresses:** Modern mobile operating systems (iOS 14+, Android 10+, Windows 11) default to generating randomized MAC addresses for each Wi-Fi network. If a phone reconnects with MAC randomization enabled, it appears in inventory as a new device with an unknown vendor OUI.
* **Aggressive Mobile Power-Saving Sleep Modes:** Smartphones routinely disable their Wi-Fi radios when locked to conserve battery, ignoring ICMP pings and ARP requests until a push notification wakes them. The platform's `RECENTLY_SEEN` grace period (default: 300 seconds) prevents UI flickering caused by normal mobile sleep cycles.

---

## 13. Testing & Quality Assurance

### 13.1 Actual Test Files Present in the Project

The project includes two verified backend test scripts located in `backend/`:

#### 1. `backend/test_scapy.py` (Driver & Permission Verification)
* **Code:**
  ```python
  from scapy.all import sniff
  try:
      print("[*] Testing Scapy sniffing (requires admin)...")
      sniff(count=1, timeout=5)
      print("[+] Scapy test successful.")
  except Exception as e:
      print(f"[-] Scapy test failed: {e}")
  ```
* **Execution:** Validates that Npcap is properly initialized and that the active terminal shell holds sufficient administrative privileges to open raw sockets.

#### 2. `backend/test_net_scan.py` (ARP Sweep CLI Validation)
* **Code Execution:** Dispatches an active Layer-2 ARP probe (`pdst=subnet_range`) using `srp()`. Prints discovered IPs, MAC addresses, and classified roles directly to the CLI.

---

### 13.2 Comprehensive Manual Test Matrix

| Test ID | Module Tested | Test Objective | Action Taken | Expected Result | Actual Implementation Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Backend Startup | Verify database migration and sniffer thread launch. | Run `uvicorn main:app` in Admin terminal. | `migrate_db()` executes, tables verified, Scapy sniffer thread starts. | `backend/main.py:433-446` (`lifespan`) |
| **TC-02** | WebSocket Feed | Verify real-time packet flow to browser. | Open `/traffic`, observe table and Recharts area graph. | Packets stream continuously; counters increment; no console errors. | `src/components/ClientProviders.tsx:30-60` |
| **TC-03** | Attack Simulation | Verify single-shot attack triggers alert. | On `/simulation`, select "SQL Injection", click "Transmit Vector". | Request dispatches to `/api/simulate-target`; alert appears on `/alerts`. | `backend/routers/simulation.py:19-75` |
| **TC-04** | Continuous Attack | Verify attack loop and stop trigger. | Click "Start Attack Loop", wait 5s, click "Stop Simulation". | Loop sends requests every 1.5s; terminal logs entries; stop terminates thread. | `backend/main.py:1200-1240` |
| **TC-05** | Device Discovery | Verify Layer-2 ARP network inventory. | On `/devices`, click "Scan Local Network". | Scanner probes `/24` subnet; devices table populates with IPs, MACs, and OUIs. | `backend/services/network_discovery.py:175-234` |
| **TC-06** | Status Decay | Verify transition to `RECENTLY_SEEN` and `OFFLINE`. | Disconnect a test device; wait 5 minutes; re-scan. | Disconnected host transitions from `ONLINE` to `RECENTLY_SEEN`, then `OFFLINE`. | `backend/services/device_reconciler.py:102-123` |
| **TC-07** | Network Switch | Verify network fingerprint isolation. | Switch Wi-Fi connection from one SSID to another. | Backend broadcasts `NETWORK_CHANGED`; banner alerts user; old devices become `HISTORICAL`. | `backend/main.py:98-118`, `device_reconciler.py:125-131` |
| **TC-08** | Alert Triage | Verify status mutation of security alerts. | On `/alerts`, change an alert status from `UNTRIAGED` to `RESOLVED`. | HTTP `PATCH /api/alerts/{id}` updates database; badge reflects `RESOLVED`. | `backend/routers/alerts.py:35-45` |
| **TC-09** | PDF Report Gen | Verify executive PDF download. | Click "Export PDF Report" in header. | Browser downloads `security-report.pdf`; ReportLab vector graphics render. | `backend/main.py:1348-1461` |
| **TC-10** | CSV Data Export | Verify RFC 4180 CSV export formatting. | On `/logs`, click "Export CSV". | Browser downloads `audit_logs.csv` with properly quoted headers and rows. | `backend/routers/logs.py:79-105` |

---

## 14. Future Roadmap & Architectural Improvements

### 14.1 High-Priority Architectural Enhancements
1. **User Authentication & Role-Based Access Control (RBAC):** Integrate FastAPI OAuth2 with JWT tokens and bcrypt password hashing. Differentiate between `Analyst`, `Security Engineer`, and `Administrator` roles.
2. **Active Linux / nftables Firewall Enforcement:** Extend the *Block Device* feature beyond database flagging by issuing native Linux `iptables`/`nftables` drop rules or Windows Defender Firewall commands (`netsh advfirewall firewall add rule name="Block_IP" dir=in action=block remoteip=...`).
3. **Automated Continuous Integration (CI) Test Suite:** Replace manual validation scripts with comprehensive `pytest` and `playwright` automated test suites running on GitHub Actions.
4. **Deep Packet Inspection (DPI) & TCP Stream Reassembly:** Implement stateful TCP session reassembly using Scapy's `TCPSession` to catch multi-packet fragmented payloads and evasion techniques.

### 14.2 Optional & Long-Term Enhancements
1. **Suricata / Zeek EVE-JSON Ingestion Pipeline:** Add a real Unix domain socket or Redis queue reader to ingest structured alerts directly from a live Suricata 7.0 engine.
2. **Router API Integrations (OpenWrt / pfSense / MikroTik):** Implement authenticated REST/SSH connectors in `RouterClientProvider` to pull true wireless association tables directly from network access points.
3. **Machine Learning Anomaly Detection:** Deploy an unsupervised isolation forest or autoencoder model to flag volumetric traffic spikes, beaconing intervals, and unusual port access patterns.
4. **Multi-Subnet VLAN Monitoring:** Support concurrent packet sniffing across multiple 802.1Q tagged VLAN trunk interfaces.

---

## 15. Academic Project Summary & Viva Examination Guide

### 15.1 Thirty-Second Project Pitch
> *"My project is a full-stack HomeLab Firewall and SOC Monitoring Dashboard. It solves the lack of accessible, real-time security visibility on local networks by capturing live packet frames directly from active network adapters using Scapy, streaming parsed telemetry over WebSockets to a responsive Next.js 16 dashboard, and identifying OWASP Top 10 web threats via Layer-7 regex inspection. Furthermore, it incorporates an evidence-based device inventory engine that groups hosts by unique SHA256 network fingerprints and accurately tracks device reachability across dynamic Wi-Fi environments."*

### 15.2 Two-Minute Comprehensive Project Explanation
> *"In consumer and homelab environments, standard Wi-Fi routers act as unmonitored black boxes, leaving networks vulnerable to lateral movement, unauthorized endpoint connections, and stealth attacks. Enterprise SIEM and SOC solutions are too resource-intensive and complex for small setups.*
> 
> *To solve this, I designed and built an integrated defensive platform with three core tiers: a reactive frontend, an asynchronous Python backend, and an embedded persistence layer.*
> 
> *On the backend, FastAPI coordinates background threads that sniff raw Ethernet and IPv4 frames using Scapy. Every frame is dissected down to its Layer-4 ports and protocols, while raw byte payloads are evaluated against signature rules for SQL Injection, Cross-Site Scripting, Path Traversal, and Command Injection. Detections automatically generate persistent security alerts and stream to connected browser clients over WebSockets.*
> 
> *A key innovation in the system is its evidence-based device discovery engine. Rather than relying on static IP tables or stale operating system ARP caches, the platform calculates a SHA256 fingerprint from the active SSID, default gateway IP, and subnet mask. It runs active Layer-2 ARP sweeps coupled with multithreaded ping probes, classifying endpoints into deterministic states: Online, Recently Seen, Offline, or Historical. When the host switches Wi-Fi networks, the system detects the context shift and isolates assets accordingly.*
> 
> *On the frontend, Next.js 16, TypeScript, Tailwind CSS, and Zustand provide an intuitive SOC portal featuring live traffic area charts, an alert triage workbench, an interactive attack simulation lab, and automated ReportLab PDF and CSV compliance report generators.*
> 
> *This delivers a comprehensive, self-hosted, lightweight network security monitoring solution."*

---

### 15.3 Likely Viva Questions & Model Technical Answers

#### Q1: Why did you choose Scapy for packet sniffing instead of raw Python sockets?
> **Answer:** *"Standard Python raw sockets on Windows (`socket(AF_INET, SOCK_RAW)`) have severe operating system restrictions—they cannot capture link-layer Ethernet or ARP frames, and Windows restricts raw socket creation for non-administrators without TCP/IP stack bypasses. Scapy leverages the Npcap kernel driver via WinPcap-compatible C bindings, allowing us to capture raw Layer-2 link-layer frames, inspect promiscuous traffic, and inject custom ARP broadcasts seamlessly."*

#### Q2: How do you prevent high-volume packet floods from crashing the frontend browser?
> **Answer:** *"If a WebSocket emitted a React state update for every single packet captured during a high-throughput network transfer, the browser DOM would immediately freeze due to re-render thrashing. We solved this using a two-stage batching pipeline: on the backend, packets are held in a bounded sliding FIFO buffer capped at 100 frames. On the frontend, `ClientProviders.tsx` buffers incoming WebSocket payloads in an in-memory queue and flushes them in 100-millisecond batches into our Zustand store (`useSOCStore`), maintaining a smooth 60 FPS UI experience."*

#### Q3: Why does your device inventory show phones as "Recently Seen" rather than immediately "Offline"?
> **Answer:** *"Smartphones implement aggressive battery-saving sleep cycles that temporarily power down their Wi-Fi chipsets when locked, causing them to miss periodic ARP sweeps or ICMP pings. If we used binary online/offline detection, devices would constantly flicker between states. Our `DeviceReconciler` implements a multi-tier state machine: missing devices enter a configurable 300-second grace period (`RECENTLY_SEEN`) with a lowered confidence score (0.6). Only after failing to respond for more than 900 seconds are they transitioned to `OFFLINE`."*

#### Q4: What is the purpose of the SHA256 network fingerprint?
> **Answer:** *"Homelab laptops frequently roam between networks—for example, switching between a home Wi-Fi network (`192.168.1.0/24`), a mobile hotspot (`192.168.43.0/24`), and a college network. If we stored devices strictly by IP address, IP collision would cause devices from different physical locations to overwrite one another. We compute a SHA256 hash of `SSID | Gateway IP | Subnet CIDR`. Devices belonging to previously connected networks are preserved with an isolated `HISTORICAL` status, ensuring that inventory views accurately reflect only the currently active network environment."*

#### Q5: How does your attack simulation work without weaponizing real exploits?
> **Answer:** *"The attack simulator is designed for defensive rule validation. When a user launches a simulation (such as an SQL Injection attack), the backend constructs an HTTP request containing a known attack signature—such as `' OR '1'='1`—and dispatches it against our local synthetic sinkhole endpoint (`/api/simulate-target`). Scapy intercepts the packet on the loopback adapter, the regex engine detects the signature match, logs an alert to SQLite, and streams the event to the triage dashboard. This validates the entire detection, alerting, and reporting pipeline safely without risking host or network damage."*

#### Q6: What are the primary architectural limitations of your current setup?
> **Answer:** *"The primary limitation stems from physical Wi-Fi network topology. Without router port mirroring (SPAN) or a managed switch, a single network adapter can only observe unicast traffic involving the host workstation itself, alongside broadcast and multicast packets. Traffic passing between two other wireless clients is isolated by the access point. In future work, this can be addressed by deploying lightweight forwarder agents on other endpoints or integrating directly with OpenWrt router firmware."*

---

*End of Comprehensive Project Documentation.*
