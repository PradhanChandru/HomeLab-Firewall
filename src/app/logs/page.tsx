'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { FileText, ShieldAlert, Cpu, Activity, Download, Search } from 'lucide-react';

interface AuditLog {
  event_id: string;
  timestamp: string;
  facility: string;
  action: string;
  source: string;
  destination: string;
  rule_pattern: string;
}

export default function EventLogsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    blocked: 0,
    facilities: 3,
    status: 'LIVE INGESTION'
  });
  const [activeTab, setActiveTab] = useState<'ALL' | 'BLOCKED' | 'ALERTS' | 'PERMITTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Prevent Hydration Mismatch by ensuring client-only code runs post-mount
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const fetchLogs = async (tab: string) => {
    try {
      const res = await fetch(`https://127.0.0.1:8080/api/logs?action_filter=${tab}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        if (data.summary) {
          setSummary({
            total: data.summary.total_ingested_events || 0,
            blocked: data.summary.blocked_interceptions || 0,
            facilities: data.summary.active_facilities_online || 3,
            status: data.summary.stream_status || 'LIVE INGESTION'
          });
        }
      }
    } catch {
      console.warn('Log fetch safely handled');
    }
  };

  useEffect(() => {
    if (!isMounted) return;

    fetchLogs(activeTab);

    // 2. Connect WebSocket for real-time audit streaming
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket('wss://127.0.0.1:8080/ws/telemetry');
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ALERT_GENERATED' || msg.type === 'THREAT_DETECTED') {
            fetchLogs(activeTab);
          }
        } catch {
          // JSON safety
        }
      };
    } catch {
      console.warn('WebSocket connection error safely handled');
    }

    return () => {
      if (ws) ws.close();
    };
  }, [isMounted, activeTab]);

  const handleExportLogsCSV = () => {
    window.open('https://127.0.0.1:8080/api/logs/export-csv', '_blank');
  };

  const filteredLogs = logs.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      l.event_id.toLowerCase().includes(q) ||
      l.source.toLowerCase().includes(q) ||
      l.destination.toLowerCase().includes(q) ||
      l.rule_pattern.toLowerCase().includes(q)
    );
  });

  // Render a clean skeleton layout during initial SSR pass
  if (!isMounted) {
    return (
      <DashboardLayout>
        <div className="p-6 space-y-6 animate-pulse">
          <div className="h-8 bg-gray-200 rounded-lg w-1/3"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-xl"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        
        {/* Page Title & CSV Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#101C2C]">Event Logs & Audit Stream</h1>
            <p className="text-sm text-[#38485A]">Real-time immutable audit records generated from active packet inspection and threat signatures.</p>
          </div>
          <button
            onClick={handleExportLogsCSV}
            className="flex items-center space-x-2 px-4 py-2 bg-[#174E4E] text-white rounded-xl text-xs font-bold hover:bg-[#103D3E] shadow-2xs self-start sm:self-auto cursor-pointer"
          >
            <Download className="w-4 h-4"/>
            <span>Export Audit Log (CSV)</span>
          </button>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Total Ingested Events</span>
              <div className="text-2xl font-extrabold mt-1 font-mono text-[#101C2C]">{summary.total}</div>
            </div>
            <FileText className="w-8 h-8 text-[#174E4E]"/>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Blocked Interceptions</span>
              <div className="text-2xl font-extrabold mt-1 font-mono text-red-600">{summary.blocked}</div>
            </div>
            <ShieldAlert className="w-8 h-8 text-red-600"/>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Active Engine Facilities</span>
              <div className="text-2xl font-extrabold mt-1 font-mono text-[#101C2C]">{summary.facilities} Online</div>
            </div>
            <Cpu className="w-8 h-8 text-purple-700"/>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 flex justify-between items-center shadow-2xs">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Telemetry Stream Status</span>
              <div className="text-sm font-extrabold mt-1 text-emerald-600 font-mono tracking-wide">{summary.status}</div>
            </div>
            <Activity className="w-8 h-8 text-emerald-600 animate-pulse"/>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Event ID, IP, Facility, or Rule..."
              className="w-full h-10 bg-[#FAF9F7] text-xs font-mono pl-10 pr-4 rounded-xl border border-[#9EBDBC]/30 focus:outline-none focus:border-[#174E4E]"
            />
          </div>

          <div className="flex items-center space-x-1.5 font-sans text-xs font-bold">
            {(['ALL', 'BLOCKED', 'ALERTS', 'PERMITTED'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === tab
                    ? 'bg-[#101C2C] text-white shadow-2xs'
                    : 'bg-[#FAF9F7] text-[#38485A] hover:bg-[#F2F0EB]'
                }`}
              >
                {tab === 'ALL' ? 'All Logs' : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Table Data */}
        <div className="bg-white rounded-xl border border-[#9EBDBC]/30 overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] font-bold text-[#38485A] uppercase border-b border-[#9EBDBC]/30 font-mono">
                <th className="p-3.5">EVENT ID</th>
                <th className="p-3.5">TIMESTAMP</th>
                <th className="p-3.5">FACILITY</th>
                <th className="p-3.5">ACTION</th>
                <th className="p-3.5">SOURCE IP:PORT</th>
                <th className="p-3.5">DESTINATION IP:PORT</th>
                <th className="p-3.5">RULE / DETECTED PATTERN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9EBDBC]/20 text-xs font-mono">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500 font-sans">
                    Awaiting real-time packet stream or simulation attack to populate event logs...
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.event_id} className="hover:bg-[#FAF9F7]/80">
                    <td className="p-3.5 font-bold text-[#101C2C]">{log.event_id}</td>
                    <td className="p-3.5 text-gray-600">{log.timestamp}</td>
                    <td className="p-3.5 font-sans font-semibold text-[#38485A]">{log.facility}</td>
                    <td className="p-3.5 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.action === 'BLOCKED' ? 'bg-red-100 text-red-800' :
                        log.action === 'ALERT' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-[#174E4E]">{log.source}</td>
                    <td className="p-3.5 text-gray-700">{log.destination}</td>
                    <td className="p-3.5 font-sans text-gray-800 truncate max-w-xs">{log.rule_pattern}</td>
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
