'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface SocTableProps {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
}

export default function SocTable({ children, className, wrapperClassName }: SocTableProps) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-[8px] border border-[rgba(158,189,188,0.35)] bg-white',
        wrapperClassName
      )}
    >
      <table className={cn('w-full text-left border-collapse text-[13px]', className)}>
        {children}
      </table>
    </div>
  );
}

export function SocTableHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <thead className={cn('soc-table-header sticky top-0 z-10', className)}>
      {children}
    </thead>
  );
}

export function SocTableBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <tbody className={cn('divide-y divide-[rgba(158,189,188,0.20)]', className)}>{children}</tbody>;
}

export const SocTableRow = React.memo(function SocTableRow({
  children,
  className,
  selected = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  selected?: boolean;
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        'soc-table-row transition-colors',
        selected && 'soc-table-row-selected',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </tr>
  );
});

export function SocTableCell({
  children,
  className,
  isMono = false,
}: {
  children?: React.ReactNode;
  className?: string;
  isMono?: boolean;
}) {
  return (
    <td
      className={cn(
        'px-4 py-3 align-middle text-[#101C2C]',
        isMono && 'font-mono text-[12px] text-[#17212A]',
        className
      )}
    >
      {children}
    </td>
  );
}

export function SocTableHeadCell({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        'px-4 py-2.5 font-semibold text-[11px] uppercase tracking-wider text-[#38485A]',
        className
      )}
    >
      {children}
    </th>
  );
}
