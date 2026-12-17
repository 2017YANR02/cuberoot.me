'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { ArrowRight, ChevronLeft, ExternalLink, Lightbulb, Play, RotateCcw } from '@app-foundation/icons/lucide';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import PersonLink from '@/components/PersonLink';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Diagram } from './Diagram';
import { crossHome, faces, filled, joined, relative, slotsHome, stickers, type Slot } from './geometry';
import { type Translate } from './explain';
import { actions, blueOrange, blueRed, crossAndSlot, deqing, deqingLine, firstEight, freePairs, greenOrange, lastTwo, nextSix, recorded, redGreen, type Action } from './deqing';

const { pos } = deqing;
const pair = (s: Slot) => [s.corner, s.edge];
const opening = [redGreen.edge];
const pillar = [redGreen.neighbours.find(e => faces(e).includes('F'))!, redGreen.corner];
const blue = pair(blueOrange);
const other = pair(blueRed);
const none: number[] = [];
const track = [opening, pillar, pillar, blue, blue, blue, blue, pair(greenOrange)];
const additional = [...blue, ...other];
const firstView = pieceView(deqingLine('').points[3], blueOrange.corner);

function narration(at: number, action: Action, t: Translate) {
  const record = action === 'U';
  switch (at) {
    case 0: return [
      t('先认出半个槽', 'Find a half-filled slot'),
      t("换成黄底绿前。右前的绿红棱已经在家了。先用 R 抬起它，趁它让开时做 F' L'，再用 R' 接回来。",
        "Hold yellow down, green in front. The green-red edge is home. Lift it with R, do F' L' while it is clear, then return it with R'."),
    ];
    case 1: return [
      t('还差一个角', 'Find its corner'),
      t('绿红棱回来了。它要配的黄绿红角在右后下方。把这个角送到左后下方，能接上哪条十字棱？',
        'Green-red is back. Its corner is at the bottom back right. Move the corner to the bottom back left. Which cross edge can it join?'),
    ];
    case 2: return [
      t('先搭黄绿柱块', 'Build a yellow-green block'),
      t("黄绿红角和黄绿棱已经连好。它们在左后，接下来的 R' F R 都碰不到它们。看看黄红棱能不能趁机落底。",
        "The corner joined yellow-green at the back left. R' F R leaves this block alone. Watch the yellow-red edge drop."),
    ];
    case 3: return [
      t('第 9 步能省吗？', 'Can we skip move 9?'),
      t("再拧 L' D 就能做好黄底十字和右前槽。想保住左后上方的蓝橙对，要不要先转顶层？",
        "L' D can finish the yellow cross and front right slot. There is a blue-orange pair at the top back left. To keep it, would you turn the top before L'?"),
    ];
    case 4:
      if (!action) return [
        t('蓝橙竟然先入槽了', 'Blue-orange is in!'),
        t("直接做 L'，蓝橙对进了左后槽。可十字还差一个 D。想一想，底层会带走角、棱，还是两块一起走？",
          "L' put blue-orange in the back left slot. The cross still needs D. Will it move the corner, the edge or both?"),
      ];
      if (action === "U'") return [
        t('角和棱分开了', 'The pair split'),
        t("U' 让蓝橙对到了左前上方。L' 只碰到角，棱还在顶层。最后的 D 能把它们接回来吗？",
          "U' took the pair to the top front left. L' moved just its corner, leaving the edge on top. Will the last D reconnect them?"),
      ];
      return [
        t('让开左面', 'Clear the left face'),
        record ? t("U 把蓝橙对送到右后上方，还让黄蓝红角接上了蓝红棱。L' 把蓝红对抬到顶层。最后的 D 能碰到哪一对？",
          "U took blue-orange to the top back right and joined blue-red. L' lifted blue-red to the top. Which pair can the last D touch?")
          : t("U2 把蓝橙对送到右前上方，L' 碰不到它们。最后转底层，这一对还会留着吗？",
            "U2 took blue-orange to the top front right, out of reach of L'. Will the pair stay together through the last bottom turn?"),
      ];
    case 5: return [
      record ? t('多留了两对', 'Two pairs ready') : action === 'U2' ? t('保住了一对', 'One pair ready') : t('同样做出了 XCross', 'Still an XCross'),
      record ? t('原复盘选了 U。绿红对进了槽，蓝橙和蓝红都连在顶层。两对还没入槽，所以这一步算 XCross。',
        'The recorded solve used U. Green-red is in its slot. Blue-orange and blue-red are paired on top. Only one slot is filled, so this is an XCross.')
        : !action ? t('少走一步也能完成右前槽。可是 D 带走了蓝橙角，蓝橙棱留在原地。换个走法，试着多保住一对。',
          'One fewer move still completes the front right slot. But D took the blue-orange corner away from its edge. Can another choice save the pair?')
        : action === 'U2' ? t('蓝橙对留住了。蓝红棱和黄蓝红角还没接上。能让这两对都连好吗？',
          'Blue-orange stayed together. The blue-red edge and its corner are still apart. Can you keep two pairs?')
        : t("十字和右前槽都对了，但刚才分开的蓝橙对没有接回来。试试让角和棱都避开 L'。",
          "The cross and first slot worked, but the blue-orange pair is still split. Can you move both pieces clear of L'?"),
    ];
    case 6: return [
      record ? t('先收蓝橙对', 'Blue-orange goes in') : t('同样三步，落点不同', 'Same three turns, different result'),
      record ? t("L U' L' 把蓝橙对送进了左后槽。蓝红对在中途分开了。下一组实际做的是绿橙对，留意第一次 L'。",
        "L U' L' inserted blue-orange at the back left. Blue-red split along the way. The next pair is green-orange. Watch the first L'.")
        : t("照原复盘拧 L U' L'，蓝橙对没能入槽。再接原复盘中的后三步，看看最后能做好几个槽。",
          "The recorded L U' L' did not fill the blue-orange slot on this line. Try the next three recorded moves and count the filled slots."),
    ];
    default: return [
      record ? t('六步接好两个槽', 'Two more slots in six turns') : t('换一步，后面也会变', 'A different follow-up'),
      record ? t("L' 把黄绿橙角带到绿橙棱旁边，U' L 把整对送进左前槽。再选「不动」，比较同样六步的落点。",
        "L' paired green-orange. U' L inserted it at the front left. Try Skip and compare where the same six turns land.")
        : t('照搬后六步只完成了右前槽。选 U 看原复盘的结果。换条路线也可以重新规划后面的 F2L。',
          'With the same six moves only the front right slot is filled. Choose U to see the recorded result. A different approach could use a different F2L continuation.'),
    ];
  }
}


