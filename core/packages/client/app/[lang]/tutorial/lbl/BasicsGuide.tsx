'use client';

import { useState } from 'react';
import { Axis, type ICubeOptions } from '@cuberoot/visualcube';
import { FM_FIXED_COLOR, FM_IGNORED, FM_REGULAR } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import { VisualCube } from '@/components/VisualCube';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import { stageStickerColors } from '@/lib/sim-stage-thumbnail';
import { tr, T } from '@/i18n/tr';
import { getLblAlgGroups } from './alg-cues';

const colors = orientedCubeFaceColors('z2');
const basementColors = Array<string>(54).fill(FM_FIXED_COLOR[FM_IGNORED]!);
for (const index of [28, 30, 32, 34]) basementColors[index] = colors.D;
const basementView: NonNullable<ICubeOptions['viewportRotations']> = [[Axis.Y, 30], [Axis.X, 30]];
const leftView: NonNullable<ICubeOptions['viewportRotations']> = [[Axis.Y, -30], [Axis.X, -25]];
const rightScene = { x: 25 * Math.PI / 180, y: -30 * Math.PI / 180, z: 0 };
const leftScene = { ...rightScene, y: -rightScene.y };
const layers = [
  { height: 2, title: { zh: '三楼', en: 'Third floor' }, name: { zh: '顶层', en: 'Top layer' } },
  { height: 1, title: { zh: '二楼', en: 'Second floor' }, name: { zh: '中层', en: 'Middle layer' } },
  { height: 0, title: { zh: '一楼', en: 'First floor' }, name: { zh: '底层', en: 'Bottom layer' } },
].map(layer => ({
  ...layer,
  // The renderer's solved-piece index is x + y * 3 + z * 9.
  colors: stageStickerColors(3, piece => Math.floor(piece / 3) % 3 === layer.height ? FM_REGULAR : FM_IGNORED, colors),
}));
export const BASIC_GUIDE_TOPICS = [
  { id: 'layers', title: { zh: '认识楼层', en: 'The layers' }, colors: layers[2].colors, setup: '' },
  { id: 'moves', title: { zh: '转动记号', en: 'Move notation' }, colors: stageStickerColors(3, null, colors), setup: 'R' },
] as const;
const faces = [
  { base: 'R', move: 'R', divisor: 1, layer: 2, title: { zh: '右层', en: 'Right layer' } },
  { base: 'L', move: 'L', divisor: 1, layer: 0, title: { zh: '左层', en: 'Left layer' } },
  { base: 'U', move: 'U', divisor: 3, layer: 2, title: { zh: '顶层', en: 'Top layer' } },
  { base: 'F', move: 'F', divisor: 9, layer: 2, title: { zh: '前层', en: 'Front layer' } },
].map(face => ({
  ...face,
  colors: stageStickerColors(3, piece => Math.floor(piece / face.divisor) % 3 === face.layer ? FM_REGULAR : FM_IGNORED, colors),
}));
const variants = [
  { suffix: '', title: { zh: '转一下', en: 'One quarter-turn' }, detail: { zh: '顺时针 90°', en: 'Clockwise 90°' } },
  { suffix: "'", title: { zh: '反着转一下', en: 'Turn the other way' }, detail: { zh: '\'：逆时针 90°', en: '\': counterclockwise 90°' } },
  { suffix: '2', title: { zh: '转两下', en: 'Two quarter-turns' }, detail: { zh: '2：半圈，180°', en: '2: a half-turn, 180°' } },
];

export function BasementGuide() {
  return <figure className="lbl-single-term" data-tutorial-layout="A">
    <VisualCube local view="iso" size={248} stickerColors={basementColors} viewportRotations={basementView}
      alt={tr({ zh: '从下方看魔方，底面的四个棱格是白色', en: 'Cube viewed from below, with the four bottom edge stickers shown in white' })} />
    <figcaption>
      <strong><T zh="地下室就是魔方的底面" en="The basement is the cube’s bottom face" /></strong>
      <span><T zh="黄心朝上时，白棱的白格如果朝下，就说这条白棱在地下室"
        en="With the yellow center facing up, a white edge is in the basement if its white sticker faces down" /></span>
    </figcaption>
  </figure>;
}

