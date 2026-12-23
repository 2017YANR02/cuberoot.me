'use client';

import { useEffect, useState } from 'react';
import { reviewKey, type GrantedMedia, type GrantedPhoto, type ReviewAttempt, type ShareRecipient, type PhotoSharingStatus } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { getRolePreview, useAuthUser } from '@/lib/auth-store';
import SettingsDialog from '@/components/SettingsDialog';
import SharedFrame from './SharedFrame';
import RecipientPicker from './RecipientPicker';
import { changePhotoSharing, label, photoSharing, receivedContent, ReviewError, type CompetitionName } from './review';

type Props = { canEdit: boolean; competitionName: CompetitionName };

export default function PhotoSharing(props: Props) {
  const t = useT();
  const user = useAuthUser();
  const [open, setOpen] = useState(false);
  if (!user?.uid || getRolePreview()) return null;
  return <>
    <button type="button" className="btn-secondary" onClick={() => setOpen(true)}>{t('数帧共享', 'Frame count sharing')}</button>
    {open && <SharingDialog key={user.uid} uid={user.uid} {...props} close={() => setOpen(false)} />}
  </>;
}

function SharingDialog({ uid, canEdit, competitionName, close }: Props & { uid: number; close: () => void }) {
  const t = useT();
  const [status, setStatus] = useState<PhotoSharingStatus>();
  const [content, setContent] = useState<Awaited<ReturnType<typeof receivedContent>>>();
  const [recipient, setRecipient] = useState<ShareRecipient | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [controller] = useState(() => new AbortController());
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;
    const fail = () => { if (!signal.aborted) setError(t('无法读取共享信息', 'Could not load photo sharing.')); };
    if (canEdit) photoSharing(signal).then(data => { if (!signal.aborted) setStatus(data); }).catch(fail);
    receivedContent(signal).then(data => { if (!signal.aborted) setContent(data); }).catch(fail);
    return () => request.abort();
  }, [canEdit, reload, t]);

  const target = recipient?.uid;
  const alreadyShared = status?.viewers.some(v => v.uid === target && v.ongoing);
  async function change(id: number, revoke: boolean) {
    if (busy || !status) return;
    if (!revoke && !window.confirm(t(
      `向 CubeRoot ID ${id} 只读共享所有选手的数帧图片、视频和备注？已有内容和今后新增的内容都会共享，直到你撤销。`,
      `Give CubeRoot ID ${id} read-only access to all existing and future frame count images, videos and notes for every competitor until revoked?`))) return;
    setBusy(true);
    setError('');
    try {
      await changePhotoSharing(id, controller.signal, revoke ? 'revoke' : 'ongoing');
      setRecipient(null);
      setStatus(await photoSharing(controller.signal));
    } catch (e) {
      setError(e instanceof ReviewError && e.status === 404 ? t('该账号不可用', 'Account unavailable.')
        : t('无法确认共享状态，请刷新', 'Could not confirm sharing status. Refresh to check.'));
    } finally { setBusy(false); }
  }
  const attempts = groups(content);
  const [selected, setSelected] = useState('');
  return <SettingsDialog heading label={t('数帧共享', 'Frame count sharing')} panelClassName="trv-editor"
    dismissDisabled={busy} onClose={() => { controller.abort(); close(); }}>
    <div className="trv">
      {canEdit && status && <>
        <div className="trv-recipient-row">
          <RecipientPicker value={recipient} onChange={setRecipient} disabled={busy} />
          <button type="button" className="btn-primary" disabled={busy || !target || target === Number(uid) || alreadyShared}
            onClick={() => { if (target) void change(target, false); }}>{t('共享', 'Share')}</button>
        </div>
        {status.viewers.map(viewer => <div key={viewer.uid} className="trv-bar">
          <strong title={viewer.ongoing ? t('持续共享', 'Ongoing') : t('已有图片', 'Existing images')}>CubeRoot ID {viewer.uid}</strong>
          <button type="button" className="trv-remove" disabled={busy} onClick={() => void change(viewer.uid, true)}>
            {t('撤销', 'Revoke')}</button>
        </div>)}
      </>}
      {error ? <div className="trv-bar"><span role="alert">{error}</span>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => {
          setError(''); setStatus(undefined); setContent(undefined); setReload(n => n + 1);
        }}>{t('刷新', 'Refresh')}</button></div>
        : (!content || (canEdit && !status) || busy) && <span role="status">{t('处理中…', 'Working…')}</span>}
      {attempts.length > 0 && <strong>{t('共享给我的内容', 'Shared with me')} ({attempts.length})</strong>}
      {attempts.map((group, index) => {
        const key = group.subject + '|' + reviewKey(group) + '|' + index;
        return <div key={key} className="trv">
          <button type="button" className="btn-secondary" aria-expanded={selected === key}
            onClick={() => setSelected(key === selected ? '' : key)}>
            {group.subject} {label(group, competitionName)}
          </button>
          {selected === key && <SharedContent group={group} />}
        </div>;
      })}
    </div>
  </SettingsDialog>;
}

type Group = ReviewAttempt & { subject: string; notes: string; files: (GrantedMedia | GrantedPhoto)[] };
function groups(content?: Awaited<ReturnType<typeof receivedContent>>): Group[] {
  const snapshots = new Map<string, Group>();
  for (const photo of content?.photos ?? []) {
    const key = photo.subject + '|' + reviewKey(photo);
    if (!snapshots.has(key)) snapshots.set(key, { ...photo, notes: '', files: [] });
    snapshots.get(key)!.files.push(photo);
  }
  return [...(content?.reviews ?? []), ...snapshots.values()];
}

function SharedContent({ group }: { group: Group }) {
  const t = useT();
  return <>
    {group.notes && <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{group.notes}</div>}
    {!!group.files.length && <div className="trv-grid">{group.files.map((file, i) =>
      <div key={'shareId' in file ? file.shareId : file.grantId + file.fileId} className="trv-file">
        <SharedFrame source={file} alt={(file.mime.startsWith('video/') ? t('视频', 'Video') : t('图片', 'Image')) + ' ' + (i + 1)} />
      </div>)}</div>}
  </>;
}

export function AttemptMedia({ person, row }: { person: string; row: ReviewAttempt }) {
  const user = useAuthUser();
  if (!user?.uid || getRolePreview()) return null;
  return <ReceivedAttempt key={user.uid} person={person} attempt={reviewKey(row)} />;
}

function ReceivedAttempt({ person, attempt }: { person: string; attempt: string }) {
  const t = useT();
  const [items, setItems] = useState<Group[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    receivedContent(signal, { person, attempt }).then(data => {
      if (!signal.aborted) setItems(groups(data).filter(g => g.subject === person && reviewKey(g) === attempt));
    }).catch(() => { if (!signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [person, attempt]);
  if (failed) return <small role="alert">{t('无法读取共享内容', 'Could not load shared content.')}</small>;
  if (!items) return <small role="status">{t('正在读取…', 'Loading…')}</small>;
  return items.map((group, i) => <SharedContent key={i} group={group} />);
}
