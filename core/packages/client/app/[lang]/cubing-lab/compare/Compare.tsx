'use client';

import MoreToggle from '@/components/MoreToggle';
import { useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Pencil, Undo2 } from '@app-foundation/icons/lucide';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { RescueLink } from '../Lab';
import { useMatch } from './progress';
import { practiceScramble } from '../practiceScramble';
import Measure from './Measure';
import {
  addMakeup, analyse, cancelMakeup, checkAttempt, consistency, firstOn, lengths, missingOrder, other,
  previousMatch, quickTime, retest, saveResult, seconds, sideAt, timeInput, type Attempt, type Match, type Result, type Side,
} from './match';
import c from '../controls.module.css';
import s from './Compare.module.css';

const sides = ['A', 'B'] as const;
const label = (m: Match, side: Side) => m.names[side] ? `${side}  ${m.names[side]}` : side;

function Setup({ begin, ready }: { begin: (match: Match) => void; ready: boolean }) {
  const t = useT();
  const [names, setNames] = useState({ A: '', B: '' });
  const [count, setCount] = useState(4);
  function submit(event: FormEvent) {
    event.preventDefault();
    begin({
      names: { A: names.A.trim(), B: names.B.trim() },
      first: Math.random() < 0.5 ? 'A' : 'B',
      scrambles: Array.from({ length: count }, () => practiceScramble()), results: [],
    });
  }
  return <div className={s.setup}>
    <form className={c.stack} onSubmit={submit}>
      <h2 className={c.title}>{t('今天比哪两颗？', 'Which two cubes?')}</h2>
      {sides.map(side => <label key={side} className={c.field}>
        {t(`魔方 ${side}`, `Cube ${side}`)}
        <input className={c.input} disabled={!ready} value={names[side]} maxLength={36} autoComplete="off"
          placeholder={side === 'A' ? t('现在的主力（选填）', 'Current main (optional)') : t('备选魔方（选填）', 'Challenger (optional)')}
          onChange={e => setNames({ ...names, [side]: e.target.value })} />
      </label>)}
      <label className={c.field}>{t('练习量', 'Session length')}
        <select className={c.input} disabled={!ready} value={count} onChange={e => setCount(Number(e.target.value))}>
          {lengths.map(n => <option key={n} value={n}>{t(`${n} 组打乱，共 ${2*n} 次还原`, `${n} scrambles, ${2*n} solves`)}</option>)}
        </select>
      </label>
      <div className={c.actions}><button className={c.primary} disabled={!ready}>{t('开始对照', 'Start matchup')}</button></div>
    </form>
    <div className={c.section}>
      <h2 className={c.title}>{t('如果第二遍总是更快呢？', 'What if the second solve is always faster?')}</h2>
      <p className={c.hint}>{t('每组给两颗魔方用同一个打乱。首组随机决定谁先拧，之后每组交换顺序。', 'Use the same scramble for both cubes. The first cube is picked at random, then the order alternates.')}</p>
      <div className={s.demo} aria-hidden>
        {['A', 'B'].map((name, i) => <div key={name}>
          <span>{t(`第 ${i + 1} 组`, `Pair ${i + 1}`)}</span>
          <strong data-side={name}>{name}</strong><span>→</span>
          <strong data-side={sides[1-i]}>{sides[1-i]}</strong>
        </div>)}
      </div>
      <p className={c.hint}>{t('可以直接计时，也可以填入成绩。两颗魔方用同一种计时方式，保持相同的观察时间。全部录完再揭晓结果。', 'Time each solve here or enter your times. Keep the same timer and inspection time for both cubes. Results stay hidden until you finish.')}</p>
    </div>
  </div>;
}

