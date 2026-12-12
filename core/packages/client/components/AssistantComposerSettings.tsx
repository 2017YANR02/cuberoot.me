'use client';

import { type AssistantThinkingMode, type ChatProvider } from '@cuberoot/shared/site-assistant';
import { Check } from '@app-foundation/icons/lucide';
import { CompactSelect } from './CompactSelect';
import { tr } from '@/i18n/tr';

const modelNames = { openai: 'GPT-6 Luna', bailian: 'Qwen-3.8 Flash', deepseek: 'DeepSeek Flash' };
const thinkingModes = ['auto', 'fast', 'deep'] as const;
const modeNames = {
  auto: { zh: '自动', en: 'Auto thinking' },
  fast: { zh: '快速', en: 'Quick answer' },
  deep: { zh: '深入', en: 'Deep thinking' },
};

interface Props {
  provider: ChatProvider;
  thinking: AssistantThinkingMode;
  providers: readonly ChatProvider[];
  onProviderChange: (value: ChatProvider) => void;
  onThinkingChange: (value: AssistantThinkingMode) => void;
}

interface SettingsListProps<T extends string> {
  title: string;
  items: readonly T[];
  value: T;
  label: (id: T) => string;
  onSelect: (id: T) => void;
  close?: () => void;
}

function SettingsList<T extends string>({ title, items, value, label, onSelect, close }: SettingsListProps<T>) {
  return (
    <div className="site-assistant-settings-list" role="radiogroup" aria-label={title}>
      <span className="site-assistant-menu-heading">{title}</span>
      {items.map(id => (
        <button type="button" key={id} role="radio" aria-checked={id === value}
          className="compact-select-option site-assistant-settings-option"
          onClick={() => { onSelect(id); close?.(); }}>
          {label(id)}
          <Check aria-hidden="true" size={16} strokeWidth={1.6} />
        </button>
      ))}
    </div>
  );
}

export default function AssistantComposerSettings({ provider, thinking, providers, onProviderChange, onThinkingChange }: Props) {
  const modelTitle = tr({ zh: '聊天模型', en: 'Chat model' });
  const modeTitle = tr({ zh: '思考模式', en: 'Thinking mode' });
  const model = providers.includes(provider) ? modelNames[provider] : modelTitle;
  const mode = tr(modeNames[thinking]);
  const combined = model + ' · ' + mode;
  const selectModel = tr({ zh: '选择模型', en: 'Select model' });
  const modelList = (close?: () => void) => (
    <SettingsList title={selectModel} items={providers} value={provider}
      label={id => modelNames[id]} onSelect={onProviderChange} close={close} />
  );
  const modeList = (close?: () => void) => (
    <SettingsList title={modeTitle} items={thinkingModes} value={thinking}
      label={id => tr(modeNames[id])} onSelect={onThinkingChange} close={close} />
  );
  const menu = {
    items: [], onChange: () => {}, side: 'top', align: 'center', variant: 'plain',
    popupClassName: 'site-assistant-menu site-assistant-settings-menu', preserveFocus: true, keyboardListNavigation: true,
  } as const;

  if (providers.length === 1 && providers[0] === 'bailian') {
    return <CompactSelect {...menu} className="site-assistant-thinking site-assistant-thinking-mode" ariaLabel={modeTitle}
      label={mode} valueText={mode} triggerTooltip={tr({ zh: '切换模式', en: 'Switch mode' })} panelContent={modeList} />;
  }
  return <>
    <CompactSelect {...menu} className="site-assistant-thinking site-assistant-provider" ariaLabel={modelTitle}
      label={model} valueText={model} triggerTooltip={tr({ zh: '切换模型', en: 'Switch model' })} panelContent={modelList} />
    <CompactSelect {...menu} className="site-assistant-thinking site-assistant-thinking-mode" ariaLabel={modeTitle}
      label={mode} valueText={mode} triggerTooltip={tr({ zh: '切换模式', en: 'Switch mode' })} panelContent={modeList} />
    <CompactSelect {...menu} className="site-assistant-mobile-settings" ariaLabel={tr({ zh: '模型和思考模式', en: 'Model and thinking mode' })}
      label={combined} valueText={combined} triggerTooltip={tr({ zh: '切换模型和模式', en: 'Switch model and mode' })}
      panelContent={<div className="site-assistant-settings-groups">
        {modelList()}
        {modeList()}
      </div>} />
  </>;
}
