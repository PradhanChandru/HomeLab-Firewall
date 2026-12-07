'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { useDeviceStore } from '@/store/useDeviceStore';
import { Cpu, CheckCircle, Clock, ShieldAlert, RefreshCw, Info, Wifi, Search } from 'lucide-react';

export default function DevicesPage() {
  const { devices, summary, isScanning, networkNotification, fetchInventory, triggerScan, initWebSocket } = useDeviceStore();
  const [filter, setFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchInventory();
    initWebSocket();
    const interval = setInterval(fetchInventory, 3000);
    return () => clearInterval(interval);
  }, [fetchInventory, initWebSocket]);

  const filteredDevices = devices.filter((d) => {
    const matchesSearch =
      (d.hostname || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.ip_address || '').includes(searchQuery) ||
      (d.mac_address || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.vendor || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (filter === 'ONLINE') return d.status === 'ONLINE';
    if (filter === 'RECENTLY_SEEN') return d.status === 'RECENTLY_SEEN';
    if (filter === 'OFFLINE') return d.status === 'OFFLINE';
    if (filter === 'HISTORICAL') return d.status === 'HISTORICAL';
    if (filter === 'HIGH_RISK') return d.status === 'BLOCKED' || (d.confidence_score || 0) < 0.2;
    return true;
  });

  return (
    <DashboardLayout>
      {networkNotification && (
          <div className="bg-amber-100 border border-amber-300 text-amber-900 p-4 rounded-xl flex items-center justify-between shadow-xs animate-pulse">
            <div className="flex items-center space-x-2">
              <Wifi className="w-5 h-5 text-amber-700 shrink-0" />
              <span className="font-bold text-xs">{networkNotification}</span>
            </div>
            <button
              onClick={() => triggerScan()}
              className="px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer"
            >
              Scan New Network
            </button>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#101C2C]">Devices & Network Inventory</h1>
            <p className="text-sm text-[#38485A]">Evidence-based real-time discovery for active private Wi-Fi networks.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-4">
            <div className="text-right text-xs font-mono text-[#38485A]">
              <div>Wi-Fi Network: <strong className="text-emerald-700 font-bold">{summary?.active_ssid || 'Detecting...'}</strong></div>
              <div>Subnet: <span className="text-[#174E4E] font-bold">{summary?.active_subnet || '0.0.0.0/24'}</span></div>
              <div>Last scan: <strong>{summary?.last_completed_scan_at || 'Never'}</strong></div>
            </div>
            <button
              onClick={() => triggerScan()}
              disabled={isScanning}
              className="flex items-center space-x-2 px-4 py-2 bg-[#174E4E] text-white text-xs font-bold rounded-xl hover:bg-[#103D3E] transition-all shadow-sm shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? 'Scanning Subnet...' : 'Scan Local Network'}</span>
            </button>
          </div>
        </div>

        {/* Verification Rules Information Banner */}
        <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-3.5 flex items-start space-x-3 text-xs text-blue-900">
          <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <strong>Evidence-Based Verification Model:</strong> Online status requires direct confirmation from the latest active Layer-2 scan or recent live packet telemetry. Disconnected or sleeping devices transition to <em>Recently Seen</em> during their grace period before being marked <em>Offline / Inactive</em>. Devices from previous networks are preserved as <em>Historical</em>.
          </div>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-2xs flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Active Inventory</span>
              <div className="text-2xl font-extrabold mt-1">{summary?.total_inventory || 0} Hosts</div>
            </div>
            <div className="p-3 bg-[#FAF9F7] text-[#174E4E] rounded-xl border border-[#9EBDBC]/30">
              <Cpu className="w-6 h-6 text-[#174E4E]" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-2xs flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Verified Online</span>
              <div className="text-2xl font-extrabold mt-1 text-emerald-600">{summary?.verified_online || 0} Verified</div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-2xs flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">Recently Seen</span>
              <div className="text-2xl font-extrabold mt-1 text-amber-700">{summary?.recently_seen || 0} Hosts</div>
            </div>
            <div className="p-3 bg-amber-50 text-amber-700 rounded-xl border border-amber-200">
              <Clock className="w-6 h-6 text-amber-700" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-2xs flex justify-between items-center">
            <div>
              <span className="text-xs text-[#38485A] font-semibold">High Risk Flagged</span>
              <div className="text-2xl font-extrabold mt-1 text-red-700">{summary?.high_risk_flagged || 0} Flagged</div>
            </div>
            <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-200">
              <ShieldAlert className="w-6 h-6 text-red-700" />
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-2xs flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#38485A]" />
            <input
              type="text"
              placeholder="Search Hostname, IP, MAC, or Vendor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs focus:outline-none focus:border-[#174E4E]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'ALL', label: 'All Devices' },
              { id: 'ONLINE', label: 'Online' },
              { id: 'RECENTLY_SEEN', label: 'Recently Seen' },
              { id: 'OFFLINE', label: 'Offline' },
              { id: 'HISTORICAL', label: 'Historical' },
              { id: 'HIGH_RISK', label: 'High Risk' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#101C2C] text-white'
                    : 'bg-[#FAF9F7] text-[#263548] border border-[#9EBDBC]/30 hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Devices Table */}
        <div className="bg-white rounded-xl border border-[#9EBDBC]/30 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F7] text-[11px] font-bold text-[#38485A] uppercase border-b border-[#9EBDBC]/30 tracking-wider">
                  <th className="p-3.5">HOSTNAME / DEVICE</th>
                  <th className="p-3.5">IP ADDRESS</th>
                  <th className="p-3.5">MAC ADDRESS</th>
                  <th className="p-3.5">VENDOR</th>
                  <th className="p-3.5">STATUS & EVIDENCE REASON</th>
                  <th className="p-3.5">LAST VERIFIED ONLINE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#9EBDBC]/20 text-xs font-mono">
                {filteredDevices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center p-8 text-[#38485A] font-sans">
                      No devices match the filter. Click &quot;Scan Local Network&quot; to discover active endpoints.
                    </td>
                  </tr>
                ) : (
                  filteredDevices.map((dev) => (
                    <tr key={dev.id} className="hover:bg-[#FAF9F7]/80 transition-colors">
                      <td className="p-3.5 font-sans">
                        <div className="font-bold flex items-center space-x-1.5 text-[#101C2C]">
                          <span>{dev.hostname}</span>
                          {dev.is_current_host && <span className="text-[9px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-mono font-bold">THIS MACHINE</span>}
                          {dev.is_gateway && <span className="text-[9px] bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded font-mono font-bold">GATEWAY</span>}
                        </div>
                        <div className="text-[10px] text-gray-500 font-mono mt-0.5">{dev.device_type}</div>
                      </td>
                      <td className="p-3.5 font-bold text-[#174E4E]">{dev.ip_address}</td>
                      <td className="p-3.5 text-[#38485A]">{dev.mac_address}</td>
                      <td className="p-3.5 font-sans text-gray-700">{dev.vendor}</td>
                      <td className="p-3.5 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          dev.status === 'ONLINE' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                          dev.status === 'RECENTLY_SEEN' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                          dev.status === 'HISTORICAL' ? 'bg-purple-100 text-purple-800 border-purple-200' :
                          dev.status === 'OFFLINE' ? 'bg-gray-100 text-gray-700 border-gray-300' :
                          'bg-red-100 text-red-800 border-red-200'
                        }`}>
                          {dev.status}
                        </span>
                        <div className="text-[10px] text-gray-500 mt-0.5 truncate max-w-xs" title={dev.status_reason}>
                          {dev.status_reason}
                        </div>
                      </td>
                      <td className="p-3.5 text-[#38485A]">
                        {dev.last_verified_online_at ? new Date(dev.last_verified_online_at).toLocaleString() : 'Unverified'}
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
