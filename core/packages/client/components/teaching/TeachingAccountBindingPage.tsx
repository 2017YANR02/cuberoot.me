'use client';

import { useEffect, useRef, useState } from 'react';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { CircleCheck } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { UserIdLabel } from '@/components/UserIdLabel';
import { useT } from '@/hooks/useT';
import { subscribeToHashChanges } from '@/hooks/useHashHighlight';
import { getSessionToken, useAuthUser, type WcaUser } from '@/lib/auth-store';
import { replaceHash } from '@/lib/url_hash';
import {
  TeachingApiError,
  consumeTeachingGuardianAccountBinding,
  consumeTeachingStudentAccountBinding,
  previewTeachingGuardianAccountBinding,
  previewTeachingStudentAccountBinding,
  previewTeachingGroupInvite,
  joinTeachingGroup,
} from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, useOperationKey } from './TeachingUi';
import { useTeachingContinuation } from './useTeachingSession';
import './TeachingAccountBindingPage.css';

interface Props {
  kind: 'student' | 'guardian' | 'class';
}

interface BindingResult {
  organizationName: string;
  studentDisplayName: string;
  relationship?: string;
  campusName?: string | null;
  groupName?: string;
}

interface BindingPreview extends BindingResult {
  expiresAt: string;
  alreadyJoined?: boolean;
  newProfile?: boolean;
}

function readInvitation(kind: Props['kind']) {
  const hash = window.location.hash;
  const params = new URLSearchParams(hash.slice(1));
  const inviteId = params.get('invite');
  if (inviteId !== null) {
    if (kind !== 'student' || params.has('token') || params.getAll('invite').length !== 1 ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(inviteId)) return null;
    return { hash, token: '', inviteId };
  }
  const token = params.get('token');
  if (!token || params.getAll('token').length !== 1 || (kind === 'class' && !/^[A-Za-z0-9_-]{43}$/.test(token))) return null;
  return { hash, token, inviteId: null };
}

function CancelLink() {
  const t = useT();
  return <AppLink className="btn-secondary" href="/learn" replace prefetch={false} onNavigate={() => replaceHash('')}>
    {t('取消', 'Cancel')}
  </AppLink>;
}

export default function TeachingAccountBindingPage({ kind }: Props) {
  const user = useAuthUser();
  // The account that confirms a link must be the one that previewed it.
  return <Invitation key={`${kind}:${user?.uid ?? user?.wcaId ?? 'guest'}`} user={user} kind={kind} />;
}

function Invitation({ kind, user }: Props & { user: WcaUser | null }) {
  const t = useT();
  const [invitation, setInvitation] = useState<{ input: ReturnType<typeof readInvitation>; revision: number }>();
  useEffect(() => {
    const update = () => {
      const input = readInvitation(kind);
      setInvitation(previous => ({ input, revision: (previous?.revision ?? 0) + 1 }));
    };
    update();
    return subscribeToHashChanges(update);
  }, [kind]);

  const title = kind === 'class' ? t('加入班级', 'Join class') : kind === 'guardian'
    ? t('绑定监护人关系', 'Link guardian relationship')
    : t('绑定学员档案', 'Link student profile');
  if (!invitation) return <main className="teaching-page teaching-centered" aria-busy="true" />;
  if (!invitation.input) {
    return <main className="teaching-page teaching-centered teaching-binding">
      <h1>{title}</h1>
      <p role="alert">{t('邀请链接不完整。请重新打开老师发来的完整链接。', 'Open the complete invitation link from your teacher.')}</p>
      <div className="teaching-binding-actions">
        <AppLink className="btn-primary" href="/learn" replace prefetch={false}>{t('打开机构学习', 'Open school learning')}</AppLink>
      </div>
    </main>;
  }
  if (!user || !getSessionToken()) {
    const returnPath = window.location.pathname + window.location.hash;
    return <main className="teaching-page teaching-centered teaching-binding">
      <h1>{title}</h1>
      <p>{kind === 'class' ? t('请用学员本人的账号登录，核对班级后再加入。', 'Sign in with your student account to review the class invitation.')
        : kind === 'guardian'
        ? t('请用监护人自己的账号登录，再核对学员信息。', 'Sign in with the guardian’s own account, then check the student details.')
        : t('请用学员自己的账号登录，再核对机构和姓名。', 'Sign in with the student’s own account, then check the school and student name.')}</p>
      <div className="teaching-binding-actions">
        <CancelLink />
        <AppLink className="btn-primary" href={`/account#next=${encodeURIComponent(returnPath)}`} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </div>
    </main>;
  }
  return <BindingConfirmation key={invitation.revision} kind={kind} input={invitation.input} user={user} title={title} />;
}

