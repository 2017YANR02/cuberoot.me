'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Box, Check, Eye, EyeOff, Hand, ListRestart, Pencil, Play, Repeat, Square } from '@app-foundation/icons/lucide';
import oll from '@cuberoot/shared/data/oll.json';
import BoolToggle from '@/components/BoolToggle';
import CubeOrientationSelect from '@/components/CubeOrientationSelect';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { ollAnswer } from '@/lib/scramble-generator';
import { bounds, MAX_LENGTH, MAX_MOVES, phrase, toText } from '@/lib/echo-phrase';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { orientedFaceColors } from '@/lib/cube-orientation';
import { useT } from '@/hooks/useT';
import { trFor, useLang } from '@/i18n/tr';
import { getLblAlgGroups, getLblPracticeSegments } from '../../tutorial/lbl/alg-cues';
import { J_ALG, LEFT, LEFT_SUNE, RIGHT, RIGHT_SUNE } from '../../tutorial/lbl/content';
import { inputTime } from '../inputTime';
import { practiceStore } from '../practiceStore';
import Rehearsal from './Rehearsal';
import Recent from './Recent';
import { usePlayback } from './usePlayback';
import { canMatch, LOOKBACK, recordedRhythm } from './recordedRhythm';
import { compareTaps, defaultGaps, DEFAULT_GRIP, EVEN, fromTaps, miss, pauseCuts, PRACTICE_LIMIT,
  previousSheets, singleSheet, switchSheet, validSheet, type Practice, type Sheet } from './phrase';
import c from '../controls.module.css';
import s from './Echo.module.css';

const sample = phrase(oll['OLL 27'].alg)!;
const initial: Sheet = { ...sample, gaps: defaultGaps(sample.moves.length), hidden: [] };
const useSheet = practiceStore<Practice>('echo', initial, validSheet);
const presets = Object.entries(oll);
const beginner = [RIGHT, LEFT, RIGHT_SUNE, LEFT_SUNE, J_ALG].map(alg => {
  const groups = getLblAlgGroups(alg === J_ALG ? 'corner-position' : '', alg);
  const cues = groups.flat();
  const name = getLblPracticeSegments(cues)[0]?.name;
  const text = groups.length === 1 ? alg : groups.map(g => g.map(m => m.notation).join(' ')).join(' | ');
  return { text, name, cues, moves: cues.map(m => m.notation) };
});