/** Stop at the same physical checkpoints on every route, including the
 * shorter route where skipping U shifts all subsequent move numbers. */
export function DeqingLesson({ blueLesson }: { blueLesson: () => void }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(true);
  const [hint, setHint] = useState<0 | 1 | 2>(0);
  const [at, setAt] = useState(3);
  const [from, setFrom] = useState(3);
  const [action, setAction] = useState<Action>('');
  const [request, setRequest] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ended = useCallback(() => setPlaying(false), []);
  const route = useMemo(() => deqingLine(action), [action]);
  const { moves, states, stops, points } = route;
  const step = playing ? from : at;
  const state = playing ? states[Math.min(stops[from] + frame, stops[at])] : points[at];
  const together = relative(state);
  const six = step === 3 && hint === 1;
  const second = step === 3 && hint === 2;
  const showing = useMemo(() => step < 3 || six ? crossAndSlot :
    [...crossAndSlot, ...additional, ...(step >= 6 ? pair(greenOrange) : [])], [step, six]);
  const active = six ? none : second ? other : track[step];
  const outline = useMemo(() => active.flatMap(stickers), [active]);
  const mask = usePieceMask(showing, focused);
  const clip = moves.slice(stops[from], stops[at]);
  const setup = [pos.setup, formatMoves(moves.slice(0, stops[from]))].filter(Boolean).join(' ');
  const [title, why] = six ? [
    t('顶层能动吗？', 'Is the top free?'),
    t("只看四条黄棱、绿红棱和黄绿红角。六块都不在顶层。顶层怎么转，L' D 都能照旧。",
      "Look at the four yellow edges, the green-red edge and its corner. All six are below the top layer. Any top turn still lets us finish with L' D."),
  ] : second ? [
    t('再找蓝红棱', 'Look for blue-red'),
    t('蓝红棱在左前。怎样把黄蓝红角从右前上方送到左前上方，还能让蓝橙对避开左面？',
      'The blue-red edge is at the front left. Can you bring its corner from the top front right to the top front left and move blue-orange clear of the left face?'),
  ] : narration(step, action, t);
  const frozen = playing || !ready;
  const option = (a: Action) => a || t('不动', 'Skip');
  const label = step === 0 ? t('从打乱开始', 'From the scramble')
    : step < 3 ? t('搭柱块', 'Building a block')
    : step === 3 ? t('第 8 步后', 'After move 8')
    : step === 4 ? t('还差最后一转', 'One turn left')
    : step === 5 ? t(`${stops[step]} 步 XCross`, `${stops[step]}-move XCross`) : t(`再接 ${stops[step] - stops[5]} 步`, `${stops[step] - stops[5]} moves later`);
  useRevealLanding(player, state, frozen ? undefined : active[0], active.length > 1);
  function showClue(n: 0 | 1 | 2) {
    setFocused(true);
    setHint(n);
    if (n === 1) player.current?.setSceneRotation?.({ x: 1.24, y: -0.23, z: 0 });
    else lookAt(player.current, points[3], n === 2 ? blueRed.corner : blueOrange.corner);
  }
  function moveTo(to: number, animate = false, turn = action) {
    if (frozen) return;
    if (hint && animate) lookAt(player.current, points[3], blueOrange.corner);
    setHint(0);
    player.current?.seekStep?.(0);
    setAction(turn);
    setAt(to);
    setFrom(animate ? to - 1 : to);
    setFrame(0);
    setPlaying(animate);
    if (animate) setRequest(n => n + 1);
  }
  const compare = step === 5 || step === 7;
  const next = step === 7 ? '' : formatMoves(moves.slice(stops[step], stops[step + 1]));
  return <>
    <div className="xc-lesson-head xc-race-head">
      <span className="xc-lesson-nav">
        <button className="xc-icon" type="button" onClick={blueLesson} aria-label={t('回到蓝底例题', 'Back to the blue example')}><ChevronLeft size={19} /></button>
        <strong>{t('实战加练', 'Bonus')}</strong>
      </span>
      <PersonLink wcaId="2025LIAN01" name="Yunzhi Lian (连允之)" isZh={isZh} />
      <Link href="/recon/3078" prefetch={false} className="xc-quiet" aria-label={t('4.11 秒复盘', '4.11 s replay')}>
        <span className="xc-long">{t('4.11 秒复盘', '4.11 s replay')}</span><span className="xc-short">{t('4.11 秒', '4.11 s')}</span><ExternalLink size={14} />
      </Link>
    </div>
    <Board pos={pos} player={player} state={state} pieces={showing} focused={focused} onFocus={() => setFocused(v => !v)} cue={`${step}/${hint}`}
      cube={<AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" controlMode="none" fillPane hideResetView interactionMode="view"
        setup={setup} alg={formatMoves(clip)} orientation={pos.orientation} sceneRot={firstView}
        stickeringAtStep={mask} highlightedStickers={outline} moveDurationMs={620} waitForTurnBeforeAdvance
        playRequest={request} onStepChange={setFrame} onPlaybackEnd={ended} onReady={() => setReady(true)} />}
      footer={playing ? <div className="xc-playing">
        {clip.map((m, i) => <span key={i} aria-current={frame === i + 1 ? 'step' : undefined}>{MOVE_NAMES[m]}</span>)}
      </div> : <div className="xc-progress">
        <span data-ok={step >= 5}>{t('十字归位', 'Cross')} {crossHome(state).length}/4</span>
        {step < 5 && together.edges.length > 1 && together.turn >= 0 && <span>
          {t(`${together.edges.length} 条只差 ${MOVE_NAMES[together.turn]}`, `${together.edges.length} need ${MOVE_NAMES[together.turn]}`)}
        </span>}
        {step >= 5 && <><span>{t('整槽', 'Slots')} {slotsHome(state).length}/4</span>
          <span>{t('额外配对', 'Free pairs')} {freePairs(state).length}</span></>}
      </div>}>
      <div className="xc-instruction-top">
        {label}
        {step !== 0 && <button type="button" className="xc-quiet xc-trial" onClick={() => moveTo(0)} disabled={frozen}>
          <RotateCcw size={15} />{t('从打乱看起', 'From the start')}
        </button>}
      </div>
      <div className="xc-body xc-investigation xc-bridge xc-race" aria-live="polite">
        <h2>{title}</h2>
        <p>{why}</p>
        {step >= 5 && <div className="xc-moments">
          {[blueOrange, step === 5 ? blueRed : greenOrange].map(s => <button type="button" className="xc-quiet" key={s.name}
            onClick={() => lookAt(player.current, state, s.corner)} disabled={frozen}>
            <Diagram pos={pos} state={state} focus={s.corner} pieces={pair(s)} size={65} />
            <span><b>{s === blueOrange ? t('蓝橙', 'Blue-orange') : s === blueRed ? t('蓝红', 'Blue-red') : t('绿橙', 'Green-orange')}</b>
              {filled(state, s) ? t('已入槽', 'In its slot') : joined(state, s) ? t('已配对', 'Paired') : t('已分开', 'Apart')}</span>
          </button>)}
        </div>}
        {((step === 3 && !six) || compare) && <>
          {compare && <p className="xc-small">{t("换一下 L' D 前的顶层动作，比较落点。", "Change the top turn before L' D to compare.")}</p>}
          <div className="xc-choices" role="group" aria-label={t('第 9 步选哪个', 'Choose move 9')}>
            {actions.map(a => <button type="button" key={a} className="xc-move" aria-pressed={compare && a === action}
              disabled={frozen} onClick={() => compare ? moveTo(step, false, a) : moveTo(4, true, a)}>{option(a)}</button>)}
          </div>
        </>}
      </div>
      <div className="xc-actions">
        {step > 0 && step !== 3 && <button type="button" className="xc-icon" disabled={frozen}
          onClick={() => moveTo(step - 1)} aria-label={t('上一步', 'Previous step')}><ChevronLeft size={18} /></button>}
        {step === 7 ? <button type="button" className="xc-primary" onClick={blueLesson}>{t('这把换蓝底', 'Try blue down')}<ArrowRight size={16} /></button>
          : step !== 3 && <button type="button" className="xc-primary" disabled={frozen} onClick={() => moveTo(step + 1, true)}>
            <Play size={16} />{next}
          </button>}
        {step < 3 && <button type="button" className="xc-quiet" disabled={frozen} onClick={() => moveTo(3)}>{t('跳到第 9 步', 'Go to move 9')}</button>}
        {step === 3 && !second && <button type="button" className={six ? 'xc-primary' : 'xc-quiet'} disabled={frozen} onClick={() => showClue(six ? 2 : 1)}>
          <Lightbulb size={16} />{six ? t('再找一对', 'Find another pair') : t('怎么想到的？', 'How to plan')}
        </button>}
        {hint > 0 && <button type="button" className="xc-quiet" disabled={frozen} onClick={() => showClue(0)}>
          <ChevronLeft size={16} />{t('回到选择', 'Back to choices')}
        </button>}
        {step > 0 && !hint && <button type="button" className="xc-quiet" disabled={frozen} onClick={() => moveTo(step, true)}>
          <Play size={15} />{step === 3 ? t('看前一段', 'Play previous part') : t('重看这段', 'Replay part')}
        </button>}
        {step > 4 && <button type="button" className="xc-quiet" disabled={frozen} onClick={() => moveTo(3)}>
          {t('再试一条', 'Try again')}
        </button>}
      </div>
    </Board>
  </>;
}

