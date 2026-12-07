import jsPDF from 'jspdf';
import { PacketLog } from './store';
export { generateClientSecurityPDF, handleDownloadPDFReport } from './pdfReportGenerator';

/**
 * Universal CSV Exporter
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  if (rows.length === 0) return;
  const csvContent =
    [headers.join(','), ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export Raw Streaming Telemetry to CSV
 */
export function exportTelemetryCSV(logs: PacketLog[]) {
  const headers = ['Timestamp', 'Source IP', 'Source Port', 'Destination IP', 'Destination Port', 'Protocol', 'Payload Size (Bytes)', 'Threat Level', 'Rule Triggered', 'Action Status'];
  const rows = logs.map((l) => [
    l.timestamp,
    l.src_ip,
    l.src_port,
    l.dst_ip,
    l.dst_port,
    l.protocol,
    l.payload_len,
    l.threat_level,
    l.rule_triggered,
    l.status,
  ]);
  exportToCSV('SOC_Raw_Telemetry_Stream', headers, rows);
}

/**
 * Export Detected Threats to CSV
 */
export function exportThreatsCSV(logs: PacketLog[]) {
  const threatLogs = logs.filter((l) => l.threat_level !== 'INFO');
  const headers = ['Timestamp', 'Source IP', 'Destination IP', 'Protocol', 'Threat Level', 'Detected Signature / Attack Vector', 'Enforcement Status'];
  const rows = threatLogs.map((l) => [
    l.timestamp,
    `${l.src_ip}:${l.src_port}`,
    `${l.dst_ip}:${l.dst_port}`,
    l.protocol,
    l.threat_level,
    l.rule_triggered,
    l.status,
  ]);
  exportToCSV('SOC_Threat_Detections', headers, rows);
}

/**
 * Export Active Devices Inventory to CSV
 */
export function exportDevicesCSV(devices: { ip: string; mac?: string; role: string; packets: number; bytes: number; risk: string; lastSeen: string }[]) {
  const headers = ['IP Address', 'Hardware MAC Address', 'Device Role / Classification', 'Total Frames', 'Bytes Transferred', 'Calculated Risk Tier', 'Last Active'];
  const rows = devices.map((d) => [
    d.ip,
    d.mac || 'N/A',
    d.role,
    d.packets,
    d.bytes,
    d.risk,
    d.lastSeen,
  ]);
  exportToCSV('SOC_Network_Devices_Inventory', headers, rows);
}

/**
 * Client-Facing Executive Security Report PDF Generator
 */
