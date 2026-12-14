'use client';
import { persistItem } from '@/lib/safe-storage';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { canonicalize3x3WideMoves } from '@cuberoot/shared/alg-notation';
import { parseAsString, useQueryStates } from 'nuqs';
import { Bookmark, BookmarkCheck, Camera, Check, Fingerprint, Link2, LockKeyhole, LockKeyholeOpen, Search, Trash2 } from '@app-foundation/icons/lucide';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { CompactSelect } from '@/components/CompactSelect';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { gripNames } from '../grips/catalog';
import { sampleAlg, readMoves, optionsFor, sides, type Locks, type Start, type Plan, type Move } from './search';
import { link, params, savedKey, loadSaved, resolvePlans, libraryLocks, shotLink, type Selection } from './plans';
import { colorSide, gripLabel, label, regripCode, face } from './labels';
import { at, matchPosition, middle } from './sequence';
import { Candidates } from './Candidates';
import { PlanAnimation } from './PlanAnimation';
import type { Regrips } from './regrips';
import { events, eventPosition } from './events';
import { Timeline } from './Timeline';
import './fingertricks.css';

const Library = dynamic(() => import('../AlgsPanel'));
const searchParams = { ...params, algHtml: parseAsString };
const starts = ['auto', ...gripNames] as const;
type Tab = 'plans' | 'library' | 'saved';
type EditState = Pick<Selection, 'pins' | 'pick' | 'rg' | 'step'>;

