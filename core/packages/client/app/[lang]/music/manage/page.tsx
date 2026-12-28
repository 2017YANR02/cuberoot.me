'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, RotateCcw, Trash2 } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { parseAsString, useQueryState } from 'nuqs';
import AppLink from '@/components/AppLink';
import { useMembership } from '@/hooks/useMembership';
import { useRequireMembership } from '@/hooks/useRequireMembership';
import { tr, useLang } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import {
  deleteAdminMusicStaticTrack, deleteAdminMusicTrack, deleteMyMusicTrack, listAdminMusicTracks,
  listMusicStaticOverrides, listMyMusicTracks, purgeAdminMusicStaticTrack, putMusicTrackCover,
  updateAdminMusicStaticTrack, updateAdminMusicTrack, updateMyMusicTrack,
  type MusicApiTrack, type MusicMetadataDraft, type MusicTrackStatus,
} from '@/lib/music-api';
import { loadMusicLibrary, loadStaticMusicManifest } from '@/lib/music-player';
import '../music.css';

type ManagedTrack = Pick<MusicApiTrack, 'id' | 'title' | 'artist' | 'album' | 'genre' | 'lyricsLrc' | 'status' | 'reviewNote'> & {
  source: 'static' | 'upload';
  staticId?: string;
  hidden?: boolean;
};

function statusLabel(track: ManagedTrack): string {
  if (track.source === 'static') return track.hidden
    ? tr({ zh: '已下架', en: 'Removed' })
    : tr({ zh: '静态曲库', en: 'Library' });
  if (track.status === 'published') return tr({ zh: '已发布', en: 'Published' });
  if (track.status === 'rejected') return tr({ zh: '退回修改', en: 'Needs changes' });
  return tr({ zh: '待审核', en: 'Pending review' });
}

function cleanDraft(draft: MusicMetadataDraft): MusicMetadataDraft {
  return {
    title: draft.title.trim(), artist: draft.artist.trim(),
    album: draft.album?.trim() ?? '', genre: draft.genre?.trim() ?? '',
    lyricsLrc: draft.lyricsLrc?.trim() ?? '',
  };
}

