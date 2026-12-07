import { create } from 'zustand';

export interface PacketLog {
  timestamp: string;
  src_ip: string;
  dst_ip: string;
  src_port: number;
  dst_port: number;
  protocol: string;
  payload_len: number;
  status: 'ALLOWED' | 'BLOCKED';
  threat_level: 'INFO' | 'WARNING' | 'DANGER' | 'CRITICAL';
  rule_triggered: string;
}

interface SOCStore {
  logs: PacketLog[];
  isLive: boolean;
  totalPackets: number;
  blockedCount: number;
  allowedCount: number;
  addLog: (log: PacketLog) => void;
  addLogs: (newLogs: PacketLog[]) => void;
  setLiveStatus: (status: boolean) => void;
  clearLogs: () => void;
}

export const useSOCStore = create<SOCStore>((set) => ({
  logs: [],
  isLive: true,
  totalPackets: 0,
  blockedCount: 0,
  allowedCount: 0,

  addLog: (log) =>
    set((state) => {
      if (!state.isLive) return state;

      return {
        logs: [log, ...state.logs.slice(0, 49)],
        totalPackets: state.totalPackets + 1,
        blockedCount: log.status === 'BLOCKED' ? state.blockedCount + 1 : state.blockedCount,
        allowedCount: log.status === 'ALLOWED' ? state.allowedCount + 1 : state.allowedCount,
      };
    }),

  addLogs: (newLogs) =>
    set((state) => {
      if (!state.isLive || newLogs.length === 0) return state;

      let blockedInc = 0;
      let allowedInc = 0;
      for (let i = 0; i < newLogs.length; i++) {
        if (newLogs[i].status === 'BLOCKED') blockedInc++;
        else if (newLogs[i].status === 'ALLOWED') allowedInc++;
      }

      return {
        logs: [...newLogs, ...state.logs].slice(0, 50),
        totalPackets: state.totalPackets + newLogs.length,
        blockedCount: state.blockedCount + blockedInc,
        allowedCount: state.allowedCount + allowedInc,
      };
    }),

  setLiveStatus: (status) => set({ isLive: status }),
  clearLogs: () => set({ logs: [], totalPackets: 0, blockedCount: 0, allowedCount: 0 }),
}));

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'HEALTHY';
export type TimeRange = '15m' | '1h' | '24h' | '7d' | '30d';

export type Protocol = 'ALL' | 'TCP' | 'UDP' | 'ICMP' | 'HTTP' | 'HTTPS' | 'DNS' | 'SSH';

export interface FirewallPacketLog {
  id: string;
  timestamp: string;
  srcIp: string;
  srcPort: number;
  dstIp: string;
  dstPort: number;
  protocol: string;
  bytes: number;
  direction: 'INBOUND' | 'OUTBOUND' | 'INTERNAL';
  risk: Severity;
  action: 'ALLOW' | 'BLOCK';
  interface: string;
  signature?: string;
}

export interface ThreatIncident {
  id: string;
  title: string;
  category: 'Web Attack' | 'Authentication' | 'Reconnaissance' | 'Data Exfiltration' | 'DoS / Flood' | 'Malware / C2';
  severity: Severity;
  confidence: number;
  timestamp: string;
  sourceIp: string;
  targetIp: string;
  targetPort: number;
  status: 'ACTIVE' | 'INVESTIGATING' | 'BLOCKED' | 'RESOLVED';
  signatureId: string;
  cveReference?: string;
  payloadSnippet: string;
  timeline: { time: string; stage: string; detail: string }[];
  recommendation: string;
}

export interface SecurityAlert {
  id: string;
  hash: string;
  title: string;
  severity: Severity;
  sourceIp: string;
  targetIp: string;
  assignedAnalyst?: string;
  status: 'NEW' | 'INVESTIGATING' | 'ESCALATED' | 'RESOLVED' | 'DISMISSED';
  timestamp: string;
  timeElapsed: string;
  category: string;
}

export interface DeviceAsset {
  id: string;
  name: string;
  type: 'Infrastructure' | 'Server' | 'Workstation' | 'Mobile' | 'IoT' | 'Unknown';
  ip: string;
  mac: string;
  os: string;
  segment: string;
  interfaceName: string;
  riskScore: number;
  lastActive: string;
  status: 'ACTIVE' | 'BLOCKED' | 'ISOLATED';
}

