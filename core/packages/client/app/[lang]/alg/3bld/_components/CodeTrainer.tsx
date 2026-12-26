'use client';

// Shared edge/corner algorithm trainer — faithful port of spooncuber
// edge.html+edge.js and corner.html+corner.js (structurally identical, only
// piece type / casing / step differ). Two modes:
//   ACCURATE (精准生成模式): greedy layered packing of <=5 non-colliding training
//     codes per scramble (algSetGenerator other-code injection + optional
//     opposite-piece scramble), codeTrans state build, m2pSolve (async).
//   RANDOM (随机生成模式): 10000 random-move scrambles, read codes, rank top-100
//     by training-set hit count, output with hit-ratio stats.

import PageHeading from '@/components/PageHeading';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Play, FileText } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { CYCLE_BREAK_LABELS } from '@cuberoot/shared/bld/training-labels';
import { BldConfigBar } from './BldConfigBar';
import { ScrambleOutput } from './ScrambleOutput';
import { CodeInputModal } from './CodeInputModal';
import {
  useBldConfigStore,
  useBldConfigHydrated,
} from '../_store/bld-config-store';
import {
  algSetGenerator,
  codeTrans,
  randomEdge,
  randomCorner,
  shuffle,
  posChichu,
  globalState,
} from '../_lib/state-gen';
import { readEdges, readCorners } from '../_lib/read-engine';
import { m2pSolve, prewarm } from '../_lib/m2p-bridge';
import type { BldConfig, LetterCell } from '../_lib/types';
import '../3bld.css';
import { tr } from '@/i18n/tr';

type PieceType = 'edge' | 'corner';

interface CodeTrainerProps {
  pieceType: PieceType;
}

// Top-layer buffers + their U8-class partner stickers (upstream addSample).
const EDGE_SAMPLE = { primary: 'aceg', partner: 'plrtxz' };
const CORNER_SAMPLE = { primary: 'ADGJ', partner: 'MNYZPQST' };

function isAlphabet(ch: string): boolean {
  return /^[a-zA-Z]$/.test(ch);
}

// Port of scrambler.js getScramble(): 20-move random-move 3x3 scramble, rejecting
// a candidate that shares a face with the previously kept move OR the one before
// it. Gated on moveList.length (not the iteration counter) so rejected candidates
// never desync the second-previous lookback. Math.random() driven.
const SCRAMBLE_TEMPLATE = [
  'R', 'L', 'F', 'B', 'U', 'D', 'R2', 'L2', 'F2', 'B2', 'U2', 'D2',
  "R'", "L'", "F'", "B'", "U'", "D'",
];
function getScramble(): string {
  const moveList: string[] = [];
  let guard = 0;
  while (moveList.length < 20 && guard++ < 1000) {
    const randomPos = Math.floor(Math.random() * 18);
    const face = SCRAMBLE_TEMPLATE[randomPos][0];
    const n = moveList.length;
    if (n === 0) {
      moveList.push(SCRAMBLE_TEMPLATE[randomPos]);
    } else if (face !== moveList[n - 1][0]) {
      if (n < 2 || face !== moveList[n - 2][0]) {
        moveList.push(SCRAMBLE_TEMPLATE[randomPos]);
      }
    }
  }
  return moveList.join(' ');
}

// Re-group LetterCell[] back into upstream space-separated 2-letter codes (the
// reader emits one cell per letter; upstream inserted a space every 2 letters).
function cellsToCodes(cells: LetterCell[], lowercase: boolean): string[] {
  const codes: string[] = [];
  for (let i = 0; i + 1 < cells.length; i += 2) {
    const code = cells[i].letter + cells[i + 1].letter;
    codes.push(lowercase ? code.toLowerCase() : code);
  }
  return codes;
}

