'use client';
import { useCallback, useEffect, useId, useState, useRef } from 'react';
import { captureName, isReviewCapture, reviewScreenshots, type PublicationAction, REVIEW_MIMES, REVIEW_MAX_FILE, REVIEW_MAX_FILES,
  type ReviewFile, type TimingReview } from '@cuberoot/shared/timing-review';
import { MediaProgress } from './SharedFrame';
import SettingsDialog from '@/components/SettingsDialog';
import type { WcaCompetition } from '@/lib/wca-person-api';
import { AttemptHeading, Measurement, Judgment } from './ReviewResult';
import { summarizeIssues } from './judging';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import CaptureSelect from './CaptureSelect';
import { useT } from '@/hooks/useT';
import { type ReviewImages, readFile, save, remove, ReviewError } from './review';

type Media = ReviewFile | File;
function isVideoFrame(file: Media) {
  return 'mime' in file && isReviewCapture(file) && file.name.startsWith('video-');
}

function mediaGroup(file: Media) {
  if (isVideoFrame(file)) return 'frames';
  if (('mime' in file ? file.mime : file.type).startsWith('video/')) return 'videos';
  return 'mime' in file && isReviewCapture(file) ? 'pages' : 'pictures';
}

function Preview({ imageCache, file, discard, enlarge, register }: {
  imageCache: ReviewImages; file: Media; register: (file: Media, url: string) => void; discard: () => void; enlarge: () => void;
}) {
  const t = useT();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const [percent, progress] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const image = ('mime' in file ? file.mime : file.type).startsWith('image/');
  const [show, setShow] = useState(image);
  const frame = 'mime' in file && isReviewCapture(file) ? captureName.exec(file.name) : null;
  const clean = isVideoFrame(file);
  const caption = frame ? (frame[2] === 'start' ? t('起表帧', 'Start frame') : t('拍表帧', 'Stop frame')) + ' #' + frame[3] : file.name;
  useEffect(() => {
    if (!show) return;
    const controller = new AbortController();
    const source = Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      if (!('mime' in file)) return file;
      return image ? imageCache.read(file, controller.signal, clean, progress) : readFile(file, controller.signal, progress);
    });
    source.then(data => {
      if (!controller.signal.aborted) setBlob(data);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [file, show, clean, image, imageCache, attempt]);
  useEffect(() => {
    if (!blob) return;
    setFailed(false);
    const href = URL.createObjectURL(blob);
    setUrl(href);
    if (image) register(file, href);
    return () => {
      URL.revokeObjectURL(href);
      setUrl('');
      if (image) register(file, '');
    };
  }, [blob, file, image, register]);
  return <div className="trv-file">
    {url ? image ? <button type="button" className="trv-thumbnail" onClick={enlarge} aria-label={t('查看大图', 'Enlarge image')}>
      <img src={url} alt={caption} /></button> : <video controls preload="metadata" src={url} />
      : !show ? <button className="btn-secondary" type="button" onClick={() => setShow(true)}>{t('查看视频', 'Load video')}</button>
        : <MediaProgress percent={percent} label={caption} failed={failed}
          retry={() => { setBlob(null); setFailed(false); progress(0); setAttempt(n => n + 1); }} />}
    <ClearButton className="trv-file-remove touch-target" ariaLabel={t('移除', 'Remove')} onClick={discard} />
    {!frame && <div className="trv-bar"><span>{caption}</span></div>}
  </div>;
}

export default function Editor({ imageCache, person, initial, close, update, count, competition, inline = false, onDirtyChange, onZoomChange }: {
  imageCache: ReviewImages;
  competition?: Pick<WcaCompetition, 'name' | 'country_iso2' | 'start_date'>;
  person: string;
  initial: TimingReview;
  close: () => void;
  update: (r: TimingReview, deleted?: boolean) => void;
  count: () => void;
  inline?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onZoomChange?: (zoomed: boolean) => void;
}) {
  const t = useT();
  const [row, set] = useState(initial);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [percent, progress] = useState(0);
  const [error, setError] = useState('');
  const [deleting, confirmDelete] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const [named, setNamed] = useState(!!initial.publication?.reporter);
  const [screenshots, setScreenshots] = useState(!!initial.publication?.screenshots);
  const hasScreenshots = Object.keys(reviewScreenshots(row)).length > 0;
  const changed = named !== !!initial.publication?.reporter || screenshots !== !!initial.publication?.screenshots;
  const dirty = changed || initial !== row || !!files.length;
  const saveHintId = useId();
  const saveHint = deleting ? t('请先取消删除，再保存', 'Cancel deletion before saving.') : '';
  async function submit(deletion = false) {
    const publicationAction: PublicationAction | undefined = !changed ? undefined
      : named || screenshots ? { action: 'visibility', named, screenshots } : { action: 'withdraw' };
    if (saving) return;
    setError('');
    setSaving(true);
    const { signal } = controller.current = new AbortController();
    try {
      if (deletion) {
        await remove(person, initial, signal);
        update(initial, true);
      } else update(await save(person, row, files, signal, { images: imageCache, progress, publicationAction }));
    } catch (e) {
      if (signal.aborted) return;
      setSaving(false);
      setError(e instanceof ReviewError && e.status === 429 ? t('操作频繁，请稍后再试', 'Too many requests. Try again shortly.')
        : e instanceof ReviewError && e.status === 409 ? t('记录已变更，请刷新后重新确认再保存', 'Review changed. Reload before saving.')
        : t('保存失败，请检查帧号、附件和网络连接', 'Save failed. Check frame numbers, files and connection.'));
    }
  }
  const [zoom, setZoom] = useState<Media | null>(null);
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => { onDirtyChange?.(false); };
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    onZoomChange?.(!!zoom);
    return () => { onZoomChange?.(false); };
  }, [zoom, onZoomChange]);
  const [captureKind, setCaptureKind] = useState<'frames' | 'pages'>('frames');
  const clean = row.files.filter(isVideoFrame);
  const media: Media[] = [...row.files, ...files];
  const pages = media.filter(file => mediaGroup(file) === 'pages');
  const activeCapture: 'frames' | 'pages' = captureKind === 'pages' && pages.length
    ? 'pages'
    : clean.length ? 'frames' : 'pages';
  const activeCaptures = activeCapture === 'frames' ? clean : pages;
  const headings = {
    pictures: t('补充图片', 'Additional images'),
    videos: t('视频', 'Videos'),
  };
  // Stay inside the same visibility group when moving between images.
  const images = zoom ? media.filter(f => mediaGroup(f) === mediaGroup(zoom)) : [];
  const index = zoom ? images.indexOf(zoom) : -1;
  const [urls, setUrls] = useState(new Map<Media, string>());
  const largeUrl = zoom && urls.get(zoom);
  const register = useCallback((file: Media, url: string) => {
    setUrls(current => {
      const next = new Map(current);
      if (url) next.set(file, url);
      else next.delete(file);
      return next;
    });
  }, []);
  const preview = (f: Media) => <Preview key={'id' in f ? f.id : files.indexOf(f) + f.name}
    imageCache={imageCache} file={f} register={register} enlarge={() => setZoom(f)} discard={() => {
      if ('id' in f && isReviewCapture(f)) setScreenshots(false);
      if ('id' in f) set({ ...row, files: row.files.filter(item => item !== f) });
      else setFiles(files.filter(item => item !== f));
    }} />;
  const title = t('数帧', 'Frame count');
  const recommendation = row.issues.length ? (row.recommendation || summarizeIssues(row).recommendation) : '';
  const editorHead = (
    <div className="trv-editor-head">
      <button className="btn-secondary" type="button" disabled={dirty || saving} onClick={count}>
        {t('开始数帧', 'Count frames')}
      </button>
      {row.issues.length > 0 && (
        <div className="trv-verdict-badge" role="status" aria-atomic="true"
          data-severity={recommendation === 'DNF' ? 'dnf' : recommendation ? 'penalty' : 'tbd'}>
          <span>{t('建议判罚', 'Suggested penalty')}</span>
          <strong>{recommendation || t('待定', 'TBD')}</strong>
        </div>
      )}
    </div>
  );
  const zoomContent = zoom && (
    <div className="trv">
      <div className="trv-bar">
        <button type="button" className="btn-secondary" onClick={() => setZoom(null)}>{t('返回记录', 'Back to review')}</button>
        <strong>{index + 1} / {images.length}</strong>
        <button type="button" className="btn-secondary" disabled={!index || !urls.has(images[index-1])} onClick={() => setZoom(images[index-1])}>{t('上一张', 'Previous')}</button>
        <button type="button" className="btn-secondary" disabled={!urls.has(images[index+1])} onClick={() => setZoom(images[index+1])}>{t('下一张', 'Next')}</button>
      </div>
      {largeUrl && <img src={largeUrl} alt={zoom.name} />}
    </div>
  );
  const formContent = (
    <form className="trv" autoComplete="off" onSubmit={e => {
      e.preventDefault();
      if (saveHint) return;
      if (initial.version > 0 && !dirty) { close(); return; }
      void submit();
    }}>
      <fieldset disabled={saving}>
        {!inline && <AttemptHeading row={row} competition={competition} />}
        <Measurement row={row} showState={false} />
        {(clean.length > 0 || pages.length > 0) && (
          <div className="trv">
            <CaptureSelect
              value={activeCapture}
              hasFrames={clean.length > 0}
              hasPages={pages.length > 0}
              onChange={setCaptureKind}
            />
            <div className="trv-grid">{activeCaptures.map(preview)}</div>
          </div>
        )}
        {(['pictures', 'videos'] as const).map(kind => {
          const items = media.filter(file => mediaGroup(file) === kind);
          return items.length > 0 && <div className="trv" key={kind}>
            <strong>{headings[kind]}</strong>
            <div className="trv-grid">{items.map(preview)}</div>
          </div>;
        })}
        <label>{t('补充图片或视频', 'Add images or videos')}
          <input type="file" multiple accept={REVIEW_MIMES.join(',')} onChange={e => {
            // Reserve generated names so uploaded files cannot appear as clean captures.
            const add = Array.from(e.target.files ?? [], f => captureName.test(f.name)
              ? new File([f], 'upload-' + f.name, { type: f.type }) : f);
            e.target.value = '';
            if (add.some(f => f.size > REVIEW_MAX_FILE)) {
              setError(t('每个文件最多 256 MiB', 'Each file must be 256 MiB or smaller.'));
            } else if (add.length + files.length + row.files.length > REVIEW_MAX_FILES ||
              add.some(f => !f.size || !REVIEW_MIMES.some(m => m === f.type))) {
              setError(t('请检查格式、大小和数量，最多 12 个附件', 'Check type, size and count. Up to 12 files.'));
            } else {
              setFiles([...files, ...add]);
              setError('');
            }
          }} /></label>
        <label>{t('备注', 'Notes')}
          <textarea rows={3} maxLength={10000} value={row.notes} onChange={e => {
            set({ ...row, notes: e.target.value });
          }} />
        </label>
        <Judgment row={row} onChange={selection => {
          set({ ...row, ...selection, ...summarizeIssues(selection) });
        }} />
        <section className="trv trv-publish" aria-label={t('公开设置', 'Visibility')}>
          <div className="trv-bar">
            <BoolToggle label={t('公开我的信息', 'Show my info')} value={named} onChange={setNamed} />
            <BoolToggle label={t('公开视频截图', 'Show video screenshots')} value={screenshots}
              disabled={!hasScreenshots} onChange={setScreenshots} />
          </div>
        </section>
        {error && <span role="alert">{error}</span>}
        <div className="trv-bar">
          {initial.version > 0 && <button type="button" className="trv-remove" onClick={() => deleting ? void submit(true) : confirmDelete(true)}>
            {deleting ? t('确认删除（含所有附件）', 'Confirm deletion including files') : t('删除', 'Delete')}</button>}
          {deleting && <button className="btn-secondary" type="button" onClick={() => confirmDelete(false)}>{t('取消', 'Cancel')}</button>}
          {!saving && saveHint && <small id={saveHintId} className="trv-save-hint" role="status">{saveHint}</small>}
          <button className="btn-primary" type="submit" disabled={!!saveHint}
            aria-describedby={!saving && saveHint ? saveHintId : undefined}>
            {saving ? t('保存中 ', 'Saving ') + (files.length ? percent + '%' : '') : t('保存', 'Save')}</button>
        </div>
      </fieldset>
    </form>
  );
  if (inline) {
    return (
      <section className="trv trv-inline" aria-label={title}>
        {editorHead}
        {formContent}
        {zoom && (
          <SettingsDialog label={zoom.name} heading panelClassName="trv-large" onClose={() => setZoom(null)}>
            {zoomContent}
          </SettingsDialog>
        )}
      </section>
    );
  }
  return (
    <SettingsDialog label={zoom ? zoom.name : title}
      heading={zoom ? true : editorHead}
      panelClassName={zoom ? 'trv-large' : 'trv-editor'} dismissDisabled={saving} onClose={close}
      onBeforeClose={() => {
        if (zoom) { setZoom(null); return false; }
        return !saving && (!dirty || window.confirm(t('放弃未保存的更改？', 'Discard unsaved changes?')));
      }}>
      {zoomContent}
      <div hidden={!!zoom}>{formContent}</div>
    </SettingsDialog>
  );
}
