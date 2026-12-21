'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, CircleAlert, CircleCheck, CircleX, Clock3 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { platformDisplayText, type PlatformEntity } from '@/lib/platform-types';
import { signedInstructorPledge } from '@cuberoot/shared/platform';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { platformLocalDateTime } from '@/lib/platform-commerce-fields';
import { useDialogMotion, useModalBackdrop } from '@/hooks/useModalDismiss';
import { hasApplicationDraft, PlatformInstructorApplicationForm } from './PlatformInstructorApplicationForm';
import { InstructorPuzzleTags, instructorPuzzleValues } from './PlatformInstructorSpecialties';
import { type CommonProps } from './PlatformActionTypes';
import { instructorApplicationStatus } from './PlatformRouteHelpers';
import { InstructorAdmissionIntro, INSTRUCTOR_APPLICATION_START } from './PlatformInstructorAdmission';
import { normalizeDirectoryImages } from '@/lib/teacher-directory-api';
import { CONTACT_FIELDS } from '@/lib/teacher-directory-presentation';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function valueText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function ApplicationOverview({ state, title, description, progress, children }: { state: ApplicationStatus | 'unavailable'; title: string; description?: string; progress?: ApplicationStatus; children?: ReactNode }) {
  const Icon = state === 'approved' ? CircleCheck : state === 'pending' ? Clock3 : state === 'rejected' ? CircleX : CircleAlert;
  return <section className="platform-application-overview" data-application-state={state}>
    {progress && <ApplicationProgress status={progress} />}
    <div className="platform-application-overview-copy">
      <Icon className="platform-application-state-icon" size={24} aria-hidden />
      <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    </div>
    {children && <div className="platform-application-overview-actions">{children}</div>}
  </section>;
}

