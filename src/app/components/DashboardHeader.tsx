'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  Clock,
  ChevronDown,
  FileText,
  Bell,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sliders,
  Shield,
} from 'lucide-react';
import { useHeaderTelemetry } from '@/hooks/useHeaderTelemetry';
import { useFirewallStore, TimeRange } from '@/lib/store';
import { downloadReport } from '@/lib/reportDownloader';
import { useTimeRange, TimeRangeKey } from '@/context/TimeRangeContext';

export const HeaderTimePicker = () => {
  const { timeRange, setTimeRange } = useTimeRange();

  const options: { label: string; value: TimeRangeKey }[] = [
    { label: 'Last 15m', value: '15m' },
    { label: 'Last 1h', value: '1h' },
    { label: 'Last 24h', value: '24h' },
    { label: 'Last 7d', value: '7d' },
    { label: 'Last 30d', value: '30d' },
  ];

  return (
    <div className="time-picker-dropdown inline-flex items-center">
      <select 
        value={timeRange} 
        onChange={(e) => setTimeRange(e.target.value as TimeRangeKey)}
        className="bg-white border border-[#d1d5db] text-[#374151] rounded-full text-xs font-medium px-3 py-1.5 focus:outline-none cursor-pointer hover:bg-gray-50 transition-colors"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
};

const ROUTE_CONFIG: Record<string, { title: string; breadcrumb: string }> = {
  '/overview': { title: 'Security Overview', breadcrumb: 'SOC PORTAL / OVERVIEW' },
  '/traffic': { title: 'Live Network Traffic', breadcrumb: 'SOC PORTAL / TRAFFIC' },
  '/threats': { title: 'Real-Time Threat Detection', breadcrumb: 'SOC PORTAL / THREATS' },
  '/alerts': { title: 'Security Incident & Alert Triage', breadcrumb: 'SOC PORTAL / ALERTS' },
  '/devices': { title: 'Devices & Network Inventory', breadcrumb: 'SOC PORTAL / DEVICES' },
  '/simulation': { title: 'Attack Simulation Lab', breadcrumb: 'SOC PORTAL / SIMULATION' },
  '/logs': { title: 'Event Logs & Audit Stream', breadcrumb: 'SOC PORTAL / LOGS' },
  '/analytics': { title: 'Security Analytics & Metrics', breadcrumb: 'SOC PORTAL / ANALYTICS' },
  '/security-analytics': { title: 'Security Analytics & Metrics', breadcrumb: 'SOC PORTAL / ANALYTICS' },
  '/rules': { title: 'Detection Rules & Policies', breadcrumb: 'SOC PORTAL / RULES' },
  '/settings': { title: 'Platform Settings', breadcrumb: 'SOC PORTAL / SETTINGS' },
  '/reports': { title: 'Executive Audit Reports', breadcrumb: 'SOC PORTAL / REPORTS' },
  '/threat-detection': { title: 'Deep Packet Inspection (DPI)', breadcrumb: 'SOC PORTAL / DPI ENGINE' },
  '/live-traffic': { title: 'Live Network Traffic', breadcrumb: 'SOC PORTAL / TRAFFIC' },
  '/detection-rules': { title: 'Detection Rules & Policies', breadcrumb: 'SOC PORTAL / RULES' },
  '/events': { title: 'Event Logs & Audit Stream', breadcrumb: 'SOC PORTAL / LOGS' },
};

const TIME_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '15m', label: 'Last 15m' },
  { value: '1h', label: 'Last 1h' },
  { value: '24h', label: 'Last 24h' },
  { value: '7d', label: 'Last 7d' },
  { value: '30d', label: 'Last 30d' },
];

export interface DashboardHeaderProps {
  toggleSidebar?: () => void;
}