function BindingConfirmation({ kind, input, user, title }: Props & {
  input: NonNullable<ReturnType<typeof readInvitation>>; user: WcaUser; title: string;
}) {
  const { hash, token, inviteId } = input;
  const t = useT();
  const [preview, setPreview] = useState<BindingPreview>();
  const [result, setResult] = useState<BindingResult>();
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const isGuardian = kind === 'guardian';
  const isClass = kind === 'class';
  const operation = useOperationKey();
  const begin = useTeachingContinuation(hash);
  const ready = useRef<() => boolean>(() => false);
  const pending = useRef(false);

  useEffect(() => {
    if (result) return;
    const current = begin();
    let active = true;
    setChecking(true);
    setPreview(undefined);
    setResult(undefined);
    setError('');
    const request: Promise<BindingPreview> = isClass ? previewTeachingGroupInvite(token) : isGuardian
      ? previewTeachingGuardianAccountBinding(token)
      : previewTeachingStudentAccountBinding(inviteId ? { inviteId } : token);
    void request.then(value => {
      if (!active || !current() || window.location.hash !== hash) return;
      if (isClass && value.alreadyJoined) {
        setChecking(false);
        setResult(value);
        replaceHash('');
        return;
      }
      ready.current = current;
      setPreview(value);
    }).catch((reason: unknown) => {
      if (!active || !current()) return;
      setError(isClass ? classInviteError(reason, t)
        : reason instanceof TeachingApiError && [404, 409].includes(reason.status)
        ? t('邀请已失效或已被使用。可先查看机构学习，或请老师重新邀请。', 'The invitation is no longer valid. Check school learning or ask for a new invitation.')
        : teachingErrorMessage(reason, t));
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; ready.current = () => false; };
  }, [attempt, begin, hash, inviteId, isClass, isGuardian, result, t, token]);

  async function confirm() {
    if (!preview || checking || pending.current || result) return;
    const current = ready.current;
    if (!current() || window.location.hash !== hash) {
      setError(t('账号或邀请已变更，请重新打开邀请链接。', 'The account or invitation changed. Reopen the invitation.'));
      setPreview(undefined);
      return;
    }
    pending.current = true;
    setSubmitting(true);
    setError('');
    try {
      let linked: BindingResult;
      if (isClass) {
        linked = await joinTeachingGroup(token, operation.get());
      } else if (isGuardian) {
        const { guardian } = await consumeTeachingGuardianAccountBinding(token);
        linked = { organizationName: guardian.organizationName, studentDisplayName: guardian.studentDisplayName, relationship: guardian.relationship };
      } else {
        const { student } = await consumeTeachingStudentAccountBinding(inviteId ? { inviteId } : token);
        linked = { organizationName: student.organizationName, studentDisplayName: student.displayName };
      }
      if (!current() || window.location.hash !== hash) {
        setError(t('登录状态已改变，请到“机构学习”查看绑定结果。', 'Your sign-in changed. Check your linked profile in School learning.'));
        setPreview(undefined);
        return;
      }
      setResult(linked);
      setPreview(undefined);
      replaceHash('');
    } catch (reason) {
      if (!current()) return;
      if (isClass) {
        setPreview(undefined);
        setError(classInviteError(reason, t));
      } else if (reason instanceof TeachingApiError && [404, 409].includes(reason.status)) {
        setPreview(undefined);
        setError(t('邀请或账号状态已变化。请核对账号并重新打开邀请。', 'The invitation or account changed. Check your account and reopen the invitation.'));
      } else setError(teachingErrorMessage(reason, t));
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  const details = result ?? preview;
  return <main className="teaching-page teaching-centered teaching-binding">
    <h1>{result ? <span role="status"><CircleCheck size={28} aria-hidden />{isClass
      ? t('已加入班级', 'Class joined') : t('绑定成功', 'Link complete')}</span> : title}</h1>
    {checking && <p role="status">{t('正在核对邀请…', 'Checking invitation…')}</p>}
    <dl>
      <div>
        <dt>{t('当前登录账号', 'Signed in as')}</dt>
        <dd>{user.name}<small><UserIdLabel userId={user.uid} full />{user.wcaId && <span>{user.wcaId}</span>}</small></dd>
      </div>
      {details && <>
        <div><dt>{t('机构', 'School')}</dt><dd>{details.organizationName}</dd></div>
        {isClass && <>
          {details.campusName && <div><dt>{t('校区', 'Campus')}</dt><dd>{details.campusName}</dd></div>}
          <div><dt>{t('班级', 'Class')}</dt><dd>{details.groupName}</dd></div>
        </>}
        <div><dt>{t('学员', 'Student')}</dt><dd>{details.studentDisplayName}</dd></div>
        {details.relationship && <div><dt>{t('监护关系', 'Relationship')}</dt><dd>{details.relationship}</dd></div>}
      </>}
    </dl>
    {preview && <>
      <p>{isClass
        ? preview.newProfile
          ? t('确认后会为此账号新建学员档案。如果老师已为你建档，请先接受老师单独发来的绑定邀请，避免重复建档。', 'Joining creates a student profile. If your teacher already set one up, link it first using their personal invitation to avoid a duplicate.')
          : t('将使用你在该机构已有的学员档案，其他班级不受影响。', 'You will join with your existing student profile. Your other classes stay the same.')
        : isGuardian
        ? t('确认后，此账号将以监护人身份查看老师分享的内容。', 'This account will have guardian access to what the teacher shares.')
        : t('请确认这是学员自己的账号。绑定后，练习记录会关联到这份学员档案。', 'Check that this is the student’s own account. Practice records will be linked to this student profile.')}</p>
      <p className="teaching-binding-expiry">{t('邀请有效至', 'Expires')} <time dateTime={preview.expiresAt}>{toLocalIsoDateTime(Date.parse(preview.expiresAt))}</time></p>
    </>}
    <MutationMessage message={error} error />
    {result && <p>{isGuardian ? t('进入机构学习，查看老师分享的课堂反馈和周报。', 'Open school learning for shared lesson feedback and reports.')
      : t('进入机构学习，查看课表和训练任务。', 'Open school learning for your schedule and practice assignments.')}</p>}
    <div className="teaching-binding-actions">
      {!result && !submitting && <CancelLink />}
      {preview && <button className="btn-primary" type="button" disabled={checking || submitting} onClick={confirm}>
        {isClass ? (submitting ? t('正在加入…', 'Joining…') : t('确认加入班级', 'Join class'))
          : submitting ? t('正在绑定…', 'Linking…') : t('确认绑定', 'Confirm link')}
      </button>}
      {!result && !preview && !checking &&
        <button className="btn-primary" type="button" onClick={() => setAttempt(n => n + 1)}>{t('重新核对', 'Check again')}</button>}
      {result && <AppLink className="btn-primary" href="/learn" replace prefetch={false}>{t('打开机构学习', 'Open school learning')}</AppLink>}
    </div>
  </main>;
}

function classInviteError(reason: unknown, t: ReturnType<typeof useT>) {
  if (reason instanceof TeachingApiError) {
    if (reason.status === 404) return t('邀请链接已失效，请向老师索取新链接。', 'This invitation is no longer valid. Ask your teacher for a new link.');
    if (reason.status === 409) return reason.message.startsWith('Set an account display name')
      ? t('请先在账号设置中填写昵称，再打开邀请链接。', 'Set a display name in account settings, then reopen the invitation.')
      : t('暂时无法加入，请联系老师核对学员档案和分班时间。', 'Ask your teacher to check your student profile and enrollment dates.');
  }
  return teachingErrorMessage(reason, t);
}
