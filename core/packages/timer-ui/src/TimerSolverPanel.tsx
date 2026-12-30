'use client';
import { useHorizontalSwipe } from './useHorizontalSwipe';

import { SolverLightTrigger } from './SolverLightTrigger';
import MoreToggle from './MoreToggle';
import { type ReactNode, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SolverStudyLinkContext, SolverTriggerContext } from './solver-trigger-context';
import type { ScrambleStatisticsProps } from './ScrambleStatistics';
import { createPortal } from 'react-dom';
import { BarChart3, Lightbulb, Maximize2, X } from 'lucide-react';
import { Spinner } from './Spinner';
import { CompactSelect } from './CompactSelect';
import { useTimerWideLayout } from './TimerWorkspace';
import { useModalDismiss } from './useModalDismiss';
import { modalFocusableElements } from './modal-focus';
import './timer-solver-panel.css';

export { SolverTargetContext } from './solver-trigger-context';

const TimerSolverBody = lazy(() => import('./TimerSolverBody'));
const persistItem = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };
const phoneSubscribe = (notify: () => void) => {
  if (!window.matchMedia) return () => {};
  const query = window.matchMedia('(max-width: 560px)');
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};

const LS_KEY = 'timer.solverHints.panelOpen';
/** 桌面形态选择:'1' = 全屏,其余 = 左栏。用户自己选的,下次进来保持。 */
const LS_FULL = 'timer.solverHints.full';

/** 一个词就够 —— pill 挤在顶栏那排控件里,「解法提示」四个字白占宽度。 */
const PANEL_TITLE = { zh: '解法', en: 'Solve' };
const STEP_TITLE = { zh: '分步解法', en: 'Step-by-step' };
type SolverView = 'solutions' | 'steps';
interface ViewProps { view: SolverView; onViewChange(view: SolverView): void }

function SolverViewSelect({ view, onViewChange, language }: ViewProps & { language: 'en' | 'zh' }) {
  return <CompactSelect<SolverView>
    className="solver-view-picker" triggerClassName="solver-view-select"
    unstyledTrigger showArrow={false} value={view}
    label={(view === 'solutions' ? PANEL_TITLE : STEP_TITLE)[language]}
    items={[{ value: 'solutions', label: PANEL_TITLE[language] }, { value: 'steps', label: STEP_TITLE[language] }]}
    onChange={onViewChange}
    ariaLabel={{ zh: '解法视图', en: 'Solution view' }[language]}
  />;
}

export interface TimerSolverPanelProps {
  commandMenu?: import('./native-timer-menu').NativeTimerMenu;
  solutionsFooter?: ReactNode;
  renderStudyLink?: ScrambleStatisticsProps['renderLink'];
  suppressRail?: boolean;
  scramble: string;
  onScrambleChange?(scramble: string): void;
  language: 'en' | 'zh';
  sheetOpen: boolean;
  onSheetOpenChange(open: boolean, replace?: boolean): void;
  onBlockingChange?(blocked: boolean): void;
  onDismissChange?(dismiss: (() => boolean) | null): void;
  dockSelection?: { open: boolean; select(open: boolean): void; showStatistics?(): void };
  resultsPanelOpen?: boolean;
  autoCollapseOnReady?: boolean;
  autoOpenOnSolve?: number;
  onOpen?: () => void;
}

/** 全屏与侧栏共用换题方向。 */
interface ScrambleNav {
  onPrevScramble?: () => void;
  onNextScramble?: () => void;
}

/** 横划手势的判据:横向位移下限,以及「必须明显横向」的横/竖比 —— 浮层内容是竖向滚动的,
 *  比值太松会把斜着的滚动当成换题。方向沿用计时面板的径向手势:右 = 下一个,左 = 上一个。 */
const SWIPE_MIN_X = 60;
const SWIPE_RATIO = 1.6;
/** 这些元素里起手的拖动各有主人(3D 魔方转视角、表单控件自己的拖动),不当换题手势。 */
const SWIPE_IGNORE = 'canvas, twisty-player, input, textarea, select, [data-no-swipe]';

function useScrambleNavigation({ onPrevScramble, onNextScramble }: ScrambleNav, wheelOnly: boolean) {
  return useHorizontalSwipe({
    wheelOnly,
    threshold: SWIPE_MIN_X,
    accepts: target => !!onPrevScramble && !!onNextScramble && !target.closest(SWIPE_IGNORE),
    onSwipe: direction => (direction === 'right' ? onNextScramble : onPrevScramble)?.(),
  });
}

