import {getAuthUser,getRolePreview} from './auth-store';
import {assistantOwner} from './assistant-conversations';
import {persistItem} from './safe-storage';

// A one-use local handoff. No session, scramble or recording travels in a URL.
const prefix='assistant-timer-intent:';
export function coachTimerLink(owner:string,session:string,event:string,solveId?:string){
  const id=crypto.randomUUID();
  if(getRolePreview()||owner==='guest'||assistantOwner(getAuthUser())!==owner)return;
  try{
    for(const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
      try{if(JSON.parse(localStorage.getItem(k)??'null')?.expires<Date.now())localStorage.removeItem(k);}catch{/* ignore invalid entries */}
    }
  }catch{return;}
  if(persistItem(prefix+id,JSON.stringify({owner,session,event,solveId,expires:Date.now()+120000})))
    return '/timer?'+new URLSearchParams({event,coachSession:id,source:'random'});
}
export function takeCoachTimerLink(id:string,event:string){
  if(!/^[a-f0-9-]{36}$/.test(id)||getRolePreview()||!getAuthUser())return;
  try{
    const intent=JSON.parse(localStorage.getItem(prefix+id)??'null');
    if(!intent||intent.owner!==assistantOwner(getAuthUser())||intent.event!==event||
      typeof intent.session!=='string'||!(intent.expires>Date.now()))return;
    localStorage.removeItem(prefix+id);
    return intent as {session:string;solveId?:string};
  }catch{return;}
}
