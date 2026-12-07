import React from 'react';

export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 bg-[#101C2C]/10 rounded-md" />
          <div className="h-4 w-96 bg-[#101C2C]/5 rounded-md" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-9 w-32 bg-[#174E4E]/10 rounded-[8px]" />
          <div className="h-9 w-28 bg-[#101C2C]/5 rounded-[8px]" />
        </div>
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-5 rounded-[12px] bg-white border border-[rgba(158,189,188,0.30)] shadow-xs space-y-3"
          >
            <div className="flex justify-between items-center">
              <div className="h-3 w-24 bg-[#101C2C]/10 rounded" />
              <div className="h-8 w-8 bg-[#101C2C]/5 rounded-[8px]" />
            </div>
            <div className="h-7 w-16 bg-[#101C2C]/15 rounded" />
            <div className="h-3 w-32 bg-[#101C2C]/5 rounded" />
          </div>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-[12px] bg-white border border-[rgba(158,189,188,0.30)] shadow-xs space-y-4">
          <div className="h-4 w-48 bg-[#101C2C]/10 rounded" />
          <div className="h-[260px] w-full bg-[#FAF9F7] rounded-[8px] flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-2 border-[#174E4E]/20 border-t-[#174E4E] animate-spin" />
          </div>
        </div>
        <div className="lg:col-span-4 p-6 rounded-[12px] bg-white border border-[rgba(158,189,188,0.30)] shadow-xs space-y-4">
          <div className="h-4 w-40 bg-[#101C2C]/10 rounded" />
          <div className="h-[260px] w-full bg-[#FAF9F7] rounded-[8px]" />
        </div>
      </div>
    </div>
  );
}
