import {cfopFormulaTarget} from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import {algCaseDetailHref,buildCaseSlugMap} from '@cuberoot/shared/recon/alg-case-link';
import {readPreferredAlgItems} from './alg-preferred-algs';
import {loadLibrarySource} from './alg-library-cache';
import {replayFormulaCard} from './replay-formula-training';
import {caseKey} from './trainer-case-key';
import type {Drill} from './assistant-coach-analysis';

export type Destination={set:string; id:number; key:string; href:string; name:string; mix?:number[]};
export async function destination(d:Drill):Promise<Destination|undefined>{
  if(d.fingerprint&&d.stage==='f2l'){
    const {recordedPairCase}=await import('./replay-f2l-training');
    const target=await recordedPairCase(d.fingerprint);
    if(!target)return;
    const data=await loadLibrarySource('3x3',target.set);
    const items=data.cases.filter(c=>c.id===target.id);
    const slug=buildCaseSlugMap(data.cases,target.set).byId.get(target.id);
    if(items.length===1&&slug)return {...target,key:caseKey(items[0]),href:algCaseDetailHref('3x3',target.set,slug)};
    return;
  }
  if(!d.label||!(d.stage==='oll'||d.stage==='pll'))return;
  const target=cfopFormulaTarget(d.stage,d.label);
  if(!target)return;
  const data=await loadLibrarySource('3x3',target.set);
  const preferences=readPreferredAlgItems('3x3',target.set);
  const card=replayFormulaCard(data,target,preferences);
  if(!card||data.cases.filter(c=>c.id===card.caseId).length!==1)return;
  const siblings=target.set==='pll'&&['Ua','Ub','H','Z'].includes(target.caseName)?['Ua','Ub','H','Z']:
    target.set==='pll'&&/^J[ab]$/.test(target.caseName)?['Ja','Jb']:[];
  const mix=siblings.map(caseName=>replayFormulaCard(data,{set:'pll',caseName},preferences)?.caseId)
    .filter((id):id is number=>!!id);
  return {set:target.set,id:card.caseId,key:card.trainerKey,href:card.href,name:card.name,
    mix:mix.length===siblings.length&&mix.length>1&&new Set(mix).size===mix.length?mix:undefined};
}
