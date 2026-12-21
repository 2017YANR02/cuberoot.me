import { ChevronRight, Ellipsis, Target } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { courseSkillId, knows, matchesMethod, skillDefinitions, solvingMethodsFor } from '@/lib/platform-skills';
import type { PlatformEntity } from '@/lib/platform-types';
import type { usePlatformSkills } from './usePlatformSkills';

type State = ReturnType<typeof usePlatformSkills>;

export function SkillSummary({ state, savingProject, showHint = true, puzzle }: { state: State; puzzle?: string; savingProject?: boolean; showHint?: boolean }) {
  const t = useT();
  const profile = state.profile;
  const method = profile && solvingMethodsFor(profile.eventId).find(item => item.id === profile.method);
  const definitions = profile ? skillDefinitions(profile.eventId)
    .filter(item => matchesMethod(item, method?.id ?? null)) : [];
  const learning = definitions.filter(item => profile?.skills[item.id] === 'learning');
  const mastered = definitions.filter(item => knows(profile?.skills[item.id]));
  const next = learning.length ? learning : definitions.filter(item => profile?.skills[item.id] === 'unlearned');
  return <section className="study-skill-summary" aria-labelledby="study-skills-title">
    <AppLink className="study-resource-link study-skill-link" href={puzzle ? '/platform/skills?puzzle=' + encodeURIComponent(puzzle) : '/platform/skills'} aria-disabled={savingProject || undefined}
      onClick={event => { if (savingProject) event.preventDefault(); }}>
      <Target aria-hidden />
      <h2 id="study-skills-title">{t('技术档案', 'Skills')}</h2>
      {(showHint || method || !!mastered.length || !!next.length) && <span className="study-resource-facts">
        {method && <strong>{t(method.zh, method.en)}</strong>}
        {mastered.length > 0 && <span>{t(`已掌握 ${mastered.length} 项`, `${mastered.length} mastered`)}</span>}
        {next.length > 0 && <span>{learning.length ? t('学习中', 'Learning') : t('还不会', 'Not yet')}
          {' '}{next.slice(0, 3).map(item => t(item.zh, item.en)).join(t('、', ', '))}</span>}
        {showHint && profile && !next.length && !mastered.length && <span>{t('标记想学的技术', 'Choose skills to learn')}</span>}
      </span>}
      <span className="platform-home-secondary"><ChevronRight aria-hidden /></span>
    </AppLink>
    {state.error && <div role="status">
      {state.error === 'load' ? t('无法读取技术档案', 'Could not load skills')
        : state.error === 'conflict' ? t('技术档案已更新', 'Skills changed elsewhere')
        : t('反馈未保存', 'Feedback was not saved')}
      <button type="button" className="platform-text-button" onClick={state.reload}>{t('重新加载', 'Reload')}</button>
    </div>}
  </section>;
}

export function CourseFeedback({ state, course }: { state: State; course: PlatformEntity }) {
  const t = useT();
  const profile = state.profile;
  if (!profile) return null;
  const { tags } = courseCatalogDetails(course);
  const id = courseSkillId(tags);
  const entry = id && skillDefinitions(profile.eventId).find(item => item.id === id);
  const items = [
    ...(entry ? [{ value: 'mastered', label: t(`已掌握${entry.zh}`, `I know this skill: ${entry.en}`) }] : []),
    { value: 'hide', label: t('不再推荐这门课', 'Hide this course') },
  ];
  return <CompactSelect className="study-skill-feedback" triggerClassName="study-feedback-trigger"
    unstyledTrigger disabled={state.saving} keyboardListNavigation align="end"
    ariaLabel={t(`${course.title}的推荐反馈`, `Feedback for ${course.title}`)}
    label={<Ellipsis size={18} aria-hidden />} items={items} onChange={action => {
      if (action === 'mastered' && entry) void state.save({ skills: { ...profile.skills, [entry.id]: 'mastered' } });
      else void state.save({ dismissed: [...profile.dismissed, course.id].slice(-500) });
    }} />;
}
