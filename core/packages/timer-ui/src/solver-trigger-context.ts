import { createContext } from 'react';

/** The single solver instance renders its trigger into the shared topbar. */
export const SolverTriggerContext = createContext<HTMLElement | null>(null);

/** Optional starting point supplied by a link from scramble statistics. */
export const SolverTargetContext = createContext<{
  stage: string;
  subset?: string;
  bottom?: string;
  optimal?: string;
} | null>(null);
