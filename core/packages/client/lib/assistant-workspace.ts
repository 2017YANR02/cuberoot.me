import type { AssistantAlgorithmCard } from '@cuberoot/shared/site-assistant';
import {persistItem} from './safe-storage';

export const quickTasks = [
  {value:'review',label:{zh:'今日复习',en:'Due today'},prompt:{zh:'查看我今天需要复习的公式。',en:'Show my algorithms due for review today.'}},
  {value:'course',label:{zh:'学习进度',en:'Course progress'},prompt:{zh:'查看我的课程学习进度。',en:'Show my course progress.'}},
] as const;

export type Origin={kind:'timer'|'alg'|'recon'|'sim'|'course'|'stats'|'competition'|'person'; subject?:string};
// Carry only an allowlisted public identifier across one navigation. Never persist URLs or page content.
export function assistantOrigin(path:string):Origin|undefined{
  const parts=path.replace(/^\/(?:zh|en)(?=\/)/,'').split(/[?#]/,1)[0].split('/').filter(Boolean);
  const [head,a,b]=parts;
  if(head==='alg')return {kind:'alg',subject:/^[a-z0-9-]{2,25}$/i.test(a??'')&&/^[a-z0-9-]{1,32}$/i.test(b??'')?a+' '+b:undefined};
  if(head==='sim'){
    const moves=new URLSearchParams(path.split('#',1)[0].split('?')[1]).get('alg')?.trim();
    const valid=moves&&moves.length<=120&&/^(?:(?:[URFDLB]w?|[urfdlbMESxyz])2?'?(?: +|$))+$/.test(moves);
    return valid?{kind:'sim',subject:moves}:{kind:'sim'};
  }
  if(head==='timer'||head==='recon'||head==='stats')return {kind:head};
  if(head==='learn'||head==='course'||(head==='platform'&&a==='courses'))return {kind:'course'};
  if(head==='wca'&&['person','persons'].includes(a)&&/^\d{4}[A-Z]{4}\d{2}$/i.test(b??''))return {kind:'person',subject:b};
  if(head==='wca'&&['comp','competition','competitions'].includes(a)&&/^[a-z0-9]{3,80}$/i.test(b??''))return {kind:'competition',subject:b};
  if(head==='wca')return {kind:'stats'};
}
let origin:{owner:string;page:Origin}|undefined;
export function rememberAssistantOrigin(owner:string,path:string){
  const page=assistantOrigin(path);
  origin=page?{owner,page}:undefined;
}
export function takeAssistantOrigin(owner:string){
  const page=origin?.owner===owner?origin.page:undefined;
  origin=undefined;
  return page;
}
export const events=['333','222','444','555','666','777','333oh'] as const;
export type CoachEvent=typeof events[number];
export type Preferences={
  hand?:'left'|'right'|'both';
  language?:'zh'|'en';
  typicalSeconds?:number;
  event:CoachEvent; goal:number; method:'CFOP'|'Roux'|'LBL'|'none'; detail:'brief'|'normal'|'full'};
export const defaults:Preferences={event:'333',goal:0,method:'none',detail:'normal'};
export function cleanPreferences(raw:unknown):Preferences|undefined{
  if(!raw||typeof raw!=='object')return;
  const {event,goal,method,detail,language,hand,typicalSeconds}=raw as Preferences;
  if(!events.includes(event)||!Number.isFinite(goal)||goal<0||goal>3600||
    !['none','CFOP','Roux','LBL'].includes(method)||!['brief','normal','full'].includes(detail))return;
  if(language!==undefined&&language!=='zh'&&language!=='en')return;
  if(hand!==undefined&&hand!=='left'&&hand!=='right'&&hand!=='both')return;
  if(typicalSeconds!==undefined&&(!Number.isFinite(typicalSeconds)||typicalSeconds<=0||typicalSeconds>3600))return;
  return {event,goal,method,detail,...(language&&{language}),...(hand&&{hand}),...(typicalSeconds&&{typicalSeconds})};
}
const profileKey=(owner:string)=>'cuberoot.assistant.profile.v1:'+owner;
export function readPreferences(owner:string){
  if(owner==='guest')return;
  try{return cleanPreferences(JSON.parse(localStorage.getItem(profileKey(owner))??'null'));}catch{return;}
}
export function rememberPreferences(owner:string,value?:Preferences){
  if(owner==='guest')return false;
  if(!value){try{localStorage.removeItem(profileKey(owner));return true;}catch{return false;}}
  const clean=cleanPreferences(value);
  return !!clean&&persistItem(profileKey(owner),JSON.stringify(clean));
}
export function caseTrainingLink({puzzle,set,caseId}:Pick<AssistantAlgorithmCard,'puzzle'|'set'|'caseId'>){
  if(!Number.isSafeInteger(caseId)||!caseId||caseId<1||!/^[a-z0-9-]+$/i.test(set)||!/^[a-z0-9]+$/i.test(puzzle)||set==='mix')return;
  return '/alg/'+puzzle+'/'+set+'/run?cases='+caseId+'&mode=train';
}