function useScrambleSwipe({ onPrevScramble, onNextScramble }: ScrambleNav) {
  const startRef = useRef<{ x: number; y: number; mouse: boolean } | null>(null);
  // 手势起手落在按钮上(解法列表每行都是按钮)时,松手那下的 click 要吞掉,否则划一下
  // 顺带把那行选中了。
  const swallowClickRef = useRef(false);
  const enabled = !!onPrevScramble && !!onNextScramble;
  useEffect(() => {
    if (!enabled) { startRef.current = null; swallowClickRef.current = false; }
  }, [enabled]);

  const onPointerDown = (e: React.PointerEvent) => {
    swallowClickRef.current = false;
    startRef.current = null;
    if (!enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest(SWIPE_IGNORE)) return;
    startRef.current = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' };
  };
  // 在 move 里判、判中就地触发并清空起点:一次拖动只换一题,也不必担心浏览器接管滚动时
  // 发来的 pointercancel 把 up 吃掉。
  const onPointerMove = (e: React.PointerEvent) => {
    if (!enabled) { startRef.current = null; return; }
    const s = startRef.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) < SWIPE_MIN_X || Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return;
    // 鼠标:拖过解法文本是在选文本,不是换题 —— 这一拖选中了东西就不算手势。
    if (s.mouse && !(window.getSelection()?.isCollapsed ?? true)) { startRef.current = null; return; }
    startRef.current = null;
    swallowClickRef.current = true;
    (dx > 0 ? onNextScramble : onPrevScramble)?.();
  };
  const onPointerEnd = () => { startRef.current = null; };
  const onClickCapture = (e: React.MouseEvent) => {
    if (!swallowClickRef.current) return;
    swallowClickRef.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onClickCapture };
}

function SolverBody({ solutionsFooter, view, scramble, onScrambleChange, language, compact, playerBesideList, settingsSlot, navigationSlot, onPrevScramble, onNextScramble, onDismissChange, onBlockingChange }: Pick<TimerSolverPanelProps, 'solutionsFooter' | 'scramble' | 'onScrambleChange' | 'language' | 'onDismissChange' | 'onBlockingChange'> & ScrambleNav & { view: SolverView; compact: boolean; playerBesideList?: boolean; settingsSlot?: HTMLElement | null; navigationSlot?: HTMLElement | null }) {
  return <Suspense fallback={<div className="solver-panel-loading"><Spinner size={16} label={{ zh: '加载中', en: 'Loading' }[language]} /></div>}>
    <TimerSolverBody solutionsFooter={solutionsFooter} view={view} scramble={scramble} onScrambleChange={onScrambleChange} language={language} compact={compact} playerBesideList={playerBesideList}
      settingsSlot={settingsSlot} navigationSlot={navigationSlot} onPrevScramble={onPrevScramble} onNextScramble={onNextScramble} onDismissChange={onDismissChange} onBlockingChange={onBlockingChange} />
  </Suspense>;
}

