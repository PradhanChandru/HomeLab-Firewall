'use client';

import React, { useEffect, useState } from 'react';
import { Search, Bell, Shield, Download, FileText, Wifi, CheckCircle2 } from 'lucide-react';

interface NetworkState {
  ssid: string;
  subnet_cidr: string;
  ip_address: string;
  is_rfc1918_private: boolean;
}

interface HeaderProps {
  timeRange?: string;
  onTimeRangeChange?: (range: string) => void;
}

export function Header({ timeRange, onTimeRangeChange }: HeaderProps = {}) {
  const [netInfo, setNetInfo] = useState<NetworkState | null>(null);
  const [unreadAlerts, setUnreadAlerts] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchHeaderTelemetry = async () => {
    try {
      const [netRes, alertRes] = await Promise.all([
        fetch('https://127.0.0.1:8080/api/network/current').catch(() => null),
        fetch('https://127.0.0.1:8080/api/alerts').catch(() => null),
      ]);

      if (netRes && netRes.ok) {
        setNetInfo(await netRes.json());
      }
      if (alertRes && alertRes.ok) {
        const alerts = await alertRes.json();
        if (Array.isArray(alerts)) {
          setUnreadAlerts(alerts.filter((a: any) => a.status === 'UNTRIAGED').length);
        }
      }
    } catch {
      // Handled safely without error modals
    }
  };

  useEffect(() => {
    fetchHeaderTelemetry();
    const interval = setInterval(fetchHeaderTelemetry, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleExportCSV = () => {
    window.open('https://127.0.0.1:8080/api/threats/export-csv', '_blank');
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#9EBDBC]/30 px-6 py-3 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        
        {/* Left: Breadcrumbs & Live Wi-Fi Status */}
        <div className="flex items-center space-x-3 shrink-0">
          <span className="text-[11px] font-bold text-[#38485A] uppercase tracking-wider font-mono">SOC PORTAL</span>
          <span className="text-[#9EBDBC] font-mono">/</span>
          <div className="flex items-center space-x-2 bg-[#FAF9F7] px-2.5 py-1 rounded-lg border border-[#9EBDBC]/30">
            <Wifi className="w-3.5 h-3.5 text-[#174E4E] animate-pulse" />
            <span className="text-xs font-bold font-mono text-[#101C2C]">
              {netInfo?.ssid || 'Detecting...'}
            </span>
            <span className="text-[10px] text-emerald-700 font-mono font-bold">
              ({netInfo?.subnet_cidr || '0.0.0.0/24'})
            </span>
          </div>
        </div>

        {/* Center: Fixed Inline Global Search Bar */}
        <div className="relative flex-1 max-w-md mx-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search CVE, Signature, MAC, IP (Ctrl + K)..."
            className="w-full bg-[#FAF9F7] text-xs font-mono pl-9 pr-12 py-2 rounded-xl border border-[#9EBDBC]/30 focus:outline-none focus:ring-2 focus:ring-[#174E4E]/20 focus:border-[#174E4E]"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-mono bg-white px-1.5 py-0.5 rounded border border-gray-200 text-gray-400">
            Ctrl K
          </kbd>
        </div>

        {/* Right: Functional Control Actions & Live Status */}
        <div className="flex items-center space-x-3 shrink-0">
          
          {/* Active Shield Badge */}
          <div className="hidden lg:flex items-center space-x-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg text-xs font-bold font-sans">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Shield Active</span>
          </div>

          {/* Functional Export Buttons */}
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-[#9EBDBC]/40 text-[#101C2C] rounded-lg text-xs font-bold hover:bg-[#FAF9F7] transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#174E4E]" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#174E4E] text-white rounded-lg text-xs font-bold hover:bg-[#103D3E] transition-all shadow-sm cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF Report</span>
          </button>

          {/* Live Notification Indicator */}
          <div className="relative">
            <button className="p-2 rounded-lg hover:bg-[#FAF9F7] text-gray-600 relative cursor-pointer">
              <Bell className="w-4 h-4" />
              {unreadAlerts > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                  {unreadAlerts > 9 ? '9+' : unreadAlerts}
                </span>
              )}
            </button>
          </div>

          {/* User Profile Badge */}
          <div className="flex items-center space-x-2 pl-2 border-l border-[#9EBDBC]/30">
            <div className="w-7 h-7 rounded-full bg-[#101C2C] text-white flex items-center justify-center text-xs font-bold font-mono">
              SA
            </div>
            <div className="hidden xl:block text-left text-[10px] leading-tight font-sans">
              <div className="font-bold text-[#101C2C]">SOC Admin</div>
              <div className="text-gray-500">Tier-3 Analyst</div>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}

export default Header;