export function DeqingNotation() {
  const t = useT();
  return <details className="xc-note">
    <MoreToggle as="summary">{t('原复盘与课堂记号', 'Recorded and classroom notation')}</MoreToggle>
    <div className="xc-info">
      <p>{t('这把和蓝底例题用的是同一个打乱。原复盘先转体 x，起手有一次双层转动。', 'This is the same scramble as the blue example. The recording starts with an x rotation and includes one wide turn.')}</p>
      <code>{recorded}</code>
      <p>{t("课堂固定黄底绿前。开头的 x R U' r' 换算成 R F' L'，之后的动作相同。", "The lesson keeps yellow down and green in front. The opening x R U' r' becomes R F' L'. The rest is unchanged.")}</p>
      <code>{firstEight} U {lastTwo}</code>
      <p>{t('XCross 后原复盘再接下面六步。比较时只改变第 9 步，固定后续动作。图中展示走法对盘面的影响，选手当时怎么想需要本人说明。',
        'The next six moves follow the recorded XCross. We change only move 9 and keep the continuation fixed. The comparison shows the effect on the cube. Only the solver can explain their reasoning.')}</p>
      <code>{nextSix}</code>
      <Link href="/recon/3078" prefetch={false}>{t('查看完整复盘', 'Full reconstruction')} <ExternalLink size={14} /></Link>
    </div>
  </details>;
}
