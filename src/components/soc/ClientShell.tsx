'use client';

import React from 'react';
import GlobalSearchModal from '@/components/soc/GlobalSearchModal';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GlobalSearchModal />
      {children}
    </>
  );
}
