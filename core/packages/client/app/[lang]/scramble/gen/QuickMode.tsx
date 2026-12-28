'use client';
import { useCopy } from '@/hooks/useCopy';
import { trackFeatureUse } from '@/lib/analytics-signal';
import { parsePastedScrambles } from '@/lib/scramble-lines';
/**
 * /scramble/gen — "Practice" mode. Pick one OR MORE events, then either
 *   - 生成: auto-generate N scrambles per event via cubing/scramble, or
 *   - 文本: paste your own scrambles per event (one per line).
 * Both sub-modes stack per-event sheets and share the same PDF download.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { RefreshCw, Download, Image as ImageIcon, ImageOff, ChevronDown } from '@app-foundation/icons/lucide';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import EventScrambleOptions from './EventScrambleOptions';
import { BATCH_SCRAMBLE_MAX } from '@cuberoot/shared/site-assistant';
import NumberCommitInput from '@/components/NumberCommitInput';
import { use222Mode } from '@/lib/scramble-222-mode';
import { use333Mode } from '@/lib/scramble-333-mode';
import { use555Mode } from '@/lib/scramble-555-mode';
import { useIvyMode } from '@/hooks/useIvyMode';
import { useRediMode } from '@/lib/scramble-redi-mode';
import { EventIcon } from '@/components/EventIcon';
import { ScramblePreview2D, eventHasScramblePreview } from '@/components/ScramblePreview2D';
import { eventDisplayName } from '@/lib/wca-events';
import { TNOODLE_WCA_EVENTS, TWIZZLE_NONWCA_EVENTS, TWIZZLE_NONWCA_APPEND, tnoodleRandomScramble } from '@/lib/cubing-scramble';
import { activeEventOf } from './_active-view';
import { CSTIMER_NONWCA_APPEND, CSTIMER_EVENT_IDS, CSTIMER_EVENTS, cstimerScramble, isCstimerEvent } from '@/lib/cstimer-scramble';
import { SHAPE_MOD_APPEND, SHAPE_MOD_EVENT_IDS, SHAPE_MOD_EVENTS, isShapeModEvent, shapeModSourceEvent } from '@/lib/shape-mod-scramble';
import { NATIVE_SCRAMBLE_APPEND, NATIVE_SCRAMBLE_EVENT_IDS, NATIVE_SCRAMBLE_EVENTS, isNativeScrambleEvent, nativeScramble, nativeScramblePracticeHint } from '@/lib/native-scramble';
import type { RoundSheetInput } from './_tnoodle-pdf';
import ProgressButton from './ProgressButton';
import CopyAllScramblesButton, { scrambleClipboardText } from './CopyAllScramblesButton';
import { scrambleEventPickerGroups } from './_event-picker';
import ScrambleLines from './ScrambleLines';
import { displaySq1ForEvent } from '@cuberoot/shared/sq1-notation';
import ScrambleImageDownload from '@/components/ScrambleImageDownload';

const GENERATOR_TAG = 'TNoodle-WCA-1.2.3-port';

// 配置菜单的完整项目顺序:WCA + twizzle 非 WCA + cstimer + shape-mod + native。
const TNOODLE_EVENT_IDS = [...TNOODLE_WCA_EVENTS, ...TWIZZLE_NONWCA_EVENTS, ...CSTIMER_EVENT_IDS, ...SHAPE_MOD_EVENT_IDS, ...NATIVE_SCRAMBLE_EVENT_IDS];
const APPEND_EVENTS = [...TWIZZLE_NONWCA_APPEND, ...CSTIMER_NONWCA_APPEND, ...SHAPE_MOD_APPEND, ...NATIVE_SCRAMBLE_APPEND];
const CSTIMER_EVENT_ORDER: ReadonlyArray<string> = CSTIMER_EVENTS.map((e) => e.id);
const SHAPE_MOD_EVENT_ORDER: ReadonlyArray<string> = SHAPE_MOD_EVENTS.map((e) => e.id);
const NATIVE_SCRAMBLE_EVENT_ORDER: ReadonlyArray<string> = NATIVE_SCRAMBLE_EVENTS.map((e) => e.id);
const COUNT_PRESETS = [1, 5, 12, 25, 50, 100, 200, 1000];

/** ms → "1234ms" / "1.2s" / "12.3s" — keep narrow for inline sheet headers. */
function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 10000) return `${(ms / 1000).toFixed(2)}s`;
  return `${(ms / 1000).toFixed(1)}s`;
}

