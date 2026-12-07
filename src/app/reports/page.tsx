'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/app/components/DashboardLayout';
import { FileText, Download, CheckCircle2, ShieldCheck, ArrowDownToLine, Loader2, AlertCircle } from 'lucide-react';
import { useSOCStore } from '@/lib/store';
import { downloadReport } from '@/lib/reportDownloader';

export default function ReportsPage() {
  const { logs } = useSOCStore();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isGeneratingCSV, setIsGeneratingCSV] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; isError?: boolean } | null>(null);

  const onDownloadPDF = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    setFeedback(null);
    try {
      const filename = await downloadReport('/api/reports/security-report.pdf', 'security-report.pdf');
      setFeedback({ message: `Executive Security PDF Report (${filename}) successfully generated and downloaded.` });
      setTimeout(() => setFeedback(null), 6000);
    } catch (err: any) {
      console.error('Failed to download PDF report:', err);
      setFeedback({ message: err?.message || 'Failed to download PDF report.', isError: true });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const onDownloadCSV = async () => {
    if (isGeneratingCSV) return;
    setIsGeneratingCSV(true);
    setFeedback(null);
    try {
      const filename = await downloadReport('/api/reports/security-report.csv', 'security-report.csv');
      setFeedback({ message: `Security CSV Audit Log (${filename}) successfully generated and exported.` });
      setTimeout(() => setFeedback(null), 6000);
    } catch (err: any) {
      console.error('Failed to export CSV report:', err);
      setFeedback({ message: err?.message || 'Failed to export CSV report.', isError: true });
    } finally {
      setIsGeneratingCSV(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
        <div className="border-b border-[#9EBDBC]/30 pb-4">
        <h1 className="text-2xl font-bold flex items-center space-x-2">
          <FileText className="w-6 h-6 text-[#174E4E]" />
          <span>Executive Security Audit Reports</span>
        </h1>
        <p className="text-sm text-[#38485A]">
          Generate and download compliant SOC audit documents and threat level inspection reports.
        </p>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-sm animate-in fade-in slide-in-from-top-2 ${
            feedback.isError
              ? 'bg-red-50 border border-red-200 text-red-800'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.isError ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PDF Executive Audit Report Card */}
        <div className="bg-white p-6 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-emerald-50 text-[#174E4E] rounded-lg border border-emerald-100">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#FAF9F7] text-[#174E4E] border border-[#9EBDBC]/30">
                PDF FORMAT (A4)
              </span>
            </div>

            <h3 className="text-lg font-bold text-[#101C2C]">Client Security Level & Audit Report</h3>
            <p className="text-xs text-[#38485A] leading-relaxed">
              Comprehensive report detailing client security posture, Suricata/Scapy packet telemetry, active threat statistics, and recent intrusion detection vectors.
            </p>

            <ul className="text-xs text-[#38485A] space-y-1.5 pt-2">
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#174E4E]"></span>
                <span>Real-time posture scoring and risk assessment</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#174E4E]"></span>
                <span>Ingested telemetry metrics & mitigated attacks</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#174E4E]"></span>
                <span>Immutable verification timestamp & signature</span>
              </li>
            </ul>
          </div>

          <button
            onClick={onDownloadPDF}
            disabled={isGeneratingPDF}
            className="w-full flex items-center justify-center space-x-2 py-3 bg-[#174E4E] hover:bg-[#103D3E] text-white rounded-xl text-xs font-bold transition-colors shadow-sm disabled:opacity-50"
          >
            {isGeneratingPDF ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Executive PDF...</span>
              </>
            ) : (
              <>
                <ArrowDownToLine className="w-4 h-4" />
                <span>Download Executive Security PDF Report</span>
              </>
            )}
          </button>
        </div>

        {/* Raw CSV Telemetry Stream Report Card */}
        <div className="bg-white p-6 rounded-xl border border-[#9EBDBC]/30 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-[#FAF9F7] text-[#263548] rounded-lg border border-[#9EBDBC]/30">
                <FileText className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#FAF9F7] text-[#263548] border border-[#9EBDBC]/30">
                CSV FORMAT
              </span>
            </div>

            <h3 className="text-lg font-bold text-[#101C2C]">Raw Telemetry Packet Stream Export</h3>
            <p className="text-xs text-[#38485A] leading-relaxed">
              Export all captured packet frame headers, protocol classifications, rule triggers, and mitigation verdicts for external SIEM ingest or Excel analysis.
            </p>

            <ul className="text-xs text-[#38485A] space-y-1.5 pt-2">
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#263548]"></span>
                <span>Active buffer: {logs.length} packet frames captured</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#263548]"></span>
                <span>CSV RFC 4180 standard compliant</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#263548]"></span>
                <span>Includes source/destination IP, port, protocol</span>
              </li>
            </ul>
          </div>

          <button
            onClick={onDownloadCSV}
            disabled={isGeneratingCSV}
            className="w-full flex items-center justify-center space-x-2 py-3 bg-[#FAF9F7] hover:bg-white text-[#101C2C] border border-[#9EBDBC]/40 rounded-xl text-xs font-bold transition-colors shadow-sm disabled:opacity-50"
          >
            {isGeneratingCSV ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#174E4E]" />
                <span>Exporting Security CSV...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#174E4E]" />
                <span>Export Raw Telemetry Stream (CSV)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
