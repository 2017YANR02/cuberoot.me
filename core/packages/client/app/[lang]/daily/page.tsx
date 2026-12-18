'use client';

import { Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';
import dynamic from 'next/dynamic';
import { useIsAdmin } from '@/lib/auth-store';

const DailyCubeStudio = dynamic(() => import('./DailyCubeStudio'), { loading: () => <ClientLoadStatus /> });

export default function DailyPage() {
  if (!useIsAdmin()) return null;
  return (
    <Suspense fallback={<ClientLoadStatus />}>
      <DailyCubeStudio />
    </Suspense>
  );
}