function Player({ yubi, change, plan, moves, position, playing, setPlaying, seek, locks, pin }: {
  yubi: boolean; change?: 'L' | 'R'; plan: Plan; moves: Move[]; position: number; playing: boolean; setPlaying(value: boolean): void;
  seek(value: number, play?: boolean): void; locks: Locks; pin(locks: Locks): void;
}) {
  const t = useT();
  const { index, step, turn } = at(plan, position);
  const options = useMemo(() => optionsFor({ ...moves[index], grips: step.entry }, step.entry), [moves, index, step]);
  const count = plan.steps.length;
  const locked = !!locks[index];
  const name = label(step, t);
  return <PlanAnimation plan={plan} position={position} playing={playing} setPlaying={setPlaying} seek={seek}>
    <div className="ft-inspect">
      {change && <span data-side={change}>
        {yubi ? regripCode(change) : change === 'R' ? t('右手换手', 'Right regrip') : t('左手换手', 'Left regrip')}
        {' '}{face[step.before[change]]} → {face[step.entry[change]]}
      </span>}
      <span data-side={colorSide(step)}>{index + 1} / {count} <b>{step.notation}</b>
        <small>{change ? t('换手', 'Regrip') : !turn ? t('准备', 'Prepare') : Math.round(turn * step.take.quarters * 90) + '°'}</small>
      </span>
      <CompactSelect value={step.code} ariaLabel={t('更换并锁定指法', 'Choose and pin finger trick')} label={name}
        disabled={options.length < 2} items={options.map(value => ({ value: value.code, label: label(value, t) }))}
        onChange={code => pin({ ...locks, [index]: code })} />
      <button data-ft-button aria-pressed={locked} onClick={() => {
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
  </PlanAnimation>;
}

export default function Workspace() {
  const t = useT();
  const [query, setQuery] = useQueryStates(searchParams);
  const { alg, algHtml, left, right, pick, rg } = query;
  const [yubi, setYubi] = useState(true);
  useEffect(() => {
    try { setYubi(localStorage.getItem('sim.fingertricks.notation') !== 'site'); } catch { /* session only */ }
  }, []);
  function notation(value: boolean) {
    setYubi(value);
    persistItem('sim.fingertricks.notation', value ? 'yubi' : 'site');
  }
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
  const [past, setPast] = useState<EditState[]>([]);
  const [future, setFuture] = useState<EditState[]>([]);
  const [saved, setSaved] = useState(loadSaved);
  const [error, setError] = useState('');
  const [hasInput, setHasInput] = useState(!!alg);
  const input = useRef<AlgInputHandle>(null);
  const { copy, copied, feedback } = useCopy();
  const result = useMemo(() => imported ? resolvePlans(alg, { L: left, R: right }, imported, rg) : 'marks',
    [alg, left, right, imported, rg]);
  const valid = typeof result !== 'string';
  const plans = valid ? result.plans : [];
  const rank = Math.max(0, Math.min(pick - 1, plans.length - 1));
  const plan = plans[rank];
  const position = plan && cursor.anchor ? matchPosition(cursor.anchor, plan, cursor.value) : cursor.value;
  const pos = plan && Number.isFinite(position) ? Math.min(plan.steps.length, Math.max(0, position)) : 0;
  const { index, fraction } = plan ? at(plan, pos) : { index: 0, fraction: 0 };
  const columns = useMemo(() => plan ? events(plan) : [], [plan]);
  const activeSide = columns.find(c => c.index === index && fraction <= c.end)?.side;
  const invalid = t('请输入有效的三阶公式，最多 120 步。', 'Enter a valid 3×3 algorithm of up to 120 moves.');
  const conflict = t('换手与当前指法或起手冲突。请改选握姿或解锁指法。', 'Incompatible grips or finger tricks. Choose another grip or unpin a move.');
  const unsupported = t('暂不支持这条公式中的指法标记。', 'These finger marks are not supported yet.');
  const message = error || (result === 'input' ? invalid : result === 'pins' ? conflict : result === 'marks' ? unsupported : '');
  const snapshot = { alg, left, right, pins, rg, pick: rank + 1, step: Number(pos.toFixed(4)) };
  useEffect(() => {
    if (plan && !playing && snapshot.step !== query.step) void setQuery({ step: snapshot.step });
  }, [plan, playing, snapshot.step, query.step, setQuery]);
  const savedIndex = useMemo(() => {
    const key = link({ alg, left, right, pins, rg, pick: rank + 1 });
    return saved.findIndex(item => link({ ...item, step: 0 }) === key);
  }, [alg, left, right, pins, rg, rank, saved]);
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
    void setQuery({ alg: next, algHtml: null, pins: marks, rg: next === alg && !html ? rg : {}, pick: 1, step: 0, ...start });
  }
  function changeGrip(side: 'L' | 'R', value: Start['L']) {
    if (valid && resolvePlans(alg, { L: left, R: right, [side]: value }, pins, rg) === 'pins') {
      setError(conflict);
      return;
    }
    seek(0);
    setError('');
    resetHistory();
    void setQuery({ [side === 'L' ? 'left' : 'right']: value, pick: 1, step: 0 });
  }
  const choose = useCallback((n: number, i?: number, target?: number) => {
    if (!plan) return;
    setPlaying(false);
    setCursor(current => ({
      value: i === undefined ? matchPosition(current.anchor ?? plan, plans[n], current.value) : target ?? middle(plans[n], i),
      anchor: plans[n],
    }));
    revealPlayer();
    void setQuery({ pick: n + 1 });
  }, [plan, plans, revealPlayer, setQuery]);
  function pin(next: Locks, edits: Regrips = rg, move?: number, side?: 'R' | 'L') {
    const updated = resolvePlans(alg, { L: left, R: right }, next, edits);
    if (typeof updated === 'string') {
      setError(conflict);
      return;
    }
    if (valid) setPast(items => [...items.slice(-49), { pins, pick, rg, step: pos }]);
    setFuture([]);
    setError('');
    if (move !== undefined) {
      const first = updated.plans[0];
      const column = events(first).find(c => c.index === move && c.side === side)!;
      setPlaying(false);
      setCursor({ value: eventPosition(column) });
    } else seek(pos);
    setTab('plans');
    void setQuery({ pins: next, rg: edits, algHtml: null, pick: 1 });
  }
  function history(redo: boolean) {
    const list = redo ? future : past;
    const state = list.at(-1);
    if (!state) return;
    (redo ? setFuture : setPast)(list.slice(0, -1));
    (redo ? setPast : setFuture)(items => [...items, { pins, pick, rg, step: pos }]);
    setError('');
    setPlaying(false);
    setCursor({ value: state.step });
    void setQuery({ ...state, algHtml: null });
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z'
        || (event.target as Element)?.closest('input, textarea, [contenteditable], [role=dialog]')) return;
      if (!(event.shiftKey ? future : past).length) return;
      event.preventDefault();
      history(event.shiftKey);
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  function save(list: Selection[]) {
    try {
      if (!persistItem(savedKey, JSON.stringify(list))) throw new Error('Storage unavailable');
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
        <button data-ft-button type="submit" className="ft-submit"><Search size={16}/>{t('搜索', 'Search')}</button>
      </form>
      <div className="ft-actions">
        <button data-ft-button title={saveLabel} aria-label={saveLabel} aria-pressed={savedIndex >= 0} disabled={!plan} onClick={() => {
          if (savedIndex < 0) save([snapshot, ...saved]);
          else setTab('saved');
        }}>{savedIndex < 0 ? <Bookmark size={17}/> : <BookmarkCheck size={17}/>}<span>{saveLabel}</span></button>
        <button data-ft-button title={shareLabel} aria-label={shareLabel} disabled={!plan} onClick={() => void copy(link(window.location.origin + window.location.pathname, snapshot))}>
          {copied ? <Check size={17}/> : <Link2 size={17}/>}<span>{shareLabel}</span>
        </button>
      </div>
    </header>
    {message && <div className="ft-message" role="alert">{message}
      {result === 'marks' ? <button data-ft-button onClick={() => void setQuery({ algHtml: null })}>
        {t('只导入转动', 'Import moves only')}</button> : !valid && <button data-ft-button onClick={() => result === 'pins' ? pin({}, {}) : search(sampleAlg)}>
        {result === 'pins' ? t('清除约束', 'Clear edits') : t('示例', 'Example')}</button>}
    </div>}
    <div className="ft-main">
      {valid && plan ? <Player yubi={yubi} change={activeSide} plan={plan} moves={result.moves} locks={pins} pin={pin} position={pos}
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
        {tab === 'plans' && <Candidates yubi={yubi} activeSide={activeSide} plans={plans} selected={rank} locks={pins} index={index} choose={choose} />}
        {tab === 'library' && <Suspense fallback={<div role="status">{t('加载公式库…', 'Loading algorithms…')}</div>}>
          <Library activePuzzle={3} insert onSelect={(_, text, _name, html) => search(text, html)}/>
        </Suspense>}
        {tab === 'saved' && <div className="ft-results">
          {!saved.length && <p>{t('点击顶部的保存，就能在本机找回这套指法。', 'Save a plan to keep it on this device.')}</p>}
          {saved.map((record, i) => <div className="ft-saved" key={i}>
            <button data-ft-button onClick={() => restore(record)}>
              <b>{canonicalize3x3WideMoves(record.alg)}</b><span>{t(`方案 ${record.pick}`, `Plan ${record.pick}`)}&ensp;{t('锁定', 'Pinned')} {Object.keys(record.pins).length}
              {Object.keys(record.rg).length > 0 && <>&ensp;{t('换手编辑', 'Grip edits')} {Object.keys(record.rg).length}</>}</span>
            </button>
            <button data-ft-button onClick={() => save(saved.filter((_, n) => n !== i))} title={t('移除', 'Remove')}><Trash2 size={15}/></button>
          </div>)}
        </div>}
      </aside>
    </div>
    {valid && plan && <Timeline moves={result.moves} edits={rg} update={pin} yubi={yubi} notation={notation} plans={plans} plan={plan} position={pos} locks={pins} seek={seek} undo={past.length ? () => history(false) : undefined}
      redo={future.length ? () => history(true) : undefined} clear={() => pin({}, {})}/>}
  </main>;
}
