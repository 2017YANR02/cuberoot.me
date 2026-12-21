'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useState, type FormEvent } from 'react';
import { MapPin } from '@app-foundation/icons/lucide';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import AppLink from '@/components/AppLink';
import { createTeachingCampus, listTeachingCampuses, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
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
  schoolZoneLabel,
} from '../../_components/OrgUi';

const PAGE_SIZE = 25;

export default function OrganizationCampusesPage() {
  const params = useParams<{ orgSlug: string }>();
  const orgSlug = params.orgSlug;
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return <OrgWorkspace orgSlug={orgSlug}>{(organization) => <CampusesContent orgSlug={orgSlug} page={page} organization={organization} />}</OrgWorkspace>;
}

function CampusesContent({ orgSlug, page, organization }: {
  orgSlug: string;
  page: number;
  organization: TeachingOrganizationAccess;
}) {
  const t = useT();
  const canManage = organization.status === 'active' && hasTeachingPermission(organization.role, 'campus:manage');
  const creation = useOrgCreation(canManage, t('新增校区', 'Add campus'));
  const loader = useCallback(() => listTeachingCampuses(orgSlug, page, PAGE_SIZE), [orgSlug, page]);
  const campuses = useTeachingPage(loader);
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!creation.visible || submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setSubmitting(true);
    setMessage('');
    setMutationError('');
    try {
      await createTeachingCampus(orgSlug, {
        name: String(data.get('name') ?? '').trim(),
        code: String(data.get('code') ?? '').trim().toLowerCase() || null,
        timezone: String(data.get('timezone') ?? '').trim() || null,
      }, operationKey.get());
      form.reset();
      operationKey.reset();
      campuses.reload();
      setMessage(t('校区已创建。', 'Campus created.'));
      creation.close();
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <OrgListHeading creation={creation} title={t('校区管理', 'Campuses')} legacyTitle={t('校区', 'Campuses')}
        lead={t('校区时区留空时继承机构时区。', 'A campus inherits the organization time zone when left blank.')}
        message={message} />

      {campuses.loading ? <ClientLoadStatus /> : campuses.error ? (
        <MutationMessage message={campuses.error} error retry={campuses.reload} />
      ) : !campuses.result?.items.length ? (
        creation.platform ? <OrgEmpty icon="campuses"
          title={canManage ? t('还没有校区', 'No campuses yet') : t('暂无可见校区', 'No campuses to show')}
          detail={canManage ? t('输入校区名称即可创建。时区留空时沿用机构时区。', 'Enter a campus name. Leave the time zone blank to use the organization’s time zone.') : undefined}
        /> :
        <p className="org-empty">{t('还没有可见的校区。', 'No campuses are visible yet.')}</p>
      ) : (
        <div className={creation.platform ? 'org-list org-directory-list' : 'org-list'}>
          {campuses.result.items.map((campus) => (
            <div className="org-row" key={campus.id}>
              {creation.platform && <MapPin className="org-directory-icon" size={20} aria-hidden />}
              <div className="org-row-main">
                <div className="org-row-title">{campus.name}</div>
                <div className="org-row-meta">{[campus.code, campus.timezone ? schoolZoneLabel(campus.timezone, t) : t('沿用机构时区', 'School time zone')].filter(Boolean).join(' / ')}</div>
              </div>
              <div className="org-row-action">
                <span className="org-status">{entityStatusLabel(campus.status, t)}</span>
                {hasTeachingPermission(organization.role, 'group:read') &&
                  <AppLink className="btn-secondary" href={`/org/${orgSlug}/classes?campusId=${encodeURIComponent(campus.id)}`} prefetch={false}>
                    {t('查看班级', 'View classes')}
                  </AppLink>}
                {campus.status === 'active' && organization.status === 'active' && hasTeachingPermission(organization.role, 'group:manage') &&
                  <AppLink className="btn-secondary" href={`/org/${orgSlug}/classes?create=1&campusId=${encodeURIComponent(campus.id)}`} prefetch={false}>
                    {t('新建班级', 'Create class')}
                  </AppLink>}
              </div>
            </div>
          ))}
        </div>
      )}
      {campuses.result && <TeachingPagination page={campuses.result.page} pageSize={campuses.result.pageSize} total={campuses.result.total} baseHref={`/org/${orgSlug}/campuses`} />}

      <OrgCreationForm creation={creation} submitting={submitting} onSubmit={submit}
        legacyTitle={t('新建校区', 'Create campus')}
        submitLabel={t('新建校区', 'Create campus')}
        onChange={() => { operationKey.reset(); setMessage(''); }}
        onCancel={() => { operationKey.reset(); setMutationError(''); }}
        error={mutationError} message={message}>
        <label>{t('校区名称', 'Campus name')}<input autoComplete="off" className="org-form-control" name="name" required maxLength={160} /></label>
        {creation.platform ? <OrgCodeField label={t('校区代码（可选）', 'Campus code (optional)')} /> :
          <label>{t('校区代码（可选）', 'Campus code (optional)')}<input autoComplete="off" className="org-form-control" name="code" maxLength={64} pattern="[a-z0-9][a-z0-9_\-]{0,63}" autoCapitalize="none" /></label>}
        <label className="org-field-wide">{t('时区（可选）', 'Time zone (optional)')}<input autoComplete="off" className="org-form-control" name="timezone" maxLength={64} placeholder={organization.timezone} autoCapitalize="none" /></label>
      </OrgCreationForm>
    </>
  );
}
