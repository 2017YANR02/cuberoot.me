import {apiUrl, SITE_READER_HEADERS} from './api-base';
import type {AlgFile} from '@cuberoot/shared/alg';

// Only serve named public training sets. Never forward credentials or admin parameters.
const allowed = new Set(['pll','oll','f2l','adv-f2l','cmll','oh-cmll','zbll','coll','ollcp','ell','2-look-oll','2-look-pll']);
export function publicTrainingSet(value:unknown,set:string):value is AlgFile {
  const file=value as AlgFile;
  if(!allowed.has(set)||file?.puzzle!=='3x3'||file.set!==set||!Array.isArray(file.cases)||!file.cases.length)return false;
  if((set==='pll'&&file.cases.length!==21)||(set==='oll'&&file.cases.length!==57))return false;
  const ids=new Set<number>();
  return file.cases.every(c=>{
    if(!c?.id||!Number.isSafeInteger(c.id)||c.id<1||ids.has(c.id)||typeof c.name!=='string'||!c.name.trim()||
      !Array.isArray(c.algs)||!c.algs.some(a=>Array.isArray(a)&&a.length)||!c.algs.every(a=>Array.isArray(a)&&
        a.every(item=>typeof item?.alg==='string'&&item.alg.trim())))return false;
    ids.add(c.id);
    return true;
  });
}


// Match the site's public snapshot reader. Share only concurrent reads so
// edits are visible on the next request and an outage cannot poison the cache.
const pending = new Map<string,Promise<string>>();
async function readLive(set:string) {
  const response=await fetch(apiUrl('/v1/alg/sets/3x3/'+set),{
    headers:SITE_READER_HEADERS,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3500),
  });
  if(!response.ok){
    await response.body?.cancel();
    throw new Error('Public formula HTTP '+response.status);
  }
  const data=await response.json();
  if(!publicTrainingSet(data,set))throw new Error('Invalid public formula set');
  return JSON.stringify(data);
}

export async function devPublicAlg(set:string):Promise<Response|undefined>{
  if(process.env.NODE_ENV!=='development'||process.env.CUBEROOT_LOCAL_DB==='1'||
    process.env.NEXT_PUBLIC_API_ORIGIN||process.env.LOCAL_DOMAINS?.split(',').some(d=>d.trim()==='alg')||
    !allowed.has(set))return;
  let task=pending.get(set);
  if(!task){
    task=readLive(set).finally(()=>pending.delete(set));
    pending.set(set,task);
  }
  try{
    return new Response(await task,{headers:{
      'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
      'X-CubeRoot-Alg-Source':'live',
    }});
  }catch{
    // Fall through to the existing development rewrite on failure.
    return;
  }
}
