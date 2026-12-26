'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Axis } from '@cuberoot/visualcube';
import { FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import CubeOrientationSelect from '@/components/CubeOrientationSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { VisualCube } from '@/components/VisualCube';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { trFor } from '@/i18n/tr';
import { BADGE_FACE_ORDER, CUBE_COLOR_NAMES, CUBE_FILL } from '@/lib/cube-colors';
import { faceShowingColor, orientedFaceColors, visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import {
  ALL_MOVES, applyMoves, FACE_LABELS, FACES, invertMove, invertMoves, SOLVED_STATE, type FaceChar, type MoveId,
} from '@/lib/daily-cube-engine';
import {
  candidateStates, editTurns, narrowStates, progressStates, repairTurns,
  searchProgressStates, verifiedShortcut, type Observation, type TurnEdit,
} from './repair-engine';
import TurnInput, { useTurnInput } from './TurnInput';
import styles from './repair.module.css';

const EXAMPLE = "D2 L U' B2 D R' U F2 B' D2 R U'";
const EXAMPLE_EDIT: TurnEdit = { at: 7, kind: 'replace', move: "F'" };
const REAR_VIEW: [Axis, number][] = [[Axis.Y, 210], [Axis.X, 30]];
type Mode = 'detect' | 'known' | 'manual';
type WithTarget = { target: MoveId[]; orientation: string };
type WithStop = WithTarget & { stop: number };

// Any change to an earlier input can unmount the remaining instructions.
// Keep the physical move count above every mode until the player rolls back.
const Progress = createContext<{ done: number; setDone: (n: number) => void; finish: () => void } | null>(null);

const subscribe = () => () => {};
function Settings({ children, label }: { children: ReactNode; label: string }) {
  const progress = useContext(Progress);
  // The server can show the example before React can accept an edit.
  // Don't let hydration replace a freshly pasted scramble with that example.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return <fieldset disabled={!ready || !!progress?.done} className={styles.settings} aria-label={label}>
    {children}
  </fieldset>;
}

function StateView({ moves, label, scheme, rear, fixed }: {
  moves: MoveId[]; label: string; scheme: string; rear: boolean; fixed?: boolean;
}) {
  return <figure className={styles.figure}>
    <VisualCube local interactive={!rear && !fixed} view="iso" setup={moves.join(' ')} size={128}
      scheme={scheme} viewportRotations={rear ? REAR_VIEW : undefined} alt={label} />
    <figcaption>{label}</figcaption>
  </figure>;
}

function Shortcut({ actual, target, original, choose }: {
  actual: MoveId[]; target: MoveId[]; original: MoveId[]; choose: (moves: MoveId[]) => void;
}) {
  const t = useT();
  const [plan, setPlan] = useState<'idle' | 'loading' | 'failed' | MoveId[]>('idle');
  const relative = applyMoves(SOLVED_STATE, original);
  useEffect(() => {
    if (plan !== 'loading') return;
    let worker: Worker;
    try {
      worker = new Worker(new URL('./shorten.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      setPlan('failed');
      return;
    }
    const timeout = window.setTimeout(() => setPlan('failed'), 8000);
    worker.onerror = () => setPlan('failed');
    worker.onmessage = ({ data }: MessageEvent<unknown>) => {
      setPlan(verifiedShortcut(actual, target, data) ?? 'failed');
    };
    worker.postMessage(relative);
    return () => {
      window.clearTimeout(timeout);
      worker.terminate();
    };
  }, [actual, target, relative, plan]);
  return <div className={styles.actions} aria-live="polite">
    {plan === 'loading' ? <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setPlan('idle')}>
      {t('正在找更短的步骤，点此取消', 'Looking for fewer moves. Cancel')}
    </button> : Array.isArray(plan) ? <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => choose(plan)}>
      {t(`改用 ${plan.length} 步，少转 ${original.length - plan.length} 步`, `Use ${plan.length} moves and save ${original.length - plan.length}`)}
    </button> : <>
      {plan === 'failed' && <span className={styles.hint}>{t('暂时没有更短的方案，仍可按原步骤转。', 'No shorter option found. The original moves still work.')}</span>}
      <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setPlan('loading')}>
        {plan === 'failed' ? t('重试', 'Retry') : t('找更短的补救步骤', 'Find a shorter fix')}
      </button>
    </>}
  </div>;
}

type Recheck = 'undo' | 'reset' | 'expand';

function Continuation({ actual, target, orientation, onRecheck, resume, finding, canExpand, checkedColors, onConfirm, selection }: WithTarget & {
  actual: MoveId[]; onRecheck?: (action: Recheck) => void; resume?: boolean; finding?: string; canExpand?: boolean;
  checkedColors?: ReactNode;
  onConfirm?: () => void;
  selection?: readonly [MoveId[] | null, (next: MoveId[] | null) => void];
}) {
  const t = useT();
  const progress = useContext(Progress);
  const [demoCount, setDemoCount] = useState(0);
  const done = progress?.done ?? demoCount;
  const setDone = progress?.setDone ?? setDemoCount;
  const [view, setView] = useState<'front' | 'rear'>('front');
  const [returning, setReturning] = useState<'recheck' | 'review' | null>(null);
  const localSelection = useState<MoveId[] | null>(null);
  const [shortcut, setShortcut] = selection ?? localSelection;
  const original = resume ? target.slice(actual.length) : repairTurns(actual, target);
  const turns = shortcut ?? original;
  const completed = turns.slice(0, done);
  const undo = progress && done ? invertMove(turns[done - 1]) : null;
  const remaining = turns.slice(done).join(' ');
  const { copy, copied, feedback } = useCopy({ scope: remaining });
  const scheme = visualCubeSchemeForOrientation(orientation);
  if (progress && returning && done) {
    return <section className={styles.result}>
      <p role="status">{onRecheck ? t('请拿回打乱开始时的朝向，按下列顺序退回选色时的状态。这里只撤回你标记为已转的步骤。',
        'Use the starting orientation. Undo the moves marked as done in this order to return to the state you checked.')
        : t('拿回打乱开始时的朝向，按顺序撤回已标记的步骤，再修改起始信息。',
          'Use the starting orientation. Undo the marked moves in order before changing the starting information.')}</p>
      <p className={styles.route}>{invertMoves(completed).join(' ')}</p>
      <div className={styles.actions}>
        <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => setReturning(null)}>
          {t('继续核对', 'Keep checking')}
        </button>
        <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={() => {
          setDone(0);
          setView('front');
          if (returning === 'review') setReturning(null);
        }}>
          {onRecheck ? t('已退回选色时的状态', 'Back at the checked state') : t('已退回补救前', 'Back at the starting state')}
        </button>
      </div>
    </section>;
  }
  if (onRecheck && returning === 'recheck') {
    return <section className={styles.result}>
      <p role="status">{t('请确认魔方已回到选色时的状态和朝向。', 'Check that the cube is back in the state and orientation you used to pick colors.')}</p>
      {checkedColors}
      <div className={styles.actions}>
        {canExpand && <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={() => onRecheck('expand')}>
          {t('沿用选色，排查一次失误', 'Keep colors and check for one mistake')}
        </button>}
        <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => onRecheck('undo')}>
          {t('撤销上次选色', 'Undo last color')}
        </button>
        <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => onRecheck('reset')}>
          {t('重新选色', 'Check colors again')}
        </button>
        <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setReturning(null)}>
          {t('取消', 'Cancel')}
        </button>
      </div>
    </section>;
  }
  return <section className={styles.result}>
    {!done && finding && <p className={styles.finding}>{finding}</p>}
    <div className={styles.line}>
      <h3 aria-live="polite">{remaining
        ? t(`还要转 ${turns.length - done} 步`, `${turns.length - done} ${turns.length - done === 1 ? 'move' : 'moves'} left`)
        : !onRecheck ? t('已与目标打乱一致', 'Matches the target scramble')
          : done ? t('已走完建议步骤，请核对实物六面', 'Suggested moves complete. Check all six faces.')
            : t('推测已匹配，请核对实物六面', 'Possible match. Check all six faces.')}</h3>
      {remaining && <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={() => void copy(remaining)}>
        {copied ? t('已复制', 'Copied') : t('复制剩余步骤', 'Copy remaining moves')}
      </button>}
    </div>
    {feedback && !feedback.copied && <p className={styles.error} role="alert">
      {t('复制失败，请手动选择步骤。', 'Copy failed. Select the moves manually.')}
    </p>}
    {!resume && !done && original.length > 21 && (shortcut ? <div className={styles.actions}>
      <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setShortcut(null)}>
        {t(`换回原来的 ${original.length} 步`, `Restore the original ${original.length} moves`)}
      </button>
    </div> : <Shortcut actual={actual} target={target} original={original} choose={setShortcut} />)}
    {turns.length > 0 && <p className={styles.route}>
      {turns.map((turn, i) => <span key={i} className={i < done ? styles.done : i === done ? styles.current : undefined}>
        {turn}{' '}
      </span>)}
    </p>}
    {(remaining || onRecheck) && <div className={styles.actions}>
      {remaining && <LiquidGlassChips<'front' | 'rear'> value={view} onChange={setView} ariaLabel={t('核对视角', 'Comparison view')}
        items={[
          { value: 'front', label: t('上前右', 'Top, front, right') },
          { value: 'rear', label: t('下后左', 'Bottom, back, left') },
        ]} />}
      {!done && onConfirm && <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={onConfirm}>
        {t('再看一格', 'Check one more sticker')}
      </button>}
      {!done && canExpand && onRecheck && <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={() => onRecheck('expand')}>
        {t('怀疑转错，排查一次失误', 'Check for a wrong turn')}
      </button>}
      {onRecheck && <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={() => setReturning('recheck')}>
        {t('实物不符，重新核对', 'Cube differs? Recheck')}
      </button>}
      {!!done && progress && !onRecheck && remaining && <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={() => setReturning('review')}>
        {t('退回并修改', 'Undo and edit')}
      </button>}
    </div>}
    {remaining ? <div key="compare" className={styles.figures}>
      <StateView scheme={scheme} rear={view === 'rear'} moves={[...actual, ...completed]}
        label={onRecheck ? t('推测状态', 'Estimated state') : done
          ? t(`转完第 ${done} 步`, `After move ${done}`) : t('当前状态', 'Current state')} />
      <StateView scheme={scheme} rear={view === 'rear'} moves={target} label={t('目标打乱', 'Target scramble')} />
    </div> : <div key="target" className={styles.figures} role="group" aria-label={t('目标打乱的六个面', 'All six faces of the target scramble')}>
      <StateView fixed scheme={scheme} rear={false} moves={target} label={t('上前右', 'Top, front, right')} />
      <StateView fixed scheme={scheme} rear moves={target} label={t('下后左', 'Bottom, back, left')} />
    </div>}
    {(remaining ? view === 'rear' : !!undo) && <p className={styles.reminder}>
      {t('转动前，先拿回打乱开始时的朝向。', 'Return to the starting orientation before turning.')}
    </p>}
    {turns.length > 0 && <div className={styles.actions}>
      <button type="button" className={`${styles.buttonControl} btn-secondary`} disabled={!done} onClick={e => { if (e.detail <= 1) setDone(done - 1); }}>
        {undo ? t(`上一步（转 ${undo} 退回）`, `Previous (undo with ${undo})`) : t('上一步', 'Previous')}
      </button>
      {remaining
        ? <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={e => { if (e.detail <= 1) setDone(done + 1); }}>
          {t(`已转 ${turns[done]}`, `Done ${turns[done]}`)}
        </button>
        : <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={e => {
          if (e.detail <= 1) { if (progress) setReturning('review'); else setDone(0); }
        }}>
          {t('从头核对', 'Review again')}
        </button>}
      {!remaining && progress && <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={e => { if (e.detail <= 1) progress.finish(); }}>
        {t('完成，换打乱', 'Finish and change scramble')}
      </button>}
    </div>}
  </section>;
}

