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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import ChartTooltip from '@/components/soc/ChartTooltip';

interface TrafficChartsProps {
  packetRateHistory: { time: string; packets: number }[];
  protocolDistributionData: { name: string; value: number; color: string }[];
}

export const PacketVolumeChart = React.memo(function PacketVolumeChart({
  packetRateHistory,
}: {
  packetRateHistory: { time: string; packets: number }[];
}) {
  return (
    <div className="h-[200px] w-full min-w-0 pt-2">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 640, height: 200 }}>
        <AreaChart data={packetRateHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(158, 189, 188, 0.25)" vertical={false} />
          <XAxis dataKey="time" stroke="#38485A" fontSize={11} tickLine={false} />
          <YAxis stroke="#38485A" fontSize={11} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="packets"
            name="Packets / Sec"
            stroke="#174E4E"
            strokeWidth={2}
            fill="#174E4E"
            fillOpacity={0.15}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});

export const ProtocolPieChart = React.memo(function ProtocolPieChart({
  protocolDistributionData,
}: {
  protocolDistributionData: { name: string; value: number; color: string }[];
}) {
  return (
    <div className="h-[150px] w-full min-w-0 flex items-center justify-center">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 320, height: 150 }}>
        <PieChart>
          <Pie
            data={protocolDistributionData}
            cx="50%"
            cy="50%"
            innerRadius={40}
            outerRadius={65}
            paddingAngle={2}
            dataKey="value"
          >
            {protocolDistributionData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
});
