'use client';

import type { VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import type { FilmHandoff } from './handoff';
import dynamic from 'next/dynamic';
import { getRecon } from '@/lib/recon-api';
import { takeReconstruction } from '@/lib/video-tools/round/recon-handoff';
import { useTurnSync } from './useTurnSync';
import { framingKey } from '@/lib/video-tools/round/framing';
import { currentSync, filmPuzzle } from '@/lib/video-tools/round/manual-timing';
import { canShowHands, canSimulate, FilmHandsError, simulated } from '@/lib/video-tools/round/simulation';
import { Subtitles } from './Subtitles';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Download, Film, Play, Plus, Trash2 } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { Flag } from '@/components/Flag';
import BoolToggle from '@/components/BoolToggle';
import { Signature, filmDefaults } from './Signature';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { readVideoTimeline } from '@/lib/video-tools/video-timeline';
import { bounds, formats, fromCs, newClip, parseScore, reuseClip, reviewedClip, withScore, type Clip, type Project, type Source } from '@/lib/video-tools/round/project';
import { deleteFilm, openFilm, savedFilms, saveFilm } from './drafts';
import { useQueryState } from 'nuqs';
import { Details, linkedRound } from './Details';
import { filmTheme, prepareArtwork, type Artwork } from '@/lib/video-tools/round/paint';
import { Player } from './Player';
import './film.css';

const Review = dynamic(() => import('../../video-recon/VideoReconClient').then(m => m.VideoReconWorkspace));

const initial: Project = { person: '', iso2: '', competition: '', event: '333', round: '', rank: '', note: '', format: 'Single', mute: false, clips: [] };

async function source(file: File): Promise<Source> {
  const timeline = await readVideoTimeline(file);
  if (timeline) return { file, duration: timeline.lastEnd, timeline };
  const el = document.createElement('video');
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      el.onloadedmetadata = () => resolve();
      el.onerror = reject;
      el.preload = 'metadata';
      el.src = url;
    });
    if (!el.videoWidth || !(el.duration > 0) || !Number.isFinite(el.duration)) throw new Error('Invalid video');
    return { file, duration: el.duration, timeline: null };
  } finally { URL.revokeObjectURL(url); }
}