function ColorCheck({ target, stop, orientation, demo, zh }: WithStop & { demo: boolean; zh: boolean }) {
  const t = useT();
  const tr = trFor(zh ? 'zh' : 'en');
  const [history, setHistory] = useState<Observation[][]>([[]]);
  const answers = history[history.length - 1];
  const [editing, setEditing] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  // Checking another sticker unmounts the instructions. Keep the chosen
  // route only for the exact cube state it was verified against.
  const [shorter, setShorter] = useState<{ state: string; moves: MoveId[] } | null>(null);
  const palette = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editing === null && !confirming) return;
    const area = palette.current;
    if (!area) return;
    const swatch = area.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? area.querySelector('button');
    swatch?.focus({ preventScroll: true });
    area.closest('[data-color-check]')?.scrollIntoView({ block: 'nearest' });
  }, [editing, confirming]);
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState<(Awaited<ReturnType<typeof searchProgressStates>> & { answers: Observation[] }) | null>(null);
  const prefix = useMemo(() => target.slice(0, stop), [target, stop]);
  const resume = stop === 0;
  const canExpand = resume && !demo && !expanded;
  const candidates = useMemo(() => resume ? progressStates(target) : candidateStates(prefix), [prefix, resume, target]);
  // Appending colors can only narrow a complete result. Undoing an earlier
  // answer or adding a clue to a sample requires checking every stop again.
  const cached = expanded && search && search.answers.every((answer, i) => answers[i] === answer)
    && (!search.partial || search.answers.length === answers.length) ? search : null;
  const sample = demo
    ? applyMoves(SOLVED_STATE, resume ? target.slice(0, Math.floor(target.length / 2))
      : stop > EXAMPLE_EDIT.at ? editTurns(prefix, EXAMPLE_EDIT) : prefix)
    : null;
  const missedSample = sample && answers.find(answer => sample[answer.index] !== answer.face);
  const narrowed = narrowStates(missedSample ? [] : expanded ? cached?.candidates ?? [] : candidates, answers);
  const { remaining } = narrowed;
  // A contradiction or optional extra check needs earlier exclusions too.
  // Filtering only the cached subset would always suspect the newest answer.
  const busy = expanded && (!cached || (remaining.length <= 1 && cached.answers.length < answers.length));
  useEffect(() => {
    if (!busy) return;
    const controller = new AbortController();
    void searchProgressStates(target, answers, controller.signal).then(result => {
      if (!controller.signal.aborted) setSearch({ ...result, answers });
    });
    return () => controller.abort();
  }, [answers, target, busy]);
  function recheck(action: Recheck) {
    setEditing(null);
    setConfirming(false);
    if (action === 'expand') setExpanded(true);
    if (action === 'undo') setHistory(history.slice(0, -1));
    if (action === 'reset') {
      setHistory([[]]);
      setExpanded(false);
      setSearch(null);
      setShorter(null);
    }
  }
  const extra = expanded ? cached?.check ?? -1 : narrowed.check;
  const locating = confirming && remaining.length === 0;
  const index = editing !== null ? answers[editing].index : confirming ? extra : narrowed.index;
  function choose(face: FaceChar) {
    setConfirming(false);
    if (editing === null) {
      setHistory([...history, [...answers, { index, face }]]);
    } else {
      if (answers[editing].face !== face) {
        setHistory([...history, answers.map((a, i) => i === editing ? { index, face } : a)]);
      }
      setEditing(null);
    }
  }
  const match = editing === null && !confirming && !busy && !cached?.partial && remaining.length === 1 ? remaining[0] : null;
  function finding({ actual, edit }: NonNullable<typeof match>) {
    if (resume) {
      if (edit) return t('可能发生过一次失误，无法确定原本停在哪一步。', 'A single mistake could explain these colors. The original stopping point is uncertain.');
      if (actual.length === target.length) return t('所选颜色与最后一步一致。', 'These colors match the final step.');
      return t(`可以从第 ${actual.length + 1} 步 ${target[actual.length]} 继续。`,
        `Continue with move ${actual.length + 1} (${target[actual.length]}).`);
    }
    if (!edit) return t('所选颜色与正确进度一致。', 'These colors match the expected state.');
    const { at, kind, move } = edit;
    if (kind === 'skip') return t(`可能漏了第 ${at + 1} 步 ${prefix[at]}。`, `You may have skipped move ${at + 1} (${prefix[at]}).`);
    if (kind === 'extra') return at
      ? t(`可能在第 ${at} 步后多转了 ${move}。`, `You may have added ${move} after move ${at}.`)
      : t(`可能在开头多转了 ${move}。`, `You may have started with an extra ${move}.`);
    if (kind === 'swap') return t(`可能把第 ${at + 1}、${at + 2} 步的顺序弄反了。`, `You may have swapped moves ${at + 1} and ${at + 2}.`);
    return t(`第 ${at + 1} 步的 ${prefix[at]} 可能转成了 ${move}。`, `You may have turned ${move} instead of ${prefix[at]} at move ${at + 1}.`);
  }
  // The candidate engine always uses face identities. Only the physical
  // colors and the inverse lookup for a tapped swatch depend on the grip.
  const shown = orientedFaceColors(orientation);
  const colors = [...SOLVED_STATE].map((center, i) => {
    const face = sample?.[i] ?? (i % 9 === 4 ? center : answers.find(a => a.index === i)?.face);
    return face ? CUBE_FILL[shown[face as FaceChar]] : FM_FIXED_COLOR[FM_IGNORED]!;
  });
  const side = FACES[Math.floor(index / 9)];
  const center = side && tr(CUBE_COLOR_NAMES[shown[side]]);
  const row = Math.floor((index % 9) / 3) + 1;
  const column = index % 3 + 1;
  const location = side && t(`${tr(FACE_LABELS[side])}（${center}色中心）第 ${row} 行第 ${column} 列`,
    `${tr(FACE_LABELS[side])} (${center} center), row ${row}, column ${column}`);
  const review = missedSample ? [missedSample.index] : expanded ? cached?.recheck ?? [] : narrowed.recheck;
  const priority = answers.flatMap((a, i) => review.includes(a.index) ? [i + 1] : []);
  const suggest = !remaining.length && priority.length > 0 && priority.length < answers.length;
  const checkedColors = answers.length > 0 && <div className={styles.review} role="group" aria-label={t('已选颜色', 'Checked colors')}>
    <span className={styles.hint}>{t('点选可修改', 'Select to edit')}</span>
    {answers.map(({ face, index: at }, i) => {
      const color = shown[face];
      const label = tr(CUBE_COLOR_NAMES[color]);
      const slot = FACES[Math.floor(at / 9)] + String(at % 9 + 1);
      return <button className={styles.buttonControl} key={at} type="button" aria-pressed={editing === i}
        data-review={suggest && editing === null && priority.includes(i + 1)}
        aria-label={t(`修改第 ${i+1} 格，${slot}，${label}`, `Edit sticker ${i+1}, ${slot}, ${label}`)}
        onClick={() => { setConfirming(false); setEditing(editing === i ? null : i); }}>
        <span>{i+1}</span><i aria-hidden style={{ backgroundColor: CUBE_FILL[color] }} />
        {label}
      </button>;
    })}
  </div>;

  return <div className={styles.flow}>
    <p className={styles.hint}>
      {!demo && !expanded && t('从复原状态开始打乱。', 'Start from a solved cube. ')}
      {resume && !expanded ? t('假设前面都转对了。按颜色找回进度，相同状态从最后一次出现的位置继续。',
        'Assume the moves so far were correct. Find your place by color, resuming at the last match if a state repeats.')
        : expanded ? t('沿用已选颜色，检查每一步。允许一次转错、漏转、多转或相邻两步颠倒。',
          'Using your colors to check every stopping point with up to one wrong, missed or extra move, or an adjacent swap.')
        : t('最多一处失误，支持转错、漏转、多转或相邻两步颠倒。',
          'Checks for one wrong, missed or extra turn, or two adjacent moves in reverse order.')}
    </p>
    <div className={styles.line}>
      <p className={styles.hint} aria-live="polite">
        {busy ? t('正在核对各步的颜色…', 'Checking colors at each step…')
          : cached?.partial ? t('可能的状态较多，请再看一格。', 'Many states still fit. Check another sticker.')
          : t(`剩余 ${remaining.length} 种可能的状态`, `${remaining.length} possible ${remaining.length === 1 ? 'state' : 'states'} left`)}
      </p>
      {busy ? <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setExpanded(false)}>
        {t('取消排查', 'Cancel search')}
      </button> : confirming ? <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setConfirming(false)}>
        {locating ? t('取消核对', 'Cancel check') : t('返回建议步骤', 'Back to suggested moves')}
      </button> : editing !== null ? <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => setEditing(null)}>
        {t('取消修改', 'Cancel edit')}
      </button> : answers.length > 0 && (!match || demo) && <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => recheck('undo')}>
        {t('撤销上次选色', 'Undo last color')}
      </button>}
    </div>
    {index >= 0 && !busy && <div className={styles.check} data-color-check>
      <VisualCube local view="iso" size={202} stickerColors={colors} outlinedFacelets={[index]}
        viewportRotations={index < 27 ? undefined : REAR_VIEW} alt={location} />
      <div className={styles.question}>
        <h3>{locating ? t('这格能帮你区分哪一格可能点错了', 'Use this sticker to find which color to recheck')
          : confirming ? t('再看一格，检查之前有没有点错', 'Check a new sticker for a possible mistap')
          : editing !== null ? t(`重新核对第 ${editing+1} 格`, `Recheck sticker ${editing+1}`)
          : demo ? t('示例图中，框里是什么颜色？', 'What color is outlined in the example?')
          : t('你手上这格是什么颜色？', 'What color is this sticker on your cube?')}</h3>
        <p className={styles.hint} aria-live="polite">{location}</p>
        {!demo && <p className={styles.hint}>{index < 27
          ? t('按实物选色，灰色格子尚未核对。', 'Use the real cube. Gray stickers are unchecked.')
          : t('图中显示下、后、左面，按实物选色。', 'The view shows down, back and left. Check the real cube.')}</p>}
        <div className={styles.colors} ref={palette}>
          {BADGE_FACE_ORDER.map(color => <button className={styles.buttonControl} type="button" key={color}
            aria-pressed={editing === null ? undefined : shown[answers[editing].face] === color}
            onClick={() => choose(faceShowingColor(shown, color))}>
            <span aria-hidden style={{ backgroundColor: CUBE_FILL[color] }} />
            {tr(CUBE_COLOR_NAMES[color])}
          </button>)}
        </div>
      </div>
    </div>}
    {!busy && (!match || demo) && checkedColors}
    {!busy && !remaining.length && editing === null && !confirming && <p role="alert" className={styles.error}>
      {missedSample ? t('与示例图中的颜色不符，请重新核对。', 'That color differs from the example. Check it again.')
        : suggest ? t(
          `颜色对不上。如果只选错一格，按当前条件先核对第 ${priority.join('、')} 格。`,
          `No match. If one color is wrong, check ${priority.length === 1 ? 'sticker' : 'stickers'} ${priority.join(', ')} first.`)
        : canExpand ? t('没有一步与选色对应。请检查朝向和选色，或继续排查是否转错。', 'No step matches these colors. Check the orientation and colors or look for a mistake.')
        : expanded ? t('找不到符合的状态。请核对朝向和选色。错了多处时，可改用实际转动序列。',
          'No state matches. Check the orientation and colors. For multiple mistakes, enter your actual moves.')
        : t('没有符合的状态。请核对朝向、停下的位置和选色。错了多处时，可改用实际转动序列。',
        'No match. Check the orientation, stopping point and colors. For multiple mistakes, enter your actual moves.')}
    </p>}
    {!busy && !demo && !remaining.length && editing === null && !confirming && (canExpand || extra >= 0) &&
    <div className={styles.actions}>
      {extra >= 0 && <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => setConfirming(true)}>
        {t('再看一格找错色', 'Find the mistap with one more sticker')}
      </button>}
      {canExpand && <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={() => recheck('expand')}>
        {t('沿用选色，排查一次失误', 'Keep colors and check for one mistake')}
      </button>}
    </div>}
    {match && <Continuation key={`${match.state}-${answers.length}-${expanded}`} actual={match.actual} target={target}
      selection={[shorter?.state === match.state ? shorter.moves : null,
        moves => setShorter(moves ? { state: match.state, moves } : null)]}
      orientation={orientation} resume={resume && !match.edit} canExpand={canExpand} onRecheck={demo ? undefined : recheck}
      checkedColors={checkedColors}
      onConfirm={!demo && extra >= 0 ? () => setConfirming(true) : undefined}
      finding={finding(match) + (demo ? t('先对照当前状态再转。', ' Check the current state before turning.')
        : t('根据选色推测，请先核对实物六面再转。', ' This estimate uses your colors. Check all six faces before turning.'))}
    />}
  </div>;
}

