import type { SolveMove } from '@cuberoot/shared/timer/types';
import type { CfopReplayStage } from './cfop-diagnosis';
import type { ReconstructAssistantSummary } from './ReconstructHost';

export const MIN_TRANSFER_SOLVES = 3;

type Stage = ReconstructAssistantSummary['stages'][number];
type Timing = Pick<Stage, 'label' | 'stepMs' | 'recognitionMs' | 'executionMs'>;
export type ReplayStageMedian = Omit<Timing, 'label' | 'stepMs'> & {stepMs:number; count:number};

export function replayStageRows<T extends Timing>(stages:readonly T[], excluded:readonly string[] = [], freePairs = 0) {
  const pair = /^F[1-4]$/;
  const complete = stages.filter(s => pair.test(s.label)).length + freePairs === 4;
  const groups = new Map<string,T[]>();
  for (const stage of stages) {
    const label = complete && pair.test(stage.label) ? 'F2L' : stage.label;
    const parts = groups.get(label) ?? [];
    parts.push(stage);
    groups.set(label, parts);
  }
  return [...groups].flatMap(([label, parts]) => {
    // Sum each solve before taking medians. Never treat an unknown pair as zero.
    if (parts.some(p => p.stepMs == null || !Number.isFinite(p.stepMs) || p.stepMs < 0)) return [];
    const timed = parts.filter(p => p.stepMs! > 0);
    if (!timed.length) return [];
    const sum = (key:'recognitionMs'|'executionMs') => timed.every(p => p[key] != null && Number.isFinite(p[key]) && p[key]! >= 0)
      ? timed.reduce((ms,p) => ms + p[key]!,0) : null;
    return [{label, parts:timed, stepMs:timed.reduce((ms,p) => ms + p.stepMs!,0),
      recognitionMs:sum('recognitionMs'), executionMs:sum('executionMs'),
      comparable:!excluded.includes(label) && !parts.some(p => excluded.includes(p.label))}];
  });
}

export function reviewClips(stage:CfopReplayStage, scramble:string, moves:SolveMove[]): Pick<Stage,'clips'|'gapCount'> {
  const clips: NonNullable<Stage['clips']> = [];
  const tokens = (first:number, last:number) => moves.slice(first,last+1).map(move=>move.m).join(' ');
  const clip = (kind:'pause'|'transition', first:number, last:number, ms:number, beforeExecution:boolean) => ({
    kind, first:first+1, last:last+1, startMs:moves[first].ts, endMs:moves[last].ts, ms, beforeExecution,
    setup:[scramble,tokens(0,first-1)].filter(Boolean).join(' '), alg:tokens(first,last),
  });
  const threshold = stage.column.recognitionMs == null ? null : stage.startMs + stage.column.recognitionMs;
  const gaps = [];
  for (let i=Math.max(1,stage.firstMoveIndex); i<=stage.endMoveIndex; i++) {
    const ms = moves[i].ts - moves[i-1].ts;
    if (ms > 500) gaps.push({i,ms});
  }
  for (const {i,ms} of gaps.sort((a,b)=>b.ms-a.ms).slice(0,3)) {
    clips.push(clip('pause',i-1,i,ms,threshold != null && moves[i].ts <= threshold));
  }
  if (stage.firstMoveIndex > 0 && stage.column.key.startsWith('slot-')) {
    clips.push(clip('transition', Math.max(0,stage.firstMoveIndex-3),stage.endMoveIndex,stage.column.recognitionMs ?? 0,true));
  }
  return {clips,gapCount:gaps.length};
}

export const pairStarts = {
  'paired-top': { zh: '顶层已配对', en: 'Paired in the top layer' },
  'split-top': { zh: '角块与棱块分居顶层', en: 'Unpaired in the top layer' },
  'corner-slotted': { zh: '角块在槽内、棱块在顶层', en: 'Corner in the slot, edge in the top layer' },
  'edge-slotted': { zh: '棱块在槽内、角块在顶层', en: 'Edge in the slot, corner in the top layer' },
  'both-slotted': { zh: '角块与棱块都在槽内', en: 'Both pieces in the slot' },
};

