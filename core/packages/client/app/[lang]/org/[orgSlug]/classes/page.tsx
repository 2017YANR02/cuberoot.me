'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useState, type FormEvent } from 'react';
import { ChevronRight, BookOpen } from '@app-foundation/icons/lucide';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { useAuthUser } from '@/lib/auth-store';
import { createTeachingGroup, listTeachingGroups, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { CampusField, optionName, useCampuses } from '../../_components/TeachingPlacement';
import { LeadField, leadNames, useLeadOptions } from '../../_components/ClassLead';
import OrgCodeField from '../../_components/OrgCodeField';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { OrgCreationForm, OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import {
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  useOperationKey,
  useTeachingPage,
} from '../../_components/OrgUi';

const PAGE_SIZE = 25;

export default function OrganizationClassesPage() {
  const params = useParams<{ orgSlug: string }>();
  const orgSlug = params.orgSlug;
  return <OrgWorkspace orgSlug={orgSlug}>{(organization) => <ClassesContent orgSlug={orgSlug} organization={organization} />}</OrgWorkspace>;
}

function ClassesContent({ orgSlug, organization }: { orgSlug: string; organization: TeachingOrganizationAccess }) {
  const [query, setQuery] = useQueryStates({ page: parseAsInteger.withDefault(1), campusId: parseAsString.withDefault('') });
  const page = Math.max(1, query.page);
  const { campusId: initialCampus } = query;
  const { role } = organization;
  const t = useT();
  const canManage = organization.status === 'active' && hasTeachingPermission(role, 'group:manage')
    && hasTeachingPermission(role, 'assignment:manage');
  const creation = useOrgCreation(canManage, t('新建班级', 'Create class'));
  const loader = useCallback(() => listTeachingGroups(orgSlug, page, PAGE_SIZE, initialCampus || undefined), [orgSlug, page, initialCampus]);
  const groups = useTeachingPage(loader);
  const operationKey = useOperationKey();
  const campuses = useCampuses(orgSlug, hasTeachingPermission(role, 'campus:read'));
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');

  const campusNames = new Map(campuses.items?.map(campus => [campus.id, campus.name]));
  const [chosenCampus, setChosenCampus] = useState<string>();
  const [lead, setLead] = useState('');
  const selectedCampus = chosenCampus ?? initialCampus;
  const user = useAuthUser();
  const campusValid = !selectedCampus || campuses.active.some(item => item.id === selectedCampus);
  const leads = useLeadOptions(orgSlug, creation.visible && campusValid ? selectedCampus : null,
    !selectedCampus ? user?.uid : undefined);
  const teacherUserId = Number(lead);
  const canSubmit = campusValid && ((!selectedCampus && !lead) || leads.members.some(member => member.userId === teacherUserId));

  function resetSelection() {
    operationKey.reset();
    setChosenCampus(undefined);
    setLead('');
    setMutationError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!creation.visible || submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const campusId = String(data.get('campusId') ?? '');
    if (!canSubmit || campusId !== selectedCampus) {
      setMutationError(t('请核对班级负责人及校区。', 'Check the class lead and campus.'));
      return;
    }
    setSubmitting(true);
    setMessage('');
    setMutationError('');
    try {
      const input = {
        name: String(data.get('name') ?? '').trim(),
        code: String(data.get('code') ?? '').trim().toLowerCase() || null,
        campusId: campusId || null, ...(lead && { teacherUserId }),
      };
      await createTeachingGroup(orgSlug, input, operationKey.get(JSON.stringify(input)));
      form.reset();
      resetSelection();
      if (initialCampus === campusId && page === 1) groups.reload();
      else void setQuery({ campusId: campusId || null, page: 1 });
      setMessage(t('班级已创建。', 'Class created.'));
      creation.close();
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <OrgListHeading creation={creation} title={t('班级管理', 'Classes')} legacyTitle={t('班级', 'Classes')}
        lead={t('老师只会看到自己当前负责的班级。', 'Teachers only see classes currently assigned to them.')}
        message={message} />
      {campuses.error && <MutationMessage message={campuses.error} error retry={campuses.reload} />}
      {(!!campuses.items?.length || !!initialCampus) && <div className="org-list-toolbar">
        <select className="org-form-control" value={initialCampus} aria-label={t('按校区筛选', 'Filter by campus')}
          onChange={event => void setQuery({ campusId: event.target.value || null, page: 1 })}>
          <option value="">{t('全部校区', 'All campuses')}</option>
          {initialCampus && !campusNames.has(initialCampus) && <option value={initialCampus}>{t('所选校区', 'Selected campus')}</option>}
          {campuses.items?.map((item, _, all) => <option value={item.id} key={item.id}>{optionName(item, all)}</option>)}
        </select>
      </div>}

      {groups.loading ? <ClientLoadStatus /> : groups.error ? (
        <MutationMessage message={groups.error} error retry={groups.reload} />
      ) : !groups.result?.items.length ? (
        creation.platform ? <OrgEmpty icon="classes"
          title={initialCampus ? t('该校区暂无班级', 'No classes to show at this campus')
            : canManage ? t('还没有班级', 'No classes yet') : t('暂无可见班级', 'No classes to show')}
          detail={initialCampus ? undefined : canManage
            ? t('填写班名即可建班，校区和负责人可稍后设置。', 'Start with a class name. You can set the campus and class lead later.')
            : role === 'teacher' ? t('这里只显示你负责的班级。', 'Only classes assigned to you appear here.') : undefined}
          onReset={initialCampus ? () => void setQuery({ campusId: null, page: 1 }) : undefined}
        /> :
        <p className="org-empty">{t('还没有可见的班级。', 'No classes are visible yet.')}</p>
      ) : (
        <div className={creation.platform ? 'org-list org-directory-list' : 'org-list'}>
          {groups.result.items.map((group) => (
            <AppLink className="org-row org-row-link" href={`/org/${orgSlug}/classes/${group.id}`} prefetch={false} key={group.id}>
              {creation.platform && <BookOpen className="org-directory-icon" size={20} aria-hidden />}
              <div className="org-row-main">
                <div className="org-row-title">{group.name}</div>
                {(group.code || group.campusId || !group.campusOptional) && <div className="org-row-meta">
                  {[group.code, group.campusId ? campusNames.get(group.campusId) ?? t('校区不可见', 'Campus unavailable')
                    : !group.campusOptional && t('待补校区', 'Campus needed')].filter(Boolean).join(' / ')}
                </div>}
                {group.status === 'active' && <div className="org-row-meta">
                  {t('班级负责人', 'Class lead')} {leadNames(group, t) || t('待设置', 'Unassigned')}
                </div>}
              </div>
              <span className="org-status">{entityStatusLabel(group.status, t)}</span>
              {creation.platform && <ChevronRight size={16} aria-hidden />}
            </AppLink>
          ))}
        </div>
      )}
      {groups.result && <TeachingPagination page={groups.result.page} pageSize={groups.result.pageSize} total={groups.result.total}
        baseHref={`/org/${orgSlug}/classes`} query={{ campusId: initialCampus }} />}

      <OrgCreationForm creation={creation} submitting={submitting} onSubmit={submit} submitDisabled={!canSubmit}
        onChange={() => { operationKey.reset(); setMessage(''); }}
        onCancel={resetSelection}
        error={mutationError} message={message}>
        <label className="org-field-wide">{t('班级名称', 'Class name')}<input autoComplete="off" className="org-form-control" name="name" required maxLength={160} /></label>
        <details className="org-field-wide" open={!!initialCampus}>
          <MoreToggle as="summary">{campuses.active.length || selectedCampus
            ? t('负责人、校区和班级代码', 'Class lead, campus and code')
            : t('负责人和班级代码', 'Class lead and code')}</MoreToggle>
          <div className={creation.platform ? 'org-stack org-class-options' : 'org-stack'}>
            {!creation.platform && <label>{t('班级代码（可选）', 'Class code (optional)')}<input autoComplete="off" className="org-form-control" name="code" maxLength={64} pattern="[a-z0-9][a-z0-9_\-]{0,63}" autoCapitalize="none" /></label>}
            <CampusField optional orgSlug={orgSlug} campuses={campuses} value={selectedCampus}
              onChange={id => { setChosenCampus(id); setLead(''); }} />
            <LeadField key={selectedCampus} orgSlug={orgSlug} options={leads} value={lead} defaultSelf={!selectedCampus} onChange={setLead} />
            {creation.platform && selectedCampus && !lead && leads.members.length > 0 && <p className="org-help org-field-wide" role="status">
              {t('指定校区后，请重新选择班级负责人。', 'Choose a class lead for the selected campus.')}
            </p>}
            {creation.platform && <OrgCodeField label={t('班级代码（可选）', 'Class code (optional)')} />}
          </div>
        </details>
      </OrgCreationForm>
    </>
  );
}
