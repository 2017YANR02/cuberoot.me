'use client';

/**
 * 魔方公式虚拟键盘——1:1 移植自 recon/submit/recon_submit_page.js L542-1032
 * NOTE: 独立 React 组件，通过 ref 操作外部目标(textarea 或 contenteditable div)
 *
 * 功能:
 * - 双页布局(第 0 页魔方符号 + 第 1 页 QWERTY)
 * - 长按变体弹出(2→1-6,触发器→左/右变体)
 * - 上/下滑手势(逆时针/双层转动)
 * - 双击 180°,长按 180°'
 * - iOS Shift 三态(off / single / capslock)
 * - () 三态(点击→(),下滑→[],上滑→{})
 * - 修饰键自动禁用(撇号可接字母或半转后缀 2,w 仅接字母)
 * - 公式联想(前缀匹配 8 条触发器公式)
 * - 统一记号入口:纯文本支持 ↑/↓/·;enableMarks 另支持下划/斜体/波浪/删除;
 *   四种样式把 caret 前最后一个 token 包成 inline 标签,toggle;
 *   ↑/↓/· 直接插字符。样式项仅在 contenteditable target 上生效。
 */
import { useState, useRef, useCallback, useEffect, type RefObject, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '@/components/Tooltip';
import { gripMarkNamesZh } from '@/lib/grip-mark-labels';
import { cleanAlgText } from '@/lib/alg-autospace';
import { tr } from '@/i18n/tr';
import './cube_virtual_keyboard.css';
import { textPointAtOffset, placeCaretAtTextOffset, insertEditorText } from '@/lib/alg-editor-dom';

type EditorTarget = HTMLTextAreaElement | HTMLDivElement;

type FingerKeyState = 'selected' | 'available' | 'hidden' | 'disabled';

interface Props {
  layout?: 'combined' | 'moves' | 'marks';
  pocket?: boolean;
  /** 目标编辑器(textarea 或 contenteditable div)的 ref */
  target: RefObject<EditorTarget | null>;
  /** 输入后的回调(父组件更新统计等) */
  onInput?: () => void;
  /** 启用 space 左侧的"记号"弹层 */
  enableMarks?: boolean;
  /** A plain-text editor can retain the same marks in an HTML sidecar. */
  onFingerMark?: (mark: 'u' | 's' | 'em') => void;
  fingerMarkState?: (mark: 'u' | 's' | 'em') => FingerKeyState;
  fingerExamples?: Record<'s' | 'u' | 'em', readonly string[]>;
  getPushSuffix?: () => { offset: number; marked: boolean } | null;
  onMarksOpen?: () => void;
  /** 键盘展开时挪进来的收起按钮(CubeKeyboardSection 传入),挤在触发器行最右侧省一行空间 */
  toggleButton?: ReactNode;
}

// ── 常量 ──

// NOTE: 长按变体映射——数字 + 触发器 + 面旋转键(变体 / 双层)
const LONG_PRESS_VARIANTS: Record<string, string[]> = {
  '2': ['1', '2', '3', '4', '5', '6'],
  'trigger-sexy': ["R U R' U'", "L' U' L U"],
  'trigger-sledge': ["R' F R F'", "L F' L' F"],
  'trigger-unsexy': ["R U' R' U", "L' U L U'"],
  'trigger-hedge': ["F R' F' R", "F' L F L'"],
  U: ["U'", 'U2', 'u'],
  D: ["D'", 'D2', 'd'],
  F: ["F'", 'F2', 'f'],
  B: ["B'", 'B2', 'b'],
  R: ["R'", 'R2', 'r'],
  L: ["L'", 'L2', 'l'],
  // NOTE: space 左侧的 `·` 小键——短按插 `·`,长按插 ↑↓,记号不附加空格。
};

// NOTE: 可双击的按键集合
// NOTE: 退格连删的节奏,对齐 iOS 系统键盘:按下即删一个 → 按住 ~0.5s 开始连删 →
// 连删一阵之后升格成「整词删」。iOS 那档删的是词,我们这儿对应的整体是一步(`R2'`)。
const BACKSPACE_HOLD_DELAY = 500;
const BACKSPACE_REPEAT_MS = 90;
/** 连删到第几个字符后改成整步删(≈ 再按住 1s) */
const BACKSPACE_TOKEN_AFTER = 12;

const DOUBLE_TAP_KEYS: Record<string, boolean> = {
  U: true, D: true, F: true, B: true, R: true, L: true,
  x: true, y: true, z: true, M: true, E: true, S: true, '/': true,
};

// NOTE: 面旋转键——支持下滑/上滑手势
const FACE_KEYS: Record<string, boolean> = {
  U: true, D: true, F: true, B: true, R: true, L: true,
};

// NOTE: 公式联想触发器表
const SUGGEST_ALGS = [
  { label: "R U R' U'", alg: "R U R' U'" },
  { label: "R U' R' U", alg: "R U' R' U" },
  { label: "R' F R F'", alg: "R' F R F'" },
  { label: "F R' F' R", alg: "F R' F' R" },
  { label: "L' U' L U", alg: "L' U' L U" },
  { label: "L' U L U'", alg: "L' U L U'" },
  { label: "L F' L' F", alg: "L F' L' F" },
  { label: "F' L F L'", alg: "F' L F L'" },
];


/** 词法解析——把魔方公式字符串切成 token 数组 */
function tokenizeAlg(str: string): string[] {
  const re = /([UDFBRLMESxyz]w?['2]?)/g;
  const tokens: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(str)) !== null) tokens.push(m[1]);
  return tokens;
}

/** 前缀匹配——从光标前 N 个 token 中找出匹配的公式建议 */
function getSuggestions(inputStr: string) {
  const inputTokens = tokenizeAlg(inputStr);
  const results: Array<{ label: string; alg: string; prefixLen: number }> = [];
  for (const def of SUGGEST_ALGS) {
    const defTokens = tokenizeAlg(def.alg);
    const maxCheck = Math.min(inputTokens.length, defTokens.length - 1);
    for (let n = maxCheck; n >= 1; n--) {
      const tail = inputTokens.slice(-n);
      const prefix = defTokens.slice(0, n);
      if (tail.join(' ') === prefix.join(' ')) {
        results.push({ label: def.label, alg: def.alg, prefixLen: n });
        break;
      }
    }
  }
  return results;
}

// ── target helpers (textarea ↔ contenteditable 兼容) ──

const isCE = (el: EditorTarget): el is HTMLDivElement => !(el instanceof HTMLTextAreaElement);

function getTextBeforeCaret(el: EditorTarget): string {
  if (!isCE(el)) {
    const pos = el.selectionStart ?? 0;
    return el.value.slice(0, pos);
  }
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return el.textContent ?? '';
  const r = sel.getRangeAt(0);
  if (!el.contains(r.endContainer) && r.endContainer !== el) return el.textContent ?? '';
  const range = document.createRange();
  range.selectNodeContents(el);
  range.setEnd(r.endContainer, r.endOffset);
  return range.toString();
}

function focusTarget(el: EditorTarget) {
  el.focus();
  if (isCE(el)) {
    const sel = window.getSelection();
    if (!sel) return;
    if (sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
}

/** caret 前删 n 个字符 */
function deleteBack(el: EditorTarget, n = 1) {
  if (!isCE(el)) {
    const start = el.selectionStart ?? 0;
    if (start <= 0) return;
    const k = Math.min(n, start);
    el.focus();
    el.setSelectionRange(start - k, start);
    document.execCommand('delete', false);
    return;
  }
  el.focus();
  for (let i = 0; i < n; i++) document.execCommand('delete', false);
}

interface PrevTokenInfo {
  token: string;
  offsetFromCaret: number;
  startOffset: number;
  endOffset: number;
  caretOffset: number;
}

/** 找 caret 前最后一个 token 的文本偏移;边界靠 tokenizeAlg 判。 */
function findPrevTokenInfo(el: EditorTarget): PrevTokenInfo | null {
  const before = getTextBeforeCaret(el);
  // `R2'` 有两个后缀字符；`·/↑/↓` 又可能紧跟在转动后、光标前。
  // 这些都属于同一步的手法标注，找目标转动时需要整体跨过去。
  const m = /([UDFBRLMESxyzudfbrlmes]w?(?:2'?|')?)([·↑↓\s]*)$/.exec(before);
  if (!m) return null;
  const caretOffset = before.length;
  const offsetFromCaret = m[2].length;
  const endOffset = caretOffset - offsetFromCaret;
  return {
    token: m[1],
    offsetFromCaret,
    startOffset: endOffset - m[1].length,
    endOffset,
    caretOffset,
  };
}

/** 把 root 的纯文本偏移映射回 DOM 点。边界处 start 向后、end 向前取点，避免选进相邻标签。 */
/** 把 caret 前最后一个 token 包成 inline 标签;若已被同标签包则去掉(toggle)。 */
export function wrapPrevToken(el: EditorTarget, kind: 'u' | 's' | 'em' | 'wavy'): boolean {
  if (!isCE(el)) return false;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const info = findPrevTokenInfo(el);
  if (!info) return false;

  const start = textPointAtOffset(el, info.startOffset, 'forward');
  const end = textPointAtOffset(el, info.endOffset, 'backward');
  if (!start || !end) return false;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);

  // ── toggle:若 token 已在同种标签内,移除标签 ──
  // NOTE: 项目约定 — 下划=<u>, 波浪=<u class="wavy">, 删除=<s>, 斜体=<em>
  const tagOf = (k: typeof kind): 'u' | 's' | 'em' =>
    k === 's' ? 's' : k === 'em' ? 'em' : 'u';
  const cls = kind === 'wavy' ? 'wavy' : '';
  const startNode = range.startContainer;

  // 普通下划线与波浪下划线是同一类标签的两种形态。直接切换 class，
  // 避免生成 <u><u class="wavy">…</u></u> 后被外层实线盖住。
  if (kind === 'u' || kind === 'wavy') {
    const underline = findAncestorTag(startNode, el, 'u');
    if (underline) {
      const isWavy = underline.classList.contains('wavy');
      if ((kind === 'wavy') === isWavy) unwrapNode(underline);
      else underline.classList.toggle('wavy', kind === 'wavy');
      placeCaretAtTextOffset(el, info.caretOffset);
      return true;
    }
  }

  const ancestorMatching = findAncestorMatching(startNode, el, kind);
  if (ancestorMatching) {
    // NOTE: 已包过——unwrap 该祖先节点(只 unwrap,不打散其他 token)
    unwrapNode(ancestorMatching);
    placeCaretAtTextOffset(el, info.caretOffset);
    return true;
  }

  // 包裹
  const frag = range.extractContents();
  const wrapper = document.createElement(tagOf(kind));
  if (cls) wrapper.className = cls;
  wrapper.appendChild(frag);
  range.insertNode(wrapper);
  // NOTE: caret 紧贴 inline 元素右边时 Chrome/Safari 会继承样式,继续输入仍然带样式。
  // 解决:确保 wrapper 之后存在一个空格 text node,caret 落在空格之后(text node 内部,非边界)。
  // 公式语法本身就要求 token 间空格,这步不会污染输出。
  if (info.offsetFromCaret === 0) {
    const next = wrapper.nextSibling;
    if (!(next && next.nodeType === 3 && (next as Text).data.startsWith(' '))) {
      wrapper.parentNode?.insertBefore(document.createTextNode(' '), next);
    }
  }
  placeCaretAtTextOffset(el, info.caretOffset + (info.offsetFromCaret === 0 ? 1 : 0));
  return true;
}

function findAncestorTag(node: Node, root: HTMLElement, tagName: string): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== root) {
    if (current.nodeType === 1 && (current as HTMLElement).tagName.toLowerCase() === tagName) {
      return current as HTMLElement;
    }
    current = current.parentNode;
  }
  return null;
}

