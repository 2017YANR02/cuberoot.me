'use client';
import { persistItem } from '@/lib/safe-storage';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import { canonicalize3x3WideMoves } from '@cuberoot/shared/alg-notation';
import { parseAsBoolean, parseAsString, useQueryState, useQueryStates } from 'nuqs';
import { BookOpen, ClipboardPaste, FolderOpen, PanelRightClose, PanelRightOpen, Settings2, ListEnd, Bookmark, BookmarkCheck, Camera, Check, Fingerprint, Link2, LockKeyhole, LockKeyholeOpen, Search, Trash2 } from '@app-foundation/icons/lucide';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { CompactSelect } from '@/components/CompactSelect';
import { useCopy } from '@/hooks/useCopy';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { SimTextContext } from '../useSimText';
import { useLang } from '@/i18n/tr';
import { caseLabel, languages, languageParam, FingerLocale, type FingerLang, useFingerT as useT } from './finger-locale';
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
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { YubiPlans } from './YubiPlans';
import { YubiPlayer } from './YubiPlayer';
import { YubiSaved, YubiTools, type Tool } from './YubiTools';
import { useYubi, useYubiSettings, type Practice } from './useYubi';
import { cleanQuery, readDraft, snapshot as exactPath, type Query } from './yubi-engine';
import type { ReconInput, Route, Stage } from './yubi-types';
import { bookmarkKey, loadBookmarks, runtime, yubiLink, yubiParams, type Model, type YubiBookmark } from './yubi';
import './fingertricks.css';
import './yubi.css';