export interface RetracePeriod { matches:number; returns:number }
export interface VerifiedRetrace {
  first:number; last:number; setup:string; original:string[]; shorter:string[];
  group?:string;
  layout?:keyof typeof pairStarts;
  history?:RetracePeriod;
}
export interface RetraceCheck {label:string; before:RetracePeriod; after:RetracePeriod}
export function retraceReading(check:RetraceCheck,tr:Translate) {
  const {before,after,label}=check;
  const from=`${before.returns}/${before.matches}`,to=`${after.returns}/${after.matches}`;
  if(Math.min(before.matches,after.matches)<MIN_TRANSFER_SOLVES){
    return tr({zh:`${label} 同类状态练前 ${before.matches} 局，练后 ${after.matches} 局。各满 3 局再比较折返。`,
      en:`${label} layout matches before and after practice: ${before.matches} and ${after.matches}. Collect at least three each.`});
  }
  const diff=after.returns*before.matches-before.returns*after.matches;
  const next=diff<0?tr({zh:'折返比例下降，继续用新打乱检查。',en:'Lower return rate. Check fresh scrambles.'})
    :after.returns?tr({zh:'折返比例未下降，先把折返前后的动作连起来。',en:'No decrease. Practise linking the moves around the return.'})
    :tr({zh:'两组均未出现折返。',en:'No returns in either group.'});
  return tr({zh:`${label} 同类状态出现折返的局数，练前 ${from}，练后 ${to}。`,
    en:`${label} layout returns before and after practice: ${from} and ${to}. `})+next;
}

export type StageComparison = Pick<import('./cfop-personal-baseline').CfopTrainingPriority,
  'signal'|'baselineMs'|'thresholdMs'|'baselineCount'|'recentCount'|'slowerCount'> & {label:string; repeated:boolean; excessPerSolveMs?:number};
type Translate = (copy:{zh:string; en:string})=>string;
type Clip = NonNullable<Stage['clips']>[number];
type Candidate = {stage:Stage; kind:'entry'|'pause'|'route'|'execution'|'retrace'; clip?:Clip; rank:number; amount:number; comparison?:StageComparison};
const seconds = (ms:number) => (ms/1000).toFixed(3);
const measured = (ms:number|null):ms is number => ms!=null && Number.isFinite(ms) && ms>=0;

function candidates(stage:Stage, comparisons:StageComparison[]): Candidate[] {
  const {stepMs,recognitionMs,executionMs,clips=[]}=stage;
  const options:Candidate[]=[];
  if(stage.retrace){
    const {first,last,history}=stage.retrace;
    const frequency=history && history.matches>=5 ? history.returns/history.matches : 0;
    // A verified reversible sequence is actionable even without a timing baseline.
    options.push({stage,kind:'retrace',rank:5,amount:(last-first+1)*(1+frequency)});
  }
  const gap=clips.filter(c=>c.kind==='pause' && !c.beforeExecution && c.ms>500 && c.first>=1 && c.last>=c.first &&
    (!stage.range || (c.first>=stage.range.first && c.last<=stage.range.last))).sort((a,b)=>b.ms-a.ms)[0];
  const transition=clips.find(c=>c.kind==='transition');
  if (measured(stepMs) && measured(recognitionMs) && measured(executionMs) && Math.abs(stepMs-recognitionMs-executionMs)<=1) {
    for(const signal of ['recognitionMs','executionMs'] as const){
      const entry=signal==='recognitionMs';
      const value=entry?recognitionMs:executionMs;
      const comparison=comparisons.find(row=>row.label===stage.label && row.signal===signal);
      const kind=entry?'entry':gap?'pause':'execution';
      const clip=entry?transition:gap;
      if(comparison){
        const amount=value-comparison.baselineMs;
        if(amount>=comparison.thresholdMs) options.push({stage,kind,clip,rank:comparison.repeated?4:3,amount,comparison});
      }else if(entry ? value>stepMs/2 && value>=350 && executionMs>0 : gap){
        options.push({stage,kind,clip,rank:2,amount:entry?value:gap!.ms});
      }
    }
  }
  if (stage.slot && stage.original && stage.playbackReference && stage.refTurns!=null && stage.refUserTurns!=null && stage.refTurns<stage.refUserTurns)
    options.push({stage,kind:'route',rank:1,amount:stage.refUserTurns-stage.refTurns});
  return options;
}

