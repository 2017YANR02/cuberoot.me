'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { teachingDateTime } from '@/components/teaching/TeachingUi';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { hasTeachingPermission, type TeachingGroup, type TeachingOrganizationRole } from '@cuberoot/shared/teaching';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import SearchInput from '@/components/SearchInput';
import ClassInvite from '../../../_components/ClassInvite';
import { useClearTeachingSearch } from '@/components/teaching/useTeachingSession';
import { useContentRefreshKey } from '@/hooks/useContentRefreshKey';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import {
  getTeachingGroup,
  listTeachingGroupMemberships,
  revokeTeachingGroupMembership,
} from '@/lib/teaching-saas-api';
import OrgWorkspace from '../../../_components/OrgWorkspace';
import { ClassLead } from '../../../_components/ClassLead';
import { useCampuses } from '../../../_components/TeachingPlacement';
import {
  entityStatusLabel,
  MutationMessage,
  teachingErrorMessage,
  useOperationKey,
  TeachingPagination,
  useTeachingPage,
} from '../../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

export default function OrganizationClassDetailPage() {
  const params = useParams<{ orgSlug: string; groupId: string }>();
  return <OrgWorkspace orgSlug={params.orgSlug}>{(organization) => <ClassDetail key={params.groupId} orgSlug={params.orgSlug} groupId={params.groupId} role={organization.role} writable={organization.status === 'active'} />}</OrgWorkspace>;
}