export interface SimulationModule {
  id: string;
  title: string;
  category: string;
  description: string;
  risk: Severity;
  durationSec: number;
  targetInterface: string;
  targetSubnet: string;
  triggeredRule: string;
  status: 'IDLE' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  progress?: number;
}

export interface SimulationRecord {
  id: string;
  timestamp: string;
  scenarioName: string;
  targetSubnet: string;
  ruleTriggered: boolean;
  triggerLatency: string;
  alertsGenerated: number;
  status: 'PASSED' | 'FAILED';
}

export interface DetectionRule {
  id: string;
  ruleCode: string;
  name: string;
  description: string;
  category: 'Web Attack' | 'Authentication' | 'Reconnaissance' | 'Data Exfiltration' | 'DoS Mitigation' | 'Network Integrity';
  severity: Severity;
  protocol: 'TCP' | 'UDP' | 'ICMP' | 'ANY';
  targetPort: string;
  sourceCriteria: string;
  regexPattern: string;
  actionOnMatch: 'ALERT' | 'BLOCK' | 'LOG';
  enabled: boolean;
  lastTriggered: string;
  totalMatches: number;
}

export interface SystemEventLog {
  id: string;
  timestamp: string;
  service: 'suricata' | 'nftables' | 'sshd' | 'zeek-dns' | 'systemd' | 'kernel';
  severity: Severity;
  hostname: string;
  message: string;
  rawJson?: string;
}

export interface PlatformSettings {
  general: {
    systemName: string;
    timezone: string;
    autoUpdateRules: boolean;
  };
  interfaces: {
    name: string;
    description: string;
    ip: string;
    mac: string;
    promiscuous: boolean;
    hardwareOffload: boolean;
    status: 'UP' | 'DOWN';
  }[];
  thresholds: {
    failedAuthThreshold: number;
    windowSeconds: number;
    banDurationHours: number;
    synFloodPps: number;
  };
  retention: {
    packetRetentionDays: number;
    alertRetentionDays: number;
  };
}

interface FirewallStore {
  // Navigation & Shell State
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  searchModalOpen: boolean;
  setSearchModalOpen: (open: boolean) => void;
  timeRange: TimeRange;
  setTimeRange: (range: TimeRange) => void;

  // Overview & Telemetry
  networkHealth: number;
  monitoredInterfacesCount: number;
  totalPacketsScanned: number;
  blockedPacketsCount: number;
  throughputHistory: { time: string; inbound: number; outbound: number }[];

  // Live Traffic Feed
  isLiveTrafficPaused: boolean;
  togglePauseTraffic: () => void;
  selectedProtocolFilter: Protocol;
  setSelectedProtocolFilter: (proto: Protocol) => void;
  livePackets: FirewallPacketLog[];
  addLivePacket: (pkt: FirewallPacketLog) => void;

  // Threat Detection & Drawer
  threats: ThreatIncident[];
  selectedThreatId: string | null;
  setSelectedThreatId: (id: string | null) => void;
  updateThreatStatus: (id: string, status: ThreatIncident['status']) => void;

  // Security Alerts & Analyst Workflow
  alerts: SecurityAlert[];
  selectedAlertIds: string[];
  toggleSelectAlert: (id: string) => void;
  selectAllAlerts: (ids: string[]) => void;
  clearSelectedAlerts: () => void;
  updateAlertStatus: (id: string, status: SecurityAlert['status']) => void;
  bulkUpdateAlertStatus: (ids: string[], status: SecurityAlert['status']) => void;
  assignAnalyst: (alertIds: string[], analyst: string) => void;

  // Asset Devices
  devices: DeviceAsset[];
  toggleDeviceStatus: (id: string) => void;

  // Simulations
  simulations: SimulationModule[];
  simulationHistory: SimulationRecord[];
  activeSimulationId: string | null;
  startSimulation: (id: string) => void;
  completeSimulation: (id: string, passed: boolean) => void;

  // Event Logs
  eventLogs: SystemEventLog[];
  logSearchQuery: string;
  setLogSearchQuery: (query: string) => void;

  // Detection Rules
  rules: DetectionRule[];
  toggleRuleEnabled: (id: string) => void;
  createRule: (rule: Omit<DetectionRule, 'id' | 'lastTriggered' | 'totalMatches'>) => void;
  deleteRule: (id: string) => void;

  // Settings
  settings: PlatformSettings;
  updateSettings: (newSettings: Partial<PlatformSettings>) => void;
}