const YubiBook = dynamic(() => import('./YubiBook'));
const YubiAtlas = dynamic(() => import('./YubiAtlas'));
const Library = dynamic(() => import('../AlgsPanel'));
const searchParams = { ...params, ...yubiParams, algHtml: parseAsString };
const starts = ['auto', ...gripNames] as const;
type Tab = 'plans' | 'library' | 'recorded' | 'saved';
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
      <button data-finger-control data-ft-button aria-pressed={locked} onClick={() => {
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
  const siteLang = useLang();
  const [choice, setChoice] = useQueryState('ftLang', languageParam);
  const lang = choice ?? siteLang;
  return <FingerLocale.Provider value={lang}>
    <FingerWorkspace lang={lang} setLang={value => void setChoice(value === siteLang ? null : value)}/>
  </FingerLocale.Provider>;
}

function FingerWorkspace({ lang, setLang }: { lang: FingerLang; setLang(lang: FingerLang): void }) {
  const t = useT();
  const [query, setQuery] = useQueryStates(searchParams);
  const router = useEntryRouter();
  const { alg, algHtml, left, right, pick, rg, engine, yc } = query;
  const atlasScroll = useRef(0);
  const [atlasFilter, setAtlasFilter] = useState({ hand: '', hold: '', move: '', query: '', shared: false });
  const [atlas, setAtlas] = useQueryState('atlas', parseAsBoolean.withDefault(false));
  const { settings, configure } = useYubiSettings();
  const [tool, setTool] = useState<Tool>();
  const [queue, setQueue] = useState({ lines: [] as string[], index: 0 });
  const [draft, setDraft] = useState<ReconInput>();
  const [pending, setPending] = useState<Route[]>();
  const stage = useRef<Stage | null>(null);
  const usingModel = engine !== 'cube';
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
  const [caseFilter, setCaseFilter] = useState('');
  // A case name can outlive a model edit, but only exact recordings carry yc.
  const [chosenCase, setChosenCase] = useState<{ id: string; alg: string }>();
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
  const result = useMemo(() => {
    if (!usingModel) return imported ? resolvePlans(alg, { L: left, R: right }, imported, rg) : 'marks';
    // YUBI expands commutators, wide turns and repetitions with its own grammar.
    return { moves: [] as Move[], plans: [] as Plan[] };
  }, [alg, left, right, imported, rg, usingModel]);
  const valid = typeof result !== 'string';
  const modelCase = chosenCase?.alg === alg ? chosenCase.id : undefined;
  const ctl = useYubi(engine, query, modelCase, (patch, fresh) => {
    if (fresh) {
      setPlaying(false); resetHistory(); setError(''); setTab('plans');
      if (patch.alg) {
        input.current?.setText(patch.alg);
        setHasInput(true);
        if (!patch.yRecon && settings.recon) configure({ recon: false });
      }
      revealPlayer();
    }
    const reset = fresh && patch.alg && patch.alg !== alg ? { pins: {}, rg: {}, step: 0, pick: 1, algHtml: null } : {};
    void setQuery({ ...reset, ...patch });
  });
  const ready = ctl.engine && ctl.doc ? { ...ctl, engine: ctl.engine, doc: ctl.doc } : null;
  const route = ctl.doc?.route;
  const caseId = route?.massanId || (ctl.doc?.source === 'search' ? modelCase : undefined);
  const caseName = caseId ? caseLabel(caseId, t) : undefined;
  const [bookmarks, setBookmarks] = useState(loadBookmarks);
  const plans = valid ? result.plans : [];
  const rank = Math.max(0, Math.min(pick - 1, plans.length - 1));
  const plan = plans[rank];
  const position = plan && cursor.anchor ? matchPosition(cursor.anchor, plan, cursor.value) : cursor.value;
  const pos = plan && Number.isFinite(position) ? Math.min(plan.steps.length, Math.max(0, position)) : 0;
  const { index, fraction } = plan ? at(plan, pos) : { index: 0, fraction: 0 };
  const columns = useMemo(() => plan ? events(plan) : [], [plan]);
  const activeSide = columns.find(c => c.index === index && fraction <= c.end)?.side;
  const invalid = t('请输入有效的三阶公式，最多 120 步。', 'Enter a valid 3×3 algorithm of up to 120 moves.');
  const conflict = t('换手与当前指法或起手冲突。请改选握姿或解锁指法。', 'This regrip conflicts with the finger trick or starting grip. Choose another grip or unpin a move.');
  const unsupported = t('暂不支持这条公式中的指法标记。', 'These finger marks are not supported yet.');
  const message = error || (usingModel && ctl.error) || (result === 'input' ? invalid : result === 'pins' ? conflict : result === 'marks' ? unsupported : '');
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
  function revealPanel(saved = false) {
    if (saved) setTab('saved');
    if (settings.hidden) configure({ hidden: false });
    requestAnimationFrame(() => workspace.current?.querySelector('.ft-panel')?.scrollIntoView({ block: 'start' }));
  }
  function resetHistory() { setPast([]); setFuture([]); }
  async function modelOpen(patch: Partial<Query>, carryState = false) {
    setError('');
    if (usingModel && ctl.engine) return ctl.open(patch, carryState);
    if (!patch.yRecon && settings.recon) configure({ recon: false });
    setPlaying(false); resetHistory(); setTab('plans'); revealPlayer();
    if (patch.alg) { input.current?.setText(patch.alg); setHasInput(true); }
    void setQuery({ ...cleanQuery, ...patch, engine: usingModel ? engine : settings.preference,
      pins: {}, rg: {}, pick: 1, step: 0, algHtml: null });
    return true;
  }
  async function openFile(routes: Route[], preference?: Model) {
    setError('');
    const model = preference === 'bld' || preference === 'cfop' ? preference : usingModel ? engine : settings.preference;
    if (ctl.engine && engine === model) return ctl.openFile(routes);
    setPending(routes);
    setPlaying(false);
    void setQuery({ engine: model, ...cleanQuery });
    return true;
  }
  useEffect(() => {
    if (!pending || !ctl.engine) return;
    setPending(undefined);
    void ctl.openFile(pending);
  }, [ctl, pending]);
  async function openText(text: string, lines?: string[]) {
    let patch: Partial<Query> = { alg: text.trim() };
    if (/^(https?:|#y=)/.test(text)) {
      try {
        const lib = await runtime();
        const url = new URL(text, window.location.href);
        const code = lib.shareCodeFrom(url.hash) || url.searchParams.get('yPath');
        const yRecon = url.searchParams.get('yRecon');
        if (code) patch = { yPath: code, yc: url.searchParams.get('yc') ?? '' };
        else if (yRecon) patch = { yRecon, alg: lib.parseSolution(readDraft(yRecon).solution).map(l => l.alg).join(' ') };
        else throw Error();
      } catch { setError(t('无法读取指法链接', 'Invalid path link', '共有リンクが無効です')); return false; }
    }
    const ok = await modelOpen(patch, carry && usingModel && !patch.yPath && !patch.yRecon);
    if (ok && lines) setQueue({ lines, index: 0 });
    return ok;
  }
  const queueKey = 'sim.fingertricks.queue.v1';
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(queueKey) || 'null');
      if (Array.isArray(data?.lines) && data.lines.every((v: unknown) => typeof v === 'string') &&
        Number.isInteger(data.index) && data.index >= 0 && data.index < data.lines.length) setQueue(data);
      const recon = localStorage.getItem('sim.fingertricks.recon.v1');
      if (recon) setDraft(readDraft(recon));
    } catch { /* Keep the current session usable. */ }
  }, []);
  useEffect(() => { if (queue.lines.length) persistItem(queueKey, JSON.stringify(queue)); }, [queue]);
  useEffect(() => {
    // Translate both a fresh YUBI GUI link and in-page hash navigation.
    // The router removes the hash, so future refreshes use only nuqs.
    function followShare() {
      const url = new URL(window.location.href);
      const code = new URLSearchParams(url.hash.slice(1)).get('y');
      if (!code) return;
      configure({ recon: false });
      const base = url.pathname + url.search;
      router.replace(yubiLink(base, { ...cleanQuery, engine: usingModel ? engine : settings.preference, yPath: code }), { scroll: false });
    }
    followShare();
    window.addEventListener('hashchange', followShare);
    return () => window.removeEventListener('hashchange', followShare);
  }, [engine, settings.preference]);
  async function nextQueue() {
    if (queue.index + 1 >= queue.lines.length) return;
    if (await openText(queue.lines[queue.index + 1])) setQueue({ ...queue, index: queue.index + 1 });
  }
  async function reconstruct(input: ReconInput) {
    const lib = await runtime();
    const alg = lib.parseSolution(input.solution).map(l => l.alg).join(' ');
    const text = JSON.stringify(input);
    const ok = await modelOpen({ alg, yRecon: text });
    if (ok) {
      configure({ recon: true, speed: input.time.trim() ? 'real' : '1' });
      setDraft(input);
      persistItem('sim.fingertricks.recon.v1', text);
    }
    return ok;
  }
  function resumePractice(last: Practice) {
    const next = last.query;
    setPlaying(false); resetHistory(); setError(''); setTab('plans');
    setChosenCase(last.caseId ? { id: last.caseId, alg: next.alg } : undefined);
    configure({ preference: next.engine === 'bld' ? 'bld' : 'cfop', recon: !!next.yRecon });
    input.current?.setText(next.alg);
    setHasInput(!!next.alg);
    void setQuery({ ...next, pins: {}, rg: {}, pick: 1, step: 0, algHtml: null });
    revealPlayer();
  }
  function switchModel(model: Model) {
    if (model === engine) return;
    setPlaying(false); setError(''); setTab('plans');
    if (model !== 'cube') configure({ preference: model });
    if (usingModel && model !== 'cube') {
      if (ctl.doc && !ctl.autoRank && stage.current) ctl.position(ctl.active, stage.current.time);
      void setQuery({ engine: model });
    } else {
      void setQuery({ ...cleanQuery, engine: model });
    }
  }
  async function paste() {
    // Only read the clipboard on the explicit Paste command, never on load.
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        input.current?.setText(text);
        setHasInput(true);
        search(text);
        return;
      }
    } catch { /* Fall back to the normal paste action. */ }
    const el = input.current?.getElement();
    input.current?.focus();
    if (el instanceof HTMLTextAreaElement) el.select();
    else if (el) window.getSelection()?.selectAllChildren(el);
    setError(t('请把公式粘贴到输入框。', 'Paste the algorithm into the search field.', '入力欄に手順を貼り付けてください。'));
  }
  function search(text: string, html?: string) {
    const next = text.trim();
    if (!html && /^(https?:|#y=)/.test(next)) { void openText(next); return; }
    if (usingModel && !html) {
      const same = !carry && next === alg && !yc;
      void modelOpen({ alg: next, ...(same ? { yEdit: query.yEdit, yl: query.yl } : {}) }, carry);
      return;
    }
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
    const start = carry && !usingModel && plan && next !== alg ? { left: plan.end.L, right: plan.end.R } : {};
    if (usingModel && !Object.keys(marks).length) { void modelOpen({ alg: next }); return; }
    void setQuery({
      ...cleanQuery, engine: 'cube', alg: next, algHtml: null, pins: marks,
      rg: next === alg && !html ? rg : {}, pick: 1, step: 0, ...start,
    });
  }
  async function recorded(id: string, text: string, exact: boolean) {
    // Recorded paths have authoritative starts. Model cases use the user's grip selectors.
    if (await modelOpen({ yc: exact ? id : '', alg: text, ...(exact ? { left: 'auto', right: 'auto' } : {}) })) {
      setCarry(false);
      setChosenCase({ id, alg: text });
    }
  }
  function changeGrip(side: 'L' | 'R', value: Start['L']) {
    if (!usingModel && valid && resolvePlans(alg, { L: left, R: right, [side]: value }, pins, rg) === 'pins') {
      setError(conflict);
      return;
    }
    seek(0);
    setError('');
    resetHistory();
    if (usingModel) {
      const yRecon = ctl.doc?.draft ? JSON.stringify({ solution: ctl.doc.draft.solution, scramble: ctl.doc.draft.scramble, time: ctl.doc.draft.time }) : '';
      void modelOpen({ [side === 'L' ? 'left' : 'right']: value, yEdit: query.yEdit, yl: query.yl, yRecon });
      return;
    }
    void setQuery({ yp: 1, [side === 'L' ? 'left' : 'right']: value, pick: 1, step: 0 });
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
      if (usingModel || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z'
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
    void setQuery({ ...item, engine: 'cube', algHtml: null, ...cleanQuery });
  }
  function saveModel(items: YubiBookmark[]) {
    if (persistItem(bookmarkKey, JSON.stringify(items))) { setBookmarks(items); setError(''); }
    else setError(t('本机保存失败，请复制链接。', 'Local storage unavailable. Copy the link instead.'));
  }
  function shareUrl() {
    const path = window.location.origin + window.location.pathname;
    try {
      const url = new URL(ready ? yubiLink(path, { engine, left, right, alg: ready.doc.route.alg, ...exactPath(ready.engine, ready.doc) }) : link(path, snapshot));
      if (lang === 'ja' || !window.location.pathname.startsWith('/' + lang + '/')) url.searchParams.set('ftLang', lang);
      return url.href;
    } catch { return ''; }
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || tool || atlas) return;
      if ((event.target as Element)?.closest('input, select, textarea, [contenteditable], [role=dialog]') || document.querySelector('.ft-step-menu')) return;
      if (event.key === 'Escape') { setError(''); ctl.setIssue(''); return; }
      if (event.key === 'P') configure({ hidden: !settings.hidden });
      else if (event.key === 'n' && !ctl.busy && queue.lines.length) void nextQueue();
      else if (event.key === 'Enter' && ready && !(event.target as Element)?.closest('a, button, [role=button], [role=radio]')) setTool('save');
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  const isSaved = !usingModel && savedIndex >= 0;
  const canSave = usingModel ? !!route : !!plan;
  const saveLabel = usingModel ? t('保存与分享', 'Save and share', '保存と共有') : !isSaved ? t('保存', 'Save') : t('已保存', 'Saved');
  const shareLabel = copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制链接', 'Copy link');
  const atlasLabel = atlas ? t('返回搜索', 'Back to search', '探索に戻る') : t('全部指法', 'All finger tricks', '全指使い一覧');
  const panelLabel = settings.hidden ? t('展开侧栏', 'Show panel', '一覧を開く') : t('收起侧栏', 'Hide panel', '一覧を閉じる');
  const showRecon = usingModel && (settings.recon || !!query.yRecon);
  function toggleRecon(recon: boolean) {
    configure({ recon });
    if (recon && !usingModel) switchModel(settings.preference);
    if (!recon && query.yRecon) void modelOpen({ alg: sampleAlg });
  }
  const startRecon = () => { setPlaying(false); setTool('recon'); };
  return <SimTextContext.Provider value={t}><main lang={lang === 'zh' ? 'zh-Hans' : lang} className="ft-app" ref={workspace}>
    {!atlas && (usingModel ? ready : valid && plan) && <button data-finger-control className="yf-skip" onClick={() => {
      const toggle = workspace.current?.querySelector<HTMLButtonElement>('.ft-time-head button[aria-expanded]');
      toggle?.focus({ preventScroll: true });
      toggle?.scrollIntoView({ block: 'nearest' });
    }}>{t('跳到指法时间轴', 'Skip to finger timeline', 'タイムラインへ移動')}</button>}
    <header className="ft-header">
      <PageBackLink fallback="/sim" label={t('返回', 'Back')} />
      <h1><Fingerprint size={25}/>{t('指法搜索', 'Finger tricks')}</h1>
      <button data-finger-control data-ft-button className="yf-atlas-button" aria-pressed={atlas} title={atlasLabel} onClick={() => {
        if (!atlas && ready && stage.current?.route) ready.position(ready.active, stage.current.time);
        setPlaying(false); void setAtlas(!atlas);
      }}><BookOpen size={17}/>{atlasLabel}</button>
      {atlas ? <div className="yf-space"/> : showRecon ? <div className="yf-recon">
        <button data-finger-control data-ft-button onClick={startRecon}>{t('输入打乱和解法', 'Enter scramble and solution', 'スクランブルと解法を入力')}</button>
        <button data-finger-control data-ft-button title={t('退出复盘', 'Exit recon', '復元を終了')} onClick={() => {
          toggleRecon(false);
        }}>{t('退出复盘', 'Exit recon', '復元を終了')}</button>
      </div> : <form onSubmit={event => { event.preventDefault(); search(input.current?.getText() ?? ''); }}>
        <label htmlFor="ft-alg" className="ft-label">{t('三阶公式', '3×3 algorithm')}</label>
        <AlgInput id="ft-alg" ref={input} key={alg} initialText={alg} inputMode="text" autoResize
          ariaInvalid={!!error} placeholder={t('输入三阶公式', 'Enter a 3×3 algorithm')} className="ft-input"
          onChange={value => { setError(''); setHasInput(!!value); }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault(); search(input.current?.getText() ?? '');
          } }} />
        {hasInput && <ClearButton ariaLabel={t('清除', 'Clear')} variant="standalone" onClick={() => {
          input.current?.setText('');
          input.current?.focus();
          setHasInput(false);
          setError('');
        }}/>}
        <button data-finger-control data-ft-button type="button" className="yf-paste" title={t('粘贴并搜索', 'Paste and search', '貼り付けて探索')} onClick={() => void paste()}><ClipboardPaste size={16}/></button>
        <button data-finger-control data-ft-button type="submit" className="ft-submit"><Search size={16}/>{t('搜索', 'Search')}</button>
      </form>}
      <div className="ft-actions">
        <CompactSelect ariaLabel={t('指法语言', 'Finger trick language', '指遣いの言語')} value={lang} label={languages[lang]}
          items={(Object.keys(languages) as FingerLang[]).map(value => ({ value, label: languages[value] }))} onChange={setLang}/>
        {!atlas && <>
        <button data-finger-control data-ft-button title={t('文件与示例', 'Files and examples', 'ファイルと例')} onClick={() => { setPlaying(false); setTool('files'); }}><FolderOpen size={17}/></button>
        {queue.lines.length > 0 && <button data-finger-control data-ft-button title={t('下一条', 'Next algorithm', '次の手順')} disabled={ctl.busy || queue.index + 1 >= queue.lines.length} onClick={() => void nextQueue()}><ListEnd size={17}/>{queue.index + 1}/{queue.lines.length}</button>}
        <button data-finger-control data-ft-button title={t('显示设置', 'Display settings', '表示設定')} onClick={() => { setPlaying(false); setTool('settings'); }}><Settings2 size={17}/></button>
        <button data-finger-control data-ft-button title={saveLabel} aria-label={saveLabel} aria-pressed={isSaved} disabled={!canSave} onClick={() => {
          if (isSaved) revealPanel(true);
          else if (usingModel) setTool('save');
          else save([snapshot, ...saved]);
        }}>{!isSaved ? <Bookmark size={17}/> : <BookmarkCheck size={17}/>}<span>{saveLabel}</span></button>
        <button data-finger-control data-ft-button title={shareLabel} aria-label={shareLabel} disabled={!canSave} onClick={() => {
          const url = shareUrl();
          if (url) void copy(url);
          else setTool('save');
        }}>
          {copied ? <Check size={17}/> : <Link2 size={17}/>}<span>{shareLabel}</span>
        </button>
        <button data-finger-control data-ft-button className="yf-jump" aria-controls="ft-panel" onClick={() => revealPanel()}>
          {t('方案', 'Plans', '候補')}</button>
        <button data-finger-control data-ft-button className="yf-panel-toggle" title={panelLabel} aria-label={panelLabel}
          onClick={() => configure({ hidden: !settings.hidden })}>{settings.hidden ? <PanelRightOpen size={17}/> : <PanelRightClose size={17}/>}</button>
        </>}
      </div>
    </header>
    {atlas && <YubiAtlas scroll={atlasScroll} model={usingModel ? engine : settings.preference} api={ctl.engine?.api} filter={atlasFilter} set={setAtlasFilter}/>}
    {!atlas && <>
    {message && <div className="ft-message" role="alert">{message}
      {usingModel ? <button data-finger-control data-ft-button onClick={() => { ctl.setIssue(''); setError(''); }}>{t('关闭', 'Close', '閉じる')}</button> : result === 'marks' ? <button data-finger-control data-ft-button onClick={() => void setQuery({ algHtml: null })}>
        {t('只导入转动', 'Import moves only')}</button> : !valid && <button data-finger-control data-ft-button onClick={() => result === 'pins' ? pin({}, {}) : search(sampleAlg)}>
        {result === 'pins' ? t('清除约束', 'Clear edits') : t('示例', 'Example')}</button>}
    </div>}
    <div className="ft-main" data-panel={!settings.hidden} data-model={usingModel} style={{
      '--yf-width': settings.width ? settings.width + 'px' : undefined,
      '--yf-height': settings.height ? settings.height + 'px' : undefined,
    } as CSSProperties}>
      {usingModel ? ready ? <YubiPlayer ctl={ready} stage={stage} settings={settings} configure={configure} yubi={yubi} notation={notation} paused={!!tool}/>
        : <div className="ft-blank ft-player" role="status">
          {ctl.busy && ctl.slow ? <>
            {t('指法引擎已加载超过 20 秒。可以继续等待或重试。', 'The engine has been loading for over 20 seconds. Wait or retry.',
              'エンジンの読み込みに20秒以上かかっています。そのまま待つか、再試行してください。')}
            <button data-finger-control data-ft-button onClick={ctl.retry}>{t('重试', 'Retry')}</button>
          </> : ctl.busy ? t('正在搜索指法…', 'Finding finger tricks…') + ' ' + ctl.progress
            : <><button data-finger-control data-ft-button onClick={ctl.retry}>{t('重试', 'Retry')}</button>
              <button data-finger-control data-ft-button onClick={() => void modelOpen({ alg: sampleAlg, left: 'auto', right: 'auto' })}>{t('示例', 'Example')}</button></>}
        </div> : valid && plan ? <Player yubi={yubi} change={activeSide} plan={plan} moves={result.moves} locks={pins} pin={pin} position={pos}
        playing={playing} setPlaying={setPlaying} seek={seek} /> : <div className="ft-blank"><Fingerprint size={60}/></div>}
      <aside id="ft-panel" className="ft-panel">
        <ResizeDivider className="yf-width" direction={-1} label={t('调整侧栏宽度', 'Resize panel', '一覧の幅を変更')}
          getSize={el => el.parentElement!.offsetWidth} onResize={(el, requested) => {
            const width = Math.max(350, Math.min(requested, el.parentElement!.parentElement!.clientWidth * .64));
            configure({ width }); return width;
          }}/>
        <div className="ft-engine">
          <LiquidGlassChips ariaLabel={t('指法引擎', 'Finger trick engine')} value={engine}
            items={[{ value: 'cube', label: 'CubeRoot' }, { value: 'cfop', label: 'YUBI CFOP' }, { value: 'bld', label: 'YUBI BLD' }] as const}
            onChange={switchModel}/>
          <div className="ft-credit">
            <button data-finger-control data-ft-button className="yf-jump" onClick={revealPlayer}>{t('返回动画', 'Back to player', '再生に戻る')}</button>
            <span>{t('YUBI GUI 作者', 'YUBI GUI by')} <a href="https://github.com/ms3bf" target="_blank" rel="noreferrer">
              {t('藤原正人', 'Masato Fujiwara')}</a></span>
            {ctl.busy && usingModel ? <span role="status">{t('正在搜索指法…', 'Finding finger tricks…')} {ctl.progress}</span>
              : usingModel && (Object.keys(pins).length > 0 || Object.keys(rg).length > 0 || algHtml) ?
                <span>{t('本站编辑仅在 CubeRoot 生效', 'Edits apply to CubeRoot only', '編集は CubeRoot のみ有効')}</span>
              : <a href="https://github.com/ms3bf/yubi-gui" target="_blank" rel="noreferrer">{t('源码', 'Source')}</a>}
          </div>
        </div>
        {usingModel && yc ? <div className="ft-record-summary">
          <strong>{caseLabel(yc, t)}</strong>
          <button data-finger-control data-ft-button onClick={() => void modelOpen({ alg })}>{t('用模型搜索', 'Find alternatives', 'モデルで探索')}</button>
        </div> : <><div className="ft-grips">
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
        </div></>}
        <LiquidGlassChips className="ft-tabs" ariaLabel={t('选择列表', 'Browse')} value={tab}
          onChange={setTab} items={[{ value: 'plans', label: t('候选方案', 'Plans') },
            { value: 'library', label: t('公式库', 'Library') },
            { value: 'recorded', label: t('案例库', 'Cases', 'ケース') }, { value: 'saved', label: t('已保存', 'Saved') }] as const} />
        {tab === 'plans' && caseName && !yc && <div className="ft-record-summary">
          <strong>{caseName}</strong>
          <button data-finger-control data-ft-button onClick={() => setTab('recorded')}>{t('返回案例库', 'Back to cases', 'ケース一覧に戻る')}</button>
        </div>}
        {tab === 'plans' && ready && <YubiPlans ctl={ready} settings={settings} configure={configure} reveal={revealPlayer}/>}
        {tab === 'plans' && !usingModel && <Candidates yubi={yubi} activeSide={activeSide} plans={plans} selected={rank} locks={pins} index={index} choose={choose} />}
        {tab === 'recorded' && <YubiBook api={ctl.engine?.api} select={recorded} active={caseId} filter={caseFilter} setFilter={setCaseFilter}
          recorded={settings.recorded} setRecorded={recorded => configure({ recorded })}/>}
        {tab === 'library' && <Suspense fallback={<div role="status">{t('加载公式库…', 'Loading algorithms…')}</div>}>
          <Library activePuzzle={3} insert onSelect={(_, text, _name, html) => search(text, html)}/>
        </Suspense>}
        {tab === 'saved' && <YubiSaved openFile={openFile}>{empty => <>
          {bookmarks.map((item, i) => <div className="ft-saved" key={yubiLink(item)}>
            <button data-finger-control data-ft-button onClick={() => {
              setPlaying(false);
              resetHistory();
              setTab('plans');
              setError('');
              input.current?.setText(item.alg);
              setHasInput(true);
              void setQuery({ ...cleanQuery, ...item, pins: {}, rg: {}, step: 0, pick: 1, algHtml: null });
              revealPlayer();
            }}><b>{item.alg}</b><span>YUBI {item.yc ? caseLabel(item.yc, t) : item.engine.toUpperCase()}　{t(`方案 ${item.yp}`, `Plan ${item.yp}`, `候補 ${item.yp}`)}</span></button>
            <button data-finger-control data-ft-button onClick={() => saveModel(bookmarks.filter((_, n) => n !== i))} title={t('移除', 'Remove')}><Trash2 size={15}/></button>
          </div>)}
          {empty && !bookmarks.length && !saved.length && <p>{t('点击顶部的保存，就能在本机找回这套指法。', 'Save a plan to keep it on this device.')}</p>}
          {saved.map((record, i) => <div className="ft-saved" key={i}>
            <button data-finger-control data-ft-button onClick={() => restore(record)}>
              <b>{canonicalize3x3WideMoves(record.alg)}</b><span>{t(`方案 ${record.pick}`, `Plan ${record.pick}`, `候補 ${record.pick}`)}&ensp;{t('锁定', 'Pinned')} {Object.keys(record.pins).length}
              {Object.keys(record.rg).length > 0 && <>&ensp;{t('换手编辑', 'Regrip edits')} {Object.keys(record.rg).length}</>}</span>
            </button>
            <button data-finger-control data-ft-button onClick={() => save(saved.filter((_, n) => n !== i))} title={t('移除', 'Remove')}><Trash2 size={15}/></button>
          </div>)}
        </>}</YubiSaved>}
      </aside>
    </div>
    {!usingModel && valid && plan && <Timeline moves={result.moves} edits={rg} update={pin} yubi={yubi} notation={notation} plans={plans} plan={plan} position={pos} locks={pins} seek={seek} undo={past.length ? () => history(false) : undefined}
      redo={future.length ? () => history(true) : undefined} clear={() => pin({}, {})}/>}
    </>}
    {tool && <YubiTools key={tool} tool={tool} model={engine} settings={settings} configure={configure} lang={lang} setLang={setLang}
      ctl={ctl} switchModel={switchModel} resume={resumePractice} openText={openText} openFile={openFile} draft={ctl.doc?.draft ?? draft} submit={reconstruct}
      startRecon={startRecon} toggleRecon={toggleRecon} clearQueue={queue.lines.length ? () => {
        setQueue({ lines: [], index: 0 });
        try { localStorage.removeItem(queueKey); } catch { /* session only */ }
      } : undefined} close={() => setTool(undefined)} stage={stage} url={tool === 'save' ? shareUrl() : ''}
      caseName={caseName} saved={() => revealPanel(true)}/>}
  </main></SimTextContext.Provider>;
}
