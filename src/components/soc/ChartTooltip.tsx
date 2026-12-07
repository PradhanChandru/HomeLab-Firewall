import type { ReactNode } from 'react';

type ChartTooltipEntry = {
  name?: ReactNode;
  value?: ReactNode;
  color?: string;
  fill?: string;
};

type ChartTooltipProps = {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: ReactNode;
};

export default function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="space-y-1 rounded-lg border border-[#9EBDBC]/30 bg-[#101C2C] p-3 text-xs font-mono shadow-lg">
      {label !== undefined && label !== null && (
        <p className="mb-1 font-semibold text-[#FAF9F7]">{label}</p>
      )}
      {payload.map((entry, index) => (
        <div key={`item-${index}`} className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full border border-white/60"
            style={{ backgroundColor: entry.color || entry.fill || '#FAF9F7' }}
          />
          <span className="text-[#9EBDBC]">{entry.name}:</span>
          <span className="font-bold text-white">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}