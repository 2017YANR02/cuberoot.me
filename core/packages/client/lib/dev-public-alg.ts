import {apiUrl, SITE_READER_HEADERS} from './api-base';
import {isPublicTrainingSet, isPublicTrainingSlug} from '@cuberoot/shared/alg';

export {isPublicTrainingSet as publicTrainingSet};

// Only serve named public training sets. Never forward credentials or admin parameters.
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
  if(!isPublicTrainingSet(data,set))throw new Error('Invalid public formula set');
  return JSON.stringify(data);
}

export async function devPublicAlg(set:string):Promise<Response|undefined>{
  if(process.env.NODE_ENV!=='development'||process.env.CUBEROOT_LOCAL_DB==='1'||
    process.env.NEXT_PUBLIC_API_ORIGIN||process.env.LOCAL_DOMAINS?.split(',').some(d=>d.trim()==='alg')||
    !isPublicTrainingSlug(set))return;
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
