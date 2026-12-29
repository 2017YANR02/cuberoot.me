'use client';

// Shared edge/corner FLOAT trainer — faithful port of spooncuber
// edgefloat.html+edgefloat.js and cornerfloat.html+cornerfloat.js
// (structurally identical; only piece type / casing / loop bounds / the
// opposite-piece parity helpers differ).
//
// Two modes, dispatched on the 浮动顺序 (float order) input:
//   normalfloat (浮动顺序 non-empty): main(codes[1]) + sub(codes[0]) buffer alg
//     sets, both = algSetGenerator(floatOrder + ejectPos) shuffled; up to 10000
//     iterations greedily packing non-colliding training codes into each
//     scramble, with parity options; stops once the main set is exhausted.
//   ejectfloat (浮动顺序 empty): eject mode, 500 scrambles via randomEdge1 /
//     randomCorner1 over the eject positions + mergeState with the opposite
//     piece's parity state.
//
// Only edge-float exposes the timer handoff (per upstream — cornerfloat.html has
// no #jumpBtn / #gotoTimer). The handoff writes the (optionally percentage-
// padded + shuffled) scramble list to localStorage and links to the timer page.

import PageHeading from '@/components/PageHeading';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import Link from '@/components/AppLink';
import { persistItem } from '@/lib/safe-storage';
import { useTranslation } from 'react-i18next';
import { Play, Timer, X } from '@app-foundation/icons/lucide';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ClearButton } from '@/components/ClearButton';
import BoolToggle from '@/components/BoolToggle';
import { BldConfigBar } from './BldConfigBar';
import { ScrambleOutput } from './ScrambleOutput';
import { fromChichu } from '../_lib/blddb';
import { generationError, letteringError, trainingLetters } from '../_lib/training-codes';
import { useBldConfigStore, useBldConfigHydrated } from '../_store/bld-config-store';
import {
  algSetGenerator,
  codeTrans,
  randomEdge,
  randomEdge1,
  randomCorner,
  randomCorner1,
  mergeState,
  shuffle,
  posChichu,
  globalState,
} from '../_lib/state-gen';
import { createBatchSolver } from './useScrambleBatch';
import { prewarm } from '../_lib/m2p-bridge';
import '../3bld.css';
import { tr } from '@/i18n/tr';

export type FloatPiece = 'edge' | 'corner';

interface FloatTrainerProps {
  piece: FloatPiece;
}

// localStorage key the timer page reads. Upstream used 'scrListString'; we use a
// descriptive key (and store a real string[] JSON, not the HTML innerHTML hack).
export const BLD_TIMER_SCRAMBLES_KEY = 'bld-timer-scrambles';

type ParityMode = 0 | 1 | 2;

// Resolve the parity select value to a concrete 0/1 (mode 2 = random per draw).
function resolveParity(mode: ParityMode): 0 | 1 {
  switch (mode) {
    case 0:
      return 0;
    case 1:
      return 1;
    default:
      return (Math.trunc(Math.random() * 2) as 0 | 1);
  }
}

function TimerDialog({ close, children }: { close: () => void; children: ReactNode }) {
  const dismiss = useModalDismiss(close);
  return (
    <div className="bld-modal-backdrop" {...dismiss}>
      <div className="bld-modal bld-float-dialog" role="dialog" aria-modal="true" aria-labelledby="bld-float-title">
        {children}
      </div>
    </div>
  );
}

