'use client';

import { useEffect, useMemo, useState } from 'react';
import { useT } from '@/hooks/useT';
import { useCopy } from '@/hooks/useCopy';
import { orientedFaceColors } from '@/lib/cube-orientation';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { trFor, useLang } from '@/i18n/tr';
import { rehearsal, type Sheet } from './phrase';
import ExercisePicture from './ExercisePicture';
import c from '../controls.module.css';
import s from './Echo.module.css';

type Step = 'setup' | 'wait' | 'recall' | 'first' | 'check';

export default function Rehearsal({ sheet, selected, exit }: {
  sheet: Sheet;
  selected: number;
  exit: (group: number) => void;
}) {
  const t = useT();
  const [group, setGroup] = useState(selected);
  const [step, setStep] = useState<Step>('setup');
  const [full, setFull] = useState(false);
  const [count, setCount] = useState(30);
  const start = useMemo(() => rehearsal(sheet, group), [sheet, group]);
  const { remaining, setup, grip, oll, pair, startsSolved } = start;
  const translate = trFor(useLang());
  const colors = orientedFaceColors(grip);
  const up = translate(CUBE_COLOR_NAMES[colors.U]);
  const front = translate(CUBE_COLOR_NAMES[colors.F]);
  const { copy, copied, feedback } = useCopy({ scope: setup });
  const rotationsOnly = remaining.every(move => /^[xyz]/.test(move));

  useEffect(() => {
    if (step !== 'wait') return;
    const until = performance.now() + 30_000;
    const timer = window.setInterval(() => {
      const left = Math.ceil((until - performance.now()) / 1000);
      if (left <= 0) setStep('recall');
      else setCount(left);
    }, 200);
    return () => window.clearInterval(timer);
  }, [step]);

  return <div className={s.echo}>
    <div className={c.row}>
      <h2 className={c.title}>{t('看图回忆', 'Recall from the cube')}</h2>
      <button className={c.plain} onClick={() => exit(group)}>{t('回到节奏练习', 'Back to rhythm practice')}</button>
    </div>
    {step === 'setup' ? <>
      <label className={s.option}>{t('从哪里开始？', 'Start from')}
        <select className={s.select} value={group} onChange={e => { setFull(false); setGroup(Number(e.target.value)); }}>
          {sheet.cuts.map((_, i) => <option key={i} value={i}>{i === 0
            ? t('整条公式', 'Full algorithm') : t(`第 ${i+1} 段起`, `Chunk ${i+1} onward`)}</option>)}
        </select>
      </label>
      <p className={c.hint}>{t(`拿一颗复原的魔方，${up}顶${front}前。按下面的步骤准备，保持转完后的朝向。`, `Start solved with ${up} up and ${front} in front. Do these setup moves and keep the resulting orientation.`)}</p>
      <p className={s.sequence}>{setup}</p>
      <div className={c.actions}>
        <button className={c.primary} onClick={() => setStep('recall')}>{t('开始回忆', 'Start recall')}</button>
        <button className={c.quiet} onClick={() => { setCount(30); setStep('wait'); }}>{t('等 30 秒再练', 'Wait 30 seconds')}</button>
        <button className={c.plain} onClick={() => void copy(setup)}>{copied ? t('已复制', 'Copied') : t('复制准备步骤', 'Copy setup')}</button>
      </div>
      {feedback && !feedback.copied && <p role="status" className={c.error}>{t('复制失败，可选择上面的步骤复制。', 'Copy failed. Select the setup above to copy it.')}</p>}
    </> : step === 'wait' ? <>
      <strong role="timer" className={s.count}>{count}</strong>
      <p className={c.hint}>{t('放下魔方，稍后只看图案，试着接着拧。', 'Put the cube down. When the pattern appears, try to continue from memory.')}</p>
      <div><button className={c.quiet} onClick={() => setStep('recall')}>{t('现在开始', 'Start now')}</button></div>
    </> : <>
      <div className={s.recall}>
        <div className={s.picture}>
          <ExercisePicture start={start} full={full} />
          {(oll || pair) && <button type="button" className={c.plain} onClick={() => setFull(!full)}>
            {full ? pair ? t('只看这一对', 'Show pair only') : t('只看顶层朝向', 'Show orientation only')
              : t('看完整魔方', 'Show whole cube')}
          </button>}
        </div>
        <div className={c.section}>
          <p role="status">{pair
            ? t(`把这对角块和棱块送入 ${pair.slot} 槽。拖动图可以看背面。`, `Insert the corner and edge into the ${pair.slot} slot. Drag to see the back.`)
            : oll ? t('凭记忆拧出顶层同色。换一种解法，侧面排列可能不同。', 'Orient the last layer from memory. Other algorithms may leave a different permutation.')
            : rotationsOnly
            ? t(`第 ${group+1} 段起只剩转体。试着凭记忆转到结束朝向。`, `Only rotations remain from chunk ${group+1}. Recall the final grip.`)
            : startsSolved
              ? t(`第 ${group+1} 段起六面已经复原。凭记忆完成余下动作，再核对朝向。`, `The cube is already solved at chunk ${group+1}. Recall the remaining moves and check the final grip.`)
              : t(`从第 ${group+1} 段开始，试着凭记忆拧到复原。`, `Start at chunk ${group+1} and finish the solve from memory.`)}</p>
          {step === 'first' && <p className={s.sequence}>{t(`第一步 ${remaining[0]}`, `First move ${remaining[0]}`)}</p>}
          {step === 'check' && <>
            <p className={s.sequence}>{remaining.join(' ')}</p>
            <p className={c.hint}>{t(`结束时应为${up}顶${front}前。`, `Finish with ${up} up and ${front} in front.`)}</p>
          </>}
          <div className={c.actions}>
            {step === 'recall' && <button className={c.quiet} onClick={() => setStep('first')}>{t('提示第一步', 'Show first move')}</button>}
            {step !== 'check' ? <button className={c.primary} onClick={() => setStep('check')}>{t('查看剩余公式', 'See remaining moves')}</button>
              : <button className={c.primary} onClick={() => setStep('setup')}>{t('再练一次', 'Try again')}</button>}
          </div>
        </div>
      </div>
      <p className={c.hint}>{t('请自己核对动作和结束朝向。这里不采集转动，也不记录成绩。', 'Check your moves and final grip yourself. This drill does not track moves or record a result.')}</p>
    </>}
  </div>;
}
