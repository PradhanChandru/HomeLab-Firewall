'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Search,
  Bell,
  Clock,
  User,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  FileText,
  Download,
  Loader2,
} from 'lucide-react';
import { useFirewallStore, useSOCStore, TimeRange } from '@/lib/store';
import { exportTelemetryCSV, generateClientSecurityPDF, handleDownloadPDFReport } from '@/lib/exportUtils';
import { downloadReport } from '@/lib/reportDownloader';
import { cn } from '@/lib/utils';

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/overview': { title: 'Security Overview', subtitle: 'Network Health & Live Threat Telemetry' },
  '/': { title: 'Security Overview', subtitle: 'Network Health & Live Threat Telemetry' },
  '/dashboard': { title: 'Security Overview', subtitle: 'Network Health & Live Threat Telemetry' },
  '/traffic': { title: 'Live Network Traffic', subtitle: 'Real-Time Packet Stream & Protocol Analysis' },
  '/threats': { title: 'Threat Detection', subtitle: 'Intrusion Signatures & Payload Inspection' },
  '/threat': { title: 'Threat Detection', subtitle: 'Intrusion Signatures & Payload Inspection' },
  '/alerts': { title: 'Security Alerts', subtitle: 'SOC Triage Queue & Incident Management' },
  '/devices': { title: 'Devices & IP Addresses', subtitle: 'Hardware Asset Inventory & Risk Scoring' },
  '/simulation': { title: 'Attack Simulation Lab', subtitle: 'Sandboxed Synthetic Cyber Attack Validation' },
  '/attack': { title: 'Attack Simulation Lab', subtitle: 'Sandboxed Synthetic Cyber Attack Validation' },
  '/logs': { title: 'Event Logs', subtitle: 'High-Density Audit & Telemetry Log Stream' },
  '/events': { title: 'Event Logs & Audit Stream', subtitle: 'High-Density Audit & Telemetry Log Stream' },
  '/event-logs': { title: 'Event Logs & Audit Stream', subtitle: 'High-Density Audit & Telemetry Log Stream' },
  '/analytics': { title: 'Security Analytics', subtitle: 'Historical Threat Trends & Rule Efficacy' },
  '/security-analytics': { title: 'Security Analytics', subtitle: 'Historical Threat Trends & Rule Efficacy' },
  '/heatmap': { title: 'Security Analytics', subtitle: 'Historical Threat Trends & Rule Efficacy' },
  '/rules': { title: 'Detection Rules & Policies', subtitle: 'Suricata & nftables Signature Engine' },
  '/detection-rules': { title: 'Detection Rules & Policies', subtitle: 'Suricata & nftables Signature Engine' },
  '/firewall': { title: 'Detection Rules & Policies', subtitle: 'Suricata & nftables Signature Engine' },
  '/settings': { title: 'Platform Settings', subtitle: 'Hardware Interfaces, Capture Modes & Thresholds' },
  '/platform-settings': { title: 'Platform Settings', subtitle: 'Hardware Interfaces, Capture Modes & Thresholds' },
};