export default function MusicManagePage() {
  useLang();
  const prefix = useId();
  const layoutRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { isMember, loading: membershipLoading } = useMembership();
  const requireMembership = useRequireMembership(isMember);
  const isAdmin = useIsAdmin();
  const [selectedId, setSelectedId] = useQueryState('track', parseAsString);
  const [tracks, setTracks] = useState<ManagedTrack[]>([]);
  const [draft, setDraft] = useState<MusicMetadataDraft>({ title: '', artist: '' });
  const [status, setStatus] = useState<MusicTrackStatus>('pending');
  const [reviewNote, setReviewNote] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const selected = tracks.find((track) => track.id === selectedId) ?? null;
  const resubmitting = !isAdmin && selected?.source === 'upload' && selected.status === 'rejected';
  const canEdit = isAdmin || resubmitting || (selected?.source === 'upload' && selected.status === 'pending');

  useEffect(() => {
    if (membershipLoading || !isMember) return;
    let active = true;
    setLoading(true);
    const request = isAdmin
      ? Promise.all([listAdminMusicTracks(), loadStaticMusicManifest(), listMusicStaticOverrides()]).then(([uploads, manifest, overrides]) => {
        const byId = new Map(overrides.map((item) => [item.id, item]));
        const library: ManagedTrack[] = manifest.tracks.map((track) => {
          const override = byId.get(track.id);
          return {
            id: `static:${track.id}`, staticId: track.id, source: 'static',
            title: override?.title ?? track.title, artist: override?.artist ?? track.artist,
            album: override?.album === undefined ? (track.album ?? null) : override.album,
            genre: override?.genre === undefined ? (track.genre ?? null) : override.genre,
            lyricsLrc: null, status: 'published', reviewNote: null,
            hidden: override?.hidden ?? false,
          };
        });
        return [...library, ...uploads.map((track): ManagedTrack => ({ ...track, source: 'upload' }))];
      })
      : listMyMusicTracks().then((uploads) => uploads.map((track): ManagedTrack => ({ ...track, source: 'upload' })));
    request
      .then((next) => { if (active) { setTracks(next); setError(null); } })
      .catch(() => { if (active) setError(tr({ zh: '载入失败', en: 'Loading failed' })); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAdmin, isMember, membershipLoading]);

  useEffect(() => {
    if (loading) return;
    if (!tracks.length) {
      if (selectedId) void setSelectedId(null);
      return;
    }
    if (!tracks.some((track) => track.id === selectedId)) void setSelectedId(tracks[0].id);
  }, [loading, selectedId, setSelectedId, tracks]);

  useEffect(() => {
    if (!selected) return;
    setDraft({ title: selected.title, artist: selected.artist,
      ...(selected.album ? { album: selected.album } : {}),
      ...(selected.genre ? { genre: selected.genre } : {}),
      ...(selected.lyricsLrc ? { lyricsLrc: selected.lyricsLrc } : {}),
    });
    setStatus(selected.status);
    setReviewNote(selected.reviewNote ?? '');
    setCoverFile(null);
    setError(null);
  }, [selected]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || busy || !canEdit || !draft.title.trim()) return;
    setBusy(true); setError(null); setSaved(null);
    try {
      if (selected.source === 'static' && selected.staticId) {
        const updated = await updateAdminMusicStaticTrack(selected.staticId, { ...cleanDraft(draft), hidden: !!selected.hidden });
        setTracks((current) => current.map((track) => track.id === selected.id ? {
          ...track, title: updated.title ?? track.title, artist: updated.artist ?? track.artist,
          album: updated.album === undefined ? track.album : updated.album,
          genre: updated.genre === undefined ? track.genre : updated.genre,
        } : track));
      } else {
        // Keep the review note and returned status if a replacement cover fails.
        if (resubmitting && coverFile) await putMusicTrackCover(selected.id, coverFile);
        let updated = isAdmin
          ? await updateAdminMusicTrack(selected.id, { ...cleanDraft(draft), status, reviewNote: reviewNote.trim() })
          : await updateMyMusicTrack(selected.id, cleanDraft(draft));
        if (!resubmitting && coverFile) updated = await putMusicTrackCover(selected.id, coverFile);
        setTracks((current) => current.map((track) => track.id === updated.id ? { ...updated, source: 'upload' } : track));
      }
      setSaved(selected.id);
      void loadMusicLibrary(true);
    } catch {
      setError(tr({ zh: '保存失败', en: 'Save failed' }));
    } finally { setBusy(false); }
  };

  const toggleStatic = async () => {
    if (!selected?.staticId || selected.source !== 'static') return;
    if (!selected.hidden && !window.confirm(tr({
      zh: `从公开曲库移除“${selected.title}”？音频文件会保留，可随时恢复。`,
      en: `Remove “${selected.title}” from the public library? Its audio file will be retained for recovery.`,
    }))) return;
    setBusy(true); setError(null);
    try {
      const updated = selected.hidden
        ? await updateAdminMusicStaticTrack(selected.staticId, {
          title: selected.title, artist: selected.artist,
          album: selected.album ?? '', genre: selected.genre ?? '', hidden: false,
        })
        : await deleteAdminMusicStaticTrack(selected.staticId);
      setTracks((current) => current.map((track) => track.id === selected.id ? { ...track, hidden: updated.hidden } : track));
      void loadMusicLibrary(true);
    } catch {
      setError(tr({ zh: '操作失败', en: 'Action failed' }));
    } finally { setBusy(false); }
  };

  const removeTrack = async () => {
    if (!selected || !isMember || busy || (selected.source === 'static' && (!isAdmin || !selected.staticId)) || !window.confirm(tr({
      zh: `永久删除“${selected.title}”及其音频文件？此操作无法撤销。`,
      en: `Permanently delete “${selected.title}” and its audio file? This cannot be undone.`,
    }))) return;
    setBusy(true); setError(null);
    try {
      if (selected.staticId) await purgeAdminMusicStaticTrack(selected.staticId);
      else if (isAdmin) await deleteAdminMusicTrack(selected.id);
      else await deleteMyMusicTrack(selected.id);
      const next = tracks.filter((track) => track.id !== selected.id);
      setTracks(next);
      void setSelectedId(next[0]?.id ?? null);
      void loadMusicLibrary(true);
    } catch {
      setError(tr({ zh: '删除失败', en: 'Delete failed' }));
    } finally { setBusy(false); }
  };

  return <main className="music-page music-manage-page">
    <header className="music-header">
      <div>
        <h1>{isAdmin ? tr({ zh: '审核与管理', en: 'Review & manage' }) : tr({ zh: '我的上传', en: 'My uploads' })}</h1>
        <p>{isAdmin ? tr({ zh: '管理静态曲库与 Pro 上传内容。', en: 'Manage the library and Pro uploads.' }) : tr({ zh: '可以修改待审核或已退回的投稿，也可以删除自己上传的音乐（包括已发布曲目）。', en: 'Edit pending or returned uploads, or delete your own music, including published tracks.' })}</p>
        <AppLink href="/music" className="music-credits-link">{tr({ zh: '打开音乐播放器', en: 'Open music player' })}<span aria-hidden="true">→</span></AppLink>
      </div>
    </header>

    {membershipLoading ? <p className="music-state">{tr({ zh: '正在确认 Pro 状态…', en: 'Checking Pro status…' })}</p>
      : !isMember ? <p className="music-state">{tr({ zh: 'Pro 可以上传和管理音乐。', en: 'Pro members can upload and manage music.' })}{' '}<button type="button" className="music-text-button" onClick={() => requireMembership()}>{tr({ zh: '上传与管理音乐', en: 'Upload & manage music' })}</button></p>
        : loading ? <ClientLoadStatus label={{ zh: '正在载入曲库…', en: 'Loading library…' }} />
          : <div className="music-manager-layout" ref={layoutRef}>
            <div className="music-manager-list" id={`${prefix}-list`} ref={listRef} aria-label={tr({ zh: '曲库内容', en: 'Library content' })}>
              {!tracks.length && <p className="music-state">{tr({ zh: '曲库为空', en: 'The library is empty' })}</p>}
              {tracks.map((track) => <button key={track.id} type="button" className={track.id === selectedId ? 'music-manager-item is-selected' : 'music-manager-item'} onClick={() => { void setSelectedId(track.id); }}>
                <span>{track.title}</span><small data-status={track.hidden ? 'rejected' : track.status}>{statusLabel(track)}</small>
              </button>)}
            </div>
            <ResizeDivider
              className="music-manager-divider"
              label={tr({ zh: '调整曲目列表宽度', en: 'Resize track list' })}
              aria-controls={`${prefix}-list`}
              getSize={() => listRef.current?.getBoundingClientRect().width ?? 0}
              onResize={(_, requested) => {
                if (!layoutRef.current || !listRef.current) return;
                const width = Math.round(requested);
                const style = layoutRef.current.style;
                style.setProperty('--music-list-width', `${width}px`);
                const applied = Math.round(listRef.current.getBoundingClientRect().width);
                if (applied !== width) style.setProperty('--music-list-width', `${applied}px`);
                return applied;
              }}
            />
            {selected && <form className="music-editor" onSubmit={save} onChange={() => setSaved(null)}>
              <div className="music-editor-grid">
                <label><span>{tr({ zh: '歌曲名', en: 'Title' })}</span><input className="music-editor-control" value={draft.title} required readOnly={!canEdit} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
                <label><span>{tr({ zh: '艺术家', en: 'Artist' })}</span><input className="music-editor-control" value={draft.artist} readOnly={!canEdit} onChange={(event) => setDraft({ ...draft, artist: event.target.value })} /></label>
                <label><span>{tr({ zh: '专辑', en: 'Album' })}</span><input className="music-editor-control" value={draft.album ?? ''} readOnly={!canEdit} onChange={(event) => setDraft({ ...draft, album: event.target.value })} /></label>
                <label><span>{tr({ zh: '分类', en: 'Category' })}</span><input className="music-editor-control" value={draft.genre ?? ''} readOnly={!canEdit} onChange={(event) => setDraft({ ...draft, genre: event.target.value })} /></label>
              </div>
              {selected.source === 'upload' && <>
                <label><span>{tr({ zh: 'LRC 歌词', en: 'LRC lyrics' })}</span><textarea className="music-editor-control" rows={5} value={draft.lyricsLrc ?? ''} readOnly={!canEdit} onChange={(event) => setDraft({ ...draft, lyricsLrc: event.target.value })} /></label>
                {isAdmin && <div className="music-editor-grid">
                  <label><span>{tr({ zh: '审核状态', en: 'Review status' })}</span><select className="music-editor-control" value={status} onChange={(event) => setStatus(event.target.value as MusicTrackStatus)}><option value="pending">{tr({ zh: '待审核', en: 'Pending review' })}</option><option value="published">{tr({ zh: '发布', en: 'Publish' })}</option><option value="rejected">{tr({ zh: '退回修改', en: 'Needs changes' })}</option></select></label>
                  <label><span>{tr({ zh: '审核说明', en: 'Review note' })}</span><input autoComplete="off" className="music-editor-control" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
                </div>}
                {selected.reviewNote && !isAdmin && <p className="music-review-note"><strong>{tr({ zh: '审核说明：', en: 'Review note: ' })}</strong>{selected.reviewNote}</p>}
                {canEdit && <label className="music-file-picker is-secondary"><ImagePlus aria-hidden="true" /><span>{coverFile?.name ?? tr({ zh: '更换封面（可选）', en: 'Replace cover art (optional)' })}</span><input className="music-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { setCoverFile(event.target.files?.[0] ?? null); event.target.value = ''; }} /></label>}
              </>}
              {error && <p className="music-form-error" role="alert">{error}</p>}
              {saved === selected.id && <p className="music-form-success" role="status">{tr({ zh: '更改已保存', en: 'Changes saved' })}</p>}
              <div className="music-dialog-actions">
                {isAdmin && selected.source === 'static' && <button type="button" className="music-text-button" onClick={() => { void toggleStatic(); }} disabled={busy}>{selected.hidden && <RotateCcw aria-hidden="true" />}{selected.hidden ? tr({ zh: '恢复上架', en: 'Restore' }) : tr({ zh: '下架', en: 'Unpublish' })}</button>}
                {(isAdmin || (isMember && selected.source === 'upload')) && <button type="button" className="music-danger-button" onClick={() => { void removeTrack(); }} disabled={busy}><Trash2 aria-hidden="true" />{tr({ zh: '永久删除', en: 'Delete permanently' })}</button>}
                {canEdit && <button type="submit" className="music-primary-button" disabled={busy}>{busy ? tr({ zh: '正在保存…', en: 'Saving…' }) : resubmitting ? tr({ zh: '保存并重新送审', en: 'Save and resubmit' }) : tr({ zh: '保存更改', en: 'Save changes' })}</button>}
              </div>
            </form>}
          </div>}
    {!loading && error && !selected && <p className="music-form-error" role="alert">{error}</p>}
  </main>;
}