/** 在 root 内沿祖先链找匹配 kind 的元素 */
function findAncestorMatching(node: Node, root: HTMLElement, kind: 'u' | 's' | 'em' | 'wavy'): HTMLElement | null {
  let n: Node | null = node;
  while (n && n !== root) {
    if (n.nodeType === 1) {
      const el = n as HTMLElement;
      const tag = el.tagName.toLowerCase();
      const isWavy = tag === 'u' && el.classList.contains('wavy');
      if (kind === 'u' && tag === 'u' && !isWavy) return el;
      if (kind === 'wavy' && isWavy) return el;
      if (kind === 's' && tag === 's') return el;
      if (kind === 'em' && tag === 'em') return el;
    }
    n = n.parentNode;
  }
  return null;
}

function unwrapNode(node: HTMLElement) {
  const parent = node.parentNode;
  if (!parent) return;
  while (node.firstChild) parent.insertBefore(node.firstChild, node);
  parent.removeChild(node);
}

type ShiftState = 'off' | 'single' | 'capslock';

const MARK_ITEMS: Array<{ key: string; label: ReactNode; tip: { zh: string; en: string } }> = [
  { key: 'mark-u',     label: <u>U</u>,                  tip: { zh: '下划线', en: 'Underline' } },
  { key: 'mark-em',    label: <em>U</em>,                tip: { zh: '斜体', en: 'Italic' } },
  { key: 'mark-wavy',  label: <u className="wavy">U</u>, tip: { zh: '波浪线', en: 'Wavy underline' } },
  { key: 'mark-s',     label: <s>U</s>,                  tip: { zh: '删除线', en: 'Strikethrough' } },
  { key: 'mark-push', label: 'p', tip: { zh: '推法', en: 'Push' } },
  { key: 'mark-up',    label: '↑',   tip: { zh: gripMarkNamesZh['↑'], en: 'Up arrow' } },
  { key: 'mark-down',  label: '↓',   tip: { zh: gripMarkNamesZh['↓'], en: 'Down arrow' } },
  { key: 'mark-up-double', label: '↑↑', tip: { zh: gripMarkNamesZh['↑↑'], en: 'Half-turn grip via up' } },
  { key: 'mark-down-double', label: '↓↓', tip: { zh: gripMarkNamesZh['↓↓'], en: 'Half-turn grip via down' } },
  { key: 'mark-both-up', label: '↑｜↑', tip: { zh: gripMarkNamesZh['↑｜↑'], en: 'Both hands up' } },
  { key: 'mark-both-down', label: '↓｜↓', tip: { zh: gripMarkNamesZh['↓｜↓'], en: 'Both hands down' } },
  { key: 'mark-mid',   label: '·',   tip: { zh: gripMarkNamesZh['·'], en: 'Middle dot' } },
];

