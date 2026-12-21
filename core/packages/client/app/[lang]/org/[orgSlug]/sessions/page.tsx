'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import ScheduleLesson from './ScheduleLesson';
import { optionName, useClassOptions } from '../../_components/TeachingPlacement';
import './schedule.css';
import { useScheduleRefresh } from '@/components/teaching/useScheduleRefresh';
import { useT } from '@/hooks/useT';
import {
  listTeachingSessions,
  type TeachingOrganizationAccess,
} from '@/lib/teaching-saas-api';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import { OrgScheduleDate } from '../../_components/OrgScheduleDate';
import OrgSessionRow from '../../_components/OrgSessionRow';
import {
  MutationMessage,
  TeachingPagination,
  useTeachingPage,
} from '../../_components/OrgUi';

const PAGE_SIZE = 25;
export default function OrganizationSessionsPage() {
  const params = useParams<{ orgSlug: string }>();
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => <SessionsContent key={params.orgSlug} orgSlug={params.orgSlug} organization={organization} />}
    </OrgWorkspace>
  );
}

function SessionsContent({ orgSlug, organization }: { orgSlug: string; organization: TeachingOrganizationAccess }) {
  const { role, timezone } = organization;
  const t = useT();
  const canCreate = organization.status === 'active' && hasTeachingPermission(role, 'session:create');
  const creation = useOrgCreation(canCreate, t('安排课次', 'Schedule lesson'));
  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1), date: parseAsString.withDefault(''),
    groupId: parseAsString.withDefault(''), studentId: parseAsString.withDefault(''),
  });
  const options = useClassOptions(orgSlug, hasTeachingPermission(role, 'group:read'));
  const { groups, campuses } = options;
  const campusNames = new Map(campuses.items?.map((item, _, all) => [item.id, optionName(item, all)]));
  const { groupId } = query;
  const selectedGroup = groups.items?.find(group => group.id === groupId);
  const page = Math.max(1, query.page);
  const date = isValidIsoDate(query.date) ? query.date : '';
  const refresh = useScheduleRefresh(orgSlug, !creation.platform || !creation.visible);
  const loader = useCallback(() => listTeachingSessions(orgSlug, page, PAGE_SIZE, date || undefined, groupId || undefined),
    [orgSlug, page, date, groupId, refresh]);
  const sessions = useTeachingPage(loader);
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);

  return (
    <>
      <OrgListHeading creation={creation} title={t('课次与排课', 'Schedule')} legacyTitle={t('课次', 'Lessons')}
        lead={t('按机构时间查看课表。老师和助教只能查看安排给自己的课。', 'The schedule uses school time. Teachers and assistants only see their own lessons.')}
        message={message} />
      {!creation.platform && <MutationMessage message={message} />}
      <OrgScheduleDate date={date} timezone={timezone}
        onChange={next => { void setQuery({ date: next || null, page: 1 }); }}>
        {(!!groups.items?.length || !!groupId) && <select className="org-form-control" aria-label={t('按班级筛选', 'Filter by class')}
          value={groupId} onChange={e => void setQuery({ groupId: e.target.value || null, page: 1 })}>
          <option value="">{t('全部课次', 'All lessons')}</option>
          {groupId && !selectedGroup && <option value={groupId}>{groups.loading ? t('加载中…', 'Loading…') : t('所选班级', 'Selected class')}</option>}
          {groups.items?.map((group, _, all) => <option key={group.id} value={group.id}>
            {group.campusId && campusNames.has(group.campusId) && campusNames.get(group.campusId) + ' / '}
            {optionName(group, all)}{group.status === 'archived' && t('（已归档）', ' (archived)')}
          </option>)}
        </select>}
      </OrgScheduleDate>
      {groups.error && <MutationMessage message={groups.error} error retry={groups.reload} />}

      {sessions.loading ? <ClientLoadStatus /> : sessions.error ? (
        <MutationMessage message={sessions.error} error retry={sessions.reload} />
      ) : !sessions.result?.items.length ? (
        creation.platform ? <OrgEmpty icon="sessions"
          title={date ? t('当天暂无课次', 'No lessons to show on this date')
            : groupId ? t('该班级暂无课次', 'No lessons to show for this class')
            : canCreate ? t('还没有排课', 'No lessons scheduled yet') : t('暂无可见课次', 'No lessons to show')}
          detail={date || groupId ? undefined : canCreate
            ? t('可以为单个学员排课，也可以选择整个班级。', 'Schedule a lesson for an individual student or a whole class.')
            : t('请联系排课负责人确认课表。', 'Check with your scheduler to confirm your lessons.')}
          onReset={date || groupId ? () => void setQuery({ date: null, groupId: null, page: 1 }) : undefined}
        /> :
        <p className="org-empty">{date ? t('当天没有可见课次。', 'No visible lessons on this date.')
          : groupId ? t('这个班级暂无可见课次。', 'No visible lessons for this class.')
          : canCreate ? t('还没排课。可直接选择学员，也可按班级排课。', 'No lessons yet. Schedule individual students or a class.')
          : t('还没有安排给你的课，请联系排课负责人。', 'No lessons assigned. Check with your scheduler.')}</p>
      ) : (
        <div className="org-schedule-list">
          {sessions.result.items.map((session, _, all) => <OrgSessionRow orgSlug={orgSlug} key={session.id}
            session={session} timezone={timezone} date={date}
            campusName={campusNames.get(groups.items?.find(item => item.id === session.groupId)?.campusId ?? '')}
            showGroupId={groups.items?.some(group => group.id !== session.groupId && group.name === session.groupName)
              || all.some(other => other.groupId !== session.groupId && other.groupName === session.groupName)} />)}
        </div>
      )}
      {!sessions.loading && !sessions.error && sessions.result && <TeachingPagination page={sessions.result.page}
        pageSize={sessions.result.pageSize} total={sessions.result.total} baseHref={`/org/${orgSlug}/sessions`} query={{ date, groupId }} />}

      {creation.visible && <ScheduleLesson key={`${revision}:${query.studentId}`} creation={creation} orgSlug={orgSlug} organization={organization}
        supportsGroupScheduling={sessions.result?.supportsGroupScheduling ?? (sessions.error ? false : undefined)}
        options={options} initialGroup={query.studentId ? '' : groupId} initialStudent={query.studentId} date={date}
        onCancel={() => { if (query.studentId) void setQuery({ studentId: null }); }}
        onCreated={(day, text, scheduledGroup) => {
          setMessage(text);
          setRevision(n => n + 1);
          creation.close();
          if (date === day && groupId === scheduledGroup && page === 1) sessions.reload();
          void setQuery({ date: day, page: 1, groupId: scheduledGroup, studentId: null });
        }} />}
    </>
  );
}