function KnownError({ target, stop, orientation }: WithStop) {
  const t = useT();
  const [choice, setKind] = useState<TurnEdit['kind']>('replace');
  const kind = choice === 'swap' && stop < 2 ? 'replace' : choice;
  const [selected, setSelected] = useState<number | null>(null);
  const [turn, setTurn] = useState<MoveId | null>(null);
  const prefix = target.slice(0, stop);
  // A highlighted step is a position, not evidence of what was turned.
  // Keep a valid choice on reselect, but never guess a replacement move.
  const first = kind === 'extra' ? -1 : 0;
  const last = kind === 'swap' ? stop - 2 : stop - 1;
  const at = first === last ? first : selected !== null && selected >= first && selected <= last ? selected : null;
  const needsTurn = kind === 'replace' || kind === 'extra';
  const move = at === null ? null : needsTurn ? (kind === 'replace' && turn === prefix[at] ? null : turn) : prefix[at];
  const actual = at !== null && move ? editTurns(prefix, { kind, at: kind === 'extra' ? at + 1 : at, move }) : null;
  return <div className={styles.flow}>
    <Settings label={t('错步信息', 'Mistake details')}>
      <LiquidGlassChips<TurnEdit['kind']> value={kind} ariaLabel={t('失误类型', 'Mistake type')}
        items={[
          { value: 'replace', label: t('转错', 'Wrong') },
          { value: 'skip', label: t('漏转', 'Missed') },
          { value: 'extra', label: t('多转', 'Extra') },
          { value: 'swap', label: t('颠倒', 'Swapped'), disabled: stop < 2 },
        ]} onChange={value => { if (value !== kind) { setKind(value); setTurn(null); } }} />
      <div>
        <p className={styles.hint}>
          {kind === 'extra' ? t('在哪一步后多转了？', 'After which move did you add a turn?')
            : kind === 'swap' ? t('点选顺序颠倒的第一步', 'Select the first of the two swapped moves')
            : kind === 'skip' ? t('点选漏转的那一步', 'Select the move you missed')
            : t('点选转错的那一步', 'Select the move you got wrong')}
        </p>
        <div className={styles.moves}>
          {kind === 'extra' && <button className={styles.buttonControl} type="button" aria-pressed={at === -1} onClick={() => setSelected(-1)}>
            {t('开头', 'Start')}
          </button>}
          {prefix.map((item, i) => <button className={styles.buttonControl} key={i} type="button"
            aria-label={t(`第 ${i + 1} 步 ${item}`, `Move ${i + 1} ${item}`)}
            aria-pressed={i === at || (kind === 'swap' && at !== null && i === at + 1)}
            disabled={kind === 'swap' && i === stop - 1}
            onClick={() => setSelected(i)}>
            <small>{i + 1}</small>{item}
          </button>)}
        </div>
      </div>
      {at !== null && needsTurn && <label className={styles.select}>
        {kind === 'replace' ? t(`${prefix[at]} 转成了`, `Instead of ${prefix[at]}, I did`) : t('多转了', 'Extra turn')}
        <select className={styles.selectControl} value={move ?? ''} onChange={event => setTurn(event.target.value as MoveId)}>
          <option disabled value="">{t('请选择实际动作', 'Select your turn')}</option>
          {ALL_MOVES.filter(item => kind === 'extra' || item !== prefix[at]).map(item => <option key={item}>{item}</option>)}
        </select>
      </label>}
    </Settings>
    {actual && <Continuation key={actual.join(' ')} actual={actual} target={target} orientation={orientation} />}
  </div>;
}

