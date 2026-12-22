'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { userErrorMessage } from '@/lib/user-error';
import {
  Check, ChevronDown, Disc3, Download, ImagePlus, ListMusic, MoreHorizontal, Music2, Pause, Pencil, Play, Repeat, Repeat1,
  Shuffle, SkipBack, SkipForward, TextQuote, Trash2, Upload, Volume2,
} from '@app-foundation/icons/lucide';
import { parseAsString, parseAsStringEnum, useQueryState } from 'nuqs';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import { ClearButton } from '@/components/ClearButton';
import SearchInput from '@/components/SearchInput';
import { useMembership } from '@/hooks/useMembership';
import { useRequireMembership } from '@/hooks/useRequireMembership';
import { tr, useLang } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import {
  createMusicTrack, deleteAdminMusicTrack, fetchMusicTrackDownload, purgeAdminMusicStaticTrack, putMusicTrackCover,
  type MusicApiTrack, type MusicMetadataDraft,
} from '@/lib/music-api';
import {
  cycleMusicRepeat, loadMusicLibrary, loadTrackLyrics, nextMusic,
  playMusic, selectMusic, previousMusic, seekMusic, setMusicVolume, toggleMusic,
  toggleMusicShuffle, useMusicPlayer, type LyricLine, type MusicTrack,
  musicAssetUrl,
} from '@/lib/music-player';
import './music.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function formatAudioSize(bytes: number): string {
  return bytes < 1024 ** 2 ? `${Math.ceil(bytes / 1024)} KiB` : `${(bytes / 1024 ** 2).toFixed(1)} MiB`;
}

const oldTrackSizes = new Map<string, Promise<number | null>>();
function readAudioSize(src: string): Promise<number | null> {
  const existing = oldTrackSizes.get(src);
  if (existing) return existing;
  const reading = fetch(musicAssetUrl(src), { method: 'HEAD' }).then((response) => {
    const bytes = Number(response.headers.get('Content-Length'));
    return response.ok && Number.isSafeInteger(bytes) && bytes > 0 ? bytes : null;
  }).catch(() => null).then((bytes) => {
    if (bytes === null) oldTrackSizes.delete(src);
    return bytes;
  });
  oldTrackSizes.set(src, reading);
  return reading;
}

function categoryLabel(value: string): string {
  const labels: Record<string, { zh: string; en: string }> = {
    'film-tv-soundtrack': { zh: '影视原声', en: 'Film & TV scores' },
    'sound-effects': { zh: '音效', en: 'Sound effects' },
    jazz: { zh: '爵士', en: 'Jazz' },
    'piano-classical': { zh: '钢琴与古典', en: 'Piano & classical' },
    electronic: { zh: '电子', en: 'Electronic' },
    'pop-rock': { zh: '流行与摇滚', en: 'Pop & rock' },
    'bgm-assets': { zh: 'BGM 与素材', en: 'BGM & production' },
    'ambient-instrumental': { zh: '轻音乐与纯音乐', en: 'Ambient & instrumental' },
    unclassified: { zh: '未分类', en: 'Unclassified' },
  };
  return labels[value] ? tr(labels[value]) : value;
}

function cleanDraft(draft: MusicMetadataDraft): MusicMetadataDraft {
  return {
    title: draft.title.trim(),
    artist: draft.artist.trim(),
    album: draft.album?.trim() ?? '',
    genre: draft.genre?.trim() ?? '',
    lyricsLrc: draft.lyricsLrc?.trim() ?? '',
  };
}

