'use client';
import { useCallback, useEffect, useState, useRef } from 'react';
import { cleanPair, type PublicationAction, REVIEW_ISSUES, REVIEW_MIMES, REVIEW_MAX_FILE, REVIEW_MAX_FILES, REVIEW_STATES,
  type ReviewFile, type TimingReview } from '@cuberoot/shared/timing-review';
import SettingsDialog from '@/components/SettingsDialog';
import { Tooltip } from '@/components/Tooltip';
import MoreToggle from '@/components/MoreToggle';
import { rulesFor, summarizeIssues } from './judging';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { type CompetitionName, issues, states, label, readFile, save, remove, ReviewError } from './review';

type Media = ReviewFile | File;
const captureName = /^(video-)?(start|stop)-(\d+)\.png$/;
function isVideoFrame(file: Media) {
  return 'mime' in file && file.mime === 'image/png' && !!captureName.exec(file.name)?.[1];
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

function Preview({ file, discard, enlarge, register, phone }: {
  file: Media; register: (file: Media, url: string) => void; discard: () => void; enlarge: () => void; phone: boolean;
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
    const source = 'mime' in file ? readFile(file, controller.signal) : Promise.resolve(file);
    source.then(data => {
      if (!controller.signal.aborted) setBlob(data);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [file, show]);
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

export default function Editor({ person, initial, close, update, count, competitionName }: {
  competitionName: CompetitionName; person: string; initial: TimingReview; close: () => void; update: (r: TimingReview, deleted?: boolean) => void; count: () => void;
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
  const [named, setNamed] = useState(false);
  const [share, setShare] = useState(false);
  const pair = cleanPair(row);
  const published = initial.publication;
  const canPublish = row.issues.length > 0 && row.state !== 'clear' && row.start != null && row.end != null && !!row.value;
  async function submit(deletion = false, publicationAction?: PublicationAction) {
    if (saving) return;
    setError('');
    setSaving(true);
    const { signal } = controller.current = new AbortController();
    try {
      if (deletion) {
        await remove(person, initial, signal);
        update(initial, true);
      } else update(await save(person, row, files, signal, { progress, publicationAction }));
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
  const attachments = row.files.filter(f => !isVideoFrame(f));
  // Keep the clean viewer separate so Next cannot reveal a page capture.
  const images: Media[] = zoom && isVideoFrame(zoom) ? clean
    : [...attachments, ...files].filter(f => ('mime' in f ? f.mime : f.type).startsWith('image/'));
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
  const preview = (f: ReviewFile) => <Preview key={f.id} file={f} phone={isVideoFrame(f) && phone} register={register}
    enlarge={() => setZoom(f)} discard={() => { setShare(false); set({ ...row, files: row.files.filter(item => item !== f) }); }} />;
  const title = t('数帧', 'Frame count');
  const table = rulesFor(row.date);
  const undecided = t('待定', 'TBD');
  return <SettingsDialog label={zoom ? zoom.name : title} heading panelClassName={zoom ? 'trv-large' : 'trv-editor'} dismissDisabled={saving} onClose={close}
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
    <form className="trv" autoComplete="off" onSubmit={e => { e.preventDefault(); void submit(); }}>
      <fieldset disabled={saving}>
        <div className="trv-bar"><strong>{label(row, competitionName)}</strong>{row.date && <time>{row.date}</time>}
          <button className="btn-secondary" type="button" disabled={dirty} onClick={count}>{t('开始数帧', 'Count frames')}</button></div>
        {row.start != null && row.end != null && <div className="trv-bar">
          <span>{t('起表', 'Start')} #{row.start}</span><span>{t('拍表', 'Stop')} #{row.end}</span>
          <span>{row.end - row.start} {t('帧', 'frames')}</span>{row.fps != null && <span>{row.fps.toFixed(2)} fps</span>}
          {row.seconds && <span>{row.seconds}s</span>}{row.method && <span>{row.method === 'timestamp' ? t('时间戳', 'Timestamp') : 'FPS'}</span>}
        </div>}
        {!!clean.length && <>
          <div className="trv-bar">
            <strong>{t('纯画面', 'Video frames')}</strong>
            <span>{phone ? t('JPEG 长边最多 1280 像素', 'JPEG up to 1280 px') : 'PNG'}</span>
            <BoolToggle label={t('手机画质', 'Phone quality')} value={phone} onChange={setPhone} />
          </div>
          <div className="trv-grid">{clean.map(preview)}</div>
          <small>{t('画质设置只影响预览和下载。请检查画面中的水印、人物和拍摄角度。', 'Quality affects previews and downloads only. Check for watermarks, people and identifying camera angles.')}</small>
        </>}
        {!!attachments.length && <details className="trv-archive">
          <MoreToggle as="summary">{t('整页截图和附件', 'Page captures and attachments')} ({attachments.length})</MoreToggle>
          <div className="trv-grid">{attachments.map(preview)}</div>
        </details>}
        <div className="trv-grid">
          {files.map((f, i) => <Preview key={i + f.name} file={f} phone={false} register={register} enlarge={() => setZoom(f)} discard={() => setFiles(files.filter(item => item !== f))} />)}
        </div>
        <label>{t('补充图片或视频，每个文件最多 256 MiB', 'Add images or videos, up to 256 MiB each')}
          <input type="file" multiple accept={REVIEW_MIMES.join(',')} onChange={e => {
            // Reserve generated names so uploaded files cannot appear as clean captures.
            const add = Array.from(e.target.files ?? [], f => captureName.test(f.name)
              ? new File([f], 'upload-' + f.name, { type: f.type }) : f);
            e.target.value = '';
            if (add.length + files.length + row.files.length > REVIEW_MAX_FILES ||
              add.some(f => !f.size || f.size > REVIEW_MAX_FILE || !REVIEW_MIMES.some(m => m === f.type))) {
              setError(t('请检查格式、大小和数量，最多 12 个附件', 'Check type, size and count. Up to 12 files.'));
            } else { setFiles([...files, ...add]); setError(''); }
          }} /></label>
        <div className="trv-grid">
          <label>{t('数帧状态', 'Status')}<select value={row.state} onChange={e => set({ ...row, state: e.target.value as TimingReview['state'] })}>
            {REVIEW_STATES.map(s => <option key={s} value={s}>{tr(states[s])}</option>)}</select></label>
          <BoolToggle label={t('已提交 WCA', 'Submitted to WCA')} value={row.submitted} onChange={submitted => set({ ...row, submitted })} />
        </div>
        <div className="trv-issues" role="group" aria-label={t('判罚项目', 'Penalties')}>
          {REVIEW_ISSUES.map(issue => {
            const { code, penalty, detail } = table[issue];
            const checked = row.issues.includes(issue);
            return <Tooltip key={issue} content={tr(detail).replace(/。|\. /g, end => end.trimEnd() + '\n').trim()}>{tip =>
              <button {...tip} type="button" className="btn-secondary" aria-pressed={checked}
                onKeyDown={event => { if (event.key === 'Escape' && tip['aria-describedby']) event.preventDefault(); }}
                onClick={() => {
                  const selected = checked ? row.issues.filter(x => x !== issue) : [...row.issues, issue];
                  set({ ...row, issues: selected, ...summarizeIssues(row.date, selected) });
                }}>
                {code && <span>{code}</span>}<b>{penalty ?? undecided}</b>{tr(issues[issue])}
              </button>}
            </Tooltip>;
          })}
        </div>
        <div className="trv-verdict" role="status" aria-atomic="true">
          <span>{t('相关条款', 'Regulations')} <strong>{row.rules || '—'}</strong></span>
          <span>{t('建议判罚', 'Suggested penalty')} <strong>{row.recommendation || (row.issues.length ? undecided : '—')}</strong></span>
        </div>
        <details className="trv-guide">
          <MoreToggle as="summary">{t('判罚说明', 'Penalty guide')}</MoreToggle>
          <div>
            {REVIEW_ISSUES.map(issue => {
              const { code, penalty, detail } = table[issue];
              return code && <p key={issue}><strong>{code} {penalty} {tr(issues[issue])}</strong> {tr(detail)}</p>;
            })}
            <p><strong>A6b1 / A6b2 {t('跳停', 'Timer stops early')}</strong> {t(
              '还原完成前跳停，读数小于 0.06 秒时应给予额外尝试。若 WCA 代表认定是故意停表或操作异常所致，则无需给予。读数大于或等于 0.06 秒时判 DNF，若代表认为计时器可能故障且选手并非故意停表，可给予额外尝试。',
              'Before the puzzle is solved, a stop below 0.06 s requires an extra attempt unless the WCA Delegate finds a deliberate stop or unusual timer use. At 0.06 s or above, the result is DNF unless the Delegate grants an extra attempt for a possible malfunction without a deliberate stop.')}</p>
            <p><strong>11f {t('视频证据', 'Video evidence')}</strong> {t(
              '原则上按原速查看。慢放或逐帧分析须符合 11f1。11f2b 仅允许据此追加 A3c1、A4b 或 A4b1 的判罚，不能仅凭逐帧画面追加停表罚时。',
              'Review at normal speed unless 11f1 allows slower playback. Under 11f2b, only A3c1, A4b and A4b1 penalties may be added from slow motion or frame analysis alone.')}</p>
          </div>
        </details>
        <label>{t('观察记录', 'Observations')}<textarea rows={3} maxLength={10000} value={row.notes} onChange={e => set({ ...row, notes: e.target.value })} /></label>
        <details className="trv-publish">
          <MoreToggle as="summary">{published
            ? [t('已公开', 'Published'), published.reporter || t('匿名', 'Anonymous'), published.images && t('含纯画面', 'With frames')].filter(Boolean).join('  ')
            : t('公开举报', 'Publish report')}</MoreToggle>
          <div className="trv">
            <small>{t('已绑定 WCA ID 的用户点这把成绩可查看成绩、条款、建议判罚和帧号。提交后会提醒超级管理员。普通保存只更新自己的记录。',
              'Users with a linked WCA ID can see the result, rules, suggested penalty and frame numbers. Publishing notifies superadmins. Saving only updates your private record.')}</small>
            <div className="trv-bar">
              <BoolToggle label={t('实名举报', 'Show my account ID')} value={named} onChange={setNamed} />
              {pair && <BoolToggle label={t('公开两张纯画面', 'Share both frames')} value={share} onChange={setShare} />}
            </div>
            <small>{named ? t('将显示你的 WCA ID。', 'Your WCA ID will appear.')
              : t('匿名时隐藏账号 ID，网站仍保留记录归属。', 'Anonymous reports hide your ID. The site retains record ownership.')}</small>
            {pair && share && <div className="trv-shared-frames">
              {[pair.start, pair.stop].map(f => urls.get(f) && <img key={f.id} src={urls.get(f)} alt={f.name} />)}
            </div>}
            {pair && share && <small>{t('已绑定用户可查看这两帧的原画质。请先检查水印和拍摄角度。', 'Linked users can see the original-quality frames. Check watermarks and camera angles first.')}</small>}
            {!canPublish && <small>{t('请先保存起拍表帧并选择疑点，未见异常的记录不能举报。', 'Capture the start and stop and select an issue. Clear records cannot be published.')}</small>}
            <div className="trv-bar">
              {published && <button type="button" className="trv-remove" disabled={dirty}
                onClick={() => void submit(false, { action: 'withdraw' })}>{t('撤回举报', 'Withdraw report')}</button>}
              <button type="button" className="btn-secondary" disabled={!canPublish || deleting || (share && (!pair || !urls.has(pair.start) || !urls.has(pair.stop)))}
                onClick={() => void submit(false, { action: 'publish', named, images: !!pair && share })}>
                {published ? t('更新公开举报', 'Update public report') : t('保存并公开举报', 'Save and publish report')}</button>
            </div>
          </div>
        </details>
        {error && <span role="alert">{error}</span>}
        <div className="trv-bar">
          {initial.version > 0 && <button type="button" className="trv-remove" onClick={() => deleting ? void submit(true) : confirmDelete(true)}>
            {deleting ? t('确认删除记录及所有附件', 'Confirm deletion including files') : t('删除记录', 'Delete review')}</button>}
          {deleting && <button className="btn-secondary" type="button" onClick={() => confirmDelete(false)}>{t('取消', 'Cancel')}</button>}
          <button className="btn-primary" type="submit" disabled={deleting || (!dirty && !!initial.version)}>
            {saving ? t('保存中 ', 'Saving ') + (files.length ? percent + '%' : '') : t('保存记录', 'Save record')}</button>
        </div>
      </fieldset>
    </form>
    </div>
  </SettingsDialog>;
}
