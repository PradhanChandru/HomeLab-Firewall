'use client';

import React, { useEffect } from 'react';
import ClientShell from '@/components/soc/ClientShell';
import { useSOCStore, PacketLog } from '@/lib/store';

export const WebSocketProvider = ({ children }: { children: React.ReactNode }) => {
  const addLogs = useSOCStore((state) => state.addLogs);

  useEffect(() => {
    const getWsUrl = () => {
      if (process.env.NEXT_PUBLIC_WS_URL) {
        return process.env.NEXT_PUBLIC_WS_URL;
      }
      if (typeof window !== 'undefined') {
        const isHttps = window.location.protocol === 'https:';
        const protocol = isHttps ? 'wss:' : 'ws:';
        const host = window.location.hostname || 'localhost';
        return `${protocol}//${host}:8080/ws`;
      }
      return 'ws://localhost:8080/ws';
    };

    const wsUrl = getWsUrl();
    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout;
    const packetBuffer: PacketLog[] = [];
    let flushInterval: ReturnType<typeof setInterval> | null = null;

    // Batch and flush incoming packets every 100ms instead of re-rendering on every packet
    flushInterval = setInterval(() => {
      if (packetBuffer.length > 0) {
        const batch = packetBuffer.splice(0, packetBuffer.length);
        addLogs(batch);
      }
    }, 100);

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('[SOC Engine] Connected to real-time telemetry stream.');
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.event_type === 'PACKET_LOG' && payload.data) {
              packetBuffer.push(payload.data as PacketLog);
              // Cap queue size in memory during burst floods
              if (packetBuffer.length > 100) {
                packetBuffer.splice(0, packetBuffer.length - 100);
              }
            }
          } catch (err) {
            console.error('[SOC Engine] Error parsing socket payload:', err);
          }
        };

        ws.onclose = () => {
          console.warn('[SOC Engine] Telemetry stream offline. Reconnecting in 3s...');
          reconnectTimeout = setTimeout(connect, 3000);
        };

        ws.onerror = () => {
          // Silent catch to prevent unhandled console overlay errors when backend is offline
          ws?.close();
        };
      } catch {
        reconnectTimeout = setTimeout(connect, 3000);
      }
    };

    connect();

    return () => {
      if (flushInterval) clearInterval(flushInterval);
      clearTimeout(reconnectTimeout);
      if (ws) {
        ws.onclose = null; // Prevent reconnect loop on component unmount
        ws.close();
      }
    };
  }, [addLogs]);

  return <>{children}</>;
};

import { TimeRangeProvider } from '@/context/TimeRangeContext';

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <TimeRangeProvider>
      <WebSocketProvider>
        <ClientShell>{children}</ClientShell>
      </WebSocketProvider>
    </TimeRangeProvider>
  );
}