type SubMode = 'batch' | 'paste';

interface Props {
  preset?: { size: number; count: number };
  t: (zh: string, en: string) => string;
  /** 由 GenPage 的顶层 tab 决定:'gen' = 批量, 'text' = 输入 */
  subMode: SubMode;
  /** 是否在每行右侧渲染打乱图(2D net SVG)。off ⇒ 网页 + PDF 都不出。 */
  showPreview: boolean;
  onTogglePreview: () => void;
  /** SQ1 打乱记号:true=简写(默认),false=WCA 官方完整 (x, y) /。选了 sq1 才显开关。 */
  sq1Compact: boolean;
  onSq1CompactChange: (v: boolean) => void;
}

export default function QuickMode({ t, subMode, preset, showPreview, onTogglePreview, sq1Compact, onSq1CompactChange }: Props) {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [events, setEvents] = useState<Set<string>>(() => new Set([String(preset?.size ?? 3).repeat(3)]));
  const [count, setCount] = useState<number>(preset?.count ?? 5);
  const [generated, setGenerated] = useState<Record<string, string[]>>({});
  const [pasteTexts, setPasteTexts] = useState<Record<string, string>>({});
  const [failedEvents, setFailedEvents] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [genProgress, setGenProgress] = useState<{ done: number; total: number } | null>(null);
  const { copiedKey, copy, reset: resetCopy } = useCopy();
  const [pdfBuilding, setPdfBuilding] = useState(false);
  const [pdfFailed, setPdfFailed] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number } | null>(null);
  /** 每个 event 的批次计时 — wall = 该 event 第一个 scramble 开始到最后一个完成的实际墙钟。 */
  const [timing, setTiming] = useState<Record<string, { wallMs: number; avgMs: number; firstMs: number; count: number }>>({});
  const [batchWallMs, setBatchWallMs] = useState<number | null>(null);
  // 多事件同选时,sheet 区只展示一个 — 跟比赛模式一致。stored 记最后一次手动选,
  // activeEventOf 在 events 变化时自动回退到 eventsOrdered[0]。
  const [viewedEvent, setViewedEvent] = useState<string | null>(null);

  const reqIdRef = useRef(0);
  const [tick, setTick] = useState(0);

  // Count combobox 自带 dropdown — datalist 会按输入过滤 option,无法关闭这个行为,
  // 所以放弃 datalist 用自己写的 popover。点输入框旁的 ▼ 切换显隐,click-outside 关。
  const [countOpen, setCountOpen] = useState(false);
  const countComboRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!countOpen) return;
    const onDown = (e: MouseEvent) => {
      if (countComboRef.current && !countComboRef.current.contains(e.target as Node)) {
        setCountOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [countOpen]);

  // 非 WCA 阶数(1、8-300)合成 event id `nxn<N>`，2-7 阶复用已有项目。
  const customNxN = useMemo(
    () => Array.from(events)
      .filter((id) => /^nxn\d+$/.test(id))
      .sort((a, b) => parseInt(a.slice(3), 10) - parseInt(b.slice(3), 10)),
    [events],
  );
  // 选中项目按 WCA 顺序固定展示 + 非 WCA twizzle + cstimer + 高阶 NxN 拼在后面
  const eventsOrdered = useMemo(
    () => [
      ...TNOODLE_WCA_EVENTS.filter((id) => events.has(id)),
      ...TWIZZLE_NONWCA_EVENTS.filter((id) => events.has(id)),
      ...CSTIMER_EVENT_ORDER.filter((id) => events.has(id)),
      ...SHAPE_MOD_EVENT_ORDER.filter((id) => events.has(id)),
      ...NATIVE_SCRAMBLE_EVENT_ORDER.filter((id) => events.has(id)),
      ...customNxN,
    ],
    [events, customNxN],
  );
  const eventsKey = eventsOrdered.join(',');
  const activeView = activeEventOf(viewedEvent, eventsOrdered);
  const practiceHint = nativeScramblePracticeHint(activeView);
  const viewPickerGroups = useMemo(
    () => scrambleEventPickerGroups(eventsOrdered, APPEND_EVENTS, isZh),
    [eventsOrdered, isZh],
  );
  const configPickerGroups = useMemo(
    () => scrambleEventPickerGroups([...TNOODLE_EVENT_IDS, ...customNxN], APPEND_EVENTS, isZh),
    [customNxN, isZh],
  );

  const toggleEvent = (id: string) => {
    setEvents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addHighNxN = (n: number) => {
    const id = n >= 2 && n <= 7 ? String(n).repeat(3) : `nxn${n}`;
    setEvents((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  // 生成模式:增量更新而非每次清空重生。
  //   - count / tick 变化 → 全量重新生成
  //   - 仅 event 增减 → 删掉移除的、为新增的现生(已有项目的打乱原样保留)
  // lastCount/lastTick 用 ref 跨 effect 持久,跟 state 一同变更时不冲突。
  const lastCountRef = useRef(count);
  const lastTickRef = useRef(tick);
  const [ivyMode] = useIvyMode();
  const [rediMode] = useRediMode();
  const [mode222] = use222Mode();
  const [mode333] = use333Mode();
  const [mode555] = use555Mode();
  const modes = useMemo<Record<string, string>>(() => ({
    '222': mode222, '333': mode333, '333ft': mode333, '333mbo': mode333,
    '555': mode555, ivy: ivyMode, redi_cube: rediMode,
  }), [mode222, mode333, mode555, ivyMode, rediMode]);
  const lastModesRef = useRef(modes);
  useEffect(() => {
    if (subMode !== 'batch') return;
    const fullRegen = count !== lastCountRef.current || tick !== lastTickRef.current;
    const requestedByUser = tick !== lastTickRef.current;
    const previousModes = lastModesRef.current;
    lastModesRef.current = modes;
    lastCountRef.current = count;
    lastTickRef.current = tick;

    const existing = generated;
    const toGenerate = fullRegen
      ? eventsOrdered
      : eventsOrdered.filter((ev) => {
        const source = isShapeModEvent(ev) ? shapeModSourceEvent(ev)! : ev;
        return !(ev in existing) || modes[source] !== previousModes[source];
      });
    const toKeep = fullRegen
      ? new Set<string>()
      : new Set(eventsOrdered.filter((ev) => ev in existing && !toGenerate.includes(ev)));

    if (toGenerate.length === 0) {
      setLoading(false);
      setGenProgress(null);
    }

    // 移除已经不在 eventsOrdered 里的旧项目(用户点 ×) — 同步更新 generated/timing。
    const removedKeys = Object.keys(existing).filter((ev) => !eventsOrdered.includes(ev));
    if (toGenerate.length === 0 && removedKeys.length > 0) {
      // 纯移除:同步更新 state 即可,不发起生成。
      setGenerated((prev) => {
        const next: Record<string, string[]> = {};
        for (const ev of eventsOrdered) if (ev in prev) next[ev] = prev[ev];
        return next;
      });
      setTiming((prev) => {
        const next: typeof prev = {};
        for (const ev of eventsOrdered) if (ev in prev) next[ev] = prev[ev];
        return next;
      });
      return;
    }
    if (toGenerate.length === 0) return; // 啥也没变

    const myId = ++reqIdRef.current;
    setLoading(true);
    setFailedEvents((prev) => prev.filter((ev) => toKeep.has(ev)));
    resetCopy();
    setPdfFailed(false);
    // Drop invalidated rows before awaiting the engine. A second settings
    // change must not mistake the old batch for a completed new one.
    setGenerated((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => toKeep.has(id))));
    setTiming((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => toKeep.has(id))));
    if (fullRegen) setBatchWallMs(null);
    const total = toGenerate.length * count;
    let done = 0;
    setGenProgress({ done: 0, total });

    const buckets: Record<string, string[]> = {};
    for (const ev of toGenerate) buckets[ev] = [];

    const evWallStart: Record<string, number> = {};
    const evWallEnd: Record<string, number> = {};
    const evDurations: Record<string, number[]> = {};
    for (const ev of toGenerate) evDurations[ev] = [];

    const batchStart = performance.now();
    const promises = toGenerate.map(async (ev) => {
      try {
        for (let i = 0; i < count; i++) {
          if (reqIdRef.current !== myId) return;
          const t0 = performance.now();
          if (!(ev in evWallStart)) evWallStart[ev] = t0;
          const s = await (isNativeScrambleEvent(ev)
            ? nativeScramble(ev)
            : isCstimerEvent(ev) && ev !== 'redi_cube'
              ? cstimerScramble(ev)
              : isShapeModEvent(ev)
                ? tnoodleRandomScramble(shapeModSourceEvent(ev)!)
                : tnoodleRandomScramble(ev));
          if (reqIdRef.current !== myId) return;
          if (!s?.trim()) throw new Error('Empty scramble');
          const t1 = performance.now();
          evWallEnd[ev] = t1;
          evDurations[ev].push(t1 - t0);
          buckets[ev].push(s);
          done += 1;
          setGenProgress({ done, total });
        }
        // Publish complete projects immediately, even while another is slow.
        setGenerated((prev) => ({ ...prev, [ev]: buckets[ev] }));
      } catch (error) {
        if (reqIdRef.current !== myId) return;
        console.error('[gen/practice] scramble failed', ev, error);
        done += count - buckets[ev].length;
        delete buckets[ev]; // Never export a silently incomplete project.
        setFailedEvents((prev) => [...prev.filter((id) => id !== ev), ev]);
        setGenerated((prev) => {
          const next = { ...prev };
          delete next[ev];
          return next;
        });
        setGenProgress({ done, total });
      }
    });

    (async () => {
      await Promise.all(promises);
      if (reqIdRef.current !== myId) return;
      if (requestedByUser && Object.values(buckets).some(items => items.length > 0)) trackFeatureUse('scramble_generate');
      const nextTimingDelta: Record<string, { wallMs: number; avgMs: number; firstMs: number; count: number }> = {};
      for (const ev of toGenerate) {
        const durs = evDurations[ev];
        const wall = (evWallEnd[ev] ?? 0) - (evWallStart[ev] ?? 0);
        const avg = durs.length > 0 ? durs.reduce((a, b) => a + b, 0) / durs.length : 0;
        const first = durs[0] ?? 0;
        nextTimingDelta[ev] = { wallMs: wall, avgMs: avg, firstMs: first, count: durs.length };
      }
      // 增量合并:保留 toKeep 里的旧数据,叠上新生成的 buckets,丢掉已删除的。
      setGenerated((prev) => {
        const next: Record<string, string[]> = {};
        for (const ev of eventsOrdered) {
          if (ev in buckets) next[ev] = buckets[ev];
          else if (toKeep.has(ev)) next[ev] = prev[ev];
        }
        return next;
      });
      setTiming((prev) => {
        const next: typeof prev = {};
        for (const ev of eventsOrdered) {
          if (ev in nextTimingDelta) next[ev] = nextTimingDelta[ev];
          else if (toKeep.has(ev) && prev[ev]) next[ev] = prev[ev];
        }
        return next;
      });
      // 增量时 batchWallMs 反映的是本批 wall;全量时反映整批 wall。
      setBatchWallMs(performance.now() - batchStart);
      setLoading(false);
      setGenProgress(null);
    })().catch((e) => {
      if (reqIdRef.current !== myId) return;
      console.error('[gen/practice] scramble failed', e);
      setLoading(false);
      setGenProgress(null);
    });
    return () => { reqIdRef.current++; };
  }, [subMode, eventsKey, count, tick, modes]); // eslint-disable-line react-hooks/exhaustive-deps

  const regenerate = () => setTick((n) => n + 1);

  // 每个项目对应的"当前可见 scrambles":gen 模式来自 generated,text 模式来自 pasteTexts 解析
  const scramblesByEvent = useMemo(() => {
    const m: Record<string, string[]> = {};
    if (subMode === 'batch') {
      // Generated scrambles stored raw; sq1 rendered as compact/full per the toggle.
      for (const ev of eventsOrdered) m[ev] = (generated[ev] ?? []).map((s) => displaySq1ForEvent(ev, s, sq1Compact));
    } else {
      for (const ev of eventsOrdered) m[ev] = parsePastedScrambles(pasteTexts[ev] ?? '');
    }
    return m;
  }, [subMode, eventsOrdered, generated, pasteTexts, sq1Compact]);

  const totalScrambles = useMemo(
    () => Object.values(scramblesByEvent).reduce((sum, arr) => sum + arr.length, 0),
    [scramblesByEvent],
  );
  // 复制范围是本批次的全部已选项目,不是当前切到屏幕上的单个项目。
  // 每条打乱一行,不混入项目名/序号,便于直接粘进计时器或表格。
  const allScramblesText = useMemo(
    () => eventsOrdered.flatMap((ev) => scramblesByEvent[ev] ?? []).map(scrambleClipboardText).join('\n'),
    [eventsOrdered, scramblesByEvent],
  );

  const downloadPdf = async () => {
    if (totalScrambles === 0) return;
    setPdfFailed(false);
    setPdfBuilding(true);
    setPdfProgress({ done: 0, total: 1 });
    try {
      const { generateTnoodlePdf } = await import('./_tnoodle-pdf');
      const today = new Date().toISOString().slice(0, 10);
      const sheetInputs: RoundSheetInput[] = eventsOrdered
        .filter((ev) => scramblesByEvent[ev].length > 0)
        .map((ev) => ({
          event: ev,
          roundIdx: 0,
          groupIdx: 0,
          // 多个独立 Bo1 打乱(无 Ao5/Mo3 概念) → format='1';PDF 不会因此印 "Bo1" 标题
          format: '1',
          attempts: scramblesByEvent[ev].map((s, i) => ({
            label: String(i + 1),
            scramble: s,
            isExtra: false,
          })),
        }));
      const titleStem = sheetInputs.length === 1
        ? eventDisplayName(sheetInputs[0].event, false)
        : `${sheetInputs.length}-events`;
      const blob = await generateTnoodlePdf(sheetInputs, {
        competitionTitle: `Scrambles for ${today}`,
        generatorTag: sheetInputs.some(({ event }) => isNativeScrambleEvent(event)) ? 'CubeRoot' : GENERATOR_TAG,
        isZh,
        showPreview,
        onProgress: (done, total) => setPdfProgress({ done, total }),
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${titleStem.replace(/[^\w一-龥-]+/g, '_')}-${today}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error('[gen/practice] pdf failed', err);
      setPdfFailed(true);
    } finally {
      setPdfBuilding(false);
      setPdfProgress(null);
    }
  };

  const copyOne = (ev: string, idx: number, scramble: string) =>
    copy(scrambleClipboardText(scramble), `${ev}|${idx}`);


  return (
    <>
      <div className="gen-config-toolbar">
        <PuzzlePicker
          groups={configPickerGroups}
          itemAction={(item) => (
            <EventScrambleOptions
              event={item.id}
              isZh={isZh}
              onAddOrder={addHighNxN}
              sq1Compact={sq1Compact}
              onSq1CompactChange={onSq1CompactChange}
            />
          )}
          selectedEvents={events}
          onToggle={toggleEvent}
          isZh={isZh}
          popupFooter={customNxN.length > 0 ? (
            <div className="gen-tn-config-group">
              {customNxN.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleEvent(id)}
                  className="gen-count-chip is-active"
                  title={t('点击移除', 'Click to remove')}
                >
                  {eventDisplayName(id, isZh)}
                </button>
              ))}
            </div>
          ) : null}
        />
        {subMode === 'batch' && (
          <div className="gen-count-row">
            <div ref={countComboRef} className="gen-count-combo">
              <NumberCommitInput
                min={1}
                max={BATCH_SCRAMBLE_MAX}
                value={count}
                onCommit={setCount}
                className="gen-count-input gen-count-input--combo"
                aria-label={t('每项打乱数', 'Scrambles per event')}
              />
              <button
                type="button"
                className="gen-count-combo-trigger"
                onClick={() => setCountOpen((o) => !o)}
                aria-label={t('打开预设', 'Open presets')}
                aria-expanded={countOpen}
              >
                <ChevronDown size={14} />
              </button>
              {countOpen && (
                <ul className="gen-count-combo-list" data-site-surface="popover" role="listbox">
                  {COUNT_PRESETS.map((n) => (
                    <li
                      key={n}
                      role="option"
                      aria-selected={count === n}
                      className={`gen-count-combo-option${count === n ? ' is-active' : ''}`}
                      onClick={() => { setCount(n); setCountOpen(false); }}
                    >
                      {n}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
        <div className="gen-config-toolbar-scroll">

      <div className="gen-tn-controls">
        <div className="gen-control-group gen-control-actions">
          <ScrambleImageDownload className="gen-btn" disabled={loading} sheets={eventsOrdered.map(event => ({
            event, title: eventDisplayName(event, isZh),
            rows: (subMode === 'batch' ? generated[event] ?? [] : parsePastedScrambles(pasteTexts[event] ?? '')).map((scramble, i) => ({ label: String(i + 1), scramble })),
          }))} />
          {subMode === 'batch' && (
            <ProgressButton
              primary
              icon={<RefreshCw size={14} className={loading ? 'gen-spin' : ''} />}
              label={loading
                ? <span className="gen-btn-progress-num">{`${genProgress?.done ?? 0}/${genProgress?.total ?? count}`}</span>
                : t(`生成 (${count}/项)`, `Generate (${count}/event)`)}
              progress={genProgress}
              onClick={regenerate}
              disabled={loading}
              title={t('重新生成', 'Regenerate')}
            />
          )}
          <button
            type="button"
            className="gen-btn"
            onClick={onTogglePreview}
            title={showPreview ? t('隐藏打乱图', 'Hide preview') : t('显示打乱图', 'Show preview')}
            aria-label={showPreview ? t('隐藏打乱图', 'Hide preview') : t('显示打乱图', 'Show preview')}
            aria-pressed={!showPreview}
          >
            {showPreview ? <ImageIcon size={14} /> : <ImageOff size={14} />}
          </button>
          {subMode === 'batch' && totalScrambles > 0 && (
            <CopyAllScramblesButton text={allScramblesText} t={t} />
          )}
          {totalScrambles > 0 && (
            <ProgressButton
              icon={<Download size={14} className={pdfBuilding ? 'gen-spin' : ''} />}
              label={pdfBuilding
                ? <span className="gen-btn-progress-num">{`${pdfProgress?.done ?? 0}/${pdfProgress?.total ?? 1}`}</span>
                : ''}
              progress={pdfProgress}
              onClick={downloadPdf}
              disabled={pdfBuilding}
              title={t('下载 PDF', 'Download PDF')}
            />
          )}
        </div>
      </div>
        </div>
      </div>

      {pdfFailed && totalScrambles > 0 && (
        <p role="alert">{t('PDF 生成失败，请重新下载。', 'Could not generate the PDF. Try downloading it again.')}</p>
      )}
      {subMode === 'batch' && failedEvents.some((ev) => events.has(ev)) && (
        <p role="alert">{t('生成失败，可重新生成：', 'Generation failed; regenerate to retry: ')}
          {failedEvents.filter((ev) => events.has(ev)).map((ev) => eventDisplayName(ev, isZh)).join(', ')}
        </p>
      )}

      {/* 多项目时,view-selector 同比赛模式 — 切换当前展示哪个 sheet/paste 块 */}
      {eventsOrdered.length >= 2 && activeView && (
        <div className="gen-view-picker">
          <PuzzlePicker
            groups={viewPickerGroups}
            itemAction={(item) => (
              <EventScrambleOptions
                event={item.id}
                isZh={isZh}
                onAddOrder={addHighNxN}
                sq1Compact={sq1Compact}
                onSq1CompactChange={onSq1CompactChange}
              />
            )}
            selectedEvent={activeView}
            onSelect={setViewedEvent}
            isZh={isZh}
          />
        </div>
      )}

      {/* text 模式:每个选中项目一块输入区(只渲染 activeView 那块) */}
      {subMode === 'paste' && activeView && (
        <div className="gen-tn-paste-blocks">
          {eventsOrdered.filter((ev) => ev === activeView).map((ev) => (
            <div key={ev} className="gen-tn-paste-block">
              <div className="gen-tn-paste-block-header">
                <EventIcon event={ev} title={eventDisplayName(ev, isZh)} />
              </div>
              <textarea
                autoComplete="off"
                className="gen-tn-paste-area"
                value={pasteTexts[ev] ?? ''}
                onChange={(e) => setPasteTexts((prev) => ({ ...prev, [ev]: e.target.value }))}
                placeholder={t('每行一条打乱;开头 "1. " / "1) " 编号会自动去掉', 'One scramble per line; leading "1. " / "1) " numbering is auto-stripped')}
                rows={5}
                spellCheck={false}
              />
            </div>
          ))}
        </div>
      )}

      {/* 批次总耗时(gen 模式才显示) */}
      {subMode === 'batch' && batchWallMs !== null && totalScrambles > 0 && (
        <div className="gen-tn-bench-total">
          {t('总耗时', 'Batch')} {formatMs(batchWallMs)}    {totalScrambles} {t('个打乱', 'scrambles')}
        </div>
      )}

      {/* 当前 activeView 一个 sheet — gen 模式显示生成结果,text 模式显示已粘贴打乱的预览 */}
      {practiceHint && <p>{t(practiceHint.zh, practiceHint.en)}</p>}
      {totalScrambles > 0 && activeView && (
        <div className="gen-tn-sheets">
          {eventsOrdered.filter((ev) => ev === activeView).map((ev) => {
            const arr = scramblesByEvent[ev];
            if (arr.length === 0) return null;
            const hasPreview = eventHasScramblePreview(ev);
            const ti = timing[ev];
            return (
              <div key={ev} className="gen-tn-sheet">
                <div className="gen-tn-sheet-header">
                  <EventIcon event={ev} title={eventDisplayName(ev, isZh)} />
                  <span>{arr.length} {t('个打乱', 'scrambles')}</span>
                  {ti && ti.count > 0 && (
                    <span className="gen-tn-bench">
                      {formatMs(ti.wallMs)}    {t('平均', 'avg')} {formatMs(ti.avgMs)}    {t('首条', 'first')} {formatMs(ti.firstMs)}
                    </span>
                  )}
                </div>
                <table className="gen-tn-sheet-table"><tbody>
                  {arr.map((s, i) => {
                    const key = `${ev}|${i}`;
                    return (
                      <tr
                        key={`${i}-${s.slice(0, 4)}`}
                        className={copiedKey === key ? 'is-copied' : ''}
                        onClick={() => copyOne(ev, i, s)}
                        title={t('点击复制', 'Click to copy')}
                        style={{ cursor: 'pointer' }}
                      >
                        <td className="gen-tn-attempt-num">{i + 1}</td>
                        <td className="gen-tn-attempt-scramble">
                          <ScrambleLines scramble={s} className="gen-tn-attempt-line" />
                          {copiedKey === key && (
                            <CopySuccessIcon size={14} className="gen-tn-scr-copied" aria-label={t('已复制', 'Copied')} />
                          )}
                        </td>
                        {showPreview && (
                          <td className="gen-tn-attempt-preview">
                            {hasPreview && (
                              <ScramblePreview2D
                                event={ev}
                                scramble={s}
                                size={48}
                                fullSizeLink
                                linkTitle={t('打开大图', 'Open full-size image')}
                              />
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody></table>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
