'use client';

import React from 'react';
import { Severity } from '@/lib/store';
import { cn } from '@/lib/utils';

interface SeverityBadgeProps {
  severity: Severity;
  label?: string;
  size?: 'sm' | 'md';
  showDot?: boolean;
  className?: string;
}

const SEVERITY_CONFIG: Record<
  Severity,
  { bg: string; text: string; border: string; dot: string; defaultLabel: string }
> = {
  CRITICAL: {
    bg: 'bg-[#FEF2F2]',
    text: 'text-[#B91C1C]',
    border: 'border-[#FECACA]',
    dot: 'bg-[#B91C1C]',
    defaultLabel: 'CRITICAL',
  },
  HIGH: {
    bg: 'bg-[#FFEDD5]',
    text: 'text-[#C2410C]',
    border: 'border-[#FED7AA]',
    dot: 'bg-[#C2410C]',
    defaultLabel: 'HIGH',
  },
  MEDIUM: {
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#B45309]',
    border: 'border-[#FDE68A]',
    dot: 'bg-[#B45309]',
    defaultLabel: 'MEDIUM',
  },
  LOW: {
    bg: 'bg-[#E6F2F1]',
    text: 'text-[#4B8580]',
    border: 'border-[#BCE0DC]',
    dot: 'bg-[#4B8580]',
    defaultLabel: 'LOW',
  },
  HEALTHY: {
    bg: 'bg-[#E6F0F0]',
    text: 'text-[#174E4E]',
    border: 'border-[#B8DCDA]',
    dot: 'bg-[#174E4E]',
    defaultLabel: 'NORMAL',
  },
};

export default function SeverityBadge({
  severity,
  label,
  size = 'md',
  showDot = true,
  className,
}: SeverityBadgeProps) {
  const config = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.LOW;
  const displayLabel = label || config.defaultLabel;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-sans font-semibold tracking-wider uppercase rounded-[6px] border transition-colors',
        config.bg,
        config.text,
        config.border,
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]',
        className
      )}
    >
      {showDot && (
        <span
          className={cn(
            'rounded-full shrink-0',
            config.dot,
            size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2'
          )}
        />
      )}
      {displayLabel}
    </span>
  );
}
