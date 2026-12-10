'use client';

import { useMemo, useRef, useState, type ComponentProps } from 'react';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import SettingsDialog from '@/components/SettingsDialog';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { tr } from '@/i18n/tr';
import type { Demo, PieceFocus, StickerPaint, StickerPaintColor } from '../lesson';
import { paintFill, paintOverrides } from '../piece-focus';
import { appendSetup, bilingual as t } from './studio-model';

const brushes = ['U', 'D', 'F', 'B', 'R', 'L', 'gray', 'original'] as const;
const emptyPaint: StickerPaint = {};
type Brush = typeof brushes[number];
const nameOf = (brush: Brush) => brush === 'gray' ? t('灰', 'Gray')
  : brush === 'original' ? t('恢复原色', 'Restore original color') : CUBE_COLOR_NAMES[brush];

export default function StudioSetupDialog({ setup, rotation, orientation, puzzle = '4x4', focus, paint, moves, getStickering, relocateFocus, onApply, onClose }: {
  puzzle?: '3x3' | '4x4'; setup: string; rotation: Demo['sceneRot']; orientation: string; focus: PieceFocus; paint?: StickerPaint;
  moves: readonly string[];
  getStickering: (setup: string, focus: PieceFocus) => NonNullable<ComponentProps<typeof AlgPlayer>['stickeringAtStep']>;
  relocateFocus: (focus: PieceFocus, fromSetup: string, toSetup: string) => PieceFocus;
  onApply: (setup: string, paint: StickerPaint | undefined) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'turn' | 'paint'>('turn');
  const [brush, setBrush] = useState<Brush>('U');
  const [colors, setColors] = useState<StickerPaint>(paint ?? emptyPaint);
  const [base, setBase] = useState(setup);
  const [turns, setTurns] = useState<string[]>([]);
  const [reset, setReset] = useState(0);
  const [ready, setReady] = useState(false);
  const player = useRef<AlgPlayerHandle>(null);
  const stickering = useMemo(() => getStickering(base, relocateFocus(focus, setup, base)), [base, focus, getStickering, relocateFocus, setup]);
  const overrides = useMemo(() => paintOverrides(colors), [colors]);
  const changed = base !== setup || turns.length > 0 || colors !== (paint ?? emptyPaint);
  const title = tr(t('编辑魔方起始状态', 'Edit cube starting state'));

  function paintSticker(id: string, color: StickerPaintColor | 'original') {
    setColors(current => {
      if (color === 'original') {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      }
      return current[id] === color ? current : { ...current, [id]: color };
    });
  }

  return <SettingsDialog label={title} heading surface="solid" panelClassName="studio-setup-dialog" onClose={onClose}>
    {close => <>
      <div className="studio-switch" role="group" aria-label={tr(t('状态编辑方式', 'State editing mode'))}>
        <button type="button" className="studio-button" aria-pressed={mode === 'turn'} onClick={() => setMode('turn')}>{tr(t('转动', 'Turn'))}</button>
        <button type="button" className="studio-button" aria-pressed={mode === 'paint'} onClick={() => setMode('paint')}>{tr(t('涂色', 'Paint'))}</button>
      </div>
      <div className="studio-setup-cube">
        <AlgPlayer key={reset} ref={player} puzzle={puzzle} set="" alg="" setup={base} orientation={orientation}
          sceneRot={rotation} fillPane controlMode="none" showHands={false} interactionMode={mode === 'turn' ? 'turn' : 'view'}
          onReady={() => setReady(true)} onUserMove={move => setTurns(current => [...current, move])}
          onCubeletTap={mode === 'paint' ? ({ stickerId }) => { if (stickerId) paintSticker(stickerId, brush); } : undefined}
          stickeringAtStep={stickering} stickerColorOverrides={overrides} />
      </div>
      {mode === 'paint' ? <div className="studio-switch studio-setup-palette" role="group" aria-label={tr(t('贴纸颜色', 'Sticker color'))}>
        {brushes.map(color => <button type="button" className="studio-button" key={color} aria-pressed={brush === color} onClick={() => setBrush(color)}
          aria-label={tr(nameOf(color))}>
          {color === 'original' ? tr(nameOf(color)) : <span className="studio-setup-swatch" style={{ backgroundColor: paintFill(color) }} />}
        </button>)}
      </div> : <div className="studio-move-keys" role="group" aria-label={tr(t('转动魔方', 'Turn the cube'))}>
        {moves.map(move => <button type="button" className="studio-button" key={move} disabled={!ready}
          onClick={() => player.current?.applyUserMove?.(move)}>{move}</button>)}
      </div>}
      <div className="studio-switch studio-setup-actions">
        <button type="button" className="studio-button" onClick={() => {
          setReady(false); setBase(''); setTurns([]); setColors(emptyPaint); setReset(value => value + 1);
        }}>{tr(t('从复原态开始', 'Start from solved'))}</button>
        <button type="button" className="studio-button" onClick={close}>{tr(t('取消', 'Cancel'))}</button>
        <button type="button" className="studio-button studio-primary" disabled={!changed || !ready} onClick={() => {
          onApply(appendSetup(base, turns), colors === (paint ?? emptyPaint) ? paint : colors);
          close();
        }}>{tr(t('应用起始状态', 'Apply starting state'))}</button>
      </div>
    </>}
  </SettingsDialog>;
}
