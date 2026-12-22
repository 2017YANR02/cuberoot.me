'use client';
import type { AnchorHTMLAttributes, ComponentType } from 'react';
import type { AlgCase, AlgPuzzle, AlgSticker } from '@cuberoot/shared/alg';
import type { TimerStoreSettings } from '@cuberoot/shared/timer';
import type { TimerSoloLayoutSettings } from '@cuberoot/shared/timer/solo-layout';
import type { VisualCubeProps } from '@cuberoot/timer-ui/recon/visual-cube';
import { browserClipboardTransport } from '@cuberoot/timer-ui/clipboard-feedback';
import type { useQueryState } from 'nuqs';

export type PracticeSettings = TimerSoloLayoutSettings & Pick<TimerStoreSettings,
  'precision' | 'hideTime' | 'runningPrecision' | 'timerFont' | 'scrambleFont' | 'holdMs' |
  'hideAllUiWhileRunning' | 'compactScramble' | 'gyroEnabled' | 'autoCalibrateGyro' | 'showCubePreview'> & { preScrT: string };
export type PracticeLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; replace?: boolean; prefetch?: boolean };
export interface PracticeUI {
  Link: ComponentType<PracticeLinkProps>;
  PageBackLink: ComponentType<{ fallback: string }>;
  Sq1ToolNav: ComponentType<{ contained: boolean }>;
  VisualCube: ComponentType<VisualCubeProps>;
  CaseThumb: ComponentType<{
    item?: AlgCase; puzzle: AlgPuzzle; set: string; sticker: AlgSticker; alg: string; setup?: string;
    size?: number; local?: boolean; mask?: string; alt?: string; orientation?: string;
    loading?: 'lazy' | 'eager'; sq1Layer?: 'both' | 'top'; fullState?: boolean;
  }>;
  Spinner: ComponentType<{ size: number }>;
  ClientLoadStatus: ComponentType<{ label?: { zh: string; en: string } }>;
  ListSelect: ComponentType<{
    value: string; onChange(value: string): void; items: { value: string; label: string }[];
    clearable: boolean; allLabel: string; className: string;
  }>;
  useTrainingParams<T extends Record<string, string | string[]>>(): T;
  useTrainingRouter(): { push(path: string): void; replace(path: string): void };
  useTrainingHost(): {
    settingsPortal?: HTMLElement | null; contextPortal?: HTMLElement | null; devicePortal?: HTMLElement | null;
  } | null;
  useTrainingSearchParams(): { get(key: string): string | null; toString(): string } | null;
  useTrainingQueryState: typeof useQueryState;
  useActive?(): boolean;
  useSettings(): PracticeSettings;
}

// Bind only platform components and hooks once per JS runtime. Per-screen state
// (navigation, settings, account) belongs to the host's React providers.
let ui: PracticeUI;
export function configurePracticeUI(bindings: PracticeUI) { ui = bindings; }
export default function Link(props: PracticeLinkProps) { return <ui.Link {...props} />; }
export function CaseThumb(props: React.ComponentProps<PracticeUI['CaseThumb']>) { return <ui.CaseThumb {...props} />; }
export function ListSelect(props: React.ComponentProps<PracticeUI['ListSelect']>) { return <ui.ListSelect {...props} />; }
export function VisualCube(props: VisualCubeProps) { return <ui.VisualCube {...props} />; }
export function PageBackLink(props: { fallback: string }) { return <ui.PageBackLink {...props} />; }
export function Sq1ToolNav(props: { contained: boolean }) { return <ui.Sq1ToolNav {...props} />; }
export function Spinner(props: { size: number }) { return <ui.Spinner {...props} />; }
export function ClientLoadStatus(props: React.ComponentProps<PracticeUI['ClientLoadStatus']>) { return <ui.ClientLoadStatus {...props} />; }
export const useTrainingParams: PracticeUI['useTrainingParams'] = () => ui.useTrainingParams();
export const useTrainingHost = () => ui.useTrainingHost();
export const useTrainingRouter = () => ui.useTrainingRouter();
export const useTrainingSearchParams = () => ui.useTrainingSearchParams();
export const useTrainingQueryState = ((...args: Parameters<typeof useQueryState>) => ui.useTrainingQueryState(...args)) as typeof useQueryState;
export const usePracticeActive = () => ui.useActive?.() ?? true;
export const useSettings = () => ui.useSettings();
export const writeClipboardText = browserClipboardTransport;
