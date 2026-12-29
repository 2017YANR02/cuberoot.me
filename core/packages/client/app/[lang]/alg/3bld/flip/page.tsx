'use client';

// 翻棱公式训练 (flip) — faithful port of spooncuber flip.html + flip.js.
// Minimal trainer: enumerate non-buffer edge pairs, retry-until-exactly-2-flips
// state build (randomEdge1 + exCode), m2pSolve each, output scramble list.

import PageHeading from '@/components/PageHeading';
import { useState, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { Play } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { BldConfigBar } from '../_components/BldConfigBar';
import { ScrambleOutput } from '../_components/ScrambleOutput';
import {
  useBldConfigStore,
  useBldConfigHydrated,
} from '../_store/bld-config-store';
import {
  exCode,
  randomEdge1,
  randomCorner,
  shuffle,
} from '../_lib/state-gen';
import { posChichu, eglobalState, globalState } from '../_lib/lettering';
import { useScrambleBatch } from '../_components/useScrambleBatch';
import '../3bld.css';
import { tr } from '@/i18n/tr';

// 12 non-buffer-default edge stickers, one per edge piece (upstream inputCodeStr).
const INPUT_CODE_STR = 'bdfhjlnprtxz';

export default function FlipTrainerPage(): JSX.Element {
  useTranslation();

  const hydrated = useBldConfigHydrated();
  const config = useBldConfigStore((s) => s.config);

  const [cornerScramble, setCornerScramble] = useState(false);
  const { busy, error, scrambles, setScrambles, info, setInfo, run } = useScrambleBatch();

  const generate = () => {
    return run(async solve => {
      // Upstream lowercases the edge-buffer select value.
      const eBuffer = config.eBuf.toLowerCase();
      const bufPos = posChichu(eBuffer);

      // Enumerate distinct-piece edge pairs (verbatim nested loop).
      const inputCodeList: [string, string][] = [];
      for (let m = 0; m < INPUT_CODE_STR.length; m++) {
        for (let n = 0; n < m; n++) {
          if (posChichu(INPUT_CODE_STR[m]) !== posChichu(INPUT_CODE_STR[n])) {
            inputCodeList.push([INPUT_CODE_STR[m], INPUT_CODE_STR[n]]);
          }
        }
      }

      const shuffled = shuffle(inputCodeList);
      const out: string[] = [];

      for (let i = 0; i < shuffled.length; i++) {
        const pair = shuffled[i];
        // Skip pairs touching the buffer piece.
        if (posChichu(pair[0]) === bufPos || posChichu(pair[1]) === bufPos) {
          continue;
        }

        let flipnum = 0;
        let eState = '';
        // Retry until exactly two flipped edges outside the buffer result.
        let attempts = 0;
        while (flipnum !== 2) {
          if (++attempts > 256) throw new Error('No matching state');
          const cState = cornerScramble ? randomCorner(0) : globalState;
          eState = randomEdge1(0, pair, cState);
          eState = exCode([eBuffer, pair[0]], eState);
          eState = exCode([eBuffer, eglobalState[2 * posChichu(pair[0])]], eState);
          eState = exCode([eBuffer, pair[1]], eState);
          eState = exCode([eBuffer, eglobalState[2 * posChichu(pair[1])]], eState);

          flipnum = 0;
          for (let j = 0; j < 24; j += 2) {
            if (posChichu(eState[24 + j]) === posChichu(eglobalState[j])) {
              flipnum += 1;
            }
          }
        }

        const scr = await solve(eState);
        out.push(scr);
        // Stream partial output so the list fills in as solves complete.
        setScrambles([...out]);
      }

      setScrambles(out);
      setInfo(tr({
        zh: `随机生成 ${out.length} 条打乱，遍历缓冲外存在两个翻棱的情况。`,
        en: `Generated ${out.length} scrambles, covering every pair of flipped edges outside the buffer.`,
      }));
    });
  };

  if (!hydrated) return <div className="bld-trainer-root" />;

  return (
    <div className="bld-trainer-root">
      <div className="bld-topbar">
        <PageHeading backHref="/alg/3bld">{tr({ zh: '翻棱公式训练', en: 'Edge Flip Trainer'
        })}</PageHeading>
      </div>

      <div className="bld-section">
        <BldConfigBar show={{ corner: false, scheme: false, orientation: false, hueSkip: false }} />
      </div>

      <div className="bld-section">
        <div className="bld-check-row">
          <BoolToggle
            className="bld-check"
            value={cornerScramble}
            onChange={setCornerScramble}
            label={tr({ zh: '打乱角块', en: 'Scramble corners' })}
          />
        </div>
      </div>

      <div className="bld-section">
        <button
          type="button"
          className="bld-btn bld-btn-primary"
          onClick={generate}
          disabled={busy}
        >
          <Play size={15} />
          {tr({ zh: '生成翻棱训练', en: 'Generate flip training'
        })}
        </button>
      </div>

      <div className="bld-section">
        {error && <p role="alert" className="bld-modal-msg is-error">{error}</p>}
        <ScrambleOutput scrambles={scrambles} info={info || undefined} busy={busy} />
      </div>
    </div>
  );
}
