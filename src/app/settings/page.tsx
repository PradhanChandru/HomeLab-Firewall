'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { useSOCStore } from '@/lib/store';
import { Sliders, Bell, HardDrive, Cpu, CheckCircle2, Save, Trash2, Server, Shield, Radio, Download } from 'lucide-react';

export default function PlatformSettingsPage() {
  const { logs, clearLogs, isLive, setLiveStatus } = useSOCStore();

  // Settings Form State
  const [maxBufferLimit, setMaxBufferLimit] = useState<number>(1000);
  const [samplingRate, setSamplingRate] = useState<string>('100');
  const [webhookUrl, setWebhookUrl] = useState<string>('https://hooks.slack.com/services/T00/B00/X00');
  const [alertSeverityThreshold, setAlertSeverityThreshold] = useState<string>('HIGH');
  const [desktopNotifications, setDesktopNotifications] = useState<boolean>(true);
  const [retentionPeriod, setRetentionPeriod] = useState<string>('24H');
  const [saveNotification, setSaveNotification] = useState<string | null>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveNotification('Platform configuration updated and applied successfully.');
    setTimeout(() => setSaveNotification(null), 3000);
  };

  const handleExportJson = () => {
    const data = {
      settings: {
        maxBufferLimit,
        samplingRate,
        webhookUrl,
        alertSeverityThreshold,
        desktopNotifications,
        retentionPeriod,
      },
      exportedAt: new Date().toISOString(),
      logsCount: logs.length,
      logs,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `homelab_soc_telemetry_dump_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#101C2C]">Platform Settings & Optimization</h1>
          <p className="text-sm text-[#38485A]">
            Configure telemetry ingestion, alert webhooks, memory retention, and engine tuning parameters.
          </p>
        </div>
        <button
          onClick={handleSaveSettings}
          className="flex items-center space-x-2 px-4 py-2.5 bg-[#174E4E] text-white rounded-xl text-xs font-semibold hover:bg-[#103D3E] transition-colors shadow-sm"
        >
          <Save className="w-4 h-4"/>
          <span>Save Changes</span>
        </button>
      </div>

      {/* Save Toast Notification */}
      {saveNotification && (
        <div className="bg-[#174E4E] text-white p-3.5 rounded-xl text-xs font-medium flex items-center space-x-2 shadow-md">
          <CheckCircle2 className="w-4 h-4 text-[#4B8580]"/>
          <span>{saveNotification}</span>
        </div>
      )}

      {/* Grid Settings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Configuration Forms */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* SECTION 1: Engine Ingestion & Memory Optimization */}
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#9EBDBC]/20">
              <Sliders className="w-5 h-5 text-[#174E4E]"/>
              <h3 className="font-semibold text-[#101C2C] text-sm">Engine Ingestion & Buffer Optimization</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-[#101C2C] block mb-1">Max Stream Buffer Limit</label>
                <select
                  value={maxBufferLimit}
                  onChange={(e) => setMaxBufferLimit(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-[#101C2C] focus:outline-none"
                >
                  <option value={500}>500 Packets (Low Memory)</option>
                  <option value={1000}>1,000 Packets (Recommended)</option>
                  <option value={5000}>5,000 Packets (High Throughput)</option>
                </select>
                <p className="text-[10px] text-[#38485A] mt-1">Controls client browser memory queue size.</p>
              </div>

              <div>
                <label className="font-semibold text-[#101C2C] block mb-1">Packet Sampling Rate</label>
                <select
                  value={samplingRate}
                  onChange={(e) => setSamplingRate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-[#101C2C] focus:outline-none"
                >
                  <option value="100">100% Full Packet Ingestion</option>
                  <option value="50">50% Adaptive Throttling</option>
                  <option value="25">25% High-Stress Burst Mode</option>
                </select>
                <p className="text-[10px] text-[#38485A] mt-1">Throttles incoming frames during heavy DDoS traffic.</p>
              </div>
            </div>
          </div>

          {/* SECTION 2: Real-Time Alerts & Webhook Integration */}
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#9EBDBC]/20">
              <Bell className="w-5 h-5 text-[#174E4E]"/>
              <h3 className="font-semibold text-[#101C2C] text-sm">Alert Integrations & Webhooks</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#101C2C] block mb-1">Webhook Target URL (Slack / Teams / Discord)</label>
                <input
                  type="text"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hooks.slack.com/services/..."
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg font-mono text-[#101C2C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-[#101C2C] block mb-1">Minimum Trigger Threshold</label>
                  <select
                    value={alertSeverityThreshold}
                    onChange={(e) => setAlertSeverityThreshold(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-[#101C2C] focus:outline-none"
                  >
                    <option value="CRITICAL">CRITICAL Threats Only</option>
                    <option value="HIGH">HIGH & CRITICAL Threats</option>
                    <option value="MEDIUM">All Warnings and Threats</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-3 bg-[#FAF9F7] rounded-lg border border-[#9EBDBC]/30 mt-4 md:mt-0">
                  <span className="font-semibold text-[#101C2C]">Browser Desktop Push Alerts</span>
                  <input
                    type="checkbox"
                    checked={desktopNotifications}
                    onChange={(e) => setDesktopNotifications(e.target.checked)}
                    className="w-4 h-4 text-[#174E4E] rounded"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: Storage & Maintenance */}
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#9EBDBC]/20">
              <HardDrive className="w-5 h-5 text-[#174E4E]"/>
              <h3 className="font-semibold text-[#101C2C] text-sm">Storage & Maintenance Policy</h3>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
              <div className="w-full md:w-1/2">
                <label className="font-semibold text-[#101C2C] block mb-1">Auto-Purge Retention Interval</label>
                <select
                  value={retentionPeriod}
                  onChange={(e) => setRetentionPeriod(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-[#101C2C] focus:outline-none"
                >
                  <option value="1H">1 Hour Dynamic Rolling Buffer</option>
                  <option value="24H">24 Hours Standard Session</option>
                  <option value="7D">7 Days Long-Term Storage</option>
                </select>
              </div>

              <div className="w-full md:w-auto flex flex-wrap items-center gap-2 pt-2 md:pt-4">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex items-center justify-center space-x-2 px-3.5 py-2.5 bg-[#FAF9F7] text-[#174E4E] border border-[#9EBDBC]/40 rounded-xl font-semibold hover:bg-white transition-colors"
                >
                  <Download className="w-4 h-4"/>
                  <span>Export JSON</span>
                </button>

                <button
                  type="button"
                  onClick={clearLogs}
                  className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-red-50 text-red-700 border border-red-200 rounded-xl font-semibold hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4"/>
                  <span>Clear Active Buffer ({logs.length} logs)</span>
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: System Status & Diagnostic Panel */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#9EBDBC]/20">
              <Cpu className="w-5 h-5 text-[#174E4E]"/>
              <h3 className="font-semibold text-[#101C2C] text-sm">System Subsystem Diagnostics</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 bg-[#FAF9F7] rounded-xl border border-[#9EBDBC]/20">
                <div className="flex items-center space-x-2">
                  <Server className="w-4 h-4 text-[#174E4E]"/>
                  <span className="font-semibold text-[#101C2C]">FastAPI Telemetry Server</span>
                </div>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-bold text-[10px]">
                  127.0.0.1:8080 ONLINE
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#FAF9F7] rounded-xl border border-[#9EBDBC]/20">
                <div className="flex items-center space-x-2">
                  <Radio className="w-4 h-4 text-[#174E4E]"/>
                  <span className="font-semibold text-[#101C2C]">WebSocket Connection</span>
                </div>
                <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${isLive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                  {isLive ? 'CONNECTED' : 'PAUSED'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#FAF9F7] rounded-xl border border-[#9EBDBC]/20">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-[#174E4E]"/>
                  <span className="font-semibold text-[#101C2C]">Suricata + Scapy Engine</span>
                </div>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-bold text-[10px]">
                  ACTIVE
                </span>
              </div>
            </div>

            {/* Manual Stream Toggle */}
            <div className="pt-2">
              <button
                onClick={() => setLiveStatus(!isLive)}
                className={`w-full py-2.5 rounded-xl font-semibold text-xs text-white transition-colors shadow-sm ${
                  isLive ? 'bg-[#101C2C] hover:bg-[#263548]' : 'bg-[#174E4E] hover:bg-[#103D3E]'
                }`}
              >
                {isLive ? 'Pause Global Telemetry Stream' : 'Resume Global Telemetry Stream'}
              </button>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}
