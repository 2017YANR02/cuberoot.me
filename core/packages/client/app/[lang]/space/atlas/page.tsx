'use client';

import { lazy, Suspense, useSyncExternalStore } from 'react';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { SPACE_NAVIGATIONS } from '../space-travel-modes';
import { useAtlasRegions } from './AtlasData';
import AtlasExplorer from './AtlasExplorer';
import { localProgressHref, type AtlasMode } from './map-regions';

const ProgressAtlas = process.env.NODE_ENV === 'development' ? lazy(() => import('./ProgressAtlas')) : null;

const subscribe = () => () => {};

function Atlas() {
  const regions = useAtlasRegions();
  const [place, setPlace] = useQueryState('place', parseAsStringEnum<'liandao'>(['liandao']).withOptions({ history: 'push' }));
  const [selected, setSelected] = useQueryState('region', parseAsStringEnum(regions.map(r => r.id)));
  const [mode, setMode] = useQueryState('view', parseAsStringEnum<AtlasMode>([...SPACE_NAVIGATIONS, 'u9x', 'tractor']).withDefault('orbit'));
  const [embed] = useQueryState('embed');
  // The static shell cannot know whether it is embedded. Use the same
  // first paint during hydration and mount just one renderer afterwards.
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  if (ProgressAtlas && !hydrated) return <ClientLoadStatus/>;
  if (ProgressAtlas && embed === 'progress' && localProgressHref() && window.parent !== window) return <ProgressAtlas/>;
  return <AtlasExplorer place={place} setPlace={setPlace} selected={selected} setSelected={setSelected}
    mode={mode} setMode={setMode}/>;
}

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus/>}><Atlas/></Suspense>;
}