function stageName(label:string, tr:Translate) {
  return /^F[1-4]$/.test(label) ? tr({zh:`第 ${label[1]} 对`,en:`pair ${label[1]}`})
    : label==='Cross'?tr({zh:'十字',en:'cross'}):label;
}

function practice({stage,kind,clip}:Candidate,tr:Translate){
  if(kind==='route')return tr({zh:'从同一起点交替做原解和参考解，比较正确率和用时，再决定是否换路线。',en:'Alternate both routes from the same setup. Check accuracy and time before switching.'});
  if(kind==='pause')return tr({zh:`先慢速连做第 ${clip!.first}–${clip!.last} 个动作 3 次，再用正常速度做完整段 2 次。`,en:`Link moves ${clip!.first}–${clip!.last} slowly three times, then do the full stage twice at normal speed.`});
  if(stage.label==='Cross')return tr({zh:'用原打乱规划四条十字棱的顺序，试着不看魔方完成十字，再核对落位。',en:'Plan all four cross edges on this scramble. Try the cross without looking, then check the result.'});
  if(kind==='execution' && stage.slot){
    if(stage.layout==='paired-top')return tr({zh:'角棱已经配好。先对准目标槽，再连做插入，检查中途有没有拆散这一对。',en:'The pair is connected. Align it with the slot and insert without splitting it up.'});
    if(stage.layout==='edge-slotted')return tr({zh:'先找顶层角块，再看提棱后两块的相对位置。慢做一次，再把配对和入槽连起来。',en:'Locate the top corner. Watch the pieces as you lift the edge, then link pairing and insertion.'});
    if(stage.layout==='corner-slotted')return tr({zh:'先找顶层棱块，提角时跟住这条棱，再把配对和入槽连起来。',en:'Locate the top edge and track it as you lift the corner. Link pairing and insertion.'});
  }
  if(kind==='execution' && stage.slot)return tr({zh:'先确认目标槽位，慢做一次配对和插入。再按平时速度连做，检查其他槽位是否保留。',en:'Identify the target slot. Pair and insert slowly, then repeat at speed without disturbing solved slots.'});
  if(kind==='execution' && stage.formula)return tr({zh:`从 ${stage.formula.caseName} 的起始状态连做原公式，核对最后的顶层方向。`,en:`Run the original ${stage.formula.caseName} algorithm and check the final alignment.`});
  if(kind==='entry' && stage.label==='F1')return tr({zh:'观察时先规划十字，再跟踪第一对的角块。慢速连做 3 次，再按平时速度做 2 次。',en:'Plan the cross and track the first corner during inspection. Do three slow attempts and two at normal speed.'});
  if(kind==='entry' && /^F[2-4]$/.test(stage.label))return tr({zh:'上一对入槽时，先找下一对的角块，再跟住对应的棱块。慢速连做 3 次，再按平时速度做 2 次。',en:'As you insert the previous pair, find the next corner and track its edge. Link them three times slowly, then twice at normal speed.'});
  if(kind==='entry' && /^(OLL|PLL|ZBLL|LL)$/.test(stage.label))return tr({zh:'换几个顶层角度，先判断状态和起手方向，再执行原公式。',en:'Vary the top-layer angle. Identify the case and starting alignment before executing.'});
  return kind==='entry'?tr({zh:'回看上一段结束时的状态，先确定下一步，再连做两段。',en:'Pause at the previous boundary. Plan the next move, then link both stages.'})
    :tr({zh:'按原解慢做 3 次，保持转动连续，再按平时速度做 2 次，检查是否仍然准确。',en:'Do three slow, continuous repetitions of the original, then two at normal speed. Check accuracy.'});
}

