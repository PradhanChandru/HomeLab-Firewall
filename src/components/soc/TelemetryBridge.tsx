'use client';

import { useEffect } from 'react';
import { PacketLog, useSOCStore } from '@/lib/store';

type BackendPacket = Partial<PacketLog> & {
  srcIp?: string;
  dstIp?: string;
  srcPort?: number;
  dstPort?: number;
  proto?: string;
  size?: number;
  level?: string;
  port?: number;
  action?: string;
};

function normalizePacket(packet: BackendPacket): PacketLog | null {
  const srcIp = packet.src_ip ?? packet.srcIp;
  const dstIp = packet.dst_ip ?? packet.dstIp;
  if (!srcIp || !dstIp) return null;

  const status = packet.status ?? (packet.action === 'BLOCK' ? 'BLOCKED' : 'ALLOWED');
  const threatLevel = packet.threat_level ?? (
    packet.level === 'blocked' || status === 'BLOCKED' ? 'CRITICAL' : 'INFO'
  );

  return {
    timestamp: packet.timestamp ?? new Date().toISOString(),
    src_ip: srcIp,
    dst_ip: dstIp,
    src_port: packet.src_port ?? packet.srcPort ?? 0,
    dst_port: packet.dst_port ?? packet.dstPort ?? packet.port ?? 0,
    protocol: packet.protocol ?? packet.proto ?? 'OTHER',
    payload_len: packet.payload_len ?? packet.size ?? 0,
    status: status === 'BLOCKED' ? 'BLOCKED' : 'ALLOWED',
    threat_level: ['INFO', 'WARNING', 'DANGER', 'CRITICAL'].includes(threatLevel)
      ? threatLevel as PacketLog['threat_level']
      : 'INFO',
    rule_triggered: packet.rule_triggered ?? '',
  };
}

export default function TelemetryBridge() {
  const addLog = useSOCStore((state) => state.addLog);
  const setLiveStatus = useSOCStore((state) => state.setLiveStatus);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
      const protocol = isHttps ? 'wss:' : 'ws:';
      const host = (typeof window !== 'undefined' && window.location.hostname) || 'localhost';
      const wsUrl = `${protocol}//${host}:8080/ws`;

      socket = new WebSocket(wsUrl);

      socket.onopen = () => setLiveStatus(true);
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as { type?: string; data?: BackendPacket };
          if (message.type !== 'packet' || !message.data) return;
          const packet = normalizePacket(message.data);
          if (packet) addLog(packet);
        } catch {
          // Ignore malformed telemetry frames and keep the connection alive.
        }
      };
      socket.onclose = () => {
        setLiveStatus(false);
        if (!disposed) reconnectTimer = setTimeout(connect, 2000);
      };
      socket.onerror = () => socket?.close();
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [addLog, setLiveStatus]);

  return null;
}