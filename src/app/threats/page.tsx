'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { ShieldAlert, Zap, AlertTriangle, Activity } from 'lucide-react';

interface ThreatSummary {
  total_threats_detected: number;
  critical_threats: number;
  high_threats: number;
  medium_threats: number;
  low_threats: number;
  active_vectors_count: number;
}

interface ThreatEvent {
  id: string;
  timestamp: string;
  rule_name: string;
  severity: string;
  source_ip: string;
  target_ip: string;
  vector: string;
  payload_sample: string;
  status: string;
}

export default function ThreatDetectionPage() {
  const [summary, setSummary] = useState<ThreatSummary | null>(null);
  const [threats, setThreats] = useState<ThreatEvent[]>([]);

  const fetchThreatData = async () => {
    try {
      const res = await fetch('https://127.0.0.1:8080/api/threats/summary');
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        setThreats(data.recent_threats || []);
      }
    } catch (e) {
      console.warn('Pending threat API connection...');
    }
  };

  useEffect(() => {
    fetchThreatData();

    const ws = new WebSocket('wss://127.0.0.1:8080/ws/telemetry');
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'ALERT_GENERATED' || msg.type === 'THREAT_DETECTED') {
          fetchThreatData();
        }
      } catch (err) {
        console.error('Error parsing telemetry WebSocket message:', err);
      }
    };

    return () => ws.close();
  }, []);

  return (
    <DashboardLayout>
      <div>
        <h1 className="text-2xl font-extrabold">Real-Time Threat Detection Engine</h1>
          <p className="text-sm text-[#38485A]">Live signature analysis and risk telemetry derived from active network traffic.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Total Threats Detected</span>
              <div className="text-2xl font-extrabold mt-1">{summary?.total_threats_detected || 0} Events</div>
            </div>
            <Zap className="w-6 h-6 text-[#174E4E]" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Critical Severity</span>
              <div className="text-2xl font-extrabold mt-1 text-red-700">{summary?.critical_threats || 0} Critical</div>
            </div>
            <ShieldAlert className="w-6 h-6 text-red-700" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">High Severity</span>
              <div className="text-2xl font-extrabold mt-1 text-orange-600">{summary?.high_threats || 0} High</div>
            </div>
            <AlertTriangle className="w-6 h-6 text-orange-600" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Active Threat Vectors</span>
              <div className="text-2xl font-extrabold mt-1 text-purple-700">{summary?.active_vectors_count || 0} Vectors</div>
            </div>
            <Activity className="w-6 h-6 text-purple-700" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#9EBDBC]/30 overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] font-bold text-[#38485A] uppercase border-b border-[#9EBDBC]/30">
                <th className="p-3.5">TIMESTAMP</th>
                <th className="p-3.5">SEVERITY</th>
                <th className="p-3.5">RULE / SIGNATURE</th>
                <th className="p-3.5">TARGET IP</th>
                <th className="p-3.5">PAYLOAD INSPECTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9EBDBC]/20 text-xs font-mono">
              {threats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-500 font-sans">
                    No threat events logged yet. Execute attacks in the Simulation Lab to inspect live threats.
                  </td>
                </tr>
              ) : (
                threats.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF9F7]/80">
                    <td className="p-3.5">{t.timestamp}</td>
                    <td className="p-3.5 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                        t.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {t.severity}
                      </span>
                    </td>
                    <td className="p-3.5 font-sans font-bold">{t.rule_name}</td>
                    <td className="p-3.5 font-bold text-[#174E4E]">{t.target_ip}</td>
                    <td className="p-3.5 text-gray-600 truncate max-w-sm">{t.payload_sample}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
    </DashboardLayout>
  );
}
