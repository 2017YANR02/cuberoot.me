import { createContext, useContext } from 'react';
import { useT } from '@/hooks/useT';

// Embedded players and libraries can opt into their host's language without
// changing the site-wide i18n instance or affecting other simulator pages.
export type SimText = (zh: string, en: string, ja?: string) => string;
export const SimTextContext = createContext<SimText | null>(null);
export function useSimText(): SimText {
  const site = useT();
  return useContext(SimTextContext) ?? site;
}