function phaseReadings(summary:ReconstructAssistantSummary,tr:Translate) {
  const {stageMedians,excluded,freePairs,skipped}=summary.evidence??{};
  if (!stageMedians || summary.penalty==='DNF' || summary.penalty==='DNS') return {};
  const rows=replayStageRows(summary.stages,excluded,freePairs).flatMap(row=>{
    const median=stageMedians[row.label];
    if (!row.comparable || !median || median.count<5 || skipped?.includes(row.label) ||
      (row.label==='OLL' && skipped?.includes('PLL'))) return [];
    return [{...row,median,gain:Math.round(median.stepMs)-Math.round(row.stepMs)}];
  });
  const faster=rows.filter(row=>row.gain>=150).sort((a,b)=>b.gain-a.gain)[0];
  const strength=faster && tr({
    zh:`${stageName(faster.label,tr)}比近 ${faster.median.count} 局中位数快 ${seconds(faster.gain)} 秒。`,
    en:`${faster.label} was ${seconds(faster.gain)} s faster than the median of the last ${faster.median.count} solves.`});
  const row=rows.find(r=>r.label==='F2L');
  if(!row || !measured(row.recognitionMs) || !measured(row.executionMs) ||
    !measured(row.median.recognitionMs) || !measured(row.median.executionMs)) return {strength};
  const change=(ms:number,baseline:number)=>{
    const delta=Math.round(ms)-Math.round(baseline);
    const value=seconds(Math.abs(delta));
    return tr(delta===0 ? {zh:'持平',en:'unchanged'} : delta>0
      ? {zh:`慢 ${value} 秒`,en:`${value} s slower`} : {zh:`快 ${value} 秒`,en:`${value} s faster`});
  };
  const entry=change(row.recognitionMs,row.median.recognitionMs);
  const execution=change(row.executionMs,row.median.executionMs);
  const count=row.median.count;
  return {strength, f2lReading:tr({
    zh:`与近 ${count} 局相比，F2L 起手前合计${entry}，执行合计${execution}。两项中位数分别计算，差值不能直接相加。`,
    en:`Across F2L, entry was ${entry} and execution was ${execution}. Each uses its own median over ${count} solves, so the differences need not add up.`})};
}

/** One ranking for the report, text answer and practice handoff. A stage median is
 * descriptive only. It cannot establish a slowdown for a particular pair. */
