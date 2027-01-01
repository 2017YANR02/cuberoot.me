import { createContext } from 'react';

export const NativeTimerMenuContext = createContext<NativeTimerMenu | undefined>(undefined);

export interface TimerMenuChoice {
  id: string;
  label: string;
  iconClass?: string;
  textLabel?: string;
  colors?: readonly string[];
  accessibilityLabel?: string;
  disabled?: boolean;
  /** Independent selections for simultaneous connections. Single-choice menus use selected. */
  checked?: boolean;
  children?: readonly TimerMenuChoice[];
}

export type NativeTimerMenu = (anchor: HTMLElement, config: {
  groups: readonly { label: string; items: readonly TimerMenuChoice[] }[];
  selected?: string;
  orderInput?: { label: string; cancel: string; apply: string; min: number; max: number; value: number };
}) => Promise<string | undefined>;
