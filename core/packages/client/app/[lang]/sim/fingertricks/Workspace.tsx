'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { parseAsString, useQueryStates } from 'nuqs';
import { Bookmark, BookmarkCheck, Camera, Check, Fingerprint, Link2, LockKeyhole, LockKeyholeOpen, Search, Trash2 } from '@app-foundation/icons/lucide';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import PlaybackBar, { PlaybackSpeedSelect } from '@/components/PlaybackBar';
import { CompactSelect } from '@/components/CompactSelect';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { gripNames } from '../grips/catalog';
import { sampleAlg, readMoves, optionsFor, sides, type Locks, type Start, type Plan, type Move } from './search';
import { link, params, savedKey, loadSaved, resolvePlans, libraryLocks, shotLink, type Selection } from './plans';
import { colorSide, gripLabel, label } from './labels';
import { at, duration, matchPosition, middle } from './sequence';
import { Candidates } from './Candidates';
import { Stage } from './Stage';
import { Timeline } from './Timeline';
import './fingertricks.css';

const Library = dynamic(() => import('../AlgsPanel'));
const searchParams = { ...params, algHtml: parseAsString };
const starts = ['auto', ...gripNames] as const;
type Tab = 'plans' | 'library' | 'saved';
const speedOptions = [.25, .5, 1, 1.5, 2] as const;
type PinsState = Pick<Selection, 'pins' | 'pick'>;

function Player({ plan, moves, position, playing, setPlaying, seek, locks, pin }: {
  plan: Plan; moves: Move[]; position: number; playing: boolean; setPlaying(value: boolean): void;
  seek(value: number, play?: boolean): void; locks: Locks; pin(locks: Locks): void;
}) {
  const t = useT();
  const [speed, setSpeed] = useState<number>(1);
  const [ready, setReady] = useState(false);
  const { index, step, turn } = at(plan, position);
  const options = useMemo(() => optionsFor(moves[index], step.before), [moves, index, step]);
  const count = plan.steps.length;
  const locked = !!locks[index];
  const name = label(step, t);
  function toggle() {
    if (playing) { setPlaying(false); return; }
    if (position >= count) seek(0);
    setPlaying(true);
  }
  useEffect(() => {
    if (!ready) setPlaying(false);
  }, [ready, setPlaying]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented ||
        (e.target as Element)?.closest('input, textarea, button, [contenteditable], [role=listbox], select')) return;
      if (e.code === 'Space' && ready) toggle();
      else if (e.key === 'ArrowLeft') seek(Math.max(0, Math.ceil(position) - 1));
      else if (e.key === 'ArrowRight') seek(Math.min(count, Math.floor(position) + 1));
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return <div className="ft-player">
    <div className="ft-stage">
      <Stage plan={plan} position={position} onReady={setReady}/>
      <div className="ft-readout" data-side={colorSide(step)}>
        <strong>{step.take.move}</strong><span>{name}</span>
        <small>{!turn ? t('准备', 'Prepare') : Math.round(turn * step.take.quarters * 90) + '°'}</small>
      </div>
    </div>
    <div className="ft-inspect">
      <span>{t(`第 ${index + 1} 步`, `Step ${index + 1}`)} <b>{step.take.move}</b></span>
      <CompactSelect value={step.code} ariaLabel={t('更换并锁定指法', 'Choose and pin finger trick')} label={name}
        disabled={options.length < 2} items={options.map(value => ({ value: value.code, label: label(value, t) }))}
        onChange={code => pin({ ...locks, [index]: code })} />
      <button aria-pressed={locked} onClick={() => {
        const next = { ...locks };
        if (locked) delete next[index];
        else next[index] = step.code;
        pin(next);
      }} title={t('固定这一步，重新搜索其他步骤', 'Keep this stroke and replan the rest')}>
        {locked ? <LockKeyhole size={15}/> : <LockKeyholeOpen size={15}/>}
        {locked ? t('已锁定', 'Pinned') : t('锁定', 'Pin')}
      </button>
      <AppLink href={shotLink(step, turn)} title={t('查看这一步的拍摄摆位', 'Camera setup for this turn')}>
        <Camera size={16}/><span>{t('拍摄', 'Cameras')}</span>
      </AppLink>
    </div>
    <div className="ft-controls">
      <PlaybackBar layout="balanced" step={position} total={count} playing={playing} continuous
        onScrub={seek} onSkipStart={() => seek(0)} onStepBack={() => seek(Math.max(0, Math.ceil(position) - 1))}
        onTogglePlay={() => { if (ready) toggle(); }} onStepForward={() => seek(Math.min(count, Math.floor(position) + 1))}
        onSkipEnd={() => seek(count)} labels={{ skipStart: t('回到开头', 'Go to start'), stepBack: t('上一步', 'Previous step'),
          play: t('播放', 'Play'), pause: t('暂停', 'Pause'), stepForward: t('下一步', 'Next step'),
          skipEnd: t('跳到结尾', 'Go to end'), scrub: t('播放进度', 'Playback position') }}
        leading={<span className="ft-counter">{index + 1} / {count}</span>}
        trailing={<PlaybackSpeedSelect label={t('播放速度', 'Speed')} options={speedOptions} value={speed} onChange={setSpeed}/>} />
    </div>
    {playing && <Clock plan={plan} speed={speed} position={position} advance={seek} />}
  </div>;
}

