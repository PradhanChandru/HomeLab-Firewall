export interface Device {
  id: string;
  hostname: string;
  ip_address: string;
  mac_address: string;
  vendor: string;
  device_type: string;
  network_fingerprint: string;
  ssid: string;
  subnet_cidr: string;
  first_seen_at: string;
  last_observed_at: string;
  last_verified_online_at?: string;
  last_scan_seen_at?: string;
  last_scan_id?: string;
  last_discovery_source?: string;
  status: 'ONLINE' | 'RECENTLY_SEEN' | 'OFFLINE' | 'HISTORICAL' | 'UNKNOWN' | 'BLOCKED';
  status_reason: string;
  status_updated_at?: string;
  missed_scan_count?: number;
  confidence_score: number;
  is_current_host: boolean;
  is_gateway: boolean;

  // Optional compatibility fields
  risk_level?: 'LOW' | 'MEDIUM' | 'HIGH' | 'Normal' | string;
  risk_score?: number;
  last_verified?: string;
  ip?: string;
  mac?: string;
}

export interface InventorySummary {
  total_inventory: number;
  verified_online: number;
  recently_seen: number;
  offline: number;
  historical?: number;
  unknown: number;
  high_risk_flagged: number;
  last_completed_scan_at: string;
  active_ssid?: string;
  active_subnet?: string;
}

export interface NetworkDetails {
  ssid: string;
  interface_name: string;
  interface_index?: number;
  ip_address: string;
  subnet_cidr: string;
  gateway_ip: string;
  dns_servers?: string[];
  mac_address: string;
  network_fingerprint?: string;
  is_rfc1918_private: boolean;
}