export function wholeSolveCoaching(summary:ReconstructAssistantSummary,tr:Translate) {
  const {stages,evidence,timeMs:total}=summary;
  const {freePairs=0,comparisons=[],excluded=[]}=evidence??{};
  const eligible=summary.penalty==='DNF' || summary.penalty==='DNS' ? [] : stages.filter(s=>measured(s.stepMs) && s.stepMs>0 && !excluded.includes(s.label) &&
    !evidence?.skipped?.includes(s.label) && !(s.label==='OLL' && evidence?.skipped?.includes('PLL')));
  const impact=(c:Candidate)=>c.comparison?.repeated ? c.comparison.excessPerSolveMs??c.amount : c.amount;
  const ranked=eligible.flatMap(s=>candidates(s,comparisons)).sort((a,b)=>b.rank-a.rank || impact(b)-impact(a));
  const best:Candidate|undefined=ranked[0];
  const equal=eligible.find(s=>s.slot && s.refUserTurns!=null && s.refTurns!=null && s.refUserTurns<=s.refTurns);
  const {strength:phaseStrength,f2lReading}=phaseReadings(summary,tr);
  const strength=!eligible.length ? undefined : freePairs ? tr({zh:`十字完成时已带入 ${freePairs} 对 F2L。`,en:`The cross also solved ${freePairs} F2L pair(s).`})
    : phaseStrength ?? (equal && tr({zh:`${stageName(equal.label,tr)}的原解只用 ${equal.refUserTurns} 步，未超过同槽参考。`,en:`${equal.label} took ${equal.refUserTurns} moves, matching or beating its reference.`}));
  const before=eligible.reduce((n,s)=>n+(s.recognitionMs??0),0);
  const timing=eligible.length && eligible.length===stages.length && !excluded.length && total>0 && before<=total && eligible.every(s=>measured(s.recognitionMs))
    ? tr({zh:`各段起手前共 ${seconds(before)} 秒，占整局 ${(100*before/total).toFixed(1)}%。`,en:`Total time before execution across measured stages was ${seconds(before)} s (${(100*before/total).toFixed(1)}% of the solve).`}):undefined;
  if(!best){
    const heading=eligible.length ? tr({zh:'本局没有明显需要优先回看的片段',en:'No clear review target in this solve'})
      : tr({zh:'缺少可靠的分段用时',en:'Reliable stage timings unavailable'});
    const advice=eligible.length?tr({zh:'保持当前节奏，换新打乱继续记录。',en:'Keep your rhythm and record fresh scrambles.'}):undefined;
    return {heading,advice,priority:[heading,advice].filter(Boolean).join(' '),strength,timing,f2lReading};
  }
  const {stage,kind,clip,comparison}=best;
  const name=stageName(stage.label,tr);
  if(kind==='retrace' && stage.retrace) {
    const {first,last,shorter,original,history}=stage.retrace;
    const count=last-first+1, opening=first===stage.range?.first;
    const heading=opening ? tr({zh:`${name}，试着直接从 ${shorter[0]} 开始`,en:`Start ${name} directly with ${shorter[0]}`})
      : tr({zh:`${name}，试着跳过这 ${count} 个动作`,en:`Try ${name} without these ${count} turns`});
    const advice=opening?tr({zh:`开头转了 ${count} 下，又回到了原来的状态。跳过这段，按原解继续。`,
      en:`The first ${count} turns returned to the starting position. Skip them and continue with your solution.`})
      :tr({zh:`第 ${first} 到 ${last} 个动作回到了原来的状态。把前后两段直接连起来。`,
        en:`Turns ${first}–${last} returned to the same position. Link the moves on either side.`});
    const fact=tr({zh:`原解 ${original.length} 个记录动作，精简后 ${shorter.length} 个。`,en:`${original.length} recorded turns, ${shorter.length} after removing the return.`});
    const recent=history && history.matches>=3 ? tr({zh:`此前 ${history.matches} 局同类状态中有 ${history.returns} 局出现折返。`,
      en:`Returns appeared in ${history.returns} of ${history.matches} earlier solves with this layout.`}):'';
    const reason=tr({zh:`去掉第 ${first}–${last} 个记录动作，段末和整局结束时的状态都不变。无法据此判断原因或能省多少时间。`,
      en:`Removing turns ${first}–${last} preserves the stage and solve endpoints. Cause and time savings are unknown.`})+(recent?tr({zh:'',en:' '})+recent:'');
    const priority=tr({zh:`先回看 ${stage.label} 折返。${heading}。${advice}${reason}`,en:`Review ${stage.label} first. ${heading}. ${advice} ${reason}`});
    return {heading,advice,fact,reason,priority,strength,timing,f2lReading,review:{label:stage.label,kind,clip,comparison}};
  }
  const previous=stages[stages.indexOf(stage)-1];
  const link=kind==='entry' && clip && previous && previous.range && stage.range && previous.range.last+1===stage.range.first;
  const action=kind==='entry'?tr({zh:'起手',en:'entry'}):kind==='route'?tr({zh:'路线',en:'route'}):tr({zh:'执行',en:'execution'});
  const heading=kind==='entry' && stage.slot && link ? tr({
    zh:`${stageName(previous.label,tr)}到${name}，提前找下一对`,
    en:`Find ${name} before finishing ${stageName(previous.label,tr)}`})
    :kind==='entry' && stage.formula?tr({zh:`练 ${stage.formula.caseName} 的起手方向`,en:`Practise ${stage.formula.caseName} alignment`})
    :kind==='pause'?tr({zh:`把第 ${clip!.first}、${clip!.last} 个动作连起来`,en:`Link turns ${clip!.first} and ${clip!.last}`})
    :kind==='execution' && stage.slot?tr({zh:`单独练${name}的配对和入槽`,en:`Practise pairing and inserting ${name}`})
    :link?tr({zh:`先看${stageName(previous.label,tr)}到${name}的衔接`,en:`Review the transition from ${stageName(previous.label,tr)} to ${name}`})
    :tr({zh:`先看${name}的${action}`,en:`Review ${name} ${action}`});
  const advice=practice(best,tr);
  const share=Math.round(100*(stage.recognitionMs??0)/stage.stepMs!);
  const fact=kind==='route'?tr({zh:`原解 ${stage.refUserTurns} 步，同槽参考 ${stage.refTurns} 步。`,en:`Recorded ${stage.refUserTurns} HTM, same-slot reference ${stage.refTurns} HTM.`})
    :kind==='entry'?tr({zh:`起手前 ${seconds(stage.recognitionMs!)} 秒，占本段 ${share}%。`,en:`Entry took ${seconds(stage.recognitionMs!)} s (${share}% of this stage).`})
    :kind==='pause'?tr({zh:`第 ${clip!.first}–${clip!.last} 个动作间隔 ${seconds(clip!.ms)} 秒。`,en:`Moves ${clip!.first}–${clip!.last} were ${seconds(clip!.ms)} s apart.`})
    :tr({zh:`执行用时 ${seconds(stage.executionMs!)} 秒。`,en:`Execution took ${seconds(stage.executionMs!)} s.`});
  const metric=kind==='entry'?tr({zh:'起手前用时',en:'Time before execution'}):tr({zh:'执行',en:'Execution'});
  const basis=comparison?tr({
    zh:`${metric}比同类状态基线（${comparison.baselineCount} 局中位数 ${seconds(comparison.baselineMs)} 秒）慢 ${seconds(best.amount)} 秒。近期 ${comparison.slowerCount}/${comparison.recentCount} 局超过门槛（慢至少 ${seconds(comparison.thresholdMs)} 秒）。`,
    en:`${metric} was ${seconds(best.amount)} s above the matching median (${seconds(comparison.baselineMs)} s over ${comparison.baselineCount} solves). ${comparison.slowerCount}/${comparison.recentCount} recent solves were at least ${seconds(comparison.thresholdMs)} s slower.`})
    :kind==='route'?tr({zh:'步数按同槽 HTM 比较，少走几步不一定更快。',en:'Both routes use same-slot HTM. Fewer moves may not be faster.'})
    :kind==='entry'?tr({zh:'起手前用时超过本段一半，比实际执行更长。缺少同类基线，先核对这一局。',en:'Entry took longer than execution. Without a matching baseline, review this solve first.'})
    :tr({zh:'执行中相邻两步间隔超过半秒，先回看这里是否有调层或换手。',en:'Two turns during execution were over half a second apart. Check for alignment or a regrip.'});
  const caveat=kind==='entry'?tr({zh:'起手前可能包含调层或转体，不能直接算作停顿。',en:'Entry can include alignment and rotations, so it need not be idle time.'}):'';
  const reason=[basis,caveat].filter(Boolean).join(' ');
  const priority=tr({zh:`先回看 ${stage.label} ${action}。${fact}${reason}${advice}`,en:`Review ${stage.label} ${action} first. ${fact} ${reason} ${advice}`});
  return {heading,advice,fact,reason,priority,strength,timing,f2lReading,review:{label:stage.label,kind,clip,comparison}};
}