// Initial Data Seed
const INITIAL_THREATS: ThreatIncident[] = [
  {
    id: 'INC-2026-8941',
    title: 'SQL Injection Vector Identified in Authentication Endpoint',
    category: 'Web Attack',
    severity: 'CRITICAL',
    confidence: 98,
    timestamp: '2026-09-06 14:42:01 UTC',
    sourceIp: '185.220.101.5',
    targetIp: '192.168.1.2',
    targetPort: 80,
    status: 'ACTIVE',
    signatureId: 'SURICATA_ET_EXPLOIT_SQLI_UNION (SID: 2018921)',
    cveReference: 'CWE-89 / CVE-2024-3400',
    payloadSnippet: `GET /api/v1/users?id=1'%20UNION%20SELECT%20null,username,password_hash%20FROM%20admin_credentials-- HTTP/1.1\nHost: 192.168.1.2\nUser-Agent: sqlmap/1.7.2#stable\nAccept: */*`,
    timeline: [
      { time: '14:41:50', stage: 'Reconnaissance', detail: 'TCP SYN scan on target port 80/443 from 185.220.101.5' },
      { time: '14:41:58', stage: 'Endpoint Fuzzing', detail: 'Directory enumeration targeting /api/v1/ and /admin/' },
      { time: '14:42:01', stage: 'Exploit Attempt', detail: 'Injected UNION SELECT payload into user query parameter' },
      { time: '14:42:01', stage: 'IDS Interception', detail: 'Suricata Rule 2018921 fired; nftables perimeter drop triggered' }
    ],
    recommendation: 'Enforce parameterized query binding on /api/v1/users and keep perimeter IP 185.220.101.5 on the global drop list.'
  },
  {
    id: 'INC-2026-8938',
    title: 'SSH Credential Brute Force Threshold Exceeded',
    category: 'Authentication',
    severity: 'HIGH',
    confidence: 94,
    timestamp: '2026-09-06 14:40:19 UTC',
    sourceIp: '192.168.1.188',
    targetIp: '192.168.1.1',
    targetPort: 22,
    status: 'BLOCKED',
    signatureId: 'ET SCAN Potential SSH Brute Force (SID: 2001219)',
    cveReference: 'CWE-307',
    payloadSnippet: `SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6\nFailed password for invalid user admin from 192.168.1.188 port 51234 ssh2\n[52 attempts in 45 seconds recorded]`,
    timeline: [
      { time: '14:39:34', stage: 'Connection Burst', detail: '52 SSH handshakes initiated within 45 seconds' },
      { time: '14:40:19', stage: 'Threshold Exceeded', detail: 'Rate limit rule triggered (Limit: 5/min)' },
      { time: '14:40:19', stage: 'Mitigation Applied', detail: 'nftables temporary 24-hour quarantine applied to host' }
    ],
    recommendation: 'Isolate IoT device 192.168.1.188 into VLAN 20 and review potential firmware compromise.'
  },
  {
    id: 'INC-2026-8930',
    title: 'Suspicious DNS Tunneling Query Volume Detected',
    category: 'Data Exfiltration',
    severity: 'MEDIUM',
    confidence: 89,
    timestamp: '2026-09-06 14:31:12 UTC',
    sourceIp: '192.168.1.45',
    targetIp: '1.1.1.1',
    targetPort: 53,
    status: 'INVESTIGATING',
    signatureId: 'ZEEK_DNS_HIGH_ENTROPY_TXT (SID: 3004812)',
    payloadSnippet: `query: a8f9c9b1029e8471.exfil.domain-c2-tunnel.cc IN TXT\nLength: 184 bytes\nEntropy: 4.89 bits/byte`,
    timeline: [
      { time: '14:30:00', stage: 'Beaconing', detail: 'Repetitive TXT record requests at 5-second intervals' },
      { time: '14:31:12', stage: 'Entropy Alert', detail: 'Zeek detected high entropy payload exceeding normal DNS names' }
    ],
    recommendation: 'Inspect workstation process trees on 192.168.1.45 and redirect local DNS resolution strictly to Pi-hole/Unbound.'
  }
];

