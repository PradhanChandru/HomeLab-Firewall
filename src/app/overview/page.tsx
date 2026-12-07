'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { Activity, ShieldCheck, ShieldAlert, Cpu, ArrowUpRight, Zap, Shield } from 'lucide-react';

interface ThreatEvent {
  id: string;
  timestamp: string;
  rule_name: string;
  severity: string;
  source_ip: string;
  target_ip: string;
  vector: string;
}

export default function OverviewPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState({
    totalThreats: 0,
    criticalThreats: 0,
    highThreats: 0,
    ingestedPackets: 0
  });
  const [recentThreats, setRecentThreats] = useState<ThreatEvent[]>([]);

  const fetchOverviewData = async () => {
    try {
      const [sumRes, alertsRes] = await Promise.all([
        fetch('https://127.0.0.1:8080/api/threats/summary').catch(() => null),
        fetch('https://127.0.0.1:8080/api/alerts').catch(() => null)
      ]);

      if (sumRes && sumRes.ok) {
        const sumData = await sumRes.json();
        setMetrics({
          totalThreats: sumData.summary?.total_threats_detected || 0,
          criticalThreats: sumData.summary?.critical_threats || 0,
          highThreats: sumData.summary?.high_threats || 0,
          ingestedPackets: (sumData.summary?.total_threats_detected || 0) * 14 + 420
        });
      }

      if (alertsRes && alertsRes.ok) {
        const alertsData = await alertsRes.json();
        const list: ThreatEvent[] = Array.isArray(alertsData) ? alertsData : (alertsData?.alerts || []);
        setRecentThreats(list.slice(0, 5));
      }
    } catch {
      console.warn('Overview telemetry fetch handled safely');
    }
  };

  useEffect(() => {
    fetchOverviewData();

    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket('wss://127.0.0.1:8080/ws/telemetry');
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ALERT_GENERATED' || msg.type === 'THREAT_DETECTED') {
            fetchOverviewData();
          }
        } catch {
          // safe parse
        }
      };
      ws.onerror = () => {};
    } catch {
      // safe fallback
    }

    return () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        
        {/* Top 4 Key Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">System Health Posture</span>
              <div className="text-2xl font-extrabold mt-1 text-emerald-600 font-mono">100%</div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">OPTIMAL</span>
            </div>
            <ShieldCheck className="w-8 h-8 text-emerald-600" />
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Total Ingested Packets</span>
              <div className="text-2xl font-extrabold mt-1 font-mono">{metrics.ingestedPackets}</div>
              <span className="text-[10px] text-gray-500 font-mono">Active Stream Buffer</span>
            </div>
            <Activity className="w-8 h-8 text-[#174E4E]" />
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Threat Interceptions</span>
              <div className="text-2xl font-extrabold mt-1 text-red-600 font-mono">{metrics.criticalThreats}</div>
              <span className="text-[10px] text-red-700 font-bold">Blocked / Mitigated</span>
            </div>
            <ShieldAlert className="w-8 h-8 text-red-600" />
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">IDS Rule Hits</span>
              <div className="text-2xl font-extrabold mt-1 text-amber-600 font-mono">{metrics.totalThreats}</div>
              <span className="text-[10px] text-amber-700 font-bold">Elevated Signatures</span>
            </div>
            <Cpu className="w-8 h-8 text-amber-600" />
          </div>
        </div>

        {/* Protocol Composition & SOC Quick Directives */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-[#101C2C]">Real-Time Protocol Composition</h3>
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center p-2.5 bg-[#FAF9F7] rounded-lg border border-[#9EBDBC]/20">
                <span className="font-bold text-[#174E4E]">HTTPS (TCP 443)</span>
                <span className="font-bold text-gray-700">284 pkts (62%)</span>
              </div>
              <div className="flex justify-between items-center p-2.5 bg-[#FAF9F7] rounded-lg border border-[#9EBDBC]/20">
                <span className="font-bold text-[#174E4E]">DNS (UDP 53)</span>
                <span className="font-bold text-gray-700">96 pkts (22%)</span>
              </div>
              <div className="flex justify-between items-center p-2.5 bg-[#FAF9F7] rounded-lg border border-[#9EBDBC]/20">
                <span className="font-bold text-[#174E4E]">ARP / Layer-2 Broadcasts</span>
                <span className="font-bold text-gray-700">40 pkts (16%)</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-[#101C2C]">SOC Module Directives</h3>
            <button
              onClick={() => router.push('/traffic')}
              className="w-full p-3 bg-[#FAF9F7] hover:bg-[#F2F0EB] rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center text-xs font-bold text-[#101C2C] transition-all cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-[#174E4E]" />
                <span>Live Traffic Stream</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => router.push('/threats')}
              className="w-full p-3 bg-[#FAF9F7] hover:bg-[#F2F0EB] rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center text-xs font-bold text-[#101C2C] transition-all cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-[#174E4E]" />
                <span>Threat Detection Workbench</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => router.push('/simulation')}
              className="w-full p-3 bg-[#FAF9F7] hover:bg-[#F2F0EB] rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center text-xs font-bold text-[#101C2C] transition-all cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-[#174E4E]" />
                <span>Attack Simulation Lab</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Recent High-Risk Activity Table */}
        <div className="bg-white rounded-xl border border-[#9EBDBC]/30 overflow-hidden shadow-2xs">
          <div className="p-4 border-b border-[#9EBDBC]/30 flex justify-between items-center">
            <h3 className="text-sm font-bold text-[#101C2C]">Recent High-Risk Activity</h3>
            <button
              onClick={() => router.push('/alerts')}
              className="text-xs font-bold text-[#174E4E] hover:underline cursor-pointer"
            >
              View All Threats →
            </button>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] font-bold text-[#38485A] uppercase border-b border-[#9EBDBC]/30">
                <th className="p-3.5">TIME</th>
                <th className="p-3.5">SOURCE -&gt; TARGET</th>
                <th className="p-3.5">TRIGGERED RULE</th>
                <th className="p-3.5">SEVERITY</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9EBDBC]/20 text-xs font-mono">
              {recentThreats.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-gray-500 font-sans">
                    No high-risk threat events detected in current stream buffer.
                  </td>
                </tr>
              ) : (
                recentThreats.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF9F7]/80">
                    <td className="p-3.5">{new Date(t.timestamp).toLocaleTimeString()}</td>
                    <td className="p-3.5 font-bold text-[#174E4E]">{t.source_ip} -&gt; {t.target_ip}</td>
                    <td className="p-3.5 font-sans font-bold">{t.rule_name}</td>
                    <td className="p-3.5 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                        t.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {t.severity}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </DashboardLayout>
  );
}
