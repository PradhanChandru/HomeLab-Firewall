'use client';

import React, { useState, useEffect, useRef } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { Play, Square, Terminal, Radio, Zap } from 'lucide-react';
import { apiUrl } from '@/lib/api';

export default function SimulationPage() {
  const [selectedAttack, setSelectedAttack] = useState<string>('sqli');
  const [targetIp, setTargetIp] = useState<string>('127.0.0.1');
  const [activeSimId, setActiveSimId] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const consoleBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll console
  useEffect(() => {
    consoleBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleLogs]);

  // Clean up active simulation if page unmounts
  useEffect(() => {
    return () => {
      if (activeSimId) {
        fetch(apiUrl(`/api/attack/stop/${activeSimId}`), { method: 'POST' }).catch(() => {});
      }
    };
  }, [activeSimId]);

  const executeAttackStep = async (vectorType: string, targetIp: string) => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: true });
    
    try {
      const res = await fetch('https://127.0.0.1:8080/api/simulation/attack', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          vector: vectorType.includes('SQL') ? 'SQLI' : vectorType.includes('XSS') ? 'XSS' : 'PORT_SCAN',
          target_ip: targetIp || '127.0.0.1',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setConsoleLogs((prev) => [
          ...prev,
          `[${data.timestamp}] [SUCCESS] Transmitted ${data.vector} payload (${data.payload_bytes} bytes) -> ${data.target_ip}`
        ]);
      } else {
        const errData = await res.json().catch(() => ({ detail: 'Request rejected' }));
        setConsoleLogs((prev) => [
          ...prev,
          `[${timestamp}] [ERROR] ${errData.detail || 'Simulation execution failed'}`
        ]);
      }
    } catch (err) {
      setConsoleLogs((prev) => [
        ...prev,
        `[${timestamp}] [ERROR] Unable to reach simulation socket (Check backend port 8080)`
      ]);
    }
  };

  // Continuous attack step execution while loop is active
  useEffect(() => {
    if (!isExecuting) return;
    const interval = setInterval(() => {
      executeAttackStep(selectedAttack, targetIp);
    }, 2000);
    return () => clearInterval(interval);
  }, [isExecuting, selectedAttack, targetIp]);

  const handleStartAttack = async () => {
    setIsExecuting(true);
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: true });
    setConsoleLogs((prev) => [
      ...prev,
      `[${timestamp}] Initiating Continuous ${selectedAttack.toUpperCase()} Attack Loop targeting ${targetIp}...`
    ]);

    // Execute first step immediately
    await executeAttackStep(selectedAttack, targetIp);

    try {
      const res = await fetch(apiUrl('/api/attack/start'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attack_type: selectedAttack,
          target_ip: targetIp,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setActiveSimId(data.simulation_id);
        setConsoleLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString('en-US', { hour12: true })}] SUCCESS: ${data.message}`,
          `[${new Date().toLocaleTimeString('en-US', { hour12: true })}] ATTACK LOOP ACTIVE: ID ${data.simulation_id}`,
          `[${new Date().toLocaleTimeString('en-US', { hour12: true })}] Threat vectors are being emitted. Inspect Security Alerts & Threat Detection for live events.`
        ]);
      } else {
        throw new Error(data.detail || 'Failed to dispatch attack loop');
      }
    } catch (err: any) {
      setConsoleLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString('en-US', { hour12: true })}] ERROR: ${err.message || 'Failed to connect to backend simulation engine.'}`
      ]);
    }
  };

  const handleStopAttack = async () => {
    if (!activeSimId) {
      setIsExecuting(false);
      return;
    }

    try {
      const res = await fetch(apiUrl(`/api/attack/stop/${activeSimId}`), {
        method: 'POST',
      });

      if (res.ok) {
        setConsoleLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString('en-US', { hour12: true })}] ATTACK LOOP HALTED: Simulation ${activeSimId} stopped successfully.`
        ]);
        setActiveSimId(null);
        setIsExecuting(false);
      }
    } catch (err) {
      setConsoleLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString('en-US', { hour12: true })}] ERROR: Failed to reach backend to halt simulation.`
      ]);
      setIsExecuting(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">Real-Time Attack Simulation Lab</h1>
        <p className="text-sm text-[#38485A]">
          Safe synthetic payload generation targeting isolated local sockets to test threat detection rules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controls Card */}
        <div className="bg-white p-5 rounded-xl border border-[#9EBDBC]/30 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#9EBDBC]/20 pb-3">
            <h2 className="font-bold text-sm text-[#101C2C] flex items-center space-x-2">
              <Radio className="w-4 h-4 text-red-600" />
              <span>Simulation Execution Parameters</span>
            </h2>
            {isExecuting && (
              <span className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                <span>ATTACK LOOP ACTIVE</span>
              </span>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#38485A] mb-1">Select Attack Vector</label>
              <select
                value={selectedAttack}
                onChange={(e) => setSelectedAttack(e.target.value)}
                disabled={isExecuting}
                className="w-full p-2.5 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs font-semibold focus:outline-none focus:border-[#174E4E]"
              >
                <option value="SQLI">SQL Injection (SQLi) — CRITICAL</option>
                <option value="XSS">Cross-Site Scripting (XSS) — HIGH</option>
                <option value="PORT_SCAN">TCP Port Reconnaissance Scan — MEDIUM</option>
                <option value="BRUTE_FORCE">Authentication Brute Force — HIGH</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#38485A] mb-1">Target IP Address</label>
              <input
                type="text"
                value={targetIp}
                onChange={(e) => setTargetIp(e.target.value)}
                disabled={isExecuting}
                className="w-full p-2.5 bg-[#FAF9F7] border border-[#9EBDBC]/40 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-[#174E4E]"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => executeAttackStep(selectedAttack, targetIp)}
              disabled={isExecuting}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-[#174E4E] text-white text-xs font-bold rounded-xl hover:bg-[#123E3E] transition-colors shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Transmit Single Attack Payload</span>
            </button>

            {!isExecuting ? (
              <button
                onClick={handleStartAttack}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 transition-colors shadow-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Continuous Attack Loop</span>
              </button>
            ) : (
              <button
                onClick={handleStopAttack}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-colors shadow-sm cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current text-red-400" />
                <span>Stop Attack Simulation</span>
              </button>
            )}
          </div>
        </div>

        {/* Console Log Terminal */}
        <div className="bg-[#101C2C] text-emerald-400 p-4 rounded-xl font-mono text-xs h-80 flex flex-col shadow-md">
          <div className="text-gray-400 border-b border-gray-800 pb-2 mb-3 font-sans font-bold flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Simulation Console Output</span>
            </div>
            <span className="text-[10px] bg-gray-800 px-2 py-0.5 rounded text-gray-300">Live Telemetry</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[11px] leading-relaxed">
            {consoleLogs.length === 0 ? (
              <div className="text-gray-500 italic p-2">Ready. Select a vector and click &quot;Transmit Single Attack Payload&quot; or &quot;Start Continuous Attack Loop&quot;.</div>
            ) : (
              consoleLogs.map((log, idx) => (
                <div key={idx} className={log.includes('ERROR') ? 'text-red-400' : log.includes('SUCCESS') ? 'text-emerald-300 font-bold' : 'text-emerald-400'}>
                  {log}
                </div>
              ))
            )}
            <div ref={consoleBottomRef} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
