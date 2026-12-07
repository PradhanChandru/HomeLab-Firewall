'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { Activity, ShieldAlert, BarChart3, Clock } from 'lucide-react';

interface AnalyticsData {
  total_alerts: number;
  severity_distribution: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  attack_signatures: Array<{ rule: string; count: number }>;
  event_trends: Array<{ time: string; events: number }>;
}

export default function SecurityAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('https://127.0.0.1:8080/api/threats/alerts', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      }).catch((err) => {
        console.warn('Analytics API preflight handling:', err);
        return null;
      });

      if (res && res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (err) {
      console.error('Analytics fetch handled safely:', err);
    }
  };

  useEffect(() => {
    fetchAnalytics();

    // Listen to real-time WebSocket alert triggers
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket('wss://127.0.0.1:8080/ws/telemetry');
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ALERT_GENERATED' || msg.type === 'THREAT_DETECTED') {
            fetchAnalytics();
          }
        } catch {
          // ignore malformed ws messages
        }
      };
      ws.onerror = () => {
        // quiet error handling to prevent dev overlays
      };
    } catch {
      // quiet connection catch
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  const severity = data?.severity_distribution || { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };

  return (
    <DashboardLayout>
      <div>
        <h1 className="text-2xl font-extrabold">Security Analytics & Metrics</h1>
          <p className="text-sm text-[#38485A]">
            Real-time threat signature distribution and event trends generated from active inspection streams.
          </p>
        </div>

        {/* Top Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold font-sans">Total Telemetry Alerts</span>
              <div className="text-2xl font-extrabold mt-1 font-mono">{data?.total_alerts || 0}</div>
            </div>
            <Activity className="w-6 h-6 text-[#174E4E]" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold font-sans">Critical Severity</span>
              <div className="text-2xl font-extrabold mt-1 text-red-700 font-mono">{severity.CRITICAL}</div>
            </div>
            <ShieldAlert className="w-6 h-6 text-red-700" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold font-sans">High Severity</span>
              <div className="text-2xl font-extrabold mt-1 text-orange-600 font-mono">{severity.HIGH}</div>
            </div>
            <BarChart3 className="w-6 h-6 text-orange-600" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold font-sans">Triggered Signatures</span>
              <div className="text-2xl font-extrabold mt-1 text-purple-700 font-mono">{data?.attack_signatures?.length || 0}</div>
            </div>
            <Clock className="w-6 h-6 text-purple-700" />
          </div>
        </div>

        {/* Charts & Signatures Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Triggered Attack Signatures */}
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30">
            <h3 className="text-sm font-bold text-[#101C2C] mb-4 font-sans">Triggered Attack Signatures</h3>
            {data?.attack_signatures && data.attack_signatures.length > 0 ? (
              <div className="space-y-3 font-mono text-xs">
                {data.attack_signatures.map((sig, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2.5 bg-[#FAF9F7] rounded-lg border border-[#9EBDBC]/20">
                    <span className="font-bold text-[#174E4E]">{sig.rule}</span>
                    <span className="bg-[#174E4E] text-white px-2 py-0.5 rounded text-[10px] font-bold">{sig.count} Events</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-xs text-gray-500 font-sans">No attack signatures triggered in active stream.</div>
            )}
          </div>

          {/* Severity Breakdown Bar Representation */}
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30">
            <h3 className="text-sm font-bold text-[#101C2C] mb-4 font-sans">Alerts by Severity Distribution</h3>
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                <div className="text-xl font-bold text-red-700">{severity.CRITICAL}</div>
                <div className="text-[10px] text-red-800 font-bold font-sans mt-1">Critical</div>
              </div>
              <div className="p-4 bg-orange-50 rounded-xl border border-orange-200">
                <div className="text-xl font-bold text-orange-700">{severity.HIGH}</div>
                <div className="text-[10px] text-orange-800 font-bold font-sans mt-1">High</div>
              </div>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <div className="text-xl font-bold text-amber-700">{severity.MEDIUM}</div>
                <div className="text-[10px] text-amber-800 font-bold font-sans mt-1">Medium</div>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <div className="text-xl font-bold text-emerald-700">{severity.LOW}</div>
                <div className="text-[10px] text-emerald-800 font-bold font-sans mt-1">Low</div>
              </div>
            </div>
          </div>
        </div>
    </DashboardLayout>
  );
}