const INITIAL_ALERTS: SecurityAlert[] = [
  {
    id: 'ALT-1049',
    hash: '0x8f2a...c41e',
    title: 'RCE Exploit Attempt / CVE-2024-21887',
    severity: 'CRITICAL',
    sourceIp: '185.220.101.5',
    targetIp: '10.0.1.5',
    assignedAnalyst: 'Sarah Chen',
    status: 'INVESTIGATING',
    timestamp: '2026-09-06 14:42:01',
    timeElapsed: '2m ago',
    category: 'Web Attack'
  },
  {
    id: 'ALT-1048',
    hash: '0x19b2...e88a',
    title: 'SSH Authentication Brute Force Burst (>50/min)',
    severity: 'HIGH',
    sourceIp: '192.168.1.188',
    targetIp: '10.0.1.1',
    status: 'NEW',
    timestamp: '2026-09-06 14:40:19',
    timeElapsed: '4m ago',
    category: 'Authentication'
  },
  {
    id: 'ALT-1047',
    hash: '0x992c...1402',
    title: 'Outbound Cobalt Strike Beacon Pattern',
    severity: 'HIGH',
    sourceIp: '192.168.1.45',
    targetIp: '91.240.1.8',
    assignedAnalyst: 'Alex Rivera',
    status: 'ESCALATED',
    timestamp: '2026-09-06 14:35:10',
    timeElapsed: '9m ago',
    category: 'Malware / C2'
  },
  {
    id: 'ALT-1046',
    hash: '0x32ab...7710',
    title: 'Nmap Aggressive OS Fingerprint Scan (T4 Timing)',
    severity: 'MEDIUM',
    sourceIp: '45.33.32.156',
    targetIp: '192.168.1.0/24',
    status: 'NEW',
    timestamp: '2026-09-06 14:28:44',
    timeElapsed: '16m ago',
    category: 'Reconnaissance'
  },
  {
    id: 'ALT-1045',
    hash: '0x71ee...4490',
    title: 'DNS Query for Bogon Subnet IP Range',
    severity: 'LOW',
    sourceIp: '192.168.1.66',
    targetIp: '1.1.1.1',
    assignedAnalyst: 'Sarah Chen',
    status: 'RESOLVED',
    timestamp: '2026-09-06 14:15:00',
    timeElapsed: '29m ago',
    category: 'Network Integrity'
  }
];

const INITIAL_DEVICES: DeviceAsset[] = [
  {
    id: 'dev-1',
    name: 'srv-proxmox-01',
    type: 'Server',
    ip: '10.0.1.10',
    mac: 'bc:24:11:89:aa:01',
    os: 'Debian 12.5 (Proxmox VE 8.1)',
    segment: 'VLAN 10 (MGMT)',
    interfaceName: 'eth0',
    riskScore: 8,
    lastActive: 'Just now',
    status: 'ACTIVE'
  },
  {
    id: 'dev-2',
    name: 'fw-edge-pfsense',
    type: 'Infrastructure',
    ip: '192.168.1.1',
    mac: '00:e0:4c:68:01:20',
    os: 'FreeBSD 15 / pfSense Plus',
    segment: 'WAN / Gateway',
    interfaceName: 'eth0',
    riskScore: 4,
    lastActive: 'Just now',
    status: 'ACTIVE'
  },
  {
    id: 'dev-3',
    name: 'cam-front-door',
    type: 'IoT',
    ip: '192.168.20.15',
    mac: 'd8:32:14:e2:39:ff',
    os: 'Embedded Linux (RTOS v1.02)',
    segment: 'VLAN 20 (IoT Isolated)',
    interfaceName: 'eth2',
    riskScore: 74,
    lastActive: '1m ago',
    status: 'ACTIVE'
  },
  {
    id: 'dev-4',
    name: 'ws-sec-analyst',
    type: 'Workstation',
    ip: '192.168.10.45',
    mac: '00:e0:4c:68:01:22',
    os: 'Fedora 40 Workstation',
    segment: 'VLAN 10 (LAN)',
    interfaceName: 'eth1',
    riskScore: 14,
    lastActive: 'Just now',
    status: 'ACTIVE'
  },
  {
    id: 'dev-5',
    name: 'Unknown-ESP32-Rogue',
    type: 'Unknown',
    ip: '192.168.20.88',
    mac: '24:0a:c4:99:bb:12',
    os: 'Unknown RTOS',
    segment: 'VLAN 20 (IoT Isolated)',
    interfaceName: 'eth2',
    riskScore: 88,
    lastActive: '3m ago',
    status: 'BLOCKED'
  }
];

