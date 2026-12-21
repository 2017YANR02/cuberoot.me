'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import type { TeachingGroup } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import SearchInput from '@/components/SearchInput';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { changeTeachingGroupLead, listTeachingMembers, setTeachingGroupCampus, TeachingApiError } from '@/lib/teaching-saas-api';
import { CampusField, canTeachAtCampus, useCampuses } from './TeachingPlacement';
import { MutationMessage, teachingErrorMessage, teachingRoleLabel, useOperationKey } from './OrgUi';
import { useTeachingOptions } from './useTeachingOptions';

export function useLeadOptions(orgSlug: string, campusId: string | null, exclude?: number) {
  const load = useCallback((page: number) => listTeachingMembers(orgSlug, page, 100), [orgSlug]);
  const team = useTeachingOptions(campusId === null ? null : load);
  const members = team.items?.filter(m => m.userId !== exclude && canTeachAtCampus(m, campusId)) ?? [];
  return { ...team, members, campusId };
}

export function LeadField({ orgSlug, options, value, onChange, defaultSelf = false }: {
  orgSlug: string; defaultSelf?: boolean; options: ReturnType<typeof useLeadOptions>; value: string; onChange: (id: string) => void;
}) {
  const t = useT();
  const [query, setQuery] = useState('');
  const { members, campusId, loading, error, reload } = options;
  const term = query.trim().toLowerCase();
  const choices = members.filter(m => !term || m.displayName.toLowerCase().includes(term) || String(m.userId).includes(term));
  return <>
    {members.length > 25 && <SearchInput className="org-field-wide" withSearchIcon type="search"
      ariaLabel={t('搜索负责人', 'Search instructors')} placeholder={t('搜索姓名或账号 ID', 'Name or account ID')}
      value={query} onChange={text => { setQuery(text); onChange(''); }} />}
    <label className="org-field-wide">{t('班级负责人', 'Class lead')}
      <select className="org-form-control" name="teacherUserId" required={!defaultSelf} value={value}
        disabled={!choices.length && !defaultSelf} onChange={e => onChange(e.target.value)}>
        <option value="" disabled={!defaultSelf}>{defaultSelf ? t('我自己', 'Myself') : campusId === null ? t('请先选择校区', 'Select a campus first')
          : loading ? t('正在加载…', 'Loading…') : !choices.length ? t('暂无可选负责人', 'No eligible instructors')
          : t('选择负责人', 'Choose a class lead')}</option>
        {choices.map(member => <option key={member.userId} value={member.userId}>
          {member.displayName} ({teachingRoleLabel(member.role, t)}) #{member.userId}
        </option>)}
      </select>
    </label>
    {error && <MutationMessage message={error} error retry={reload} />}
    {campusId !== null && !defaultSelf && !loading && !error && !members.length && <p className="org-help org-field-wide">
      {t('请先在', 'Open ')}<AppLink href={`/org/${orgSlug}/members`} prefetch={false}>{t('团队成员', 'Team members')}</AppLink>
      {t('中添加老师或设置授课校区。', ' to add instructors or set their teaching campuses.')}
    </p>}
  </>;
}

export function leadNames(group: TeachingGroup, t: ReturnType<typeof useT>) {
  return group.leads.filter(lead => lead.current)
    .map(lead => lead.displayName).join(t('、', ', '));
}

export function ClassLead({ orgSlug, group, editable, onSaved }: {
  orgSlug: string; group: TeachingGroup; editable: boolean; onSaved: (next: TeachingGroup) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const names = leadNames(group, t);
  const label = !group.campusId && !group.campusOptional ? t('设置校区和负责人', 'Set campus and lead')
    : !group.campusId ? t('修改负责人或校区', 'Edit lead or campus')
    : group.leads.length ? t('更换负责人', 'Change lead') : t('设置负责人', 'Set class lead');
  return <div className="org-compact-row">
    <span className="org-row-meta">{t('班级负责人', 'Class lead')} {names || t('待设置', 'Unassigned')}</span>
    {editable && <button type="button" className="org-text-button" aria-haspopup="dialog"
      onClick={() => setOpen(true)}>{label}</button>}
    {open && editable && <ChangeLeadDialog group={group} orgSlug={orgSlug} label={label}
      onClose={() => setOpen(false)} onSaved={onSaved} />}
  </div>;
}

function ChangeLeadDialog({ group, orgSlug, label, onClose, onSaved }: {
  group: TeachingGroup; orgSlug: string; label: string; onClose: () => void; onSaved: (next: TeachingGroup) => void;
}) {
  const t = useT();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const operation = useOperationKey();
  const campuses = useCampuses(orgSlug, !group.campusId);
  const [campusId, setCampusId] = useState(group.campusId ?? '');
  const only = group.leads.length === 1 ? group.leads[0] : undefined;
  const fixedLead = only?.current && !only.endsAt ? only.userId : undefined;
  const placing = !group.campusId && (!group.campusOptional || !!campusId);
  const options = useLeadOptions(orgSlug, placing && !campusId ? null : campusId, placing ? undefined : fixedLead);
  const teacherUserId = Number(value);
  const valid = options.members.some(member => member.userId === teacherUserId);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !valid) return;
    const input = { teacherUserId, expectedAssignmentIds: group.leads.map(lead => lead.assignmentId).sort() };
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const key = operation.get(JSON.stringify([campusId, input]));
      const next = !placing
        ? await changeTeachingGroupLead(orgSlug, group.id, input, key)
        : await setTeachingGroupCampus(orgSlug, group.id, { ...input, campusId }, key);
      onSaved(next);
      onClose();
    } catch (reason) {
      setError(reason instanceof TeachingApiError && reason.code === 'CONFLICT'
        ? t('负责人或授课权限已变更，请刷新页面后重新选择。', 'The lead or teaching permissions changed. Refresh and select again.')
        : teachingErrorMessage(reason, t));
      setSaving(false);
      pending.current = false;
    }
  }
  return <SettingsDialog label={label} heading panelClassName="org-creation-panel"
    dismissDisabled={saving} onClose={onClose}>
    {close => <form className="org-form" onSubmit={submit}>
      <fieldset disabled={saving}>
        <div className="org-creation-fields">
          <strong className="org-field-wide">{group.name}</strong>
          {!group.campusId && <CampusField optional={group.campusOptional} orgSlug={orgSlug} campuses={campuses} value={campusId}
            onChange={id => { setCampusId(id); setValue(''); setError(''); }} />}
          {!!group.leads.length && <p className="org-help org-field-wide">
            {fixedLead === undefined
              ? t('保存后将替换以下现有和待生效的负责人安排。', 'Saving will replace these current and upcoming appointments.')
              : t('现任负责人', 'Current lead')}
            {' '}{group.leads.map(lead => lead.displayName).join(t('、', ', '))}
          </p>}
          <LeadField key={campusId} orgSlug={orgSlug} options={options} value={value} onChange={id => { setValue(id); setError(''); }} />
          {!!group.leads.length && <p className="org-help org-field-wide">
            {t('保存后立即生效，已排课次的授课老师不变。', 'Changes take effect immediately. Scheduled lessons keep their teachers.')}
          </p>}
        </div>
        <MutationMessage message={error} error />
        <div className="org-form-actions org-creation-actions">
          <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>
          <button type="submit" className="btn-primary" disabled={!valid}>{saving ? t('保存中…', 'Saving…') : t('保存', 'Save')}</button>
        </div>
      </fieldset>
    </form>}
  </SettingsDialog>;
}
