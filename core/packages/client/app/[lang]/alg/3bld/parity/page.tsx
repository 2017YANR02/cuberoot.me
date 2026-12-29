'use client';

// 奇偶训练 (parity) — ported from spooncuber parity.html + parity.js.
// Dual buffer (corner + edge, from BldConfigBar). Newline-separated codes, each
// 2 letters in 先棱后角 order (code[0] = edge target, code[1] = corner target).
// Per code: optionally greedy-scramble the other edges (5 non-colliding pairs)
// and/or other corners (3 pairs) via algSetGenerator + codeTrans, then swap the
// edge buffer with the edge target and the corner buffer with the corner target
// (exCode x2) to build the parity state, and m2pSolve each (async WASM Kociemba).

import PageHeading from '@/components/PageHeading';
import { useEffect, useState, useCallback, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, FileText } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { BldConfigBar } from '../_components/BldConfigBar';
import { ScrambleOutput } from '../_components/ScrambleOutput';
import { CodeInputModal } from '../_components/CodeInputModal';
import {
  useBldConfigStore,
  useBldConfigHydrated,
} from '../_store/bld-config-store';
import {
  algSetGenerator,
  codeTrans,
  exCode,
  shuffle,
  posChichu,
  globalState,
} from '../_lib/state-gen';
import { m2pSolve, prewarm } from '../_lib/m2p-bridge';
import '../3bld.css';
import { tr } from '@/i18n/tr';

import { useTrainingPairs } from '../_components/useTrainingPairs';
import { fromChichu } from '../_lib/blddb';
import { generationError } from '../_lib/training-codes';

// addSample is only valid for top-face buffers (upstream eList1 / eList2).
const SAMPLE_EDGE = 'aceg';
const SAMPLE_CORNER = 'ADGJ';

