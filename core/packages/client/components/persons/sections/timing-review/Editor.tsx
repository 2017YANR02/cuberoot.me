'use client';
import { useCallback, useEffect, useId, useState, useRef } from 'react';
import { cleanPair, type PublicationAction, REVIEW_MIMES, REVIEW_MAX_FILE, REVIEW_MAX_FILES,
  type A6cPenalty, type ReviewFile, type TimingReview } from '@cuberoot/shared/timing-review';
import SettingsDialog from '@/components/SettingsDialog';
import { Tooltip } from '@/components/Tooltip';
import MoreToggle from '@/components/MoreToggle';
import { generalIssues, issuePhases, rulesFor, summarizeIssues, toggleIssue } from './judging';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { captureName, type CompetitionName, type ReviewImages, issues, label, readFile, save, remove, ReviewError } from './review';

type Media = ReviewFile | File;
function isVideoFrame(file: Media) {
  return 'mime' in file && file.mime === 'image/png' && !!captureName.exec(file.name)?.[1];
}

function mediaGroup(file: Media) {
  if (isVideoFrame(file)) return 'frames';
  if (('mime' in file ? file.mime : file.type).startsWith('video/')) return 'videos';
  return captureName.test(file.name) ? 'pages' : 'pictures';
}

async function phoneCopy(original: Blob) {
  const bitmap = await createImageBitmap(original);
  try {
    const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.72));
    if (!jpeg || jpeg.type !== 'image/jpeg') throw new Error('JPEG unavailable');
    return jpeg;
  } finally {
    bitmap.close();
  }
}

function Preview({ imageCache, file, discard, enlarge, register, phone }: {
  imageCache: ReviewImages; file: Media; register: (file: Media, url: string) => void; discard: () => void; enlarge: () => void; phone: boolean;
}) {
  const t = useT();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<{ url: string; phone: boolean }>();
  const url = preview?.phone === phone ? preview.url : '';
  const [failed, setFailed] = useState(false);
  const image = ('mime' in file ? file.mime : file.type).startsWith('image/');
  const [show, setShow] = useState(image);
  const frame = 'mime' in file ? captureName.exec(file.name) : null;
  const clean = isVideoFrame(file);
  const caption = frame ? (frame[2] === 'start' ? t('起表帧', 'Start frame') : t('拍表帧', 'Stop frame')) + ' #' + frame[3] : file.name;
  useEffect(() => {
    if (!show) return;
    const controller = new AbortController();
    const source = Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      if (!('mime' in file)) return file;
      return image ? imageCache.read(file, controller.signal, clean) : readFile(file, controller.signal);
    });
    source.then(data => {
      if (!controller.signal.aborted) setBlob(data);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [file, show, clean, image, imageCache]);
  useEffect(() => {
    if (!blob) return;
    let active = true;
    let href = '';
    setFailed(false);
    setPreview(undefined);
    const source = phone ? phoneCopy(blob) : Promise.resolve(blob);
    source.then(data => {
      if (!active) return;
      href = URL.createObjectURL(data);
      setPreview({ url: href, phone });
      if (image) register(file, href);
    }).catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      if (href) URL.revokeObjectURL(href);
      if (image) register(file, '');
    };
  }, [blob, file, image, phone, register]);
  return <div className="trv-file">
    {url ? image ? <button type="button" className="trv-thumbnail" onClick={enlarge} aria-label={t('查看大图', 'Enlarge image')}>
      <img src={url} alt={caption} /></button> : <video controls preload="metadata" src={url} />
      : !show ? <button className="btn-secondary" type="button" onClick={() => setShow(true)}>{t('查看视频', 'Load video')}</button>
        : failed ? t('读取失败', 'Load failed') : t('正在读取…', 'Loading…')}
    <div className="trv-bar"><span>{caption}</span>
      {clean && url && frame && <a href={url} download={frame[2] + (phone ? '.jpg' : '.png')} className="btn-secondary">
        {t('下载纯画面', 'Download frame')}</a>}
      <button className="trv-remove" type="button" onClick={discard}>{t('移除', 'Remove')}</button></div>
  </div>;
}

