'use client';

import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';
import ChartTooltip from '@/components/soc/ChartTooltip';

interface AnalyticsChartsProps {
  trendsData: { day: string; current: number; prior: number }[];
  severityBarData: { name: string; count: number; fill: string }[];
  targetedDevicesData: { device: string; hits: number }[];
  ruleEfficacyData: { name: string; efficacy: number; falsePositive: number; volume: number }[];
}

export const TrendsChart = React.memo(function TrendsChart({
  trendsData,
}: {
  trendsData: AnalyticsChartsProps['trendsData'];
}) {
  return (
    <div className="h-[250px] w-full min-w-0 pt-2">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 640, height: 250 }}>
        <LineChart data={trendsData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(158, 189, 188, 0.25)" vertical={false} />
          <XAxis dataKey="day" stroke="#38485A" fontSize={11} tickLine={false} />
          <YAxis stroke="#38485A" fontSize={11} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="current"
            name="Current Cycle"
            stroke="#174E4E"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#174E4E' }}
          />
          <Line
            type="monotone"
            dataKey="prior"
            name="Prior Cycle"
            stroke="#9EBDBC"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

export const SeverityBarsChart = React.memo(function SeverityBarsChart({
  severityBarData,
}: {
  severityBarData: AnalyticsChartsProps['severityBarData'];
}) {
  return (
    <div className="h-[250px] w-full min-w-0 pt-2">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 480, height: 250 }}>
        <BarChart data={severityBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(158, 189, 188, 0.25)" vertical={false} />
          <XAxis dataKey="name" stroke="#38485A" fontSize={11} tickLine={false} />
          <YAxis stroke="#38485A" fontSize={11} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Bar dataKey="count" name="Alert Count" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export const TargetedDevicesChart = React.memo(function TargetedDevicesChart({
  targetedDevicesData,
}: {
  targetedDevicesData: AnalyticsChartsProps['targetedDevicesData'];
}) {
  return (
    <div className="h-[220px] w-full min-w-0 pt-2">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 640, height: 220 }}>
        <BarChart
          layout="vertical"
          data={targetedDevicesData}
          margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(158, 189, 188, 0.25)" horizontal={false} />
          <XAxis type="number" stroke="#38485A" fontSize={11} tickLine={false} />
          <YAxis type="category" dataKey="device" stroke="#38485A" fontSize={10} tickLine={false} width={120} />
          <Tooltip content={<ChartTooltip />} />
          <Bar dataKey="hits" name="Triggered Events" fill="#174E4E" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export const RuleEfficacyChart = React.memo(function RuleEfficacyChart({
  ruleEfficacyData,
}: {
  ruleEfficacyData: AnalyticsChartsProps['ruleEfficacyData'];
}) {
  return (
    <div className="h-[220px] w-full min-w-0 pt-2">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 480, height: 220 }}>
        <ScatterChart margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(158, 189, 188, 0.25)" />
          <XAxis type="number" dataKey="efficacy" name="Efficacy" unit="%" stroke="#38485A" fontSize={11} domain={[60, 100]} />
          <YAxis type="number" dataKey="falsePositive" name="False Positives" unit="%" stroke="#38485A" fontSize={11} />
          <ZAxis type="number" dataKey="volume" range={[60, 400]} />
          <Tooltip content={<ChartTooltip />} cursor={{ strokeDasharray: '3 3' }} />
          <Scatter name="Rules" data={ruleEfficacyData} fill="#4B8580" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
});
