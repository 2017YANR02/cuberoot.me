// From core/packages/client: pnpm exec tsx scripts/sync-replay-libraries.mts
// Add --verify-production to compare the published site snapshots to the live API.
// Public, read-only verification input. Never overwrite approved reconstruction fixtures.
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ALG_CATALOG, isPublicTrainingSet, isPublicTrainingSlug, type AlgFile } from '@cuberoot/shared/alg';
import { fetchPublicApi } from '../lib/public-api-fetch-server';

type IndexRow = {puzzle:string; setSlug:string; count:number; updatedAt:string};
const origin='https://api.cuberoot.me/v1/alg/sets';
const key=(row:IndexRow)=>row.puzzle+'/'+row.setSlug;

const publicSets = Object.entries(ALG_CATALOG).flatMap(([puzzle, sets]) =>
  sets.map(set => puzzle + '/' + set.slug));

export async function readPublishedLibraries(read:(url:string)=>Promise<unknown>, required=publicSets){
  async function catalog(){
    const items=await read(origin) as IndexRow[];
    const ids=new Set<string>();
    if(!Array.isArray(items)||!items.length)throw Error('Empty library catalog');
    for(const row of items){
      if(!row || ![row.puzzle,row.setSlug].every(x=>typeof x==='string' && /^[a-z0-9+-]+$/.test(x)) ||
        !Number.isSafeInteger(row.count)||row.count<0||!Number.isFinite(Date.parse(row.updatedAt))||
        ids.has(key(row)))throw Error('Invalid or duplicate library catalog entry');
      ids.add(key(row));
    }
    for(const expected of required)if(!ids.has(expected))throw Error('Missing published set '+expected);
    return items.map(({puzzle,setSlug,count,updatedAt})=>({puzzle,setSlug,count,updatedAt}))
      .sort((a,b)=>key(a).localeCompare(key(b)));
  }
  const rows=await catalog();
  const files:Record<string,AlgFile>={};
  const manifest=[];
  for(const row of rows){
    const id=key(row);
    const file=await read(origin+'/'+id) as AlgFile;
    const ids=new Set<number>();
    if(file?.set!==row.setSlug||file.puzzle!==row.puzzle||!Array.isArray(file.cases)||file.cases.length!==row.count)
      throw Error('Incomplete published library '+id);
    for(const c of file.cases){
      if(!c?.id || !Number.isSafeInteger(c.id)||c.id<0||ids.has(c.id)||typeof c.name!=='string'||!c.name.trim()||typeof c.setup!=='string'||
         !Array.isArray(c.algs)||!c.algs.every(group=>Array.isArray(group)&&group.every(a=>typeof a?.alg==='string')))
        throw Error('Invalid case in '+id+' #'+c?.id);
      ids.add(c.id);
    }
    if(row.puzzle==='3x3' && isPublicTrainingSlug(row.setSlug) && !isPublicTrainingSet(file,row.setSlug))
      throw Error('Unplayable training set '+id);
    files[id]=file;
    // Solved positions in other puzzles can legitimately have a blank algorithm.
    manifest.push({...row,algorithms:file.cases.reduce((n,c)=>n+c.algs.flat().filter(a=>a.alg.trim()).length,0),
      sha256:createHash('sha256').update(JSON.stringify(file)).digest('hex')});
  }
  if(JSON.stringify(rows)!==JSON.stringify(await catalog()))throw Error('Catalog changed during read. Run again.');
  return {manifest,files};
}

// Headless browsers are explicitly blocked at the production edge. Verify
// the public site and API with the same reader as the deployed server.
const replaySets=['f2l','adv-f2l','oll','pll','zbll','zbls','coll','ollcp'];
export async function verifyPublishedReplaySets(files:Record<string,AlgFile>, read:(url:string)=>Promise<unknown>){
  const checked=[];
  for(const set of replaySets){
    const url='https://cuberoot.me/api/alg/snapshot/3x3/'+set;
    const snapshot=await read(url);
    const live=files['3x3/'+set];
    if(!live || !isPublicTrainingSet(snapshot,set))throw Error('Invalid public snapshot '+set);
    if(JSON.stringify(snapshot)!==JSON.stringify(live))throw Error('Site and API differ for '+set);
    checked.push({url,count:snapshot.cases.length});
  }
  return checked;
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=async (url:string)=>(await fetchPublicApi(url,30000)).json();
  const result=await readPublishedLibraries(read);
  const snapshots=process.argv.includes('--verify-production')?
    await verifyPublishedReplaySets(result.files,read):undefined;
  const dir=fileURLToPath(new URL('../../../../.local-data/recon-public-libraries/',import.meta.url));
  await mkdir(dir,{recursive:true});
  const out=await mkdtemp(join(dir,'verified-'));
  await writeFile(join(out,'libraries.json'),JSON.stringify(result.files),{mode:0o600});
  await writeFile(join(out,'manifest.json'),JSON.stringify({readAt:new Date().toISOString(),origin,sets:result.manifest,snapshots},null,2)+'\n',{mode:0o600});
  console.log(out);
}