export default function ParityTrainerPage(): JSX.Element {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');

  const hydrated = useBldConfigHydrated();
  const config = useBldConfigStore((s) => s.config);

  // Upstream JS sets both checkboxes checked on load.
  const [edgeScramble, setEdgeScramble] = useState(true);
  const [cornerScramble, setCornerScramble] = useState(true);

  const { modalOpen, setModalOpen, codesText, setCodesText, modalMsg, setModalMsg,
    confirmCodes, newCodes, inputSummary } = useTrainingPairs('parity', config);

  const [scrambles, setScrambles] = useState<string[]>([]);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  // m2pSolve is async (WASM Kociemba) — warm it up on mount.
  useEffect(() => {
    prewarm();
  }, []);

  const edgeBuffer = config.eBuf.toLowerCase();
  const cornerBuffer = config.cBuf.toUpperCase();

  // addSample(): enumerate the other top-face edge x corner pairs into the
  // textarea — only valid when both buffers are on the top face.
  const addSample = useCallback(() => {
    if (SAMPLE_EDGE.indexOf(edgeBuffer) === -1 || SAMPLE_CORNER.indexOf(cornerBuffer) === -1) {
      setModalMsg({
        text: tr({ zh: '非顶面缓冲暂不支持样例输入。', en: 'Sample input is only available for top-face buffers.'
        }),
        kind: 'error',
      });
      return;
    }
    let add = '';
    for (let i = 0; i < SAMPLE_EDGE.length; i++) {
      if (SAMPLE_EDGE[i] !== edgeBuffer) {
        for (let j = 0; j < SAMPLE_CORNER.length; j++) {
          if (SAMPLE_CORNER[j] !== cornerBuffer) {
            add += `${fromChichu(SAMPLE_EDGE[i].toUpperCase(), 'edge', config.scheme)}${fromChichu(SAMPLE_CORNER[j], 'corner', config.scheme)}\n`;
          }
        }
      }
    }
    setCodesText((t) => t + add);
  }, [edgeBuffer, cornerBuffer, config.scheme, isZh]);

  // getParityScrs(): per (shuffled) code, build the parity state and solve.
  const generate = useCallback(async () => {
    if (!newCodes.length) {
      setModalOpen(true);
      return;
    }
    setBusy(true);
    setScrambles([]);
    setInfo('');
    try {
      // Yield so the busy spinner paints before the WASM run.
      await new Promise((r) => setTimeout(r, 0));

      const shuffled = shuffle(Array.from(newCodes));

      let eSet = algSetGenerator(Array.from(edgeBuffer));
      let cSet = algSetGenerator(Array.from(cornerBuffer));

      const out: string[] = [];
      for (let i = 0; i < shuffled.length; i++) {
        eSet = shuffle(Array.from(eSet));
        cSet = shuffle(Array.from(cSet));
        let state: string = globalState;

        // ── other edges (5 non-colliding pairs) ──
        let posList: number[] = [];
        let packedCodes = edgeBuffer;
        posList.push(posChichu(shuffled[i][0].toLowerCase()));
        posList.push(posChichu(edgeBuffer));

        if (edgeScramble) {
          for (let j = 0; j < 5; j++) {
            for (let k = 0; k < eSet.length; k++) {
              if (
                posList.indexOf(posChichu(eSet[k][0])) === -1 &&
                posList.indexOf(posChichu(eSet[k][1])) === -1
              ) {
                posList.push(posChichu(eSet[k][0]));
                posList.push(posChichu(eSet[k][1]));
                packedCodes += eSet[k];
                break;
              }
            }
          }
          state = codeTrans(packedCodes, state);
        }

        // ── other corners (3 non-colliding pairs) ──
        posList = [];
        packedCodes = cornerBuffer;
        posList.push(posChichu(shuffled[i][1]));
        posList.push(posChichu(cornerBuffer));

        if (cornerScramble) {
          for (let j = 0; j < 3; j++) {
            for (let k = 0; k < cSet.length; k++) {
              if (
                posList.indexOf(posChichu(cSet[k][0])) === -1 &&
                posList.indexOf(posChichu(cSet[k][1])) === -1
              ) {
                posList.push(posChichu(cSet[k][0]));
                posList.push(posChichu(cSet[k][1]));
                packedCodes += cSet[k];
                break;
              }
            }
          }
          state = codeTrans(packedCodes, state);
        }

        // ── parity swaps: edge buffer <-> edge target, corner buffer <-> corner target ──
        state = exCode([edgeBuffer, shuffled[i][0].toLowerCase()], state);
        state = exCode([cornerBuffer, shuffled[i][1]], state);

        // eslint-disable-next-line no-await-in-loop
        const scr = await m2pSolve(state);
        out.push(scr);
      }

      setScrambles(out);
      setInfo(
        tr({
          zh: `已生成遍历训练集编码的 ${shuffled.length} 条打乱。`,
          en: `Generated ${shuffled.length} scrambles covering the training set.`,
        }),
      );
    } catch {
      setScrambles([]);
      setInfo(generationError());
    } finally {
      setBusy(false);
    }
  }, [newCodes, edgeBuffer, cornerBuffer, edgeScramble, cornerScramble, isZh]);

  // Gate on hydration so the persisted buffers render consistently.
  if (!hydrated) return <div className="bld-trainer-root" />;

  return (
    <div className="bld-trainer-root">
      <div className="bld-topbar">
        <PageHeading backHref="/alg/3bld">{tr({ zh: '奇偶训练', en: 'Parity Trainer'
        })}</PageHeading>
      </div>

      <div className="bld-section">
        <BldConfigBar show={{ orientation: false, hueSkip: false }} />
      </div>

      <section className="bld-section">
        <div className="bld-options">
          <BoolToggle
            className="bld-check"
            value={edgeScramble}
            onChange={setEdgeScramble}
            label={tr({ zh: '打乱其他棱块', en: 'Scramble other edges' })}
          />
          <BoolToggle
            className="bld-check"
            value={cornerScramble}
            onChange={setCornerScramble}
            label={tr({ zh: '打乱其他角块', en: 'Scramble other corners' })}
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
      </section>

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
        title={tr({ zh: '请输入训练编码（先棱后角）', en: 'Enter letter pairs (edge then corner)'
        })}
        placeholder={
          tr({ zh: '页面不会保存输入编码，请自行保存！输入编码以换行分隔，先棱后角。可以在 Excel 或 txt 中整理一列编码后粘贴。', en: 'Enter one letter pair per line, edge first and corner second. You can paste a column from Excel or a text file. Keep a copy as your entries are not saved.'
        })
        }
        sampleButton={{
          label: tr({ zh: '添加输入样例', en: 'Add sample'
        }),
          onClick: addSample,
        }}
      />
    </div>
  );
}