function Clock({ plan, speed, position, advance }: {
  plan: Plan; speed: number; position: number; advance(pos: number, play: boolean): void;
}) {
  const callback = useRef(advance);
  const start = useRef(position);
  useEffect(() => { callback.current = advance; start.current = position; }, [advance, position]);
  useEffect(() => {
    let raf = 0, pos = start.current, prev = performance.now();
    function tick(now: number) {
      const step = plan.steps[Math.floor(pos)];
      if (!step) return callback.current(plan.steps.length, false);
      // Display a completed layer before handing it to the next finger.
      pos = Math.min(Math.floor(pos) + 1, pos + Math.max(0, Math.min(now - prev, 65)) * speed / duration(step));
      prev = now;
      callback.current(pos, pos < plan.steps.length);
      if (pos < plan.steps.length) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [plan, speed]);
  return null;
}

export default function Workspace() {
  const t = useT();
  const [query, setQuery] = useQueryStates(searchParams);
  const { alg, algHtml, left, right, pick } = query;
  const imported = useMemo(() => {
    if (!algHtml) return query.pins;
    try { return libraryLocks(alg, algHtml); }
    catch { return null; }
  }, [alg, algHtml, query.pins]);
  const pins = imported ?? query.pins;
  const [tab, setTab] = useState<Tab>('plans');
  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState<{ value: number; anchor?: Plan }>({ value: query.step });
  const [carry, setCarry] = useState(false);
  const workspace = useRef<HTMLElement>(null);
  const [past, setPast] = useState<PinsState[]>([]);
  const [future, setFuture] = useState<PinsState[]>([]);
  const [saved, setSaved] = useState(loadSaved);
  const [error, setError] = useState('');
  const [hasInput, setHasInput] = useState(!!alg);
  const input = useRef<AlgInputHandle>(null);
  const { copy, copied, feedback } = useCopy();
  const result = useMemo(() => imported ? resolvePlans(alg, { L: left, R: right }, imported) : 'marks',
    [alg, left, right, imported]);
  const valid = typeof result !== 'string';
  const plans = valid ? result.plans : [];
  const rank = Math.max(0, Math.min(pick - 1, plans.length - 1));
  const plan = plans[rank];
  const position = plan && cursor.anchor ? matchPosition(cursor.anchor, plan, cursor.value) : cursor.value;
  const pos = plan && Number.isFinite(position) ? Math.min(plan.steps.length, Math.max(0, position)) : 0;
  const index = plan ? at(plan, pos).index : 0;
  const invalid = t('请输入有效的三阶公式，最多 120 步。', 'Enter a valid 3×3 algorithm of up to 120 moves.');
  const conflict = t('这些锁定指法无法连用，请调整起手或解锁。', 'These pins conflict. Change the starting grips or unpin a move.');
  const unsupported = t('暂不支持这条公式中的指法标记。', 'These finger marks are not supported yet.');
  const message = error || (result === 'input' ? invalid : result === 'pins' ? conflict : result === 'marks' ? unsupported : '');
  const snapshot = { alg, left, right, pins, pick: rank + 1, step: Number(pos.toFixed(4)) };
  useEffect(() => {
    if (plan && !playing && snapshot.step !== query.step) void setQuery({ step: snapshot.step });
  }, [plan, playing, snapshot.step, query.step, setQuery]);
  const savedIndex = useMemo(() => {
    const key = link({ alg, left, right, pins, pick: rank + 1 });
    return saved.findIndex(item => link({ ...item, step: 0 }) === key);
  }, [alg, left, right, pins, rank, saved]);
  function seek(value: number, play = false) {
    setPlaying(play);
    setCursor({ value, anchor: plan });
  }
  const revealPlayer = useCallback(() => {
    const viewer = workspace.current?.querySelector('.ft-player');
    if (viewer && viewer.getBoundingClientRect().top < 0) viewer.scrollIntoView({ block: 'nearest' });
  }, []);
  function resetHistory() { setPast([]); setFuture([]); }
  function search(text: string, html?: string) {
    const next = text.trim();
    let marks: Locks;
    try {
      readMoves(next);
      marks = html ? libraryLocks(next, html) : next === alg ? pins : {};
    } catch {
      setError(html ? unsupported : invalid);
      return;
    }
    setError('');
    seek(0);
    resetHistory();
    revealPlayer();
    setTab('plans');
    input.current?.setText(next);
    setHasInput(true);
    const start = carry && plan && next !== alg ? { left: plan.end.L, right: plan.end.R } : {};
    void setQuery({ alg: next, algHtml: null, pins: marks, pick: 1, step: 0, ...start });
  }
  function changeGrip(side: 'L' | 'R', value: Start['L']) {
    seek(0);
    setError('');
    resetHistory();
    void setQuery({ [side === 'L' ? 'left' : 'right']: value, pick: 1, step: 0 });
  }
  const choose = useCallback((n: number, i?: number) => {
    if (!plan) return;
    setPlaying(false);
    setCursor(current => ({
      value: i === undefined ? matchPosition(current.anchor ?? plan, plans[n], current.value) : middle(plans[n], i),
      anchor: plans[n],
    }));
    revealPlayer();
    void setQuery({ pick: n + 1 });
  }, [plan, plans, revealPlayer, setQuery]);
  function pin(next: Locks) {
    setPast(items => [...items.slice(-49), { pins, pick }]);
    setFuture([]);
    setError('');
    seek(pos);
    setTab('plans');
    void setQuery({ pins: next, algHtml: null, pick: 1 });
  }
  function history(redo: boolean) {
    const list = redo ? future : past;
    const state = list.at(-1);
    if (!state) return;
    (redo ? setFuture : setPast)(list.slice(0, -1));
    (redo ? setPast : setFuture)(items => [...items, { pins, pick }]);
    seek(pos);
    void setQuery({ ...state, algHtml: null });
  }
  function save(list: Selection[]) {
    try {
      localStorage.setItem(savedKey, JSON.stringify(list));
      setSaved(list);
      setError('');
    } catch { setError(t('本机保存失败，请复制链接。', 'Local storage unavailable. Copy the link instead.')); }
  }
  function restore(item: Selection) {
    setPlaying(false);
    setCursor({ value: item.step });
    revealPlayer();
    resetHistory();
    setTab('plans');
    setError('');
    input.current?.setText(item.alg);
    setHasInput(true);
    void setQuery({ ...item, algHtml: null });
  }
  const saveLabel = savedIndex < 0 ? t('保存', 'Save') : t('已保存', 'Saved');
  const shareLabel = copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制链接', 'Copy link');
  return <main className="ft-app" ref={workspace}>
    <header className="ft-header">
      <PageBackLink fallback="/sim" />
      <h1><Fingerprint size={25}/>{t('指法搜索', 'Finger tricks')}</h1>
      <form onSubmit={event => { event.preventDefault(); search(input.current?.getText() ?? ''); }}>
        <label htmlFor="ft-alg" className="ft-label">{t('三阶公式', '3×3 algorithm')}</label>
        <AlgInput id="ft-alg" ref={input} key={alg} initialText={alg} inputMode="text" autoResize
          ariaInvalid={!!error} placeholder={t('输入三阶公式', 'Enter a 3×3 algorithm')} className="ft-input"
          onChange={value => { setError(''); setHasInput(!!value); }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault(); search(input.current?.getText() ?? '');
          } }} />
        {hasInput && <ClearButton variant="standalone" onClick={() => {
          input.current?.setText('');
          input.current?.focus();
          setHasInput(false);
          setError('');
        }}/>}
        <button type="submit" className="ft-submit"><Search size={16}/>{t('搜索', 'Search')}</button>
      </form>
      <div className="ft-actions">
        <button title={saveLabel} aria-label={saveLabel} aria-pressed={savedIndex >= 0} disabled={!plan} onClick={() => {
          if (savedIndex < 0) save([snapshot, ...saved]);
          else setTab('saved');
        }}>{savedIndex < 0 ? <Bookmark size={17}/> : <BookmarkCheck size={17}/>}<span>{saveLabel}</span></button>
        <button title={shareLabel} aria-label={shareLabel} disabled={!plan} onClick={() => void copy(link(window.location.origin + window.location.pathname, snapshot))}>
          {copied ? <Check size={17}/> : <Link2 size={17}/>}<span>{shareLabel}</span>
        </button>
      </div>
    </header>
    {message && <div className="ft-message" role="alert">{message}
      {result === 'marks' ? <button onClick={() => void setQuery({ algHtml: null })}>
        {t('只导入转动', 'Import moves only')}</button> : !valid && <button onClick={() => result === 'pins' ? pin({}) : search(sampleAlg)}>
        {result === 'pins' ? t('解锁全部', 'Unpin all') : t('示例', 'Example')}</button>}
    </div>}
    <div className="ft-main">
      {valid && plan ? <Player plan={plan} moves={result.moves} locks={pins} pin={pin} position={pos}
        playing={playing} setPlaying={setPlaying} seek={seek} /> : <div className="ft-blank"><Fingerprint size={60}/></div>}
      <aside className="ft-panel">
        <div className="ft-grips">
          {sides.map(side => {
            const value = side === 'L' ? left : right;
            const name = side === 'L' ? t('左手', 'Left') : t('右手', 'Right');
            return <div key={side} data-side={side}>
              {name}<CompactSelect value={value} ariaLabel={name + t('起手', ' grip')} label={gripLabel(value, t)}
                items={starts.map(value => ({ value, label: gripLabel(value, t) }))} onChange={v => changeGrip(side, v)}/>
            </div>;
          })}
        </div>
        <div className="ft-carry">
          <BoolToggle value={carry} onChange={setCarry} label={t('下一条沿用收手', 'Carry final grips')}/>
          <AppLink href="/sim/grips" prefetch={false}>{t('起手与手法', 'Grip & turn atlas')}</AppLink>
        </div>
        <LiquidGlassChips className="ft-tabs" ariaLabel={t('选择列表', 'Browse')} value={tab}
          onChange={setTab} items={[{ value: 'plans', label: t('候选方案', 'Plans') },
            { value: 'library', label: t('公式库', 'Library') }, { value: 'saved', label: t('已保存', 'Saved') }] as const} />
        {tab === 'plans' && <Candidates plans={plans} selected={rank} locks={pins} index={index} choose={choose} />}
        {tab === 'library' && <Suspense fallback={<div role="status">{t('加载公式库…', 'Loading algorithms…')}</div>}>
          <Library activePuzzle={3} insert onSelect={(_, text, _name, html) => search(text, html)}/>
        </Suspense>}
        {tab === 'saved' && <div className="ft-results">
          {!saved.length && <p>{t('点击顶部的保存，就能在本机找回这套指法。', 'Save a plan to keep it on this device.')}</p>}
          {saved.map((record, i) => <div className="ft-saved" key={i}>
            <button onClick={() => restore(record)}>
              <b>{record.alg}</b><span>{t(`方案 ${record.pick}`, `Plan ${record.pick}`)} · {t('锁定', 'Pinned')} {Object.keys(record.pins).length}</span>
            </button>
            <button onClick={() => save(saved.filter((_, n) => n !== i))} title={t('移除', 'Remove')}><Trash2 size={15}/></button>
          </div>)}
        </div>}
      </aside>
    </div>
    {plan && <Timeline plans={plans} plan={plan} position={pos} locks={pins} seek={seek} undo={past.length ? () => history(false) : undefined}
      redo={future.length ? () => history(true) : undefined} clear={() => pin({})}/>}
  </main>;
}
