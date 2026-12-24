'use client';

import { useEffect, useRef, useState } from 'react';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { reviewKey, type CaptureGroup, type GrantedMedia, type GrantedPhoto, type ReviewAttempt, type ShareRecipient, type PhotoSharingStatus, type PhotoSharingViewer } from '@cuberoot/shared/timing-review';
import AppLink from '@/components/AppLink';
import SettingsDialog from '@/components/SettingsDialog';
import { useFlagData } from '@/hooks/useFlagData';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { getRolePreview, useAuthUser } from '@/lib/auth-store';
import { localizeCompName } from '@/lib/comp-localize';
import { displayCuberName } from '@/lib/cuber-name-display';
import SharedFrame from './SharedFrame';
import CaptureSelect from './CaptureSelect';
import RecipientPicker from './RecipientPicker';
import { changePhotoSharing, label, photoSharing, receivedContent, searchRecipients, ReviewError, type CompetitionName } from './review';
import './review.css';

function viewerDisplay(viewer: PhotoSharingViewer, resolved: ReadonlyMap<number, ShareRecipient>, isZh: boolean) {
  const extra = resolved.get(viewer.uid);
  const rawName = viewer.name ?? extra?.name ?? '';
  const rawWcaName = viewer.wcaName ?? extra?.wcaName ?? '';
  const wcaId = viewer.wcaId ?? extra?.wcaId ?? null;
  const name = displayCuberName(rawName, isZh);
  const wcaName = displayCuberName(rawWcaName, isZh);
  return { primary: name || wcaName || `CubeRoot ID ${viewer.uid}`, name, wcaName, wcaId, hasName: Boolean(name || wcaName) };
}