function Report({ match, edit, makeup }: { match: Match; edit: (index: number) => void; makeup?: () => void }) {
  const t = useT();
  const { copied, copy, feedback } = useCopy();
  const report = analyse(match);
  const { failed, rows, effect, left, right, pairs, sensitivity } = report;
  const missing = !effect && missingOrder(match);
  const sec = (n: number) => Math.abs(n) < 1 ? t('不到 0.001 秒', 'less than 0.001 s')
    : t(`${seconds(Math.abs(n))} 秒`, `${seconds(Math.abs(n))} s`);
  function difference(n: number | null) {
    if (n === null) return t('无有效对照', 'No valid pair');
    if (n === 0) return t('相同', 'Tie');
    const winner = n > 0 ? 'A' : 'B';
    return t(`${winner} 快 ${sec(n)}`, `${winner} faster by ${sec(n)}`);
  }
  const outcome = !effect ? t('两种顺序都需要有效成绩', 'Both orders need a valid pair')
    : left === 0 && right === 0 ? t('两种顺序下都打平', 'Both orders ended in a tie')
    : !effect.agrees ? t('换个顺序，结果就不一致', 'No consistent lead across orders')
    : t(`两种顺序下都是 ${effect.gap > 0 ? 'A' : 'B'} 更快`, `${effect.gap > 0 ? 'A' : 'B'} was faster in both orders`);
  const qualified = (title: string) => t(`双方都完成的组中，${title}`, `${title} (completed pairs only)`);
  const headline = effect && rows.some(row => row.delta === null) ? qualified(outcome) : outcome;
  const repeat = !effect ? '' : effect.repeat === 0 ? t('估计两颗魔方共同的先后差为 0 秒', 'Estimated common order effect of 0 s')
    : effect.repeat > 0 ? t(`估计第二遍快 ${sec(effect.repeat)}`, `Estimated second-run advantage of ${sec(effect.repeat)}`)
    : t(`估计第二遍慢 ${sec(effect.repeat)}`, `Estimated second-run disadvantage of ${sec(effect.repeat)}`);
  function reviewNote(check: typeof sensitivity) {
    if (!check) return t('每种顺序至少要有两组有效对照，才能逐组复核。', 'Checking individual pairs requires two valid pairs in each order.');
    const { leader, pair, without, changed } = check;
    if (pair === null) return leader
      ? t(`每次去掉一组的两把成绩，${leader} 在两种顺序下仍都领先。`,
        `Leaving out both solves for any one valid scramble still puts ${leader} ahead in both orders.`)
      : t('每次去掉一组的两把成绩，仍没有一颗在两种顺序下都领先。',
        'Leaving out both solves for any one valid scramble still gives no common leader across orders.');
    const focus = changed === 1 ? t(`回看第 ${pair} 组。`, `Check pair ${pair}. `)
      : t(`有 ${changed} 组会影响判断，先看第 ${pair} 组。`, `Of the ${changed} pairs that can change the conclusion, check pair ${pair} first. `);
    return focus + (without
      ? t(`暂不计这组的两把，${without} 就会在两种顺序下都领先。`, `Without those two solves, ${without} leads in both orders.`)
      : t(`暂不计这组的两把，${leader} 就不再同时领先。`, `Without those two solves, ${leader} loses its lead in at least one order.`));
  }
  const review = reviewNote(sensitivity);
  const limit = Math.max(...rows.map(row => Math.abs(row.delta ?? 0)), 1);
  const previous = match.previous && analyse(match.previous);
  const verdict = match.previous && consistency(match.previous, match);
  const verdictText = !verdict ? '' : verdict === 'incomplete'
    ? t('至少一轮缺少有效顺序，暂时无法比较。', 'At least one session lacks a valid pair in each order.')
    : verdict === 'reversed' ? t('两轮领先方互换，结果不稳定。', 'The lead changed hands between sessions.')
    : verdict === 'unclear' ? t('两轮未能得出一致的领先方。', 'No clear lead across both sessions and orders.')
    : t(`两轮的两种顺序下都是 ${verdict} 更快。`, `${verdict} was faster in both orders in both sessions.`);
  const comparison = previous && (verdict === 'A' || verdict === 'B') && [...rows, ...previous.rows].some(row => row.delta === null)
    ? qualified(verdictText) : verdictText;
  function completion(failures: Record<Side, number>, count: number) {
    const a = count - failures.A, b = count - failures.B;
    return t(`完成次数  A ${a}/${count}，B ${b}/${count}`, `Finished  A ${a}/${count}, B ${b}/${count}`);
  }
  const finishes = completion(failed, rows.length);
  const assumption = t('先后差假设两颗魔方受重复打乱的影响相近。两颗的变化可能互相抵消。', 'The order estimate assumes both cubes benefit similarly from repeating a scramble. Opposite effects can cancel out.');
  function summary({ effect, left, right }: ReturnType<typeof analyse>) {
    if (!effect) return t('缺少有效顺序', 'Missing order');
    if (left === 0 && right === 0) return t('相同', 'Tie');
    const { agrees, gap } = effect;
    if (agrees) return t(`估计 ${difference(gap)}`, `Estimated gap, ${difference(gap)}`);
    if (gap === 0) return t('顺序不一致，估计用时相同', 'Orders disagree, estimated tie');
    if (Math.abs(gap) < 1) return t('顺序不一致，估计相差不到 0.001 秒', 'Orders disagree, estimated gap under 0.001 s');
    const value = (gap > 0 ? '+' : '−') + sec(gap);
    return t(`顺序不一致，估算 B − A 为 ${value}`, `Orders disagree, estimated B − A is ${value}`);
  }
  const makeupLabel = (row: typeof rows[number]) => row.excluded ? t('补测未计入 ', 'Extra pair excluded ')
    : row.makeup ? t('补测 ', 'Extra pair ') : '';
  const lines = (report: typeof rows) => report.map((row, i) =>
    `${i + 1}. ${makeupLabel(row)}${row.first} → ${other(row.first)}    A ${seconds(row.a)}    B ${seconds(row.b)}    ${difference(row.delta)}\n${row.scramble}`);
  const exportText = [
    t('主力对照', 'Main Cube Matchup'), ...sides.map(side => label(match, side)),
    ...(previous ? [comparison, t('上轮', 'Previous session'), completion(previous.failed, previous.rows.length),
      t(`上轮平衡顺序后  ${summary(previous)}`, `Previous, order balanced  ${summary(previous)}`), reviewNote(previous.sensitivity),
      ...lines(previous.rows), t('本轮', 'Current session')] : []),
    headline, finishes,
    ...(effect ? [t(`本轮平衡顺序后  ${summary(report)}`, `Current, order balanced  ${summary(report)}`), repeat] : []),
    ...((effect || previous?.effect) ? [assumption] : []), review,
    `DNF   A ${failed.A}   B ${failed.B}`,
    ...lines(rows),
  ].join('\n');
  return <div className={s.report}>
    <div className={c.stack}>
      <h2 className={c.title}>{comparison || headline}</h2>
      {pairs < rows.length && <strong>{finishes}</strong>}
      {missing && makeup && <div className={c.section}>
        <p className={c.hint}>{t(
          '换一条打乱，补上缺的顺序。每种顺序可补一组，原成绩和 DNF 都保留。',
          'Try one fresh pair per missing order. All original times and DNFs stay in your results.')}</p>
        <div><button type="button" className={c.primary} onClick={makeup}>
          {t(`补测一组，${missing} 先拧`, `Add one pair, ${missing} first`)}
        </button></div>
      </div>}
      {previous && <div className={c.section}>
        <div className={c.row}><span>{t('上轮平衡顺序后', 'Previous, order balanced')}</span><b>{summary(previous)}</b></div>
        <div className={c.row}><span>{t('本轮平衡顺序后', 'Current, order balanced')}</span><b>{summary(report)}</b></div>
        <details className={s.previous}>
          <MoreToggle as="summary">{t('上轮成绩和打乱', 'Previous times and scrambles')}</MoreToggle>
          <p>{completion(previous.failed, previous.rows.length)}</p>
          <p>{reviewNote(previous.sensitivity)}</p>
          {lines(previous.rows).map((line, i) => <p key={i}>{line}</p>)}
        </details>
        <strong>{t('本轮结果', 'This session')}</strong>
        <span>{headline}</span>
      </div>}
      <div className={c.section}>
        {sides.map(side => <div className={c.row} key={side}>
          <span className={s.name} data-side={side}>{label(match, side)}</span>
          <span>DNF {failed[side]}</span>
        </div>)}
      </div>
      <div className={c.section}>
        <strong>{t(`有效对照 ${pairs} / ${rows.length}`, `Valid pairs ${pairs} / ${rows.length}`)}</strong>
        {rows.some(row => row.excluded) && <p className={c.hint}>{t(
          '修正后原顺序已有有效成绩。同一顺序的补测保留在记录里，不再计入估算。',
          'The corrected original pair now covers that order. Its extra pair stays in the log but is excluded from estimates.')}</p>}
        <div className={c.row}><span>{t('A 先拧', 'A first')}</span><b>{difference(left)}</b></div>
        <div className={c.row}><span>{t('B 先拧', 'B first')}</span><b>{difference(right)}</b></div>
        {effect && <>
          {!previous && <div className={c.row}><span>{t('平衡顺序后', 'Order balanced')}</span><b>{summary(report)}</b></div>}
          <p className={c.hint}>{repeat}</p>
        </>}
        <p className={c.hint}>{review}</p>
      </div>
      <p className={c.hint}>{t('分两种顺序取每组用时差的中位数。两者平均估算魔方差异，两者相减的一半估算先后差异。含 DNF 的组不计入用时差。', 'We take the median B minus A time for each order. Their mean estimates the cube gap and half their difference estimates the order effect. Pairs with a DNF are excluded from time gaps.')}</p>
      <p className={c.hint}>{effect && assumption}{t('样本有限，疲劳和熟悉程度也会影响用时。', ' Fatigue and familiarity can also affect a small sample.')}</p>
      <div className={c.actions}>
        <button className={c.quiet} onClick={() => void copy(exportText)}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? t('已复制', 'Copied') : t('复制结果和打乱', 'Copy results and scrambles')}
        </button>
        {feedback && !feedback.copied && <span role="status">{t('复制失败，可选择文字复制', 'Copy failed. Select the text to copy it.')}</span>}
      </div>
    </div>
    <section className={c.section}>
      <h2 className={c.title}>{t('每组差距', 'Gap by pair')}</h2>
      <div className={s.columns}><span>{t('顺序', 'Order')}</span><b>A</b><b>B</b><span>{t('用时差', 'Time gap')}</span></div>
      {rows.map(({ first, a, b, delta, makeup, excluded }, i) => <div className={s.line} key={i}>
        <div className={s.columns}>
          <span className={s.order} data-review={sensitivity?.pair === i + 1 || undefined}>
            <span>{makeup && t('补测 ', 'Extra ')}{i + 1}</span>{first}→{other(first)}
          </span>
          {sides.map(side => <button className={s.buttonControl} key={side} onClick={() => edit(2*i + Number(first !== side))}
            aria-label={t(`修改第 ${i + 1} 组 ${side} 成绩 ${seconds(side === 'A' ? a : b)}`, `Edit pair ${i + 1}, ${side} time ${seconds(side === 'A' ? a : b)}`)}>
            {seconds(side === 'A' ? a : b)}<Pencil size={12} aria-hidden />
          </button>)}
          <span>{delta === null ? '—' : difference(delta)}</span>
        </div>
        <div className={s.scale} aria-hidden>
          {delta !== null && !excluded && <i data-side={delta > 0 ? 'A' : 'B'}
            style={{ width: (Math.abs(delta) / limit * 50) + '%' }} />}
        </div>
        {excluded && <span className={c.hint}>{t('补测未计入估算', 'Extra pair excluded from estimates')}</span>}
      </div>)}
      <p className={c.hint}>{t('条形指向更快的一方。点成绩可以修改。', 'Bars point to the faster cube. Select a time to correct it.')}</p>
    </section>
  </div>;
}

