import { createContext } from 'react';
import type { ScrambleStatisticsProps } from './ScrambleStatistics';

/** The single solver instance renders its trigger into the shared topbar. */
export const SolverTriggerContext = createContext<HTMLElement | null>(null);

/** Hosts supply their own navigation into a teaching tool. */
export const SolverStudyLinkContext = createContext<ScrambleStatisticsProps['renderLink'] | undefined>(undefined);

/** Optional starting point supplied by a link from scramble statistics. */
export const SolverTargetContext = createContext<{
  stage: string;
  subset?: string;
  bottom?: string;
  optimal?: string;
} | null>(null);