function Edit({ sheet, recent, imported, incoming, incomingGrip, apply, cancel, sound, speed }: {
  recent: Sheet[];
  sheet: Sheet; imported?: keyof typeof oll; incoming: string; incomingGrip: string; apply: (s: Sheet) => void; cancel: () => void;
  sound: boolean; speed: number;
}) {
  const t = useT();
  const translate = trFor(useLang());
  const [text, updateText] = useState(() => incoming || toText(sheet));
  const [lookup, setLookup] = useState<{ result: 'pending' | Awaited<ReturnType<typeof recordedRhythm>> } | null>(null);
  const [orientation, setOrientation] = useState(incoming ? incomingGrip : sheet.orientation ?? DEFAULT_GRIP);
  const colors = orientedFaceColors(orientation);
  const up = translate(CUBE_COLOR_NAMES[colors.U]), front = translate(CUBE_COLOR_NAMES[colors.F]);
  const [base, setBase] = useState(sheet);
  const conflict = base !== sheet;
  const [size, setSize] = useState(!incoming && sheet.cuts.length === 1 && sheet.moves.length > 4 ? MAX_MOVES : 4);
  const parsed = phrase(text, size);
  const match = parsed && [sheet, ...recent].find(item => item.moves.join(' ') === parsed.moves.join(' '));
  const rhythm = lookup && typeof lookup.result === 'object' ? lookup.result : null;
  const timings = rhythm?.gaps ?? match?.gaps;
  const suggested = !conflict && timings ? pauseCuts(timings) : null;
  function setText(next: string) {
    if (lookup && phrase(next)?.moves.join(' ') !== parsed?.moves.join(' ')) setLookup(null);
    updateText(next);
  }
  async function findRhythm() {
    if (!parsed) return;
    const request = { result: 'pending' } as const;
    setLookup(request);
    const result = await recordedRhythm(parsed.moves);
    setLookup(current => current === request ? { result } : current);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!parsed || conflict || lookup?.result === 'pending') return;
    const gaps = timings ?? defaultGaps(parsed.moves.length);
    const hidden = match && parsed.cuts.join() === match.cuts.join() ? match.hidden : [];
    apply({ ...parsed, gaps, hidden, orientation });
  }
  return <form className={c.stack} onSubmit={submit}>
    <div className={c.row}>
      <h2 className={c.title}>{imported ? t(`从 ${imported} 开始`, `Start with ${imported}`) : t('编辑公式', 'Edit algorithm')}</h2>
      <select value="" aria-label={t('选择练习公式', 'Choose a practice algorithm')} className={s.select}
        onChange={e => {
          const lesson = beginner.find(item => item.text === e.target.value);
          if (lesson) { setText(lesson.text); setSize(lesson.moves.length === 4 ? 2 : 4); }
          else { setText(oll[e.target.value as keyof typeof oll].alg); setSize(4); }
        }}>
        <option value="" disabled>{t('选一条公式', 'Choose an algorithm')}</option>
        <optgroup label={t('层先法口诀', 'Beginner cues')}>
          {beginner.map(({ text, name }) => <option key={text} value={text}>{name ? translate(name) : text}</option>)}
        </optgroup>
        <optgroup label="OLL">
          {presets.map(([name, alg]) => <option key={name} value={name}>{name} {alg.name}</option>)}
        </optgroup>
      </select>
    </div>
    {incoming && <p className={c.hint}>{t('开始练习时才会替换当前公式。取消可回到原来的练习。', 'Your saved exercise stays intact until you start. Cancel to return to it.')}</p>}
    {imported && text === incoming && incoming !== oll[imported].alg && <p className={c.hint}>
      {t(`按原题的角度，先做 ${incoming.split(' ')[0]}，已计入第一步。`,
        `For the original view, start with ${incoming.split(' ')[0]}. This turn is included.`)}
    </p>}
    <label className={c.field}>{t('三阶公式', '3x3 algorithm')}
      <textarea rows={3} className={c.input} autoCapitalize="off" autoComplete="off" spellCheck={false}
        onChange={e => setText(e.target.value)} value={text} aria-invalid={!parsed} />
    </label>
    <p className={c.hint}>{t("用 | 划分节奏，如 R U R' U | R U2 R'。也可以写 (R U R' U')2。", "Use | to split chunks, e.g. R U R' U | R U2 R'. You can also write (R U R' U')2.")}</p>
    {match && match !== sheet && !conflict && !rhythm && <div className={c.actions}>
      <span className={c.hint}>
        {t('练过这条，已沿用上次的节奏。分段相同时也保留遮挡进度。', 'Using your previous rhythm. Matching chunks also keep their hidden moves.')}
      </span>
      {parsed && parsed.cuts.join() !== match.cuts.join() && <button type="button" className={c.quiet}
        onClick={() => { setText(toText(match)); setSize(MAX_MOVES); }}>
        {t('用上次的分段', 'Use previous chunks')}
      </button>}
    </div>}
    <div className={c.actions}>
      <div className={s.option}>
        <span>{t('起手朝向', 'Starting grip')}</span>
        <CubeOrientationSelect value={orientation} onChange={setOrientation} ariaLabel={t('起手朝向', 'Starting grip')} />
        <span className={c.hint} aria-live="polite">{t(`${up}顶${front}前`, `${up} up, ${front} front`)}</span>
      </div>
      <label className={s.option}>{t('自动分段', 'Auto split')}
        <select className={s.select} value={text.includes('|') ? 0 : size} onChange={e => {
          setText(text.replaceAll('|', ' ')); setSize(Number(e.target.value));
        }}>
          {text.includes('|') && <option disabled value={0}>{t('手动分段', 'Manual')}</option>}
          {[2,3,4,5,6,8].map(n => <option key={n} value={n}>{t(`每段 ${n} 步`, `${n} moves`)}</option>)}
          <option value={MAX_MOVES}>{t('整条一段', 'One chunk')}</option>
        </select>
      </label>
      {parsed && <span className={c.hint}>{t(`${parsed.moves.length} 步，${parsed.cuts.length} 段`, `${parsed.moves.length} moves, ${parsed.cuts.length} chunks`)}</span>}
      {parsed && suggested && suggested.join() !== parsed.cuts.join() && <button type="button" className={c.quiet}
        onClick={() => setText(toText({ moves: parsed.moves, cuts: suggested }))}>
        {t(`按我的停顿分成 ${suggested.length} 段`, `Split at my pauses into ${suggested.length} chunks`)}
      </button>}
    </div>
    {suggested && suggested.join() === parsed?.cuts.join() && <p className={c.hint} role="status">
      {t(`分段与录入的停顿吻合。第 ${suggested.slice(1).join('、')} 步后间隔较长，可继续调整。`,
        `This split follows your longer pauses after ${suggested.length === 2 ? 'move' : 'moves'} ${suggested.slice(1).join(', ')}. Adjust it as needed.`)}
    </p>}
    {parsed && canMatch(parsed.moves) && <div className={c.section}>
      <div className={c.actions}>
        {rhythm ? <Preview key={parsed.cuts.join()} sheet={{ ...parsed, gaps: rhythm.gaps, hidden: [] }}
          speed={speed} sound={sound} discard={() => setLookup(null)} />
          : <button type="button" className={c.quiet} onClick={findRhythm} disabled={lookup?.result === 'pending' || conflict}>
          {lookup?.result === 'pending' ? t('正在查找', 'Looking up') : t('从本机计时记录找节奏', 'Find rhythm in local solves')}
        </button>}
        {!rhythm && <span className={c.hint}>{t(`只查本机最近 ${LOOKBACK} 条有转动的三阶、OLL 和 PLL 有效记录。`,
          `Only the latest ${LOOKBACK} valid 3x3, OLL and PLL recordings on this device are searched.`)}</span>}
      </div>
      {lookup && <p className={c.hint} role="status">
        {lookup.result === 'empty' && t('本机没有可用的转动记录，可以手动敲出节奏。', 'No usable local turn recordings. Try tapping a rhythm.')}
        {lookup.result === 'unavailable' && t('无法读取本机计时记录，可以手动敲出节奏。', 'Local solves are unavailable. Try tapping a rhythm.')}
        {lookup.result === 'missing' && t('没有找到连续相同的转动和可用的时间间隔。可以手动敲出节奏。', 'No matching sequence with usable timing. Try tapping a rhythm.')}
        {rhythm && <>
          {t('已选最近一次相同转动的节奏，起手朝向可能不同。确认练习后才保存。', 'Selected the latest matching turns, possibly from a different grip. Start practice to save.')}
          {rhythm.clipped > 0 && t(`有 ${rhythm.clipped} 处按播放范围调至 90 或 3000 毫秒。`, ` Adjusted ${rhythm.clipped} to the 90–3000 ms playback limits.`)}
        </>}
      </p>}
    </div>}
    {!parsed && <p className={c.error} role="alert">{t(`请检查记号。支持 2 至 ${MAX_MOVES} 步，最多 ${MAX_LENGTH} 个字符，括号内不能嵌套，重复次数最多 9 次。`, `Check your notation. Use 2–${MAX_MOVES} moves, up to ${MAX_LENGTH} characters, no nested groups and at most 9 repeats.`)}</p>}
    {conflict && <div className={c.section} role="alert">
      <p className={c.error}>{t('另一页已更新练习。取消可回到最新练习，继续使用这里的草稿可能替换它。', 'Another tab updated the exercise. Cancel to return to it, or keep your draft to replace it.')}</p>
      <div><button type="button" className={c.quiet} onClick={() => setBase(sheet)}>
        {t('保留这份草稿', 'Keep this draft')}
      </button></div>
    </div>}
    <div className={c.actions}>
      <button className={c.primary} disabled={!parsed || conflict || lookup?.result === 'pending'}>{t('用这条练习', 'Practice this algorithm')}</button>
      <button type="button" className={c.quiet} onClick={cancel}>{t('取消', 'Cancel')}</button>
    </div>
  </form>;
}

