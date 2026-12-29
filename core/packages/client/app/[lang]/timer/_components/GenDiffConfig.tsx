'use client';

import { TimerRandomDifficultyConfig } from '@cuberoot/timer-ui';
import { useQueryState } from 'nuqs';
import { updateSettings as updateTimerSettings } from '../_lib/settings';
import type { GenDiffSettings } from '../_lib/scramble/trainer-source';

interface Props {
  disabled?: boolean;
  onDifficultyOpenChange?(open: boolean): void;
  isZh: boolean;
  settings: GenDiffSettings;
  updateSettings: (patch: Partial<GenDiffSettings>) => void;
  /** 「难度」开关的落点(计时器顶栏)。同 WcaSourceConfig 的 toggleSlot,不传就留在本组件顶行。 */
  toggleSlot?: HTMLElement | null;
}

export default function GenDiffConfig({ disabled, onDifficultyOpenChange, isZh, settings, updateSettings, toggleSlot }: Props) {
  const [, setSource] = useQueryState('source');
  return (
    <TimerRandomDifficultyConfig
      disabled={disabled}
      onOpenChange={onDifficultyOpenChange}
      language={isZh ? 'zh' : 'en'}
      onChange={updateSettings}
      onWca={patch => {
        updateTimerSettings({ ...patch, scrambleSource: 'wca' });
        void setSource('wca');
      }}
      settings={settings}
      toggleSlot={toggleSlot}
    />
  );
}