export function FloatTrainer({ piece }: FloatTrainerProps): JSX.Element {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const isEdge = piece === 'edge';

  useDocumentTitle(
    isEdge ? '棱块浮动训练' : '角块浮动训练',
    isEdge ? 'Edge Float Trainer' : 'Corner Float Trainer',
  );

  const hydrated = useBldConfigHydrated();

  // Upstream defaults: edge AE / G, corner GD / J.
  const scheme = useBldConfigStore(s => s.config.scheme);
  const [orderInput, setFloatOrder] = useState<string>();
  const [excludeInput, setEjectPos] = useState<string>();
  const floatOrder = orderInput ?? fromChichu(isEdge ? 'AE' : 'GD', piece, scheme);
  const ejectPos = excludeInput ?? fromChichu(isEdge ? 'G' : 'J', piece, scheme);
  // Opposite-piece scramble: edge page = "打乱角块"; corner page = "打乱棱块".
  const [oppScramble, setOppScramble] = useState(false);
  const [parityMode, setParityMode] = useState<ParityMode>(0);

  const [scrambles, setScrambles] = useState<string[]>([]);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const requestId = useRef(0);

  // Timer handoff popup (edge only).
  const [jumpOpen, setJumpOpen] = useState(false);
  const [navReady, setNavReady] = useState(false);
  const [jumpError, setJumpError] = useState('');
  const [percent, setPercent] = useState(100);
  const [jumpCorner, setJumpCorner] = useState(false);
  const [jumpEdge, setJumpEdge] = useState(true);
  const [jumpParity, setJumpParity] = useState<ParityMode>(0);

  useEffect(() => {
    prewarm();
    return () => { requestId.current++; };
  }, []);

  // ── normalfloat ──────────────────────────────────────────────────────────
  const normalfloat = useCallback(async (request: number, bufferList: string[], ejectList: string[]): Promise<string[]> => {
    const excluded = [...bufferList, ...ejectList];
    const pieceCount = isEdge ? 12 : 8;
    const positions = Array.from({ length: pieceCount }, (_, i) => i);
    const reserved = excluded.map(posChichu);
    const algAllList1: string[][] = [shuffle(algSetGenerator(excluded))];
    const algAllList0: string[][] = [shuffle(algSetGenerator(excluded))];

    const out: string[] = [];
    let times = 0;
    const solve = createBatchSolver(() => request === requestId.current);
    let lastFlush = performance.now();

    for (let i = 0; i < 10000; i++) {
      const parity = resolveParity(parityMode);

      let state: string = globalState;
      if (oppScramble) {
        // edge page scrambles corners; corner page scrambles edges.
        state = isEdge ? randomCorner(parity) : randomEdge(parity);
      } else if (parity) {
        // bare opposite-piece swap installing the parity.
        state = codeTrans(isEdge ? 'JG' : 'ag', state);
      }

      const pos = [...reserved];
      const codes = Array.from(bufferList); // codes[0] = sub buffer, codes[1] = main buffer

      // Reserve the odd target before packing pairs. Always consume at least
      // one main-buffer pair, even when there are only three free pieces.
      const pairCount = Math.floor((pieceCount - pos.length - parity) / 2);
      const mainBound = 1 + Math.floor(Math.random() * pairCount);
      for (let j = 0; j < mainBound; j++) {
        let breakFlag = 0;
        for (let m = 0; m < algAllList1.length; m++) {
          for (let n = 0; n < algAllList1[m].length; n++) {
            const code = algAllList1[m][n];
            if (pos.indexOf(posChichu(code[0])) === -1 && pos.indexOf(posChichu(code[1])) === -1) {
              pos.push(posChichu(code[0]));
              pos.push(posChichu(code[1]));
              codes[1] += code;
              if (algAllList1.length === m + 1) algAllList1.push([]);
              algAllList1[m + 1].push(code);
              algAllList1[m].splice(algAllList1[m].indexOf(code), 1);
              breakFlag = 1;
              break;
            }
          }
          if (breakFlag === 1) break;
        }
      }

      // ── sub-buffer fill (codes[0]) ──
      const subBound = Math.floor((pieceCount - pos.length - parity) / 2);
      for (let j = 0; j < subBound; j++) {
        let breakFlag = 0;
        for (let m = 0; m < algAllList0.length; m++) {
          for (let n = 0; n < algAllList0[m].length; n++) {
            const code = algAllList0[m][n];
            if (pos.indexOf(posChichu(code[0])) === -1 && pos.indexOf(posChichu(code[1])) === -1) {
              pos.push(posChichu(code[0]));
              pos.push(posChichu(code[1]));
              codes[0] += code;
              if (algAllList0.length === m + 1) algAllList0.push([]);
              algAllList0[m + 1].push(code);
              algAllList0[m].splice(algAllList0[m].indexOf(code), 1);
              breakFlag = 1;
              break;
            }
          }
          if (breakFlag === 1) break;
        }
      }

      // ── parity-target injection ──
      if (parity === 1) {
        // posChichu is zero-based. Position 0 may be the only open target.
        const free = positions.filter(item => !pos.includes(item));
        const target = free[Math.floor(Math.random() * free.length)];
        const width = isEdge ? 2 : 3;
        const sticker = (isEdge ? 24 : 0) + target * width + Math.floor(Math.random() * width);
        codes[Math.floor(Math.random() * 2)] += globalState[sticker];
      }

      state = codeTrans(codes[1], state);
      state = codeTrans(codes[0], state);
      const scr = await solve(state);
      if (request !== requestId.current) return [];
      out.push(scr);
      times += 1;
      const now = performance.now();
      if (now - lastFlush >= 50) {
        lastFlush = now;
        setScrambles([...out]);
      }
      if (algAllList1[0].length === 0) break;
    }

    setScrambles([...out]);
    const subBuffer = floatOrder[1];
    setInfo(tr({
      zh: `已生成遍历副缓冲 ${subBuffer} 全部公式的 ${times} 条打乱。`,
      en: `Generated ${times} scrambles covering every alg of sub-buffer ${subBuffer}.`,
    }));
    return out;
  }, [isEdge, floatOrder, oppScramble, parityMode]);

  // ── ejectfloat ───────────────────────────────────────────────────────────
  const ejectfloat = useCallback(async (request: number, ejectList: string[]): Promise<string[]> => {
    const out: string[] = [];
    const solve = createBatchSolver(() => request === requestId.current);
    let lastFlush = performance.now();

    for (let i = 0; i < 500; i++) {
      const parity = resolveParity(parityMode);

      if (isEdge) {
        // state1 = corners (opposite piece), state2 = edges via randomEdge1.
        let state1: string = globalState;
        if (oppScramble) state1 = randomCorner(parity);
        else if (parity) state1 = codeTrans('JG', state1);
        const state2 = randomEdge1(parity, ejectList, globalState);
        const state = mergeState(state1, state2);
        out.push(await solve(state));
      } else {
        // state1 = edges (opposite piece), state2 = corners via randomCorner1.
        let state1: string = globalState;
        if (oppScramble) state1 = randomEdge(parity);
        else if (parity) state1 = codeTrans('ag', state1);
        const state2 = randomCorner1(parity, ejectList, globalState);
        const state = mergeState(state2, state1);
        out.push(await solve(state));
      }
      if (request !== requestId.current) return [];
      const now = performance.now();
      if (now - lastFlush >= 50) {
        lastFlush = now;
        setScrambles([...out]);
      }
    }

    setScrambles([...out]);
    setInfo(
      tr({ zh: '已生成排除模式的 500 条打乱。', en: 'Generated 500 scrambles with the excluded pieces solved.'
    }),
    );
    return out;
  }, [isEdge, oppScramble, parityMode]);

  const generate = useCallback(async () => {
    const request = ++requestId.current;
    setBusy(true);
    setScrambles([]);
    setNavReady(false);
    setInfo('');
    try {
      const order = trainingLetters(floatOrder, piece, scheme);
      const exclude = trainingLetters(ejectPos, piece, scheme);
      if (order === null || exclude === null) return setInfo(letteringError(scheme));
      if (order && order.length !== 2) return setInfo(tr({
        zh: '浮动顺序需要留空（排除模式）或输入 2 个缓冲编码。',
        en: 'Leave Float order blank (exclude mode) or enter 2 buffer letters.',
      }));
      const positions = new Set(Array.from(order + exclude, posChichu));
      if (positions.size !== order.length + exclude.length) return setInfo(tr({
        zh: '浮动顺序与排除位置不能重复使用同一个块。', en: 'Use distinct pieces for buffers and exclusions.',
      }));
      const available = (isEdge ? 12 : 8) - positions.size;
      if (available < 2) return setInfo(tr({
        zh: '请至少留出两个可用块。', en: 'Leave at least two pieces available.',
      }));
      if (order && parityMode !== 0 && available < 3) return setInfo(tr({
        zh: '有奇偶或随机模式需要至少三个可用块。', en: 'Leave at least three pieces available for parity or random mode.',
      }));
      if (order) await normalfloat(request, [...order], [...exclude]);
      else await ejectfloat(request, [...exclude]);
    } catch {
      if (request === requestId.current) {
        setScrambles([]);
        setInfo(generationError());
      }
    } finally {
      if (request === requestId.current) setBusy(false);
    }
  }, [floatOrder, ejectPos, piece, scheme, isEdge, parityMode, ejectfloat, normalfloat]);

  // ── timer handoff (edge only) ─────────────────────────────────────────────
  const openJump = useCallback(() => {
    setJumpError('');
    setNavReady(false);
    setPercent(100);
    setJumpCorner(oppScramble);
    setJumpEdge(true);
    setJumpParity(parityMode);
    setJumpOpen(true);
  }, [oppScramble, parityMode]);

  const cancelJump = useCallback(() => {
    requestId.current++;
    setBusy(false);
    setJumpOpen(false);
  }, []);

  // Build the final scramble list: pad with `otherNum` non-training-set scrambles
  // so the training set is `percent`% of the total, then shuffle. Verbatim
  // edgefloat.js #gotoTimer handler.
  const buildTimerList = useCallback(async (request: number): Promise<string[] | null> => {
    const perc = percent;
    const otherNum = perc > 0 ? Math.trunc((scrambles.length / perc) * (100 - perc)) : 0;
    const padded = [...scrambles];
    const solve = createBatchSolver(() => request === requestId.current);

    for (let i = 0; i < otherNum; i++) {
      const parity = resolveParity(jumpParity);
      let state1: string = globalState;
      if (jumpCorner) state1 = randomCorner(parity);
      else if (parity) state1 = codeTrans('JG', state1);
      let state2: string = globalState;
      if (jumpEdge) state2 = randomEdge(parity);
      else if (parity) state2 = codeTrans('ag', state2);
      const state = mergeState(state1, state2);
      padded.push(await solve(state));
      if (request !== requestId.current) return null;
    }

    return shuffle(padded);
  }, [percent, scrambles, jumpParity, jumpCorner, jumpEdge]);

  const confirmJump = useCallback(async () => {
    const request = ++requestId.current;
    setBusy(true);
    setJumpError('');
    try {
      const list = await buildTimerList(request);
      if (!list || request !== requestId.current) return;
      if (!persistItem(BLD_TIMER_SCRAMBLES_KEY, JSON.stringify(list))) {
        setJumpError(tr({
          zh: '无法保存打乱，请允许本地存储或腾出空间后重试。',
          en: 'Could not save scrambles. Allow local storage or free up space and try again.',
        }));
        return;
      }
      setJumpOpen(false);
      setNavReady(true);
    } catch {
      if (request === requestId.current) setJumpError(generationError());
    } finally {
      if (request === requestId.current) setBusy(false);
    }
  }, [buildTimerList]);

  const title = useMemo(
    () =>
      isEdge
        ? { zh: '棱块浮动训练', en: 'Edge Float Trainer'
        }
        : { zh: '角块浮动训练', en: 'Corner Float Trainer'
        },
    [isEdge],
  );

  if (!hydrated) return <div className="bld-trainer-root" />;

  const orderLabel = tr({ zh: '浮动顺序', en: 'Float order'
});
  const ejectLabel = tr({ zh: '排除位置', en: 'Positions to exclude' });

  return (
    <div className="bld-trainer-root">
      <div className="bld-topbar">
        <PageHeading backHref="/alg/3bld">{tr(title)}</PageHeading>
      </div>

      <div className="bld-section">
        <BldConfigBar show={isEdge ? { corner: false } : { edge: false }} />
      </div>

      <div className="bld-section">
        <div className="bld-field" style={{ maxWidth: 240 }}>
          <label className="bld-field-label" htmlFor="bld-floatorder">{orderLabel}</label>
          <div className="bld-input-wrap">
            <input
              autoComplete="off"
              id="bld-floatorder"
              className="bld-input"
              value={floatOrder}
              maxLength={2}
              onChange={(e) => setFloatOrder(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              spellCheck={false}
              autoCapitalize="characters"
              style={{ textAlign: 'center' }}
            />
            {floatOrder && (
              <ClearButton isZh={isZh} onClick={() => setFloatOrder('')} preserveFocus />
            )}
          </div>
        </div>

        <div className="bld-field" style={{ maxWidth: 240, marginTop: 12 }}>
          <label className="bld-field-label" htmlFor="bld-ejectpos">{ejectLabel}</label>
          <div className="bld-input-wrap">
            <input
              autoComplete="off"
              id="bld-ejectpos"
              aria-describedby="bld-exclude-hint"
              className="bld-input"
              value={ejectPos}
              maxLength={isEdge ? 9 : 5}
              onChange={(e) => setEjectPos(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              spellCheck={false}
              autoCapitalize="characters"
              style={{ textAlign: 'center' }}
            />
            {ejectPos && (
              <ClearButton isZh={isZh} onClick={() => setEjectPos('')} preserveFocus />
            )}
          </div>
          <span className="bld-input-summary" id="bld-exclude-hint" style={{ margin: 0 }}>
            {tr({ zh: '这些位置上的块保持还原。', en: 'Pieces in these positions stay solved.' })}
          </span>
        </div>

        <div className="bld-field" style={{ maxWidth: 240, marginTop: 12 }}>
          <label className="bld-field-label" htmlFor="bld-parity">{tr({ zh: '奇偶状态', en: 'Parity'
        })}</label>
          <select
            id="bld-parity"
            className="bld-select"
            value={parityMode}
            onChange={(e) => setParityMode(Number(e.target.value) as ParityMode)}
          >
            <option value={0}>{tr({ zh: '无奇偶', en: 'No parity'
            })}</option>
            <option value={1}>{tr({ zh: '有奇偶', en: 'With parity' })}</option>
            <option value={2}>{tr({ zh: '随机', en: 'Random'
            })}</option>
          </select>
        </div>

        <div className="bld-options" style={{ marginTop: 14, marginBottom: 0 }}>
          <BoolToggle
            className="bld-check"
            value={oppScramble}
            onChange={setOppScramble}
            label={isEdge ? tr({ zh: '打乱角块', en: 'Scramble corners' }) : tr({ zh: '打乱棱块', en: 'Scramble edges' })}
          />
        </div>
        <p className="bld-input-summary" style={{ marginTop: 8, marginBottom: 0 }}>
          {floatOrder.trim() === ''
            ? tr({ zh: '浮动顺序留空 = 排除模式（生成 500 条打乱）。', en: 'Leave Float order blank to generate 500 scrambles with the excluded pieces solved.'
                                  })
            : tr({ zh: '浮动顺序非空 = 正常浮动（遍历副缓冲全部公式）。', en: "With a float order, you'll practice every algorithm for the second buffer."
                                  })}
        </p>
      </div>

      <div className="bld-section">
        <div className="bld-generate-row bld-float-actions" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="bld-btn bld-btn-primary"
            onClick={() => void generate()}
            disabled={busy}
          >
            <Play size={15} />
            {tr({ zh: '生成浮动训练', en: 'Generate float training'
            })}
          </button>

          {isEdge && (
            <button
              type="button"
              className="bld-btn"
              onClick={openJump}
              disabled={busy || scrambles.length === 0}
            >
              <Timer size={15} />
              {tr({ zh: '练习计时', en: 'Practice timer'
            })}
            </button>
          )}

          {isEdge && navReady && (
            <Link
              href="/alg/3bld/timer"
              className="bld-btn bld-btn-primary"
            >
              <Timer size={15} />
              {tr({ zh: '打开计时器', en: 'Open timer'
            })}
            </Link>
          )}
        </div>
      </div>

      <div className="bld-section">
        <ScrambleOutput scrambles={scrambles} info={info || undefined} busy={busy} />
      </div>

      {/* timer handoff popup (edge only) */}
      {isEdge && jumpOpen && (
        <TimerDialog close={cancelJump}>
            <div className="bld-modal-header">
              <h3 id="bld-float-title" className="bld-modal-title">{tr({ zh: '练习计时', en: 'Practice timer'
            })}</h3>
              <button
                type="button"
                className="bld-modal-close"
                onClick={cancelJump}
                aria-label={tr({ zh: '关闭', en: 'Close'
                })}
              >
                <X size={18} />
              </button>
            </div>

            <div className="bld-field">
              <label className="bld-field-label" htmlFor="bld-percent">
                {tr({ zh: '训练集公式占比', en: 'Training-set ratio'
                })}: {percent}%
              </label>
              <input
                id="bld-percent"
                disabled={busy}
                type="range"
                min={20}
                max={100}
                step={5}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
              />
            </div>

            <div className="bld-options" style={{ marginBottom: 4 }}>
              <BoolToggle
                className="bld-check"
                value={jumpCorner}
                disabled={busy}
                onChange={setJumpCorner}
                label={tr({ zh: '其他打乱含角块', en: 'Pad scrambles include corners' })}
              />
              <BoolToggle
                className="bld-check"
                value={jumpEdge}
                disabled={busy}
                onChange={setJumpEdge}
                label={tr({ zh: '其他打乱含棱块', en: 'Pad scrambles include edges' })}
              />
            </div>

            <div className="bld-field" style={{ maxWidth: 220 }}>
              <label className="bld-field-label" htmlFor="bld-jumpparity">{tr({ zh: '奇偶状态', en: 'Parity'
            })}</label>
              <select
                id="bld-jumpparity"
                disabled={busy}
                className="bld-select"
                value={jumpParity}
                onChange={(e) => setJumpParity(Number(e.target.value) as ParityMode)}
              >
                <option value={0}>{tr({ zh: '无奇偶', en: 'No parity'
                })}</option>
                <option value={1}>{tr({ zh: '有奇偶', en: 'With parity' })}</option>
                <option value={2}>{tr({ zh: '随机', en: 'Random'
                })}</option>
              </select>
            </div>

            {jumpError && <div className="bld-modal-msg is-error" role="alert">{jumpError}</div>}
            <div className="bld-modal-actions">
              <button type="button" className="bld-btn" onClick={cancelJump}>
                {tr({ zh: '取消', en: 'Cancel' })}
              </button>
              <button
                type="button"
                className="bld-btn bld-btn-primary"
                onClick={() => void confirmJump()}
                disabled={busy}
              >
                <Timer size={15} />
                {busy
                  ? tr({ zh: '正在准备打乱', en: 'Preparing scrambles' })
                  : tr({ zh: '准备打乱', en: 'Prepare scrambles' })}
              </button>
            </div>
        </TimerDialog>
      )}
    </div>
  );
}