export default function CubeVirtualKeyboard({ layout = 'combined', pocket = false, target, onInput, enableMarks = false, onFingerMark, fingerMarkState, fingerExamples, getPushSuffix, onMarksOpen, toggleButton }: Props) {
  const { t } = useTranslation();
  const [activePage, setActivePage] = useState(0);
  const [shiftState, setShiftState] = useState<ShiftState>('off');
  const [suggestions, setSuggestions] = useState<Array<{ label: string; alg: string; prefixLen: number }>>([]);
  const [modifierDisabled, setModifierDisabled] = useState(true);
  const [primeDisabled, setPrimeDisabled] = useState(true);

  // NOTE: 长按/手势相关 ref
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);
  const marksLongPressRef = useRef(false);
  const [activeMark, setActiveMark] = useState<string | null>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);
  const startYRef = useRef(0);
  // NOTE: 退格连删(见 BACKSPACE_* 常量)
  const backspaceHoldRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backspaceRepeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** pointerdown 已经删过一次 → 配对的 pointerup 不要再删第二次 */
  const backspaceFiredRef = useRef(false);
  // NOTE: 双击检测
  const lastKeyRef = useRef('');
  const lastKeyTimeRef = useRef(0);
  // NOTE: Shift 双击计时
  const shiftLastTapRef = useRef(0);

  // NOTE: popup 相关(长按变体)
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupVariants, setPopupVariants] = useState<string[]>([]);
  const [popupPos, setPopupPos] = useState({ left: 0, top: 0 });
  const [activeVariant, setActiveVariant] = useState<string | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // NOTE: 记号弹层(独立于长按 popup)
  const [marksPopupVisible, setMarksPopupVisible] = useState(false);
  const [marksPopupPos, setMarksPopupPos] = useState({ left: 0, top: 0 });
  const marksPopupRef = useRef<HTMLDivElement>(null);

  // NOTE: QWERTY 键的大小写受 Shift 控制
  const isUpper = shiftState !== 'off';

  /** 清洗输入 + 通知父组件(只在 textarea 模式下洗)。
   *  规则和键盘输入同一份 —— 撇号只留直撇号、全角折半角、汉字删掉、`//` 注释不动。 */
  const normAndNotify = useCallback(() => {
    const el = target.current;
    if (!el) return;
    if (!isCE(el)) {
      const val = el.value;
      // 撇号折叠(`R''` → `R'`)也在 cleanAlgText 里 —— 这儿原来那条 /''+/g 会连注释一起改
      const c = cleanAlgText(val, el.selectionStart ?? 0);
      if (c.value !== val) {
        el.value = c.value;
        el.setSelectionRange(c.cursor, c.cursor);
      }
    }
    onInput?.();
  }, [target, onInput]);

  /** 向目标插入文本 */
  const vkbInsert = useCallback((text: string) => {
    const el = target.current;
    if (!el) return;
    focusTarget(el);
    insertEditorText(el, text);
    normAndNotify();
    updateModifierState();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, normAndNotify]);

  /** 更新修饰键禁用状态 */
  const updateModifierState = useCallback(() => {
    const el = target.current;
    if (!el) return;
    const before = getTextBeforeCaret(el);
    const prevChar = before.length > 0 ? before.charAt(before.length - 1) : '';
    setModifierDisabled(!/[a-zA-Z]/.test(prevChar));
    setPrimeDisabled(!/[a-zA-Z]2?$/.test(before));
  }, [target]);

  /** 刷新建议条 */
  const refreshSuggestions = useCallback(() => {
    const el = target.current;
    if (!el) return;
    const before = getTextBeforeCaret(el);
    const line = before.split('\n').pop() || '';
    setSuggestions(getSuggestions(line));
  }, [target]);

  /** 退格删一次。`whole` = 连同 caret 前那一整步(含它和 caret 之间的空格)一起删,
   *  对应 iOS 长按到后段的整词删。返回是否真的删掉了东西(没得删就该停下连删)。 */
  const backspaceOnce = useCallback((whole: boolean) => {
    const el = target.current;
    if (!el) return false;
    const before = getTextBeforeCaret(el);
    if (before.length === 0) return false;
    // caret 前的空格是自动补的,不算用户打的字 —— 连它一起删掉,否则「删一下」有一半
    // 时候只吃掉一个看不见的空格,长按连删就成了一顿一顿的。
    const trailingWs = before.length - before.replace(/\s+$/, '').length;
    let n = Math.min(before.length, trailingWs + 1);
    if (whole) {
      const info = findPrevTokenInfo(el);
      if (info) n = info.token.length + info.offsetFromCaret;
    }
    deleteBack(el, n);
    normAndNotify();
    updateModifierState();
    refreshSuggestions();
    return true;
  }, [target, normAndNotify, updateModifierState, refreshSuggestions]);

  const stopBackspaceRepeat = useCallback(() => {
    if (backspaceHoldRef.current) { clearTimeout(backspaceHoldRef.current); backspaceHoldRef.current = null; }
    if (backspaceRepeatRef.current) { clearInterval(backspaceRepeatRef.current); backspaceRepeatRef.current = null; }
  }, []);

  /** 按住退格:等 HOLD_DELAY 后开始按 REPEAT_MS 连删,删够 TOKEN_AFTER 个字符改成整步删。
   *  删空了自动停,免得空转。 */
  const startBackspaceRepeat = useCallback(() => {
    stopBackspaceRepeat();
    backspaceHoldRef.current = setTimeout(() => {
      let fired = 0;
      backspaceRepeatRef.current = setInterval(() => {
        fired += 1;
        if (!backspaceOnce(fired > BACKSPACE_TOKEN_AFTER)) stopBackspaceRepeat();
      }, BACKSPACE_REPEAT_MS);
    }, BACKSPACE_HOLD_DELAY);
  }, [backspaceOnce, stopBackspaceRepeat]);

  // 组件卸载 / 键盘收起时把连删计时器收掉,否则它会对着已经没了的 target 空转
  useEffect(() => stopBackspaceRepeat, [stopBackspaceRepeat]);

  // NOTE: 监听目标事件更新修饰键和建议
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const handler = () => { updateModifierState(); refreshSuggestions(); };
    el.addEventListener('input', handler);
    el.addEventListener('click', handler);
    el.addEventListener('keyup', handler);
    return () => {
      el.removeEventListener('input', handler);
      el.removeEventListener('click', handler);
      el.removeEventListener('keyup', handler);
    };
  }, [target, updateModifierState, refreshSuggestions]);

  /** 显示长按弹出气泡 */
  const showPopup = useCallback((btn: HTMLButtonElement, variants: string[]) => {
    setPopupVariants(variants);
    setActiveVariant(null);
    setPopupVisible(true);
    // NOTE: 定位在按键上方居中(需要在下一帧读取 popup 尺寸)
    requestAnimationFrame(() => {
      const rect = btn.getBoundingClientRect();
      const popup = popupRef.current;
      if (!popup) return;
      const popW = popup.offsetWidth;
      let left = rect.left + rect.width / 2 - popW / 2;
      left = Math.max(4, Math.min(left, window.innerWidth - popW - 4));
      setPopupPos({ left, top: rect.top - popup.offsetHeight - 6 });
    });
  }, []);

  const hidePopup = useCallback(() => {
    setPopupVisible(false);
    setPopupVariants([]);
    setActiveVariant(null);
  }, []);

  /** 显示记号弹层 */
  const showMarksPopup = useCallback((btn: HTMLButtonElement) => {
    onMarksOpen?.();
    setMarksPopupVisible(true);
    requestAnimationFrame(() => {
      const rect = btn.getBoundingClientRect();
      const popup = marksPopupRef.current;
      if (!popup) return;
      const popW = popup.offsetWidth;
      let left = rect.left + rect.width / 2 - popW / 2;
      left = Math.max(4, Math.min(left, window.innerWidth - popW - 4));
      setMarksPopupPos({ left, top: rect.top - popup.offsetHeight - 6 });
    });
  }, [onMarksOpen]);

  const hideMarksPopup = useCallback(() => setMarksPopupVisible(false), []);

  /** 根据指针坐标高亮 popup item */
  const highlightPopupItem = useCallback((clientX: number, clientY: number) => {
    const popup = popupRef.current;
    if (!popup) return;
    const items = popup.querySelectorAll<HTMLElement>('.vkb-popup-item');
    let found: string | null = null;
    items.forEach(item => {
      const r = item.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        found = item.dataset.val ?? null;
      }
    });
    setActiveVariant(found);
  }, []);

  /** 根据指针坐标高亮 marks popup item */
  const highlightMarksItem = useCallback((clientX: number, clientY: number) => {
    const popup = marksPopupRef.current;
    if (!popup) return;
    const items = popup.querySelectorAll<HTMLSpanElement>('.vkb-popup-item');
    let found: string | null = null;
    items.forEach(item => {
      const r = item.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        found = item.dataset.mk ?? null;
      }
    });
    setActiveMark(found);
  }, []);

  /** 执行一个 mark item 的动作 */
  const handleMarkItem = useCallback((mk: string) => {
    const el = target.current;
    if (!el) return;
    focusTarget(el);
    if (mk === 'mark-push') {
      const suffix = getPushSuffix?.();
      if (!suffix || isCE(el)) return;
      el.setSelectionRange(suffix.offset, suffix.offset + Number(suffix.marked));
      if (suffix.marked) {
        document.execCommand('delete', false);
        normAndNotify();
        updateModifierState();
      } else vkbInsert('p');
      return;
    }
    if (mk === 'mark-u' || mk === 'mark-s' || mk === 'mark-em' || mk === 'mark-wavy') {
      const kind = mk === 'mark-u' ? 'u' : mk === 'mark-s' ? 's' : mk === 'mark-em' ? 'em' : 'wavy';
      if (onFingerMark && kind !== 'wavy') { onFingerMark(kind); return; }
      if (wrapPrevToken(el, kind)) {
        // 直接改 contenteditable DOM 不会自动产生 input 事件；主动通知 AlgInput，
        // 让预览、校验状态和最终保存的 algHtml 同步更新。
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'format' }));
        onInput?.();
      }
      return;
    }
    if (mk === 'mark-up')   { vkbInsert('↑'); return; }
    if (mk === 'mark-down') { vkbInsert('↓'); return; }
    if (mk === 'mark-up-double') { vkbInsert('↑↑'); return; }
    if (mk === 'mark-down-double') { vkbInsert('↓↓'); return; }
    if (mk === 'mark-both-up') { vkbInsert('↑｜↑'); return; }
    if (mk === 'mark-both-down') { vkbInsert('↓｜↓'); return; }
    if (mk === 'mark-mid')  { vkbInsert('·'); return; }
  }, [target, onInput, onFingerMark, getPushSuffix, normAndNotify, updateModifierState, vkbInsert]);

  // NOTE: pointerdown
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-key]');
    if (!btn) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    activeBtnRef.current = btn;
    isLongPressRef.current = false;
    startYRef.current = e.clientY;
    const key = btn.dataset.key ?? '';

    // NOTE: 退格是唯一在 pointerdown 就动手的键 —— iOS 上手指一落字就没了,
    // 放到 pointerup 会慢半拍;连删也从这一刻开始计时。
    if (key === 'backspace') {
      if (!btn.classList.contains('vkb-disabled')) {
        backspaceFiredRef.current = true;
        backspaceOnce(false);
        startBackspaceRepeat();
      }
      return;
    }

    if (key === 'marks-trigger') {
      longPressTimerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        marksLongPressRef.current = true;
        showMarksPopup(btn);
      }, 250);
    } else if (LONG_PRESS_VARIANTS[key]) {
      longPressTimerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        const variants = LONG_PRESS_VARIANTS[key];
        showPopup(btn, pocket && FACE_KEYS[key] ? variants.filter(value => value !== key.toLowerCase()) : variants);
      }, 250);
    } else if (DOUBLE_TAP_KEYS[key]) {
      longPressTimerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
      }, 250);
    }
  }, [pocket, showPopup, showMarksPopup, backspaceOnce, startBackspaceRepeat]);

  // NOTE: pointermove
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (isLongPressRef.current && popupVisible) {
      highlightPopupItem(e.clientX, e.clientY);
    }
    if (isLongPressRef.current && marksPopupVisible) {
      highlightMarksItem(e.clientX, e.clientY);
    }
  }, [popupVisible, marksPopupVisible, highlightPopupItem, highlightMarksItem]);

  // NOTE: pointerup
  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    stopBackspaceRepeat();
    const btn = activeBtnRef.current;
    activeBtnRef.current = null;
    if (!btn) return;
    const key = btn.dataset.key ?? '';

    // NOTE: 长按 marks 弹层——按住拖到选项上松开 = 执行该记号
    if (isLongPressRef.current && marksLongPressRef.current && marksPopupVisible) {
      highlightMarksItem(e.clientX, e.clientY);
      const popup = marksPopupRef.current;
      let mk: string | null = null;
      if (popup) {
        const items = popup.querySelectorAll<HTMLElement>('.vkb-popup-item');
        items.forEach(item => {
          const r = item.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
            mk = item.dataset.mk ?? null;
          }
        });
      }
      hideMarksPopup();
      setActiveMark(null);
      isLongPressRef.current = false;
      marksLongPressRef.current = false;
      if (mk) handleMarkItem(mk);
      return;
    }

    // NOTE: 长按模式(有变体 popup)——从 popup 获取选择的变体
    if (isLongPressRef.current && popupVisible) {
      highlightPopupItem(e.clientX, e.clientY);
      const popup = popupRef.current;
      let val: string | null = null;
      if (popup) {
        const items = popup.querySelectorAll<HTMLSpanElement>('.vkb-popup-item');
        items.forEach(item => {
          const r = item.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
            val = item.dataset.val ?? null;
          }
        });
      }
      hidePopup();
      isLongPressRef.current = false;
      if (val) vkbInsert(val);
      return;
    }

    // NOTE: UDFBRL/xyzMES 长按(无 popup)——直接输出 X2'
    if (isLongPressRef.current && DOUBLE_TAP_KEYS[key]) {
      isLongPressRef.current = false;
      vkbInsert(key + "2'");
      return;
    }
    isLongPressRef.current = false;
    hidePopup();

    // NOTE: 短按处理
    if (key === 'switch') {
      setActivePage(p => (p === 0 ? 1 : 0));
      return;
    }

    // NOTE: Tab 键——派发 Tab keydown 给目标 textarea,由 ReconAutofill 接管(开补全 / 接受高亮项)
    if (key === 'tab') {
      const el = target.current;
      if (el && !isCE(el)) {
        el.focus();
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
      }
      return;
    }

    if (key === 'shift') {
      const now = Date.now();
      setShiftState(prev => {
        if (prev === 'off') {
          shiftLastTapRef.current = now;
          return 'single';
        }
        if (prev === 'single' && (now - shiftLastTapRef.current) < 300) {
          return 'capslock';
        }
        return 'off';
      });
      return;
    }

    // NOTE: 记号不再把短按写死成下划线；点击后明确列出所有可选记号。
    if (key === 'marks-trigger') {
      if (marksPopupVisible) hideMarksPopup();
      else showMarksPopup(btn);
      return;
    }

    // NOTE: 禁用态按键不响应
    if (btn.classList.contains('vkb-disabled')) return;

    if (key === 'backspace') {
      // pointerdown 那边已经删过一次(并起了连删),这里只负责收尾
      if (backspaceFiredRef.current) { backspaceFiredRef.current = false; return; }
      backspaceOnce(false);
      return;
    }

    // NOTE: () / [] 双键——textarea 时点击插入并把光标放到中间;contenteditable 直接插字面;() 上滑 {}
    if (key === '()' || key === '[]') {
      const dy = e.clientY - startYRef.current;
      const pair = key === '()' && dy < -20 ? '{}' : key;
      const el = target.current;
      if (!el) return;
      if (!isCE(el)) {
        const pos = el.selectionStart ?? 0;
        el.focus();
        el.setSelectionRange(pos, pos);
        document.execCommand('insertText', false, pair);
        el.setSelectionRange(pos + 1, pos + 1);
      } else {
        vkbInsert(pair);
      }
      normAndNotify();
      updateModifierState();
      refreshSuggestions();
      return;
    }

    // NOTE: 滑动手势——仅对面旋转键 UDFBRL 生效
    let ch: string;
    if (FACE_KEYS[key]) {
      const dy = e.clientY - startYRef.current;
      if (dy > 20) {
        ch = key + "'";
      } else if (dy < -20 && !pocket) {
        ch = key.toLowerCase();
      } else {
        ch = btn.dataset.val || key;
      }
    } else {
      ch = btn.dataset.val || (key === 'enter' ? '\n' : key);
    }

    // NOTE: 快速双击检测(textarea 模式专属——caret 文本替换难在 contenteditable 上稳)
    const el = target.current;
    const now = Date.now();
    if (el && !isCE(el) && DOUBLE_TAP_KEYS[key] && key === lastKeyRef.current && (now - lastKeyTimeRef.current) < 300) {
      const pos = el.selectionStart ?? 0;
      const prevText = el.value.slice(0, pos);
      const re = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
      const match = re.exec(prevText);
      if (match) {
        el.focus();
        el.setSelectionRange(pos - match[0].length, pos);
        const doubleTapOut = key === '/' ? ' //' : key + '2';
        document.execCommand('insertText', false, doubleTapOut);
        normAndNotify();
      }
      lastKeyRef.current = '';
      lastKeyTimeRef.current = 0;
    } else {
      vkbInsert(ch);
      lastKeyRef.current = key;
      lastKeyTimeRef.current = now;
    }

    // NOTE: 单次 shift 模式——输入一个字母后自动回小写
    if (/^[a-zA-Z]$/.test(key)) {
      setShiftState(prev => prev === 'single' ? 'off' : prev);
    }
    updateModifierState();
    refreshSuggestions();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pocket, target, popupVisible, marksPopupVisible, vkbInsert, hidePopup, hideMarksPopup, showMarksPopup, highlightPopupItem, normAndNotify, updateModifierState, refreshSuggestions]);

  /** 点击建议按钮——删除已输入前缀,插入完整公式 */
  const handleSuggestionClick = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.vkb-suggest-btn');
    if (!btn) return;
    const alg = btn.dataset.alg ?? '';
    const prefixLen = parseInt(btn.dataset.prefixLen ?? '0', 10);

    const el = target.current;
    if (!el) return;
    const before = getTextBeforeCaret(el);
    const line = before.split('\n').pop() || '';
    const tokens = tokenizeAlg(line);
    const prefixTokens = tokens.slice(-prefixLen);

    // NOTE: 从字符串末尾找到前缀 token 序列的起始位置
    const searchIn = line.trimEnd();
    const re = new RegExp(
      prefixTokens.map(t => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('[\\s]+') + '[\\s]*$'
    );
    const match = re.exec(searchIn);
    if (!match) {
      vkbInsert(alg);
      setSuggestions([]);
      return;
    }

    const deleteCount = (searchIn.length - match.index) + (line.length - searchIn.length);

    if (!isCE(el)) {
      const pos = el.selectionStart ?? 0;
      el.focus();
      el.setSelectionRange(pos - deleteCount, pos);
      document.execCommand('insertText', false, alg);
    } else {
      // NOTE: contenteditable——倒退 deleteCount 字符然后插入
      focusTarget(el);
      deleteBack(el, deleteCount);
      document.execCommand('insertText', false, alg);
    }
    normAndNotify();
    updateModifierState();
    setSuggestions([]);
  }, [target, vkbInsert, normAndNotify, updateModifierState]);

  // NOTE: touchstart 阻止默认行为
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if ((e.target as HTMLElement).closest('button[data-key]')) {
      e.preventDefault();
    }
  }, []);

  // NOTE: pointerleave——手指离开键盘区域时取消长按计时器
  const handlePointerLeave = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    // 这里**不能**停退格连删:每删一下解法框都会重排(textarea 自适应高度),
    // 键盘在光标底下挪一下就白白吃到一发 pointerleave,连删刚起步就被掐掉。
    // 有 setPointerCapture 兜着,松手必然走到 pointerup / pointercancel,那边停就够了。
  }, []);

  // NOTE: 全局 pointerup / pointercancel——popup 外松开时关闭;连删也在这里兜底停住
  //(setPointerCapture 理论上保证 pointerup 回到键盘,但来电、切后台之类会直接 cancel)
  useEffect(() => {
    const handler = () => {
      stopBackspaceRepeat();
      backspaceFiredRef.current = false;
      if (isLongPressRef.current) {
        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
        if (marksLongPressRef.current) {
          hideMarksPopup();
          if (activeMark) handleMarkItem(activeMark);
          setActiveMark(null);
          marksLongPressRef.current = false;
        } else {
          hidePopup();
          if (activeVariant) vkbInsert(activeVariant);
        }
        isLongPressRef.current = false;
      }
    };
    document.addEventListener('pointerup', handler);
    document.addEventListener('pointercancel', handler);
    return () => {
      document.removeEventListener('pointerup', handler);
      document.removeEventListener('pointercancel', handler);
    };
  }, [activeVariant, activeMark, hidePopup, hideMarksPopup, vkbInsert, handleMarkItem, stopBackspaceRepeat]);

  useEffect(() => {
    if (!marksPopupVisible) return;
    const handler = (e: PointerEvent) => {
      const node = e.target as Node | null;
      if (!node || marksPopupRef.current?.contains(node)) return;
      if (node instanceof Element && node.closest('.vkb-marks-trigger')) return;
      hideMarksPopup();
      setActiveMark(null);
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [marksPopupVisible, hideMarksPopup]);

  // NOTE: 全局 pointermove——支持手指从按键滑到 popup 区域
  useEffect(() => {
    const handler = (e: PointerEvent) => {
      if (isLongPressRef.current && popupVisible) {
        highlightPopupItem(e.clientX, e.clientY);
      }
      if (isLongPressRef.current && marksPopupVisible) {
        highlightMarksItem(e.clientX, e.clientY);
      }
    };
    document.addEventListener('pointermove', handler);
    return () => document.removeEventListener('pointermove', handler);
  }, [popupVisible, marksPopupVisible, highlightPopupItem, highlightMarksItem]);

  // ── 渲染 ──

  /** 生成 QWERTY 行按键文本(根据 Shift 状态切换大小写) */
  const qwertyKey = (k: string) => isUpper ? k.toUpperCase() : k;

  const showMarks = marksPopupVisible || layout === 'marks';
  const markStates: Partial<Record<string, FingerKeyState>> = showMarks && fingerMarkState ? {
    'mark-u': fingerMarkState('u'), 'mark-s': fingerMarkState('s'), 'mark-em': fingerMarkState('em'),
  } : {};

  const pushSuffix = showMarks ? getPushSuffix?.() : null;

  const markButtons = showMarks && MARK_ITEMS.filter(it => {
    if (it.key === 'mark-push') return !!getPushSuffix;
    if (onFingerMark) return it.key !== 'mark-wavy' && markStates[it.key] !== 'hidden';
    return enableMarks || typeof it.label === 'string';
  }).map(it => {
    const label = onFingerMark && it.key === 'mark-s' ? tr({ zh: '中指', en: 'Middle finger' })
      : onFingerMark && it.key === 'mark-em' ? tr({ zh: '拇指', en: 'Thumb' })
      : onFingerMark && it.key === 'mark-u' ? tr({ zh: '指甲', en: 'Fingernail' })
      : layout === 'marks' && it.key === 'mark-mid' ? tr({ zh: '中起手', en: 'Home grip' }) : tr(it.tip);
    return (
      <Tooltip key={it.key} content={label}>{tip => <button {...tip}
        type="button"
        className={`vkb-popup-item ${activeMark === it.key ? 'active' : ''}`}
        aria-label={label}
        data-mk={it.key}
        disabled={it.key === 'mark-push' && !pushSuffix || markStates[it.key] === 'disabled'}
        aria-pressed={it.key === 'mark-push' ? !!pushSuffix?.marked : onFingerMark && (it.key === 'mark-s' || it.key === 'mark-em' || it.key === 'mark-u')
          ? markStates[it.key] === 'selected' : undefined}
        onPointerDown={e => e.preventDefault()}
        onClick={() => {
          handleMarkItem(it.key);
          hideMarksPopup();
          setActiveMark(null);
        }}
      >
        {it.key === 'mark-em' && onFingerMark ? <em>{fingerExamples?.em[0] ?? 'F'}</em>
          : it.key === 'mark-s' && fingerExamples ? <s>{fingerExamples.s[0]}</s>
          : it.key === 'mark-u' && fingerExamples ? <u>{fingerExamples.u[0]}</u> : it.label}
      </button>}</Tooltip>
    );
  });

  if (layout === 'marks') return <div className="sim-mark-keys vkb-marks-popup" role="group" aria-label={tr({ zh: '指法记号', en: 'Finger notation' })}>{markButtons}</div>;

  return (
    <div>
      {/* 联想建议条——始终保留高度,空态防止键盘上移 */}
      <div className="vkb-suggest-bar" onPointerDown={handleSuggestionClick}>
        {suggestions.map(s => (
          <button
            key={s.label}
            type="button"
            className="vkb-suggest-btn"
            data-alg={s.alg}
            data-prefix-len={s.prefixLen}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* 键盘主体 */}
      <div
        className="vkb"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onTouchStart={handleTouchStart}
      >
        {/* 第 0 页——魔方公式符号 */}
        <div className="vkb-page" style={{ display: activePage === 0 ? undefined : 'none' }}>
          <div className="vkb-row">
            <button type="button" className="vkb-key-btn" data-key="U">U</button>
            <button type="button" className="vkb-key-btn" data-key="D">D</button>
            <button type="button" className="vkb-key-btn" data-key="F">F</button>
            <button type="button" className="vkb-key-btn" data-key="B">B</button>
            <button type="button" className="vkb-key-btn" data-key="R">R</button>
            <button type="button" className="vkb-key-btn" data-key="L">L</button>
          </div>
          <div className="vkb-row">
            <button type="button" data-key="'" className={`vkb-key-btn${primeDisabled ? ' vkb-disabled' : ''}`}>{'\''}
            </button>
            <button type="button" className="vkb-key-btn" data-key="2">2</button>
            {!pocket && <button type="button" data-key="w" className={`vkb-key-btn${modifierDisabled ? ' vkb-disabled' : ''}`}>w</button>}
            <button type="button" className="vkb-key-btn" data-key="/">/</button>
            <button type="button" className="vkb-key-btn" data-key="()">()</button>
            <button type="button" className="vkb-key-btn" data-key="[]">[]</button>
          </div>
          <div className="vkb-row">
            <button type="button" className="vkb-key-btn" data-key="x">x</button>
            <button type="button" className="vkb-key-btn" data-key="y">y</button>
            <button type="button" className="vkb-key-btn" data-key="z">z</button>
            {!pocket && <button type="button" className="vkb-key-btn" data-key="M">M</button>}
            {!pocket && <button type="button" className="vkb-key-btn" data-key="E">E</button>}
            {!pocket && <button type="button" className="vkb-key-btn" data-key="S">S</button>}
            <button type="button" className="vkb-key-btn" data-key="+">+</button>
            <button type="button" className="vkb-key-btn" data-key="-">-</button>
          </div>
          <div className="vkb-row vkb-row-bottom">
            <button type="button" data-key="switch" className="vkb-fn vkb-key-btn">🌐</button>
            {layout === 'combined' && <Tooltip content={tr({ zh: '选择记号', en: 'Choose a mark' })}>{tip => <button {...tip} type="button" data-key="marks-trigger" className="vkb-fn vkb-marks-trigger vkb-key-btn"
              aria-label={tr({ zh: '选择记号', en: 'Choose a mark' })}>
              ✎
            </button>}</Tooltip>}
            <button type="button" data-key="tab" className="vkb-fn vkb-tab vkb-key-btn">Tab</button>
            <button type="button" data-key=" " className="vkb-space vkb-key-btn">space</button>
            <button type="button" data-key="enter" className="vkb-return vkb-key-btn">return</button>
            <button type="button" data-key="backspace" className="vkb-fn vkb-fn-del vkb-key-btn" aria-label={tr({ zh: '退格', en: 'Backspace' })}>
              <svg width="24" height="16" viewBox="0 0 33 22">
                <path d="M12.5 1h17A2.5 2.5 0 0 1 32 3.5v15a2.5 2.5 0 0 1-2.5 2.5h-17a2.5 2.5 0 0 1-1.77-.73l-9.5-9.5a1 1 0 0 1 0-1.41l9.5-9.5A2.5 2.5 0 0 1 12.5 1Z" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M17 7l8 8M25 7l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
          {/* 触发器 */}
          <div className="vkb-triggers" style={{ paddingTop: 4 }}>
            <button type="button" className="vkb-trigger-btn" data-key="trigger-sexy" data-val="R U R' U'">sexy</button>
            <button type="button" className="vkb-trigger-btn" data-key="trigger-unsexy" data-val="R U' R' U">unsexy</button>
            <button type="button" className="vkb-trigger-btn" data-key="trigger-sledge" data-val="R' F R F'">sledge</button>
            <button type="button" className="vkb-trigger-btn" data-key="trigger-hedge" data-val="F R' F' R">hedge</button>
            {toggleButton}
          </div>
        </div>

        {/* 第 1 页——QWERTY 英文键盘 */}
        <div className="vkb-page" style={{ display: activePage === 1 ? undefined : 'none' }}>
          <div className="vkb-row">
            {['q','w','e','r','t','y','u','i','o','p'].map(k => (
              <button key={k} type="button" className="vkb-key-btn" data-key={qwertyKey(k)}>{qwertyKey(k)}</button>
            ))}
          </div>
          <div className="vkb-row">
            <div className="vkb-spacer" style={{ flex: 0.5 }} />
            {['a','s','d','f','g','h','j','k','l'].map(k => (
              <button key={k} type="button" className="vkb-key-btn" data-key={qwertyKey(k)}>{qwertyKey(k)}</button>
            ))}
            <div className="vkb-spacer" style={{ flex: 0.5 }} />
          </div>
          <div className="vkb-row">
            <button
              type="button"
              data-key="shift"
              className={`vkb-fn vkb-shift vkb-key-btn ${shiftState === 'single' ? 'vkb-shift-on' : ''} ${shiftState === 'capslock' ? 'vkb-shift-on vkb-capslock' : ''}`}
            >
              {/* NOTE: Shift 图标用简单 SVG 代替外部引用 */}
              <svg width="20" height="20" viewBox={shiftState === 'capslock' ? '0 0 24 28' : '0 0 24 24'}>
                <path d="M12 3L2 14h5v6h10v-6h5L12 3z"
                  fill={shiftState !== 'off' ? 'currentColor' : 'none'}
                  stroke="currentColor" strokeWidth="1.5" />
                {shiftState === 'capslock' && (
                  <line x1="4" y1="26" x2="20" y2="26" stroke="currentColor" strokeWidth="2" />
                )}
              </svg>
            </button>
            {['z','x','c','v','b','n','m'].map(k => (
              <button key={k} type="button" className="vkb-key-btn" data-key={qwertyKey(k)}>{qwertyKey(k)}</button>
            ))}
            <button type="button" data-key="backspace" className="vkb-fn vkb-fn-del vkb-key-btn" aria-label={tr({ zh: '退格', en: 'Backspace' })}>
              <svg width="24" height="16" viewBox="0 0 33 22">
                <path d="M12.5 1h17A2.5 2.5 0 0 1 32 3.5v15a2.5 2.5 0 0 1-2.5 2.5h-17a2.5 2.5 0 0 1-1.77-.73l-9.5-9.5a1 1 0 0 1 0-1.41l9.5-9.5A2.5 2.5 0 0 1 12.5 1Z" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M17 7l8 8M25 7l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
          <div className="vkb-row vkb-row-bottom">
            <button type="button" data-key="switch" className="vkb-fn vkb-key-btn">🌐</button>
            <button type="button" data-key=" " className="vkb-space vkb-key-btn">space</button>
            <button type="button" data-key="enter" className="vkb-return vkb-key-btn">return</button>
            {toggleButton}
          </div>
        </div>
      </div>

      {/* 手势说明 */}
      <p className="vkb-gesture-hint">
        <span><em>{t('recon.gestureTap', 'tap')}</em> R</span>
        <span><em>{t('recon.gestureDown', 'slide down')}</em> R&apos;</span>
        <span><em>{t('recon.gestureUp', 'slide up')}</em> r</span>
        <span><em>{t('recon.gestureDouble', 'double tap')}</em> R2</span>
        <span><em>{t('recon.gestureHold', 'hold')}</em> R2&apos;</span>
        <span><em>{t('recon.gestureBracket', '() up')}</em> {'{ }'}</span>
      </p>

      {/* 按视口坐标定位，挂到 body 避免祖先 backdrop-filter 改变 fixed 包含块或裁剪浮层。 */}
      {popupVisible && createPortal(
        <div
          ref={popupRef}
          className="vkb-popup"
          data-site-surface="popover"
          style={{ left: popupPos.left, top: popupPos.top }}
        >
          {popupVariants.map(v => (
            <span
              key={v}
              className={`vkb-popup-item ${activeVariant === v ? 'active' : ''}`}
              data-val={v}
            >
              {v}
            </span>
          ))}
        </div>,
        document.body,
      )}

      {/* 记号弹层 */}
      {marksPopupVisible && createPortal(
        <div
          ref={marksPopupRef}
          className="vkb-popup vkb-marks-popup"
          data-site-surface="popover"
          style={{ left: marksPopupPos.left, top: marksPopupPos.top }}
        >
          {markButtons}
        </div>,
        document.body,
      )}
    </div>
  );
}
