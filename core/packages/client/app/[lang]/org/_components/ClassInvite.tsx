'use client';

import { useEffect, useRef, useState } from 'react';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import SettingsDialog from '@/components/SettingsDialog';
import { useTeachingContinuation } from '@/components/teaching/useTeachingSession';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import {
  createTeachingGroupInvite, getTeachingGroupInvite, revokeTeachingGroupInvite, TeachingApiError,
} from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, useOperationKey } from './OrgUi';

interface Props {
  orgSlug: string;
  groupId: string;
  classLabel: string;
}

export default function ClassInvite({ orgSlug, groupId, classLabel }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [invite, setInvite] = useState<Awaited<ReturnType<typeof getTeachingGroupInvite>>>();
  const [secret, setSecret] = useState<{ id: string; token: string }>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const pending = useRef(false);
  const operation = useOperationKey();
  const begin = useTeachingContinuation(orgSlug + '/' + groupId);
  const { copy, feedback, reset } = useCopy({ scope: invite?.id ?? '', persist: 'all' });

  useEffect(() => {
    if (!open) return;
    let active = true;
    const current = begin();
    setLoading(true);
    setError('');
    void getTeachingGroupInvite(orgSlug, groupId).then(value => {
      if (!active || !current()) return;
      setInvite(value);
      setSecret(previous => previous?.id === value?.id ? previous : undefined);
    }).catch(reason => {
      if (active && current()) {
        setInvite(undefined);
        setError(teachingErrorMessage(reason, t));
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [begin, open, attempt, orgSlug, groupId, t]);

  useEffect(() => {
    if (!invite) return;
    const timer = window.setTimeout(() => {
      setInvite(null);
      setSecret(undefined);
    }, Math.max(0, Date.parse(invite.expiresAt) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [invite]);

  async function change(action: 'issue' | 'revoke') {
    if (pending.current || loading || invite === undefined) return;
    if (invite && !window.confirm(action === 'revoke'
      ? t('撤销后，尚未加入的学员将无法使用此链接。', 'Revoke this link? Students who have not joined yet will need a new one.')
      : t('生成新链接后，之前发出的链接将失效。继续吗？', 'Creating a new link will disable the previous one. Continue?'))) return;
    pending.current = true;
    setSaving(true);
    setError('');
    reset();
    const current = begin();
    const key = operation.get(action + ':' + (invite?.id ?? ''));
    try {
      if (action === 'revoke' && invite) {
        await revokeTeachingGroupInvite(orgSlug, groupId, invite.id, key);
        if (!current()) return;
        setSecret(undefined);
        setInvite(null);
      } else {
        const issued = await createTeachingGroupInvite(orgSlug, groupId, invite?.id ?? null, key);
        if (!current()) return;
        setInvite(issued.invite);
        setSecret(issued.token ? { id: issued.invite.id, token: issued.token } : undefined);
      }
      operation.reset();
    } catch (reason) {
      if (!current()) return;
      if (reason instanceof TeachingApiError && [404, 409].includes(reason.status)) {
        setInvite(undefined);
        setSecret(undefined);
        operation.reset();
      }
      setError(teachingErrorMessage(reason, t));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  const link = secret && invite?.id === secret.id
    ? new URL(t('/zh', '') + '/account/class-invite#token=' + secret.token, window.location.origin).href : '';
  return <>
    <button type="button" className="btn-primary" aria-haspopup="dialog"
      onClick={() => { setOpen(true); setLoading(true); reset(); }}>{t('邀请学员', 'Invite students')}</button>
    {open && <SettingsDialog label={t('邀请学员加入班级', 'Invite students to class')} heading
      panelClassName="org-creation-panel" dismissDisabled={saving} onClose={() => setOpen(false)}>
      {close => <>
        <strong>{classLabel}</strong>
        {loading ? <p role="status">{t('正在核对邀请…', 'Checking invitation…')}</p> : <>
          {invite !== undefined && <>
            <p className="org-help">{invite && !link
              ? t('已发出的链接仍然有效。链接只在生成时显示，重新生成会使旧链接失效。', 'The shared link is still active. It is only shown when created. Replacing it disables the previous link.')
              : t('同一链接可发给全班。学员用自己的账号登录并确认后即可加入，请只发给本班学员。', 'Share one link with your class. Students sign in and confirm to join. Send it only to intended students.')}</p>
            {invite ? <p className="org-help">{t('有效至 ', 'Expires ')}
              <time dateTime={invite.expiresAt}>{toLocalIsoDateTime(Date.parse(invite.expiresAt))}</time></p>
              : <p className="org-help">{t('链接有效期为 7 天，可随时撤销。', 'Links expire in 7 days and can be revoked at any time.')}</p>}
            {link && <>
              {feedback?.copied === false && <label className="org-manual-invite">
                {t('班级邀请链接', 'Class invitation link')}
                <input className="org-invite-link" readOnly onFocus={event => event.currentTarget.select()} value={link} />
              </label>}
              {feedback && <p role="status">{feedback.copied
                ? t('已复制，可发送给本班学员。', 'Link copied. Share it with your class.')
                : t('复制失败，请手动复制上方链接。', 'Select and copy the link above.')}</p>}
            </>}
          </>}
          <MutationMessage message={error} error retry={invite === undefined ? () => retry(n => n + 1) : undefined} />
          <div className="org-form-actions org-creation-actions">
            {invite && <button type="button" disabled={saving} className="work-danger" onClick={() => void change('revoke')}>
              {t('撤销链接', 'Revoke link')}</button>}
            <button type="button" className="btn-secondary" disabled={saving} onClick={close}>{t('关闭', 'Close')}</button>
            {invite !== undefined && (link
              ? <button type="button" className="btn-primary" disabled={saving} onClick={() => void copy(link)}>{t('复制邀请链接', 'Copy link')}</button>
              : <button type="button" className="btn-primary" disabled={saving} onClick={() => void change('issue')}>
                {saving ? t('处理中…', 'Working…') : invite ? t('重新生成链接', 'Replace link') : t('生成邀请链接', 'Create link')}
              </button>)}
          </div>
        </>}
      </>}
    </SettingsDialog>}
  </>;
}