export function InstructorApplicationDetails({ entity, admin = false, embedded = false, showFeedback = true }: { entity: PlatformEntity; admin?: boolean; embedded?: boolean; showFeedback?: boolean }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const data = entity.data ?? {};
  const application = record(data.application);
  const homepage=record(application.homepage), photos=normalizeDirectoryImages(homepage.images);
  const publicContacts=record(homepage.contacts);
  const list = (value: unknown) => Array.isArray(value) ? value.filter(item => typeof item === 'string').join(t('、', ', ')) : valueText(value);
  const teachingMode = application.teachingMode === 'online' ? t('线上', 'Online') : application.teachingMode === 'in_person' ? t('线下', 'In person') : application.teachingMode === 'both' ? t(admin ? '线上及线下' : '线上与线下', 'Both') : list(application.formats);
  const puzzles = admin ? [] : instructorPuzzleValues(Array.isArray(application.specialties)
    ? application.specialties.filter((item): item is string => typeof item === 'string').join('\n')
    : valueText(application.specialties), isZh);
  const publicName = valueText(application.publicName).trim();
  const publicNameEn = valueText(application.publicNameEn).trim();
  const displayName = platformDisplayText(t(publicName, publicNameEn) || publicName || publicNameEn);
  const profileText = (zh: unknown, en: unknown) => platformDisplayText(t(valueText(zh), valueText(en)) || valueText(zh) || valueText(en));
  const groups: { title: string; fields: (readonly [string, ReactNode])[] }[] = [
    { title: admin ? t('讲师公开资料', 'Public teaching profile') : t('公开资料', 'Public profile'), fields: [[t('姓名', 'Name'), displayName], [t('公开简介', 'Public biography'), profileText(homepage.descriptionZh, homepage.descriptionEn) || valueText(application.publicBio)], [t('地点','Location'),profileText(homepage.locationZh, homepage.locationEn)],[t('擅长方向','Specialties'), profileText(list(homepage.specialtiesZh), list(homepage.specialtiesEn))],[t('个人网站','Website'),valueText(homepage.website)],...CONTACT_FIELDS.map(field => [t(field.label.zh, field.label.en), valueText(publicContacts[field.key])] as const), [t('名录展示', 'Directory visibility'), application.profileDeferred === true ? t('暂不公开', 'Hidden for now'):typeof application.profileVisible === 'boolean' ? application.profileVisible ? t('公开', 'Public') : t('隐藏', 'Hidden') : '']] },
    { title: t('授课信息', 'Teaching details'), fields: [[t('所在城市', 'City'), valueText(application.city)], [t('授课方式', 'Teaching mode'), teachingMode]] },
    { title: admin ? t('教学能力', 'Teaching experience') : t('教学能力', 'Teaching background'), fields: [[admin ? t('擅长方向', 'Specialties') : t('擅长项目', 'Puzzles'), admin ? list(application.specialties)
      : puzzles.length ? <InstructorPuzzleTags values={puzzles} /> : null], [t('教学经历', 'Teaching experience'), valueText(application.experience) || valueText(application.introduction)], [admin ? t('教学成果及作品', 'Achievements and portfolio') : t('成绩与作品', 'Results & portfolio'), valueText(application.achievements)]] },
    { title: admin ? t('审核联系方式', 'Contact for review') : t('联系方式', 'Contact'), fields: [[admin ? t('联系方式', 'Contact details') : t('联系方式', 'Contact'), valueText(application.contact)]] },
  ];
  const date = (value: unknown) => {
    if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return '';
    const parsed = new Date(value);
    return admin ? platformLocalDateTime(value).replace('T', ' ') : toLocalIsoDate(parsed);
  };
  const submitted = date(data.createdAt), reviewed = date(data.decidedAt);
  if (admin) {
    const signedAt = date(application.pledgeAcceptedAt);
    const version = valueText(application.pledgeVersion);
    const signed = application.pledgeAccepted === true && signedAt && version;
    groups.push({ title: t('内容合规与原创承诺书', 'Content compliance and originality pledge'), fields: [
      [t('签署状态', 'Signature status'), signed ? t('已签署', 'Signed') : t('无签署记录', 'No signature on file')],
      [t('版本', 'Version'), signed && version],
      [t('签署时间', 'Signed at'), signed && signedAt],
    ] });
  }
  return <section className="platform-domain-content platform-application-details">
    {!embedded && <div className="platform-application-detail-head">
      <h2>{admin ? platformDisplayText(valueText(data.applicantDisplayName)) || t('未知申请人', 'Unknown applicant') : t('申请资料', 'Application details')}</h2>
      {admin && <span className="platform-status platform-application-status" data-application-state={entity.status}>{instructorApplicationStatus(entity.status ?? '', t)}</span>}
    </div>}
    <div className="platform-application-meta">
      {admin && valueText(data.wcaId) && <span>WCA ID: {valueText(data.wcaId)}</span>}
      {submitted && <span>{admin ? t('申请时间', 'Submitted') : t('提交时间', 'Submitted')} <time dateTime={String(data.createdAt)}>{submitted}</time></span>}
      {reviewed && <span>{t('处理时间', 'Reviewed')} <time dateTime={String(data.decidedAt)}>{reviewed}</time></span>}
    </div>
    <div className="platform-application-detail-groups">
      {groups.map(group => {
        const fields = group.fields.filter(([, value]) => value);
        return fields.length ? <section className="platform-application-detail-group" key={group.title}>
          <h3>{group.title}</h3>
          <dl className="platform-application-fields" data-layout={group === groups[0] ? 'paired' : 'stacked'}>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </section> : null;
      })}
    </div>
    {photos.length>0&&<section className="platform-application-detail-group"><h3>{t('公开主页照片','Public profile photos')}</h3><div className="directory-gallery">{photos.map(photo=><figure key={photo.id}><img src={photo.url} alt={t(photo.captionZh||photo.captionEn,photo.captionEn||photo.captionZh)} loading="lazy"/>{(photo.captionZh||photo.captionEn)&&<figcaption>{t(photo.captionZh||photo.captionEn,photo.captionEn||photo.captionZh)}</figcaption>}</figure>)}</div></section>}
    {showFeedback && valueText(data.decisionNote) && <section className="platform-application-detail-group"><h3>{t('审核意见', 'Review feedback')}</h3><p className="platform-application-feedback">{valueText(data.decisionNote)}</p></section>}
    {admin && <>
      <section className="platform-application-detail-group"><h3>{t('已有讲师资料', 'Existing teaching profiles')}</h3>
        {Array.isArray(data.profiles) && data.profiles.length ? data.profiles.map((raw, index) => { const profile = record(raw); return <div className="platform-application-profile" key={index}><span>{t(valueText(profile.nameZh) || valueText(profile.nameEn), valueText(profile.nameEn) || valueText(profile.nameZh))}</span><span className="platform-application-meta">{profile.isVisible === true ? t('公开设置', 'Public preference') : t('隐藏设置', 'Hidden preference')}</span></div>; }) : <p>{t('审核通过时自动建立讲师资料。', 'A teaching profile is created automatically on approval.')}</p>}
      </section>
      {Array.isArray(data.history) && data.history.length > 0 && <details className="platform-application-history"><MoreToggle as="summary">{t('历史申请', 'Previous applications')}</MoreToggle>{data.history.map((raw, index) => { const entry = record(raw); return <div className="platform-application-history-row" key={index}><div className="platform-application-meta"><span>{date(entry.createdAt)}</span><span>{instructorApplicationStatus(String(entry.status), t)}</span></div>{valueText(entry.decisionNote) && <p>{valueText(entry.decisionNote)}</p>}</div>; })}</details>}
    </>}
  </section>;
}