const INITIAL_SIMULATIONS: SimulationModule[] = [
  {
    id: 'sim-1',
    title: 'Port Scan Simulation (Nmap TCP SYN Probes)',
    category: 'Reconnaissance',
    description: 'Generates synthetic rapid TCP SYN scans targeting common service ports (21-1024) across the sandboxed subnet.',
    risk: 'MEDIUM',
    durationSec: 15,
    targetInterface: 'veth-sim0',
    targetSubnet: '10.99.0.0/24',
    triggeredRule: 'SURICATA_PORT_SCAN_SYN (SID: 2000537)',
    status: 'IDLE'
  },
  {
    id: 'sim-2',
    title: 'SSH Brute Force Credential Spray',
    category: 'Authentication',
    description: 'Simulates 50 synthetic invalid SSH password attempts in 30 seconds against the sandboxed OpenSSH daemon.',
    risk: 'HIGH',
    durationSec: 30,
    targetInterface: 'veth-sim0',
    targetSubnet: '10.99.0.5:22',
    triggeredRule: 'SSH_AUTH_BURST_50 (SID: 2019482)',
    status: 'IDLE'
  },
  {
    id: 'sim-3',
    title: 'Suspicious DNS High-Entropy Tunneling Probe',
    category: 'Data Exfiltration',
    description: 'Sends randomized Base64 TXT DNS queries to evaluate Zeek DNS entropy detection and frequency filters.',
    risk: 'MEDIUM',
    durationSec: 20,
    targetInterface: 'veth-sim0',
    targetSubnet: '10.99.0.1:53',
    triggeredRule: 'DNS_HIGH_ENTROPY_TXT (SID: 3004812)',
    status: 'IDLE'
  },
  {
    id: 'sim-4',
    title: 'HTTP Traffic Flood / Slowloris Emulation',
    category: 'DoS / Flood',
    description: 'Opens 500 simultaneous half-open HTTP connections to test SYN flood mitigation and rate limiter thresholds.',
    risk: 'CRITICAL',
    durationSec: 45,
    targetInterface: 'veth-sim0',
    targetSubnet: '10.99.0.2:80',
    triggeredRule: 'DOS_SYN_FLOOD_DETECT (SID: 2011044)',
    status: 'IDLE'
  },
  {
    id: 'sim-5',
    title: 'Unauthorized Rogue ARP Spoofing Emulation',
    category: 'Network Integrity',
    description: 'Broadcasts gratuitous ARP replies with mismatched MAC/IP mappings to verify ARP inspection rules.',
    risk: 'LOW',
    durationSec: 10,
    targetInterface: 'veth-sim0',
    targetSubnet: '10.99.0.254',
    triggeredRule: 'ARP_MAC_IP_MISMATCH (SID: 1000142)',
    status: 'IDLE'
  }
];

const INITIAL_SIM_HISTORY: SimulationRecord[] = [
  {
    id: 'rec-1',
    timestamp: '2026-09-06 14:20:11 UTC',
    scenarioName: 'SSH Brute Force Credential Spray',
    targetSubnet: '10.99.0.5:22',
    ruleTriggered: true,
    triggerLatency: '0.42s',
    alertsGenerated: 1,
    status: 'PASSED'
  },
  {
    id: 'rec-2',
    timestamp: '2026-09-06 13:45:00 UTC',
    scenarioName: 'Suspicious DNS Tunneling Probe',
    targetSubnet: '10.99.0.1:53',
    ruleTriggered: true,
    triggerLatency: '1.10s',
    alertsGenerated: 1,
    status: 'PASSED'
  },
  {
    id: 'rec-3',
    timestamp: '2026-09-06 11:12:33 UTC',
    scenarioName: 'HTTP Traffic Flood / Slowloris Emulation',
    targetSubnet: '10.99.0.2:80',
    ruleTriggered: true,
    triggerLatency: '0.85s',
    alertsGenerated: 2,
    status: 'PASSED'
  }
];

