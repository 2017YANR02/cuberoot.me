'use client';
import { useCallback, useEffect, useState, useRef } from 'react';
import { REVIEW_ISSUES, REVIEW_MIMES, REVIEW_MAX_FILE, REVIEW_MAX_FILES, REVIEW_STATES,
  type ReviewFile, type TimingReview } from '@cuberoot/shared/timing-review';
import SettingsDialog from '@/components/SettingsDialog';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { issues, states, label, readFile, save, remove, ReviewError } from './review';

type Media = ReviewFile | File;
function Preview({ file, discard, enlarge, register }: { file: Media; register: (file: Media, url:string) => void; discard: () => void; enlarge: () => void }) {
  const t = useT();
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const image = ('mime' in file ? file.mime : file.type).startsWith('image/');
  const [show, setShow] = useState(image);
  const frameName = /^(start|stop)-(\d+)\.png$/.exec(file.name);
  const caption = frameName ? (frameName[1] === 'start' ? t('起表帧', 'Start frame') : t('拍表帧', 'Stop frame')) + ' #' + frameName[2] : file.name;
  useEffect(() => {
    if (!show) return;
    const controller = new AbortController();
    let href = '';
    const blob = 'mime' in file ? readFile(file, controller.signal) : Promise.resolve(file);
    blob.then(data => {
      if (!controller.signal.aborted) {
        href = URL.createObjectURL(data);
        setUrl(href);
        if (image) register(file, href);
      }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (href) URL.revokeObjectURL(href); };
  }, [file, show, register, image]);
  return <div className="trv-file">
    {url ? image ? <button type="button" className="trv-thumbnail" onClick={enlarge} aria-label={t('查看大图', 'Enlarge image')}>
      <img src={url} alt={caption} /></button> : <video controls preload="metadata" src={url} />
      : !show ? <button className="btn-secondary" type="button" onClick={() => setShow(true)}>{t('查看视频', 'Load video')}</button>
        : failed ? t('读取失败', 'Load failed') : t('正在读取…', 'Loading…')}
    <div className="trv-bar"><span>{caption}</span>
      <button className="trv-remove" type="button" onClick={discard}>{t('移除', 'Remove')}</button></div>
  </div>;
}

export default function Editor({ person, initial, close, update, count }: {
  person: string; initial: TimingReview; close: () => void; update: (r: TimingReview, deleted?: boolean) => void; count: () => void;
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
  async function submit(deletion = false) {
    if (saving) return;
    setError('');
    setSaving(true);
    const { signal } = controller.current = new AbortController();
    try {
      if (deletion) {
        await remove(person, initial, signal);
        update(initial, true);
      } else update(await save(person, row, files, signal, progress));
    } catch (e) {
      if (signal.aborted) return;
      setSaving(false);
      setError(e instanceof ReviewError && e.status === 409 ? t('记录已变更，请刷新后核对再保存', 'Review changed. Reload before saving.')
        : t('保存失败，请检查帧号、附件和网络连接', 'Save failed. Check frame numbers, files and connection.'));
    }
  }
  const [zoom, setZoom] = useState<Media | null>(null);
  const images: Media[] = [...row.files, ...files].filter(f => ('mime' in f ? f.mime : f.type).startsWith('image/'));
  const index = zoom ? images.indexOf(zoom) : -1;
  const [urls, setUrls] = useState(new Map<Media, string>());
  const largeUrl = zoom && urls.get(zoom);
  const register = useCallback((file: Media, url: string) => {
    setUrls(current => new Map(current).set(file, url));
  }, []);
  const title = t('私密核对', 'Private review');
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
        <div className="trv-bar"><strong>{label(row)}</strong>
          <button className="btn-secondary" type="button" disabled={dirty} onClick={count}>{t('开始数帧', 'Count frames')}</button></div>
        {row.start != null && row.end != null && <div className="trv-bar">
          <span>{t('起表', 'Start')} #{row.start}</span><span>{t('拍表', 'Stop')} #{row.end}</span>
          <span>{row.end - row.start} {t('帧', 'frames')}</span><span>{row.fps} fps</span>
          {row.seconds && <span>{row.seconds}s</span>}{row.method && <span>{row.method === 'timestamp' ? t('时间戳', 'Timestamp') : 'FPS'}</span>}
        </div>}
        <div className="trv-grid">
          {row.files.map(f => <Preview key={f.id} file={f} register={register} enlarge={() => setZoom(f)} discard={() => set({ ...row, files: row.files.filter(item => item !== f) })} />)}
          {files.map((f, i) => <Preview key={i + f.name} file={f} register={register} enlarge={() => setZoom(f)} discard={() => setFiles(files.filter(item => item !== f))} />)}
        </div>
        <label>{t('补充图片或视频，每个文件最多 256 MiB', 'Add images or videos, up to 256 MiB each')}
          <input type="file" multiple accept={REVIEW_MIMES.join(',')} onChange={e => {
            const add = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (add.length + files.length + row.files.length > REVIEW_MAX_FILES ||
              add.some(f => !f.size || f.size > REVIEW_MAX_FILE || !REVIEW_MIMES.some(m => m === f.type))) {
              setError(t('请检查格式、大小和数量，最多 12 个附件', 'Check type, size and count. Up to 12 files.'));
            } else { setFiles([...files, ...add]); setError(''); }
          }} /></label>
        <div className="trv-grid">
          <label>{t('核对状态', 'Status')}<select value={row.state} onChange={e => set({ ...row, state: e.target.value as TimingReview['state'] })}>
            {REVIEW_STATES.map(s => <option key={s} value={s}>{tr(states[s])}</option>)}</select></label>
          <BoolToggle label={t('已提交 WCA', 'Submitted to WCA')} value={row.submitted} onChange={submitted => set({ ...row, submitted })} />
        </div>
        <div className="trv-bar">{REVIEW_ISSUES.map(issue => {
          const checked = row.issues.includes(issue);
          return <button type="button" key={issue} className="btn-secondary" aria-pressed={checked}
            onClick={() => set({ ...row, issues: checked ? row.issues.filter(x => x !== issue) : [...row.issues, issue] })}>
            {tr(issues[issue])}</button>;
        })}</div>
        <div className="trv-grid">
          <label>{t('相关条款', 'Regulations')}<input value={row.rules} maxLength={200} onChange={e => set({ ...row, rules: e.target.value })} /></label>
          <label>{t('建议判罚', 'Suggested penalty')}<input value={row.recommendation} maxLength={200} onChange={e => set({ ...row, recommendation: e.target.value })} /></label>
        </div>
        <label>{t('观察记录', 'Observations')}<textarea rows={3} maxLength={10000} value={row.notes} onChange={e => set({ ...row, notes: e.target.value })} /></label>
        <label>{t('官方处理结果及来源', 'Official outcome and source')}<textarea rows={2} maxLength={2000} required={row.state === 'confirmed'}
          value={row.outcome} onChange={e => set({ ...row, outcome: e.target.value })} /></label>
        {error && <span role="alert">{error}</span>}
        <div className="trv-bar">
          {initial.version > 0 && <button type="button" className="trv-remove" onClick={() => deleting ? void submit(true) : confirmDelete(true)}>
            {deleting ? t('确认删除记录及所有附件', 'Confirm deletion including files') : t('删除记录', 'Delete review')}</button>}
          {deleting && <button className="btn-secondary" type="button" onClick={() => confirmDelete(false)}>{t('取消', 'Cancel')}</button>}
          <button className="btn-primary" type="submit" disabled={deleting || (!dirty && !!initial.version)}>
            {saving ? t('保存中 ', 'Saving ') + (files.length ? percent + '%' : '') : t('保存到私密记录', 'Save privately')}</button>
        </div>
      </fieldset>
    </form>
    </div>
  </SettingsDialog>;
}