export function CodeTrainer({ pieceType }: CodeTrainerProps): JSX.Element {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const genTokenRef = useRef(0);

  const hydrated = useBldConfigHydrated();
  const config = useBldConfigStore((s) => s.config);

  const isEdge = pieceType === 'edge';

  const [mode, setMode] = useState<0 | 1>(0); // 0 accurate / 1 random
  // accurate-mode checkboxes
  const [otherCodeMode, setOtherCodeMode] = useState(false);
  const [oppScramble, setOppScramble] = useState(false); // scramble the opposite piece
  // random-mode keep-hue / skip-cycle override the config flags for the read.
  const [randKeepHue, setRandKeepHue] = useState(false);
  const [randSkipCycle, setRandSkipCycle] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [codesText, setCodesText] = useState('');
  const [newCodes, setNewCodes] = useState<string[]>([]);
  const [modalMsg, setModalMsg] = useState<{ text: string; kind?: 'error' | 'ok' } | undefined>();
  const [inputSummary, setInputSummary] = useState('');

  const [scrambles, setScrambles] = useState<string[]>([]);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    prewarm();
    return () => {
      genTokenRef.current += 1;
    };
  }, []);

  const buffer = isEdge ? config.eBuf : config.cBuf;

  // Validate the textarea into newCodes[] (verbatim edge/cornerInputCheck logic).
  const validateCodes = useCallback((): string[] | null => {
    const lines = codesText.split('\n');
    const codes: string[] = [];
    for (const line of lines) {
      if (line === '') continue;
      codes.push(isEdge ? line.toLowerCase() : line.toUpperCase());
    }

    const bufNorm = isEdge ? buffer.toLowerCase() : buffer;
    const bufPos = posChichu(isEdge ? bufNorm.toLowerCase() : bufNorm);

    let err = '';
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (c.length !== 2) {
        err += `${tr({ zh: '第', en: 'Line ' })}${i + 1}${tr({ zh: '行编码【', en: ' ['
        })}${c}${tr({ zh: '】长度不符要求。', en: '] must contain exactly two letters.'
        })}\n`;
        continue;
      }
      if (!isAlphabet(c[0]) || !isAlphabet(c[1])) {
        err += `${tr({ zh: '第', en: 'Line ' })}${i + 1}${tr({ zh: '行编码【', en: ' ['
        })}${c}${tr({ zh: '】不是合法编码。', en: '] must contain only letters.'
        })}\n`;
        continue;
      }
      const p0 = posChichu(isEdge ? c[0].toLowerCase() : c[0]);
      const p1 = posChichu(isEdge ? c[1].toLowerCase() : c[1]);
      if (p0 === bufPos || p1 === bufPos) {
        err += `${tr({ zh: '第', en: 'Line ' })}${i + 1}${tr({ zh: '行编码【', en: ' ['
        })}${c}${tr({ zh: '】包含缓冲编码。', en: '] includes a buffer letter.'
        })}\n`;
      }
      if (p0 === p1) {
        err += `${tr({ zh: '第', en: 'Line ' })}${i + 1}${tr({ zh: '行编码【', en: ' ['
        })}${c}${tr({ zh: '】存在位置冲突。', en: '] uses the same piece twice.'
        })}\n`;
      }
    }
    if (codes.length < 5) {
      err += tr({ zh: '请您至少输入5组编码。\n', en: 'Enter at least 5 letter pairs.\n'
    });
    }

    if (err === '') return codes;
    setModalMsg({ text: err.trim(), kind: 'error' });
    return null;
  }, [codesText, buffer, isEdge, lang]);

  const confirmCodes = useCallback(() => {
    const codes = validateCodes();
    if (!codes) return;
    setNewCodes(codes);
    setModalOpen(false);
    setModalMsg(undefined);
    setInputSummary(
      tr({
        zh: `已输入 ${codes[0]}, ${codes[1]}, …, ${codes[codes.length - 2]}, ${codes[codes.length - 1]} 共 ${codes.length} 组编码。`,
        en: `Entered ${codes[0]}, ${codes[1]}, …, ${codes[codes.length - 2]}, ${codes[codes.length - 1]} (${codes.length} pairs).`,
      }),
    );
  }, [validateCodes, lang]);

  // U8-class sample (addSample): only valid for top-layer buffers.
  const addSample = useCallback(() => {
    const { primary, partner } = isEdge ? EDGE_SAMPLE : CORNER_SAMPLE;
    const bufKey = isEdge ? buffer.toLowerCase() : buffer;
    if (primary.indexOf(bufKey) === -1) {
      setModalMsg({
        text: tr({ zh: '非顶面缓冲暂不支持 U8 类样例输入。', en: 'U8-class sample is only available for top-layer buffers.'
        }),
        kind: 'error',
      });
      return;
    }
    let add = '';
    for (let i = 0; i < primary.length; i++) {
      if (primary[i] !== bufKey) {
        for (let j = 0; j < partner.length; j++) {
          // Edge upstream uppercases sample letters; corner keeps as-is (already upper).
          const a = isEdge ? primary[i].toUpperCase() : primary[i];
          const b = isEdge ? partner[j].toUpperCase() : partner[j];
          add += `${a}${b}\n${b}${a}\n`;
        }
      }
    }
    setCodesText((t) => t + add);
  }, [buffer, isEdge, lang]);

  // ── ACCURATE MODE (edgeAccurateCodes / cornerAccurateCodes) ──
  const generateAccurate = useCallback(async () => {
    const token = ++genTokenRef.current;
    setBusy(true);
    setScrambles([]);
    setInfo('');

    try {
      const bufNorm = isEdge ? buffer.toLowerCase() : buffer;
      // algSet for other-code injection (excludes the buffer piece).
      let algSet = algSetGenerator(Array.from(bufNorm));
      // Layered worklist: layer 0 = shuffled training codes (copy so state survives).
      const algAllList: string[][] = [shuffle(Array.from(newCodes))];

      let srcNum = 0;
      let inputCodeNum = 0;
      let otherCodeNum = 0;
      const out: string[] = [];
      let lastFlush = Date.now();

      for (let i = 0; i < 10000; i++) {
        if (genTokenRef.current !== token) return;
        let state: string | string[] = oppScramble
          ? isEdge
            ? randomCorner(0)
            : randomEdge(0)
          : globalState;

        const pos: number[] = [posChichu(bufNorm)];
        let codes = bufNorm;

        for (let j = 0; j < 5; j++) {
          let breakFlag = 0;
          for (let m = 0; m < algAllList.length; m++) {
            for (let n = 0; n < algAllList[m].length; n++) {
              const code = algAllList[m][n];
              if (pos.indexOf(posChichu(code[0])) === -1 && pos.indexOf(posChichu(code[1])) === -1) {
                pos.push(posChichu(code[0]));
                pos.push(posChichu(code[1]));
                codes += code;
                if (algAllList.length === m + 1) algAllList.push([]);
                algAllList[m + 1].push(code);
                algAllList[m].splice(algAllList[m].indexOf(code), 1);
                breakFlag = 1;
                inputCodeNum += 1;
                break;
              }
            }
            if (breakFlag === 1) break;
          }

          if (otherCodeMode) {
            algSet = shuffle(Array.from(algSet));
            for (let n = 0; n < algSet.length; n++) {
              const code = algSet[n];
              if (pos.indexOf(posChichu(String(code[0]))) === -1 && pos.indexOf(posChichu(String(code[1]))) === -1) {
                pos.push(posChichu(String(code[0])));
                pos.push(posChichu(String(code[1])));
                codes += code;
                otherCodeNum += 1;
                break;
              }
            }
          }
        }

        state = codeTrans(codes, state);
        const scr = await m2pSolve(state);
        if (genTokenRef.current !== token) return;
        out.push(scr);
        srcNum += 1;
        const now = Date.now();
        if (now - lastFlush >= 50) {
          lastFlush = now;
          setScrambles([...out]);
        }
        if (algAllList[0].length === 0) break;
      }

      if (genTokenRef.current !== token) return;
      setScrambles(out);
      setInfo(
        tr({
          zh: `已生成遍历训练集编码的 ${srcNum} 条打乱。出现 ${inputCodeNum} 次训练集编码，${otherCodeNum} 次其他编码。`,
          en: `Generated ${srcNum} scrambles covering all target pairs. The target pairs appear ${inputCodeNum} times and other pairs appear ${otherCodeNum} times.`,
        }),
      );
    } catch {
      if (genTokenRef.current === token) {
        setInfo(
          tr({
            zh: '生成打乱失败，请稍后重试。',
            en: 'Failed to generate scrambles. Please try again.',
          }),
        );
      }
    } finally {
      if (genTokenRef.current === token) {
        setBusy(false);
      }
    }
  }, [buffer, isEdge, newCodes, otherCodeMode, oppScramble, lang]);

  // ── RANDOM MODE (edgeRandomScrs / cornerRandomScrs) ──
  const generateRandom = useCallback(async () => {
    if (newCodes.length === 0) {
      setInfo(
        tr({
          zh: '请先输入训练编码。',
          en: 'Enter target letter pairs first.',
        }),
      );
      return;
    }

    const token = ++genTokenRef.current;
    setBusy(true);
    setScrambles([]);
    setInfo('');

    try {
      // Apply random-mode keep-hue / skip-cycle as a read-time config override.
      const readCfg: BldConfig = {
        ...config,
        ...(isEdge
          ? { keepHueE: randKeepHue, skipE: (randSkipCycle ? 1 : 0) as 0 | 1 }
          : { keepHueC: randKeepHue, skipC: (randSkipCycle ? 1 : 0) as 0 | 1 }),
      };
      const read = (scr: string): string[] =>
        isEdge ? cellsToCodes(readEdges(scr, readCfg), true) : cellsToCodes(readCorners(scr, readCfg), false);

      const targetSet = new Set(newCodes);
      const SCR_AMOUNT = 10000;
      const CHUNK_SIZE = 500;
      const CHOOSE = 100;
      const candidates: { scr: string; codes: string[]; hits: number }[] = [];

      for (let i = 0; i < SCR_AMOUNT; i++) {
        if (i > 0 && i % CHUNK_SIZE === 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          if (genTokenRef.current !== token) return;
        }
        const scr = getScramble();
        const codes = read(scr);
        let hits = 0;
        for (const code of codes) {
          if (targetSet.has(code)) hits += 1;
        }
        candidates.push({ scr, codes, hits });
      }

      if (genTokenRef.current !== token) return;
      candidates.sort((a, b) => b.hits - a.hits);

      const top = candidates.slice(0, CHOOSE);
      const out = top.map((c) => c.scr);
      let allHitNum = 0;
      let allAlgNum = 0;
      for (const c of top) {
        allHitNum += c.hits;
        allAlgNum += c.codes.length;
      }
      const perc = allAlgNum > 0 ? allHitNum / allAlgNum : 0;

      setScrambles(out);
      const pieceZh = isEdge ? '棱块' : '角块';
      const pieceEn = isEdge ? 'edge' : 'corner';
      setInfo(
        tr({
          zh: `共生成 100 条打乱，共出现${pieceZh}公式 ${allAlgNum} 条，其中训练集公式共 ${allHitNum} 条，训练集公式比例为 ${perc.toFixed(3)}。`,
          en: `Generated 100 scrambles with ${allAlgNum} ${pieceEn} algorithms. ${allHitNum} matched your target pairs (ratio ${perc.toFixed(3)}).`,
        }),
      );
    } catch {
      if (genTokenRef.current === token) {
        setInfo(
          tr({
            zh: '生成打乱失败，请稍后重试。',
            en: 'Failed to generate scrambles. Please try again.',
          }),
        );
      }
    } finally {
      if (genTokenRef.current === token) {
        setBusy(false);
      }
    }
  }, [config, isEdge, randKeepHue, randSkipCycle, newCodes, lang]);

  const generate = useCallback(() => {
    if (mode === 0) {
      if (newCodes.length < 5) {
        setInfo(tr({ zh: '请先输入至少 5 组训练编码。', en: 'Enter at least 5 letter pairs first.'
        }));
        return;
      }
      void generateAccurate();
    } else {
      if (newCodes.length === 0) {
        setInfo(tr({ zh: '请先输入训练编码。', en: 'Enter target letter pairs first.' }));
        return;
      }
      void generateRandom();
    }
  }, [mode, newCodes.length, generateAccurate, generateRandom, lang]);

  const title = useMemo(
    () =>
      isEdge
        ? { zh: '棱块公式训练', en: 'Edge Algorithm Trainer'
        }
        : { zh: '角块公式训练', en: 'Corner Algorithm Trainer'
        },
    [isEdge],
  );

  if (!hydrated) return <div className="bld-trainer-root" />;

  return (
    <div className="bld-trainer-root">
      <div className="bld-topbar">
        <PageHeading backHref="/alg/3bld">{tr(title)}</PageHeading>
      </div>

      <div className="bld-section">
        <BldConfigBar show={isEdge ? { corner: false } : { edge: false }} />
      </div>

      {/* mode select */}
      <div className="bld-section">
        <div className="bld-field" style={{ maxWidth: 240 }}>
          <label className="bld-field-label" htmlFor="bld-mode">
            {tr({ zh: '生成模式', en: 'Generation mode' })}
          </label>
          <select
            id="bld-mode"
            className="bld-select"
            value={mode}
            onChange={(e) => setMode(Number(e.target.value) as 0 | 1)}
          >
            <option value={0}>{tr({ zh: '精准生成模式', en: 'Targeted'
            })}</option>
            <option value={1}>{tr({ zh: '随机生成模式', en: 'Random'
            })}</option>
          </select>
        </div>
      </div>

      {mode === 0 ? (
        <>
          <div className="bld-section">
            <div className="bld-options">
              <BoolToggle
                className="bld-check"
                value={otherCodeMode}
                onChange={setOtherCodeMode}
                label={tr({ zh: '允许出现其他编码', en: 'Allow other letter pairs' })}
              />
              <BoolToggle
                className="bld-check"
                value={oppScramble}
                onChange={setOppScramble}
                label={isEdge ? tr({ zh: '打乱角块', en: 'Scramble corners' }) : tr({ zh: '打乱棱块', en: 'Scramble edges' })}
              />
            </div>

            <button
              type="button"
              className="bld-btn"
              onClick={() => {
                setModalMsg(undefined);
                setModalOpen(true);
              }}
            >
              <FileText size={15} />
              {tr({ zh: '输入训练编码', en: 'Enter letter pairs'
            })}
            </button>

            {inputSummary && <p className="bld-input-summary">{inputSummary}</p>}
          </div>
        </>
      ) : (
        <div className="bld-section">
          <div className="bld-options">
            <BoolToggle
              className="bld-check"
              value={randKeepHue}
              onChange={setRandKeepHue}
              label={tr(isEdge ? CYCLE_BREAK_LABELS.keepHueE : CYCLE_BREAK_LABELS.keepHueC)}
            />
            <BoolToggle
              className="bld-check"
              value={randSkipCycle}
              onChange={setRandSkipCycle}
              label={tr(isEdge ? CYCLE_BREAK_LABELS.skipE : CYCLE_BREAK_LABELS.skipC)}
            />
          </div>
          {mode === 1 && newCodes.length < 5 && (
            <p className="bld-input-summary">
              {tr({ zh: '随机模式按训练编码命中数排序：可先用「精准模式」输入框录入一组编码。', en: 'Random mode ranks scrambles by how often your target pairs appear. Enter your letter pairs in Targeted mode first.'
            })}
            </p>
          )}
          {mode === 1 && (
            <button
              type="button"
              className="bld-btn"
              onClick={() => {
                setModalMsg(undefined);
                setModalOpen(true);
              }}
            >
              <FileText size={15} />
              {tr({ zh: '输入训练编码', en: 'Enter letter pairs'
            })}
            </button>
          )}
          {mode === 1 && inputSummary && <p className="bld-input-summary" style={{ marginTop: 10 }}>{inputSummary}</p>}
        </div>
      )}

      <div className="bld-section">
        <button
          type="button"
          className="bld-btn bld-btn-primary"
          onClick={generate}
          disabled={busy}
        >
          <Play size={15} />
          {tr({ zh: '生成训练打乱', en: 'Generate scrambles'
        })}
        </button>
      </div>

      <div className="bld-section">
        <ScrambleOutput scrambles={scrambles} info={info || undefined} busy={busy} />
      </div>

      <CodeInputModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        value={codesText}
        onChange={setCodesText}
        onConfirm={confirmCodes}
        message={modalMsg}
        title={tr({ zh: '输入训练编码', en: 'Enter letter pairs'
        })}
        placeholder={
          tr({ zh: '每行一个 2 字母编码（编码不会被保存），建议输入 50 组以上。', en: 'Enter one letter pair per line. We recommend at least 50 pairs. Keep a copy as your entries are not saved.'
        })
        }
        sampleButton={{
          label: tr({ zh: '添加输入样例（U8 类）', en: 'Add U8-class sample'
        }),
          onClick: addSample,
        }}
      />
    </div>
  );
}