export function PhotoSharingPanel({ canEdit: canEditProp, competitionName: competitionNameProp, busyChange }: {
  canEdit?: boolean;
  competitionName?: CompetitionName;
  busyChange?: (busy: boolean) => void;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const user = useAuthUser();
  useFlagData(competitionNameProp ? false : 'names');
  const canEdit = canEditProp ?? Boolean(user?.uid && isWcaIdFormat(user.wcaId) && !getRolePreview());
  const competitionName: CompetitionName = competitionNameProp
    ?? (({ compId, date }) => localizeCompName(compId, compId, isZh, { date: date || null }));
  const [status, setStatus] = useState<PhotoSharingStatus>();
  const [resolved, setResolved] = useState<Map<number, ShareRecipient>>(() => new Map());
  const lookedUp = useRef(new Set<number>());
  const [detailViewer, setDetailViewer] = useState<PhotoSharingViewer | null>(null);
  const [content, setContent] = useState<Awaited<ReturnType<typeof receivedContent>>>();
  const [recipient, setRecipient] = useState<ShareRecipient | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [controller] = useState(() => new AbortController());
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState('');

  useEffect(() => () => controller.abort(), [controller]);
  useEffect(() => { busyChange?.(busy); }, [busy, busyChange]);
  useEffect(() => {
    if (!user?.uid || getRolePreview()) return;
    const request = new AbortController();
    const { signal } = request;
    const fail = () => { if (!signal.aborted) setError(t('无法读取共享信息', 'Could not load photo sharing.')); };
    if (canEdit) photoSharing(signal).then(data => { if (!signal.aborted) setStatus(data); }).catch(fail);
    receivedContent(signal).then(data => { if (!signal.aborted) setContent(data); }).catch(fail);
    return () => request.abort();
  }, [canEdit, reload, t, user?.uid]);

  // Fallback for older API responses that only return numeric viewer IDs.
  useEffect(() => {
    if (!status?.viewers.length) return;
    const missing = status.viewers.filter(v => !v.name && !v.wcaName && !lookedUp.current.has(v.uid));
    if (!missing.length) return;
    for (const v of missing) lookedUp.current.add(v.uid);
    const request = new AbortController();
    Promise.all(missing.map(v =>
      searchRecipients(String(v.uid), request.signal)
        .then(list => list.find(item => item.uid === v.uid) ?? null)
        .catch(() => null),
    )).then(found => {
      if (request.signal.aborted) return;
      const entries = found.filter((item): item is ShareRecipient => Boolean(item));
      if (!entries.length) return;
      setResolved(prev => {
        const next = new Map(prev);
        for (const item of entries) next.set(item.uid, item);
        return next;
      });
    });
    return () => {
      request.abort();
      for (const v of missing) lookedUp.current.delete(v.uid);
    };
  }, [status]);

  if (!user?.uid || getRolePreview()) return null;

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
      if (detailViewer?.uid === id && revoke) setDetailViewer(null);
      setStatus(await photoSharing(controller.signal));
    } catch (e) {
      setError(e instanceof ReviewError && e.status === 404 ? t('该账号不可用', 'Account unavailable.')
        : t('无法确认共享状态，请刷新', 'Could not confirm sharing status. Refresh to check.'));
    } finally { setBusy(false); }
  }
  const attempts = groups(content);
  const activeDetail = detailViewer && viewerDisplay(detailViewer, resolved, isZh);
  return (
    <div className="trv">
      <strong>{t('数帧共享', 'Frame count sharing')}</strong>
      {canEdit && status && <>
        <div className="trv-recipient-row">
          <RecipientPicker value={recipient} onChange={setRecipient} disabled={busy} />
          <button type="button" className="btn-primary" disabled={busy || !target || target === Number(user.uid) || alreadyShared}
            onClick={() => { if (target) void change(target, false); }}>{t('共享', 'Share')}</button>
        </div>
        {status.viewers.map(viewer => {
          const info = viewerDisplay(viewer, resolved, isZh);
          return <div key={viewer.uid} className="trv-viewer-row">
            <button type="button" className="trv-viewer-btn" onClick={() => setDetailViewer(viewer)}>
              <strong>{info.primary}</strong>
            </button>
            <button type="button" className="trv-remove" disabled={busy} onClick={() => void change(viewer.uid, true)}>
              {t('撤销', 'Revoke')}</button>
          </div>;
        })}
      </>}
      {detailViewer && activeDetail && (
        <SettingsDialog heading label={activeDetail.primary} panelClassName="trv-viewer-dialog" dismissDisabled={busy} onClose={() => setDetailViewer(null)}>
          <div className="trv">
            <dl className="trv-viewer-details">
              {activeDetail.name && <>
                <dt>{t('昵称', 'Display name')}</dt>
                <dd>{activeDetail.name}</dd>
              </>}
              {activeDetail.wcaName && activeDetail.wcaName !== activeDetail.name && <>
                <dt>{t('WCA 姓名', 'WCA name')}</dt>
                <dd>{activeDetail.wcaName}</dd>
              </>}
              <dt>CubeRoot ID</dt>
              <dd>{detailViewer.uid}</dd>
              {activeDetail.wcaId && <>
                <dt>WCA ID</dt>
                <dd><AppLink href={`/wca/persons/${activeDetail.wcaId}`} prefetch={false}>{activeDetail.wcaId}</AppLink></dd>
              </>}
              <dt>{t('共享范围', 'Access scope')}</dt>
              <dd>{detailViewer.ongoing ? t('持续共享（已有与今后新增）', 'Ongoing (existing and future)') : t('仅已有图片', 'Existing images only')}</dd>
              <dt>{t('可查看数量', 'Shared images')}</dt>
              <dd>{detailViewer.count}</dd>
            </dl>
            <div className="trv-bar">
              <button type="button" className="trv-remove" disabled={busy} onClick={() => void change(detailViewer.uid, true)}>
                {t('撤销共享', 'Revoke access')}</button>
              <button type="button" className="btn-primary" onClick={() => setDetailViewer(null)}>
                {t('关闭', 'Close')}</button>
            </div>
          </div>
        </SettingsDialog>
      )}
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
  );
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
  const [kind, setKind] = useState<CaptureGroup>('frames');
  const frames = group.files.filter(f => f.captureKind === 'frames');
  const pages = group.files.filter(f => f.captureKind === 'pages');
  const others = group.files.filter(f => !f.captureKind);
  const active: CaptureGroup = kind === 'pages' && pages.length ? 'pages' : frames.length ? 'frames' : 'pages';
  const shown = active === 'frames' ? frames : pages;
  const renderFile = (file: GrantedMedia | GrantedPhoto, i: number) => (
    <div key={'shareId' in file ? file.shareId : file.grantId + file.fileId} className="trv-file">
      <SharedFrame source={file} alt={(file.mime.startsWith('video/') ? t('视频', 'Video') : t('图片', 'Image')) + ' ' + (i + 1)} />
    </div>
  );
  return <>
    {group.notes && <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{group.notes}</div>}
    {(frames.length > 0 || pages.length > 0) && (
      <div className="trv">
        <CaptureSelect value={active} hasFrames={frames.length > 0} hasPages={pages.length > 0} onChange={setKind} />
        <div className="trv-grid">{shown.map(renderFile)}</div>
      </div>
    )}
    {!!others.length && <div className="trv-grid">{others.map(renderFile)}</div>}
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