function MusicUploadDialog({ onClose, onUploaded }: {
  onClose: () => void;
  onUploaded: (track: MusicApiTrack, coverFailed?: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<MusicMetadataDraft>({ title: '', artist: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!audioFile || !draft.title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      let track = await createMusicTrack(audioFile, cleanDraft(draft));
      if (coverFile) {
        try {
          track = await putMusicTrackCover(track.id, coverFile);
        } catch {
          onUploaded(track, true);
          return;
        }
      }
      onUploaded(track);
      ref.current?.close();
    } catch (cause) {
      setError(userErrorMessage(cause, { zh: '上传失败，请重试。', en: 'Upload failed. Please try again.' }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="music-dialog" data-site-surface="dialog"
      aria-labelledby="music-upload-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) ref.current?.close(); }}
    >
      <div className="music-dialog-heading">
        <div>
          <h2 id="music-upload-title">{tr({ zh: '上传音乐', en: 'Upload music' })}</h2>
          <p>{tr({ zh: '提交后由管理员审核，发布前可以修改信息。', en: 'An administrator will review it. You can edit details before publication.' })}</p>
        </div>
        <ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭上传窗口', en: 'Close upload dialog' })} onClick={() => ref.current?.close()} />
      </div>
      <form className="music-editor" onSubmit={submit}>
        <label className="music-file-picker">
          <Upload aria-hidden="true" />
          <span>{audioFile?.name ?? tr({ zh: '选择音频文件', en: 'Choose an audio file' })}</span>
          <input
            className="music-file-input"
            type="file"
            accept=".flac,.mp3,.m4a,.wav,audio/flac,audio/mpeg,audio/mp4,audio/wav,audio/x-wav"
            required
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setAudioFile(file);
              if (file && !draft.title) setDraft((current) => ({ ...current, title: file.name.replace(/\.[^.]+$/, '') }));
            }}
          />
        </label>
        <div className="music-editor-grid">
          <label><span>{tr({ zh: '歌曲名', en: 'Title' })}</span><input autoComplete="off" className="music-editor-control" value={draft.title} required onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
          <label><span>{tr({ zh: '艺术家（可选）', en: 'Artist (optional)' })}</span><input autoComplete="off" className="music-editor-control" value={draft.artist} onChange={(event) => setDraft({ ...draft, artist: event.target.value })} /></label>
          <label><span>{tr({ zh: '专辑', en: 'Album' })}</span><input autoComplete="off" className="music-editor-control" value={draft.album ?? ''} onChange={(event) => setDraft({ ...draft, album: event.target.value })} /></label>
          <label><span>{tr({ zh: '分类', en: 'Category' })}</span><input autoComplete="off" className="music-editor-control" value={draft.genre ?? ''} onChange={(event) => setDraft({ ...draft, genre: event.target.value })} /></label>
        </div>
        <label><span>{tr({ zh: 'LRC 歌词', en: 'LRC lyrics' })}</span><textarea autoComplete="off" className="music-editor-control" rows={6} value={draft.lyricsLrc ?? ''} onChange={(event) => setDraft({ ...draft, lyricsLrc: event.target.value })} /></label>
        <label className="music-file-picker is-secondary">
          <ImagePlus aria-hidden="true" />
          <span>{coverFile?.name ?? tr({ zh: '添加封面（可选）', en: 'Add cover art (optional)' })}</span>
          <input className="music-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} />
        </label>
        {error && <p className="music-form-error" role="alert">{error}</p>}
        <div className="music-dialog-actions">
          <button type="button" className="music-text-button" onClick={() => ref.current?.close()}>{tr({ zh: '取消', en: 'Cancel' })}</button>
          <button type="submit" className="music-primary-button" disabled={busy || !audioFile}>
            {busy ? tr({ zh: '正在上传…', en: 'Uploading…' }) : tr({ zh: '提交审核', en: 'Submit for review' })}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Cover({ track, small = false }: { track: MusicTrack | null; small?: boolean }) {
  if (track?.cover) {
    return <img className={small ? 'music-cover is-small' : 'music-cover'} src={musicAssetUrl(track.cover)} alt={track.title} />;
  }
  return (
    <span className={small ? 'music-cover-placeholder is-small' : 'music-cover-placeholder'} aria-hidden="true">
      <Disc3 />
    </span>
  );
}

function SyncedLyrics({ track, time }: { track: MusicTrack | null; time: number }) {
  const [lines, setLines] = useState<LyricLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(true);
  const activeIndex = useMemo(() => {
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      if (time >= lines[index].time) return index;
    }
    return -1;
  }, [lines, time]);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLines([]);
    setLoading(Boolean(track));
    setFollowing(true);
    if (track) void loadTrackLyrics(track).then((next) => {
      if (active) { setLines(next); setLoading(false); }
    });
    return () => { active = false; };
  }, [track]);

  useEffect(() => {
    const container = scroller.current;
    if (!container || !following) return;
    const center = () => {
      const line = container.querySelector<HTMLElement>('[aria-current="true"]');
      if (!line || !container.clientHeight) return;
      // Scroll only the lyrics pane; scrollIntoView also moves the entire page.
      container.scrollTo({
        top: container.scrollTop + line.getBoundingClientRect().top - container.getBoundingClientRect().top
          - (container.clientHeight - line.clientHeight) / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    };
    center();
    const resize = new ResizeObserver(center);
    resize.observe(container);
    return () => resize.disconnect();
  }, [activeIndex, following, lines]);

  if (!track) return <div className="music-lyrics-empty"><Music2 aria-hidden="true" /></div>;
  if (lines.length === 0) {
    return (
      <div className="music-lyrics-empty">
        <span>{loading ? <LoadingIndicator>{tr({ zh: '正在载入歌词…', en: 'Loading lyrics…' })}</LoadingIndicator> : tr({ zh: '这首歌暂时没有同步歌词', en: 'No synced lyrics for this track' })}</span>
      </div>
    );
  }
  return (
    <>
    <div ref={scroller} className="music-lyrics-lines" aria-label={tr({ zh: '同步歌词', en: 'Synced lyrics' })}
      onWheel={() => setFollowing(false)} onTouchStart={() => setFollowing(false)}>
      {lines.map((line, index) => (
        <button
          key={`${line.time}-${index}`}
          type="button"
          className="music-lyric-line"
          aria-current={index === activeIndex ? 'true' : undefined}
          onClick={() => { seekMusic(line.time); setFollowing(true); }}
        >
          {line.text}
        </button>
      ))}
    </div>
    {!following && <button type="button" className="music-follow-button" onClick={() => setFollowing(true)}>
      {tr({ zh: '跟随歌词', en: 'Follow lyrics' })}
    </button>}
    </>
  );
}

export default function MusicPage() {
  useLang();
  const player = useMusicPlayer();
  const { isMember, loading: membershipLoading } = useMembership();
  const requireMembership = useRequireMembership(isMember);
  const isAdmin = useIsAdmin();
  const [sharedTrack] = useQueryState('track', parseAsString.withDefault(''));
  useEffect(() => { if (sharedTrack) void selectMusic(sharedTrack); }, [sharedTrack]);
  const [query, setQuery] = useQueryState('q', parseAsString.withDefault(''));
  const [genre, setGenre] = useQueryState('genre', parseAsString.withDefault(''));
  const [view, setView] = useQueryState('view', parseAsStringEnum(['library', 'player', 'lyrics']).withDefault('library').withOptions({ history: 'push' }));
  const [dialog, setDialog] = useState<'upload' | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selection, setSelection] = useState<Map<string, MusicTrack> | null>(null);
  const [actionMessage, setActionMessage] = useState<'uploaded' | 'uploadedWithoutCover' | 'downloaded' | 'deleted' | 'error' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const current = player.tracks.find((track) => track.id === player.currentId) ?? null;
  const artworkTouch = useRef<{ x: number; y: number } | null>(null);
  const trackList = useRef<HTMLDivElement>(null);
  const [readSizes, setReadSizes] = useState<Record<string, number>>({});

  useEffect(() => { void loadMusicLibrary(); }, []);

  const genres = useMemo(
    () => [...new Set(player.tracks.map((track) => track.genre).filter((value): value is string => Boolean(value)))].sort(),
    [player.tracks],
  );
  const visibleTracks = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return player.tracks.filter((track) => {
      if (genre && track.genre !== genre) return false;
      if (!needle) return true;
      return `${track.title}\n${track.artist}\n${track.album ?? ''}`.toLocaleLowerCase().includes(needle);
    });
  }, [genre, player.tracks, query]);
  const selecting = isAdmin && selection !== null;
  const selectedCount = selection?.size ?? 0;
  const allVisibleSelected = Boolean(selection && visibleTracks.length && visibleTracks.every((track) => selection.has(track.id)));

  const toggleSelected = (track: MusicTrack) => {
    setSelection((previous) => {
      if (!previous) return previous;
      const next = new Map(previous);
      if (next.has(track.id)) next.delete(track.id);
      else next.set(track.id, track);
      return next;
    });
  };

  const toggleVisible = () => {
    setSelection((previous) => {
      if (!previous) return previous;
      const next = new Map(previous);
      for (const track of visibleTracks) {
        if (allVisibleSelected) next.delete(track.id);
        else next.set(track.id, track);
      }
      return next;
    });
  };

  useEffect(() => {
    const list = trackList.current;
    if (!list) return;
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
        observer.unobserve(entry.target);
        const src = entry.target.dataset.audioSrc;
        if (src) void readAudioSize(src).then((bytes) => {
          if (active && bytes !== null) {
            setReadSizes((sizes) => sizes[src] === bytes ? sizes : { ...sizes, [src]: bytes });
          }
        });
      }
    }, { root: list });
    list.querySelectorAll('[data-audio-src]').forEach((row) => observer.observe(row));
    return () => { active = false; observer.disconnect(); };
  }, [visibleTracks, view]);

  const RepeatIcon = player.repeat === 'one' ? Repeat1 : Repeat;
  const repeatLabel = player.repeat === 'off'
    ? tr({ zh: '循环关闭', en: 'Repeat off' })
    : player.repeat === 'all'
      ? tr({ zh: '列表循环', en: 'Repeat all' })
      : tr({ zh: '单曲循环', en: 'Repeat one' });

  const downloadCurrent = async () => {
    if (!current || downloading || !requireMembership()) return;
    setDownloading(true);
    setActionMessage(null);
    setActionError(null);
    try {
      const blob = await fetchMusicTrackDownload(current.databaseId || current.id, current.databaseId ? 'uploaded' : 'static');
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      const extension = /\.(mp3|m4a|flac|wav)(?:[?#]|$)/i.exec(current.src)?.[1];
      anchor.download = current.downloadFilename || `${current.title}${extension ? `.${extension}` : ''}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setActionMessage('downloaded');
    } catch (cause) {
      setActionError(userErrorMessage(cause, { zh: '下载失败，请重试。', en: 'Download failed. Please try again.' }));
      setActionMessage('error');
    } finally {
      setDownloading(false);
    }
  };

  const deleteCurrent = async () => {
    if (!isAdmin || !current?.databaseId || deleting || !window.confirm(tr({
      zh: `永久删除“${current.title}”？此操作无法撤销。`,
      en: `Permanently delete “${current.title}”? This cannot be undone.`,
    }))) return;
    setDeleting(true);
    setActionMessage(null);
    setActionError(null);
    try {
      await deleteAdminMusicTrack(current.databaseId);
      await loadMusicLibrary(true);
      setActionMessage('deleted');
    } catch (cause) {
      setActionError(userErrorMessage(cause, { zh: '删除失败，请重试。', en: 'Delete failed. Please try again.' }));
      setActionMessage('error');
    } finally {
      setDeleting(false);
    }
  };

  const deleteSelection = async () => {
    if (!isAdmin || !selection?.size || deleting || !window.confirm(tr({
      zh: `永久删除选中的 ${selectedCount} 首歌曲及其音频文件？此操作无法撤销。`,
      en: `Permanently delete the ${selectedCount} selected tracks and their audio files? This cannot be undone.`,
    }))) return;

    setDeleting(true);
    setActionMessage(null);
    setActionError(null);
    const tracks = [...selection.values()];
    const failed = new Map<string, MusicTrack>();
    try {
      for (let offset = 0; offset < tracks.length; offset += 3) {
        const batch = tracks.slice(offset, offset + 3);
        const results = await Promise.allSettled(batch.map((track) => track.databaseId
          ? deleteAdminMusicTrack(track.databaseId) : purgeAdminMusicStaticTrack(track.id)));
        for (const [index, result] of results.entries()) {
          if (result.status === 'rejected') failed.set(batch[index].id, batch[index]);
        }
      }
      if (failed.size < tracks.length) await loadMusicLibrary(true);
      setSelection(failed.size ? failed : null);
      if (failed.size) {
        const succeeded = tracks.length - failed.size;
        setActionError(tr({
          zh: `已删除 ${succeeded} 首，${failed.size} 首未能删除。失败曲目仍处于选中状态，可重试。`,
          en: `Deleted ${succeeded} tracks. ${failed.size} could not be deleted and are still selected for retry.`,
        }));
        setActionMessage('error');
      } else {
        setActionMessage('deleted');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="music-page" data-view={view}>
      <header className="music-header">
        <div className="music-heading-copy page-back-heading">
          <div className="page-back-row"><BackHome /></div>
          <h1>{tr({ zh: '音乐', en: 'Music' })}</h1>
        </div>
        <button type="button" className="music-collapse music-transport-button" onClick={() => { void setView(null, { history: 'replace' }); }}
          aria-label={tr({ zh: '收起播放器', en: 'Collapse player' })}><ChevronDown /></button>
        <span className="music-mobile-heading">{tr({ zh: '正在播放', en: 'Now playing' })}</span>
      </header>

      <div className="music-workspace">
        <section className="music-library" aria-labelledby="music-library-title">
          <div className="music-section-heading">
            <h2 id="music-library-title">{tr({ zh: '歌曲', en: 'Songs' })}</h2>
            <div className="music-library-heading-actions">
            {isAdmin && <button type="button" className="music-text-button" aria-pressed={selecting} disabled={deleting}
              onClick={() => setSelection(selecting ? null : new Map())}>
              {selecting ? tr({ zh: '取消选择', en: 'Cancel selection' }) : tr({ zh: '选择', en: 'Select' })}
            </button>}
            <details className="music-library-more">
              <summary aria-label={tr({ zh: '曲库选项', en: 'Library options' })}><MoreHorizontal size={22} /></summary>
              <div className="music-library-actions">
                {!membershipLoading && <>
                  <button type="button" className="music-text-button" onClick={() => { if (requireMembership()) setDialog('upload'); }}>
                    <Upload aria-hidden="true" />{tr({ zh: '上传音乐', en: 'Upload music' })}
                  </button>
                  <AppLink href="/music/manage" prefetch={false} className="music-text-button" onClick={event => { if (!requireMembership()) event.preventDefault(); }}>
                    <ListMusic aria-hidden="true" />{isAdmin ? tr({ zh: '审核与管理', en: 'Review & manage' }) : tr({ zh: '我的上传', en: 'My uploads' })}
                  </AppLink>
                </>}
                <AppLink href="/credits" prefetch={false} className="music-text-button">{tr({ zh: '开源项目与致谢', en: 'Open-source credits' })}</AppLink>
              </div>
            </details>
            </div>
          </div>
          <div className="music-filters">
            <SearchInput
              value={query}
              onChange={(value) => { void setQuery(value || null); }}
              placeholder={tr({ zh: '搜索歌曲、歌手、专辑', en: 'Search songs, artists, albums' })}
              className="music-search"
              inputClassName="music-search-input"
              type="search"
            />
            {genres.length > 0 && (
              <select
                className="music-genre-select"
                value={genre}
                onChange={(event) => { void setGenre(event.target.value || null); }}
                aria-label={tr({ zh: '音乐分类', en: 'Music category' })}
              >
                <option value="">{tr({ zh: '全部分类', en: 'All categories' })}</option>
                {genres.map((value) => <option key={value} value={value}>{categoryLabel(value)}</option>)}
              </select>
            )}
          </div>
          {selecting && <div className="music-selection-actions">
            <button type="button" className="music-text-button" disabled={deleting || !visibleTracks.length} onClick={toggleVisible}>
              {allVisibleSelected ? tr({ zh: '取消全选当前结果', en: 'Deselect results' }) : tr({ zh: '全选当前结果', en: 'Select results' })}
            </button>
            <button type="button" className="music-danger-button" disabled={deleting || selectedCount === 0} onClick={() => { void deleteSelection(); }}>
              <Trash2 aria-hidden="true" />{deleting
                ? tr({ zh: '正在删除…', en: 'Deleting…' })
                : tr({ zh: `删除所选（${selectedCount}）`, en: `Delete selected (${selectedCount})` })}
            </button>
          </div>}
          {actionMessage && (
            <p className={actionMessage === 'error' ? 'music-form-error music-action-message' : 'music-form-success music-action-message'} role="status">
              {actionMessage === 'uploaded' && tr({ zh: '已提交审核，可在“我的上传”查看进度。', en: 'Submitted for review. Follow its progress in My uploads.' })}
              {actionMessage === 'uploadedWithoutCover' && tr({ zh: '音乐已提交审核，但封面上传失败，可在“我的上传”中补传。', en: 'The track was submitted, but its cover failed to upload. Add it from My uploads.' })}
              {actionMessage === 'downloaded' && tr({ zh: '下载已开始', en: 'Download started' })}
              {actionMessage === 'deleted' && tr({ zh: '音乐已删除', en: 'Track deleted' })}
              {actionMessage === 'error' && (actionError ?? tr({ zh: '操作失败，请稍后重试。', en: 'The action failed. Try again later.' }))}
            </p>
          )}
          <div className="music-track-list" ref={trackList}>
            {player.status === 'loading' && <p className="music-state"><LoadingIndicator>{tr({ zh: '正在载入曲库…', en: 'Loading library…' })}</LoadingIndicator></p>}
            {player.status === 'error' && (
              <div className="music-state"><p>{tr({ zh: '曲库载入失败', en: 'Could not load the library' })}</p>
                <button type="button" className="music-text-button" onClick={() => { void loadMusicLibrary(true); }}>{tr({ zh: '重试', en: 'Try again' })}</button>
              </div>
            )}
            {player.status === 'ready' && player.error && (
              <p className="music-state">{tr({ zh: '这首歌无法播放，请尝试其他歌曲。', en: 'This track could not be played. Try another track.' })}</p>
            )}
            {player.status === 'ready' && visibleTracks.length === 0 && (
              <p className="music-state">{tr({ zh: '没有匹配的歌曲', en: 'No matching tracks' })}</p>
            )}
            {visibleTracks.map((track, index) => {
              const isCurrent = track.id === current?.id;
              const selected = selecting && Boolean(selection?.has(track.id));
              const bytes = track.audioSizeBytes ?? readSizes[track.src];
              const canReadSize = !track.databaseId && bytes == null && track.src.startsWith('/music/library/tracks/');
              return (
                <div key={track.id} className={`music-track-row${isCurrent ? ' is-current' : ''}${selected ? ' is-selected' : ''}`} data-audio-src={canReadSize ? track.src : undefined}>
                  <button
                    type="button"
                    className="music-track"
                    onClick={() => {
                      if (selecting) toggleSelected(track);
                      else { void playMusic(track.id); void setView('player'); }
                    }}
                    role={selecting ? 'checkbox' : undefined}
                    aria-checked={selecting ? selected : undefined}
                    aria-current={isCurrent && !selecting ? 'true' : undefined}
                    disabled={selecting && deleting}
                  >
                    {selecting
                      ? <span className="music-track-check" aria-hidden="true">{selected && <Check size={13} />}</span>
                      : <span className="music-track-index">{isCurrent && player.playing ? <Music2 size={14} /> : index + 1}</span>}
                    <Cover track={track} small />
                    <span className="music-track-copy">
                      <strong>{track.title}</strong>
                      <span>{track.artist || tr({ zh: '未知艺术家', en: 'Unknown artist' })}{track.album ? ` — ${track.album}` : ''}</span>
                    </span>
                    <span className="music-track-meta">
                      <span>{track.duration ? formatTime(track.duration) : ''}</span>
                      <span>{bytes ? formatAudioSize(bytes) : '—'}</span>
                    </span>
                  </button>
                  {isAdmin && !selecting && <AppLink
                    href={`/music/manage?track=${encodeURIComponent(track.databaseId ?? `static:${track.id}`)}`}
                    prefetch={false}
                    className="music-track-edit"
                    aria-label={tr({ zh: `编辑“${track.title}”`, en: `Edit “${track.title}”` })}
                  ><Pencil size={16} aria-hidden="true" /></AppLink>}
                </div>
              );
            })}
          </div>
        </section>

        <section className="music-now" aria-labelledby="music-now-title">
          {sharedTrack && player.status === 'ready' && !player.tracks.some(track => track.id === sharedTrack) && <p className="music-state" role="status">{tr({ zh: '分享的歌曲已不可用，请从曲库选择其他歌曲。', en: 'The shared track is unavailable. Choose another track from the library.' })}</p>}
          <div className="music-artwork-wrap"
            onTouchStart={(event) => { artworkTouch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
            onTouchCancel={() => { artworkTouch.current = null; }}
            onTouchEnd={(event) => {
              const start = artworkTouch.current;
              artworkTouch.current = null;
              const end = event.changedTouches[0];
              if (!start || !end || !current) return;
              const dx = end.clientX - start.x;
              if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(end.clientY - start.y) * 1.5) {
                if (dx < 0) void nextMusic(); else void previousMusic();
              }
            }}><Cover track={current} /></div>
          <div className="music-now-copy" aria-live="polite">
            <h2 id="music-now-title">{current?.title ?? tr({ zh: '选择一首歌', en: 'Choose a track' })}</h2>
            <p>{current ? (current.artist || tr({ zh: '未知艺术家', en: 'Unknown artist' })) : tr({ zh: '你的 CubeRoot 曲库', en: 'Your CubeRoot library' })}</p>
          </div>

          {current && (
            <details className="music-current-more"><summary aria-label={tr({ zh: '歌曲选项', en: 'Track options' })}><MoreHorizontal size={22} /></summary>
            <div className="music-current-actions">
              {!membershipLoading && (
                <button type="button" className="music-text-button" onClick={() => { void downloadCurrent(); }} disabled={downloading}>
                  <Download aria-hidden="true" />
                  {downloading ? tr({ zh: '正在下载…', en: 'Downloading…' }) : tr({ zh: '下载', en: 'Download' })}
                </button>
              )}
              {isAdmin && current.databaseId && (
                <>
                  <AppLink href={`/music/manage?track=${encodeURIComponent(current.databaseId)}`} prefetch={false} className="music-text-button">
                    <Pencil aria-hidden="true" />{tr({ zh: '编辑', en: 'Edit' })}
                  </AppLink>
                  <button type="button" className="music-danger-button" onClick={() => { void deleteCurrent(); }} disabled={deleting}>
                    <Trash2 aria-hidden="true" />{deleting ? tr({ zh: '正在删除…', en: 'Deleting…' }) : tr({ zh: '删除', en: 'Delete' })}
                  </button>
                </>
              )}
            </div>
            </details>
          )}

          <div className="music-progress">
            <input
              className="music-progress-input"
              type="range" min={0} max={Math.max(1, player.duration)} step={0.1}
              value={Math.min(player.currentTime, Math.max(1, player.duration))}
              onChange={(event) => seekMusic(Number(event.target.value))}
              aria-label={tr({ zh: '播放进度', en: 'Playback progress' })}
              disabled={!current}
            />
            <div><span>{formatTime(player.currentTime)}</span><span>{formatTime(player.duration)}</span></div>
          </div>

          <div className="music-transport">
            <button type="button" className={player.shuffle ? 'music-transport-button is-active' : 'music-transport-button'} onClick={toggleMusicShuffle}
              aria-pressed={player.shuffle} aria-label={tr({ zh: '随机播放', en: 'Shuffle' })}>
              <Shuffle size={18} />
            </button>
            <button type="button" className="music-transport-button" disabled={!current} onClick={() => { void previousMusic(); }} aria-label={tr({ zh: '上一首', en: 'Previous track' })}>
              <SkipBack size={22} fill="currentColor" />
            </button>
            <button type="button" className="music-transport-button music-main-play" onClick={toggleMusic} disabled={!current}
              aria-label={player.playing ? tr({ zh: '暂停', en: 'Pause' }) : tr({ zh: '播放', en: 'Play' })}>
              {player.playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>
            <button type="button" className="music-transport-button" disabled={!current} onClick={() => { void nextMusic(); }} aria-label={tr({ zh: '下一首', en: 'Next track' })}>
              <SkipForward size={22} fill="currentColor" />
            </button>
            <button type="button" className={player.repeat === 'off' ? 'music-transport-button' : 'music-transport-button is-active'} onClick={cycleMusicRepeat}
              aria-label={repeatLabel} title={repeatLabel}>
              <RepeatIcon size={18} />
            </button>
          </div>

          <label className="music-volume">
            <Volume2 size={17} aria-hidden="true" />
            <span className="sr-only">{tr({ zh: '音量', en: 'Volume' })}</span>
            <input className="music-volume-input" type="range" min={0} max={1} step={0.01} value={player.volume}
              onChange={(event) => setMusicVolume(Number(event.target.value))} />
          </label>
          {player.error && <p className="music-play-error" role="status">{tr({ zh: '播放失败，请尝试下一首', en: 'Playback failed. Try the next track.' })}</p>}
          <div className="music-view-controls">
            <button type="button" className="music-text-button music-lyrics-toggle" aria-pressed={view === 'lyrics'}
              onClick={() => { void setView(view === 'lyrics' ? 'player' : 'lyrics'); }}>
              <TextQuote />{tr({ zh: '歌词', en: 'Lyrics' })}
            </button>
            <button type="button" className="music-text-button music-library-toggle" onClick={() => { void setView(null, { history: 'replace' }); }}>
              <ListMusic />{tr({ zh: '歌曲', en: 'Songs' })}
            </button>
          </div>
        </section>

        <section className="music-lyrics" aria-labelledby="music-lyrics-title">
          <div className="music-section-heading">
            <h2 id="music-lyrics-title">{tr({ zh: '歌词', en: 'Lyrics' })}</h2>
          </div>
          <SyncedLyrics key={current?.id ?? 'empty'} track={current} time={player.currentTime} />
        </section>
      </div>
      {current && <div className="music-mini-player">
        <button type="button" className="music-mini-track" onClick={() => { void setView('player'); }} aria-label={tr({ zh: `打开播放器：${current.title}`, en: `Open player: ${current.title}` })}>
          <Cover track={current} small />
          <span className="music-track-copy"><strong>{current.title}</strong><span>{current.artist || tr({ zh: '未知艺术家', en: 'Unknown artist' })}</span></span>
        </button>
        <button type="button" className="music-transport-button" onClick={toggleMusic} aria-label={player.playing ? tr({ zh: '暂停', en: 'Pause' }) : tr({ zh: '播放', en: 'Play' })}>
          {player.playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
        </button>
        <button type="button" className="music-transport-button" onClick={() => { void nextMusic(); }} aria-label={tr({ zh: '下一首', en: 'Next track' })}><SkipForward size={22} fill="currentColor" /></button>
      </div>}
      {dialog === 'upload' && (
        <MusicUploadDialog
          onClose={() => setDialog(null)}
          onUploaded={(_track, coverFailed) => {
            setActionMessage(coverFailed ? 'uploadedWithoutCover' : 'uploaded');
            setDialog(null);
          }}
        />
      )}
    </main>
  );
}
