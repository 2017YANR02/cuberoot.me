'use client';

// Compact, collapsible 3BLD config bar driven by useBldConfigStore.
// `show` gates which control groups render (default: all).

import MoreToggle from '@/components/MoreToggle';
import { useState, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings2 } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import BoolToggle from '@/components/BoolToggle';
import { useBldConfigStore } from '../_store/bld-config-store';
import { CYCLE_BREAK_LABELS } from '@cuberoot/shared/bld/training-labels';
import { ORIENTATION_LABELS } from '../_lib/scheme-presets';
import { fromChichu, toChichu, schemeLetters, type BlddbPiece } from '../_lib/blddb';
import { tr } from '@/i18n/tr';

// 8 corner buffer letters / 12 edge buffer letters (upstream chichu buffers).
const CORNER_BUFFERS = ['J', 'A', 'G', 'D', 'W', 'O', 'R', 'X'];
const EDGE_BUFFERS = ['A', 'G', 'E', 'C', 'I', 'K', 'M', 'O', 'Q', 'S', 'W', 'Y'];

interface ShowFlags {
  corner?: boolean;
  edge?: boolean;
  scheme?: boolean;
  orientation?: boolean;
  hueSkip?: boolean;
}

interface BldConfigBarProps {
  show?: ShowFlags;
}

const ALL: Required<ShowFlags> = {
  corner: true,
  edge: true,
  scheme: true,
  orientation: true,
  hueSkip: true,
};

