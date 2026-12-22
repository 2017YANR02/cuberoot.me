import { createContext, useContext, type ReactNode } from 'react';
import { useQueryState } from 'nuqs';
import { unstable_createAdapterProvider as createAdapter } from 'nuqs/adapters/custom';

// Installed navigation owns the location. Use the same parsers and query-state
// updates as Next without mutating the shell's global location/history.
type Query = { searchParams: URLSearchParams; updateUrl(search: URLSearchParams): void };
const Context = createContext<Query | null>(null);
const Adapter = createAdapter(() => useContext(Context)!);
export { useQueryState };
export function LocalPracticeQuery({ children, ...value }: Query & { children: ReactNode }) {
  return <Context.Provider value={value}><Adapter>{children}</Adapter></Context.Provider>;
}
