import { create } from 'zustand';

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
  status: 'ONLINE' | 'RECENTLY_SEEN' | 'OFFLINE' | 'HISTORICAL' | 'UNKNOWN' | 'BLOCKED';
  status_reason: string;
  confidence_score: number;
  is_current_host: boolean;
  is_gateway: boolean;
}

export interface Summary {
  total_inventory: number;
  verified_online: number;
  recently_seen: number;
  offline: number;
  historical: number;
  unknown: number;
  high_risk_flagged: number;
  last_completed_scan_at: string;
  active_ssid: string;
  active_subnet: string;
}

interface DeviceStore {
  devices: Device[];
  summary: Summary | null;
  networkDetails: { ssid: string; subnet_cidr: string } | null;
  isScanning: boolean;
  networkNotification: string | null;
  fetchInventory: () => Promise<void>;
  triggerScan: () => Promise<void>;
  initWebSocket: () => void;
}

export const useDeviceStore = create<DeviceStore>((set, get) => ({
  devices: [],
  summary: null,
  networkDetails: null,
  isScanning: false,
  networkNotification: null,

  fetchInventory: async () => {
    try {
      const [devRes, sumRes, netRes] = await Promise.all([
        fetch('https://127.0.0.1:8080/api/devices?network=current'),
        fetch('https://127.0.0.1:8080/api/devices/summary?network=current'),
        fetch('https://127.0.0.1:8080/api/network/current').catch(() => null)
      ]);
      if (devRes.ok) set({ devices: await devRes.json() });
      if (sumRes.ok) {
        const sumData = await sumRes.json();
        set({
          summary: sumData,
          networkDetails: { ssid: sumData.active_ssid, subnet_cidr: sumData.active_subnet }
        });
      }
      if (netRes && netRes.ok) {
        const netData = await netRes.json();
        set({ networkDetails: netData });
      }
    } catch (err) {
      console.warn('Backend API connection pending...');
    }
  },

  triggerScan: async () => {
    set({ isScanning: true });
    try {
      const res = await fetch('https://127.0.0.1:8080/api/devices/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).catch((e) => null);

      if (res && res.ok) {
        await get().fetchInventory();
      }
    } catch (err) {
      console.error('Scan trigger error:', err);
    } finally {
      set({ isScanning: false });
    }
  },

  initWebSocket: () => {
    try {
      const ws = new WebSocket('wss://127.0.0.1:8080/ws/telemetry');
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'NETWORK_CHANGED') {
            set({ networkNotification: data.message });
            get().fetchInventory();
          }
        } catch (e) {
          // ignore non-json messages
        }
      };
      ws.onerror = (e) => {
        // safe fallback
      };
    } catch (e) {
      console.warn('WebSocket setup warning:', e);
    }
  }
}));