export function BldConfigBar({ show }: BldConfigBarProps): JSX.Element {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [open, setOpen] = useState(false);

  const config = useBldConfigStore((s) => s.config);
  const setConfig = useBldConfigStore((s) => s.setConfig);

  const flags = { ...ALL, ...(show ?? {}) };

  // Stored buffer and order are physical Chichu stickers, independent of the UI alphabet.
  const display = (value: string, piece: BlddbPiece) => fromChichu(value, piece, config.scheme);
  const read = (value: string, piece: BlddbPiece) => {
    const valid = schemeLetters(piece, config.scheme);
    return toChichu([...value.toUpperCase()].filter(c => valid.includes(c)).join(''), piece, config.scheme);
  };
  const corner = display(config.cBuf, 'corner');
  const edge = display(config.eBuf, 'edge');

  const summary = tr({
    zh: `角 ${corner} / 棱 ${edge} / ${config.scheme === 'chichu' ? '彳亍' : 'Speffz'}`,
    en: `C ${corner} / E ${edge} / ${config.scheme === 'chichu' ? 'Chichu' : 'Speffz'}`,
  });

  return (
    <div className="bld-config-bar">
      <MoreToggle
        type="button"
        className="bld-config-toggle"
        onClick={() => setOpen((o) => !o)}
        expanded={open}
      >
        <Settings2 size={15} />
        {tr({ zh: '配置', en: 'Config' })}
        <span className="bld-config-summary">{summary}</span>

      </MoreToggle>

      {open && (
        <div className="bld-config-panel">
          {flags.corner && (
            <div className="bld-config-group">
              <span className="bld-config-group-title">{tr({ zh: '角块', en: 'Corner'
            })}</span>
              <div className="bld-field">
                <label className="bld-field-label" htmlFor="bld-cbuf">
                  {tr({ zh: '角块缓冲', en: 'Corner buffer'
                })}
                </label>
                <select
                  id="bld-cbuf"
                  className="bld-select"
                  value={config.cBuf}
                  onChange={(e) => setConfig({ cBuf: e.target.value })}
                >
                  {CORNER_BUFFERS.map((b) => <option key={b} value={b}>{display(b, 'corner')}</option>)}
                </select>
              </div>
              <div className="bld-field">
                <label className="bld-field-label" htmlFor="bld-corder">
                  {tr(CYCLE_BREAK_LABELS.order)}
                </label>
                <div className="bld-input-wrap">
                  <input
                    autoComplete="off"
                    id="bld-corder"
                    className="bld-input"
                    value={display(config.cOrder, 'corner')}
                    onChange={(e) => setConfig({ cOrder: read(e.target.value, 'corner') })}
                    spellCheck={false}
                    autoCapitalize="characters"
                  />
                  {config.cOrder && (
                    <ClearButton isZh={isZh} onClick={() => setConfig({ cOrder: '' })} preserveFocus />
                  )}
                </div>
              </div>
            </div>
          )}

          {flags.edge && (
            <div className="bld-config-group">
              <span className="bld-config-group-title">{tr({ zh: '棱块', en: 'Edge'
            })}</span>
              <div className="bld-field">
                <label className="bld-field-label" htmlFor="bld-ebuf">
                  {tr({ zh: '棱块缓冲', en: 'Edge buffer'
                })}
                </label>
                <select
                  id="bld-ebuf"
                  className="bld-select"
                  value={config.eBuf}
                  onChange={(e) => setConfig({ eBuf: e.target.value })}
                >
                  {EDGE_BUFFERS.map((b) => <option key={b} value={b}>{display(b, 'edge')}</option>)}
                </select>
              </div>
              <div className="bld-field">
                <label className="bld-field-label" htmlFor="bld-eorder">
                  {tr(CYCLE_BREAK_LABELS.order)}
                </label>
                <div className="bld-input-wrap">
                  <input
                    autoComplete="off"
                    id="bld-eorder"
                    className="bld-input"
                    value={display(config.eOrder, 'edge')}
                    onChange={(e) => setConfig({ eOrder: read(e.target.value, 'edge') })}
                    spellCheck={false}
                    autoCapitalize="characters"
                  />
                  {config.eOrder && (
                    <ClearButton isZh={isZh} onClick={() => setConfig({ eOrder: '' })} preserveFocus />
                  )}
                </div>
              </div>
            </div>
          )}

          {(flags.scheme || flags.orientation) && (
            <div className="bld-config-group">
              <span className="bld-config-group-title">{tr({ zh: '编码', en: 'Lettering'
            })}</span>
              {flags.scheme && (
                <div className="bld-field">
                  <label className="bld-field-label" htmlFor="bld-scheme">
                    {tr({ zh: '编码方案', en: 'Lettering scheme'
                    })}
                  </label>
                  <select
                    id="bld-scheme"
                    className="bld-select"
                    value={config.scheme}
                    onChange={(e) => setConfig({ scheme: e.target.value as 'chichu' | 'speffz' })}
                  >
                    <option value="chichu">{tr({ zh: '彳亍', en: 'Chichu' })}</option>
                    <option value="speffz">Speffz</option>
                  </select>
                </div>
              )}
              {flags.orientation && (
                <div className="bld-field">
                  <label className="bld-field-label" htmlFor="bld-orient">
                    {tr({ zh: '打乱朝向', en: 'Scramble orientation'
                    })}
                  </label>
                  <select
                    id="bld-orient"
                    className="bld-select"
                    value={config.orientation}
                    onChange={(e) => setConfig({ orientation: Number(e.target.value) })}
                  >
                    {ORIENTATION_LABELS.map((label, i) => (
                      <option key={i} value={i}>
                        {tr({ zh: label.zh, en: `#${i + 1} ${label.en}` })}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {flags.hueSkip && (
            <div className="bld-config-group">
              <span className="bld-config-group-title">{tr({ zh: '高级', en: 'Advanced'
            })}</span>
              <div className="bld-check-row">
                <BoolToggle
                  className="bld-check"
                  value={config.keepHueC}
                  onChange={(v) => setConfig({ keepHueC: v })}
                  label={tr(CYCLE_BREAK_LABELS.keepHueC)}
                />
                <BoolToggle
                  className="bld-check"
                  value={config.keepHueE}
                  onChange={(v) => setConfig({ keepHueE: v })}
                  label={tr(CYCLE_BREAK_LABELS.keepHueE)}
                />
              </div>
              <div className="bld-check-row">
                <BoolToggle
                  className="bld-check"
                  value={config.skipC === 1}
                  onChange={(v) => setConfig({ skipC: v ? 1 : 0 })}
                  label={tr(CYCLE_BREAK_LABELS.skipC)}
                />
                <BoolToggle
                  className="bld-check"
                  value={config.skipE === 1}
                  onChange={(v) => setConfig({ skipE: v ? 1 : 0 })}
                  label={tr(CYCLE_BREAK_LABELS.skipE)}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
