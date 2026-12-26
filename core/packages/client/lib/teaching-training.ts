import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import type {
  TeachingTrainingAssignment,
  TeachingTrainingAssignmentGoalMetric,
  SpeedAssignment,
  SpeedCoverage,
  TrainingEvidenceSource,
  TrainingGoalMetricKey,
  TrainingGoalOperator,
  TrainingToolConfig,
} from '@cuberoot/shared/teaching';
import { SPEED_QUESTION_IDS } from '@cuberoot/shared/teaching';
import { smartCubeLabel } from './teaching/smart-cube-label';
import { tr } from '@/i18n/tr';
import { TRACKS } from './speed-training/tracks';

export function trainingSourceLabel(source: TrainingEvidenceSource, language: 'zh' | 'en', config?: TrainingToolConfig): string {
  if (source === 'timer' && config && 'smartCubeTask' in config) {
    return smartCubeLabel(config.smartCubeTask, language);
  }
  if (source === 'predict' && config && 'speedTrack' in config && config.speedTrack) {
    const mode = config.speedMode === 'turn' ? ['自己拧', 'Turn'] : config.speedMode === 'plan' ? ['看图选', 'Choose'] : null;
    const count = config.questionIds?.length ?? SPEED_QUESTION_IDS[config.speedTrack].length;
    return [TRACKS[config.speedTrack].title[language], mode?.[language === 'zh' ? 0 : 1],
      count && (language === 'zh' ? `${count} 题` : `${count} ${count === 1 ? 'question' : 'questions'}`)].filter(Boolean).join(' / ');
  }
  const labels: Record<TrainingEvidenceSource, [string, string]> = {
    timer: ['计时器', 'Timer'],
    predict: [SITE_DIRECTORY_TEXTS.predict.zh, SITE_DIRECTORY_TEXTS.predict.en],
    'alg-trainer': ['公式训练', 'Algorithm trainer'],
  };
  return language === 'zh' ? labels[source][0] : labels[source][1];
}

export function assignmentAttempts(count: number, daily: boolean, language: 'zh' | 'en') {
  const attempts = `${count} ${count === 1 ? 'attempt' : 'attempts'}`;
  return daily
    ? tr({ zh: `每天练习 ${count} 次`, en: `${attempts} per day` }, language)
    : tr({ zh: `共练习 ${count} 次`, en: attempts }, language);
}

export function practiceCount(count: number, goal: number, smart: boolean, language: 'zh' | 'en') {
  if (count > goal) {
    return smart
      ? tr({ zh: `达标 ${count} 把，目标 ${goal} 把`, en: `${count} qualified, goal ${goal}` }, language)
      : tr({ zh: `已练 ${count} 次，目标 ${goal} 次`, en: `${count} attempts, goal ${goal}` }, language);
  }
  return smart
    ? tr({ zh: `达标 ${count} / ${goal} 把`, en: `${count} / ${goal} qualified` }, language)
    : tr({ zh: `${count} / ${goal} 次`, en: `${count} / ${goal} ${goal === 1 ? 'attempt' : 'attempts'}` }, language);
}

export function smartCubeProgress(assignment: TeachingTrainingAssignment, language: 'zh' | 'en', count?: string | number) {
  const n = assignment.expectedCount;
  if (assignment.scheduleKind === 'daily') {
    return count === undefined
      ? tr({ zh: `每天达标 ${n} 把`, en: `${n} qualifying ${n === 1 ? 'solve' : 'solves'} per day` }, language)
      : tr({ zh: `累计达标 ${count} 把`, en: `${count} qualified in total` }, language);
  }
  return count === undefined
    ? tr({ zh: `共需达标 ${n} 把`, en: `${n} qualifying ${n === 1 ? 'solve' : 'solves'} required` }, language)
    : tr({ zh: `已达标 ${count} / ${n} 把`, en: `${count} / ${n} qualified` }, language);
}

export function speedCoverageLabel(coverage: SpeedCoverage, config: SpeedAssignment, language: 'zh' | 'en') {
  const size = config.questionIds?.length ?? SPEED_QUESTION_IDS[config.speedTrack].length;
  return language === 'zh'
    ? `练过 ${coverage.tried} / ${size} 题，待复练 ${coverage.retry} 题`
    : `${coverage.tried} / ${size} tried, ${coverage.retry} to retry`;
}

export function trainingToolHref(source: TrainingEvidenceSource, orgSlug: string, assignmentId: string, config?: TrainingToolConfig, coverage?: SpeedCoverage): string {
  const path: Record<TrainingEvidenceSource, string> = {
    timer: '/timer',
    predict: '/predict',
    'alg-trainer': '/timer',
  };
  const query = new URLSearchParams({ trainingOrg: orgSlug, trainingAssignment: assignmentId });
  // Trainer navigation keeps the assignment with the student through set and case selection.
  if (source === 'alg-trainer') query.set('training', '/alg/3x3');
  if (source === 'timer' && config && 'smartCubeTask' in config) query.set('smartCubeTask', '1');
  if (source === 'predict' && config && 'speedTrack' in config && config.speedTrack) {
    query.set('track', config.speedTrack);
    if (config.speedMode) query.set('trainingMode', config.speedMode);
    if (config.questionIds) query.set('list', config.questionIds.join(','));
    if (coverage?.next && (config.questionIds ?? SPEED_QUESTION_IDS[config.speedTrack]).includes(coverage.next)) {
      query.set('q', coverage.next);
      if (coverage.nextMode && !config.speedMode) query.set('mode', coverage.nextMode);
    }
    return `/speed-training?${query.toString()}`;
  }
  return `${path[source]}?${query.toString()}`;
}

export function trainingGoalLabel(metric: TrainingGoalMetricKey, language: 'zh' | 'en'): string {
  const labels: Record<TrainingGoalMetricKey, [string, string]> = {
    evidence_count: ['训练次数', 'Attempts'],
    duration_ms: ['训练时长', 'Duration'],
    success_count: ['成功次数', 'Successes'],
    best_result_ms: ['最佳成绩', 'Best result'],
  };
  return language === 'zh' ? labels[metric][0] : labels[metric][1];
}

export function trainingGoalOperatorLabel(operator: TrainingGoalOperator): string {
  return operator === 'gte' ? '≥' : '≤';
}

export function formatTrainingGoal(goal: TeachingTrainingAssignmentGoalMetric, language: 'zh' | 'en', config?: TrainingToolConfig): string {
  if (config && 'speedTrack' in config && goal.metricKey === 'success_count') {
    const operator = trainingGoalOperatorLabel(goal.operator);
    return language === 'zh' ? `独立做对 ${operator} ${goal.targetValue} 次` : `Independent solves ${operator} ${goal.targetValue}`;
  }
  const raw = goal.metricKey === 'duration_ms' || goal.metricKey === 'best_result_ms'
    ? `${goal.targetValue / 1000}s`
    : String(goal.targetValue);
  return `${trainingGoalLabel(goal.metricKey, language)} ${trainingGoalOperatorLabel(goal.operator)} ${raw}`;
}