export default function TopHeader() {
  const pathname = usePathname();
  const sidebarCollapsed = useFirewallStore((s) => s.sidebarCollapsed);
  const setSearchModalOpen = useFirewallStore((s) => s.setSearchModalOpen);
  const timeRange = useFirewallStore((s) => s.timeRange);
  const setTimeRange = useFirewallStore((s) => s.setTimeRange);
  const alerts = useFirewallStore((s) => s.alerts);
  const socLogs = useSOCStore((s) => s.logs);

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [downloadingCSV, setDownloadingCSV] = useState(false);

  const onDownloadPDF = async () => {
    if (downloadingPDF) return;
    setDownloadingPDF(true);
    try {
      await downloadReport('/api/reports/security-report.pdf', 'security-report.pdf');
    } catch (err: any) {
      console.error('Failed to download PDF report:', err);
    } finally {
      setDownloadingPDF(false);
    }
  };

  const onDownloadCSV = async () => {
    if (downloadingCSV) return;
    setDownloadingCSV(true);
    try {
      await downloadReport('/api/reports/security-report.csv', 'security-report.csv');
    } catch (err: any) {
      console.error('Failed to download CSV audit log:', err);
    } finally {
      setDownloadingCSV(false);
    }
  };

  const routeInfo = ROUTE_TITLES[pathname] || {
    title: 'SOC Dashboard',
    subtitle: 'Enterprise Security Monitoring',
  };

  const activeAlertsCount = alerts.filter((a) => a.status === 'NEW' || a.status === 'INVESTIGATING').length;

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 h-16 bg-white border-b border-[rgba(158,189,188,0.30)] flex items-center justify-between px-6 transition-all duration-300',
        sidebarCollapsed ? 'left-16' : 'left-64'
      )}
    >
      {/* Left: View Title & Breadcrumb */}
      <div className="flex items-center gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#38485A]">
              SOC Portal
            </span>
            <span className="text-[#9EBDBC]">/</span>
            <h1 className="font-semibold text-[16px] text-[#101C2C] leading-none">
              {routeInfo.title}
            </h1>
          </div>
          <p className="text-[11px] text-[#38485A] hidden sm:block mt-0.5">
            {routeInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Center: Global Search Bar */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <button
          onClick={() => setSearchModalOpen(true)}
          className="w-full flex items-center justify-between px-3.5 py-1.5 rounded-[8px] bg-[#FAF9F7] border border-[rgba(158,189,188,0.40)] text-[13px] text-[#38485A] hover:border-[#174E4E] hover:bg-white transition-all shadow-xs group"
        >
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[#4B8580] group-hover:text-[#174E4E]" />
            <span>Search IP, CVE, Signature, MAC, Hash...</span>
          </div>
          <kbd className="flex items-center gap-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-[rgba(158,189,188,0.40)] text-[#17212A]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Mobile Search Button */}
        <button
          onClick={() => setSearchModalOpen(true)}
          className="md:hidden p-2 rounded-[8px] border border-[rgba(158,189,188,0.30)] text-[#38485A] hover:bg-[#FAF9F7]"
          title="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Time Range Selector */}
        <div className="relative flex items-center">
          <Clock className="w-3.5 h-3.5 text-[#38485A] absolute left-2.5 pointer-events-none" />
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
            className="pl-8 pr-7 py-1.5 text-[12px] font-medium rounded-[8px] bg-[#FAF9F7] border border-[rgba(158,189,188,0.40)] text-[#101C2C] focus:outline-none focus:ring-2 focus:ring-[#174E4E]/20 focus:border-[#174E4E] cursor-pointer appearance-none"
          >
            <option value="15m">Last 15 minutes</option>
            <option value="1h">Last 1 hour</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <ChevronDown className="w-3 h-3 text-[#38485A] absolute right-2 pointer-events-none" />
        </div>

        {/* System Health Pill */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#E6F0F0] border border-[#B8DCDA] text-[#174E4E] text-[11px] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-[#174E4E]" />
          <span>Firewall Shield: Active</span>
        </div>

        {/* Export CSV Button */}
        <button
          onClick={onDownloadCSV}
          disabled={downloadingCSV}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#FAF9F7] border border-[rgba(158,189,188,0.40)] text-[#101C2C] text-[12px] font-semibold hover:bg-white transition-colors shadow-xs disabled:opacity-50"
          title="Export telemetry stream to CSV"
        >
          {downloadingCSV ? (
            <Loader2 className="w-3.5 h-3.5 text-[#174E4E] animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5 text-[#174E4E]" />
          )}
          <span>{downloadingCSV ? 'Exporting...' : 'Export CSV'}</span>
        </button>

        {/* Executive PDF Report Button */}
        <button
          onClick={onDownloadPDF}
          disabled={downloadingPDF}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#174E4E] text-white text-[12px] font-semibold hover:bg-[#103D3E] transition-colors shadow-xs disabled:opacity-50"
          title="Download Executive Client Security PDF Report"
        >
          {downloadingPDF ? (
            <Loader2 className="w-3.5 h-3.5 text-[#9EBDBC] animate-spin" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-[#9EBDBC]" />
          )}
          <span>{downloadingPDF ? 'Generating...' : 'Security PDF Report'}</span>
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setNotificationOpen(!notificationOpen)}
            className="relative p-2 rounded-[8px] border border-[rgba(158,189,188,0.30)] text-[#263548] hover:bg-[#FAF9F7] hover:text-[#101C2C] transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {activeAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B91C1C] text-[9px] font-bold text-white ring-2 ring-white">
                {activeAlertsCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {notificationOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-[8px] bg-white border border-[rgba(158,189,188,0.40)] shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3.5 py-2 border-b border-[rgba(158,189,188,0.20)] flex items-center justify-between">
                <span className="font-semibold text-[13px] text-[#101C2C]">Active SOC Alerts</span>
                <span className="text-[11px] font-mono text-[#4B8580]">{activeAlertsCount} Unresolved</span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-[rgba(158,189,188,0.15)]">
                {alerts.slice(0, 4).map((alert) => (
                  <div key={alert.id} className="p-3 hover:bg-[#FAF9F7] transition-colors">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-[#B91C1C]">{alert.id}</span>
                      <span className="text-[#38485A]">{alert.timeElapsed}</span>
                    </div>
                    <p className="text-[12px] font-medium text-[#101C2C] mt-0.5 line-clamp-1">
                      {alert.title}
                    </p>
                    <div className="text-[11px] font-mono text-[#38485A] mt-1 flex items-center justify-between">
                      <span>{alert.sourceIp}</span>
                      <span className="text-[10px] uppercase font-bold text-[#C2410C]">{alert.status}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-3 py-2 border-t border-[rgba(158,189,188,0.20)] text-center">
                <a
                  href="/alerts"
                  onClick={() => setNotificationOpen(false)}
                  className="text-[12px] font-medium text-[#174E4E] hover:underline inline-flex items-center gap-1"
                >
                  View All Alerts Queue <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-[8px] border border-[rgba(158,189,188,0.30)] hover:bg-[#FAF9F7] transition-colors"
          >
            <div className="w-6 h-6 rounded-full bg-[#174E4E] text-white flex items-center justify-center font-bold text-[10px]">
              SA
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-[12px] font-semibold text-[#101C2C] leading-none">SOC Admin</span>
              <span className="text-[10px] text-[#38485A]">Tier-3 Analyst</span>
            </div>
            <ChevronDown className="w-3 h-3 text-[#38485A]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-[8px] bg-white border border-[rgba(158,189,188,0.40)] shadow-lg py-1.5 z-50">
              <div className="px-3 py-2 border-b border-[rgba(158,189,188,0.20)]">
                <p className="text-[12px] font-semibold text-[#101C2C]">SOC Operator</p>
                <p className="text-[11px] font-mono text-[#38485A]">admin@homelab.local</p>
              </div>
              <a
                href="/settings"
                onClick={() => setProfileOpen(false)}
                className="block px-3 py-2 text-[12px] text-[#263548] hover:bg-[#FAF9F7]"
              >
                Platform Settings
              </a>
              <div className="px-3 py-1.5 text-[11px] text-[#4B8580] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> All Nodes Connected
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
