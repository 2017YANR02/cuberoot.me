'use client';

import { parseAsString, useQueryState } from 'nuqs';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { PlatformSkillProfile, PlatformSkillStatus } from '@cuberoot/shared/platform';
import { ArrowRight, Check } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { useOwnerKey } from '@/lib/auth-store';
import { assessmentEvent } from '@/lib/platform-stage-assessment';
import { platformSkillEvents, courseSkillId, knows, matchesMethod, skillDefinitions, skillStatuses, solvingMethodsFor } from '@/lib/platform-skills';
import { PlatformState } from './PlatformState';
import { PracticeEventPicker, usePracticeEvent } from './home/PracticeEvent';
import { usePlatformSkills } from './home/usePlatformSkills';
import './home/platform-home.css';
import './platform-skills.css';

type Profile = PlatformSkillProfile;
type State = ReturnType<typeof usePlatformSkills>;
type Rating = PlatformSkillStatus | 'unknown';

type Preference = ReturnType<typeof usePracticeEvent>;

function SkillsHeader({ preference, locked, guest, children }: {
  preference: Preference; locked?: boolean; guest: boolean; children?: ReactNode;
}) {
  const t = useT();
  return <header>
    <h1 className={guest ? undefined : 'sr-only'}>{t('技术档案', 'Skills')}</h1>
    <PracticeEventPicker {...preference} saving={preference.saving || locked} />
    {children}
  </header>;
}

