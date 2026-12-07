'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { Terminal, Cpu, Zap, Radio, RefreshCw } from 'lucide-react';
import { apiUrl } from '@/lib/api';

interface ThreatAlert {
  id: string;
  timestamp: string;
  attack_type: string;
  severity: string;
  source_ip: string;
  destination_ip: string;
  payload_signature: string;
  status: string;
}

const formatTo12Hour = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr; // Return as-is if already formatted
    
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12;
    hours = hours ? hours : 12; // '0' should be '12'
    const strHours = String(hours).padStart(2, '0');

    return `${year}-${month}-${day} ${strHours}:${minutes}:${seconds} ${ampm}`;
  } catch {
    return dateStr;
  }
};

export default function ThreatDetectionPage() {
  const [threats, setThreats] = useState<ThreatAlert[]>([]);
  const [selectedThreat, setSelectedThreat] = useState<ThreatAlert | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchThreats = async () => {
    try {
      const res = await fetch(apiUrl('/api/threats/alerts'));
      if (res.ok) {
        const rawData = await res.json();
        const data: ThreatAlert[] = Array.isArray(rawData) ? rawData : (rawData?.raw_alerts || []);
        setThreats(data);
        setSelectedThreat((prev) => {
          if (!prev && data.length > 0) return data[0];
          // Keep current selection if still in data
          if (prev && data.some((d) => d.id === prev.id)) {
            return data.find((d) => d.id === prev.id) || prev;
          }
          return data[0] || null;
        });
      }
    } catch (err) {
      console.error('Failed to load threat DPI stream:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchThreats();
    const interval = setInterval(fetchThreats, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    fetchThreats();
  };

  return (
    <DashboardLayout>
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-emerald-400 flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-emerald-400 animate-pulse"/>
            <span>Deep Packet Inspection (DPI) Threat Engine</span>
          </h1>
          <p className="text-xs text-gray-400">
            Real-time signature matching engine analyzing raw socket telemetry streams.
          </p>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="px-3 py-1 bg-emerald-950 border border-emerald-800 text-emerald-400 rounded font-bold flex items-center space-x-2">
            <Zap className="w-3.5 h-3.5 text-emerald-400 fill-current"/>
            <span>IDS Engine Active (127.0.0.1:8080)</span>
          </div>
          <button
            onClick={handleManualRefresh}
            title="Refresh DPI Stream"
            className="p-1.5 bg-[#161B22] border border-gray-800 hover:border-gray-700 text-emerald-400 rounded shadow-sm transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Terminal View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Telemetry Stream Column */}
        <div className="lg:col-span-2 bg-[#161B22] rounded-xl border border-gray-800 overflow-hidden shadow-xl">
          <div className="bg-[#21262D] px-4 py-2.5 border-b border-gray-800 flex items-center justify-between text-xs text-gray-300 font-bold">
            <span className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-emerald-400"/>
              <span>Live Packet Signatures Stream ({threats.length} Captured)</span>
            </span>
            <span className="text-[10px] text-emerald-400 font-mono">Polling 2000ms</span>
          </div>

          <div className="p-3 space-y-2 max-h-[500px] overflow-y-auto">
            {threats.length === 0 ? (
              <div className="text-center p-8 text-gray-500 text-xs">
                Waiting for payload signatures... Fire an attack in the Attack Simulation Lab.
              </div>
            ) : (
              threats.map((threat) => (
                <div
                  key={threat.id}
                  onClick={() => setSelectedThreat(threat)}
                  className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                    selectedThreat?.id === threat.id
                      ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200'
                      : 'bg-[#0D1117] border-gray-800 hover:border-gray-700 text-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-400">{threat.attack_type}</span>
                    <span className="text-[10px] text-gray-500">{formatTo12Hour(threat.timestamp)}</span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1 truncate">
                    <code>{threat.payload_signature}</code>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* DPI Payload Inspector Panel */}
        <div className="bg-[#161B22] p-5 rounded-xl border border-gray-800 space-y-4 shadow-xl">
          <div className="border-b border-gray-800 pb-2 text-xs font-bold text-emerald-400 flex items-center space-x-2">
            <Radio className="w-4 h-4 text-emerald-400"/>
            <span>Payload Inspector Details</span>
          </div>

          {selectedThreat ? (
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-gray-500 text-[10px]">ATTACK VECTOR</span>
                <div className="font-bold text-white text-sm">{selectedThreat.attack_type}</div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#0D1117] p-2 rounded border border-gray-800">
                  <span className="text-gray-500 text-[10px]">SEVERITY</span>
                  <div className="font-bold text-red-400">{selectedThreat.severity}</div>
                </div>
                <div className="bg-[#0D1117] p-2 rounded border border-gray-800">
                  <span className="text-gray-500 text-[10px]">SOURCE HOST</span>
                  <div className="font-bold text-emerald-400">{selectedThreat.source_ip}</div>
                </div>
              </div>

              <div>
                <span className="text-gray-500 text-[10px]">DESTINATION TARGET</span>
                <div className="bg-[#0D1117] p-2 rounded border border-gray-800 text-gray-300 font-bold">
                  {selectedThreat.destination_ip}
                </div>
              </div>

              <div>
                <span className="text-gray-500 text-[10px]">RAW PAYLOAD SIGNATURE</span>
                <div className="bg-[#0D1117] p-3 rounded border border-gray-800 text-emerald-400 font-mono text-[11px] break-all mt-1">
                  <code>{selectedThreat.payload_signature}</code>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-gray-500 text-xs text-center p-4">
              Select a packet signature from the stream to inspect raw payload attributes.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