export function transferReading(comparison: import('./cfop-personal-baseline').F2lTransferComparison,
  tr:(copy:{zh:string;en:string})=>string) {
  const {before,after} = comparison;
  if (before.count<MIN_TRANSFER_SOLVES || after.count<MIN_TRANSFER_SOLVES) return;
  const changes = (['recognitionMs','executionMs'] as const).flatMap(metric => {
    const a=before[metric], b=after[metric];
    if (a==null || b==null) return [];
    const delta=Math.round(b-a), seconds=(Math.abs(delta)/1000).toFixed(3);
    const label=tr(metric==='recognitionMs'?{zh:'起手前用时',en:'Time before execution'}:{zh:'执行',en:'Execution'});
    return [label+tr(delta===0?{zh:'持平',en:' unchanged'}:delta>0
      ?{zh:'变长 '+seconds+' 秒',en:' longer by '+seconds+' s'}:{zh:'缩短 '+seconds+' 秒',en:' shorter by '+seconds+' s'})];
  });
  return changes.join(tr({zh:'，',en:', '}));
}

/** Compare two observed executions from distinct solves at the same slot. */
export function executionExamples(comparison: import('./cfop-personal-baseline').F2lTransferComparison) {
  const {before,after} = comparison;
  if (Math.min(before.count,after.count)<MIN_TRANSFER_SOLVES || before.executionMs==null ||
    after.executionMs==null || after.executionMs<=before.executionMs) return [];
  const sorted=[...after.hits].sort((a,b)=>b.executionMs-a.executionMs);
  for (const slow of sorted) {
    for (let index = sorted.length - 1; index >= 0; index--) {
      const fast = sorted[index];
      if (fast.slot === slow.slot && fast.solveId !== slow.solveId && fast.executionMs < slow.executionMs) {
        return [slow, fast];
      }
    }
  }
  return [];
}
