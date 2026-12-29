'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Shuffle } from '@app-foundation/icons/lucide';
import { CUBE_COLOR_NAMES, CUBE_FACE_FOR_COLOR_LETTER } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { stageSolverSlotCombinations, STAGE_SOLVER_SLOT_LABELS } from '@cuberoot/shared/timer/scramble-variants';
import Link from '@/components/AppLink';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import { ClearButton } from '@/components/ClearButton';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import MoreToggle from '@/components/MoreToggle';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { bottoms, fixedSlots, normalizeInput, position, stages, type Bottom, type Stage } from './geometry';
import { colorName, side } from './explain';
import { blueScramble, drills } from './drills';
import { readProposal, type Proposal } from './bridge';
import type { Lesson } from './planner';
import examples from './examples.json';

export async function nextScramble(previous: string) {
  try {
    const { randomScrambleForEvent } = await import('cubing/scramble');
    return (await randomScrambleForEvent('333')).toString();
  } catch {
    const other = examples.filter(x => x.scramble !== previous);
    return other[Math.floor(Math.random() * other.length)].scramble;
  }
}

type Apply = (value: string, bottom: Bottom, stage: Stage, slot: string, proposal?: Proposal) => void;

export function ScrambleEditor({ initial, baseline, bottom, stage, slot, apply, dismiss, random, shuffling, followPairs }: {
  initial: string; bottom: Bottom; stage: Stage; slot: string;
  followPairs?: boolean;
  baseline: string;
  apply: Apply; dismiss: () => void; random: (face: Bottom, goal: Stage, slot: string) => void; shuffling: boolean;
}) {
  const t = useT();
  const input = useRef<AlgInputHandle>(null);
  const [text, setText] = useState(initial);
  const [face, setFace] = useState<Bottom>(bottom);
  const [goal, setGoal] = useState(stage);
  const [combo, setCombo] = useState(fixedSlots(slot, stage) ? slot : '');
  const [adding, setAdding] = useState(!!baseline);
  const [line, setLine] = useState(baseline);
  const [reason, setReason] = useState('');
  const path = useRef<AlgInputHandle>(null);
  const addingLine = adding && goal > 0;
  function example() {
    input.current?.setText(blueScramble);
    fill(blueScramble);
    setFace('B');
    setGoal(1);
    setCombo('');
    if (adding) {
      const demo = drills.find(d => d.id === 'leave')!.steps.map(s => s.moves).join(' ');
      setLine(demo);
      path.current?.setText(demo);
    }
  }
  const [invalid, setInvalid] = useState(false);
  useEffect(() => { input.current?.focus(); }, []);
  function fill(raw: string) {
    setInvalid(false);
    setReason('');
    let value = raw.trim();
    if (/^https?:\/\//i.test(value)) {
      try {
        const url = new URL(value);
        const scramble = url.searchParams.get('scramble');
        if (scramble) {
          value = scramble;
          const b = url.searchParams.get('bottom') as Bottom;
          const index = stages.findIndex(x => x === url.searchParams.get('stage'));
          if (bottoms.includes(b)) setFace(b);
          if (!followPairs && index >= 0) setGoal(index as Stage);
          const target = url.searchParams.get('slot') ?? '';
          setCombo(!followPairs && fixedSlots(target, index >= 0 ? index as Stage : goal) ? target : '');
          const via = url.searchParams.get('via') ?? '';
          setAdding(!!via);
          setLine(via);
          path.current?.setText(via);
          input.current?.setText(value);
        }
      } catch { /* Keep incomplete pasted text editable. */ }
    }
    setText(value);
  }
  function submit() {
    const value = normalizeInput(text);
    if (!value) { setInvalid(true); return; }
    if (!addingLine || !line.trim()) { apply(value, face, goal, combo); return; }
    const result = readProposal(position(value, face), line, goal, fixedSlots(combo, goal));
    if ('error' in result) {
      setReason(result.error === 'bottom' ? t('起始转体与所选底色不符。请检查底色。', 'The starting rotation does not match the selected bottom colour.')
        : result.error === 'edges' ? t(`有 ${result.edges} / 4 条底棱归位。检查拿法和走法再试。`, `${result.edges} of 4 cross edges are home. Check the orientation and moves.`)
        : result.error === 'slot' ? t('十字已好，还需要在目标槽里做好一对。', 'The cross is solved. Complete one of the target slots too.')
        : t('请输入 1 到 60 步外层转动，转体只放在开头。', 'Use 1 to 60 outer turns. Place any rotations at the start.'));
      path.current?.focus();
      return;
    }
    apply(value, face, goal, combo, result);
  }
  const colors = addingLine ? position('', face) : null;
  return <form className="xc-editor" onSubmit={e => { e.preventDefault(); submit(); }}>
    <label htmlFor="xc-scramble">{t('输入打乱，或粘贴计时器的解法链接', 'Enter a scramble or paste a timer solution link')}</label>
    <div className="xc-field">
      <AlgInput id="xc-scramble" ref={input} initialText={initial} inputMode="text" rows={2} autoResize autoSpace={false}
        spellCheck={false} placeholder="R2 U' B2 L F2 D …" className="xc-input" onChange={fill} ariaInvalid={invalid}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
          if (e.key === 'Escape') dismiss();
        }} />
      {text && <ClearButton onClick={() => { input.current?.setText(''); fill(''); input.current?.focus(); }} />}
    </div>
    {invalid && <p role="alert" className="xc-error">{t("请检查打乱，输入 1 到 60 步三阶转动，例如 R U' F2。", "Check the scramble. Enter 1 to 60 moves for a 3×3, for example R U' F2.")}</p>}
    {goal > 0 && <div className="xc-your-plan">
      <MoreToggle expanded={adding} onToggle={() => { setAdding(!adding); setReason(''); }} aria-controls="xc-proposal">
        {goal === 1 ? t('我已经想好了十字', 'I have a cross plan') : t('我已经想好了 XCross', 'I have an XCross plan')}
      </MoreToggle>
      <div id="xc-proposal" hidden={!colors}>{colors && <>
        <label htmlFor="xc-line">{followPairs ? t(`按${colorName(colors, 'D', t)}底${colorName(colors, 'F', t)}前输入十字解法，四课都会用这条路线。`,
          `Enter your cross with ${colorName(colors, 'D', t)} down and ${colorName(colors, 'F', t)} in front. All four lessons will use it.`)
          : t(`按${colorName(colors, 'D', t)}底${colorName(colors, 'F', t)}前写，试试能否只改一处多做一对。`,
          `Enter your moves with ${colorName(colors, 'D', t)} down and ${colorName(colors, 'F', t)} in front. We will look for one change to add a pair.`)}</label>
        <div className="xc-field">
          <AlgInput ref={path} id="xc-line" initialText={line} inputMode="text" rows={1} autoResize autoSpace={false}
            spellCheck={false} className="xc-input" ariaInvalid={!!reason}
            onChange={value => { setReason(''); setLine(value); }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
              if (e.key === 'Escape') dismiss();
            }} />
          {line && <ClearButton onClick={() => { path.current?.setText(''); setLine(''); setReason(''); path.current?.focus(); }} />}
        </div>
        {reason && <p role="alert" className="xc-error">{reason}</p>}
      </>}</div>
    </div>}
    <div className="xc-edit-actions">
      <label>{t('底色', 'Bottom')}
        <CubeColorChip colors={face} title="" />
        <select data-xc-control value={face} onChange={e => { setFace(e.target.value as Bottom); setReason(''); }}>
          {bottoms.map(b => {
            const color = CUBE_COLOR_NAMES[CUBE_FACE_FOR_COLOR_LETTER[b]];
            return <option key={b} value={b}>{t(color.zh, color.en)}</option>;
          })}
        </select>
      </label>
      {!followPairs && <label>{t('目标', 'Goal')}
        <select data-xc-control value={goal} onChange={e => { setGoal(Number(e.target.value) as Stage); setCombo(''); setReason(''); }}>
          <option value={0}>{t('十字', 'Cross')}</option><option value={1}>XCross</option><option value={2}>XXCross</option>
        </select>
      </label>}
      {!followPairs && goal > 0 && <label>{t('槽位', 'Slots')}
        <select data-xc-control value={combo} onChange={e => { setCombo(e.target.value); setReason(''); }}>
          <option value="">{t('任选', 'Any')}</option>
          {stageSolverSlotCombinations(goal).map(ids => <option key={ids.join(',')} value={ids.join(',')}>
            {ids.map(i => side(STAGE_SOLVER_SLOT_LABELS[i], t)).join(t('、', ', '))}
          </option>)}
        </select>
      </label>}
      <button data-xc-control type="button" className="xc-quiet" onClick={example}>{t('试试蓝底实例', 'Try the blue example')}</button>
      <button data-xc-control type="button" className="xc-quiet" disabled={shuffling} onClick={() => random(face, goal, combo)}><Shuffle size={16} />{t('随机', 'Random')}</button>
      <div className="xc-submit">
        <button data-xc-control type="button" className="xc-quiet" onClick={dismiss}>{t('取消', 'Cancel')}</button>
        <button data-xc-control type="submit" className="xc-primary">{!followPairs && addingLine && line.trim() ? t('多做一对', 'Add a pair') : t('开始练习', 'Start lesson')}</button>
      </div>
    </div>
  </form>;
}

