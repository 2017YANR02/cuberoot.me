'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mail } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import type { FriendSearchUser } from '@/lib/friends-api';
import { AccountIdentity, AccountLookup } from './AccountLookup';
import SettingsDialog from '@/components/SettingsDialog';
import { useCopy } from '@/hooks/useCopy';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { useT } from '@/hooks/useT';
import {
  createTeachingStudentAccountBindingInvite,
  createTeachingStudentAccountIdInvite,
  getCurrentTeachingStudentAccountBindingInvite,
  revokeTeachingStudentAccountBindingInvite,
} from '@/lib/teaching-saas-api';
import type { TeachingStudentAccountBindingInvite } from '@cuberoot/shared/teaching';
import { MutationMessage, teachingErrorMessage, useOperationKey } from './OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import './StudentAccountBindingManager.css';

export default function StudentAccountBindingManager({ orgSlug, studentId, linked, writable }: {
  orgSlug: string;
  studentId: string;
  linked: boolean;
  writable: boolean;
}) {
  const t = useT();
  const operationKey = useOperationKey();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'link' | 'id'>('link');
  const [recipient, setRecipient] = useState<FriendSearchUser>();
  const [invite, setInvite] = useState<TeachingStudentAccountBindingInvite | null>(null);
  const [token, setToken] = useState('');
  const { copy, feedback } = useCopy({ scope: invite?.id ?? '', persist: 'all' });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    if (linked) return;
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    void getCurrentTeachingStudentAccountBindingInvite(orgSlug, studentId).then(current => {
      if (!cancelled) setInvite(current);
    }).catch(() => {
      if (!cancelled) setLoadFailed(true);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [linked, orgSlug, studentId, attempt]);
  useEffect(() => {
    if (invite?.status !== 'pending') return;
    const timeout = window.setTimeout(() => {
      setToken('');
      setInvite(null);
      setMessage(t('邀请已过期，可重新生成。', 'The invitation expired. You can create a new one.'));
    }, Math.max(0, Date.parse(invite.expiresAt) - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [invite, t]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!writable || busy.current || loading || loadFailed || token || (mode === 'id' && !recipient)) return;
    if (invite?.status === 'pending' && !window.confirm(t('新邀请将替换之前的邀请。继续吗？', 'The new invitation will replace the previous one. Continue?'))) return;
    const minutes = Number(new FormData(event.currentTarget).get('expiresInMinutes'));
    busy.current = true;
    setSubmitting(true); setMessage(''); setError(''); setToken('');
    try {
      if (mode === 'id' && recipient) {
        const result = await createTeachingStudentAccountIdInvite(orgSlug, studentId, minutes, recipient.userId);
        setInvite(result);
        setMessage(t('站内邀请已发送，等待学员确认。', 'Invitation sent. Waiting for the student to confirm.'));
      } else {
        const result = await createTeachingStudentAccountBindingInvite(orgSlug, studentId, minutes);
        setInvite(result.invite);
        setToken(result.token);
      }
      setRecipient(undefined);
      setOpen(false);
      operationKey.reset();
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  async function revoke() {
    if (!writable || busy.current || !invite || invite.status !== 'pending') return;
    if (!window.confirm(t('撤销后，学员将无法接受这份邀请。继续吗？', 'Revoke this invitation? The student will no longer be able to accept it.'))) return;
    busy.current = true;
    setSubmitting(true); setMessage(''); setError('');
    try {
      setInvite(await revokeTeachingStudentAccountBindingInvite(orgSlug, studentId, invite.id, operationKey.get(invite.id)));
      operationKey.reset();
      setToken('');
      setMessage(t('绑定邀请已撤销。', 'Binding invitation revoked.'));
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  const pending = invite?.status === 'pending';
  const expires = pending ? toLocalIsoDateTime(Date.parse(invite.expiresAt)) : '';
  const inviteLink = writable && pending && token
    ? new URL(`${t('/zh', '')}/account/student-binding#token=${encodeURIComponent(token)}&org=${encodeURIComponent(orgSlug)}`, window.location.origin).href
    : '';
  const action = pending ? t('重新生成邀请', 'Replace invitation') : t('邀请学员', 'Invite student');
  return (
    <section id="student-invite" className="student-profile-row org-student-invite">
      <div className="student-profile-summary">
        <Mail size={20} aria-hidden />
        <div>
          <h2>{t('学习账号', 'Learning account')}</h2>
          {linked ? <p>{t('已绑定', 'Linked')}</p>
            : loading ? <p aria-busy="true"><LoadingIndicator>{t('正在读取邀请状态…', 'Loading invitation…')}</LoadingIndicator></p>
            : loadFailed ? <p role="alert">{t('暂时无法读取邀请状态。', 'Unable to check invitation status.')}</p>
            : pending ? <p role="status">{invite.targetUserId
              ? t(`已邀请 ID ${invite.targetUserId}，到期时间 `, `Invited ID ${invite.targetUserId}. Expires `)
              : t('待使用邀请，到期时间 ', 'Awaiting confirmation. Expires ')}
              <time dateTime={invite.expiresAt}>{expires}</time></p>
            : <p>{t('未绑定', 'Not linked')}</p>}
        </div>
      </div>
      {!linked && !loading && (loadFailed
        ? <button type="button" className="btn-secondary" onClick={() => setAttempt(n => n + 1)}>{t('重试', 'Retry')}</button>
        : writable && <div className="org-row-action">
          {pending && <button className="org-revoke-invite" type="button" disabled={submitting} onClick={revoke}>
            {t('撤销当前邀请', 'Revoke invitation')}
          </button>}
          {inviteLink ? <button type="button" className="btn-secondary" disabled={submitting} onClick={() => void copy(inviteLink)}>
            {t('复制邀请链接', 'Copy invitation link')}
          </button> : <button type="button" className="btn-secondary" aria-haspopup="dialog" disabled={submitting}
            onClick={() => { setError(''); setMessage(''); setMode(invite?.targetUserId ? 'id' : 'link'); setOpen(true); }}>{action}</button>}
        </div>)}
      {inviteLink && feedback?.copied && <span role="status">{t('已复制，请私发给学员。', 'Copied. Send it privately to the student.')}</span>}
      {inviteLink && feedback?.copied === false && <label className="org-manual-invite">
        {t('未能自动复制，请手动复制链接。', 'Copy the link manually.')}
        <input className="org-invite-link" readOnly value={inviteLink} onFocus={event => event.currentTarget.select()} />
      </label>}
      {open && writable && !linked ? <SettingsDialog label={action} heading panelClassName="org-creation-panel"
        dismissDisabled={submitting} onClose={() => { setOpen(false); setRecipient(undefined); setError(''); }}>
        {close => <form className="org-form" onSubmit={create}>
          <fieldset disabled={submitting}>
            <div className="org-field-wide">
              <LiquidGlassChips<'link' | 'id'> ariaLabel={t('邀请方式', 'Invitation method')} value={mode}
                items={[{ value: 'link', label: t('邀请链接', 'Invitation link') }, { value: 'id', label: t('按 ID 邀请', 'Invite by ID') }]}
                onChange={next => { setMode(next); setRecipient(undefined); setError(''); }} />
            </div>
            {mode === 'id' ? recipient ? <>
              <div className="org-field-wide org-member-chosen">
                <AccountIdentity user={recipient} />
                <button type="button" className="btn-secondary" onClick={() => { setRecipient(undefined); setError(''); }}>
                  {t('换一个', 'Change')}
                </button>
              </div>
              <p className="org-help org-field-wide">{t('学员会收到站内通知，确认后才会绑定。', 'The student will receive a notification and must confirm before linking.')}</p>
            </> : <AccountLookup idsOnly select={setRecipient} />
              : <p className="org-help org-field-wide">{t('请将一次性链接私发给这位学员，由学员登录自己的账号确认。', 'Send the one-time link privately to this student. They must sign in with their own account to confirm.')}</p>}
            <label className="org-field-wide">{t('邀请有效期', 'Invitation expiry')}
              <select className="org-form-control" name="expiresInMinutes" defaultValue="1440">
                <option value="60">{t('1 小时', '1 hour')}</option>
                <option value="1440">{t('1 天', '1 day')}</option>
              </select>
            </label>
            <MutationMessage message={error} error />
            <div className="org-form-actions">
              <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>
              <button className="btn-primary" type="submit" disabled={mode === 'id' && !recipient}>
                {submitting ? t('处理中…', 'Working…') : mode === 'id' ? t('发送邀请', 'Send invitation') : t('生成邀请链接', 'Create invitation link')}
              </button>
            </div>
          </fieldset>
        </form>}
      </SettingsDialog> : <MutationMessage message={error || message} error={!!error} />}
    </section>
  );
}
