'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface SocCardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
  hoverEffect?: boolean;
}

const SocCard = React.memo(function SocCard({
  title,
  subtitle,
  actions,
  children,
  className,
  bodyClassName,
  headerClassName,
  hoverEffect = false,
}: SocCardProps) {
  const hasHeader = title || subtitle || actions;

  return (
    <div
      className={cn(
        'soc-card min-w-0 overflow-hidden transition-all duration-200',
        hoverEffect && 'soc-card-hover',
        className
      )}
    >
      {hasHeader && (
        <div
          className={cn(
            'flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 border-b border-[rgba(158,189,188,0.30)] bg-white',
            headerClassName
          )}
        >
          <div>
            {title && (
              <div className="font-semibold text-[15px] leading-5 text-[#101C2C] flex items-center gap-2">
                {title}
              </div>
            )}
            {subtitle && (
              <div className="text-[12px] leading-4 text-[#38485A] mt-0.5">
                {subtitle}
              </div>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </div>
  );
});

export default SocCard;