function SkillEditor({ state, profile, guest, preference }: { state: State; profile: Profile; guest: boolean; preference: Preference }) {
  const t = useT();
  const [draft, setDraft] = useState(profile);
  const prefilled = useRef(new Set<string>());
  const definitions = useMemo(() => skillDefinitions(profile.eventId), [profile.eventId]);
  const definitionsById = useMemo(() => new Map(definitions.map(item => [item.id, item])), [definitions]);
  const activityBySkill = useMemo(() => {
    const activity = new Map<string, { studied: boolean; review: boolean; passed: boolean; completed: boolean }>();
    for (const row of profile.evidence ?? []) {
      const id = courseSkillId(row.tags);
      if (!id) continue;
      const entry = activity.get(id) ?? { studied: false, review: false, passed: false, completed: false };
      entry.studied ||= row.progressBps > 0;
      entry.review ||= !!row.quizNeedsReview;
      entry.passed ||= row.quizPassed;
      entry.completed ||= row.homeworkCompleted;
      activity.set(id, entry);
    }
    return activity;
  }, [profile.evidence]);
  const methods = solvingMethodsFor(profile.eventId);
  const method = methods.find(item => item.id === draft.method);
  const relevant = definitions.filter(item => matchesMethod(item, method?.id ?? null));
  const methodLabel = profile.eventId === '333fm' ? t('解题思路', 'Solution approach')
    : profile.eventId === 'minx' ? t('S2L 方法', 'S2L method')
    : ['333bf', '444bf', '555bf', '333mbf'].includes(profile.eventId) ? t('执行方法', 'Execution method')
    : t('复原方法', 'Solving method');
  const mastered = relevant.filter(item => knows(draft.skills[item.id])).length;
  const items = (Object.keys(skillStatuses) as Rating[]).map(value => ({
    value, label: t(skillStatuses[value].zh, skillStatuses[value].en),
  }));
  const methodOptions = [{ value: '', label: t('不指定', 'Unspecified') },
    ...methods.map(item => ({ value: item.id, label: t(item.zh, item.en) }))];
  const chooseMethod = (id: string) => {
    if (id === (draft.method ?? '')) return;
    const selected = methods.find(item => item.id === id);
    const skills = { ...draft.skills };
    // Changing the draft method should not leave checked defaults from the previous choice.
    for (const key of prefilled.current) delete skills[key];
    prefilled.current.clear();
    for (const key of selected?.includes ?? []) {
      if (skills[key]) continue;
      skills[key] = 'mastered';
      prefilled.current.add(key);
    }
    setDraft({ ...draft, method: selected?.id ?? null, skills });
  };
  const setRating = (id: string, value: Rating) => {
    const skills = { ...draft.skills };
    prefilled.current.delete(id);
    if (value === 'unknown') delete skills[id];
    else skills[id] = value;
    setDraft({ ...draft, skills });
  };
  const dirty = draft.method !== profile.method || draft.dismissed.length !== profile.dismissed.length
    || definitions.some(({ id }) => draft.skills[id] !== profile.skills[id]);
  const learning = relevant.filter(item => draft.skills[item.id] === 'learning').length;
  const groups = [
    { title: t('基础技术', 'Fundamentals'), rows: relevant.filter(item => item.level !== 'advanced') },
    { title: t('进阶技术', 'Advanced skills'), rows: relevant.filter(item => item.level === 'advanced') },
  ];

  return <>
    <SkillsHeader preference={preference} guest={guest} locked={dirty || state.saving}>
      {methods.length > 0 && <div className="platform-skill-method">
        <span>{methodLabel}</span>
        <CompactSelect label={method ? t(method.zh, method.en) : t('选择方法', 'Choose method')}
          ariaLabel={methodLabel} value={method?.id ?? ''} valueText={method && t(method.zh, method.en)} items={methodOptions}
          disabled={state.saving} align="end" keyboardListNavigation showArrow onChange={chooseMethod} />
      </div>}
    </SkillsHeader>
    {methods.length > 0 && <p className="platform-skills-hint" aria-live="polite">
      {method?.detail ? t(method.detail.zh, method.detail.en)
        : methods.some(item => item.includes?.length)
          ? t('选择方法会预填相关技术，保存前可调整。', 'Choosing a method prefills related skills. Adjust them before saving.')
          : t('按方法查看相关技术。切换方法会保留已标记的技术。', 'Choose a method to filter skills. Switching methods keeps your ratings.')}
    </p>}
    <div className="platform-skills-overview">
      <span>{t('已掌握', 'Mastered')} <strong>{mastered}</strong> / {relevant.length}</span>
      <span>{t('学习中', 'Learning')} <strong>{learning}</strong></span>
      <p>{t('将想练的技术标为“还不会”或“学习中”，首页会推荐相应课程。', 'Mark a skill as “Not yet” or “Learning” to get relevant courses on your learning home.')}</p>
    </div>
    <div className="platform-skill-groups">
      {groups.map(({ title, rows }) => rows.length > 0 && <section key={title}>
        <h2>{title}</h2>
        {rows.map(item => {
          const status = draft.skills[item.id] ?? 'unknown';
          const name = t(item.zh, item.en);
          const activity = activityBySkill.get(item.id);
          const missing = item.requires.filter(id => !knows(draft.skills[id]))
            .map(id => definitionsById.get(id)!)
            .map(required => t(required.zh, required.en)).join(t('、', ', '));
          const notes = [
            missing && (status === 'learning' || status === 'unlearned') && t(`推荐前需先确认已掌握${missing}`, `For recommendations, first confirm you know ${missing}`),
            activity?.studied && t('学过相关课时', 'Studied related lessons'),
            activity?.review && t('有测验待复习', 'Quiz to review'),
            activity?.passed && t('已通过相关测验', 'Passed a related quiz'),
            activity?.completed && t('完成过相关作业', 'Completed a related assignment'),
          ].filter(Boolean);
          const label = t(skillStatuses[status].zh, skillStatuses[status].en);
          return <div key={item.id} className="platform-skill-row" data-skill={item.id} data-rating={status}
            data-changed={draft.skills[item.id] !== profile.skills[item.id] || undefined}>
            <div><span>{name}</span>{notes.length > 0 && <small>{notes.join(t('，', ', '))}</small>}</div>
            <CompactSelect<Rating> ariaLabel={name} value={status} valueText={label}
              label={<span className="platform-skill-rating">{knows(status) && <Check size={15} aria-hidden />}{label}</span>}
              unstyledTrigger triggerClassName="platform-skill-trigger" showArrow align="end" keyboardListNavigation
              items={items} disabled={state.saving} onChange={value => setRating(item.id, value)} />
          </div>;
        })}
      </section>)}
    </div>
    {profile.dismissed.length > 0 && <button type="button" className="platform-text-button"
      disabled={state.saving || !draft.dismissed.length} onClick={() => setDraft({ ...draft, dismissed: [] })}>
      {draft.dismissed.length ? t('恢复此项目隐藏的课程', 'Restore hidden courses for this puzzle')
        : t('保存后恢复隐藏的课程', 'Hidden courses will be restored when you save')}
    </button>}
    <div className="platform-skills-actions" data-site-surface="heading">
      <div role="status">
        {state.error === 'conflict' ? <>{t('档案已在其他页面更新。', 'Your skills have changed elsewhere.')}
          <button type="button" className="platform-text-button" onClick={state.reload}>{t('重新加载', 'Reload')}</button></>
          : state.error === 'save' ? t('保存失败，请重试。', 'Could not save. Try again.')
          : dirty ? t('有未保存的修改', 'Unsaved changes')
          : guest ? t('仅保存在本机', 'Saved on this device only')
          : profile.version > 0 ? t('已保存到账号', 'Saved to your account') : null}
      </div>
      {dirty ? <>
        <button type="button" className="platform-text-button" disabled={state.saving} onClick={() => { prefilled.current.clear(); setDraft(profile); }}>{t('取消', 'Cancel')}</button>
        <button type="button" className="platform-button platform-button-primary" disabled={state.saving || state.error === 'conflict'}
          onClick={() => void state.save({ method: draft.method, skills: draft.skills, dismissed: draft.dismissed })}>
          {state.saving ? t('保存中…', 'Saving…') : t('保存', 'Save')}
        </button>
      </> : <AppLink className="platform-home-secondary" href={'/platform?puzzle=' + encodeURIComponent(profile.eventId)}>
        {assessmentEvent(profile.eventId) ? t('测评与推荐', 'Assessment and recommendations') : t('查看推荐课程', 'View recommendations')}
        <ArrowRight aria-hidden />
      </AppLink>}
    </div>
  </>;
}

export function PlatformSkills() {
  const t = useT();
  const owner = useOwnerKey() || 'guest';
  const [puzzle, setPuzzle] = useQueryState('puzzle', parseAsString);
  const event = puzzle && platformSkillEvents.has(puzzle) ? puzzle : null;
  const focus = usePracticeEvent(owner, false, !event);
  const preference = event ? {
    ...focus, eventId: event, temporary: true, loading: false,
    select: (id: string) => { if (platformSkillEvents.has(id)) void setPuzzle(id); },
  } : focus;
  const state = usePlatformSkills(owner, preference.loading ? undefined : preference.eventId, true);
  const { profile } = state;
  return <div className="platform-skills" data-platform-page="skills">
    {!profile && <SkillsHeader preference={preference} guest={owner === 'guest'} />}
    {profile ? <SkillEditor key={owner + ':' + profile.eventId + ':' + profile.version}
      state={state} preference={preference} guest={owner === 'guest'} profile={profile} />
      : state.error ? <PlatformState kind="error" message={t('无法读取技术档案', 'Could not load your skills')} onRetry={state.reload} />
      : <PlatformState kind="loading" compact />}
  </div>;
}