const INITIAL_RULES: DetectionRule[] = [
  {
    id: 'r1',
    ruleCode: 'RULE-2024-SQLI-01',
    name: 'Generic SQL Injection Union Match',
    description: 'Inspects HTTP URI and POST parameters for UNION SELECT or SQL comment patterns.',
    category: 'Web Attack',
    severity: 'CRITICAL',
    protocol: 'TCP',
    targetPort: '80, 443, 8080',
    sourceCriteria: 'EXTERNAL_WAN',
    regexPattern: `/(%27)|(')|(--)|(%23)|(#)/i`,
    actionOnMatch: 'BLOCK',
    enabled: true,
    lastTriggered: '2 mins ago',
    totalMatches: 142
  },
  {
    id: 'r2',
    ruleCode: 'RULE-2024-SSH-BRUTE',
    name: 'SSH 50 Attempts in 60s Burst Rate Limit',
    description: 'Detects and drops sources exceeding 50 failed SSH handshakes per minute.',
    category: 'Authentication',
    severity: 'HIGH',
    protocol: 'TCP',
    targetPort: '22',
    sourceCriteria: 'ANY',
    regexPattern: `sshd.*Failed password`,
    actionOnMatch: 'BLOCK',
    enabled: true,
    lastTriggered: '1 hour ago',
    totalMatches: 590
  },
  {
    id: 'r3',
    ruleCode: 'RULE-2024-DNS-ENTROPY',
    name: 'DNS High-Entropy TXT Query Exfiltration',
    category: 'Data Exfiltration',
    description: 'Flags DNS TXT lookups with entropy scores higher than 4.5 bits/byte.',
    severity: 'MEDIUM',
    protocol: 'UDP',
    targetPort: '53',
    sourceCriteria: 'INTERNAL_LAN',
    regexPattern: `^[a-zA-Z0-9+/=]{40,}\\.`,
    actionOnMatch: 'ALERT',
    enabled: true,
    lastTriggered: '18 mins ago',
    totalMatches: 67
  },
  {
    id: 'r4',
    ruleCode: 'RULE-2024-ICMP-SWEEP',
    name: 'ICMP Echo Request Sweep (>20 pkts/sec)',
    description: 'Identifies aggressive ping sweeps scanning internal private subnets.',
    category: 'Reconnaissance',
    severity: 'LOW',
    protocol: 'ICMP',
    targetPort: 'ANY',
    sourceCriteria: 'ANY',
    regexPattern: `icmp-type 8`,
    actionOnMatch: 'LOG',
    enabled: false,
    lastTriggered: '2 days ago',
    totalMatches: 1204
  }
];

const INITIAL_LOGS: SystemEventLog[] = [
  {
    id: 'EVT-9182',
    timestamp: '2026-09-06T14:42:01.002Z',
    service: 'suricata',
    severity: 'CRITICAL',
    hostname: 'fw-edge-01',
    message: '[DROP] ET EXPLOIT SQLi Match: 185.220.101.5:41298 -> 192.168.1.2:80',
    rawJson: JSON.stringify({ event_type: 'alert', src_ip: '185.220.101.5', dst_ip: '192.168.1.2', alert: { signature: 'ET EXPLOIT SQLi', severity: 1 } }, null, 2)
  },
  {
    id: 'EVT-9181',
    timestamp: '2026-09-06T14:41:59.882Z',
    service: 'nftables',
    severity: 'HIGH',
    hostname: 'fw-edge-01',
    message: 'kernel: [NFT_DROP] in:eth0 out: proto:TCP 185.220.101.5:41290 -> 192.168.1.2:80',
    rawJson: JSON.stringify({ rule: 'drop_blacklisted_ips', table: 'filter', chain: 'input', status: 'dropped' }, null, 2)
  },
  {
    id: 'EVT-9180',
    timestamp: '2026-09-06T14:40:15.110Z',
    service: 'sshd',
    severity: 'HIGH',
    hostname: 'srv-auth-02',
    message: 'Failed password for root from 192.168.1.188 port 54102 ssh2 [Attempt 50/50]',
    rawJson: JSON.stringify({ app: 'sshd', user: 'root', ip: '192.168.1.188', result: 'FAILURE' }, null, 2)
  },
  {
    id: 'EVT-9179',
    timestamp: '2026-09-06T14:38:00.412Z',
    service: 'zeek-dns',
    severity: 'MEDIUM',
    hostname: 'fw-edge-01',
    message: 'High entropy DNS query detected: a8f9c9b1029e.tunnel-c2.cc (4.89 bits/byte)',
    rawJson: JSON.stringify({ proto: 'dns', query: 'a8f9c9b1029e.tunnel-c2.cc', qtype: 'TXT', entropy: 4.89 }, null, 2)
  },
  {
    id: 'EVT-9178',
    timestamp: '2026-09-06T14:35:22.901Z',
    service: 'systemd',
    severity: 'LOW',
    hostname: 'srv-auth-02',
    message: 'pam_unix(systemd-user:session): session opened for user soc-admin by (uid=0)',
    rawJson: JSON.stringify({ uid: 0, user: 'soc-admin', action: 'session_open' }, null, 2)
  }
];