function Manual({ target, field, orientation }: WithTarget & { field: ReturnType<typeof useTurnInput> }) {
  const t = useT();
  const actual = field.parsed;
  return <>
    <Settings label={t('实际转动', 'Actual moves')}>
      <TurnInput label={t('从复原状态开始，实际转了哪些步？', 'What did you actually turn from solved?')}
        field={field} actual />
      {!field.value && <div>
        <button type="button" className={`${styles.buttonControl} ${styles.link}`} onClick={() => field.replace(target.join(' '))}>
          {t('先填入目标打乱，再修改错步', 'Start from the target and edit your mistakes')}
        </button>
      </div>}
    </Settings>
    {Array.isArray(actual) && actual.length > 0 &&
      <Continuation key={actual.join(' ')} target={target} actual={actual} orientation={orientation} />}
  </>;
}

function Guide({ target, demo, mode, zh, orientation, setOrientation }: WithTarget & {
  demo: boolean; mode: Mode; zh: boolean; setOrientation: (value: string) => void;
}) {
  const t = useT();
  const tr = trFor(zh ? 'zh' : 'en');
  const [selectedStop, setStop] = useState(target.length);
  const stop = mode === 'known' && !selectedStop ? target.length : selectedStop;
  const manual = useTurnInput();
  const shown = orientedFaceColors(orientation);
  const up = tr(CUBE_COLOR_NAMES[shown.U]);
  const front = tr(CUBE_COLOR_NAMES[shown.F]);
  return <>
    <Settings label={t('打乱进度与朝向', 'Scramble progress and orientation')}>
      <div className={styles.line}>
        {mode !== 'manual' && <label className={styles.select}>
          {t('打乱读到哪一步？', 'How far did you get?')}
          <select className={styles.selectControl} value={stop} onChange={event => setStop(Number(event.target.value))}>
            {mode === 'detect' && <option value={0}>{t('忘了到哪一步', 'I lost my place')}</option>}
            {target.map((move, i) => <option value={i + 1} key={i}>
              {i === target.length - 1 ? t(`全部 ${i + 1} 步`, `All ${i + 1} ${i === 0 ? 'move' : 'moves'}`) : t(`第 ${i + 1} 步 ${move}`, `Move ${i + 1} (${move})`)}
            </option>)}
          </select>
        </label>}
        {demo ? <span className={styles.hint}>{t('从复原状态开始，白顶绿前', 'Start solved, white up and green front')}</span>
          : <div className={styles.select}>
            <span>{t('打乱开始时的朝向', 'Starting orientation')}</span>
            <CubeOrientationSelect value={orientation} onChange={setOrientation}
              ariaLabel={t('打乱开始时的朝向', 'Starting orientation')} />
            <span className={styles.hint} aria-live="polite">
              {t(`${up}顶${front}前`, `${up} up, ${front} front`)}
            </span>
          </div>}
      </div>
    </Settings>
    {mode === 'manual'
      ? <Manual target={target} field={manual} orientation={orientation} />
      : mode === 'known'
      ? <KnownError target={target} stop={stop} orientation={orientation} />
      : <ColorCheck key={`${demo}-${stop}-${orientation}`} target={target} stop={stop} demo={demo} zh={zh} orientation={orientation} />}
  </>;
}

