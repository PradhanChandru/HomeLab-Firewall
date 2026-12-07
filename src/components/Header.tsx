'use client';

import React from 'react';
import { DashboardHeader } from '@/app/components/DashboardHeader';

interface HeaderProps {
  timeRange?: string;
  onTimeRangeChange?: (range: string) => void;
}

export function Header(_props: HeaderProps) {
  return <DashboardHeader />;
}

export default Header;
