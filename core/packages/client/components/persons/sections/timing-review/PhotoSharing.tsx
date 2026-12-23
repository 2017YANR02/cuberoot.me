'use client';

import { useEffect, useState } from 'react';
import { reviewKey, type GrantedPhoto, type PhotoSharingStatus } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { getRolePreview, useAuthUser } from '@/lib/auth-store';
import SettingsDialog from '@/components/SettingsDialog';
import SharedFrame from './SharedFrame';
import { changePhotoSharing, label, photoSharing, receivedPhotos, ReviewError, type CompetitionName } from './review';

type Props = { canEdit: boolean; competitionName: CompetitionName };

export default function PhotoSharing(props: Props) {
  const t = useT();
  const user = useAuthUser();
  const [open, setOpen] = useState(false);
  if (!user?.uid || getRolePreview()) return null;
  return <>
    <button type="button" className="btn-secondary" onClick={() => setOpen(true)}>{t('图片共享', 'Photo sharing')}</button>
    {open && <SharingDialog key={user.uid} uid={user.uid} {...props} close={() => setOpen(false)} />}
  </>;
}

function SharingDialog({ uid, canEdit, competitionName, close }: Props & { uid: number; close: () => void }) {
  const t = useT();
  const [status, setStatus] = useState<PhotoSharingStatus>();
  const [photos, setPhotos] = useState<GrantedPhoto[]>();
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [controller] = useState(() => new AbortController());
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;
    const fail = () => { if (!signal.aborted) setError(t('无法读取共享信息', 'Could not load photo sharing.')); };
    if (canEdit) photoSharing(signal).then(data => { if (!signal.aborted) setStatus(data); }).catch(fail);
    receivedPhotos(signal).then(data => { if (!signal.aborted) setPhotos(data); }).catch(fail);
    return () => request.abort();
  }, [canEdit, reload, t]);

  const target = Number(input);
  const valid = /^[1-9]\d*$/.test(input) && Number.isSafeInteger(target) && target !== Number(uid);
  const alreadyShared = status?.viewers.find(v => v.uid === target)?.count === status?.count;
  async function change(id: number, revoke: boolean) {
    if (busy || !status) return;
    if (!revoke && !window.confirm(t(
      `将所有选手的 ${status.count} 张已有数帧图片只读共享给 CubeRoot ID ${id}？`,
      `Share all ${status.count} existing photos across all competitors with CubeRoot ID ${id} for viewing only?`))) return;
    setBusy(true);
    setError('');
    try {
      await changePhotoSharing(id, controller.signal, revoke ? undefined : status.revision);
      setInput('');
      setStatus(await photoSharing(controller.signal));
    } catch (e) {
      setError(e instanceof ReviewError && e.status === 404 ? t('该账号不可用', 'Account unavailable.')
        : e instanceof ReviewError && e.status === 409 ? t('图片已变更，请刷新后确认', 'Photos changed. Refresh to confirm.')
        : t('无法确认共享状态，请刷新', 'Could not confirm sharing status. Refresh to check.'));
    } finally { setBusy(false); }
  }
  const attempts = new Map<string, GrantedPhoto[]>();
  for (const photo of photos ?? []) {
    const key = photo.subject + '|' + reviewKey(photo);
    if (!attempts.has(key)) attempts.set(key, []);
    attempts.get(key)!.push(photo);
  }
  const [selected, setSelected] = useState('');
  return <SettingsDialog heading label={t('图片共享', 'Photo sharing')} panelClassName="trv-editor"
    dismissDisabled={busy} onClose={() => { controller.abort(); close(); }}>
    <div className="trv">
      {canEdit && status && <>
        <div className="trv-bar">
          <label>CubeRoot ID
            <input autoComplete="off" inputMode="numeric" maxLength={16} value={input} disabled={busy}
              onChange={e => setInput(e.target.value.trim())} />
          </label>
          <button type="button" className="btn-primary" disabled={busy || !valid || !status.count || alreadyShared}
            onClick={() => void change(target, false)}>
            {t(`共享 ${status.count} 张图片`, `Share ${status.count} photos`)}</button>
        </div>
        {input && !valid && <span role="alert">{t('请输入对方的数字 ID', 'Enter the other account’s numeric ID.')}</span>}
        <small>{t('仅共享所有选手的已有图片和整页截图。视频、备注和之后新增的图片不共享。名单仅自己可见。',
          'Includes existing images and full screenshots for all competitors. Excludes videos, notes and future images. Only you can see the recipient list.')}</small>
        {status.viewers.map(viewer => <div key={viewer.uid} className="trv-bar">
          <strong>CubeRoot ID {viewer.uid}</strong>
          <span>{t(`${viewer.count} 张图片`, `${viewer.count} photos`)}</span>
          <button type="button" className="trv-remove" disabled={busy} onClick={() => void change(viewer.uid, true)}>
            {t('撤销共享', 'Revoke access')}</button>
        </div>)}
      </>}
      {error ? <div className="trv-bar"><span role="alert">{error}</span>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => {
          setError(''); setStatus(undefined); setPhotos(undefined); setReload(n => n + 1);
        }}>{t('刷新', 'Refresh')}</button></div>
        : (!photos || (canEdit && !status) || busy) && <span role="status">{t('处理中…', 'Working…')}</span>}
      {photos && <strong>{t('共享给我的图片', 'Shared with me')} ({photos.length})</strong>}
      {Array.from(attempts, ([key, group]) => <div key={key} className="trv">
        <button type="button" className="btn-secondary" aria-expanded={selected === key}
          onClick={() => setSelected(key === selected ? '' : key)}>
          {group[0].subject} {label(group[0], competitionName)} ({group.length})
        </button>
        {selected === key && <div className="trv-grid">{group.map((photo, i) =>
          <div key={photo.shareId} className="trv-file">
            <SharedFrame source={photo} alt={t('数帧图片', 'Frame image') + ' ' + (i + 1)} />
          </div>)}</div>}
      </div>)}
    </div>
  </SettingsDialog>;
}