function Preview({ sheet, speed, sound, discard }: { sheet: Sheet; speed: number; sound: boolean; discard: () => void }) {
  const t = useT();
  const { play, stop, pass, cursor, noAudio } = usePlayback();
  const longest = Math.max(...sheet.gaps);
  const step = sheet.gaps.indexOf(longest) + 1;
  const uniform = sheet.gaps.every(g => g === longest);
  return <>
    <button type="button" className={c.quiet} onClick={() => pass ? stop() : play(sheet, speed, sound, null)}>
      {pass ? <><Square size={15} />{t('停止预览', 'Stop preview')}</> : <><Play size={15} />{t('预览节奏', 'Preview rhythm')}</>}
      {' '}{speed}×
    </button>
    {pass ? <div className={s.playhead}>
      <span>{cursor < 0 ? t('准备', 'Ready') : `${cursor+1} / ${sheet.moves.length}`}</span>
      <strong>{sheet.moves[cursor]}</strong>
    </div> : <span className={c.hint}>{uniform
      ? t(`每拍间隔 ${longest} 毫秒`, `${longest} ms per beat`)
      : t(`第 ${step} → ${step+1} 步间隔最长，${longest} 毫秒`, `Longest gap at moves ${step} → ${step+1}, ${longest} ms`)}</span>}
    <button type="button" className={c.plain} onClick={discard}>{t('不用这段节奏', 'Discard this rhythm')}</button>
    {noAudio && <span className={c.error} role="status">{t('无法播放声音，请跟随高亮。', 'Audio unavailable. Follow the highlight.')}</span>}
  </>;
}

