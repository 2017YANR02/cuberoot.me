'use client';

import { Suspense } from 'react';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { SPACE_NAVIGATIONS } from '../space-travel-modes';
import { useAtlasRegions } from './AtlasData';
import AtlasExplorer from './AtlasExplorer';
import type { AtlasMode } from './map-regions';

function Atlas() {
  const regions = useAtlasRegions();
  const [place, setPlace] = useQueryState('place', parseAsStringEnum<'liandao'>(['liandao']).withOptions({ history: 'push' }));
  const [selected, setSelected] = useQueryState('region', parseAsStringEnum(regions.map(r => r.id)));
  const [mode, setMode] = useQueryState('view', parseAsStringEnum<AtlasMode>([...SPACE_NAVIGATIONS, 'u9x', 'tractor']).withDefault('orbit'));
  return <AtlasExplorer place={place} setPlace={setPlace} selected={selected} setSelected={setSelected}
    mode={mode} setMode={setMode}/>;
}

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus/>}><Atlas/></Suspense>;
}
