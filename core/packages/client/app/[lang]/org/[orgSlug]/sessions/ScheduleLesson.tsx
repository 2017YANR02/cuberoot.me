'use client';

import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';
import { useAuthUser } from '@/lib/auth-store';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { timeKey, wallPartsIn } from '@cuberoot/shared/tz';
import { dayKeyIn } from '@/lib/calendar-format';
import { createTeachingSession, listTeachingMembers, TeachingApiError, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { OrgCreationForm, type useOrgCreation } from '../../_components/OrgCreationDialog';
import { MutationMessage, teachingErrorMessage, teachingRoleLabel, useOperationKey } from '../../_components/OrgUi';
import LessonTimeFields, { resolveLesson, type LessonTime } from './LessonTimeFields';
import LessonRoster from './LessonRoster';
import { invalidBilling, MAX_SESSION_ATTENDEES, useLessonRoster } from './lesson-groups';
import { canTeachAtCampus, ClassField, TeachingChoice, type useClassOptions } from '../../_components/TeachingPlacement';
import { useTeachingOptions } from '../../_components/useTeachingOptions';
import { schoolTime } from '@/lib/teaching/lesson-time';

export default function ScheduleLesson({ creation, orgSlug, organization, date, options, initialGroup,
  supportsGroupScheduling, initialStudent, onCancel, onCreated }: {
  supportsGroupScheduling?: boolean; initialStudent: string; onCancel: () => void;
  creation: ReturnType<typeof useOrgCreation>; orgSlug: string; organization: TeachingOrganizationAccess;
  options: ReturnType<typeof useClassOptions>; initialGroup: string;
  date: string; onCreated: (date: string, message: string, groupId: string) => void;
}) {
  const t = useT();
  const user = useAuthUser();
  const { timezone } = organization;
  const operation = useOperationKey();
  const [titleInput, setTitleInput] = useState('');
  const [when, setWhen] = useState<LessonTime>({ day: date, time: '', minutes: 60 });
  const team = useTeachingOptions(useCallback((page: number) => listTeachingMembers(orgSlug, page, 100), [orgSlug]));
  const [chosen, setSelected] = useState<number[]>();
  const [groupId, setGroupId] = useState(initialGroup);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { start, end } = resolveLesson(when, timezone);
  const group = options.active.find(item => item.id === groupId);
  const direct = !groupId;
  const teachers = team.items?.filter(member => direct
    ? member.status === 'active' && hasTeachingPermission(member.role, 'session:manage')
    : group && canTeachAtCampus(member, group.campusId)) ?? [];
  const selected = chosen ?? (teachers.length === 1 && teachers[0].userId === user?.uid ? [teachers[0].userId] : []);
  const invalidTeacher = !!team.items && selected.some(id => !teachers.some(teacher => teacher.userId === id));
  const { roster, select, bill, members, memberships, reset } = useLessonRoster(
    orgSlug, groupId || null, direct || group ? start?.toISOString() : undefined, initialStudent,
  );
  const blocked = !team.items || invalidTeacher || (!direct && (!supportsGroupScheduling || !group)) || !members
    || !roster.length || roster.length > MAX_SESSION_ATTENDEES || roster.some(invalidBilling);
  // Titles also appear on other attendees' and guardians' schedules, including later makeups.
  const defaultTitle = t('魔方课', 'Cubing lesson') + (when.time ? ' ' + when.time : '');
  useEffect(() => {
    const now = Date.now();
    const halfHour = 30 * 60_000;
    const next = new Date((Math.floor(now / halfHour) + 1) * halfHour);
    const nextDay = dayKeyIn(timezone, next.getTime());
    setWhen(prev => ({
      ...prev, day: date || nextDay,
      time: !date || date === nextDay ? timeKey(wallPartsIn(timezone, next)) : '14:00',
    }));
  }, [date, timezone]);

  function changed() {
    creation.markDirty();
    setError('');
  }

  async function submit() {
    if (saving || blocked || !members) return;
    if (!start || !end) return setError(t('请确认日期、开始时间和时长。', 'Confirm the date, start time and length.'));
    if (selected.length > 20) return setError(t('最多选择 20 位老师。', 'Choose up to 20 teachers.'));
    const title = titleInput.trim() || defaultTitle;
    const payload = {
      ...(group ? { groupId: group.id, expectedGroupStudentIds: [...members.keys()].sort() } : {}),
      title, timezone, startsAt: start.toISOString(), endsAt: end.toISOString(), teacherUserIds: selected,
      attendees: roster.map(p => ({ studentId: p.id, studentPackageId: p.mode === 'package' ? p.pack.id : null,
        creditCost: p.mode === 'package' ? p.cost : 0 })),
    };
    setSaving(true);
    setError('');
    try {
      await createTeachingSession(orgSlug, payload, operation.get(JSON.stringify(payload)));
      const at = schoolTime(payload.startsAt, timezone);
      onCreated(when.day, t('已安排 ' + at + ' 的课。', 'Lesson scheduled for ' + at + '.'), groupId);
    } catch (reason) {
      setError(group && reason instanceof TeachingApiError && reason.code === 'CONFLICT'
        ? t('请刷新名单，核对学员和授课老师后重试。', 'Refresh the roster and check student and teacher assignments before retrying.')
        : teachingErrorMessage(reason, t));
      setSaving(false);
    }
  }

  const assigned = selected.map(id => teachers.find(m => m.userId === id)?.displayName).join(t('、', ', '));
  return <OrgCreationForm creation={creation} submitting={saving} onSubmit={submit}
    submitDisabled={blocked} submitLabel={t('创建课次', 'Create lesson')}
    onChange={changed} onCancel={onCancel} error={error}>
    <ClassField options={options} optionalLabel={t('直接选择学员', 'Select students directly')} value={groupId} onChange={id => {
      reset();
      setSelected(undefined);
      setGroupId(id);
    }} />
    {groupId && supportsGroupScheduling === false && <MutationMessage error
      message={t('当前服务暂时无法按班级排课。请刷新页面后重试。', 'Class scheduling is unavailable. Refresh the page and try again.')} />}
    <LessonTimeFields value={when} zone={timezone} change={next => { changed(); setWhen(next); }} />
    {(direct || group) && <div className="org-field-wide lesson-mark" aria-live="polite">
      {memberships.error ? <MutationMessage message={memberships.error} error retry={memberships.reload} />
        : memberships.loading ? t('正在加载学员名单…', 'Loading students…')
        : !members ? t('请先确认开课时间。', 'Confirm the start time first.')
        : <>
          <span className="org-help">{!group ? (
            !members.size ? <AppLink href={`/org/${orgSlug}/students?create=1#add-student`} prefetch={false}>
              {t('暂无可排课的学员，添加学员', 'No active students. Add a student')}
            </AppLink> : !roster.length ? t('请至少选择一名学员。', 'Select at least one student.')
              : t(`已选 ${roster.length} 人。`, `${roster.length} selected.`)
          ) : members.size === 0 ? <>
            {t('开课时没有有效学员。请调整时间或', 'No active students at this time. Change the start time or ')}
            <AppLink href={`/org/${orgSlug}/classes/${group.id}`} prefetch={false}>{t('前往班级邀请学员', 'invite students from the class page')}</AppLink>
          </> : members.size > MAX_SESSION_ATTENDEES ? t(`全班 ${members.size} 人，已选 ${roster.length} 人。每节课最多选择 ${MAX_SESSION_ATTENDEES} 人。`,
            `${roster.length} of ${members.size} selected. Choose up to ${MAX_SESSION_ATTENDEES} students per lesson.`)
            : !roster.length ? t('请至少选择一名本班学员。', 'Select at least one student from this class.')
            : t(`本节课 ${roster.length} 人。增减学生不会更改班级名单。`, `This lesson has ${roster.length} student${roster.length === 1 ? '' : 's'}. Changes here leave the class roster intact.`)}</span>
          <button type="button" className="org-text-button" onClick={() => { setError(''); memberships.reload(); team.reload(); }}>
            {t('刷新名单', 'Refresh roster')}
          </button>
        </>}
    </div>}
    {members && members.size > 0 &&
      <LessonRoster key={groupId} members={members} roster={roster} select={select} bill={bill} change={changed} />}
    {team.error && <MutationMessage message={team.error} error retry={team.reload} />}
    {invalidTeacher && <div className="org-field-wide lesson-mark" role="alert">
      {t('所选老师已无法为本节课授课。', 'A selected teacher is no longer available for this lesson.')}
      <button type="button" className="btn-secondary" onClick={() => setSelected([])}>{t('重新选择老师', 'Reset teachers')}</button>
    </div>}
    {(direct || group) && <details className="org-field-wide lesson-options">
      <MoreToggle as="summary">{t('授课老师', 'Teacher')}　{assigned || (team.items ? t('选择老师', 'Choose a teacher') : t('加载中…', 'Loading…'))}</MoreToggle>
      <p className="org-help">{t('第一位为主讲。未选老师时，教职员工中只有所有者和管理员能看到这节课。', 'The first selection leads. Without a teacher, only owners and admins see this lesson in the workspace.')}</p>
      <div className="org-lesson-teachers" role="group" aria-label={t('授课老师', 'Teachers')}><div>
        {teachers.map(m => <TeachingChoice key={m.userId} name="teacherUserIds" value={m.userId}
          checked={selected.includes(m.userId)} onChange={e => setSelected(e.target.checked
            ? [...selected, m.userId] : selected.filter(id => id !== m.userId))}>
          {m.displayName} ({selected[0] === m.userId ? t('主讲', 'Lead') : teachingRoleLabel(m.role, t)})
        </TeachingChoice>)}
      </div></div>
    </details>}
    <details className="org-field-wide lesson-options">
      <MoreToggle as="summary">{t('课次标题', 'Lesson title')}　{titleInput.trim() || defaultTitle}</MoreToggle>
      <label>{t('自定义标题（可选）', 'Custom title (optional)')}
        <input className="org-form-control" value={titleInput} onChange={e => setTitleInput(e.target.value)} name="title" autoComplete="off" maxLength={160}
          placeholder={defaultTitle} />
        <small className="org-help">{t('同课学生和家长能看到标题，请勿填写个人信息。', 'Students and families see this title. Leave out personal details.')}</small>
      </label>
    </details>
  </OrgCreationForm>;
}