export default function Compare() {
  const { data, saved, write, hydrated } = useMatch();
  const t = useT();
  const [timer, setTimer] = useState<Attempt | null>(null);
  const [confirmation, setConfirmation] = useState<{ match: Match; action: 'reset' | 'discard' } | null>(null);
  const [draft, setDraft] = useState<(Attempt & { text: string }) | null>(null);
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const chooseTime = useRef<HTMLButtonElement>(null);
  const { copy, copied, feedback } = useCopy();
  const attempt = draft ?? timer;
  const change = attempt ? checkAttempt(attempt, data) : 'same';
  const match = change === 'replaced' ? attempt?.source : data;
  if (!match) return <Setup begin={write} ready={hydrated} />;
  const timing = timer !== null;
  const requested = confirmation?.match === match && !timing && change === 'same' ? confirmation.action : null;
  const reset = requested === 'reset';
  const total = match.scrambles.length * 2;
  const count = match.results.length;
  const current = attempt?.index ?? count;
  const editing = current < count;
  const done = count === total && !editing;
  const adding = !!match.makeups && !done && !editing;
  const repeating = !!match.previous && !adding && !done && !editing;
  const canUndo = adding ? count % 2 === 1 : count > 0;
  const group = Math.floor(current / 2);
  const side = sideAt(match, current);
  const scramble = match.scrambles[group];
  const stored = editing ? match.results[current] : match.pending;
  const value = draft?.text ?? (stored === undefined ? '' : seconds(stored));
  const conflict = change !== 'same';
  const literal = timeInput(value);
  const quick = timing || conflict ? null : quickTime(value);
  const protectedTime = match.pending !== undefined || !!value.trim();
  const status = !saved ? t('当前页面可用，刷新后可能丢失', 'Available here, but may be lost on reload')
    : conflict || (draft && (stored === undefined || value !== seconds(stored))) ? t('本次输入尚未保存', 'Unsaved input')
    : match.pending !== undefined ? t('已暂存停表用时，待录入', 'Stopped time saved, awaiting confirmation')
    : t('已保存在本机', 'Saved on this device');

  function clearInput() {
    setDraft(null); setError(false); setConfirmation(null);
  }
  const save = (result: Result | null) => {
    if (timing || conflict) return;
    if (result === null) { setError(true); input.current?.focus(); return; }
    if (write(saveResult(match, current, result))) clearInput();
  };
  const edit = (index: number) => {
    const original = match.results[index];
    setDraft({ text: seconds(original), source: match, index });
    setError(false); setConfirmation(null);
  };
  return <div className={c.stack}>
    <div className={c.row}>
      <strong>{done ? t('对照结果', 'Matchup results') : adding
        ? t(`第 ${group+1} 组（补测）`, `Extra pair ${group+1}`)
        : t(`第 ${group+1} / ${total/2} 组`, `Pair ${group+1} of ${total/2}`)}</strong>
      <span className={saved ? c.hint : c.error} role="status">{status}</span>
    </div>
    {done ? <Report match={match} edit={edit} makeup={reset ? undefined : () => write(addMakeup(match, practiceScramble))} /> : <>
      <div className={s.plan} aria-label={t('每组出场顺序', 'Order by pair')}>
        {match.scrambles.map((_, i) => <div key={i} data-active={i === group}>
          {[firstOn(match, i), other(firstOn(match, i))].map((cube, j) => <span key={cube} data-side={cube}
            aria-current={current === 2*i+j ? 'step' : undefined}>{2*i+j < count && current !== 2*i+j ? <Check size={16} aria-label={t('已录入', 'Recorded')} /> : cube}</span>)}
        </div>)}
      </div>
      <div className={s.play}>
        <section className={c.section}>
          <h2 aria-live="polite" className={c.title}>
            {editing ? t('修改成绩', 'Edit result') : current % 2 === 0 ? t('先拧', 'First up') : t('同一打乱，换到', 'Same scramble, switch to')}
            {' '}<span data-side={side} className={s.name}>{label(match, side)}</span>
          </h2>
          <p className={s.scramble}>{scramble}</p>
          <div className={c.actions}>
            <button className={c.plain} onClick={() => void copy(scramble, scramble)}>
              <Copy size={15} />{copied && feedback?.target === scramble ? t('已复制', 'Copied') : t('复制打乱', 'Copy scramble')}
            </button>
            <RescueLink scramble={scramble} />
          </div>
          {feedback?.target === scramble && !feedback.copied && <span role="status">{t('复制失败，可选择文字复制', 'Copy failed. Select the text to copy it.')}</span>}
        </section>
        <form className={c.section} onSubmit={e => {
          e.preventDefault();
          if (quick !== null) chooseTime.current?.focus();
          else save(literal);
        }}>
          {(timing || (!editing && !conflict)) && <Measure key={scramble + current} hasValue={!!value.trim()}
            onBusy={active => { setTimer(active ? { source: match, index: current } : null); setConfirmation(null); }} onChange={ms => {
            setError(ms >= 3600000);
            const next = { ...match, pending: ms };
            const accepted = !conflict && ms < 3600000 && write(next);
            setDraft({ text: seconds(ms), index: current, source: accepted ? next : timer?.source ?? match });
          }} />}
          <label className={c.field}>{t(`${side} 用时（秒）`, `${side} time in seconds`)}
            <input ref={input} className={`${s.inputControl} ${c.input}`} type="text" disabled={timing} inputMode="decimal" autoComplete="off" maxLength={12}
              placeholder="12.34" value={value} aria-invalid={error}
              onChange={e => {
                setDraft({ text: e.target.value, source: draft?.source ?? match, index: current });
                setConfirmation(null); setError(false);
              }} />
          </label>
          {conflict && !timing && <div className={c.section} role="alert">
            <p className={c.error}>{change === 'replaced'
              ? t('另一页已切换或清除对照。请先复制这里的用时，无法写入新对照。', 'Another tab replaced this matchup. Copy your time before leaving. It cannot be applied to the new matchup.')
              : change === 'rewound' ? t('另一页已退回更早的一把。这里的输入仍保留，不能录到其他把。', 'Another tab went back to an earlier solve. Your input is kept here and cannot be applied to a different solve.')
              : stored === undefined
              ? t('另一页已清除暂存的用时。', 'Another tab cleared the pending time.')
              : t(`另一页已将这把改为 ${seconds(stored)}。请先核对。`, `Another tab changed this time to ${seconds(stored)}. Check it before saving.`)}</p>
            <div className={c.actions}>
              <button type="button" className={change === 'changed' ? c.quiet : c.danger} onClick={clearInput}>{change === 'changed'
                ? t('采用另一页的成绩', 'Use the other time') : t('放弃输入，查看最新进度', 'Discard input and show latest progress')}</button>
              {change === 'changed' && <button type="button" className={c.plain} onClick={() => setDraft({ text: value, source: match, index: current })}>{t('保留这里的输入', 'Keep my input')}</button>}
              {change !== 'changed' && value && <button type="button" className={c.quiet} onClick={() => void copy(value, 'time')}>
                {copied && feedback?.target === 'time' ? t('已复制', 'Copied') : t('复制这里的用时', 'Copy this time')}
              </button>}
            </div>
            {feedback?.target === 'time' && !feedback.copied && <p className={c.error}>{t('复制失败，可从输入框手动复制。', 'Select the value in the input to copy it manually.')}</p>}
          </div>}
          {error && <p className={c.error} role="alert">{t('请输入大于 0 且不足一小时的用时，如 12.34 或 1:02.34。', 'Enter a positive time under one hour, e.g. 12.34 or 1:02.34.')}</p>}
          {quick !== null && <p role="status" className={c.hint}>
            {literal === null
              ? t('按秒已超出范围。请核对计时器快速输入的用时。', 'Out of range as seconds. Check the timer shortcut below.')
              : t('纯数字也可按计时器格式输入。请选这把的实际用时。', 'Digits also work as timer shortcuts. Choose your actual time.')}
          </p>}
          <div className={c.actions}>
            {quick !== null ? <>
              {literal !== null && <button ref={chooseTime} type="button" className={c.primary} onClick={() => save(literal)}>
                {t(`录入 ${seconds(literal)} 秒`, `Record ${seconds(literal)} s`)}
              </button>}
              <button ref={literal === null ? chooseTime : undefined} type="button" className={literal === null ? c.primary : c.quiet}
                onClick={() => save(quick)}>
                {t(`快速录入 ${seconds(quick)} 秒`, `Timer shortcut ${seconds(quick)} s`)}
              </button>
            </> : <button className={c.primary} disabled={timing || conflict}>{editing ? t('保存修改', 'Save change') : count + 1 === total ? t('录入并揭晓', 'Save and reveal') : t('录入', 'Record')}</button>}
            <button type="button" disabled={timing || conflict} className={c.quiet} onClick={e => { if (e.detail <= 1) save('DNF'); }}>DNF</button>
            {!conflict && (editing ? <button type="button" className={c.plain} onClick={clearInput}>{t('取消', 'Cancel')}</button>
              : canUndo && <button type="button" disabled={timing || protectedTime} className={c.plain} onClick={e => {
                if (e.detail <= 1 && write({ ...match, results: match.results.slice(0, -1) })) clearInput();
              }}><Undo2 size={15} />{t('撤销上一把', 'Undo last')}</button>)}
            {!timing && !editing && !conflict && match.pending !== undefined && !requested &&
              <button type="button" className={c.danger} onClick={() => setConfirmation({ match, action: 'discard' })}>
                {t('放弃暂存', 'Discard pending time')}
              </button>}
          </div>
          {requested === 'discard' && match.pending !== undefined && <div className={c.actions}>
            <span className={c.hint}>{t(`放弃暂存的 ${seconds(match.pending)} 秒和当前输入？`,
              `Discard the pending ${seconds(match.pending)} s and the current input?`)}</span>
            <button type="button" className={c.danger} onClick={() => {
              if (write({ ...match, pending: undefined })) clearInput();
            }}>{t('确认放弃', 'Discard')}</button>
            <button type="button" className={c.quiet} onClick={() => setConfirmation(null)}>{t('取消', 'Cancel')}</button>
          </div>}
          <p className={c.hint}>{t(`已录入 ${count} / ${total}。完成后可修改任意成绩。`, `${count} of ${total} saved. You can edit any time after finishing.`)}
            {!editing && !conflict && canUndo && protectedTime && t('当前有未录入的用时，暂时不能撤销上一把。', ' Undo is unavailable while a time is pending.')}</p>
        </form>
      </div>
    </>}
    {done && !reset && <div className={c.section}>
      <p className={c.hint}>{t('复测沿用原组数，换新打乱并交换第一组的先后。完成后仅保留最近两轮，建议先复制要留存的结果。',
        'Retest the original number of pairs with fresh scrambles and a reversed starting order. Finishing keeps only the last two sessions. Copy any results you want to keep.')}</p>
      <div><button className={c.primary} onClick={() => write(retest(match, practiceScramble))}>
        {t('换题复测', 'Retest with new scrambles')}
      </button></div>
    </div>}
    {!editing && !conflict && requested !== 'discard' && <div className={c.actions}>
      {reset ? <>
        <span>{adding ? t('放弃本组补测和未录入用时，保留此前结果？', 'Discard this extra pair and pending time? Earlier results will stay.')
          : repeating ? t('放弃本轮成绩，返回上轮结果？', 'Discard this retest and return to the previous session?')
          : t('新对照会清除已保留的记录。', 'A new matchup clears saved sessions.')}</span>
        <button className={c.danger} onClick={() => { if (write(adding ? cancelMakeup(match) : repeating ? previousMatch(match) : null)) clearInput(); }}>
          {adding ? t('放弃本组补测', 'Discard extra pair')
            : repeating ? t('放弃复测', 'Discard retest') : t('清除并重开', 'Clear and restart')}
        </button>
        <button className={c.quiet} onClick={() => setConfirmation(null)}>{t('取消', 'Cancel')}</button>
      </> : <button disabled={timing} onClick={() => {
        if (count === 0 && !protectedTime) { if (write(previousMatch(match))) clearInput(); }
        else setConfirmation({ match, action: 'reset' });
      }} className={c.plain}>
        {adding ? t('返回补测前的结果', 'Back to results before this pair') : repeating ? t('返回上轮结果', 'Back to previous results')
          : count === 0 ? t('修改设置', 'Change setup') : t('新对照', 'New matchup')}
      </button>}
    </div>}
  </div>;
}
