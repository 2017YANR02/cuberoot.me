import type { ReplayPairTrainingInput, ReconstructAssistantSummary } from '@cuberoot/timer-ui/reconstruct-report';
import { advancedPair, displacedPair } from './replay-advanced-pairs';
import { f2lCaseIndex } from './recon-f2l-links';
import { resolveCaseSlug } from './alg_case_link';
import { isPublicTrainingSet, type AlgFile } from '@cuberoot/shared/alg';
import { replayFormulaCard } from './replay-formula-training';
import { findPreferredAlg, preferredAlgSlot, readPreferredAlgItems } from './alg-preferred-algs';
import { loadLibrarySource } from './alg-library-cache';
import { respectPractice } from './replay-route-choice';
import { applyTrends, reviewWindows } from './replay-trends';
import { reviewRecording, type SolveReview, type LibraryCase, type ReviewStage } from './replay-breakdown';

type Read=(set:string)=>Promise<AlgFile>;
const read:Read=set=>loadLibrarySource('3x3',set);
function standardLookup(file?:AlgFile){
  const index=file && f2lCaseIndex(file,'f2l');
  return (fp:string)=>{
    const hits=index?.get(fp);
    if(file && hits?.size===1)return resolveCaseSlug(file.cases,[...hits][0].split('/').at(-1)!,'3x3','f2l');
  };
}

export async function reviewLibraryCase(stage:ReviewStage, onPrimary?:(value:LibraryCase)=>void,load:Read=read):Promise<LibraryCase|undefined>{
  if(stage.fingerprint && displacedPair(stage.fingerprint)){
    const standardRead=load('f2l').catch(()=>undefined);
    const file=await load('adv-f2l').catch(()=>undefined);
    const match=file && advancedPair(file,stage.fingerprint);
    const primary:LibraryCase=match?{
      name:match.id?match.names[0]:undefined,candidates:match.id?undefined:match.names,sources:match.sources,
      mirrored:match.mirrored,mirrors:match.mirrors,literal:match.literal,lines:match.lines,
      fingerprint:stage.fingerprint,
    }:{fingerprint:stage.fingerprint,lines:[]};
    // The optional standard library must not lose the advanced match if
    // preparation reaches its deadline during a slow second read.
    if(match)onPrimary?.(primary);
    const standard=await standardRead;
    return {...primary,afterSetup:continuations(standard)};
  }
  const formula=stage.formula??stage.position;
  const set=stage.fingerprint?'f2l':formula?.set;
  if(!set)return;
  const extra=set==='f2l'?['psf2l',...(stage.label==='F4'?['wv','vls','zbls']:[])]:
    set==='oll'||set==='pll'?['2-look-'+set]:[];
  const more=Promise.all(extra.map(s=>load(s).catch(()=>undefined)));
  const file=await load(set);
  const preferences=readPreferredAlgItems('3x3',set);
  const id=formula && replayFormulaCard(file,formula,preferences)?.caseId;
  const item=stage.fingerprint?standardLookup(file)(stage.fingerprint):file.cases.find(c=>c.id===id);
  if(!item)return;
  const preferred=findPreferredAlg(item.algs[0]??[],preferences[preferredAlgSlot(item)]);
  const primary:LibraryCase={name:set==='pll'?item.name:formula?.caseName??item.name,
    lines:item.algs.flat().map(a=>a.alg),preferred:preferred?.alg,
    ...(stage.fingerprint && {fingerprint:stage.fingerprint,afterSetup:continuations(file)}),
    files:[file]};
  onPrimary?.(primary);
  return {...primary,files:[file,...(await more).filter((f):f is AlgFile=>!!f)]};
}

function continuations(file?:AlgFile){
  const lookup=standardLookup(file);
  return (fp:string)=>{
    const item=lookup(fp);
    if(item)return {name:item.name,lines:item.algs.flat().map(a=>a.alg)};
  };
}

export type ReviewSource={set:string; status:'ready'|'invalid'|'offline'|'403'|'timeout'; revision?:string; count?:number};

export async function readReviewSets(stages:ReviewStage[],fresh=false){
  const cases=new Map<string,LibraryCase>();
  const requests=new Map<string,Promise<AlgFile>>();
  const files=new Map<string,AlgFile>();
  const sources=new Map<string,ReviewSource>();
  const load:Read=set=>{
    const cached=requests.get(set);
    if(cached)return cached;
    sources.set(set,{set,status:'timeout'});
    const job=loadLibrarySource('3x3',set,fresh).then(file=>{
      if(!isPublicTrainingSet(file,set)){
        sources.set(set,{set,status:'invalid'});
        throw Error('Invalid review library');
      }
      files.set(set,file);
      sources.set(set,{set,status:'ready',revision:file.scrapedAt,count:file.cases.length});
      return file;
    },error=>{
      const errors=error instanceof AggregateError?error.errors:[error];
      sources.set(set,{set,status:errors.some(e=>/\b403\b/.test(String(e)))?'403':'offline'});
      throw error;
    });
    requests.set(set,job);
    return job;
  };
  const jobs=stages.map(async stage=>{
    const match=await reviewLibraryCase(stage,primary=>cases.set(stage.label,primary),load);
    if(match)cases.set(stage.label,match);
  });
  // One offline library must never block a solve or invalidate the other sets.
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    await Promise.race([Promise.allSettled(jobs),new Promise(resolve=>{timer=setTimeout(resolve,2400);})]);
  }finally{clearTimeout(timer);}
  return {cases:new Map(cases),sources:[...sources.values()],files:new Map(files)};
}

export async function prepareSolveReview(summary:ReconstructAssistantSummary,context:ReplayPairTrainingInput){
  if(summary.method?.toUpperCase()!=='CFOP' || !summary.evidence?.wholeSolve)return;
  const {cases,sources,files}=await readReviewSets([...summary.stages,...context.untimed??[]]);
  if(!context.origin)return;
  const {solve}=context.origin;
  const review=reviewRecording(summary,context,solve,cases);
  if(!review)return;
  const identify=standardLookup(files.get('f2l'));
  const advanced=files.get('adv-f2l');
  if(context.history && summary.evidence.selected==null){
    applyTrends(review,reviewWindows(context.history,solve,summary.stages,fp=>{
      if(!advanced || !displacedPair(fp))return identify(fp)?.name;
      const item=advancedPair(advanced,fp);
      if(item?.id && !item.mirrored)return item.names[0];
    }));
  }
  return {...review,sources,retryInput:{untimed:context.untimed,f2lReference:context.f2lReference}};
}

export async function retryReview(summary:ReconstructAssistantSummary,previous:SolveReview,
    recording:import('./assistant-conversations').ReplayRecording){
  const retryInput=previous.retryInput??{};
  const {cases,sources}=await readReviewSets([...summary.stages,...retryInput.untimed??[]],true);
  // Never replace a usable result with a partial retry that lost another set.
  const ready=new Set(sources.filter(s=>s.status==='ready').map(s=>s.set));
  if(previous.sources?.some(s=>s.status==='ready' && !ready.has(s.set)))return;
  const review=reviewRecording(summary,retryInput,recording,cases);
  if(!review)return;
  applyTrends(review,previous.windows??[]);
  respectPractice(review,summary.stages);
  return {...review,sources,retryInput};
}
