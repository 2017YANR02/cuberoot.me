'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { hasTeachingPermission, type TeachingOrganizationRole } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import { BookOpen, CalendarDays, UserRound } from '@app-foundation/icons/lucide';
import { PlatformOrganizationContext } from '@/lib/platform-navigation-context';
import { OrgGlyph } from '@/components/platform/OrgGlyph';
import SettingsDialog from '@/components/SettingsDialog';
import AppLink from '@/components/AppLink';
import { createTeachingGroupMembership, getTeachingStudent, type TeachingStudent } from '@/lib/teaching-saas-api';
import OrgWorkspace from '../../../_components/OrgWorkspace';
import '../../../_components/org-creation.css';
import TeacherAssignmentManager from '../../../_components/TeacherAssignmentManager';
import StudentAccountBindingManager from '../../../_components/StudentAccountBindingManager';
import { ClassField, useClassOptions } from '../../../_components/TeachingPlacement';
import { entityStatusLabel, MutationMessage, teachingErrorMessage, useOperationKey } from '../../../_components/OrgUi';

export default function OrganizationStudentDetailPage() {
  const params = useParams<{ orgSlug: string; studentId: string }>();
  return <OrgWorkspace orgSlug={params.orgSlug}>{(organization) => <StudentDetail key={params.studentId} orgSlug={params.orgSlug} studentId={params.studentId} role={organization.role} writable={organization.status === 'active'} />}</OrgWorkspace>;
}

