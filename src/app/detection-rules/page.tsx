'use client';

import React, { useState, useMemo } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { useSOCStore } from '@/lib/store';
import { ShieldCheck, ShieldAlert, Plus, Search, Terminal, ToggleLeft, ToggleRight, SlidersHorizontal } from 'lucide-react';

interface DetectionRule {
  id: string;
  name: string;
  category: 'WEB APP' | 'RECONNAISSANCE' | 'NETWORK PROTOCOL' | 'EXFILTRATION';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  action: 'BLOCK' | 'ALERT' | 'LOG';
  pattern: string;
  enabled: boolean;
}

const INITIAL_RULES: DetectionRule[] = [
  {
    id: 'RULE-1001',
    name: 'SQL Injection Signature Detection',
    category: 'WEB APP',
    severity: 'CRITICAL',
    action: 'BLOCK',
    pattern: "SELECT | UNION | DROP TABLE | ' OR '1'='1",
    enabled: true,
  },
  {
    id: 'RULE-1002',
    name: 'Cross-Site Scripting (XSS) Vector',
    category: 'WEB APP',
    severity: 'HIGH',
    action: 'BLOCK',
    pattern: '<script> | javascript: | onerror=',
    enabled: true,
  },
  {
    id: 'RULE-1003',
    name: 'Directory Path Traversal Sequence',
    category: 'WEB APP',
    severity: 'HIGH',
    action: 'BLOCK',
    pattern: '../.. | ..\\..',
    enabled: true,
  },
  {
    id: 'RULE-1004',
    name: 'TCP SYN Port Reconnaissance Probe',
    category: 'RECONNAISSANCE',
    severity: 'MEDIUM',
    action: 'ALERT',
    pattern: 'UNAUTHORIZED_PORT_PROBE [21,22,80,443,3306]',
    enabled: true,
  },
  {
    id: 'RULE-1005',
    name: 'DNS Subdomain Tunneling Exfiltration',
    category: 'EXFILTRATION',
    severity: 'HIGH',
    action: 'ALERT',
    pattern: 'DNS Query for Bogon Subnet',
    enabled: true,
  },
  {
    id: 'RULE-1006',
    name: 'OS Command Injection Sequence',
    category: 'WEB APP',
    severity: 'CRITICAL',
    action: 'BLOCK',
    pattern: '; cat /etc/shadow | && dir C:\\',
    enabled: true,
  },
];

