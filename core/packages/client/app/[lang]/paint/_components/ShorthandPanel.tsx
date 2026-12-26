'use client';

import { useState } from 'react';
import { X, Boxes, AlertTriangle } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import BoolToggle from '@/components/BoolToggle';
import CubeShorthand from '@/components/CubeShorthand';
import { usePaint } from '../_lib/store';
import { shorthandToShapes } from '../_lib/shorthand-shapes';
import { paperInk } from '../_lib/paper';

interface Props {
  open: boolean;
  onClose: () => void;
  viewport: { w: number; h: number };
}

const LEGEND: { alg: string; zh: string; en: string }[] = [
  {
    alg: 'R',
    zh: '三竖条 = 三列;带箭头那条 = 要转的列 + 方向(右列↑ = R)',
    en: 'Three vertical bars = the 3 columns; the arrowed one = which column turns (right ↑ = R)',
  },
  {
    alg: 'U',
    zh: '三横条 = 三行;带箭头那条 = 要转的行(顶行← = U)',
    en: 'Three horizontal bars = the 3 rows; the arrowed one = which row turns (top ← = U)',
  },
  {
    alg: "S'",
    zh: "叠放方块表示 F、B 或 S，左侧箭头表示方向（向下为逆时针，如 S'）。",
    en: "Stacked squares show F, B or S. A downward arrow on the left means counterclockwise, as in S'.",
  },
  { alg: 'R2', zh: '双箭头表示转半圈（180°），如 R2。', en: 'A double arrowhead means a half turn (180°), as in R2.' },
];

export default function ShorthandPanel({ open, onClose, viewport }: Props) {
  const t = useT();
  const [alg, setAlg] = useState("R U R' U'");
  const [size, setSize] = useState(72);
  const [labels, setLabels] = useState(false);
  const [bad, setBad] = useState<string[]>([]);

  const insert = () => {
    const st = usePaint.getState();
    const { camera } = st;
    const ink = paperInk(st.paper).ink;
    // Pre-measure to size the strip, then center it on the viewport.
    const probe = shorthandToShapes(alg, { size, originX: 0, originY: 0, labels, ink });
    if (!probe.shapes.length) {
      setBad(probe.badTokens);
      return;
    }
    const gap = size * 0.18;
    const glyphCols = Math.max(1, probe.glyphCount);
    const stripW = glyphCols * size + (glyphCols - 1) * gap;
    const stripH = size + (labels ? size * 0.3 : 0);
    const centerX = camera.x + viewport.w / 2 / camera.zoom;
    const centerY = camera.y + viewport.h / 2 / camera.zoom;
    const originX = centerX - stripW / 2;
    const originY = centerY - stripH / 2;

    const { shapes, badTokens } = shorthandToShapes(alg, { size, originX, originY, labels, ink });
    if (!shapes.length) {
      setBad(badTokens);
      return;
    }
    st.addShapes(shapes, true);
    st.setSelection(shapes.map((s) => s.id));
    st.setTool('select');
    setBad(badTokens);
  };

  if (!open) return null;

  return (
    <div className="paint-sh-panel" role="dialog" aria-label={tr({ zh: '魔方速记插入', en: 'Cube shorthand insert' })}>
      <div className="paint-sh-head">
        <Boxes size={15} />
        <span className="paint-sh-title">{t('魔方速记', 'Cube Shorthand')}</span>
        <button
          type="button"
          className="paint-btn paint-sh-close"
          onClick={onClose}
          aria-label={tr({ zh: '关闭', en: 'Close' })}
        >
          <X size={15} />
        </button>
      </div>

      <div className="paint-sh-body">
        <p className="paint-sh-hint">
          {t(
            '输入标准记号,每个转动转成一组可编辑的矢量符号插到画布。',
            'Type standard notation; each move becomes an editable vector glyph on the canvas.',
          )}
        </p>

        <textarea
          autoComplete="off"
          className="paint-sh-input"
          value={alg}
          onChange={(e) => setAlg(e.target.value)}
          spellCheck={false}
          rows={2}
          placeholder="R U R' U'"
          aria-label={tr({ zh: '公式输入', en: 'Algorithm input' })}
        />

        <div className="paint-sh-row">
          <div className="paint-sh-size-ctl">
            <span className="paint-sh-size-label">{t('大小', 'Size')}</span>
            <input
              className="paint-range"
              type="range"
              min={24}
              max={200}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              aria-label={tr({ zh: '大小', en: 'Size' })}
            />
            <span className="paint-range-val">{size}</span>
          </div>
          <BoolToggle
            className="paint-sh-toggle"
            value={labels}
            onChange={setLabels}
            label={t('标签', 'Labels')}
          />
        </div>

        <button type="button" className="paint-btn paint-btn--accent paint-sh-insert" onClick={insert}>
          {t('插入', 'Insert')}
        </button>

        {bad.length > 0 && (
          <div className="paint-sh-warn">
            <AlertTriangle size={13} />
            <span>
              {t('跳过(宽层/无法解析):', 'Skipped (wide / unparseable): ')}
              {bad.join(' ')}
            </span>
          </div>
        )}

        <section className="paint-sh-legend">
          <h3 className="paint-sh-legend-title">{t('怎么读', 'How to read it')}</h3>
          <ul className="paint-sh-legend-list">
            {LEGEND.map((row) => (
              <li className="paint-sh-legend-row" key={row.alg}>
                <CubeShorthand alg={row.alg} size={34} />
                <span>{t(row.zh, row.en)}</span>
              </li>
            ))}
          </ul>
          <p className="paint-sh-note">
            {t(
              '箭头方向画的是这一层从你正面看到的实际移动方向。灵感来自 Derek Nash 的 CuSHan,但每个转动是独立符号(自有实现)。',
              "Arrows show how that layer visibly moves from your viewpoint. Inspired by Derek Nash's CuSHan, but each move is a standalone symbol (own implementation).",
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