/** Full-screen sheet. Escape and body-scroll-lock follow its mount lifecycle. */
function SolverSheet({ solutionsFooter, view, onViewChange, scramble, onScrambleChange, language, compact, onClose, onPrevScramble, onNextScramble, onDismissChange, onBlockingChange }: Pick<TimerSolverPanelProps, 'solutionsFooter' | 'scramble' | 'onScrambleChange' | 'language' | 'onDismissChange' | 'onBlockingChange'> & ScrambleNav & ViewProps & { compact: boolean; onClose: () => void }) {
  const [settingsSlot, setSettingsSlot] = useState<HTMLSpanElement | null>(null);
  const [navigationSlot, setNavigationSlot] = useState<HTMLSpanElement | null>(null);
  const tr = (text: { en: string; zh: string }) => text[language];
  const dialog = useRef<HTMLDivElement>(null);
  const nestedDismiss = useRef<(() => boolean) | null>(null);
  const [nestedBlocking, setNestedBlocking] = useState(false);
  const reportBlocking = useCallback((blocked: boolean) => {
    setNestedBlocking(blocked);
    onBlockingChange?.(blocked);
  }, [onBlockingChange]);
  const registerDismiss = useCallback((dismiss: (() => boolean) | null) => { nestedDismiss.current = dismiss; }, []);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const dismiss = useCallback(() => { if (!nestedDismiss.current?.()) closeRef.current(); }, []);
  useModalDismiss(dismiss);
  useEffect(() => {
    onDismissChange?.(() => { dismiss(); return true; });
    return () => onDismissChange?.(null);
  }, [dismiss, onDismissChange]);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Focusing the native select during a tap opens its picker on iOS.
    const focusDialog = () => dialog.current?.focus({ preventScroll: true });
    focusDialog();
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.closest('[aria-modal="true"]') !== dialog.current && event.target.closest('[aria-modal="true"]')) return;
      if (dialog.current && event.target instanceof Node && !dialog.current.contains(event.target)) focusDialog();
    };
    document.addEventListener('focusin', onFocus);
    return () => { document.removeEventListener('focusin', onFocus); if (previous?.isConnected) previous.focus(); };
  }, []);
  const navigation = nestedBlocking ? {} : { onPrevScramble, onNextScramble };
  const swipe = useScrambleSwipe(navigation);
  const swipeRef = useScrambleNavigation(navigation, true);
  const title = tr(PANEL_TITLE);
  return (
    <div className="solver-sheet timer-no-selection" data-no-timer role="dialog" aria-modal="true" aria-label={title} ref={dialog} tabIndex={-1} {...swipe}
      onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss(); }
        if (event.key !== 'Tab' || !dialog.current) return;
        const elements = modalFocusableElements(dialog.current); const first = elements[0]; const last = elements[elements.length - 1];
        if (!first) { event.preventDefault(); dialog.current.focus(); }
        else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}>
      <div className="solver-sheet-head">
        <div className="solver-toolbar-start">
        <SolverViewSelect view={view} onViewChange={onViewChange} language={language} />
        <span className="solver-settings-slot" ref={setSettingsSlot} />
        </div>
        <span className="solver-toolbar-navigation" ref={setNavigationSlot} />
        <div className="solver-toolbar-end">
        <button
          type="button"
          className="solver-sheet-close"
          onClick={onClose}
          aria-label={tr({ zh: '关闭', en: 'Close' })}
        >
          <X size={18} />
        </button>
        </div>
      </div>
      <div className="solver-sheet-body" ref={swipeRef}>
        <SolverBody solutionsFooter={solutionsFooter} view={view} onDismissChange={registerDismiss} onBlockingChange={reportBlocking} scramble={scramble} onScrambleChange={onScrambleChange} language={language} compact={compact} settingsSlot={settingsSlot} navigationSlot={navigationSlot} onPrevScramble={onPrevScramble} onNextScramble={onNextScramble} />
      </div>
    </div>
  );
}

