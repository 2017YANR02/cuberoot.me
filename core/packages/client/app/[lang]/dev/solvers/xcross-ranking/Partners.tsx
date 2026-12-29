'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, Check, Eye, Lightbulb, ScanSearch } from '@app-foundation/icons/lucide';
import { applyMove, FACE_NAMES, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { connectInThree, contact, partnerFor } from './contacts';
import { contactText, joinHint, prepareJoin } from './contactText';
import { colorName, pieceColors, pieceName, place, readingOrder } from './explain';
import { atHome, coordinate, cross, faceTile, type Position, type Slot, type State } from './geometry';
import { FacePath, TurnArc } from './Diagram';

export type Selection = { slot: Slot; cover?: CubeFace };

export function partnerInfo(s: State, pick: Selection) {
  const link = pick.cover && partnerFor(pick.slot, pick.cover);
  return link ? contact(s, link) : undefined;
}

/** A child can choose ANY of a corner's stickers on the real simulator.
 * No hidden route decides which answer is right. Re-evaluate after every
 * turn, including a turn made directly on the cube. */
export function Partners({ pos, now, options, selection, select, turn, ready, finish, locate, preferred }: {
  pos: Position; now: State; options: Slot[]; selection: Selection; select: (p: Selection) => void;
  turn: (m: string) => void; ready: boolean; finish: () => void; locate: (id: number) => void;
  preferred?: number[];
}) {
  const t = useT();
  const { slot, cover } = selection;
  const { corner } = slot;
  const info = useMemo(() => partnerInfo(now, selection), [now, selection]);
  // Compare local connections only after a first guess. Distance is to
  // the join, not to a solved slot or cross.
  const choices = useMemo(() => readingOrder(corner, pos.yaw).map(f => ({
    f, path: cover && connectInThree(now, partnerFor(slot, f)!, preferred),
  })), [cover, now, slot, corner, preferred, pos.yaw]);
  const path = choices.find(c => c.f === cover)?.path;
  const distance = (n: number) => !n ? t('已连好', 'Joined')
    : t(`差 ${n} 转`, `${n} ${n === 1 ? 'turn' : 'turns'}`);
  const [hint, setHint] = useState(false);
  const name = (id: number) => pieceName(pos, id, t);
  const colour = (f: CubeFace) => colorName(pos, f, t);
  const move = path?.[0];
  const face = move !== undefined ? FACE_NAMES[Math.floor(move / 3)] : undefined;
  const after = move !== undefined ? applyMove(now, move) : undefined;
  const rider = info && after && coordinate(now, corner) === coordinate(after, corner) ? info.edge : corner;
  const cell = face && faceTile(now, rider, face);
  const joined = info?.reason === 'joined';
  const pair = info && slot.edge === info.edge;
  const lost = after && cross.find(id => atHome(now, id) && !atHome(after, id));
  const title = !info ? t('一个角，三个搭档', 'One corner, three partners')
    : joined ? pair ? t('一对接好了！', 'A pair!') : t('柱块搭好了！', 'A block!')
    : pair ? t('试着拼一对', 'Make a pair') : t('试着搭柱块', 'Build a block');
  const why = !info ? t(`在${name(corner)}上盖住一种颜色。剩下的两种颜色，就是要找的那条棱。`,
    `Cover one colour on the ${name(corner)}. The other two colours name the edge to find.`)
    : contactText(pos, info, t);
  const tip = info && after && (info.turn !== undefined ? joinHint(pos, now, info, t)
    : prepareJoin(pos, now, after, info, t) ?? t(`先把${name(rider)}从${place(now, rider, t)}转到${place(after, rider, t)}，再看多出的贴纸朝哪里。`,
      `Start by taking the ${name(rider)} from the ${place(now, rider, t)} to the ${place(after, rider, t)}. Check the extra sticker again.`));
  const needsSetup = info && after && face && info.turn === undefined;
  const ask = needsSetup && t(`先转 ${face} 面，把${name(rider)}送到${place(after, rider, t)}。`,
    `First turn ${face} to take the ${name(rider)} to the ${place(after, rider, t)}.`);
  return <div className="xc-body xc-match">
    <h2>{title}</h2>
    {options.length > 1 && <div className="xc-corners" role="group" aria-label={t('选一个底角', 'Choose a bottom corner')}>
      {options.map(s => <button type="button" key={s.name} className="xc-quiet" aria-pressed={s === slot} aria-label={name(s.corner)}
        onClick={() => select({ slot: s })}><CubeColorChip colors={pieceColors(pos, s.corner)} title="" /></button>)}
    </div>}
    <div className="xc-cover" role="group" aria-label={t('盖住一种颜色', 'Cover one colour')}>
      {choices.map(({ f, path: option }) => <button type="button" key={f} className="xc-quiet"
        aria-label={t(`盖住${colour(f)}色`, `Cover ${colour(f)}`)} aria-pressed={f === cover}
        aria-description={option && distance(option.length)}
        onClick={() => select({ slot, cover: f })}>
        <span><CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]} title="" />
          {t(`盖${colour(f)}`, `Hide ${colour(f)}`)}</span>
        {option && <small data-close={option.length <= 1}>{distance(option.length)}</small>}
      </button>)}
    </div>
    {info && <div className="xc-link-pieces">
      {[corner, info.edge].map(id => <button type="button" key={id} className="xc-quiet"
        aria-label={t(`看${name(id)}`, `Locate the ${name(id)}`)} onClick={() => locate(id)}>
        <CubeColorChip colors={pieceColors(pos, id)} title="" />{name(id)}<ScanSearch size={14} />
      </button>)}
    </div>}
    <p aria-live="polite">{hint && tip ? tip : <>{why}{ask && <strong> {ask}</strong>}</>}</p>
    {!info && <p className="xc-small">{t(`盖${colour('D')}色，找中层棱拼一对。盖侧色，找十字棱搭柱块。先猜哪个最近。`,
      `Cover ${colour('D')} to find the middle edge for a pair. Cover a side colour to find a cross edge for a block. Guess which is closest.`)}</p>}
    {info && face && <>
      {hint && after && <FacePath pos={pos} face={face} before={now} goal={after} pieces={[rider]} />}
      {lost !== undefined && <p className="xc-small">{t(`留意${name(lost)}。转 ${face} 会把它带离原位。也可以换个搭档试试。`,
        `Watch the ${name(lost)}. A ${face} turn takes it away from home. You can also try a different partner.`)}</p>}
      <div className="xc-choices" role="group" aria-label={info.turn === undefined ? t('先试准备动作', 'Try a setup') : t('让角接上棱', 'Connect the pieces')}>
        {MOVE_NAMES.map((m, i) => m[0] === face && <button type="button" key={m} className="xc-move" disabled={!ready} onClick={() => turn(m)}>
          {cell !== undefined && <TurnArc cell={cell} move={i} />}{m}</button>)}
      </div>
    </>}
    <div className="xc-actions">
      {joined && <button type="button" className="xc-primary" onClick={finish}>
        <Check size={17} />{t('带着它继续', 'Keep this block')}<ArrowRight size={17} />
      </button>}
      {face && !hint && <button type="button" className="xc-quiet" onClick={() => { setHint(true); locate(rider); }}>
        <Lightbulb size={16} />{t('该往哪转？', 'Which way?')}
      </button>}
      {info && <button type="button" className="xc-quiet" onClick={() => select({ slot })}>
        <Eye size={16} />{t('再找一个', 'Try another')}
      </button>}
    </div>
  </div>;
}
