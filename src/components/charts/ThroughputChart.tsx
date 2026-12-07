'use client';

import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import ChartTooltip from '@/components/soc/ChartTooltip';

interface ThroughputChartProps {
  data: { time: string; inbound: number; outbound: number }[];
}

const ThroughputChart = React.memo(function ThroughputChart({ data }: ThroughputChartProps) {
  return (
    <div className="h-[280px] w-full min-w-0 pt-2">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 960, height: 280 }}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="inboundGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#174E4E" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#174E4E" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="outboundGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4B8580" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#4B8580" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(158, 189, 188, 0.25)" vertical={false} />
          <XAxis dataKey="time" stroke="#38485A" fontSize={11} tickLine={false} />
          <YAxis stroke="#38485A" fontSize={11} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="inbound"
            name="Inbound (MB/s)"
            stroke="#174E4E"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#inboundGrad)"
          />
          <Area
            type="monotone"
            dataKey="outbound"
            name="Outbound (MB/s)"
            stroke="#4B8580"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#outboundGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});

export default ThroughputChart;