type ApplicationStatus = 'pending' | 'withdrawn' | 'rejected' | 'approved';

function ApplicationProgress({ status }: { status: ApplicationStatus }) {
  const t = useT();
  const current = status === 'pending' ? 1 : status === 'withdrawn' ? 0 : 2;
  const labels = [t('提交申请', 'Submitted'), t('管理员审核', 'Under review'), t('审核结果', 'Decision')];
  return <ol className="platform-application-progress" aria-label={t('申请进度', 'Application progress')} data-application-state={status}>
    {labels.map((label, index) => <li key={label} aria-current={index === current ? 'step' : undefined} data-completed={index < current}>
      <span className="platform-application-progress-mark" aria-hidden="true">
        {index < current || (status === 'approved' && index === current) ? <Check size={13} /> :
          index === current && (status === 'withdrawn' || status === 'rejected') ? <CircleX size={18} /> : null}
      </span>
      {label}
    </li>)}
  </ol>;
}

type Confirmation = 'withdraw-instructor-application' | 'archive-instructor';

function ApplicationConfirmation({ action, onClose, onConfirm, error }: {
  action: Confirmation;
  onClose: () => void;
  onConfirm: () => ReturnType<CommonProps['runAction']>;
  error?: string | null;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const titleId = useId();
  const bodyId = useId();
  const archive = action === 'archive-instructor';
  const { motionRef, close, isClosing } = useDialogMotion(onClose, { surface: true });
  const dismiss = () => { if (!inFlight.current) close(); };
  const backdrop = useModalBackdrop(dismiss, pending || isClosing);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="platform-application-confirm-dialog" data-site-surface="dialog"
    aria-labelledby={titleId} aria-describedby={bodyId} {...backdrop}
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="platform-application-confirm-body" ref={motionRef}>
      <h2 id={titleId}>{archive ? t('退出讲师身份？', 'Deactivate instructor account?') : t('撤回本次申请？', 'Withdraw this application?')}</h2>
      {archive ? <ul id={bodyId}>
        <li>{t('关闭讲师工作台权限，并隐藏公开讲师主页', 'Revokes studio access and hides your public profile')}</li>
        <li>{t('所授课程和视频停止公开展示，原有学习权益和历史记录保留', 'Your courses and videos leave public listings. Existing learner access and records are retained.')}</li>
        <li>{t('如有未结算收益请先处理；再次加入需重新审核', 'Settle pending earnings first; rejoining requires review')}</li>
      </ul> : <p id={bodyId}>{t('撤回后已填写的资料会保留，可随时修改并重新提交。', 'Your entered details will be kept so you can edit and submit again anytime.')}</p>}
      {attempted && error && <p className="platform-application-field-error" role="alert">{error}</p>}
      <div className="platform-application-confirm-actions">
        <button type="button" className="platform-button" autoFocus disabled={pending || isClosing} onClick={dismiss}>{t('取消', 'Cancel')}</button>
        <button type="button" className="platform-button platform-button-primary platform-application-destructive" disabled={pending || isClosing} onClick={async () => {
          if (inFlight.current || isClosing) return;
          inFlight.current = true;
          setPending(true);
          setAttempted(true);
          try { if (await onConfirm()) onClose(); }
          finally { inFlight.current = false; setPending(false); }
        }}>{pending ? t('处理中…', 'Working…') : archive ? t('确认退出', 'Deactivate') : t('确认撤回', 'Withdraw')}</button>
      </div>
    </div>
  </dialog>;
}

export function PlatformInstructorApplication(props: CommonProps) {
  const { entity, definition, runAction, busy, applicationRefreshing, applicationActionError } = props;
  const t = useT();
  const isZh = useLang() === 'zh';
  const user = useAuthUser();
  const owner = useOwnerKey();
  const router = useEntryRouter();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const editing = definition.id === 'teacher-apply-start';
  const data = entity?.data ?? {};
  const status = entity?.status;
  const role = data.instructorStatus;
  const formEntity = useMemo(() => {
    const accountName = valueText(user?.name).trim();
    const entries = Array.isArray(entity?.data?.directoryProfiles) ? entity.data.directoryProfiles.map(record) : [];
    const existing = entries.length === 1 ? entries[0] : {};
    const previous = record(entity?.data?.application);
    const defaultName = entries.length === 0 && !Object.keys(previous).length && !/^\d+$/.test(accountName) ? accountName : '';
    const hasEnglishPuzzles = Array.isArray(existing.specialtiesEn)
      && existing.specialtiesEn.some(tag => typeof tag === 'string' && tag.trim());
    const fields = {
      publicName: valueText(existing.nameZh) || t(valueText(existing.nameEn) || defaultName, ''),
      publicNameEn: valueText(existing.nameEn) || t('', defaultName),
      city: (!isZh && valueText(existing.locationEn).trim()) || valueText(existing.locationZh),
      specialties: !isZh && hasEnglishPuzzles ? existing.specialtiesEn : existing.specialtiesZh,
      teachingMode: existing.teachingMode,
      ...previous,
    };
    if (!isZh && fields.publicName === fields.publicNameEn) fields.publicName = '';
    return { ...entity, id: entity?.id ?? 'application', title: entity?.title ?? '', data: fields };
  }, [entity, isZh, t, user?.name]);

  const refresh = <button type="button" className="platform-button" disabled={Boolean(busy) || applicationRefreshing} onClick={props.onSaved}>
    {applicationRefreshing ? t('刷新中…', 'Refreshing…') : t('刷新状态', 'Refresh status')}
  </button>;
  const dialog = confirmation && <ApplicationConfirmation action={confirmation} onClose={() => setConfirmation(null)} error={applicationActionError}
    onConfirm={() => runAction(confirmation, confirmation === 'withdraw-instructor-application' ? entity?.id : undefined)} />;
  const changeApplication = (label: string) => <AppLink className="platform-button platform-button-primary" href={INSTRUCTOR_APPLICATION_START} prefetch={false}>{label}<ArrowRight aria-hidden /></AppLink>;

  if (role === 'suspended') return <div className="platform-application-flow platform-application-status-page">
    <ApplicationOverview state="unavailable" title={t('讲师权限已暂停', 'Instructor access suspended')} description={t('如有疑问，请联系管理员协助处理。', 'Contact an administrator for assistance.')} />
  </div>;
  if (role === 'active') return <div className="platform-application-flow platform-application-status-page">
    <ApplicationOverview state="approved" progress="approved" title={t('已成为讲师', 'You are an instructor')} description={t('可在课程管理中直接发布课程、视频或图文课时，也可先保存草稿。', 'Publish courses, videos and written lessons directly from the studio, or save a draft.')}>
      <AppLink className="platform-button platform-button-primary" href="/platform/instructor/courses" prefetch={false}>{t('管理课程', 'Manage courses')}<ArrowRight aria-hidden /></AppLink>
      <AppLink className="platform-text-button" href="/platform/instructor" prefetch={false}>{t('进入讲师工作台', 'Open instructor studio')}</AppLink>
      <AppLink className="platform-button" href="/platform/instructor/videos/new" prefetch={false}>{t('发布视频', 'Publish video')}</AppLink>
      <AppLink className="platform-text-button" href="/platform/instructor/profile" prefetch={false}>{t('编辑公开主页', 'Edit public profile')}</AppLink>
    </ApplicationOverview>
    <p className="platform-application-private-note">{t('审核时填写的联系方式不会公开。如需关联已有公开主页，请在讲师工作台的个人主页中确认。', 'Review contact details are never published. Confirm any existing public profile in Instructor Studio.')}</p>
    {data.teacherEntryId != null && <p className="platform-application-private-note">{data.profileVisible === true
      ? t('已在讲师名录公开展示', 'Visible in the teacher directory') : t('当前资料已隐藏', 'Profile is hidden')}</p>}
    {entity && status && <details className="platform-application-history"><MoreToggle as="summary">{t('查看原申请资料', 'View original application')}</MoreToggle><InstructorApplicationDetails entity={entity} embedded /></details>}
    <button type="button" className="platform-text-button platform-application-exit" disabled={Boolean(busy) || applicationRefreshing}
      onClick={() => setConfirmation('archive-instructor')}>{t('退出讲师身份', 'Deactivate instructor account')}</button>
    {dialog}
    {!confirmation && applicationActionError && <p className="platform-application-field-error" role="alert">{applicationActionError}</p>}
  </div>;
  if (entity && status === 'pending') return <div className="platform-application-flow platform-application-status-page">
    <ApplicationOverview state="pending" progress="pending" title={t('申请审核中', 'Application under review')} description={signedInstructorPledge(data.application)
      ? t('审核结果会发到站内消息。修改资料前请先撤回申请。', 'Check your inbox for the decision. To edit your details, withdraw the application first.')
      : t('请撤回申请，签署新版承诺书后重新提交。', 'Withdraw this application and resubmit it after signing the current pledge.')}>
      {refresh}
      <button type="button" className="platform-text-button" disabled={Boolean(busy) || applicationRefreshing} onClick={() => setConfirmation('withdraw-instructor-application')}>{t('撤回申请', 'Withdraw application')}</button>
    </ApplicationOverview>
    <InstructorApplicationDetails entity={entity} />
    {dialog}
    {!confirmation && applicationActionError && <p className="platform-application-field-error" role="alert">{applicationActionError}</p>}
  </div>;

  if (entity && !editing && (status === 'withdrawn' || status === 'rejected')) {
    const withdrawn = status === 'withdrawn';
    return <div className="platform-application-flow platform-application-status-page">
      <ApplicationOverview state={status} progress={status} title={withdrawn ? t('申请已撤回', 'Application withdrawn') : t('申请未通过', 'Application not approved')}
        description={withdrawn ? t('已填写的资料已保留，修改后可重新提交。', 'Your details are saved. You can edit and submit again.')
          : valueText(data.decisionNote).trim() || t('请根据需要补充资料后重新申请。', 'Update your details and apply again if needed.')}>
        {changeApplication(t('修改并重新申请', 'Edit and reapply'))}
      </ApplicationOverview>
      <InstructorApplicationDetails entity={entity} showFeedback={false} />
    </div>;
  }
  if (entity && !editing && (role === 'archived' || (status === 'approved' && role === null))) return <div className="platform-application-flow platform-application-status-page">
    <ApplicationOverview state="unavailable" title={t('讲师身份已停用', 'Instructor access deactivated')} description={t('如需恢复讲师权限，可更新资料后重新申请。', 'Update your details and reapply to restore instructor access.')}>
      {changeApplication(t('重新申请', 'Apply again'))}
    </ApplicationOverview>
    {status && <InstructorApplicationDetails entity={entity} showFeedback={false} />}
  </div>;
  if (entity && (status === 'approved' && role !== 'archived' && role !== null || status && !['pending', 'withdrawn', 'rejected', 'approved'].includes(status))) {
    return <div className="platform-application-flow platform-application-status-page">
      <ApplicationOverview state="unavailable" title={t('暂未获取到讲师状态', 'Could not confirm instructor status')}
        description={t('请刷新重试，如仍异常请联系管理员。', 'Refresh to try again, or contact an administrator.')}>{refresh}</ApplicationOverview>
    </div>;
  }
  if (!editing) return <InstructorAdmissionIntro signedIn resume={hasApplicationDraft(owner)} />;
  const accountName = valueText(user?.name).trim();
  return <PlatformInstructorApplicationForm key={owner} entity={formEntity} returning={Boolean(status || role === 'archived')}
    feedback={status === 'rejected' ? valueText(data.decisionNote).trim() : undefined}
    name={/^\d+$/.test(accountName) ? undefined : accountName} wcaId={user?.wcaId}
    busy={Boolean(busy)} runAction={runAction} onSubmitted={() => router.replace(t('/zh/platform/teachers/apply', '/platform/teachers/apply'))}
    actionError={applicationActionError} />;
}

export function PlatformInstructorReview({ entity, params, busy, runAction }: CommonProps) {
  const t = useT();
  const [note, setNote] = useState('');
  const [validation, setValidation] = useState<'profile' | 'note' | ''>('');
  const profileId = useId();
  const [decisionPending, setDecisionPending] = useState<'approved' | 'rejected' | null>(null);
  const [selectedProfile, setSelectedProfile] = useState('');
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const errorId = useId();
  useEffect(() => {setSelectedProfile('');setNote('');setValidation('');},[entity?.id]);
  if (!entity) return null;
  if (entity.status !== 'pending') return <div className="platform-write-actions"><AppLink href="/platform/admin/teacher-applications" className="platform-button" prefetch={false}>{t('返回申请列表', 'Back to applications')}</AppLink>{typeof entity.data?.approvedInstructorId === 'string' && <AppLink href={`/platform/admin/teachers/${encodeURIComponent(entity.data.approvedInstructorId)}`} className="platform-button" prefetch={false}>{t('查看讲师资料', 'View instructor')}</AppLink>}</div>;
  const signed = signedInstructorPledge(entity.data?.application);
  const profiles = Array.isArray(entity.data?.profiles) ? entity.data.profiles.map(record) : [];
  const chooseProfile = entity.data?.currentTeacherEntryId == null && (profiles.length > 1 || profiles.some(profile => profile.owned === false));
  const options = profiles.map(profile => {
    const name = t(valueText(profile.nameZh) || valueText(profile.nameEn), valueText(profile.nameEn) || valueText(profile.nameZh));
    return { value: String(profile.id), label: `${platformDisplayText(name)} #${profile.id}` };
  });
  const selected = options.find(option => option.value === selectedProfile);
  const decide = async (decision: 'approved' | 'rejected') => {
    if (decision === 'approved' && !signed) return;
    if (decision === 'rejected' && !note.trim()) { setValidation('note'); noteRef.current?.focus(); return; }
    if (decision === 'approved' && chooseProfile && !selectedProfile) { setValidation('profile'); document.getElementById(profileId)?.focus(); return; }
    setValidation('');
    const applicant = platformDisplayText(valueText(entity.data?.applicantDisplayName) || entity.title);
    const association = selected ? t(`将关联讲师资料「${selected.label}」。`, `This links the teaching profile “${selected.label}”.`) : '';
    const confirmation = decision === 'approved'
      ? t(`确认通过「${applicant}」的申请并开通讲师权限？${association}`, `Approve “${applicant}” and grant instructor access? ${association}`)
      : t(`确认拒绝「${applicant}」的申请？申请人将看到你的审核意见。`, `Reject “${applicant}”? The applicant will see your feedback.`);
    if (!window.confirm(confirmation)) return;
    setDecisionPending(decision);
    try { await runAction('admin-review', params.id, { decision, note: note.trim(), ...(chooseProfile && selectedProfile ? { teacherEntryId: Number(selectedProfile) } : {}) }); }
    finally { setDecisionPending(null); }
  };
  return <section className="platform-domain-form platform-application-review">
    <h2>{t('审核决定', 'Review decision')}</h2>
    {!signed && <p>{t('申请人需签署当前版本的承诺书后重新提交。', 'The applicant must sign the current pledge and resubmit.')}</p>}
    {chooseProfile && <div className="platform-application-note">
      <span>{t('确认历史讲师资料归属', 'Confirm legacy teaching profile')}</span>
      <CompactSelect id={profileId} showArrow keyboardListNavigation
        label={selected?.label ?? t('选择资料', 'Select profile')} ariaLabel={t('选择历史讲师资料', 'Select legacy teaching profile')}
        valueText={selected?.label} value={selectedProfile} items={options}
        onChange={value => { setSelectedProfile(value); if (validation === 'profile') setValidation(''); }} />
      {validation === 'profile' && <p className="platform-form-error" role="alert">
        {t('请先确认要关联的历史讲师资料。', 'Confirm the legacy teaching profile first.')}
      </p>}
    </div>}
    <label className="platform-application-note">
      <span>{t('审核意见（拒绝时必填）', 'Review feedback (required for rejection)')}</span>
      <textarea autoComplete="off" ref={noteRef} className="platform-field-control platform-field-textarea" rows={3}
        placeholder={t('告诉申请人需要补充或修改哪些资料', 'Explain what the applicant should add or change')}
        maxLength={10000} value={note} aria-invalid={validation === 'note'} aria-describedby={validation === 'note' ? errorId : undefined}
        onChange={event => { setNote(event.target.value); if (validation === 'note') setValidation(''); }} />
    </label>
    {validation === 'note' && <p id={errorId} className="platform-form-error" role="alert">
      {t('请填写拒绝原因。', 'Enter a reason for rejection.')}
    </p>}
    <div className="platform-write-actions platform-form-actions">
      <button className="platform-button platform-application-review-action" type="button" disabled={Boolean(busy || decisionPending)} onClick={() => void decide('rejected')}>{decisionPending === 'rejected' ? t('正在拒绝…', 'Rejecting…') : t('拒绝申请', 'Reject application')}</button>
      <button className="platform-button platform-button-primary platform-application-review-action" type="button" disabled={!signed || Boolean(busy || decisionPending)} onClick={() => void decide('approved')}>{decisionPending === 'approved' ? t('正在通过…', 'Approving…') : t('通过申请', 'Approve application')}</button>
    </div>
  </section>;
}