const INITIAL_PACKETS: FirewallPacketLog[] = [
  {
    id: 'pkt-1',
    timestamp: '14:45:02.104',
    srcIp: '192.168.1.105',
    srcPort: 54210,
    dstIp: '142.250.190.46',
    dstPort: 443,
    protocol: 'HTTPS',
    bytes: 1420,
    direction: 'OUTBOUND',
    risk: 'HEALTHY',
    action: 'ALLOW',
    interface: 'eth0'
  },
  {
    id: 'pkt-2',
    timestamp: '14:45:01.992',
    srcIp: '185.220.101.5',
    srcPort: 41298,
    dstIp: '192.168.1.2',
    dstPort: 80,
    protocol: 'HTTP',
    bytes: 4096,
    direction: 'INBOUND',
    risk: 'CRITICAL',
    action: 'BLOCK',
    interface: 'eth0',
    signature: 'SURICATA_ET_EXPLOIT_SQLI_UNION'
  },
  {
    id: 'pkt-3',
    timestamp: '14:45:01.411',
    srcIp: '192.168.1.45',
    srcPort: 53312,
    dstIp: '1.1.1.1',
    dstPort: 53,
    protocol: 'DNS',
    bytes: 148,
    direction: 'OUTBOUND',
    risk: 'MEDIUM',
    action: 'ALLOW',
    interface: 'eth1'
  },
  {
    id: 'pkt-4',
    timestamp: '14:45:00.810',
    srcIp: '45.33.32.156',
    srcPort: 60124,
    dstIp: '192.168.1.1',
    dstPort: 22,
    protocol: 'SSH',
    bytes: 64,
    direction: 'INBOUND',
    risk: 'HIGH',
    action: 'BLOCK',
    interface: 'eth0'
  },
  {
    id: 'pkt-5',
    timestamp: '14:45:00.201',
    srcIp: '10.0.4.15',
    srcPort: 49152,
    dstIp: '10.0.4.1',
    dstPort: 445,
    protocol: 'TCP',
    bytes: 892,
    direction: 'INTERNAL',
    risk: 'LOW',
    action: 'ALLOW',
    interface: 'eth1'
  }
];

const INITIAL_THROUGHPUT = [
  { time: '14:00', inbound: 24, outbound: 18 },
  { time: '14:05', inbound: 32, outbound: 22 },
  { time: '14:10', inbound: 28, outbound: 19 },
  { time: '14:15', inbound: 45, outbound: 31 },
  { time: '14:20', inbound: 38, outbound: 28 },
  { time: '14:25', inbound: 52, outbound: 36 },
  { time: '14:30', inbound: 64, outbound: 42 },
  { time: '14:35', inbound: 48, outbound: 33 },
  { time: '14:40', inbound: 58, outbound: 39 },
  { time: '14:45', inbound: 72, outbound: 48 }
];