type Phase = 'ready' | 'play' | 'tap' | 'recall' | 'edit' | 'rehearse';
export default function Echo({ preset, turn, incoming, orientation, dismiss }: {
  preset: string; turn: string; incoming: string; orientation: string; dismiss: () => void;
}) {
  const t = useT();
  const translate = trFor(useLang());
  const { data: sheet, write, saved, hydrated } = useSheet();
  const recent = useMemo(() => previousSheets(sheet), [sheet]);
  const imported = presets.find(([name]) => name === 'OLL ' + preset)?.[0] as keyof typeof oll | undefined;
  const sourceText = imported ? ollAnswer(oll[imported].alg, turn) : incoming;
  const [phase, setPhase] = useState<Phase>(sourceText ? 'edit' : 'ready');
  const [speed, setSpeed] = useState(1);
  const [sound, setSound] = useState(true);
  const { play: startPlayback, stop, noAudio, cursor: playCursor, pass } = usePlayback();
  const [selected, setSelected] = useState(0);
  const [tapCursor, setTapCursor] = useState(0);
  const [looping, setLooping] = useState(false);
  const [notice, setNotice] = useState('');
  const [answer, setAnswer] = useState('');
  const [mistake, setMistake] = useState<number | null>(null);
  const taps = useRef<number[]>([]);
  const activeSheet = useRef<Sheet | null>(null);
  const tapButton = useRef<HTMLButtonElement>(null);
  const { moves, cuts, gaps, hidden } = sheet;
  const formula = moves.join(' ');
  const previous = useRef(formula);
  const lesson = beginner.find(item => miss(item.moves, moves) === -1);
  const playing = phase === 'play';
  const recalling = phase === 'recall';
  const tapping = phase === 'tap' || recalling;
  const cursor = tapping ? tapCursor : playCursor;
  const busy = tapping || playing;
  const group = Math.min(selected, cuts.length - 1);
  const allHidden = hidden.length === cuts.length;
  const recorded = gaps.some(g => g !== EVEN);
  const concealed = hidden.includes(cuts.findLastIndex(cut => cut <= cursor));

  const finish = useCallback(() => {
    activeSheet.current = null;
    stop(); setPhase('ready'); setNotice('');
  }, [stop]);

  useEffect(() => {
    if (previous.current !== formula) {
      previous.current = formula;
      setAnswer(''); setMistake(null); setNotice(''); setSelected(0);
    }
    // A second tab can change both the number of moves and the reference beat.
    if (activeSheet.current && activeSheet.current !== sheet) {
      finish();
      setNotice(t('另一页已更新练习，已停止本轮。', 'Practice changed in another tab. This round has stopped.'));
    }
  }, [sheet, finish, formula, t]);

  useEffect(() => {
    function interrupt() { if (busy) finish(); }
    function onVisibility() { if (document.hidden) interrupt(); }
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape' || phase === 'ready') return;
      if (sourceText) dismiss();
      finish();
    }
    window.addEventListener('pagehide', interrupt);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', interrupt);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [busy, finish, phase, sourceText, dismiss]);
  useEffect(() => { if (tapping) tapButton.current?.focus(); }, [tapping]);

  function play(chunk: number | null) {
    activeSheet.current = sheet;
    setPhase('play');
    setLooping(chunk !== null);
    setNotice(chunk === null ? t('跟着节奏拧', 'Follow the beat') : t(`第 ${chunk+1} 段，带前后衔接练三遍`, `Chunk ${chunk+1} with transitions, three passes`));
    startPlayback(sheet, speed, sound, chunk, finish);
  }

  function startTapping(next: 'recall' | 'tap') {
    activeSheet.current = sheet;
    taps.current = [];
    setTapCursor(0);
    setPhase(next);
    setNotice('');
    setMistake(null);
  }

  function tap(timeStamp: number) {
    if (!tapping || activeSheet.current !== sheet || taps.current.length >= moves.length) return;
    taps.current.push(inputTime(timeStamp));
    if (taps.current.length === moves.length) {
      finish();
      if (recalling) {
        const { mean, worst, delta, tempo } = compareTaps(sheet, taps.current, speed);
        if (tempo !== undefined) {
          setNotice(t(`节奏比例接近，整条约为原速的 ${tempo.toFixed(2)} 倍。与目标每拍平均相差 ${mean} 毫秒。`,
            `Your rhythm was consistent at about ${tempo.toFixed(2)}× the original speed. Mean difference from the target was ${mean} ms per beat.`));
          return;
        }
        const range = `${worst+1} → ${worst+2}`;
        const offset = delta > 0 ? t(`慢了 ${delta} 毫秒`, `${delta} ms late`) : t(`快了 ${-delta} 毫秒`, `${-delta} ms early`);
        setSelected(cuts.findLastIndex(cut => cut <= worst + 1));
        setNotice(delta === 0 ? t('每一拍都对上了。', 'All intervals matched.') :
          t(`回敲平均偏差 ${mean} 毫秒。第 ${range} 步偏差最大，${offset}。已选中这段衔接。`,
            `Mean absolute error ${mean} ms. Largest gap error at moves ${range}, ${offset}. Selected for practice.`));
      } else {
        const captured = fromTaps(taps.current);
        if (!write({ ...sheet, gaps: captured })) {
          setNotice(t('另一页已更新练习，已停止本轮。', 'Practice changed in another tab. This round has stopped.'));
          return;
        }
        setSpeed(1);
        const suggested = pauseCuts(captured);
        setNotice(suggested && suggested.join() !== cuts.join()
          ? t(`节奏已录好。点「换公式或分段」可按停顿分成 ${suggested.length} 段。`,
            `Rhythm captured. Choose “Change algorithm or chunks” to split at your pauses into ${suggested.length} chunks.`)
          : t('节奏已录好。点播放跟练。', 'Rhythm captured. Play it back to practice.'));
      }
    } else setTapCursor(taps.current.length);
  }

  function mask(list: number[]) {
    write({ ...sheet, hidden: list });
    setNotice(''); setMistake(null); setAnswer('');
  }
  function check(e: FormEvent) {
    e.preventDefault();
    const attempt = phrase(answer);
    if (!attempt) { setMistake(null); setNotice(t('请输入完整的三阶公式。', 'Enter a complete 3x3 algorithm.')); return; }
    const at = miss(moves, attempt.moves);
    setMistake(at);
    setNotice('');
    if (at >= 0) setSelected(Math.max(0, cuts.findLastIndex(cut => cut <= at)));
  }

  function apply(next: Sheet) {
    if (!write(switchSheet(sheet === initial ? null : sheet, next))) return false;
    setSelected(0); setMistake(null); setAnswer('');
    if (sourceText) dismiss();
    finish();
    return true;
  }
  if (phase === 'edit' && !hydrated) return <ClientLoadStatus />;
  if (phase === 'edit') return <div className={s.echo}><Edit sheet={sheet} recent={recent}
    imported={imported} incoming={sourceText} incomingGrip={orientation} speed={speed} sound={sound}
    cancel={() => { if (sourceText) dismiss(); finish(); }} apply={apply} /></div>;
  if (phase === 'rehearse') return <Rehearsal sheet={sheet} selected={group}
    exit={index => { setSelected(index); finish(); }} />;
  return <div className={s.echo}>
    <div className={c.row}>
      <h2 className={c.title}>{t(`${moves.length} 步，已藏 ${hidden.length} / ${cuts.length} 段`, `${moves.length} moves, ${hidden.length} of ${cuts.length} chunks hidden`)}</h2>
      <button className={c.quiet} disabled={busy} onClick={() => setPhase('edit')}><Pencil size={15} />{t('换公式或分段', 'Change algorithm or chunks')}</button>
    </div>
    <div className={s.phrase} role="group" aria-label={t('选择要练的段落', 'Select a chunk to practice')}>
      {cuts.map((start, i) => {
        const covered = recalling || (hidden.includes(i) && !tapping);
        return <button key={start} className={s.chunk} aria-pressed={i === group} disabled={busy}
          onClick={() => { setSelected(i); setNotice(''); }}>
          <span className={s.number}>{t(`第 ${i+1} 段`, `Chunk ${i+1}`)}</span>
          <span className={s.notes}>
            {moves.slice(...bounds(sheet, i)).map((move, j) => <span key={j} className={s.note}
              data-active={cursor === start+j} data-wrong={mistake === start+j}>
              {covered ? '?' : move}
              {lesson && <small aria-hidden={covered}>{covered ? '' : translate(lesson.cues[start+j].cue)}</small>}
              <i aria-hidden style={{ width: recalling || start+j >= gaps.length ? '0' : Math.min(100, 12 + gaps[start+j] / 9) + '%' }} />
            </span>)}
          </span>
        </button>;
      })}
    </div>
    {tapping ? <div className={s.tapPanel}>
      <button className={s.tap} ref={tapButton}
        onPointerDown={e => { if (e.button === 0) { e.preventDefault(); tap(e.timeStamp); } }}
        onClick={e => { if (e.detail === 0) tap(e.timeStamp); }}
        onKeyDown={e => {
          if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(e.timeStamp); }
        }}>
        <Hand size={25} /> {recalling ? `${cursor+1} / ${moves.length}` : t(`第 ${cursor+1} 步   ${moves[cursor]}`, `Move ${cursor+1}   ${moves[cursor]}`)}
      </button>
      <button className={c.quiet} onClick={finish}>{t('取消', 'Cancel')}</button>
      <p className={c.hint}>{recalling
        ? t(`按空格或点上方按钮，凭记忆敲回 ${speed}× 的播放节奏。第一拍开始计算，不会覆盖原节奏。`,
          `Tap the pad or Space from memory at ${speed}×. Timing starts on your first tap. Your rhythm stays saved.`)
        : t('每步按一次空格或点上方按钮。只记按下的时间，间隔限制为 0.09 到 3 秒。', 'Tap the pad or press Space once per move. Only tap times are recorded, with gaps limited to 0.09–3 seconds.')}</p>
    </div> : <>
      <div className={c.row}>
        <div className={c.actions}>
          {playing ? <button className={c.primary} onClick={finish}><Square size={16} />{t('停止', 'Stop')}</button>
            : <button className={c.primary} onClick={() => play(null)}><Play size={16} />{recorded ? t('播放我的节奏', 'Play my rhythm') : t('播放全段', 'Play all')}</button>}
          {playing ? <div className={s.playhead}>
            <span>{looping && pass > 0 && <span className={s.pass}>{t(`第 ${pass} 遍`, `Pass ${pass}/3`)}</span>}
              {cursor < 0 ? t('准备', 'Ready') : `${cursor+1} / ${moves.length}`}</span>
            <strong>{cursor < 0 ? '' : concealed ? '?' : moves[cursor]}</strong>
          </div> : <>
            <button className={c.quiet} onClick={() => play(group)}><Repeat size={16} />{t(`练第 ${group+1} 段衔接`, `Loop chunk ${group+1}`)}</button>
            <button className={c.plain} onClick={() => startTapping('tap')}><Hand size={16} />{t('敲出节奏', 'Tap a rhythm')}</button>
          </>}
        </div>
        <div className={c.actions}>
          <select aria-label={t('播放速度', 'Playback speed')} className={s.select} disabled={busy} value={speed} onChange={e => setSpeed(Number(e.target.value))}>
            {[0.5,0.75,1,1.25,1.5].map(n => <option key={n} value={n}>{n}×</option>)}
          </select>
          <BoolToggle label={t('节拍音', 'Sound')} disabled={busy} value={sound} onChange={setSound} />
        </div>
      </div>
      <p className={c.hint} role="status">{notice || (hidden.length
        ? t('藏起的步骤只提示节奏，不提示方向。', 'Hidden moves keep the beat without giving away the direction.')
        : t('选中一段再练衔接。短线越长，下一步前等得越久。撇号低音，半转高音。', 'Choose a chunk to loop its transitions. Longer lines mean longer gaps. Inverse turns sound low, half turns high.'))}</p>
      {noAudio && <p className={c.error} role="status">{t('无法播放声音，请跟随高亮。', 'Audio unavailable. Follow the highlight.')}</p>}
      <div className={s.practice}>
        <div className={c.actions}>
          <button className={c.quiet} disabled={busy} onClick={() => startTapping('recall')}>
            <Hand size={16} />{t('凭记忆回敲', 'Tap from memory')}
          </button>
          <button className={c.quiet} disabled={busy} onClick={() => {
            activeSheet.current = sheet; setPhase('rehearse');
          }}><Box size={16} />{t('看图回忆', 'Recall from the cube')}</button>
          <button className={c.quiet} disabled={busy} onClick={() => {
            if (hidden.includes(group)) mask(hidden.filter(n => n !== group));
            else {
              const next = [...hidden, group];
              mask(next);
              const unseen = cuts.findIndex((_, i) => !next.includes(i));
              if (unseen !== -1) setSelected(unseen);
            }
          }}>
            {hidden.includes(group) ? <Eye size={16} /> : <EyeOff size={16} />}
            {hidden.includes(group) ? t(`揭开第 ${group+1} 段`, `Reveal chunk ${group+1}`) : t(`藏起第 ${group+1} 段`, `Hide chunk ${group+1}`)}
          </button>
          <button className={c.plain} disabled={busy} onClick={() => mask(allHidden ? [] : cuts.map((_,i) => i))}>
            {allHidden ? t('全部揭开', 'Reveal all') : t('全部藏起', 'Hide all')}
          </button>
          {recorded && <button className={c.plain} disabled={busy} onClick={() => write({ ...sheet, gaps: defaultGaps(moves.length) })}>
            <ListRestart size={16} />{t('恢复匀速', 'Even rhythm')}
          </button>}
        </div>
        {allHidden && !playing && <form className={c.section} onSubmit={check}>
          <label className={c.field}>{t('凭记忆写出整条公式', 'Recall the whole algorithm')}
            <input className={c.input} autoCapitalize="off" autoComplete="off" spellCheck={false}
              value={answer} onChange={e => { setAnswer(e.target.value); setMistake(null); setNotice(''); }} />
          </label>
          <div className={c.actions}>
            <button className={c.primary} disabled={!answer || busy}>{t('核对记号', 'Check moves')}</button>
            {mistake !== null && <span className={s.verdict} role="status">
              {mistake < 0 ? <><Check size={18} />{t('每一步都对了', 'Every move matches')}</> :
                mistake >= moves.length ? t('末尾多了步骤。', 'Extra moves at the end.') :
                t(`第 ${mistake+1} 步开始不同，已选中第 ${group+1} 段。`, `First mismatch at move ${mistake+1}. Chunk ${group+1} selected.`)}
            </span>}
          </div>
        </form>}
      </div>
    </>}
    {!busy && recent.length > 0 && <Recent sheets={recent} resume={apply} clear={() => write(singleSheet(sheet))} />}
    <p className={c.hint}>{saved ? t(`最近 ${PRACTICE_LIMIT} 条公式的分段、节奏和遮挡进度仅留在本机。`, `Chunks, rhythms and hidden moves for your last ${PRACTICE_LIMIT} algorithms stay on this device.`)
      : t('存储不可用，刷新后可能丢失。', 'Storage unavailable. Changes may be lost on reload.')}</p>
  </div>;
}