export function ScrambleInfo({ lesson, edit, leadIn }: {
  lesson: Pick<Lesson, 'pos' | 'stage'>; edit?: () => void; leadIn?: string;
}) {
  const t = useT();
  const { pos, stage } = lesson;
  const setup = [pos.scramble, pos.orientation, leadIn].filter(Boolean).join(' ');
  const { copiedKey, copy, feedback } = useCopy({ scope: setup });
  function copyButton(value: string, key: string, label: string) {
    const copied = copiedKey === key;
    return <button data-xc-control type="button" className="xc-quiet" onClick={() => void copy(value, key)}>
      {copied ? <Check size={15} /> : <Copy size={15} />}
      {copied ? t('已复制', 'Copied') : feedback?.target === key ? t('复制失败', 'Copy failed') : label}
    </button>;
  }
  const query = new URLSearchParams({ hints: 'true', scramble: pos.scramble, stage: stages[stage], subset: 'BGORWY', bottom: pos.bottom });
  return <details className="xc-note">
    <MoreToggle as="summary">{t('本题打乱与拿法', 'Scramble and orientation')}</MoreToggle>
    <div className="xc-info">
      <p>{t('白色朝上，绿色朝前，按下面的步骤打乱。', 'Start white up, green in front. Apply this scramble.')}</p>
      <code>{pos.scramble}</code>
      {pos.orientation && <p>{t(`打乱后转体 ${pos.orientation}，再按课堂中的方向拧。`, `After scrambling, rotate ${pos.orientation} to match the lesson.`)}</p>}
      {leadIn && <>
        <p>{t('接着做下面这段，停在本题起点。', 'Play these moves next and stop at the start of this question.')}</p>
        <code>{leadIn}</code>
      </>}
      <div className="xc-inline">
        {leadIn !== undefined && pos.scramble !== setup && copyButton(setup, 'setup', t('复制完整准备步骤', 'Copy full setup'))}
        {copyButton(pos.scramble, 'scramble', t('复制打乱', 'Copy scramble'))}
        {edit && <>
          <button data-xc-control type="button" className="xc-quiet" onClick={edit}>{t('编辑打乱', 'Edit scramble')}</button>
          <Link href={`/timer?${query}`} prefetch={false} className="xc-quiet">{t('在计时器中打开', 'Open in timer')}<ExternalLink size={14} /></Link>
        </>}
        {pos.scramble === blueScramble && <Link href="/recon/3078" prefetch={false} className="xc-quiet">{t('看选手复盘', 'View reconstruction')}<ExternalLink size={14} /></Link>}
      </div>
    </div>
  </details>;
}