export function DashboardHeader({ toggleSidebar }: DashboardHeaderProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { telemetry, refetch } = useHeaderTelemetry();

  // Global TimeRangeContext bindings (synced with store)
  const { timeRange, setTimeRange } = useTimeRange();
  const storeToggleSidebar = useFirewallStore((s) => s.toggleSidebar);

  // Safe fallback if toggleSidebar is called
  const handleSidebarToggle = () => {
    if (toggleSidebar) {
      toggleSidebar();
    } else if (storeToggleSidebar) {
      storeToggleSidebar();
    } else {
      console.log('Sidebar toggle triggered');
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [showTimeDropdown, setShowTimeDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const timeDropdownRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const routeConfig = ROUTE_CONFIG[pathname] || {
    title: 'SOC Workbench',
    breadcrumb: 'SOC PORTAL / ACTIVE',
  };

  const selectedTimeLabel =
    TIME_OPTIONS.find((opt) => opt.value === timeRange)?.label || 'Last 1h';

  // Keyboard shortcut: Ctrl + K / Cmd + K to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (timeDropdownRef.current && !timeDropdownRef.current.contains(e.target as Node)) {
        setShowTimeDropdown(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/traffic?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSelectTime = (val: TimeRange) => {
    setTimeRange(val);
    setShowTimeDropdown(false);
  };

  const handleExportPDF = async () => {
    if (isExportingPDF) return;
    setIsExportingPDF(true);
    try {
      await downloadReport('/api/reports/security-report.pdf', 'Homelab_SOC_Executive_Report.pdf');
    } catch {
      window.print();
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <header
      className="soc-navbar"
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        height: '60px',
        padding: '0 20px',
        boxSizing: 'border-box',
        flexWrap: 'nowrap',
        gap: '16px',
        background: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
      }}
    >
      
      {/* ======================================================================= */}
      {/* 2. LEFT SECTION (Title & Breadcrumb): flex-shrink: 0                     */}
      {/* ======================================================================= */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '1px',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.05em',
            color: '#6b7280',
            fontFamily: 'monospace',
            textTransform: 'uppercase',
            lineHeight: 1,
          }}
        >
          {routeConfig.breadcrumb}
        </span>
        <h1
          style={{
            fontSize: '16px',
            fontWeight: 700,
            color: '#111827',
            margin: 0,
            whiteSpace: 'nowrap',
            lineHeight: 1.2,
          }}
        >
          {routeConfig.title}
        </h1>
      </div>

      {/* ======================================================================= */}
      {/* 3. CENTER SECTION (Search Bar - Constrained 420px): flex: 0 1 420px      */}
      {/* ======================================================================= */}
      <div
        style={{
          flex: '0 1 420px',
          maxWidth: '420px',
          width: '100%',
          position: 'relative',
          margin: '0 12px',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <form onSubmit={handleSearchSubmit} style={{ position: 'relative', width: '100%' }}>
          {/* Search Icon */}
          <Search
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '14px',
              height: '14px',
              color: '#111827',
              opacity: 0.5,
              pointerEvents: 'none',
            }}
          />

          {/* Capsule / Pill Input */}
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search CVE, IP, MAC, hostname..."
            style={{
              height: '36px',
              borderRadius: '9999px',
              background: '#f3f4f6',
              border: '1px solid #e5e7eb',
              padding: '0 44px 0 36px',
              fontSize: '13px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              color: '#111827',
            }}
            className="focus:bg-white focus:border-[#0f4c5c] focus:ring-1 focus:ring-[#0f4c5c] transition-all"
          />

          {/* "Ctrl K" Badge */}
          <kbd
            style={{
              position: 'absolute',
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '11px',
              padding: '2px 6px',
              borderRadius: '4px',
              background: '#ffffff',
              border: '1px solid #d1d5db',
              color: '#6b7280',
              fontFamily: 'monospace',
              pointerEvents: 'none',
              lineHeight: 1,
            }}
            className="hidden sm:inline-flex items-center"
          >
            Ctrl K
          </kbd>
        </form>
      </div>

      {/* ======================================================================= */}
      {/* 4. RIGHT SECTION (All Action Items Inline): flex-shrink: 0               */}
      {/* ======================================================================= */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
          flexShrink: 0,
        }}
      >
        {/* Time Filter ("Last 1h"): height 36px, border-radius 9999px */}
        <div className="relative" ref={timeDropdownRef}>
          <button
            type="button"
            onClick={() => setShowTimeDropdown(!showTimeDropdown)}
            style={{
              height: '36px',
              padding: '0 12px',
              borderRadius: '9999px',
              border: '1px solid #d1d5db',
              fontSize: '12px',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#ffffff',
              color: '#374151',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              boxSizing: 'border-box',
            }}
            className="hover:bg-gray-50 transition-colors"
            title="Filter telemetry window"
          >
            <Clock style={{ width: '13px', height: '13px', color: '#6b7280', flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap' }}>{selectedTimeLabel}</span>
            <ChevronDown style={{ width: '13px', height: '13px', color: '#6b7280', flexShrink: 0 }} />
          </button>

          {showTimeDropdown && (
            <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-[8px] border border-[#e5e7eb] shadow-lg py-1 z-50 text-xs font-mono">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectTime(opt.value)}
                  className={`w-full text-left px-3 py-1.5 transition-colors cursor-pointer flex items-center justify-between ${
                    timeRange === opt.value
                      ? 'bg-[#0f4c5c] text-white font-bold'
                      : 'hover:bg-[#f9fafb] text-[#111827]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {timeRange === opt.value && <CheckCircle2 className="w-3 h-3 text-white" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status Badge ("Telemetry Active"): height 34px, border-radius 9999px */}
        {telemetry.connectionStatus === 'CONNECTED' ? (
          <div
            style={{
              height: '34px',
              padding: '0 12px',
              borderRadius: '9999px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#047857',
              fontSize: '12px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              userSelect: 'none',
              boxSizing: 'border-box',
            }}
            title="Live WebSocket telemetry connection active"
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '9999px',
                backgroundColor: '#10b981',
                flexShrink: 0,
              }}
              className="animate-pulse"
            />
            <span style={{ whiteSpace: 'nowrap' }}>Telemetry Active</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={refetch}
            style={{
              height: '34px',
              padding: '0 12px',
              borderRadius: '9999px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              fontSize: '12px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              cursor: 'pointer',
              boxSizing: 'border-box',
            }}
            className="hover:bg-red-100 transition-colors"
            title="Telemetry disconnected. Click to reconnect."
          >
            <AlertCircle style={{ width: '13px', height: '13px', color: '#dc2626', flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap' }}>
              {telemetry.connectionStatus === 'RECONNECTING' ? 'Reconnecting...' : 'Disconnected'}
            </span>
          </button>
        )}

        {/* CTA Button ("PDF Report"): height 36px, border-radius 9999px, background: #0f4c5c */}
        <button
          type="button"
          onClick={handleExportPDF}
          disabled={isExportingPDF}
          style={{
            height: '36px',
            padding: '0 14px',
            borderRadius: '9999px',
            background: '#0f4c5c',
            color: '#ffffff',
            border: 'none',
            fontSize: '12px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            boxSizing: 'border-box',
          }}
          className="hover:bg-[#0c3c49] transition-colors disabled:opacity-50"
          title="Download Executive Compliance PDF"
        >
          {isExportingPDF ? (
            <RefreshCw style={{ width: '13px', height: '13px', flexShrink: 0 }} className="animate-spin text-white" />
          ) : (
            <FileText style={{ width: '13px', height: '13px', flexShrink: 0, color: '#ffffff' }} />
          )}
          <span style={{ whiteSpace: 'nowrap' }}>PDF Report</span>
        </button>

        {/* Notification Bell: width 36px, height 36px, border-radius: 50% */}
        <button
          type="button"
          onClick={() => router.push('/alerts')}
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            border: '1px solid #e5e7eb',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            position: 'relative',
            color: '#374151',
            boxSizing: 'border-box',
          }}
          className="hover:bg-gray-50 transition-colors"
          title={`Security Incidents & Alerts (${telemetry.unreadAlertCount} unread)`}
          aria-label="Security Alerts"
        >
          <Bell style={{ width: '15px', height: '15px' }} />
          {telemetry.unreadAlertCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                minWidth: '15px',
                height: '15px',
                padding: '0 3px',
                backgroundColor: '#dc2626',
                color: '#ffffff',
                borderRadius: '9999px',
                fontSize: '9px',
                fontWeight: 700,
                fontFamily: 'monospace',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {telemetry.unreadAlertCount > 9 ? '9+' : telemetry.unreadAlertCount}
            </span>
          )}
        </button>

        {/* User Profile ("SA"): width 34px, height 34px, border-radius: 50% + small chevron */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '0 2px',
              flexShrink: 0,
            }}
            aria-label="User Profile"
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: '#0f172a',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              SA
            </div>
            <ChevronDown style={{ width: '13px', height: '13px', color: '#6b7280', flexShrink: 0 }} />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-[8px] border border-[#e5e7eb] shadow-lg py-2 z-50 text-xs font-sans">
              <div className="px-3 py-1.5 border-b border-gray-100">
                <div className="font-bold text-[#111827]">Pradhan Chandru C</div>
                <div className="text-[10px] text-gray-500 font-mono">SOC Cybersecurity Analyst</div>
              </div>
              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    router.push('/settings');
                    setShowProfileMenu(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-gray-700 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#0f4c5c]" />
                  <span>Platform Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    router.push('/overview');
                    setShowProfileMenu(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-gray-700 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 text-[#0f4c5c]" />
                  <span>SOC Overview</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

    </header>
  );
}

export default DashboardHeader;