export default function DetectionRulesPage() {
  const { logs } = useSOCStore();
  const [rules, setRules] = useState<DetectionRule[]>(INITIAL_RULES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Rule Form State
  const [newRuleName, setNewRuleName] = useState('');
  const [newCategory, setNewCategory] = useState<DetectionRule['category']>('WEB APP');
  const [newSeverity, setNewSeverity] = useState<DetectionRule['severity']>('HIGH');
  const [newPattern, setNewPattern] = useState('');

  // 1. Calculate Real-Time Rule Hits and Last Triggered Timestamps from live logs
  const ruleMetrics = useMemo(() => {
    const hitsMap: Record<string, { count: number; lastSeen: string }> = {};

    logs.forEach((log) => {
      if (!log.rule_triggered || log.rule_triggered === 'Clean Traffic Pass') return;

      // Match log rule to rule definitions
      rules.forEach((rule) => {
        if (
          log.rule_triggered.toLowerCase().includes(rule.name.toLowerCase()) ||
          log.rule_triggered.toLowerCase().includes(rule.category.toLowerCase()) ||
          (rule.id === 'RULE-1001' && log.rule_triggered.includes('SQL')) ||
          (rule.id === 'RULE-1002' && log.rule_triggered.includes('XSS')) ||
          (rule.id === 'RULE-1003' && log.rule_triggered.includes('PATH')) ||
          (rule.id === 'RULE-1004' && log.rule_triggered.includes('PORT')) ||
          (rule.id === 'RULE-1005' && log.rule_triggered.includes('DNS')) ||
          (rule.id === 'RULE-1006' && log.rule_triggered.includes('CMD'))
        ) {
          if (!hitsMap[rule.id]) {
            hitsMap[rule.id] = { count: 0, lastSeen: log.timestamp };
          }
          hitsMap[rule.id].count += 1;
          hitsMap[rule.id].lastSeen = log.timestamp;
        }
      });
    });

    return hitsMap;
  }, [logs, rules]);

  // Toggle Rule Status
  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  // Handle Add Custom Rule
  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName || !newPattern) return;

    const newRule: DetectionRule = {
      id: `RULE-${1000 + rules.length + 1}`,
      name: newRuleName,
      category: newCategory,
      severity: newSeverity,
      action: newSeverity === 'CRITICAL' || newSeverity === 'HIGH' ? 'BLOCK' : 'ALERT',
      pattern: newPattern,
      enabled: true,
    };

    setRules((prev) => [newRule, ...prev]);
    setNewRuleName('');
    setNewPattern('');
    setShowAddModal(false);
  };

  // Filter Rules
  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const matchesCategory = selectedCategory === 'ALL' || rule.category === selectedCategory;
      const matchesSearch =
        rule.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rule.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rule.pattern.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [rules, selectedCategory, searchQuery]);

  const totalHitsSum = Object.values(ruleMetrics).reduce((acc, curr) => acc + curr.count, 0);

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#101C2C]">Detection Rules & Policies</h1>
          <p className="text-sm text-[#38485A]">
            Manage active Suricata and firewall IDS signature policies linked to real-time packet evaluation.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-4 py-2.5 bg-[#174E4E] text-white rounded-xl text-xs font-semibold hover:bg-[#103D3E] transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4"/>
          <span>Add Custom Detection Rule</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-[#38485A]">Registered Rules</div>
            <div className="text-2xl font-bold text-[#101C2C] mt-1">{rules.length} Policies</div>
          </div>
          <div className="p-2.5 bg-[#FAF9F7] text-[#174E4E] rounded-lg border border-[#9EBDBC]/30">
            <SlidersHorizontal className="w-5 h-5"/>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-[#38485A]">Active Enforcements</div>
            <div className="text-2xl font-bold text-[#101C2C] mt-1">
              {rules.filter((r) => r.enabled).length} Active
            </div>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
            <ShieldCheck className="w-5 h-5"/>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-[#38485A]">Total Signature Hits</div>
            <div className="text-2xl font-bold text-[#101C2C] mt-1">{totalHitsSum} Hits</div>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
            <ShieldAlert className="w-5 h-5"/>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-[#38485A]">Inspection Engine</div>
            <div className="text-sm font-bold text-[#101C2C] mt-2 font-mono">Suricata + Scapy</div>
          </div>
          <div className="p-2.5 bg-[#FAF9F7] text-[#263548] rounded-lg border border-[#9EBDBC]/30">
            <Terminal className="w-5 h-5"/>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#38485A]"/>
          <input
            type="text"
            placeholder="Search rules by ID, title, or signature pattern..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-sm text-[#101C2C] focus:outline-none focus:border-[#174E4E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'WEB APP', 'RECONNAISSANCE', 'EXFILTRATION'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-[#101C2C] text-white'
                  : 'bg-[#FAF9F7] text-[#263548] border border-[#9EBDBC]/30 hover:bg-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Rules Inventory Table */}
      <div className="bg-white rounded-xl border border-[#9EBDBC]/30 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F7] border-b border-[#9EBDBC]/30 text-xs font-semibold text-[#263548]">
                <th className="p-4">RULE ID</th>
                <th className="p-4">RULE DEFINITION & TITLE</th>
                <th className="p-4">CATEGORY</th>
                <th className="p-4">SEVERITY</th>
                <th className="p-4">SIGNATURE PATTERN</th>
                <th className="p-4">REAL-TIME HITS</th>
                <th className="p-4">ENFORCEMENT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9EBDBC]/20 text-xs text-[#17212A]">
              {filteredRules.map((rule) => {
                const metric = ruleMetrics[rule.id] || { count: 0, lastSeen: 'Never' };
                return (
                  <tr key={rule.id} className="hover:bg-[#FAF9F7]/80 transition-colors">
                    <td className="p-4 font-mono font-bold text-[#101C2C]">{rule.id}</td>
                    <td className="p-4">
                      <div className="font-semibold text-[#101C2C]">{rule.name}</div>
                      <div className="text-[10px] text-[#38485A]">Action: {rule.action} ON MATCH</div>
                    </td>
                    <td className="p-4 font-medium text-[#263548]">{rule.category}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          rule.severity === 'CRITICAL'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : rule.severity === 'HIGH'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {rule.severity}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-[11px] bg-[#FAF9F7] rounded border border-[#9EBDBC]/20 text-[#263548] max-w-xs truncate">
                      {rule.pattern}
                    </td>
                    <td className="p-4 font-mono">
                      <div className="font-bold text-[#101C2C]">{metric.count} matches</div>
                      <div className="text-[10px] text-[#38485A]">Last: {metric.lastSeen}</div>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => toggleRule(rule.id)}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          rule.enabled
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                            : 'bg-gray-100 text-gray-500 border border-gray-300'
                        }`}
                      >
                        {rule.enabled ? (
                          <>
                            <ToggleRight className="w-4 h-4 text-emerald-600"/>
                            <span>ACTIVE</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4 text-gray-400"/>
                            <span>DISABLED</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Custom Rule Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#9EBDBC]/40 shadow-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#101C2C]">Add Custom Detection Rule</h3>
            <form onSubmit={handleAddRule} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#101C2C] block mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Remote Code Execution Probe"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs text-[#101C2C]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#101C2C] block mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as DetectionRule['category'])}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs text-[#101C2C]"
                >
                  <option value="WEB APP">WEB APP</option>
                  <option value="RECONNAISSANCE">RECONNAISSANCE</option>
                  <option value="EXFILTRATION">EXFILTRATION</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#101C2C] block mb-1">Severity Tier</label>
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as DetectionRule['severity'])}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs text-[#101C2C]"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#101C2C] block mb-1">Signature Byte Pattern</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. exec( | system( | eval("
                  value={newPattern}
                  onChange={(e) => setNewPattern(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs font-mono text-[#101C2C]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#38485A] hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#174E4E] text-white rounded-lg text-xs font-semibold hover:bg-[#103D3E]"
                >
                  Save & Deploy Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
