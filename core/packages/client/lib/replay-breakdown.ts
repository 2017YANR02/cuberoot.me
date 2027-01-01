import type { ReconstructAssistantSummary as Summary, ReplayPairTrainingInput } from '@cuberoot/timer-ui/reconstruct-report';
import { recordingRotation, reviewAlg, reviewSlotYaw } from '@cuberoot/timer-ui/reconstruct/replay-view';
import { isCross, isF2l, isOll, isSolved } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { selectRoute } from './replay-route-choice';
import { executionProof, type ExecutionProof } from './replay-execution';
import { compactPairTurns, firstCorrection, inspectPairTrace, type PairCorrection, type PairTrace } from './replay-pair-trace';
import { displacedPair } from './replay-advanced-pairs';
import { f2lSlotFingerprint, isSlotSolved } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { applyScramble, facesEqual, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { countHtm, htmMoves } from '@cuberoot/shared/timer/reconstruct/htm';
import { outer } from './replay-outer-turns';
import type { SolveMove } from '@cuberoot/shared/timer/types';
import { inPracticeSlot, inViewerGrip, practiceSlot } from './replay-practice-view';

export type ReviewStage = Summary['stages'][number];
export type LibraryCase = {
  files?:import('@cuberoot/shared/alg').AlgFile[];
  name?:string; fingerprint?:string; literal?:string[]; candidates?:string[]; mirrored?:boolean;
  lines:string[]; preferred?:string; sources?:{name:string;lines:string[];diagram?:string}[];
  mirrors?:{name:string;lines:string[]}[];
  afterSetup?:(fingerprint:string)=>{name:string;lines:string[]}|undefined;
};
type Match = 'exact'|'variant'|'other'|'unknown'|'redundant'|'cross'|'block'|'auf'|'adjusted';
export type ReviewLine = {
  kind:'original'|'optimal'|'slot'|'block'|'library'|'shorter'|'preferred'|'recommended';
  alg:string; htm:number; sameEnd:boolean; losesPair?:boolean;
};
export type ReviewSplit = {
  /** A device span is not part of the timer result and cannot rank practice. */
  recordedMs?:number; grouped?:boolean;
  pause:number; motion:number; entry:number; inside:number;
  longest:number; at:number; firstGap:number;
};
export type PauseBounds={min:number;max:number;span:number;recorded:boolean};
export type ReviewRow = {
  label:string; slot?:string; first:number; last:number; ms:number|null; turns:number;
  bounds?:PauseBounds; split?:ReviewSplit; setup:string; lines:ReviewLine[]; match:Match;
  proof?:ExecutionProof; correction?:PairCorrection;
  finalAuf?:string; continuation?:Extract<PairTrace,{kind:'transition'}>; mirrorExecution?:string; executionCase?:string;
  displaced?:ReturnType<typeof displacedPair>; candidates?:string[]; mirrored?:boolean; combined?:boolean;
  /** A diagram or a transition can identify a position without identifying a library ID. */
  pairClass?:'execution'|'diagram'|'position'|'transition';
  /** An order preference among commuting variants is not a training ID. */
  orderedCase?:string;
  caseName?:string; reducedMatch?:boolean; localTurns:number;
  training:'cross'|'transition'|'recognition'|'execution'|'routes'|'retrace'|'maintain';
  baseline?:{ms:number; count:number; metric:'recognitionMs'|'executionMs'; repeated:boolean; delta:number};
  keepOriginal?:boolean;
  pattern?:import('./replay-trends').ReviewPattern;
  rank:number;
};
export type SolveReview = {
  windows?:import('./replay-trends').ReviewWindow[];
  retryInput?:Pick<ReplayPairTrainingInput,'untimed'|'f2lReference'>;
  sources?:import('./replay-review-cases').ReviewSource[];
  rows:ReviewRow[]; focus:string; turns:number; records:number; median?:number;
  partial:boolean; threshold?:number; free:number; skipped:string[];
};

const face=/^[URFDLB](?:2'?|'?)$/;
const slots=['FR','BR','BL','FL'] as const;
const auf=['','U','U2',"U'"];
const turnRecords=(tokens:string[])=>tokens.map((m,ts)=>({m,ts}));
const counted=(tokens:string[])=>htmMoves(turnRecords(tokens)).map(x=>x.m.replace("2'","2"));
const run=(state:CubeFaces,seq:string[])=>seq.reduce((cube,m)=>applyOneToken(cube,m),state);
const duration=(ms:number)=>Number.isFinite(ms)&&ms>0;
const median=(samples:number[])=>{
  const a=samples.sort((a,b)=>a-b);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2;
};

// Every gap belongs to the stage containing its second turn. First turn starts
// the clock. Never charge AUF or recognitionMs again as a separate pause.
export function reviewClock(moves:SolveMove[],stages:ReviewStage[],excluded:string[]){
  const intervals=moves.map(({ts},i)=>i?ts-moves[i-1].ts:0);
  const valid=new Map<string,number[]>();
  const secondary=new Map<string,{gaps:number[];span:number;recorded:boolean;grouped:boolean}>();
  for(const {range,label,stepMs,cumulativeMs} of stages){
    if(!range || excluded.includes(label) || !stepMs || !duration(stepMs))continue;
    const {first,last,startMs}=range;
    const gaps=intervals.slice(first-1,last);
    if(!gaps.length || gaps.some((g,i)=>!(i===0&&first===1)&&!duration(g)) ||
      moves[last-1]?.ts!==cumulativeMs || startMs!==moves[Math.max(first-2,0)]?.ts ||
      Math.abs(gaps.reduce((a,b)=>a+b,0)-stepMs)>1)continue;
    valid.set(label,gaps);
  }
  // Reconstruct only bounded intervals, never individual missing timestamps.
  // This second pass cannot influence the reference cadence of clean rows.
  for(const {range,label,stepMs,clockIssues} of stages){
    if(!range || !excluded.includes(label) || !clockIssues?.length ||
      clockIssues.some(i=>i!=='after-timer' && i!=='shared-timestamp'))continue;
    const {first,last,startMs}=range;
    const recorded=clockIssues.includes('after-timer');
    if(first<1 || last<first || last>moves.length || (recorded && last!==moves.length) ||
      startMs!==moves[Math.max(first-2,0)].ts || (first>1 && !duration(intervals[first-1])) ||
      (last<moves.length && !duration(intervals[last])))continue;
    const gaps=intervals.slice(first-1,last);
    const span=moves[last-1].ts-startMs;
    if(!duration(span) || !recorded && (stepMs==null || Math.abs(stepMs-span)>1e-6) ||
       gaps.some(g=>!Number.isFinite(g)||g<0))continue;
    const grouped=gaps.some((g,i)=>g===0 && (i>0 || first>1));
    if(grouped && !clockIssues.includes('shared-timestamp'))continue;
    secondary.set(label,{gaps,span,recorded,grouped});
  }
  const samples=Array.from(valid.values()).flat().filter(duration);
  const base=samples.length>=8?median(samples):undefined;
  const threshold=base===undefined?undefined:Math.max(250,base*3);
  const splits=new Map<string,ReviewSplit>();
  const bounds=new Map<string,PauseBounds>();
  if(base && threshold)for(const s of stages){
    const recovery=secondary.get(s.label);
    const gaps=valid.get(s.label)??recovery?.gaps;
    const span=recovery?.span??s.stepMs;
    if(!gaps || !s.range || !span)continue;
    const excess=gaps.map(g=>g>=threshold?g-base:0);
    const pause=excess.reduce((a,b)=>a+b,0);
    // A batch of n turns with total gap g can hide up to n-1 intervals
    // below threshold. Concentrating g in a single gap maximises pause.
    // Bound the sum over all possible partitions rather than inventing timestamps.
    if(recovery?.grouped && gaps.some((g,i)=>g>=threshold && gaps[i+1]===0)){
      let min=0;
      for(let i=0;i<gaps.length;i++){
        const gap=gaps[i];
        if(gap<threshold)continue;
        let count=1;
        while(gaps[i+count]===0)count++;
        if(gap>=threshold*count)min+=gap-(count-1)*threshold-base;
      }
      bounds.set(s.label,{min,max:pause,span,recorded:recovery.recorded});
      continue;
    }
    const longest=Math.max(...gaps);
    splits.set(s.label,{...(recovery?.recorded && {recordedMs:span}),...(recovery?.grouped && {grouped:true}),
      pause,motion:Math.max(0,span-pause),entry:excess[0],inside:pause-excess[0],
      firstGap:gaps[0],longest,at:s.range.first+gaps.indexOf(longest)});
  }
  return {median:base,threshold,splits,bounds};
}

// Canonicalise only commuting opposite faces, never infer a match solely from
// the end state. This keeps different ways of solving the same case distinct.
function commuting(line:string[]){
  const blocks:string[][]=[];
  const axis=(m:string)=>['UD','LR','FB'].find(a=>a.includes(m[0]));
  for(const m of line){
    const prev=blocks.at(-1);
    if(prev && axis(prev[0])===axis(m))prev.push(m);
    else blocks.push([m]);
  }
  return blocks.map(b=>b.sort().join(' ')).join(' ');
}

function routes(stage:ReviewStage, setup:string, raw:string[], library?:LibraryCase){
  const start=applyScramble(3,setup);
  const target=run(start,raw);
  const fp=stage.slot && f2lSlotFingerprint(start,'FR');
  const displaced=fp?displacedPair(fp):undefined;
  if(stage.slot && ((library?.fingerprint && library.fingerprint!==fp) ||
    (stage.fingerprint && stage.fingerprint!==fp)))library=undefined;
  const combined=stage.label==='OLL' && !!stage.position && !stage.formula;
  const alignment=stage.label==='PLL' && isOll(start) && !isSolved(start) &&
    auf.slice(1).find(m=>isSolved(applyOneToken(start,m)));
  const preserved=slots.filter(id=>id!=='FR' && isSlotSolved(start,id));
  const done=(f:CubeFaces)=>stage.slot?isCross(f)&&isSlotSolved(f,'FR')&&
    (facesEqual(f,target)||preserved.every(id=>isSlotSolved(f,id))):
    stage.label==='Cross'?isCross(f):stage.label==='F2L'?isF2l(f):stage.label==='OLL'&&!combined?isOll(f):isSolved(f);
  if(!done(target))return;
  const lines:ReviewLine[]=[];
  const original=counted(raw);
  const last=original.at(-1);
  const finalAuf=stage.key==='zbll' && last?.startsWith('U') && isSolved(target)?last:undefined;
  // Consecutive quarter turns can encode a half turn. A reversal or a third
  // notification on the same face is extra work even if HTM cancels it out.
  const extra=raw.some((m,i)=>i>0 && raw[i-1][0]===m[0] &&
    (raw[i-1]!==m || m.includes('2') || raw[i-2]?.[0]===m[0]));
  const exact=original.join(' '), variant=commuting(original);
  const add=(kind:ReviewLine['kind'],tokens:string[])=>{
    const alg=tokens.join(' ');
    if(!alg || lines.some(l=>l.alg===alg))return;
    const end=run(start,tokens);
    if(!done(end))return;
    const losesPair=(stage.label==='Cross'||stage.slot) && slots.some(id=>isSlotSolved(target,id)&&!isSlotSolved(end,id));
    const line={alg,kind,htm:countHtm(turnRecords(tokens)),sameEnd:facesEqual(end,target),...(losesPair && {losesPair:true})};
    lines.push(line);
    return line;
  };
  add('original',raw);
  const shorter=stage.retrace?.shorter;
  if(shorter && stage.retrace?.original.join(' ')===raw.join(' ') && facesEqual(target,run(start,shorter)))add('shorter',shorter);
  const ref=stage.playbackReference && outer(stage.playbackReference);
  const viewed=ref && inViewerGrip(ref.join(' '),practiceSlot(stage.slot))?.split(' ');
  const isCrossStage=stage.label==='Cross';
  const isBlock=stage.label==='F2L';
  if(viewed && viewed.every(m=>face.test(m))){
    const turns=countHtm(turnRecords(viewed));
    const comparable=!isCrossStage && !stage.slot || stage.refTurns===turns;
    if(comparable && (!isCrossStage || turns<=original.length)){
      const kind=isCrossStage?'optimal':stage.slot?'slot':isBlock?'block':'library';
      if(counted(viewed).join(' ')===exact && (isCrossStage||stage.slot||isBlock)){
        lines.push({kind,htm:turns,alg:viewed.join(' '),sameEnd:true});
      }else add(kind,viewed);
    }
  }
  let match:Match=isCrossStage?'cross':isBlock?'block':'unknown';
  const choices=new Map<string,{seq:string[];cost:number;preferred:boolean}>();
  let proof:ExecutionProof|undefined;
  let reducedMatch=false;
  const matchingNames=new Set<string>(), orderedNames=new Set<string>();
  const compatible=new Set<string>();
  let continuation:ReviewRow['continuation'];
  let mirrorExecution:string|undefined;
  let correction:PairCorrection|undefined;
  if(alignment){
    if(raw.every(m=>m[0]==='U'))match='auf';
    else add('shorter',[alignment]);
  }else if(library){
    const cleaned=lines.some(l=>l.kind==='shorter') && shorter && counted(shorter).join(' ');
    const pll=stage.label==='PLL'||stage.key==='zbll'||combined;
    const angles=(!stage.slot && !extra && !isCrossStage && !isBlock) ? (['FL','BL','BR'] as const).map(slot=>({
      slot,body:commuting(inViewerGrip(exact,slot)!.split(' ')),
    })) : [];
    // Keep provenance when several cases publish the same algorithm.
    const sources=new Map<string,Set<string>>();
    for(const source of library.sources??[])for(const line of source.lines){
      const names=sources.get(line)??new Set<string>();
      names.add(source.name);
      sources.set(line,names);
    }
    let usable=false;
    for(const alg of library.lines){
      const turns=outer(alg);
      if(!turns)continue;
      for(const pre of auf){
        const startLine=counted([...(pre?[pre]:[]),...turns]);
        if(!startLine.length)continue;
        // The same last-layer algorithm may be executed from a different
        // holding angle. Match the full trace including AUF, then replay
        // back in the observed frame before accepting a variant.
        if(angles.length && match!=='exact' && match!=='variant'){
          for(const post of (pll?auf:[''])){
            const candidate=post?counted([...startLine,post]):startLine;
            const body=commuting(candidate);
            const angle=angles.find(a=>a.body===body);
            if(!angle)continue;
            const actual=inPracticeSlot(candidate.join(' '),angle.slot).split(' ');
            if(actual.every(m=>face.test(m)) && facesEqual(run(start,actual),target)){
              match='variant';
              usable=true;
              break;
            }
          }
        }
        const end=run(start,startLine);
        for(const post of (pll?auf:[''])){
          const final=post?applyOneToken(end,post):end;
          if(!done(final))continue;
          usable=true;
          for(const name of sources.get(alg)??[])compatible.add(name);
          const seq=post?counted([...startLine,post]):startLine;
          if(!seq.length)continue;
          const key=seq.join(' ');
          if(facesEqual(final,target)){
            if(!extra && commuting(seq)===variant){
              for(const name of sources.get(alg)??[]){
                matchingNames.add(name);
                if(key===exact)orderedNames.add(name);
              }
            }
            if(!extra && (!library.literal || library.literal.includes(alg)) && !library.mirrored && key===exact && !/[MESxyzurfdlbw]/.test(alg))match='exact';
            else if(!extra && match!=='exact' && commuting(seq)===variant)match='variant';
            if(key===cleaned)reducedMatch=true;
          }
          if(key===exact && !extra)continue;
          // Use step count, setup adjustments and same-end continuation as
          // tie breakers. Personal preferences are kept as a separate option.
          const cost=seq.length+(pre?0.3:0)+(post?0.3:0)+(facesEqual(final,target)?0:0.5);
          const old=choices.get(key);
          choices.set(key,{seq,cost:Math.min(old?.cost??Infinity,cost),preferred:old?.preferred||library.preferred===alg});
        }
      }
    }
    if(usable && match==='unknown')match='other';
    if(library.files && (match==='other'||match==='unknown')){
      proof=executionProof(library.files,start,target,raw,stage.label);
      if(proof){
        usable=true;
        const edit=firstCorrection(raw);
        const reduced=compactPairTurns(raw)?.moves;
        if(edit && reduced && facesEqual(run(start,reduced),target)){
          reducedMatch=true;
          if(!lines.some(l=>l.kind==='shorter')){
            correction=edit;
            add('shorter',reduced);
            match='adjusted';
          }
        }else match='variant';
      }
    }
    if(stage.slot && library.fingerprint && (match==='other'||match==='unknown')){
      const trace=inspectPairTrace(start,target,raw,library);
      if(trace?.kind==='reduced'){
        reducedMatch=true;
        if(!lines.some(l=>l.kind==='shorter')){
          match='adjusted';
          correction=trace.correction;
          add('shorter',trace.moves);
        }
      }else if(trace?.kind==='mirror'){
        match='variant';
        mirrorExecution=trace.name;
      }else if(trace?.kind==='transition')continuation=trace;
    }
    if(!usable && (library.fingerprint || combined))library=undefined;
    const candidates=[...choices.values()].sort((a,b)=>a.cost-b.cost);
    const safe=candidates.find(c=>c.seq.length<original.length && facesEqual(run(start,c.seq),target));
    const best=safe??candidates[0], preferred=candidates.find(c=>c.preferred);
    if(best && (best.seq.length<original.length || match==='other'))add('recommended',best.seq);
    if(preferred)add('preferred',preferred.seq);
  }
  if(stage.zbll?.disposition==='executed' && stage.key==='zbll' && viewed &&
    facesEqual(run(start,viewed),target) && commuting(counted(viewed))===variant && match!=='exact'){
    // Preserve visible corrections in the trace, even when the library
    // correctly identified the body of a single last-layer algorithm.
    match=extra?'adjusted':'variant';
  }
  if(match!=='adjusted' && lines.some(l=>l.kind==='shorter'))match='redundant';
  const executionCase=library?.candidates && matchingNames.size===1?[...matchingNames][0]:undefined;
  const viable=library?.candidates?.filter(name=>compatible.has(name));
  const candidates=viable && viable.length>1?viable:undefined;
  const orderedCase=candidates && matchingNames.size>1 && orderedNames.size===1?[...orderedNames][0]:undefined;
  const diagrams=new Set(library?.sources?.filter(s=>compatible.has(s.name)).map(s=>s.diagram));
  const pairClass:ReviewRow['pairClass']=executionCase?'execution':
    continuation?.matched && !library?'transition':candidates?
      (diagrams.size===1 && !diagrams.has(undefined)?'diagram':'position'):undefined;
  return {lines,match,proof,reducedMatch,displaced,combined,finalAuf,continuation,mirrorExecution,correction,executionCase,orderedCase,pairClass,mirrored:library?.mirrored,candidates,
    caseName:alignment?'AUF':executionCase??(viable?.length===1?viable[0]:library?.name)??stage.formula?.caseName};
}

export function buildSolveReview(summary:Summary,context:ReplayPairTrainingInput,cases:Map<string,LibraryCase>){
  return context.origin && reviewRecording(summary,context,context.origin.solve,cases);
}

export function reviewRecording(summary:Summary,context:Pick<ReplayPairTrainingInput,'untimed'|'f2lReference'>,
    solve:{scramble:string;moves?:SolveMove[];reconOk?:boolean},cases:Map<string,LibraryCase>):SolveReview|undefined{
  const moves=solve.moves;
  if(!solve || !moves?.length || !summary.evidence?.wholeSolve || summary.method?.toUpperCase()!=='CFOP' ||
    solve.reconOk===false || summary.penalty==='DNF'||summary.penalty==='DNS'||moves.some(m=>!face.test(m.m)) ||
    !isSolved(applyScramble(3,[solve.scramble,...moves.map(m=>m.m)].join(' '))))return;
  const stages=[...summary.stages,...context.untimed??[]].filter(s=>s.range && (s.stepMs==null || duration(s.stepMs)))
    .sort((a,b)=>a.range!.first-b.range!.first);
  const excluded=summary.evidence.excluded??[];
  const clock=reviewClock(moves,stages,excluded);
  const rotation=summary.reviewRotation??recordingRotation({scramble:solve.scramble,moves});
  const rows:ReviewRow[]=[];
  function makeRow(stage:ReviewStage,split?:ReviewSplit){
    const {first,last}=stage.range!;
    if(first<1 || last<first || last>moves!.length || !Number.isInteger(first) || !Number.isInteger(last))return;
    const tokens=moves!.slice(first-1,last).map(m=>m.m);
    const rawSetup=[solve!.scramble,...moves!.slice(0,first-1).map(m=>m.m)].join(' ');
    const view=reviewAlg(rawSetup,tokens.join(' '),rotation,true);
    const setup=[view.setup,reviewSlotYaw[stage.slot??'']].filter(Boolean).join(' ');
    const line=inViewerGrip(view.alg,practiceSlot(stage.slot))?.split(' ');
    if(!line || line.length!==tokens.length || line.some(m=>!face.test(m)))return;
    const detail=routes(stage,setup,line,cases.get(stage.label));
    if(!detail)return;
    const localTurns=detail.lines[0].htm;
    const turns=stage.turns??localTurns;
    const selected=selectRoute(detail.lines);
    const gain=localTurns-selected.htm;
    const candidates=(summary.evidence?.comparisons??[]).filter(c=>c.label===stage.label).map(c=>{
      const value=stage[c.signal];
      return {...c,delta:value==null?0:value-c.baselineMs};
    }).sort((a,b)=>Number(b.repeated)-Number(a.repeated)||b.delta-a.delta);
    const c=candidates[0];
    const baseline=c && {metric:c.signal,ms:c.baselineMs,count:c.baselineCount,repeated:c.repeated,delta:c.delta};
    const repeated=c?.repeated && c.delta>=c.thresholdMs;
    const entry=split?.entry??0, inside=split?.inside??0;
    let training:ReviewRow['training']='maintain',rank=0;
    if(stage.stepMs!=null && !excluded.includes(stage.label) && stage.label!=='F2L' && !detail.combined && detail.match!=='auf' && detail.caseName!=='AUF'){
      if(detail.match==='redundant' && selected.kind==='shorter' && !repeated){
        training='retrace';rank=3200+gain;
      }else if(split && (entry || inside || repeated || (c && c.delta>=c.thresholdMs))){
        const transition=(repeated || (!entry && !inside))?c?.signal==='recognitionMs':entry>inside;
        training=stage.label==='Cross'?'cross':transition?(stage.slot?'transition':'recognition'):'execution';
        rank=(repeated?4000:2000)+Math.min(999,Math.max(entry,inside,c?.delta??0));
      }
      if(gain && (training==='maintain' || (selected.sameEnd && gain>=2 && rank<2400))){
        training=stage.label==='Cross'?'cross':'routes';rank=(selected.sameEnd?2800:1000)+gain;
      }
    }
    return {label:stage.label,slot:stage.slot,first,last,ms:stage.stepMs,setup,turns,localTurns,
      split,bounds:clock.bounds.get(stage.label),...detail,training,rank,baseline} satisfies ReviewRow;
  }
  for(const stage of stages){
    const row=makeRow(stage,clock.splits.get(stage.label));
    if(row)rows.push(row);
  }
  if(!rows.length)return;
  const partial=rows.some((r,i)=>r.ms==null || r.first!==(rows[i-1]?.last??0)+1)||rows.at(-1)!.last!==moves.length;
  const focus=[...rows].sort((a,b)=>b.rank-a.rank)[0].label;
  const free=summary.evidence.freePairs??0;
  const pairs=rows.filter(r=>r.slot);
  if(pairs.length && pairs.length+free===4 && pairs.every((r,i)=>!i||pairs[i-1].last+1===r.first)){
    const first=pairs[0].first,last=pairs.at(-1)!.last;
    const sum=(fn:(r:ReviewRow)=>number)=>pairs.reduce((a,b)=>a+fn(b),0);
    const ms=pairs.every(r=>r.ms!=null)?sum(r=>r.ms!):null;
    const longest=pairs.reduce((a,b)=>(b.split?.longest??0)>(a.split?.longest??0)?b:a);
    const block=makeRow({label:'F2L',range:{first,last,startMs:moves[first-2]?.ts??0},turns:sum(r=>r.turns),
      stepMs:ms,cumulativeMs:moves[last-1].ts,recognitionMs:null,executionMs:null,playbackReference:context.f2lReference},
      pairs.every(r=>r.split && !r.split.recordedMs)?{...longest.split!,grouped:pairs.some(r=>r.split?.grouped),entry:sum(r=>r.split!.entry),inside:sum(r=>r.split!.inside),
        pause:sum(r=>r.split!.pause),motion:sum(r=>r.split!.motion)}:undefined);
    if(block && ms!=null && pairs.some(r=>r.bounds) && pairs.every(r=>r.split||r.bounds)){
      block.bounds={min:sum(r=>r.bounds?.min??r.split!.pause),max:sum(r=>r.bounds?.max??r.split!.pause),span:ms,recorded:false};
    }
    if(block)rows.splice(rows.indexOf(pairs[0]),0,block);
  }
  return {rows,focus,partial,turns:countHtm(moves),records:moves.length,median:clock.median,
    threshold:clock.threshold,free,skipped:summary.evidence.skipped??[]} satisfies SolveReview;
}
