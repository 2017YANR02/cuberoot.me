'use client';
import { useEffect, useMemo, useState } from 'react';
import type { AlgCase } from '@cuberoot/shared/alg';
import { FaceletsCube } from '../FaceletsCube';
import Link from './PracticeHost';
import { caseLibrary, chainFor, finishFor, pairScope, resolveChain, targetOf, type Chain } from './lsll/chain';
import { zbllRoundKeys, zbllFullLabel, zbllLibRefs } from './lsll/class3';
import { keyToString } from './lsll/model';
import { replayChain, type ChainAttempt } from './lsll/attempt';
import './lsll-selection.css';

const seconds = (ms: number) => (ms / 1000).toFixed(2) + ' s';
const label = (key: number) => zbllFullLabel(zbllLibRefs(keyToString(key))?.[0]) ?? 'Skip';

export default function LsllReview({ scramble, item, attempt, ms, onRetry, localize: tr, solo }: {
  scramble: string; item?: AlgCase | null; attempt?: ChainAttempt; ms?: number; onRetry?: () => void;
  localize: (copy: {zh:string;en:string}) => string; solo?: boolean;
}) {
  const replay = useMemo(() => attempt?.moves?.length && ms != null ? replayChain(scramble, attempt.moves, ms) : null,
    [scramble, attempt?.moves, ms]);
  const [data, update] = useState<{ chain: Chain; actual: ReturnType<typeof finishFor>; setup: string } | null>();
  useEffect(() => {
    let live = true;
    update(undefined);
    void (async () => {
      const setup = scramble || item?.setup || (item && (await resolveChain(item))?.setup);
      if (!setup) return null;
      const lib = await caseLibrary(item);
      const expected = attempt?.target ?? targetOf(item);
      const chain = chainFor(setup, lib, expected) ?? chainFor(setup, lib);
      return chain && { chain, actual: replay && finishFor(replay.middle, lib), setup };
    })().then(value => { if (live) update(value); }, () => { if (live) update(null); });
    return () => { live = false; };
  }, [scramble, item, attempt?.target, replay]);
  if (!data) return <p>{data === undefined ? tr({zh:'正在加载分步解法',en:'Loading solution'}) :
    tr({zh:'这条打乱没有可验证的两步解。',en:'No verified two-step solution for this scramble.'})} {scramble}</p>;
  const { chain, actual, setup } = data;
  const different = actual && actual.l !== chain.l;
  const PracticeLink = solo ? 'a' : Link;
  const prefix = solo ? tr({zh:'/zh', en:''}) : '';
  const other = pairScope([chain.z], zbllRoundKeys().filter(l => l !== (actual ?? chain).l));
  return <div className="lsll-steps">
    {!solo && <code>{setup}</code>}
    {attempt?.moves?.length && !replay ? <small>{tr({zh:'转动记录不完整，仅显示参考解法',en:'Incomplete move data. Showing the reference solution only.'})}</small> : null}
    {attempt?.missed && attempt.target && <strong>{tr({zh:'目标',en:'Target'})} {label(attempt.target.l)}
      {' / '}{tr({zh:'实际',en:'Actual'})} {label(attempt.actual!)}</strong>}
    {[chain.first, chain.last].map((step, i) => {
      const stage = replay?.stages[i];
      const id = step?.id ?? ('key:' + step?.key);
      return <section key={i}>
        <FaceletsCube fd={i ? chain.middle : chain.start} view={i ? 'plan' : 'iso'} alt={i ? 'ZBLL' : 'ZBLS'} />
        <div>
          <header><strong>{i ? label(chain.l) : 'ZBLS ' + chain.first.name}</strong>
            {step && <>
              <PracticeLink href={prefix + '/timer?content=' + step.set + '&source=cases&draw=random&train.cases=' + encodeURIComponent(id)}>
                {tr({zh:'单练',en:'Drill'})}</PracticeLink>
              <a href={tr({zh:'/zh', en:''}) + '/alg/3x3/' + step.set + '/' + step.slug} target="_blank" rel="noreferrer">{tr({zh:'公式库',en:'Library'})}</a>
            </>}
          </header>
          <p>{tr({zh:'参考',en:'Reference'})} <code>{step?.alg || chain.auf || 'Skip'}</code></p>
          {stage && replay && !solo && <><p>{tr({zh:'实际',en:'Actual'})} <code>{replay.lines[i].moves.join(' ') || 'Skip'}</code></p>
            <small>{seconds(stage.toMs - stage.fromMs)} {tr({zh:'识别',en:'Recognition'})} {seconds(stage.observationMs)}
              {' '}{tr({zh:'执行',en:'Execution'})} {seconds(stage.executionMs)}</small></>}
        </div>
      </section>;
    })}
    {different && <section>
      <FaceletsCube fd={actual.middle} view="plan" alt={label(actual.l)} />
      <div><strong>{tr({zh:'实际接到',en:'Actual ending'})} {label(actual.l)}</strong>
        <p><code>{actual.last?.alg || actual.auf || 'Skip'}</code></p></div>
    </section>}
    <header>
      {onRetry && <button onClick={onRetry}>{tr({zh:'原题重练',en:'Retry scramble'})}</button>}
      <PracticeLink href={prefix + '/timer?content=lsll&source=cases&train.pair=' + other}>
        {tr({zh:'相同 ZBLS，换个收尾',en:'Same ZBLS, different ending'})}</PracticeLink>
    </header>
  </div>;
}
