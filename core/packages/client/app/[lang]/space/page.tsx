'use client';

import dynamic from 'next/dynamic';
import { SpaceLoading } from './ShanghaiLoading';

const SpacePage = dynamic(() => import('./SpacePage').then(module => module.LinkedSpacePage), {
  ssr: false,
  loading: SpaceLoading,
});

export default function Page() { return <SpacePage />; }