export default function TimerSolverPanel({
  solutionsFooter,
  renderStudyLink,
  scramble,
  onScrambleChange,
  language,
  sheetOpen,
  onSheetOpenChange,
  onDismissChange,
  onBlockingChange,
  dockSelection,
  resultsPanelOpen = false,
  commandMenu,
  suppressRail = false,
  autoCollapseOnReady = false,
  autoOpenOnSolve = 0,
  onOpen,
  onPrevScramble,
  onNextScramble,
}: TimerSolverPanelProps & ScrambleNav) {
  const triggerSlot = useContext(SolverTriggerContext);
  const [view, setView] = useState<SolverView>('solutions');
  const [settingsSlot, setSettingsSlot] = useState<HTMLSpanElement | null>(null);
  const [navigationSlot, setNavigationSlot] = useState<HTMLSpanElement | null>(null);
  const tr = (text: { en: string; zh: string }) => text[language];
  const isPhone = useSyncExternalStore(phoneSubscribe, () => !!window.matchMedia?.('(max-width: 560px)').matches, () => false);
  const wideLayout = useTimerWideLayout();
  const isDesktopRail = Boolean(dockSelection) || (wideLayout && !suppressRail);

  // 桌面左栏展开态(SSR 初值恒 false 避免 hydration mismatch,挂载后再同步)。首次进入默认收起:
  // 仅当用户此前手动展开过('1')才保持展开,首次访问或收起后('0')默认保持收起。
  const [railOpen, setRailOpen] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem(LS_KEY) === '1') setRailOpen(true);
    } catch { /* 默认收起 */ }
  }, []);

  // 浮层要 portal 到 document.body(见文件头注),预渲染时没有 body → 挂载后才画。
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // 桌面形态偏好(左栏 / 全屏),用户选了就记住:下次进来直接是上次那个形态。
  // 同 railOpen:SSR 初值恒 false,挂载后再读 localStorage。
  const [fullPref, setFullPref] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(LS_FULL) === '1') setFullPref(true); } catch { /* 隐私模式:留左栏 */ }
  }, []);

  // Expanding/rotating an already open phone sheet restores the side-by-side
  // view. Explicit fullscreen remains fullscreen, and the solver host stays mounted.
  const previousDock = useRef(isDesktopRail);
  useEffect(() => {
    if (!previousDock.current && isDesktopRail && sheetOpen && !fullPref) {
      setRailOpen(true);
      onSheetOpenChange(false);
    }
    previousDock.current = isDesktopRail;
  }, [isDesktopRail, sheetOpen, fullPref, onSheetOpenChange]);

  const sheetOpenRef = useRef(sheetOpen);
  sheetOpenRef.current = sheetOpen;
  const closeSheet = useCallback(() => onSheetOpenChange(false), [onSheetOpenChange]);
  const openSheet = () => { onOpen?.(); onSheetOpenChange(true); };

  // 窄屏的解法与成绩都是整屏面板，只保留一个。父页面打开成绩栏时
  // 立即隐藏这里的内容，再同步收起内部状态；从浏览器历史恢复解法浮层时则反向
  // 通知父页面关闭成绩栏。
  useEffect(() => {
    if (!resultsPanelOpen) return;
    setRailOpen(false);
    if (sheetOpen) closeSheet();
  }, [closeSheet, resultsPanelOpen, sheetOpen]);
  useEffect(() => {
    if (!autoCollapseOnReady) return;
    setRailOpen(false);
    if (sheetOpenRef.current) closeSheet();
  }, [autoCollapseOnReady, closeSheet]);
  const openedSolveRequestRef = useRef(0);
  useEffect(() => {
    if (autoOpenOnSolve <= 0 || openedSolveRequestRef.current === autoOpenOnSolve) return;
    openedSolveRequestRef.current = autoOpenOnSolve;
    if (isDesktopRail) setRailOpen(true);
  }, [autoOpenOnSolve, isDesktopRail]);
  useEffect(() => {
    if (sheetOpen) onOpen?.();
  }, [onOpen, sheetOpen]);

  const expandFullscreen = () => {
    autoFullRef.current = true;
    setFullPref(true);
    persistItem(LS_FULL, '1');
    openSheet();
  };
  // 上次选的是全屏 → 进页面直接给全屏(每次挂载只自动开一次:之后用户切回左栏、
  // 或用返回手势关掉,都不该被这条效应再拽回全屏)。replace:不往返回栈添一格。
  const autoFullRef = useRef(false);
  const previousSheetOpen = useRef(sheetOpen);
  useEffect(() => {
    if (previousSheetOpen.current && !sheetOpen && isDesktopRail) {
      setFullPref(false);
      persistItem(LS_FULL, '0');
      autoFullRef.current = true;
    }
    previousSheetOpen.current = sheetOpen;
  }, [sheetOpen, isDesktopRail]);
  useEffect(() => {
    if (dockSelection || !isDesktopRail || autoFullRef.current) return;
    if (fullPref && railOpen && !sheetOpen) {
      autoFullRef.current = true;
      onSheetOpenChange(true, true);
    }
  }, [dockSelection, isDesktopRail, fullPref, railOpen, sheetOpen, onSheetOpenChange]);

  const dockOpen = dockSelection?.open ?? railOpen;
  const open = !resultsPanelOpen && (isDesktopRail ? dockOpen : sheetOpen);
  const railBodyOpen = isDesktopRail && open && !sheetOpen;

  const [railBlocked, setRailBlocked] = useState(false);
  const reportRailBlocking = useCallback((blocked: boolean) => {
    setRailBlocked(blocked);
    onBlockingChange?.(blocked);
  }, [onBlockingChange]);
  const railSwipe = useScrambleNavigation(railBlocked ? {} : { onPrevScramble, onNextScramble }, false);

  const setDockOpen = (next: boolean) => {
    if (dockSelection) { dockSelection.select(next); return; }
    setRailOpen(next);
    persistItem(LS_KEY, next ? '1' : '0');
  };

  const closeSolutions = () => {
    // A linked solution remounts the timer when closed. Save the dock state first.
    setDockOpen(false);
    closeSheet();
  };

  const toggle = () => {
    if (!dockSelection && !isDesktopRail) {
      if (sheetOpen) closeSolutions(); else openSheet();
      return;
    }
    if (!dockOpen && !dockSelection) onOpen?.();
    setDockOpen(!dockOpen);
  };

  const title = tr(PANEL_TITLE);
  const LayoutActionIcon = dockSelection?.showStatistics ? BarChart3 : Maximize2;
  const layoutActionLabel = dockSelection?.showStatistics
    ? tr({ zh: '查看统计', en: 'View statistics' })
    : tr({ zh: '全屏查看解法', en: 'View solutions fullscreen' });

  return (
    <SolverStudyLinkContext.Provider value={renderStudyLink}>
      {triggerSlot && createPortal(
        <SolverLightTrigger label={title} expanded={open || sheetOpen}
          onClick={async anchor => {
            if (!commandMenu) { if (sheetOpen) closeSolutions(); else toggle(); return; }
            const id = await commandMenu(anchor, { selected: open || sheetOpen ? view : undefined, groups: [
              { label: '', items: [
                { id: 'solutions', label: title },
                { id: 'steps', label: tr(STEP_TITLE) },
              ] },
              { label: '', items: [
                ...(isDesktopRail && !sheetOpen ? [{ id: 'fullscreen', label: layoutActionLabel }] : []),
                ...(open || sheetOpen ? [{ id: 'close', label: tr({ zh: '关闭解法', en: 'Close solutions' }) }] : []),
              ] },
            ].filter(group => group.items.length) });
            if (id === 'close') closeSolutions();
            if (id === 'fullscreen') expandFullscreen();
            if (id === 'solutions' || id === 'steps') {
              setView(id);
              if (!open && !sheetOpen) toggle();
            }
          }} />, triggerSlot)}
      {((isDesktopRail && open) || !triggerSlot) && <aside className={`solver-panel timer-no-selection${isDesktopRail ? '' : ' surface-chrome'}`} data-open={open} data-layout={isDesktopRail ? 'rail' : 'trigger'} data-no-timer>
        {/* display:contents 兜底(见 shell.css):除「桌面左栏已展开」外,头部仍是
            单独一颗 pill,加这层不改任何现有形态。 */}
        <div className="solver-panel-headrow">
          <div className="solver-toolbar-start">
          {railBodyOpen ? <SolverViewSelect view={view} onViewChange={setView} language={language} /> : <MoreToggle
            type="button"
            className="solver-panel-head"
            onClick={toggle}
            expanded={open}
            aria-label={view === 'steps' ? tr(STEP_TITLE) : title}
            title={view === 'steps' ? tr(STEP_TITLE) : title}
          >
            {isDesktopRail
              ? <span className="solver-panel-title">{view === 'steps' ? tr(STEP_TITLE) : title}</span>
              : <Lightbulb size={18} aria-hidden="true" />}
          </MoreToggle>}
          {railBodyOpen && <span className="solver-settings-slot" ref={setSettingsSlot} />}
          </div>
          {railBodyOpen && <span className="solver-toolbar-navigation" ref={setNavigationSlot} />}
          <div className="solver-toolbar-end">
          {isDesktopRail && dockOpen && (
            <button
              type="button"
              className="solver-layout-action"
              onClick={dockSelection ? dockSelection.showStatistics ?? openSheet : expandFullscreen}
              aria-haspopup={dockSelection?.showStatistics ? undefined : 'dialog'}
              aria-label={layoutActionLabel}
              title={layoutActionLabel}
            >
              <LayoutActionIcon size={16} aria-hidden="true" />
            </button>
          )}
          {isDesktopRail && dockOpen && !triggerSlot && (
            <MoreToggle
              type="button"
              className="solver-layout-action"
              onClick={(e) => { toggle(); e.currentTarget.blur(); }}
              expanded={open}
              aria-label={tr({ zh: '收起解法面板', en: 'Collapse solutions panel' })}
              title={tr({ zh: '收起解法面板', en: 'Collapse solutions panel' })}
            />
          )}
          </div>
        </div>
        {railBodyOpen && (
          <div className="solver-panel-body" ref={railSwipe}>
            <SolverBody solutionsFooter={solutionsFooter} view={view} onDismissChange={onDismissChange} onBlockingChange={reportRailBlocking} scramble={scramble} onScrambleChange={onScrambleChange} language={language} compact playerBesideList={Boolean(dockSelection)} settingsSlot={settingsSlot} navigationSlot={navigationSlot} onPrevScramble={onPrevScramble} onNextScramble={onNextScramble} />
          </div>
        )}
      </aside>}
      {sheetOpen && !resultsPanelOpen && mounted && createPortal(
        // 紧凑排版只给真手机;平板 / 桌面全屏都够宽,摊开排。
        <SolverSheet solutionsFooter={solutionsFooter}
          view={view}
          onViewChange={setView}
          scramble={scramble}
          onScrambleChange={onScrambleChange}
          language={language}
          compact={isPhone}
          onDismissChange={onDismissChange} onBlockingChange={onBlockingChange}
          onClose={dockSelection && !dockSelection.showStatistics ? closeSheet : closeSolutions}
          onPrevScramble={onPrevScramble}
          onNextScramble={onNextScramble}
        />,
        document.body,
      )}
    </SolverStudyLinkContext.Provider>
  );
}
