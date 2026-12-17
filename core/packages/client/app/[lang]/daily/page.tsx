'use client';

import { Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';
import DailyCubeStudio from './DailyCubeStudio';

export default function DailyPage() {
  return (
    <Suspense fallback={<ClientLoadStatus />}>
      <DailyCubeStudio />
    </Suspense>
  );
}
