import type { ReplayAttemptSource } from '@cuberoot/shared/practice/replay-training';

export type { ReplayAttemptSource };
export interface PracticeServices {
  prefix: string;
  /** Web only scopes account-synced progress. Installed profiles already scope every key. */
  progressPrefix?(): string;
  owner(): string;
  token(): string;
  api(path: string): string;
  asset(path: string): string;
  save(key: string, value: string): boolean;
  request(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  headers(json?: boolean): Record<string, string>;
  response<T>(r: Response): Promise<T>;
  replay?(token: string | null, owner: string, set: string, caseId: number): ReplayAttemptSource | undefined;
  react?(event: 'happy' | 'reactAnnoyed'): void;
}
let services: PracticeServices | undefined;
export function configurePracticeServices(next: PracticeServices) { services = next; }
export const practiceOwner = () => services?.owner() ?? 'guest';
export const getSessionToken = () => services?.token() ?? '';
export const assetUrl = (path: string) => services?.asset(path) ?? path;
export const apiUrl = (path: string) => services?.api(path) ?? path;
export const authHeaders = (json = true) => services?.headers(json) ?? {};
export const sessionFetch = (input: RequestInfo | URL, init?: RequestInit) =>
  services ? services.request(input, init) : fetch(input, init);
export const handleApi = async <T>(r: Response): Promise<T> => {
  if (services) return services.response<T>(r);
  if (!r.ok) throw new Error(r.statusText);
  return r.json();
};
export const linkedReplayPractice = (...args: Parameters<NonNullable<PracticeServices['replay']>>) => services?.replay?.(...args);
export const petReact = (event: 'happy' | 'reactAnnoyed') => services?.react?.(event);
const isProgress = (key: string) => /^(?:srs:|sweep:|trainer:marks:|alg:preferred:)/.test(key);
const scoped = (key: string) =>
  (services?.progressPrefix && isProgress(key) ? services.progressPrefix() : services?.prefix ?? '') + key;
export function persistItem(key: string, value: string) {
  if (services) return services.save(scoped(key), value);
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
export const practiceStorage = {
  scoped,
  get length() { return localStorage.length; },
  key(index: number) {
    const key = localStorage.key(index);
    if (key && services?.progressPrefix) {
      const profile = services.progressPrefix();
      if (profile && key.startsWith(profile)) return key.slice(profile.length);
      if (profile && isProgress(key)) return null;
    }
    const prefix = services?.prefix ?? '';
    return key?.startsWith(prefix) ? key.slice(prefix.length) : null;
  },
  getItem: (key: string) => localStorage.getItem(scoped(key)),
  setItem(key: string, value: string) { persistItem(key, value); },
  removeItem(key: string) { localStorage.removeItem(scoped(key)); },
};