function ClassDetail({ orgSlug, groupId, role, writable }: { orgSlug: string; groupId: string; role: TeachingOrganizationRole; writable: boolean }) {
  const t = useT();
  const [group, setGroup] = useState<TeachingGroup | null>(null);
  const [groupError, setGroupError] = useState('');
  const canManageGroup = writable && hasTeachingPermission(role, 'group:manage');
  const canManageAssignments = canManageGroup && hasTeachingPermission(role, 'assignment:manage');
  const campuses = useCampuses(orgSlug, !!group?.campusId && hasTeachingPermission(role, 'campus:read'));
  const campus = campuses.items?.find(item => item.id === group?.campusId);
  const ready = group?.status === 'active' && (group.campusId ? campus?.status === 'active' : !!group.campusOptional);

  useEffect(() => {
    let cancelled = false;
    void getTeachingGroup(orgSlug, groupId).then((value) => {
      if (!cancelled) setGroup(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setGroupError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [groupId, orgSlug, t]);

  if (groupError) return <MutationMessage message={groupError} error />;
  if (!group) return <ClientLoadStatus label={{ zh: '正在加载班级…', en: 'Loading class…' }} />;
  const active = group.status === 'active';
  const canAssign = writable && active && (!group.campusId || ready) && hasTeachingPermission(role, 'training:assignment:manage');
  const canSchedule = ready && writable && hasTeachingPermission(role, 'session:create');
  const schedule = `/org/${orgSlug}/sessions?groupId=${encodeURIComponent(groupId)}`;

  return (
    <>
      <header className="org-list-heading">
        <div>
          <h2>{group.name}</h2>
          <p className="org-lead">{[campus?.name,
            group.code, entityStatusLabel(group.status, t)].filter(Boolean).join(' / ')}</p>
          {active && <ClassLead orgSlug={orgSlug} group={group} editable={canManageAssignments && (!group.campusId || ready)} onSaved={setGroup} />}
        </div>
        {(canAssign || hasTeachingPermission(role, 'session:read')) && <div className="org-row-action">
          {hasTeachingPermission(role, 'session:read') && <AppLink className="btn-secondary" href={schedule} prefetch={false}>{t('班级课表', 'Class schedule')}</AppLink>}
          {canAssign && <AppLink className={canSchedule ? 'btn-secondary' : 'btn-primary'}
            href={`/org/${orgSlug}/training?create=1&groupId=${encodeURIComponent(group.id)}`} prefetch={false}>
            {t('布置任务', 'Assign task')}
          </AppLink>}
          {canSchedule &&
            <AppLink className="btn-primary" href={schedule + '&create=1'} prefetch={false}>{t('安排课次', 'Schedule lesson')}</AppLink>}
        </div>}
      </header>
      {canManageGroup && active && !group.campusId && !group.campusOptional && <p className="org-help">
        {t('请先设置校区和负责人，再邀请学员或排课。', 'Set a campus and lead before inviting students or scheduling lessons.')}
      </p>}
      {campuses.error && <MutationMessage message={campuses.error} error retry={campuses.reload} />}
      <GroupMemberships orgSlug={orgSlug} groupId={groupId} canManage={canManageGroup && active}
        canInvite={ready && writable && (canManageGroup || role === 'teacher')}
        classLabel={[campus?.name, group.name].filter(Boolean).join(' / ')} />
    </>
  );
}

const PAGE_SIZE = 25;

function GroupMemberships({ orgSlug, groupId, canManage, canInvite, classLabel }: {
  orgSlug: string; groupId: string; canManage: boolean; canInvite: boolean; classLabel: string;
}) {
  const t = useT();
  const [query, setQuery] = useQueryStates({
    q: parseAsString.withDefault(''), page: parseAsInteger.withDefault(1), history: parseAsString.withDefault(''),
  });
  useClearTeachingSearch(setQuery);
  const page = Math.max(1, query.page);
  const q = query.q.trim();
  const history = canManage && query.history === '1';
  const refresh = useContentRefreshKey(true);
  const loader = useCallback(() => listTeachingGroupMemberships(orgSlug, groupId, page, PAGE_SIZE, { q, current: !history }),
    [orgSlug, groupId, page, q, history, refresh]);
  const { loading, error, result, reload } = useTeachingPage(loader);
  function onRemoved() {
    if (!history && page > 1 && result?.items.length === 1) void setQuery({ page: page - 1 });
    else reload();
  }
  return <section className="org-section org-class-roster">
    <div className="org-list-toolbar">
      <h2>{history ? t('分班记录', 'Membership history') : t('班级学员', 'Class students')}
        {!loading && !error && result && <span className="org-status"> ({result.total})</span>}
      </h2>
      {canInvite && <ClassInvite orgSlug={orgSlug} groupId={groupId} classLabel={classLabel} />}
    </div>
    <div className="org-list-toolbar">
      <SearchInput withSearchIcon type="search" className="org-roster-search" maxLength={120} debounceMs={300}
        value={query.q} ariaLabel={t('搜索班级学员', 'Search class students')}
        placeholder={t('搜索姓名或外部编号', 'Name or external reference')}
        onChange={value => { void setQuery({ q: value || null, page: 1 }); }} />
      {canManage && <button type="button" className="btn-secondary" onClick={() => void setQuery({ history: history ? null : '1', page: 1 })}>
        {history ? t('当前学员', 'Current students') : t('分班记录', 'Membership history')}
      </button>}
    </div>
    {loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p>
      : error ? <MutationMessage message={error} error retry={reload} />
      : !result?.items.length ? <p className="org-empty">{q ? t('没有匹配的学员。', 'No matching students.')
        : history ? t('还没有分班记录。', 'No membership history.')
        : canInvite ? t('班级暂无学员。把邀请链接发到班级群，学员登录后即可加入。', 'Share an invitation link with your class so students can sign in and join.')
        : t('班级暂无学员。', 'No current students.')}</p>
      : <div className="org-list">
        {result.items.map(({ id, student, effectiveFrom, effectiveTo }) => (
          <div className="org-row" key={id}>
            <AppLink className="org-row-main org-row-link" href={`/org/${orgSlug}/students/${student.id}`} prefetch={false}>
              <div className="org-row-title">{student.displayName}</div>
              <div className="org-row-meta">{student.externalRef || '#' + student.id.slice(-6)}
                {history && ' / ' + teachingDateTime(effectiveFrom) + ' – ' +
                  (effectiveTo ? teachingDateTime(effectiveTo) : t('长期有效', 'Open-ended'))}</div>
            </AppLink>
            {canManage && isUnended(effectiveTo)
              ? <RevokeMembershipButton orgSlug={orgSlug} membershipId={id} name={student.displayName} onSuccess={onRemoved} />
              : <span className="org-status">{isUnended(effectiveTo) ? entityStatusLabel(student.status, t) : t('已结束', 'Ended')}</span>}
          </div>
        ))}
      </div>}
    {!loading && !error && result && <TeachingPagination page={result.page} pageSize={result.pageSize} total={result.total}
      baseHref={`/org/${orgSlug}/classes/${groupId}`} query={{ q, history: history ? '1' : null }} />}
  </section>;
}

function RevokeMembershipButton({ orgSlug, membershipId, name, onSuccess }: { orgSlug: string; membershipId: string; name: string; onSuccess: () => void }) {
  const t = useT();
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  async function revoke() {
    if (submitting || !window.confirm(t('确认结束' + name + '在本班的分班记录？', 'End class membership for ' + name + '?'))) return;
    setSubmitting(true);
    setError('');
    try {
      await revokeTeachingGroupMembership(orgSlug, membershipId, operationKey.get());
      operationKey.reset();
      onSuccess();
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="org-row-action">
      <button className="work-danger" type="button" disabled={submitting} onClick={revoke}>{submitting ? t('结束中…', 'Ending…') : t('结束分班', 'End membership')}</button>
      {error && <span className="org-inline-error" role="alert">{error}</span>}
    </div>
  );
}

function isUnended(effectiveTo: string | null): boolean {
  return !effectiveTo || Date.parse(effectiveTo) > Date.now();
}
