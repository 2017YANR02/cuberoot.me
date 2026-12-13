'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';

const Workspace = dynamic(() => import('./Workspace'), {
  ssr: false,
  loading: () => <ClientLoadStatus label={{ zh: '正在加载指法搜索…', en: 'Loading finger trick search…' }} />,
});

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus />}><Workspace /></Suspense>;
}