export default function FilmEditor({ active, incoming, consume }: {
  active: boolean; incoming?: FilmHandoff; consume?: (solve?: FilmHandoff) => void;
}) {
  const t = useT();
  const zh = useLang() === 'zh';
  const [recon, setRecon] = useQueryState('recon');
  const [attempt, setAttempt] = useQueryState('attempt');
  const [p, setProject] = useState(initial);
  const [keys, setKeys] = useState<string[]>([]);
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [index, select] = useState(0);
  const [review, setReview] = useState<{ scramble: string; transform: VideoImageTransform; range: { start: number; end: number } }>();
  const [playing, play] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [scanning, setScanning] = useState(false);
  const [percent, progress] = useState<number>();
  const [flag, setFlag] = useState<HTMLImageElement>();
  const flagEl = useRef<HTMLSpanElement>(null);
  const [theme, setTheme] = useState<ReturnType<typeof filmTheme>>();
  const material = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (material.current) setTheme(filmTheme(material.current)); }, []);
  const art = useMemo(() => theme && ({ ...theme, zh, flag }), [theme, zh, flag]);
  const [previewArt, setPreviewArt] = useState<Artwork>();
  useEffect(() => {
    if (!art) return;
    let current = true;
    void prepareArtwork(art, p).then(value => { if (current) setPreviewArt(value); });
    return () => { current = false; };
  }, [art, p.person, p.signature, p.logo]);
  const abort = useRef<AbortController | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const replace = useRef<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { clips } = p;
  const clip = clips[index];
  const number = p.result?.attempt ?? index + 1;
  useEffect(() => {
    if (!clips.length) void savedFilms().then(setKeys).catch(() => setKeys([]));
  }, [clips.length]);
  const busy = percent !== undefined || loading;
  const { syncing, skip } = useTurnSync(clips, active && !busy && !review && !playing, setProject, setSaved);
  const timing = clip && bounds(clip, false);
  const synced = clip?.replay?.manual && timing?.ready && timing.score?.raw
    ? currentSync(clip.replay.manual, timing.start, timing.stop, framingKey(clip)) : undefined;
  // Consume once, including in Strict Mode. Keep the previous edit intact if
  // reading the file fails, or the owner opts to finish it first.
  const importing = useRef<FilmHandoff | undefined>(undefined);
  useEffect(() => {
    if (!incoming) { importing.current = undefined; return; }
    if (!active || busy || importing.current === incoming) return;
    importing.current = incoming;
    consume?.();
    if ((review || clips.length && !saved) && !window.confirm(t('打开新复盘会关闭未保存的成片，继续吗？',
      'Close the unsaved film and open this reconstruction?'))) return;
    setLoading(true);
    void source(incoming.file).then(media => {
      const solve = reviewedClip(media, incoming.captions, incoming.replay);
      setReview(undefined);
      closeProject();
      setProject({ ...initial, ...filmDefaults(), clips: [{ ...solve, ...incoming.transform }] });
      if (attempt) void setAttempt(null);
      if (recon) void setRecon(null);
    }).catch(() => setMessage(t('无法读取复盘视频', 'Could not read the reconstruction video')))
      .finally(() => setLoading(false));
  }, [active, incoming, consume, busy, clips.length, saved, review, t, attempt, setAttempt]);
  const canLocate = clips.some(c => c.stop == null && parseScore(c.score)?.raw);
  const ready = clips.length === formats[p.format] && clips.every((c, i) => bounds(c, i === clips.length - 1).ready);
  const next = useCallback(() => {
    if (index + 1 < clips.length) select(index + 1);
    else play(false);
  }, [clips.length, index]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { if (!active) play(false); }, [active]);
  useEffect(() => {
    setFlag(undefined);
    if (review) return;
    const node = flagEl.current?.firstElementChild;
    if (!node || !p.iso2) return;
    const url = node instanceof HTMLImageElement ? node.src : getComputedStyle(node).backgroundImage.match(/^url\(["']?(.+?)["']?\)$/)?.[1];
    if (!url) return;
    const image = new Image();
    image.onload = () => setFlag(image);
    image.src = url;
    return () => { image.onload = null; };
  }, [p.iso2, review, active]);

  function change(patch: Partial<Project>) {
    setMessage('');
    setSaved(false);
    setProject(prev => ({ ...prev, ...patch }));
  }
  function edit(patch: Partial<Clip>, at = index) {
    if (patch.score != null) patch = withScore(clips[at], patch.score);
    if ('captions' in patch && !patch.replay) patch = { ...patch, replay: undefined };
    change({ clips: clips.map((c, i) => i === at ? { ...c, ...patch } : c),
      ...(patch.score != null ? { rank: '', result: undefined } : {}) });
  }
  function choose(at: number | null) {
    replace.current = at;
    picker.current!.multiple = at == null && (!recon || !!clips.length);
    picker.current!.click();
  }
  async function add(files: File[], at: number | null) {
    if (!files.length || busy || playing) return;
    if (recon && !clips.length && files.length !== 1) {
      setMessage(t('请选择这一把的单个视频', 'Select one video for this solve.')); return;
    }
    if (files.length + clips.length - Number(at != null) > 5) {
      setMessage(t('一轮最多五把', 'Up to five solves per round')); return;
    }
    setLoading(true);
    try {
      const items = await Promise.all(files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map(source));
      if (at != null) {
        const fresh = newClip(items[0]);
        const copy = clips.slice();
        copy[at] = { ...fresh, score: p.result ? clips[at].score : fresh.score || clips[at].score };
        change({ clips: copy });
        select(at);
      } else {
        const all = [...clips, ...items.map((item, i) => {
          const c = newClip(item);
          const cs = p.result?.attempts[clips.length + i];
          if (cs) c.score = fromCs(cs, p.event);
          return c;
        })];
        const format = formats[p.format] >= all.length ? p.format :
          all.length === 2 ? 'Bo2' : all.length === 3 ? 'Mo3' : 'Ao5';
        if (!clips.length && recon) {
          try {
            const id = Number(recon);
            if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid reconstruction');
            const { filmFromRecon } = await import('@/lib/video-tools/round/from-recon');
            const solve = takeReconstruction(id) ?? await getRecon(id);
            if (solve.id !== id) throw Error('Mismatched reconstruction');
            const imported = await filmFromRecon(solve, all[0], zh);
            change({ ...filmDefaults(), ...imported });
            if (imported.clips?.[0].replay?.manual && parseScore(imported.clips[0].score)?.raw) {
              await detect(imported.clips);
            }
          } catch {
            change({ ...filmDefaults(), clips: all, format });
            setMessage(t('复盘读取失败，已保留视频，可选择项目并粘贴解法。', 'Could not load the reconstruction. Select the event and paste the solution for this video.'));
          } finally {
            void setRecon(null);
            if (attempt) void setAttempt(null);
          }
          return;
        }
        const linked = !clips.length && attempt ? await linkedRound(attempt, all, zh).catch(() => undefined) : undefined;
        change({ ...(!clips.length ? filmDefaults() : {}), clips: all, format, ...(format !== p.format ? { rank: '', result: undefined } : {}), ...linked });
        if (attempt) {
          void setAttempt(null);
          if (!linked) setMessage(t('未能匹配所选成绩，请核对项目和视频数量', 'Result did not match. Check the event and clip count.'));
        }
        select(clips.length);
      }
    } catch { setMessage(t('无法读取视频，请检查文件格式', 'Cannot read video. Check the file format.')); }
    finally { setLoading(false); }
  }
  function move(to: number) {
    const copy = clips.slice();
    [copy[index], copy[to]] = [copy[to], copy[index]];
    if (p.result) {
      copy[to] = withScore(copy[to], clips[to].score);
      copy[index] = withScore(copy[index], clips[index].score);
    }
    change({ clips: copy });
    select(to);
  }
  function remove() {
    if (!window.confirm(t('从成片中移除这段视频？', 'Remove this clip from the film?'))) return;
    const copy = clips.filter((_, i) => i !== index);
    select(Math.max(0, index - 1));
    if (!copy.length) { closeProject(); return; }
    change({ clips: copy, format: copy.length <= 1 ? 'Single' : p.format, result: undefined, rank: '' });
  }
  async function draft(task: () => Promise<void>) {
    setLoading(true);
    setMessage('');
    try { await task(); }
    catch { setMessage(t('无法读写本机草稿，请检查浏览器存储空间', 'Could not access local drafts. Check browser storage.')); }
    finally { setLoading(false); }
  }
  function save() {
    void draft(async () => {
      const name = key || [Date.now(), p.person, p.competition, clips[0].source.file.name].filter(Boolean).join(' ');
      await saveFilm(p, name);
      setKey(name);
      setSaved(true);
    });
  }
  function closeProject() {
    select(0);
    setProject(initial);
    setKey('');
    setSaved(false);
    setMessage('');
  }
  async function detect(candidates = clips) {
    const controller = new AbortController();
    abort.current = controller;
    setMessage('');
    setScanning(true);
    progress(0);
    try {
      const { detectStops } = await import('@/lib/video-tools/round/detect');
      const next = await detectStops(candidates, controller.signal, progress);
      if (controller.signal.aborted) return;
      const first = next.findIndex((c, i) => c !== candidates[i]);
      if (first >= 0) {
        change({ clips: next });
        select(first);
      }
      if (next.some(c => c.stop == null)) setMessage(t('部分拍表位置无法确定，请检查成绩或手动标记。', 'Check times or mark the remaining stops manually.'));
    } catch {
      if (!controller.signal.aborted) setMessage(t('无法分析视频，请手动标记拍表。', 'Could not analyze the video. Mark stops manually.'));
    } finally { setScanning(false); progress(undefined); abort.current = null; }
  }
  async function encode(cover = false) {
    if (!art) return;

    const controller = new AbortController();
    abort.current = controller;
    setMessage('');
    progress(0);
    try {
      const { exportRound, exportCover } = await import('@/lib/video-tools/round/export');
      const artwork = await prepareArtwork(art, p);
      const blob = cover ? await exportCover(p, artwork, controller.signal) : await exportRound(p, artwork, controller.signal, progress);
      controller.signal.throwIfAborted();
      const name = [p.person, p.competition, p.event, p.round, p.format, p.highlights && clips.length > 1 && t('高光', 'Highlights')].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]/g, '-');
      downloadBlob(name + (cover ? '.jpg' : '.mp4'), blob);
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error(error);
        setMessage(error instanceof FilmHandsError
          ? t('无法生成手指动作，请关闭「显示手指」后重试。', 'Could not animate hands. Turn off Show hands and retry.')
          : t('导出失败，请检查浏览器编解码支持或静音后重试', 'Export failed. Check browser codecs or retry with audio muted.'));
      }
    } finally { progress(undefined); abort.current = null; }
  }
  if (review && clip && active) return <section className="rf rf-review">
    <div className="rf-row">
      <h3>{'S' + number}　{t('复盘字幕', 'Reconstruction captions')}</h3>
      <button className="rf-button rf-soft" onClick={() => setReview(undefined)}>{t('返回成片', 'Back to film')}</button>
    </div>
    <Review mode="detector" reviewEvent={p.event === '333oh' ? '333oh' : '333'} submission={{ ...review, file: clip.source.file, onApply: draft => {
      const scramble = draft.inferredScramble || review.scramble;
      if (draft.cues?.length) edit({ captions: draft.cues, replay: scramble ? { scramble, solution: draft.solution, captured: draft.captured } : undefined });
      else setMessage(t('未获得分段时间，请粘贴解法', 'No stage times available. Paste the solution instead.'));
      setReview(undefined);
    } }} />
  </section>;
  return <section className="rf" hidden={!active}
    onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void add(Array.from(e.dataTransfer.files), null); }}>
    <input type="file" hidden multiple accept="video/*,.mov,.m4v" ref={picker} onChange={e => {
      void add(Array.from(e.target.files ?? []), replace.current);
      e.target.value = '';
    }} />
    <span hidden ref={material} className="rf-material" data-theme="light" />
    <span hidden ref={flagEl}>{p.iso2 && <Flag iso2={p.iso2} />}</span>
    {!clip ? <div className="rf-empty">
      <Film size={42} strokeWidth={1.4} />
      <h2>{t('比赛成片', 'Competition film')}</h2>
      {!recon && <p>{attempt ? t('选择这一把的录像，或按顺序选择整轮视频', 'Choose this solve or all clips in round order')
        : t('一段完整录像，或按顺序选择多把视频', 'One full recording or separate clips in solve order')}</p>}
      <button className="rf-button rf-primary" disabled={busy} onClick={() => choose(null)}><Plus size={18} />{loading ? t('读取中', 'Loading') : t('选择视频', 'Choose videos')}</button>
      {keys.length > 0 && <h3>{t('本机草稿', 'Local drafts')}</h3>}
      {keys.map(k => <div className="rf-row rf-draft" key={k}>
        <button className="rf-button" disabled={busy} onClick={() => void draft(async () => {
          const project = await openFilm(k, source);
          void setAttempt(null);
          void setRecon(null);
          setProject(project);
          setKey(k);
          setSaved(true);
        })}>{k.slice(k.indexOf(' ') + 1)}</button>
        <button disabled={busy} className="rf-button rf-delete" aria-label={t('删除草稿', 'Delete draft')} onClick={() => {
          if (window.confirm(t('删除本机保存的这份草稿和视频副本？', 'Delete this local draft and its video copies?'))) {
            void draft(async () => { await deleteFilm(k); setKeys(await savedFilms()); });
          }
        }}><Trash2 size={16} /></button>
      </div>)}
    </div> : <div className="rf-layout" ref={panel}>
      <div className="rf-view">
        {art && <Player key={index + ':' + clip.source.file.name + ':' + clip.source.file.lastModified + ':' + !!clip.estimated}
          project={p} art={previewArt ?? art} index={index} edit={edit} moveInset={inset => change({ inset })}
          active={active} disabled={busy} playing={playing} play={play} next={next} />}
      </div>
      <ResizeDivider className="rf-divider" label={t('调整预览宽度', 'Resize preview')}
        getSize={el => el.previousElementSibling!.getBoundingClientRect().width}
        onResize={(el, value) => {
          panel.current!.style.setProperty('--rf-width', value + 'px');
          return el.previousElementSibling!.getBoundingClientRect().width;
        }} />
      <div className="rf-options">
        <fieldset disabled={busy || playing}>
          <Details project={p} change={change} />
          <div className="rf-row">
            <h3>{t('单次成绩', 'Results')}</h3>
            {canLocate && <button className="rf-button rf-soft" onClick={() => detect()}>{t('自动定位起表和拍表', 'Find starts and stops')}</button>}
            {clips.length < 5 && <button className="rf-button rf-soft" onClick={() => choose(null)}><Plus size={16} />{t('添加视频', 'Add video')}</button>}
          </div>
          <div className="rf-attempts">
            {clips.map((c, i) => <div key={i} data-selected={i === index}>
              <button className="rf-button rf-clip" aria-pressed={i === index} onClick={() => select(i)}>
                <b>S{p.result?.attempt ?? i + 1}</b><span>{c.source.file.name}</span>
                {c.estimated ? <small>{t('估计', 'Estimated')}</small> : bounds(c, i === clips.length - 1).ready ? <Check size={17} aria-label={t('已标记', 'Marked')} /> : <small>{t('待标记', 'Mark stop')}</small>}
              </button>
              <input className="rf-field" aria-label={'S' + (p.result?.attempt ?? i + 1) + ' ' + t('成绩', 'Result')} value={c.score} placeholder="0.00"
                onFocus={() => select(i)} onChange={e => edit({ score: e.target.value }, i)} />
            </div>)}
          </div>
          <div className="rf-row">
            <button className="rf-button" disabled={!index} aria-label={t('上移', 'Move up')} onClick={() => move(index - 1)}><ArrowUp size={17} /></button>
            <button className="rf-button" disabled={index === clips.length - 1} aria-label={t('下移', 'Move down')} onClick={() => move(index + 1)}><ArrowDown size={17} /></button>
            <button className="rf-button" onClick={() => choose(index)}>{t('替换', 'Replace')}</button>
            {clips.length === 1 && formats[p.format] > 1 && <button className="rf-button" onClick={() => change({
              clips: Array.from({ length: formats[p.format] }, (_, i) => i ? reuseClip(clip) : clip),
            })}>{t('整轮用这段视频', 'Use this video for the round')}</button>}
            {clips.length < 5 && <button className="rf-button" onClick={() => {
              const copy = [...clips, reuseClip(clip)];
              change({ clips: copy, format: formats[p.format] < copy.length ? 'Ao5' : p.format, result: undefined, rank: '' });
              select(clips.length);
            }}>{t('同一视频再选一把', 'Reuse video')}</button>}
            <button className="rf-button rf-delete" aria-label={t('移除', 'Remove')} onClick={remove}><Trash2 size={17} /></button>
          </div>
          {clip.estimated && clip.replay?.captured ? <small>{t('请核对成绩和估计的拍表位置，可逐帧调整。', 'Check the result and estimated stop. You can adjust it frame by frame.')}</small> :
            clips.some(c => c.estimated) && <small>{t('已按画面动作和成绩估计时间。请核对拍表帧，需要调整时重新标记。', 'Estimates use motion and results. Check each stop frame and mark again to adjust.')}</small>}
          {filmPuzzle(p.event) && <Subtitles project={p} index={index}
            key={[p.event, index, clip.source.file.name, clip.source.file.lastModified, p.solver?.id, p.result?.competition, p.result?.round].join(':')}
            simulate={async input => {
              setLoading(true);
              try {
                const { manualReplay } = await import('@/lib/video-tools/round/manual');
                edit({ replay: { ...await manualReplay(input), hands: clip.replay?.hands }, captions: undefined });
              } finally { setLoading(false); }
            }}
            apply={captions => edit({ captions })} analyze={scramble => {
              const { from, to, start, stop } = bounds(clip, index === clips.length - 1);
              setReview({ scramble, transform: { rotation: clip.rotation, flipH: !!clip.flipH, flipV: !!clip.flipV },
                range: { start: Math.max(from, start - .2), end: Math.min(to, stop + .15) } });
            }} />}
          {clip.replay && !clip.replay.manual && !clip.replay.captured && !clip.captions && <small role="alert">
            {t('原解法无法直接仿真。标记拍表后，可展开复盘核对打乱和解法。', 'Replay unavailable. Mark the stop and open the reconstruction to check the scramble and solution.')}
          </small>}
          {syncing >= 0 && <div className="rf-row">
            <small role="status">S{p.result?.attempt ?? syncing + 1}　{t('正在对齐实拍转动，立即预览或导出将使用估算时间。', 'Aligning turns. Previewing or exporting now uses estimated times.')}</small>
            <button className="rf-button" onClick={skip}>{t('跳过', 'Skip')}</button>
          </div>}
          {clip.replay?.manual && <small>
            {synced && (synced.alignment?.method === 'both' ? t('已结合画面和转动声估算每步时间。', 'Turn times estimated from motion and clicks.')
              : synced.alignment?.method === 'video' ? t('已根据画面动作估算每步时间。', 'Turn times estimated from video motion.')
              : synced.alignment?.method === 'audio' ? t('已根据转动声估算每步时间。', 'Turn times estimated from audio clicks.')
              : t('已按阶段用时和步数估算每步时间。', 'Turn times estimated from stage durations and move counts.'))}
            {!clip.replay.scramble && t('起始状态由解法反推。', ' The starting state is inferred from the solution.')}
          </small>}
          {filmPuzzle(p.event) && canSimulate(clip) && clip.replay && <BoolToggle
            label={t('仿真复盘', 'Simulated replay')} value={!!clip.replay.simulation}
            onChange={simulation => edit({ replay: { ...clip.replay!, simulation } })} />}
          {p.event !== '333oh' && canShowHands(clip) && clip.replay && <BoolToggle
            label={t('显示手指', 'Show hands')} value={!!clip.replay.hands}
            onChange={hands => edit({ replay: { ...clip.replay!, hands } })} />}
          {clips.some(simulated) && <BoolToggle
            label={t('横屏画中画', 'Landscape picture-in-picture')} value={!!p.landscape}
            onChange={landscape => change({ landscape })} />}
          <Signature project={p} change={change} />
          {!ready && <small>{clips.length < formats[p.format] ? t('请补齐本轮视频，或调整赛制', 'Add missing clips or change the format') :
            t('填写成绩并逐把标记拍表。罚时可写 4.11+2，也可填 DNF 或 DNS。', 'Enter results and mark each stop. Use 4.11+2, DNF or DNS for penalties.')}</small>}
          {clips.length > 1 && <div>
            <BoolToggle label={t('高光合集', 'Highlights')} value={!!p.highlights} onChange={highlights => change({ highlights })} />
            {p.highlights && <small className="rf-highlight-info">{t('完整保留最快一把，其他只留拍表前 1.5 秒和成绩。', 'Keep the fastest solve in full and the last 1.5 seconds and result of each other solve.')}</small>}
          </div>}
          <div className="rf-row rf-actions">
            <button disabled={!ready} className="rf-button rf-soft" onClick={() => { select(0); play(true); }}><Play size={16} />{t('预览成片', 'Preview film')}</button>
            <button className="rf-button" disabled={!ready} onClick={() => encode(true)}>{t('下载封面', 'Save cover')}</button>
            <button disabled={!ready} className="rf-button rf-primary" onClick={() => encode()}><Download size={17} />{t('导出 MP4', 'Export MP4')}</button>
          </div>
          <div className="rf-row rf-drafts">
            <button className="rf-button" disabled={saved} onClick={save}>{saved ? t('已保存到本机', 'Saved locally') : t('保存本机草稿（含视频）', 'Save local draft with videos')}</button>
            <button className="rf-button" onClick={() => {
              if (saved || window.confirm(t('未保存的剪辑将丢失，仍要关闭吗？', 'Close and discard unsaved edits?'))) closeProject();
            }}>{t('关闭', 'Close')}</button>
          </div>
        </fieldset>
        {percent !== undefined && <div className="rf-row"><progress max={100} value={percent} />{percent}%
          <button className="rf-button" onClick={() => abort.current?.abort()}>{scanning ? t('取消分析', 'Cancel analysis') : t('取消导出', 'Cancel export')}</button></div>}
      </div>
    </div>}
    {message && <p role="alert">{message}</p>}
  </section>;
}
