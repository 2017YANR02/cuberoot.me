'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';

const HandLab = dynamic(() => import('./HandLab'), {
  ssr: false,
  loading: () => <ClientLoadStatus label={{ zh: '正在加载手部调试…', en: 'Loading Hand Studio…' }} />,
});

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus />}><HandLab /></Suspense>;
}