export function MethodInfo({ lesson }: { lesson: Lesson }) {
  const t = useT();
  return <details className="xc-note">
    <MoreToggle as="summary">{t('怎么选解法', 'How plans are chosen')}</MoreToggle>
    <div className="xc-info">
      {lesson.fixed && <p>{t('这次限定了槽位。最短步数和练习结果都按指定槽位计算。', 'The minimum and practice goal both use your selected slots.')}</p>}
      {lesson.count > 0 ? <p>{t(`这次保留了 ${lesson.count} 条通过复核的不同路线。最短解是 ${lesson.min} 步。每转一个外层算一步，半圈也算一步，起始转体不算。`,
        `${lesson.count} distinct routes passed replay for this scramble. The minimum is ${lesson.min} moves. Each outer turn counts once, including half turns. Initial rotations do not count.`)}</p>
        : <p>{t('例题按要练的技巧编排。短解对照以同一底色、任意目标槽为准，所以有时会换一对。', 'Each exercise illustrates a specific idea. The shortest comparison keeps the same bottom colour but can use different slots.')}</p>}
      <p>{t('选一个带底色的角，用手指遮住一种颜色。剩下两色就指向一个搭档，可能是中层棱，也可能是十字棱。两块已连上时，避开被遮贴纸朝向的面，就能带着它们一起走。', 'Cover one sticker on a bottom-colour corner. The other two colours name its partner, a middle or cross edge. Once joined, avoid the face of the covered sticker to keep them together.')}</p>
      <p>{t('自定义题会从眼前的连接出发，试着保住它做十字，也会尝试在十字里插入配对动作。每条推荐都逐步复核，再和短解比较。搜索范围有限，欢迎试出自己的走法。', 'We try building the cross around a visible connection or adding a pairing move to a cross plan. Each route is replayed and compared with short solutions. The search is bounded. You might find a route you like better.')}</p>
      <p>{t('做十字的同时完成一对叫 XCross。先做完十字再接一对，叫 Cross+1。先后顺序不同，练习时只要达到十字和指定的整槽数量就算成功。', 'An XCross builds a pair along with the cross. Cross+1 finishes the cross before adding the pair. In free practice, either route counts if the cross and the required number of slots are solved.')}</p>
      <div className="xc-inline">
        <a href="https://www.jperm.net/tutorials/3x3/cfop/cross.php" target="_blank" rel="noreferrer">J Perm {t('十字观察', 'Cross inspection')}</a>
        <a href="https://yukirubik333.wordpress.com/2024/11/23/x-cross/" target="_blank" rel="noreferrer">{t('高手的 XCross 实例', 'XCross examples')}</a>
        <a href="https://www.speedsolving.com/wiki/index.php/Keyhole_First_Two_Layers" target="_blank" rel="noreferrer">{t('钥匙孔 F2L', 'Keyhole F2L')}</a>
      </div>
    </div>
  </details>;
}