export const useFirewallStore = create<FirewallStore>((set, get) => ({
  // Shell
  sidebarCollapsed: false,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  searchModalOpen: false,
  setSearchModalOpen: (open) => set({ searchModalOpen: open }),
  timeRange: '1h',
  setTimeRange: (range) => set({ timeRange: range }),

  // Telemetry
  networkHealth: 88,
  monitoredInterfacesCount: 12,
  totalPacketsScanned: 1482934,
  blockedPacketsCount: 18432,
  throughputHistory: INITIAL_THROUGHPUT,

  // Live Traffic
  isLiveTrafficPaused: false,
  togglePauseTraffic: () => set((s) => ({ isLiveTrafficPaused: !s.isLiveTrafficPaused })),
  selectedProtocolFilter: 'ALL',
  setSelectedProtocolFilter: (proto) => set({ selectedProtocolFilter: proto }),
  livePackets: INITIAL_PACKETS,
  addLivePacket: (pkt) => set((s) => {
    if (s.isLiveTrafficPaused) return s;
    return {
      livePackets: [pkt, ...s.livePackets.slice(0, 49)],
      totalPacketsScanned: s.totalPacketsScanned + 1,
      blockedPacketsCount: pkt.action === 'BLOCK' ? s.blockedPacketsCount + 1 : s.blockedPacketsCount
    };
  }),

  // Threats
  threats: INITIAL_THREATS,
  selectedThreatId: 'INC-2026-8941',
  setSelectedThreatId: (id) => set({ selectedThreatId: id }),
  updateThreatStatus: (id, status) => set((s) => ({
    threats: s.threats.map((t) => (t.id === id ? { ...t, status } : t))
  })),

  // Alerts
  alerts: INITIAL_ALERTS,
  selectedAlertIds: [],
  toggleSelectAlert: (id) => set((s) => ({
    selectedAlertIds: s.selectedAlertIds.includes(id)
      ? s.selectedAlertIds.filter((item) => item !== id)
      : [...s.selectedAlertIds, id]
  })),
  selectAllAlerts: (ids) => set({ selectedAlertIds: ids }),
  clearSelectedAlerts: () => set({ selectedAlertIds: [] }),
  updateAlertStatus: (id, status) => set((s) => ({
    alerts: s.alerts.map((a) => (a.id === id ? { ...a, status } : a))
  })),
  bulkUpdateAlertStatus: (ids, status) => set((s) => ({
    alerts: s.alerts.map((a) => (ids.includes(a.id) ? { ...a, status } : a)),
    selectedAlertIds: []
  })),
  assignAnalyst: (alertIds, analyst) => set((s) => ({
    alerts: s.alerts.map((a) => (alertIds.includes(a.id) ? { ...a, assignedAnalyst: analyst } : a)),
    selectedAlertIds: []
  })),

  // Devices
  devices: INITIAL_DEVICES,
  toggleDeviceStatus: (id) => set((s) => ({
    devices: s.devices.map((d) => (d.id === id ? { ...d, status: d.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE' } : d))
  })),

  // Simulations
  simulations: INITIAL_SIMULATIONS,
  simulationHistory: INITIAL_SIM_HISTORY,
  activeSimulationId: null,
  startSimulation: (id) => {
    set((s) => ({
      activeSimulationId: id,
      simulations: s.simulations.map((sim) => (sim.id === id ? { ...sim, status: 'RUNNING', progress: 0 } : sim))
    }));
  },
  completeSimulation: (id, passed) => {
    const sim = get().simulations.find((s) => s.id === id);
    if (!sim) return;

    const newRecord: SimulationRecord = {
      id: `rec-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      scenarioName: sim.title,
      targetSubnet: sim.targetSubnet,
      ruleTriggered: passed,
      triggerLatency: (0.3 + Math.random() * 0.8).toFixed(2) + 's',
      alertsGenerated: passed ? 1 : 0,
      status: passed ? 'PASSED' : 'FAILED'
    };

    set((s) => ({
      activeSimulationId: null,
      simulations: s.simulations.map((item) => (item.id === id ? { ...item, status: passed ? 'COMPLETED' : 'FAILED' } : item)),
      simulationHistory: [newRecord, ...s.simulationHistory]
    }));
  },

  // Event Logs
  eventLogs: INITIAL_LOGS,
  logSearchQuery: '',
  setLogSearchQuery: (query) => set({ logSearchQuery: query }),

  // Rules
  rules: INITIAL_RULES,
  toggleRuleEnabled: (id) => set((s) => ({
    rules: s.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
  })),
  createRule: (rule) => set((s) => ({
    rules: [
      {
        ...rule,
        id: `r-${Date.now()}`,
        lastTriggered: 'Never',
        totalMatches: 0
      },
      ...s.rules
    ]
  })),
  deleteRule: (id) => set((s) => ({
    rules: s.rules.filter((r) => r.id !== id)
  })),

  // Settings
  settings: {
    general: {
      systemName: 'HomeLab-SOC-Core-01',
      timezone: 'UTC',
      autoUpdateRules: true
    },
    interfaces: [
      {
        name: 'eth0',
        description: 'WAN Primary Gateway',
        ip: '192.168.1.254/24',
        mac: '00:e0:4c:68:01:20',
        promiscuous: true,
        hardwareOffload: true,
        status: 'UP'
      },
      {
        name: 'eth1',
        description: 'LAN Subnet Trunk',
        ip: '10.0.1.1/24',
        mac: '00:e0:4c:68:01:21',
        promiscuous: true,
        hardwareOffload: true,
        status: 'UP'
      },
      {
        name: 'eth2',
        description: 'Isolated IoT VLAN 20',
        ip: '192.168.20.1/24',
        mac: '00:e0:4c:68:01:22',
        promiscuous: true,
        hardwareOffload: false,
        status: 'UP'
      }
    ],
    thresholds: {
      failedAuthThreshold: 50,
      windowSeconds: 60,
      banDurationHours: 24,
      synFloodPps: 1000
    },
    retention: {
      packetRetentionDays: 7,
      alertRetentionDays: 90
    }
  },
  updateSettings: (newSettings) => set((s) => ({
    settings: { ...s.settings, ...newSettings }
  }))
}));
