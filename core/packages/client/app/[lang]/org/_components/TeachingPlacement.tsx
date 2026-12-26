'use client';

import { useCallback, useState, type FormEvent } from 'react';
import AppLink from '@/components/AppLink';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { TeachingApiError, listTeachingCampuses, listTeachingGroups, type TeachingMember } from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, useOperationKey } from './OrgUi';
import { useTeachingOptions } from './useTeachingOptions';
import './org-creation.css';

export function canTeachAtCampus(member: TeachingMember, campusId: string | null): boolean {
  return member.status === 'active' && (
    member.role === 'owner' || member.role === 'admin' ||
    ((member.role === 'teacher' || member.role === 'assistant') && (!campusId || member.campusIds.includes(campusId)))
  );
}

export function useCampuses(orgSlug: string, enabled: boolean) {
  const load = useCallback((page: number) => listTeachingCampuses(orgSlug, page, 100), [orgSlug]);
  const result = useTeachingOptions(enabled ? load : null);
  return { ...result, active: result.items?.filter(item => item.status === 'active') ?? [] };
}

type Campuses = ReturnType<typeof useCampuses>;

export function optionName(item: { name: string; code: string | null; id: string }, all: { name: string; id: string }[]) {
  const suffix = item.code || (all.some(other => other.id !== item.id && other.name === item.name) && item.id.slice(-6));
  return suffix ? `${item.name} (${suffix})` : item.name;
}

export function CampusField({ orgSlug, campuses, value, onChange, optional = false }: {
  orgSlug: string; campuses: Campuses; optional?: boolean; value?: string; onChange?: (campusId: string) => void;
}) {
  const t = useT();
  const { active, loading, error, reload } = campuses;
  if (optional && !value && !active.length && !error) return null;
  return <>
    <label className="org-field-wide">{t('所属校区', 'Campus')}
      <select key={active.length} className="org-form-control" name="campusId" required={!optional}
        {...(value === undefined ? { defaultValue: '' }
          : { value, onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onChange?.(event.target.value) })}
        disabled={!active.length && !value}>
        <option value="" disabled={!optional}>{optional ? t('不指定校区', 'No campus') : loading ? t('正在加载校区…', 'Loading campuses…') : t('选择校区', 'Select a campus')}</option>
        {value && !active.some(campus => campus.id === value) && <option value={value} disabled>
          {loading ? t('正在加载校区…', 'Loading campuses…') : t('所选校区不可用', 'Campus unavailable')}
        </option>}
        {active.map(campus => <option value={campus.id} key={campus.id}>{optionName(campus, active)}</option>)}
      </select>
    </label>
    {error && <MutationMessage message={error} error retry={reload} />}
    {!optional && !loading && !error && !active.length && <p className="org-help org-field-wide">
      {t('暂无可用校区。', 'No active campuses. ')}
      <AppLink href={`/org/${orgSlug}/campuses?create=1`} prefetch={false}>{t('新增校区', 'Add campus')}</AppLink>
    </p>}
  </>;
}

export function useClassOptions(orgSlug: string, enabled: boolean) {
  const campuses = useCampuses(orgSlug, enabled);
  const load = useCallback((page: number) => listTeachingGroups(orgSlug, page, 100), [orgSlug]);
  const groups = useTeachingOptions(enabled ? load : null);
  const active = groups.items?.filter(group => group.status === 'active' &&
    (group.campusId ? campuses.active.some(campus => campus.id === group.campusId) : group.campusOptional)) ?? [];
  return { campuses, groups, active };
}

export function ClassField({ options, value, onChange, optionalLabel }: {
  options: ReturnType<typeof useClassOptions>; value: string; onChange: (id: string) => void; optionalLabel: string;
}) {
  const t = useT();
  const { active, groups, campuses } = options;
  const loading = groups.loading || campuses.loading;
  const failed = groups.error ? groups : campuses.error ? campuses : null;
  return <>
    <label className="org-field-wide">{t('所属班级', 'Class')}
      <select className="org-form-control" name="groupId" value={value}
        onChange={event => onChange(event.target.value)} disabled={!active.length && !value}>
        <option value="">{optionalLabel}</option>
        {value && !active.some(item => item.id === value) &&
          <option value={value} disabled>{loading ? t('正在加载班级…', 'Loading classes…') : t('所选班级不可用', 'Class unavailable')}</option>}
        {active.filter(group => !group.campusId).map(group =>
          <option key={group.id} value={group.id}>{optionName(group, active)}</option>)}
        {campuses.active.map(campus => {
          const local = active.filter(item => item.campusId === campus.id);
          const name = optionName(campus, campuses.active);
          return !!local.length && <optgroup key={campus.id} label={name}>
            {local.map(group => <option value={group.id} key={group.id}>{name} / {optionName(group, local)}</option>)}
          </optgroup>;
        })}
      </select>
    </label>
    {failed?.error && <MutationMessage message={failed.error} error retry={failed.reload} />}
  </>;
}