function AssignClass({ orgSlug, studentId, onAssigned }: {
  orgSlug: string; studentId: string; onAssigned: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [groupId, setGroupId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const options = useClassOptions(orgSlug, open);
  const operation = useOperationKey();
  const valid = options.active.some(group => group.id === groupId);

  const label = t('加入班级', 'Add to class');
  const empty = !options.active.length && !!options.groups.items && !!options.campuses.items;
  return <>
    <button type="button" className="btn-secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
    {open && <SettingsDialog label={label} heading panelClassName="org-creation-panel"
      dismissDisabled={saving} onClose={() => { setOpen(false); setGroupId(''); setError(''); }}>
      {close => empty ? <>
        <p className="org-help">{t('暂无可加入的班级。你仍可直接为学员安排课次。', 'No classes are available. You can still schedule this student directly.')}</p>
        <div className="org-form-actions">
          <button type="button" className="btn-secondary" onClick={close}>{t('关闭', 'Close')}</button>
          <AppLink className="btn-primary" href={`/org/${orgSlug}/classes?create=1`} prefetch={false}>
            {t('新建班级', 'Create class')}
          </AppLink>
        </div>
      </> : <form className="org-form" onSubmit={async event => {
          event.preventDefault();
          if (!valid || saving) return;
          setSaving(true);
          setError('');
          try {
            await createTeachingGroupMembership(orgSlug, groupId, { studentId }, operation.get(groupId));
            onAssigned();
          } catch (reason) {
            setError(teachingErrorMessage(reason, t));
            setSaving(false);
          }
        }}>
          <fieldset disabled={saving}>
            <ClassField options={options} value={groupId} onChange={id => { setGroupId(id); setError(''); }}
              optionalLabel={t('选择班级', 'Select a class')} />
            <MutationMessage message={error} error />
            <div className="org-form-actions">
              <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>
              <button type="submit" className="btn-primary" disabled={!valid}>{t('确认加入', 'Confirm')}</button>
            </div>
          </fieldset>
        </form>}
    </SettingsDialog>}
  </>;
}

function StudentDetail({ orgSlug, studentId, role, writable }: { orgSlug: string; studentId: string; role: TeachingOrganizationRole; writable: boolean }) {
  const t = useT();
  const hosted = useContext(PlatformOrganizationContext);
  const [revision, setRevision] = useState(0);
  const [student, setStudent] = useState<TeachingStudent | null>(null);
  const [error, setError] = useState('');
  const canReadAssignments = hasTeachingPermission(role, 'assignment:manage');
  const canManageStudent = hasTeachingPermission(role, 'student:manage');
  const canReadPackages = hasTeachingPermission(role, 'package:read');
  const canReadConversations = hasTeachingPermission(role, 'conversation:read');

  useEffect(() => {
    let cancelled = false;
    void getTeachingStudent(orgSlug, studentId).then((value) => {
      if (!cancelled) setStudent(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [orgSlug, studentId, t, revision]);

  if (error) return <MutationMessage message={error} error />;
  if (!student) return <ClientLoadStatus label={{ zh: '正在加载学员…', en: 'Loading student…' }} />;

  const canSchedule = writable && student.status === 'active' && hasTeachingPermission(role, 'session:create');
  const canAssign = writable && student.status === 'active' && hasTeachingPermission(role, 'training:assignment:manage');
  const canJoin = writable && student.status === 'active' && hasTeachingPermission(role, 'group:manage');
  return (
    <div className="org-student-profile">
      <header className="org-list-heading">
        <div className="student-identity">
          {hosted ? <OrgGlyph name="students" size={28} /> : <UserRound size={28} aria-hidden />}
          <div>
            {hosted ? <h1 className="org-section-title">{student.displayName}</h1> : <h2>{student.displayName}</h2>}
            {student.externalRef && <p className="org-lead">{student.externalRef}</p>}
            {student.status !== 'active' && <p className="org-lead">{entityStatusLabel(student.status, t)}</p>}
          </div>
        </div>
        {(canSchedule || canAssign || canReadPackages || canReadConversations) && (
          <div className="org-row-action">
            {canSchedule && <AppLink className="btn-primary" href={`/org/${orgSlug}/sessions?studentId=${student.id}&create=1`} prefetch={false}>
              <CalendarDays size={17} aria-hidden />{t('安排课次', 'Schedule lesson')}
            </AppLink>}
            {canAssign && <AppLink className={canSchedule ? 'btn-secondary' : 'btn-primary'}
              href={`/org/${orgSlug}/training?create=1&studentId=${encodeURIComponent(student.id)}`} prefetch={false}>
              {t('布置任务', 'Assign task')}
            </AppLink>}
            {canReadPackages && <AppLink className="btn-secondary" href={`/org/${orgSlug}/students/${studentId}/packages`} prefetch={false}>{hosted ? t('课包与明细', 'Packages and history') : t('课包与流水', 'Packages and ledger')}</AppLink>}
            {canReadConversations && <AppLink className="btn-secondary" href={`/org/${orgSlug}/students/${studentId}/messages`} prefetch={false}>{t('家校沟通', 'Messages')}</AppLink>}
          </div>
        )}
      </header>
      <section className="student-profile-row">
        <div className="student-profile-summary">
          {hosted ? <OrgGlyph name="classes" /> : <BookOpen size={20} aria-hidden />}
          <div>
            <h2>{t('当前班级', 'Current classes')}</h2>
            {!student.groups?.length && <p>{canJoin ? t('未分班，可直接排课', 'No class assigned. You can schedule directly.')
              : t('暂无可见班级', 'No visible classes')}</p>}
          </div>
        </div>
        {!student.groups?.length ? canJoin &&
          <AssignClass orgSlug={orgSlug} studentId={studentId} onAssigned={() => { setStudent(null); setRevision(n => n + 1); }} /> :
          <div className="org-list">{student.groups.map(item => {
            const schedule = `/org/${orgSlug}/sessions?groupId=${encodeURIComponent(item.groupId)}`;
            return <div className="org-row" key={item.groupId}>
              <AppLink className="org-row-main org-row-link" href={`/org/${orgSlug}/classes/${item.groupId}`} prefetch={false}>
                <div className="org-row-title">{item.groupName}</div>
                {item.campusName && <div className="org-row-meta">{item.campusName}</div>}
              </AppLink>
              {hasTeachingPermission(role, 'session:read') && <div className="org-row-action">
                <AppLink className="btn-secondary" href={schedule} prefetch={false}>{t('班级课表', 'Class schedule')}</AppLink>
                {canSchedule && (item.campusId || item.campusOptional) && <AppLink className="btn-secondary" href={schedule + '&create=1'} prefetch={false}>
                  {t('班级排课', 'Schedule class')}
                </AppLink>}
              </div>}
            </div>;
          })}</div>}
      </section>
      {canManageStudent ? <StudentAccountBindingManager writable={writable && student.status === 'active'} orgSlug={orgSlug} studentId={studentId} linked={student.accountUserId !== null} />
        : <p className="org-lead">{student.accountUserId !== null ? t('已绑定学习账号', 'Learning account linked') : t('尚未绑定学习账号', 'No learning account linked')}</p>}
      {canReadAssignments && <TeacherAssignmentManager orgSlug={orgSlug} studentId={studentId} allowRevoke={writable} />}
    </div>
  );
}
