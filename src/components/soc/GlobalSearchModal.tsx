'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Shield,
  Server,
  AlertOctagon,
  FileText,
  Sliders,
  ArrowRight
} from 'lucide-react';
import { useFirewallStore } from '@/lib/store';

export default function GlobalSearchModal() {
  const router = useRouter();
  const searchModalOpen = useFirewallStore((s) => s.searchModalOpen);
  const setSearchModalOpen = useFirewallStore((s) => s.setSearchModalOpen);
  const threats = useFirewallStore((s) => s.threats);
  const devices = useFirewallStore((s) => s.devices);
  const rules = useFirewallStore((s) => s.rules);
  const alerts = useFirewallStore((s) => s.alerts);
  const [query, setQuery] = useState('');

  // Keyboard shortcut listener: Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setSearchModalOpen]);

  if (!searchModalOpen) return null;

  const cleanQuery = query.trim().toLowerCase();

  const filteredThreats = threats.filter(
    (t) =>
      t.title.toLowerCase().includes(cleanQuery) ||
      t.sourceIp.includes(cleanQuery) ||
      t.id.toLowerCase().includes(cleanQuery) ||
      (t.cveReference && t.cveReference.toLowerCase().includes(cleanQuery))
  );

  const filteredDevices = devices.filter(
    (d) =>
      d.name.toLowerCase().includes(cleanQuery) ||
      d.ip.includes(cleanQuery) ||
      d.mac.toLowerCase().includes(cleanQuery) ||
      d.segment.toLowerCase().includes(cleanQuery)
  );

  const filteredRules = rules.filter(
    (r) =>
      r.name.toLowerCase().includes(cleanQuery) ||
      r.ruleCode.toLowerCase().includes(cleanQuery) ||
      r.category.toLowerCase().includes(cleanQuery)
  );

  const handleSelect = (href: string) => {
    setSearchModalOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-[#101C2C]/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white rounded-[12px] border border-[rgba(158,189,188,0.40)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-[rgba(158,189,188,0.30)] bg-white gap-3">
          <Search className="w-5 h-5 text-[#174E4E]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search IPs, CVEs, IDS signatures, MAC addresses, rules, devices..."
            className="w-full text-[14px] text-[#101C2C] placeholder-[#38485A]/70 focus:outline-none bg-transparent"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-[#38485A] hover:text-[#101C2C]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#FAF9F7] border border-[rgba(158,189,188,0.40)] text-[#38485A]">
            ESC
          </kbd>
        </div>

        {/* Results Container */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {/* Quick Navigation Section if query is empty */}
          {!cleanQuery && (
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#38485A] px-2 py-1">
                Quick Navigation
              </div>
              <button
                onClick={() => handleSelect('/overview')}
                className="w-full flex items-center justify-between p-2 rounded-[6px] text-left hover:bg-[#FAF9F7] text-[13px] text-[#101C2C] group"
              >
                <span className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#174E4E]" />
                  Security Overview & Telemetry
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#38485A] group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => handleSelect('/traffic')}
                className="w-full flex items-center justify-between p-2 rounded-[6px] text-left hover:bg-[#FAF9F7] text-[13px] text-[#101C2C] group"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#174E4E]" />
                  Live Packet Telemetry Stream
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#38485A] group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => handleSelect('/simulation')}
                className="w-full flex items-center justify-between p-2 rounded-[6px] text-left hover:bg-[#FAF9F7] text-[13px] text-[#101C2C] group"
              >
                <span className="flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-[#174E4E]" />
                  Sandboxed Attack Simulation Lab
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#38485A] group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}

          {/* Threats Matches */}
          {filteredThreats.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#38485A] px-2 py-1">
                Threat Incidents ({filteredThreats.length})
              </div>
              <div className="space-y-1">
                {filteredThreats.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleSelect('/threats')}
                    className="w-full flex items-center justify-between p-2.5 rounded-[6px] text-left hover:bg-[#FAF9F7] border border-transparent hover:border-[rgba(158,189,188,0.30)] transition-colors group"
                  >
                    <div>
                      <div className="font-medium text-[13px] text-[#101C2C] flex items-center gap-2">
                        <AlertOctagon className="w-3.5 h-3.5 text-[#B91C1C]" />
                        {t.title}
                      </div>
                      <div className="text-[11px] font-mono text-[#38485A] mt-0.5">
                        ID: {t.id} • Target: {t.targetIp} • Source: {t.sourceIp}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#174E4E]">
                      {t.severity}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Device Matches */}
          {filteredDevices.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#38485A] px-2 py-1">
                Device Inventory ({filteredDevices.length})
              </div>
              <div className="space-y-1">
                {filteredDevices.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => handleSelect('/devices')}
                    className="w-full flex items-center justify-between p-2.5 rounded-[6px] text-left hover:bg-[#FAF9F7] border border-transparent hover:border-[rgba(158,189,188,0.30)] transition-colors group"
                  >
                    <div>
                      <div className="font-medium text-[13px] text-[#101C2C] flex items-center gap-2">
                        <Server className="w-3.5 h-3.5 text-[#174E4E]" />
                        {d.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#38485A] mt-0.5">
                        IP: {d.ip} • MAC: {d.mac} • Segment: {d.segment}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[#38485A]">
                      Risk: {d.riskScore}/100
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Rule Matches */}
          {filteredRules.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#38485A] px-2 py-1">
                Detection Rules ({filteredRules.length})
              </div>
              <div className="space-y-1">
                {filteredRules.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => handleSelect('/rules')}
                    className="w-full flex items-center justify-between p-2.5 rounded-[6px] text-left hover:bg-[#FAF9F7] border border-transparent hover:border-[rgba(158,189,188,0.30)] transition-colors group"
                  >
                    <div>
                      <div className="font-medium text-[13px] text-[#101C2C] flex items-center gap-2">
                        <Sliders className="w-3.5 h-3.5 text-[#4B8580]" />
                        {r.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#38485A] mt-0.5">
                        Code: {r.ruleCode} • Category: {r.category} • Action: {r.actionOnMatch}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[#174E4E]">
                      {r.totalMatches} matches
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Empty Results State */}
          {cleanQuery &&
            filteredThreats.length === 0 &&
            filteredDevices.length === 0 &&
            filteredRules.length === 0 && (
              <div className="p-8 text-center text-[#38485A]">
                <Search className="w-8 h-8 text-[#9EBDBC] mx-auto mb-2" />
                <p className="text-[14px] font-medium text-[#101C2C]">No matching telemetry found</p>
                <p className="text-[12px] text-[#38485A] mt-1">
                  Try searching for an exact IP (e.g. 185.220.101.5), rule name, or CVE.
                </p>
              </div>
            )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 bg-[#FAF9F7] border-t border-[rgba(158,189,188,0.25)] flex items-center justify-between text-[11px] text-[#38485A]">
          <span>Use <b>↑ ↓</b> to navigate, <b>Enter</b> to select</span>
          <span className="font-mono">HomeLab Firewall Global Index</span>
        </div>
      </div>
    </div>
  );
}