export function TeachingChoice({ children, ...choice }: {
  children: React.ReactNode;
} & (
  | { name: 'campusIds'; value: string; defaultChecked: boolean }
  | { name: 'teacherUserIds'; value: number; checked: boolean; onChange: React.ChangeEventHandler<HTMLInputElement> }
)) {
  return <label>
    {/* allow-checkbox: campus and teacher lists submit multiple selections with their form */}
    <input className="org-teacher-choice" type="checkbox" {...choice} />
    <span>{children}</span>
  </label>;
}

export function TeacherCampuses({ orgSlug, campuses, initial }: {
  orgSlug: string; campuses: Campuses; initial?: string[];
}) {
  const t = useT();
  return <div className="org-field-wide">
    <p className="org-help">{initial
      ? t('取消全部勾选将撤回所有授课校区，不影响直接指派的个人课次。', 'Clear all to remove teaching campuses. Directly assigned lessons are unaffected.')
      : t('授课校区可稍后设置。直接为学员排课时可以指定这位老师。', 'Teaching campuses are optional. You can assign this instructor directly to a lesson.')}</p>
    {campuses.loading && <span role="status">{t('正在加载校区…', 'Loading campuses…')}</span>}
    {campuses.error && <MutationMessage message={campuses.error} error retry={campuses.reload} />}
    {campuses.items && !campuses.active.length && <AppLink href={`/org/${orgSlug}/campuses?create=1`} prefetch={false}>
      {t('新增校区', 'Add campus')}
    </AppLink>}
    <div className="org-lesson-teachers" role="group" aria-label={t('授课校区', 'Teaching campuses')}>
      <div>{campuses.active.map(campus => <TeachingChoice key={campus.id} name="campusIds"
        value={campus.id} defaultChecked={initial?.includes(campus.id) ?? false}>
        {optionName(campus, campuses.active)}
      </TeachingChoice>)}</div>
    </div>
  </div>;
}

export function CampusDialog({ orgSlug, name, initial, onSave, onClose }: {
  orgSlug: string; name: string; initial: string[];
  onSave: (campusIds: string[], key: string) => Promise<void>; onClose: () => void;
}) {
  const t = useT();
  const campuses = useCampuses(orgSlug, true);
  const operation = useOperationKey();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const ids = data.getAll('campusIds').map(String).sort();
    if (saving || !campuses.items) return;
    if (ids.length > 100) return setError(t('最多选择 100 个校区。', 'Choose up to 100 campuses.'));
    if (initial?.length && !ids.length && !window.confirm(t('撤回所有授课校区？', 'Remove all teaching campuses?'))) return;
    setSaving(true);
    try {
      await onSave(ids, operation.get(JSON.stringify(ids)));
      onClose();
    } catch (reason) {
      setError(reason instanceof TeachingApiError && reason.code === 'CONFLICT'
        ? t('校区归属已变更或与现有分配、课次冲突。请刷新页面，核对后重试。', 'Campus assignments changed or conflict with existing assignments or lessons. Refresh the page, review and try again.')
        : teachingErrorMessage(reason, t));
      setSaving(false);
    }
  }
  return <SettingsDialog label={t('设置授课校区', 'Set teaching campuses')} heading panelClassName="org-creation-panel"
    dismissDisabled={saving} onClose={onClose}>
    {close => <form className="org-form" onSubmit={submit} onChange={() => setError('')}>
      <fieldset disabled={saving}>
        <div className="org-creation-fields">
          <strong className="org-field-wide">{name}</strong>
          <TeacherCampuses orgSlug={orgSlug} campuses={campuses} initial={initial} />
        </div>
        <MutationMessage message={error} error />
        <div className="org-form-actions org-creation-actions">
          <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>
          <button type="submit" className="btn-primary" disabled={!campuses.items}>
            {saving ? t('保存中…', 'Saving…') : t('保存', 'Save')}
          </button>
        </div>
      </fieldset>
    </form>}
  </SettingsDialog>;
}