export default function Repair({ initialScramble, zh }: { zh: boolean; initialScramble?: string }) {
  const t = useT();
  const input = useTurnInput(initialScramble || EXAMPLE);
  const [demo, setDemo] = useState(!initialScramble);
  const [mode, setMode] = useState<Mode>('detect');
  const [orientation, setOrientation] = useState('');
  const [done, setDone] = useState(0);
  const target = input.parsed;
  function finish() {
    setDone(0);
    input.replace('');
  }
  return <Progress.Provider value={demo ? null : { done, setDone, finish }}><div className={styles.repair}>
    {done > 0 && <p className={styles.hint} role="status">{t(
      `已标记转动 ${done} 步。退回补救前才能修改起始信息，也可以完成后换打乱。`,
      `${done} ${done === 1 ? 'move' : 'moves'} marked. Undo before editing the setup, or finish and change the scramble.`)}</p>}
    <Settings label={t('补救方式与目标', 'Repair method and target')}>
      <div className={styles.line}>
        <LiquidGlassChips<Mode> value={mode} onChange={setMode} ariaLabel={t('补救方式', 'Repair method')}
          items={[
            { value: 'detect', label: t('看颜色找错', 'By color') },
            { value: 'known', label: t('记得错步', 'Known error') },
            { value: 'manual', label: t('实际转动', 'Enter moves') },
          ]} />
        {demo ? <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={() => setDemo(false)}>
          {t('改用实物', 'Use my cube')}
        </button> : <button className={`${styles.buttonControl} ${styles.link}`} type="button" onClick={() => {
          setDemo(true); input.replace(EXAMPLE); setMode('detect');
        }}>{t('试试示例', 'Try example')}</button>}
      </div>
      <TurnInput field={input} demo={demo} onEdit={() => setDemo(false)}
        label={demo ? t('示例打乱，粘贴你的打乱即可替换', 'Example scramble, paste yours to replace')
          : t('目标打乱', 'Target scramble')} />
    </Settings>
    {Array.isArray(target) && target.length > 0 &&
      <Guide key={target.join(' ')} mode={mode} target={target} demo={demo} zh={zh}
        orientation={demo ? '' : orientation} setOrientation={setOrientation} />}
  </div></Progress.Provider>;
}
