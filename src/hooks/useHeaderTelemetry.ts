import { useState, useEffect, useCallback, useRef } from 'react';
import { HeaderTelemetryState, WebSocketConnectionStatus } from '@/types/header';

export function useHeaderTelemetry() {
  const [telemetry, setTelemetry] = useState<HeaderTelemetryState>({
    ssid: 'Detecting...',
    subnetCidr: '0.0.0.0/24',
    ipAddress: '127.0.0.1',
    connectionStatus: 'DISCONNECTED',
    unreadAlertCount: 0,
    firewallShieldActive: false,
    lastSyncTime: null,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const wsRef = useRef<WebSocket | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchCurrentNetwork = useCallback(async () => {
    try {
      const [netRes, alertRes] = await Promise.all([
        fetch('https://127.0.0.1:8080/api/network/current').catch(() => null),
        fetch('https://127.0.0.1:8080/api/alerts').catch(() => null),
      ]);

      let ssid = 'Disconnected';
      let subnetCidr = '0.0.0.0/24';
      let ipAddress = '127.0.0.1';
      let unreadAlertCount = 0;
      let firewallShieldActive = false;

      if (netRes && netRes.ok) {
        const netData = await netRes.json();
        ssid = netData.ssid || 'Active Network';
        subnetCidr = netData.subnet_cidr || '0.0.0.0/24';
        ipAddress = netData.ip_address || '127.0.0.1';
        firewallShieldActive = Boolean(netData.is_rfc1918_private);
      }

      if (alertRes && alertRes.ok) {
        const alertData = await alertRes.json();
        if (Array.isArray(alertData)) {
          unreadAlertCount = alertData.filter((a: any) => a.status === 'UNTRIAGED').length;
        }
      }

      if (isMountedRef.current) {
        setTelemetry((prev) => ({
          ...prev,
          ssid,
          subnetCidr,
          ipAddress,
          unreadAlertCount,
          firewallShieldActive,
          lastSyncTime: new Date().toLocaleTimeString('en-US', { hour12: true }),
        }));
      }
    } catch (err) {
      console.warn('Header telemetry fetch safely handled:', err);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  const connectWebSocket = useCallback(() => {
    if (!isMountedRef.current) return;
    try {
      setTelemetry((prev) => ({ ...prev, connectionStatus: 'RECONNECTING' }));
      const ws = new WebSocket('wss://127.0.0.1:8080/ws/telemetry');
      wsRef.current = ws;

      ws.onopen = () => {
        if (isMountedRef.current) {
          setTelemetry((prev) => ({ ...prev, connectionStatus: 'CONNECTED', firewallShieldActive: true }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ALERT_GENERATED' || msg.type === 'THREAT_DETECTED') {
            fetchCurrentNetwork();
          }
        } catch {
          // Parse safety
        }
      };

      ws.onerror = () => {
        if (isMountedRef.current) {
          setTelemetry((prev) => ({ ...prev, connectionStatus: 'DISCONNECTED', firewallShieldActive: false }));
        }
      };

      ws.onclose = () => {
        if (isMountedRef.current) {
          setTelemetry((prev) => ({ ...prev, connectionStatus: 'DISCONNECTED', firewallShieldActive: false }));
          // Retry connection after 5 seconds
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = setTimeout(connectWebSocket, 5000);
        }
      };
    } catch {
      if (isMountedRef.current) {
        setTelemetry((prev) => ({ ...prev, connectionStatus: 'DISCONNECTED', firewallShieldActive: false }));
      }
    }
  }, [fetchCurrentNetwork]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchCurrentNetwork();
    connectWebSocket();

    const interval = setInterval(fetchCurrentNetwork, 10000);

    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [fetchCurrentNetwork, connectWebSocket]);

  return { telemetry, isLoading, refetch: fetchCurrentNetwork };
}
