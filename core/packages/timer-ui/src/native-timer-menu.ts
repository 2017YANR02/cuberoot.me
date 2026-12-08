export interface TimerMenuChoice {
  id: string;
  label: string;
  iconClass?: string;
  textLabel?: string;
  colors?: readonly string[];
  accessibilityLabel?: string;
  disabled?: boolean;
  children?: readonly TimerMenuChoice[];
}

export type NativeTimerMenu = (anchor: HTMLElement, config: {
  groups: readonly { label: string; items: readonly TimerMenuChoice[] }[];
  selected?: string;
}) => Promise<string | undefined>;
