'use client';

import React, { createContext, useContext, useState } from 'react';
import { useFirewallStore, TimeRange } from '@/lib/store';

export type TimeRangeKey = '15m' | '1h' | '24h' | '7d' | '30d';

interface TimeRangeContextType {
  timeRange: TimeRangeKey;
  setTimeRange: (range: TimeRangeKey) => void;
  getCalculatedWindow: () => { startTime: string; endTime: string };
}

const TimeRangeContext = createContext<TimeRangeContextType | undefined>(undefined);

export const TimeRangeProvider = ({ children }: { children: React.ReactNode }) => {
  const storeTimeRange = useFirewallStore((s) => s.timeRange);
  const storeSetTimeRange = useFirewallStore((s) => s.setTimeRange);
  const [timeRange, setLocalTimeRange] = useState<TimeRangeKey>((storeTimeRange as TimeRangeKey) || '1h');

  const setTimeRange = (range: TimeRangeKey) => {
    setLocalTimeRange(range);
    if (storeSetTimeRange) {
      storeSetTimeRange(range as TimeRange);
    }
  };

  // Calculates ISO timestamps based on selected window
  const getCalculatedWindow = () => {
    const end = new Date();
    const start = new Date(end);

    switch (timeRange) {
      case '15m':
        start.setMinutes(end.getMinutes() - 15);
        break;
      case '1h':
        start.setHours(end.getHours() - 1);
        break;
      case '24h':
        start.setHours(end.getHours() - 24);
        break;
      case '7d':
        start.setDate(end.getDate() - 7);
        break;
      case '30d':
        start.setDate(end.getDate() - 30);
        break;
    }

    return {
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    };
  };

  return (
    <TimeRangeContext.Provider value={{ timeRange, setTimeRange, getCalculatedWindow }}>
      {children}
    </TimeRangeContext.Provider>
  );
};

export const useTimeRange = () => {
  const context = useContext(TimeRangeContext);
  if (!context) {
    throw new Error('useTimeRange must be used within TimeRangeProvider');
  }
  return context;
};
