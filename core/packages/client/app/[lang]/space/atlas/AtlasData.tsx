'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { AtlasRegion } from './regions';

const AtlasData = createContext<readonly AtlasRegion[]>([]);

export function AtlasProvider({ regions, children }: { regions: readonly AtlasRegion[]; children: ReactNode }) {
  return <AtlasData value={regions}>{children}</AtlasData>;
}

export function useAtlasRegions() {
  return useContext(AtlasData);
}