export function generateSecurityReportPDF(logs: PacketLog[]) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = margin;

  // --- 1. Top Header Banner ---
  doc.setFillColor(16, 28, 44); // #101C2C Dark Navy
  doc.rect(0, 0, pageWidth, 90, 'F');

  // Accent Teal Stripe
  doc.setFillColor(23, 78, 78); // #174E4E
  doc.rect(0, 85, pageWidth, 5, 'F');

  // Title
  doc.setTextColor(250, 249, 247); // #FAF9F7
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('HOMELAB FIREWALL — EXECUTIVE SECURITY REPORT', margin, 42);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(158, 189, 188); // #9EBDBC
  doc.text('Real-Time SOC Threat Telemetry, Intrusion Detection & System Health Audit', margin, 62);

  const timestamp = new Date().toLocaleString();
  doc.setFont('courier', 'normal');
  doc.setFontSize(9);
  doc.text(`Report Generated: ${timestamp}`, pageWidth - margin - 230, 75);

  y = 115;

  // --- 2. Executive Summary Metrics ---
  const totalPackets = logs.length;
  const blockedLogs = logs.filter((l) => l.status === 'BLOCKED' || l.threat_level === 'DANGER');
  const threatHits = logs.filter((l) => l.threat_level === 'WARNING' || l.threat_level === 'CRITICAL' || l.threat_level === 'DANGER');
  const riskFactor = totalPackets > 0 ? (blockedLogs.length / totalPackets) * 100 : 0;
  const healthScore = Math.max(0, Math.min(100, Math.round(100 - riskFactor * 1.5)));

  let postureStatus = 'OPTIMAL';
  if (healthScore < 70) postureStatus = 'CRITICAL';
  else if (healthScore < 90) postureStatus = 'ELEVATED';

  doc.setTextColor(16, 28, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. EXECUTIVE OPERATIONS SUMMARY', margin, y);
  y += 15;

  // 4 KPI Cards in a row
  const cardWidth = (pageWidth - margin * 2 - 30) / 4;
  const cardHeight = 55;

  const kpis = [
    { title: 'System Health', value: `${healthScore}%`, sub: postureStatus },
    { title: 'Total Ingested', value: `${totalPackets}`, sub: 'Active Frames' },
    { title: 'Threats Blocked', value: `${blockedLogs.length}`, sub: 'Interceptions' },
    { title: 'IDS Signatures', value: `${threatHits.length}`, sub: 'Triggered Hits' },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + 10);
    // Card background
    doc.setFillColor(250, 249, 247); // #FAF9F7
    doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'F');
    doc.setDrawColor(158, 189, 188); // #9EBDBC
    doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'S');

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(56, 72, 90); // #38485A
    doc.text(kpi.title.toUpperCase(), x + 8, y + 15);

    // Value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(16, 28, 44);
    doc.text(kpi.value, x + 8, y + 33);

    // Sub
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(23, 78, 78);
    doc.text(kpi.sub, x + 8, y + 46);
  });

  y += cardHeight + 25;

  // --- 3. Severity Distribution Breakdown ---
  doc.setTextColor(16, 28, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('2. THREAT SEVERITY BREAKDOWN', margin, y);
  y += 15;

  let critical = 0;
  let high = 0;
  let medium = 0;
  let clean = 0;

  logs.forEach((log) => {
    if (log.threat_level === 'CRITICAL' || (log.threat_level === 'DANGER' && log.status === 'BLOCKED')) critical++;
    else if (log.threat_level === 'DANGER' || (log.threat_level === 'WARNING' && log.status === 'BLOCKED')) high++;
    else if (log.threat_level === 'WARNING') medium++;
    else clean++;
  });

  const severityItems = [
    { label: 'Critical Severity', count: critical, color: [220, 38, 38], pct: totalPackets > 0 ? ((critical / totalPackets) * 100).toFixed(1) : '0' },
    { label: 'High Threat Level', count: high, color: [234, 88, 12], pct: totalPackets > 0 ? ((high / totalPackets) * 100).toFixed(1) : '0' },
    { label: 'Medium Anomalies', count: medium, color: [217, 119, 6], pct: totalPackets > 0 ? ((medium / totalPackets) * 100).toFixed(1) : '0' },
    { label: 'Clean Traffic (Pass)', count: clean, color: [45, 105, 103], pct: totalPackets > 0 ? ((clean / totalPackets) * 100).toFixed(1) : '0' },
  ];

  severityItems.forEach((item, idx) => {
    const itemY = y + idx * 22;
    doc.setFillColor(item.color[0], item.color[1], item.color[2]);
    doc.circle(margin + 6, itemY - 3, 4, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(16, 28, 44);
    doc.text(item.label, margin + 18, itemY);

    doc.setFont('courier', 'bold');
    doc.setTextColor(56, 72, 90);
    doc.text(`${item.count} events (${item.pct}%)`, margin + 170, itemY);

    // Progress Bar
    const barX = margin + 290;
    const barWidth = 180;
    doc.setFillColor(235, 235, 235);
    doc.roundedRect(barX, itemY - 8, barWidth, 7, 2, 2, 'F');

    const fillWidth = Math.max(2, (parseFloat(item.pct) / 100) * barWidth);
    doc.setFillColor(item.color[0], item.color[1], item.color[2]);
    doc.roundedRect(barX, itemY - 8, fillWidth, 7, 2, 2, 'F');
  });

  y += 105;

  // --- 4. Top Detected Attack Signatures ---
  doc.setTextColor(16, 28, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('3. DETECTED ATTACK SIGNATURES & ANOMALIES', margin, y);
  y += 15;

  const sigMap: Record<string, number> = {};
  logs.forEach((log) => {
    if (log.rule_triggered && log.rule_triggered !== 'Clean Traffic Pass') {
      sigMap[log.rule_triggered] = (sigMap[log.rule_triggered] || 0) + 1;
    }
  });

  const topSigs = Object.entries(sigMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (topSigs.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(56, 72, 90);
    doc.text('No malicious attack signatures detected in the active telemetry buffer.', margin, y);
    y += 20;
  } else {
    topSigs.forEach(([sig, count]) => {
      doc.setFillColor(250, 249, 247);
      doc.roundedRect(margin, y - 10, pageWidth - margin * 2, 18, 3, 3, 'F');
      doc.setDrawColor(220, 220, 220);
      doc.roundedRect(margin, y - 10, pageWidth - margin * 2, 18, 3, 3, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(16, 28, 44);
      doc.text(sig, margin + 8, y + 2);

      doc.setFont('courier', 'bold');
      doc.setTextColor(185, 28, 28);
      doc.text(`${count} triggers`, pageWidth - margin - 70, y + 2);

      y += 22;
    });
  }

  y += 15;

  // --- 5. Recent High-Risk Interceptions Audit Log Sample ---
  doc.setTextColor(16, 28, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('4. RECENT INTERCEPTIONS AUDIT SAMPLE (TOP 6)', margin, y);
  y += 15;

  const recentIncidents = logs
    .filter((l) => l.threat_level !== 'INFO')
    .slice(0, 6);

  if (recentIncidents.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(56, 72, 90);
    doc.text('No active threat incidents currently in buffer.', margin, y);
    y += 20;
  } else {
    // Table Header
    doc.setFillColor(23, 78, 78);
    doc.rect(margin, y - 10, pageWidth - margin * 2, 16, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('TIMESTAMP', margin + 6, y + 1);
    doc.text('SOURCE IP', margin + 80, y + 1);
    doc.text('DESTINATION IP', margin + 170, y + 1);
    doc.text('PROTOCOL', margin + 260, y + 1);
    doc.text('TRIGGERED RULE', margin + 320, y + 1);
    doc.text('ACTION', pageWidth - margin - 50, y + 1);
    y += 18;

    recentIncidents.forEach((inc, idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(250, 249, 247);
        doc.rect(margin, y - 8, pageWidth - margin * 2, 14, 'F');
      }

      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(56, 72, 90);
      doc.text(inc.timestamp || 'N/A', margin + 6, y + 2);
      doc.text(`${inc.src_ip}:${inc.src_port}`, margin + 80, y + 2);
      doc.text(`${inc.dst_ip}:${inc.dst_port}`, margin + 170, y + 2);
      doc.text(inc.protocol, margin + 260, y + 2);

      doc.setFont('helvetica', 'normal');
      const ruleTrunc = inc.rule_triggered.length > 25 ? inc.rule_triggered.slice(0, 24) + '...' : inc.rule_triggered;
      doc.text(ruleTrunc, margin + 320, y + 2);

      doc.setFont('helvetica', 'bold');
      if (inc.status === 'BLOCKED') {
        doc.setTextColor(185, 28, 28);
        doc.text('BLOCKED', pageWidth - margin - 50, y + 2);
      } else {
        doc.setTextColor(217, 119, 6);
        doc.text('ALERT', pageWidth - margin - 50, y + 2);
      }

      y += 14;
    });
  }

  // --- 6. Footer ---
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFillColor(16, 28, 44);
  doc.rect(0, pageHeight - 25, pageWidth, 25, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(158, 189, 188);
  doc.text('HomeLab Firewall Enterprise SOC — Automated Telemetry & Threat Inspection Report', margin, pageHeight - 9);
  doc.text('Confidential / For Internal Security Audit Only', pageWidth - margin - 180, pageHeight - 9);

  // Save PDF
  doc.save(`HomeLab_SOC_Security_Report_${Date.now()}.pdf`);
}