export default function Editor({ imageCache, person, initial, close, update, count, competitionName }: {
  imageCache: ReviewImages; competitionName: CompetitionName; person: string; initial: TimingReview; close: () => void; update: (r: TimingReview, deleted?: boolean) => void; count: () => void;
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
  const dirty = initial !== row || !!files.length;
  const saveHintId = useId();
  const saveHint = deleting ? t('请先取消删除，再保存', 'Cancel deletion before saving.')
    : !initial.version || dirty ? ''
    : row.issues.length ? t('已保存，暂无更改', 'Saved. No changes to save.')
    : t('暂无更改。选择上方判罚或修改观察记录后可保存。', 'No changes. Select a penalty above or edit your observations to save.');
  const [named, setNamed] = useState(false);
  const [share, setShare] = useState(false);
  const [shareNotes, setShareNotes] = useState(false);
  const [publish, setPublish] = useState(false);
  const [attempted, setAttempted] = useState(false);
  function changePublication(next: boolean) {
    setPublish(next);
    setAttempted(false);
    if (!next) {
      setNamed(false);
      setShare(false);
      setShareNotes(false);
      setGroups({ pages: false, pictures: false, videos: false });
    }
  }
  const [groups, setGroups] = useState({ pages: false, pictures: false, videos: false });
  const selected = (file: Media) => {
    const kind = mediaGroup(file);
    return kind !== 'frames' && groups[kind];
  };
  const sharedFiles = row.files.filter(selected);
  const sharedUploads = files.filter(selected);
  const sharedCount = sharedFiles.length + sharedUploads.length;
  const pair = cleanPair(row);
  const published = initial.publication;
  const publishHint = !row.value ? t('缺少成绩', 'Missing result')
    : row.state === 'clear' ? t('未见异常，无法举报', 'Marked clear')
    : row.start == null || row.end == null ? t('请先数帧', 'Set start and stop frames')
    : !row.issues.length ? t('请先在上方选择至少一项判罚', 'Select at least one penalty above') : '';
  async function submit(deletion = false, publicationAction?: PublicationAction) {
    if (saving) return;
    setError('');
    setSaving(true);
    const { signal } = controller.current = new AbortController();
    try {
      if (deletion) {
        await remove(person, initial, signal);
        update(initial, true);
      } else update(await save(person, row, files, signal, { images: imageCache, progress, publicationAction, sharedUploads }));
    } catch (e) {
      if (signal.aborted) return;
      setSaving(false);
      setError(e instanceof ReviewError && e.status === 429 ? t('操作频繁，请稍后再试', 'Too many requests. Try again shortly.')
        : e instanceof ReviewError && e.status === 409 ? t('记录已变更，请刷新后重新确认再保存', 'Review changed. Reload before saving.')
        : t('保存失败，请检查帧号、附件和网络连接', 'Save failed. Check frame numbers, files and connection.'));
    }
  }
  const [zoom, setZoom] = useState<Media | null>(null);
  const [phone, setPhone] = useState(false);
  const clean = row.files.filter(isVideoFrame);
  const media: Media[] = [...row.files, ...files];
  const headings = {
    pages: t('整页截图和附件', 'Page captures and attachments'),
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
    imageCache={imageCache} file={f} phone={isVideoFrame(f) && phone} register={register} enlarge={() => setZoom(f)} discard={() => {
      if (isVideoFrame(f)) setShare(false);
      if ('id' in f) set({ ...row, files: row.files.filter(item => item !== f) });
      else setFiles(files.filter(item => item !== f));
    }} />;
  const title = t('数帧', 'Frame count');
  const table = rulesFor(row.date);
  const undecided = t('待定', 'TBD');
  const release = table.earlyStop;
  function issueButton(issue: TimingReview['issues'][number], choice?: A6cPenalty) {
    const { code, penalty, detail } = table[issue];
    const checked = row.issues.includes(issue) && (!choice || (row.a6cPenalty ?? release.penalty) === choice);
    const exception = choice === release.exception;
    return <Tooltip key={issue + (choice ?? '')} content={tr(detail).replace(/。|\. /g, end => end.trimEnd() + '\n').trim()}>{tip =>
      <button {...tip} type="button" className="btn-secondary" aria-pressed={checked}
        onKeyDown={event => { if (event.key === 'Escape' && tip['aria-describedby']) event.preventDefault(); }}
        onClick={() => {
          const selection = toggleIssue(row, issue, choice);
          set({ ...row, ...selection, state: selection.issues.length ? 'suspected' : 'pending',
            ...summarizeIssues(selection) });
        }}>
        {code && <span>{code}</span>}<b>{choice ?? penalty ?? undecided}</b>
        {tr(exception ? release.exceptionLabel : issues[issue])}
      </button>}
    </Tooltip>;
  }
  return <SettingsDialog label={zoom ? zoom.name : title}
    heading={zoom ? true : <button className="btn-secondary" type="button" disabled={dirty || saving} onClick={count}>
      {t('开始数帧', 'Count frames')}
    </button>}
    panelClassName={zoom ? 'trv-large' : 'trv-editor'} dismissDisabled={saving} onClose={close}
    onBeforeClose={() => {
      if (zoom) { setZoom(null); return false; }
      return !saving && (!dirty || window.confirm(t('放弃未保存的更改？', 'Discard unsaved changes?')));
    }}>
    {zoom && <div className="trv">
      <div className="trv-bar">
        <button type="button" className="btn-secondary" onClick={() => setZoom(null)}>{t('返回记录', 'Back to review')}</button>
        <strong>{index + 1} / {images.length}</strong>
        <button type="button" className="btn-secondary" disabled={!index || !urls.has(images[index-1])} onClick={() => setZoom(images[index-1])}>{t('上一张', 'Previous')}</button>
        <button type="button" className="btn-secondary" disabled={!urls.has(images[index+1])} onClick={() => setZoom(images[index+1])}>{t('下一张', 'Next')}</button>
      </div>
      {largeUrl && <img src={largeUrl} alt={zoom.name} />}
    </div>}
    <div hidden={!!zoom}>
    <form className="trv" autoComplete="off" onSubmit={e => { e.preventDefault(); if (!saveHint) void submit(); }}>
      <fieldset disabled={saving}>
        <div className="trv-bar"><strong>{label(row, competitionName)}</strong>{row.date && <time>{row.date}</time>}</div>
        {row.state === 'inconclusive' && <strong>{t('? 未知', '? Unknown')}</strong>}
        {row.start != null && row.end != null && <div className="trv-bar">
          {row.state === 'clear' && <strong className="trv-clear-label">{t('✓ 未见异常', '✓ No issues')}</strong>}
          <span>{t('起表', 'Start')} #{row.start}</span><span>{t('拍表', 'Stop')} #{row.end}</span>
          <span>{row.end - row.start} {t('帧', 'frames')}</span>{row.fps != null && <span>{row.fps.toFixed(2)} fps</span>}
          {row.seconds && <span>{row.seconds}s</span>}{row.method === 'timestamp' && <span>{t('时间戳', 'Timestamp')}</span>}
        </div>}
        {!!clean.length && <>
          <div className="trv-bar">
            <strong>{t('纯画面', 'Video frames')}</strong>
            <span>{phone ? t('JPEG 长边最多 1280 像素', 'JPEG up to 1280 px') : 'PNG'}</span>
            <BoolToggle label={t('手机画质', 'Phone quality')} value={phone} onChange={setPhone} />
          </div>
          <div className="trv-grid">{clean.map(preview)}</div>
        </>}
        {(['pages', 'pictures', 'videos'] as const).map(kind => {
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
              // New files never inherit consent from a previously selected group.
              const next = { ...groups };
              for (const file of add) {
                const kind = mediaGroup(file);
                if (kind !== 'frames') next[kind] = false;
              }
              setGroups(next);
              setFiles([...files, ...add]);
              setError('');
            }
          }} /></label>
        {issuePhases.map(({ label, items }) => (
          <div className="trv-phase" key={label.en} role="group" aria-label={tr(label)}>
            <strong>{tr(label)}</strong>
            <div className="trv-issues">
              {items.map(issue => issue === 'earlyStop'
                ? [issueButton(issue, release.penalty), issueButton(issue, release.exception)]
                : issueButton(issue))}
            </div>
            {items.includes('earlyStop') && <small>
              {t('A6c 二选一。', 'Choose one A6c outcome. ')}{tr(release.condition)}
            </small>}
          </div>
        ))}
        <div className="trv-bar">
          <div className="trv-issues">{generalIssues.map(issue => issueButton(issue))}</div>
          <div className="trv-verdict" role="status" aria-atomic="true">
            <span>{t('相关条款', 'Regulations')} <strong>{row.rules || '—'}</strong></span>
            <span>{t('建议判罚', 'Suggested penalty')} <strong>{row.recommendation || (row.issues.length ? undecided : '—')}</strong></span>
          </div>
        </div>
        <details className="trv-guide">
          <MoreToggle as="summary">{t('判罚说明', 'Penalty guide')}</MoreToggle>
          <div>
            {issuePhases.map(({ label, items }) => (
              <section key={label.en}>
                <strong>{tr(label)}</strong>
                {items.map(issue => {
                  const { code, penalty, detail } = table[issue];
                  return <p key={issue}><strong>{code} {issue === 'earlyStop' ? release.penalty + ' / ' + release.exception : penalty} {tr(issues[issue])}</strong> {tr(detail)}</p>;
                })}
              </section>
            ))}
            <p><strong>A6b1 / A6b2 {t('跳停', 'Timer stops early')}</strong> {t(
              '还原完成前跳停，读数小于 0.06 秒时应给予额外尝试。若 WCA 代表认定是故意停表或操作异常所致，则无需给予。读数大于或等于 0.06 秒时判 DNF，若代表认为计时器可能故障且选手并非故意停表，可给予额外尝试。',
              'Before the puzzle is solved, a stop below 0.06 s requires an extra attempt unless the WCA Delegate finds a deliberate stop or unusual timer use. At 0.06 s or above, the result is DNF unless the Delegate grants an extra attempt for a possible malfunction without a deliberate stop.')}</p>
            <p><strong>11f {t('视频证据', 'Video evidence')}</strong> {t(
              '原则上按原速查看。慢放或逐帧分析须符合 11f1。11f2b 仅允许据此追加 A3c1、A4b 或 A4b1 的判罚，不能仅凭逐帧画面追加停表罚时。',
              'Review at normal speed unless 11f1 allows slower playback. Under 11f2b, only A3c1, A4b and A4b1 penalties may be added from slow motion or frame analysis alone.')}</p>
          </div>
        </details>
        <label>{t('观察记录', 'Observations')}
          <textarea rows={3} maxLength={10000} value={row.notes} onChange={e => {
            setShareNotes(false);
            set({ ...row, notes: e.target.value });
          }} />
        </label>
        <section className="trv trv-publish" aria-label={t('举报', 'Report')}>
          {published && <div className="trv-bar">
            <small>{[t('已公开', 'Published'), published.reporter || t('匿名', 'Anonymous'), published.images && t('含纯画面', 'With frames'),
              published.notes && t('含备注', 'With notes'), !!published.fileIds?.length && t('附件', 'Files') + ' ' + published.fileIds.length].filter(Boolean).join('  ')}</small>
            <button type="button" className="trv-remove" disabled={dirty}
              onClick={() => void submit(false, { action: 'withdraw' })}>{t('撤回举报', 'Withdraw report')}</button>
          </div>}
          <div className="trv-bar">
            <BoolToggle label={t('公开', 'Public')} value={publish} onChange={changePublication} />
            <BoolToggle label={t('已提交 WCA', 'Submitted to WCA')} value={row.submitted} onChange={submitted => set({ ...row, submitted })} />
            {publish && <button type="button" className="btn-secondary trv-submit-report"
              disabled={deleting || (share && (!pair || !urls.has(pair.start) || !urls.has(pair.stop)))}
              onClick={() => {
                setAttempted(true);
                if (publishHint) return;
                void submit(false, { action: 'publish', named, images: !!pair && share,
                  notes: shareNotes, fileIds: sharedFiles.map(f => f.id) });
              }}>
              {published ? t('更新举报', 'Update report') : t('提交举报', 'Submit report')}</button>}
          </div>
          {publish && <div className="trv-bar trv-extras" role="group" aria-label={t('可选内容', 'Optional details')}>
            <small>{t('附带', 'Include')}</small>
            <button type="button" className="btn-secondary" aria-pressed={named}
              onClick={() => setNamed(!named)}>{t('我的 WCA ID', 'My WCA ID')}</button>
            {pair && <button type="button" className="btn-secondary" aria-pressed={share}
              onClick={() => setShare(!share)}>{t('纯画面', 'Video frames')}</button>}
            {(['pages', 'pictures', 'videos'] as const).map(kind => media.some(file => mediaGroup(file) === kind) &&
              <button key={kind} type="button" className="btn-secondary" aria-pressed={groups[kind]}
                onClick={() => setGroups({ ...groups, [kind]: !groups[kind] })}>
                {kind === 'pages' ? t('整页截图', 'Page captures') : headings[kind]}
              </button>)}
            {!!row.notes.trim() && <button type="button" className="btn-secondary" aria-pressed={shareNotes}
              onClick={() => setShareNotes(!shareNotes)}>{t('观察记录', 'Observations')}</button>}
          </div>}
          {attempted && publishHint && <small role="alert">{publishHint}</small>}
          {sharedCount > 0 && <small>{t('原始附件可能含身份信息，请检查画面、声音和元数据。', 'Check original files for identifying visuals, audio and metadata.')}</small>}
          {pair && share && <>
            <small>{t('将附上这两张原图，请检查水印和拍摄角度。', 'Both original frames will be shared. Check watermarks and camera angles.')}</small>
            <div className="trv-shared-frames">
              {[pair.start, pair.stop].map(f => urls.get(f) && <img key={f.id} src={urls.get(f)} alt={f.name} />)}
            </div>
          </>}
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
    </div>
  </SettingsDialog>;
}