export default function BasicsGuide({ section }: { section: typeof BASIC_GUIDE_TOPICS[number]['id'] }) {
  const [move, setMove] = useState('R');
  const [playRequest, setPlayRequest] = useState(0);
  const face = faces.find(item => item.base === move[0]) ?? faces[0];
  const cue = getLblAlgGroups('structure', move.endsWith('2') && move !== 'U2' ? face.base : move)[0][0].cue;
  const operation = move === 'U' ? { zh: '勾', en: 'Hook' }
    : move === "U'" ? { zh: '回', en: 'Back' }
    : move.endsWith('2') && move !== 'U2' ? { zh: `${cue.zh}${cue.zh}`, en: `${cue.en} twice` }
      : cue;
  const selectMove = (nextMove: string) => {
    setMove(nextMove);
    setPlayRequest(request => request + 1);
  };
  return <div className="lbl-basics-guide">
    <div id="lbl-guide-content" className="lbl-guide-content">
      {section === 'layers' && <div className="lbl-guide-layers">
        <h3><T zh="从下往上，一二三楼" en="Count up from the bottom" /></h3>
        <div className="lbl-guide-floor-grid">
          {layers.map(layer => <figure key={layer.height}>
            <VisualCube local view="iso" stickerColors={layer.colors} size={220} alt={tr({ zh: `${layer.title.zh}（${layer.name.zh}）`, en: `${layer.title.en} (${layer.name.en})` })} />
            <figcaption><strong>{tr(layer.title)}</strong><span>{tr(layer.name)}</span></figcaption>
          </figure>)}
        </div>
      </div>}
      {section === 'moves' && <div className="lbl-guide-moves">
        <div className="lbl-guide-move-preview">
          <div className="lbl-guide-player">
            <AlgPlayer key={move} puzzle="3x3" engine="sim" set="" alg={move} startSolved orientation="z2" sceneRot={face.base === 'L' ? leftScene : rightScene} controlMode="none" hideResetView autoPlay playRequest={playRequest} fillPane moveDurationMs={1350} />
          </div>
          <p className="lbl-guide-current-move" aria-live="polite"><code>{move}</code>{tr(operation)}</p>
        </div>
        <div className="lbl-guide-move-copy">
          <div className="lbl-guide-face-grid" role="group" aria-label={tr({ zh: '选择要观察的面', en: 'Choose a face to watch' })}>
            {faces.map(item => <button className="lbl-button" type="button" key={item.base} aria-label={tr(item.title)} aria-pressed={face.base === item.base} onClick={() => selectMove(face.base === item.base ? move : item.move)}>
              <span className="lbl-guide-face-icon"><VisualCube local view="iso" stickerColors={item.colors} viewportRotations={item.base === 'L' ? leftView : undefined} size={76} alt={tr(item.title)} /></span>
              <span>{tr(item.title)}</span>
            </button>)}
          </div>
          <div className="lbl-guide-variants" role="group" aria-label={tr({ zh: '选择转动方式', en: 'Choose a turn' })}>
            {variants.map(variant => <button className="lbl-button" type="button" key={variant.suffix} aria-pressed={move === face.base + variant.suffix} onClick={() => selectMove(face.base + variant.suffix)}>
              <span><code>{face.base}{variant.suffix}</code></span>
              <strong>{tr(variant.title)}</strong><small>{tr(variant.detail)}</small>
            </button>)}
          </div>
        </div>
      </div>}
    </div>
    {section === 'moves' && <div className="lbl-guide-extra">
    </div>}
  </div>;
}
