'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { useSOCStore, PacketLog } from '@/lib/store';
import { apiUrl } from '@/lib/api';
import { Pause, Play, Download, Search } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const PROTOCOL_COLORS: Record<string, string> = {
  TCP: '#174E4E',
  UDP: '#4B8580',
  HTTP: '#2D6967',
  HTTPS: '#103D3E',
  DNS: '#9EBDBC',
  SSH: '#B45309',
  NTP: '#6366F1',
  OTHER: '#38485A',
};

export default function LiveTrafficPage() {
  const { logs, isLive, setLiveStatus, addLogs } = useSOCStore();
  const [trafficData, setTrafficData] = useState<any[]>([]);
  const [selectedProtocol, setSelectedProtocol] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMounted, setIsMounted] = useState(false);

  const fetchLiveTraffic = async () => {
    try {
      const res = await fetch(apiUrl('/api/traffic/live')).catch(() => fetch('https://127.0.0.1:8080/api/traffic/live'));
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setTrafficData(data);
          const packetLogs: PacketLog[] = data.map((d: any) => ({
            timestamp: d.timestamp ? (d.timestamp.includes(' ') ? d.timestamp.split(' ')[1] : d.timestamp) : '00:00:00',
            src_ip: d.src_ip || d.source_ip || '0.0.0.0',
            dst_ip: d.dst_ip || d.destination_ip || '0.0.0.0',
            src_port: d.src_port || 0,
            dst_port: d.dst_port || 0,
            protocol: d.protocol || 'OTHER',
            payload_len: d.payload_len || d.length || 0,
            status: d.status || 'ALLOWED',
            threat_level: d.threat_level || 'INFO',
            rule_triggered: d.rule_triggered || 'Clean Traffic Pass'
          }));
          if (packetLogs.length > 0) {
            addLogs(packetLogs);
          }
        }
      }
    } catch (err) {
      console.error('Traffic fetch error:', err);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    fetchLiveTraffic();
    const interval = setInterval(fetchLiveTraffic, 2000);
    return () => clearInterval(interval);
  }, []);

  // 1. Calculate Protocol Breakdown for Donut Chart
  const protocolData = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach((log) => {
      const proto = log.protocol ? log.protocol.toUpperCase() : 'OTHER';
      counts[proto] = (counts[proto] || 0) + 1;
    });

    return Object.keys(counts).map((key) => ({
      name: key,
      value: counts[key],
      color: PROTOCOL_COLORS[key] || '#38485A',
    }));
  }, [logs]);

  // 2. Aggregate Packet Volume over Time for Area Chart
  const timeSeriesData = useMemo(() => {
    const timeMap: Record<string, { time: string; total: number; blocked: number }> = {};

    [...logs].reverse().forEach((log) => {
      const timeKey = log.timestamp || '00:00:00';
      if (!timeMap[timeKey]) {
        timeMap[timeKey] = { time: timeKey, total: 0, blocked: 0 };
      }
      timeMap[timeKey].total += 1;
      if (log.status === 'BLOCKED') {
        timeMap[timeKey].blocked += 1;
      }
    });

    return Object.values(timeMap).slice(-15); // Keep last 15 timestamp buckets
  }, [logs]);

  // Filter logs for table
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesProto =
        selectedProtocol === 'ALL' ||
        log.protocol?.toUpperCase() === selectedProtocol;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (log.src_ip && log.src_ip.toLowerCase().includes(q)) ||
        (log.dst_ip && log.dst_ip.toLowerCase().includes(q)) ||
        (log.src_port !== undefined && log.src_port.toString().includes(q)) ||
        (log.dst_port !== undefined && log.dst_port.toString().includes(q)) ||
        (log.rule_triggered && log.rule_triggered.toLowerCase().includes(q));

      return matchesProto && matchesSearch;
    });
  }, [logs, selectedProtocol, searchQuery]);

  // Export CSV Handler
  const exportToCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = [
      'Timestamp',
      'Source IP',
      'Source Port',
      'Destination IP',
      'Destination Port',
      'Protocol',
      'Payload Len',
      'Risk Level',
      'Action',
      'Rule',
    ];
    const rows = filteredLogs.map((log) => [
      log.timestamp,
      log.src_ip,
      log.src_port,
      log.dst_ip,
      log.dst_port,
      log.protocol,
      log.payload_len,
      log.threat_level,
      log.status,
      `"${log.rule_triggered || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `live_traffic_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <DashboardLayout>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#101C2C]">Live Network Traffic</h1>
          <p className="text-sm text-[#38485A]">
            Observe real-time packets, connection patterns, and network activity.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setLiveStatus(!isLive)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              isLive
                ? 'bg-[#101C2C] text-[#FAF9F7] hover:bg-[#263548]'
                : 'bg-[#174E4E] text-white hover:bg-[#103D3E]'
            }`}
          >
            {isLive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isLive ? 'Pause Stream' : 'Resume Stream'}</span>
          </button>
          <button
            onClick={exportToCSV}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-[#9EBDBC]/40 text-[#101C2C] rounded-lg text-sm font-medium hover:bg-[#FAF9F7]"
          >
            <Download className="w-4 h-4 text-[#38485A]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* CHARTS VIZ PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Traffic Throughput Area Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-[#101C2C] text-sm">Real-Time Packet Stream Volume</h3>
            <span className="text-xs text-[#38485A]">Live Rate</span>
          </div>
          <div className="h-56 w-full min-w-0">
            {isMounted ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={timeSeriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#174E4E" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#174E4E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" fontSize={11} stroke="#38485A" tickLine={false} />
                  <YAxis fontSize={11} stroke="#38485A" tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FAF9F7',
                      borderColor: 'rgba(158, 189, 188, 0.3)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#101C2C', fontWeight: 'bold' }}
                    labelStyle={{ color: '#101C2C' }}
                  />
                  <Area
                    dataKey="total"
                    fill="url(#totalGrad)"
                    fillOpacity={1}
                    name="Total Packets"
                    stroke="#174E4E"
                    strokeWidth={2}
                    type="monotone"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full bg-[#FAF9F7] animate-pulse rounded-lg" />
            )}
          </div>
        </div>

        {/* Protocol Distribution Donut Chart */}
        <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex flex-col justify-between space-y-2">
          <h3 className="font-semibold text-[#101C2C] text-sm">Protocol Distribution</h3>

          {protocolData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[#38485A]">
              Awaiting protocol telemetry...
            </div>
          ) : isMounted ? (
            <>
              <div className="h-44 w-full relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart>
                    <Pie
                      cx="50%"
                      cy="50%"
                      data={protocolData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={35}
                      outerRadius={58}
                      paddingAngle={3}
                      isAnimationActive={false}
                    >
                      {protocolData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'rgba(158, 189, 188, 0.3)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#101C2C' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Custom Clean Grid Legend */}
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2 border-t border-[#9EBDBC]/20 text-[11px] font-mono">
                {protocolData.map((item) => (
                  <div key={item.name} className="flex items-center space-x-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[#263548] font-semibold">{item.name}:</span>
                    <span className="text-[#38485A]">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 w-full bg-[#FAF9F7] animate-pulse rounded-lg" />
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#38485A]" />
          <input
            type="text"
            placeholder="Search by IP, Port, or Rule..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-sm text-[#101C2C] focus:outline-none focus:border-[#174E4E]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {['ALL', 'TCP', 'UDP', 'HTTP', 'HTTPS', 'DNS', 'SSH', 'NTP'].map((proto) => (
            <button
              key={proto}
              onClick={() => setSelectedProtocol(proto)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                selectedProtocol === proto
                  ? 'bg-[#174E4E] text-white'
                  : 'bg-[#FAF9F7] text-[#263548] border border-[#9EBDBC]/30 hover:bg-[#9EBDBC]/20'
              }`}
            >
              {proto}
            </button>
          ))}
        </div>
      </div>

      {/* Live Table */}
      <div className="bg-white rounded-xl border border-[#9EBDBC]/30 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F7] border-b border-[#9EBDBC]/30 text-xs font-semibold text-[#263548]">
                <th className="p-4">TIMESTAMP</th>
                <th className="p-4">SOURCE IP:PORT</th>
                <th className="p-4">DESTINATION IP:PORT</th>
                <th className="p-4">PROTOCOL</th>
                <th className="p-4">SIZE</th>
                <th className="p-4">RISK LEVEL</th>
                <th className="p-4">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9EBDBC]/20 font-mono text-xs text-[#17212A]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center p-8 text-[#38485A] font-sans">
                    {isLive ? 'Awaiting incoming network packet stream...' : 'Stream paused.'}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr
                    key={`${log.timestamp}-${log.src_ip}-${log.src_port}-${idx}`}
                    className="hover:bg-[#FAF9F7]/80 transition-colors"
                  >
                    <td className="p-4 text-[#38485A] font-sans">{log.timestamp}</td>
                    <td className="p-4 font-semibold">
                      {log.src_ip}:{log.src_port}
                    </td>
                    <td className="p-4 font-semibold">
                      {log.dst_ip}:{log.dst_port}
                    </td>
                    <td className="p-4 font-sans">
                      <span className="px-2 py-0.5 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded text-xs text-[#263548]">
                        {log.protocol}
                      </span>
                    </td>
                    <td className="p-4 text-[#38485A]">{log.payload_len} B</td>
                    <td className="p-4 font-sans">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          log.threat_level === 'DANGER' || log.threat_level === 'CRITICAL'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : log.threat_level === 'WARNING'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {log.threat_level}
                      </span>
                    </td>
                    <td className="p-4 font-sans">
                      <span
                        className={`font-semibold text-xs ${
                          log.status === 'BLOCKED' ? 'text-red-700' : 'text-[#174E4E]'
                        }`}
                      >
                        {log.status}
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
