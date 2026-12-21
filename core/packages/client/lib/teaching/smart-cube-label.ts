import { platformDrills, type PlatformTimerTask } from '@cuberoot/shared/platform';
import { tr } from '@/i18n/tr';
import { platformDrillName, platformTaskLimits } from '../platform-timer-task';
import { eventDisplayName } from '../wca-events';

export function homeworkTitle(task: PlatformTimerTask, language: 'zh' | 'en') {
  const zh = language === 'zh';
  const drill = platformDrills(task.eventId).find(item => item.id === (task.drill ?? 'full'));
  const count = tr({ zh: `达标 ${task.targetCount} 把`, en: `${task.targetCount} qualifying ${task.targetCount === 1 ? 'solve' : 'solves'}` }, language);
  const subject = [eventDisplayName(task.eventId, zh), drill && platformDrillName(drill, zh), count].filter(Boolean).join(' ');
  return [subject, ...platformTaskLimits(task, zh)].join(zh ? '，' : ', ');
}

// Older tasks can have custom titles. Keep their full criteria visible.
export function titleIncludesRules(title: string, config: import('@cuberoot/shared/teaching').TrainingToolConfig, language: 'zh' | 'en') {
  return 'smartCubeTask' in config && title === homeworkTitle(config.smartCubeTask, language);
}

export function smartCubeLabel(task: PlatformTimerTask, language: 'zh' | 'en') {
  const drill = platformDrills(task.eventId).find(item => item.id === (task.drill ?? 'full'));
  const zh = language === 'zh';
  return [tr({ zh: '智能魔方', en: 'Smart cube' }, language), eventDisplayName(task.eventId, zh),
    drill && platformDrillName(drill, zh), ...platformTaskLimits(task, zh)].filter(Boolean).join(' / ');
}
