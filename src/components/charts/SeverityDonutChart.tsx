'use client';

import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from 'recharts';

interface SeverityDonutChartProps {
  data: { name: string; value: number; color: string }[];
}

const SeverityDonutChart = React.memo(function SeverityDonutChart({ data }: SeverityDonutChartProps) {
  return (
    <div className="h-[180px] w-full min-w-0 flex items-center justify-center">
      <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%" initialDimension={{ width: 320, height: 180 }}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={75}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
});

export default SeverityDonutChart;
