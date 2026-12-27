// Local-only, no network or database writes. Input files are the unmodified
// public WCA v0 responses for a person, competitions and all their results.
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {importedPersonMisc} from '@cuberoot/shared/site-assistant';
import {miscSnapshotDir,storeMiscSnapshot} from '../src/utils/person_misc_snapshot.js';
const [directory,...ids]=process.argv.slice(2);
if(!directory||!ids.length||process.env.NODE_ENV==='production')throw Error('Expected public response directory and WCA IDs');
for(const id of ids){
  let earliest=Date.now();
  const load=async(name:string)=>{
    const path=resolve(directory,name);
    const {mtimeMs}=await stat(path);
    earliest=Math.min(earliest,Math.floor(mtimeMs));
    return JSON.parse(await readFile(path,'utf8'));
  };
  const data=await importedPersonMisc(id,load);
  if(Date.now()-earliest>=24*3600_000)throw Error('Refresh the public responses before importing');
  await storeMiscSnapshot(miscSnapshotDir(),data,earliest);
  const comps=await load('persons-'+id+'-competitions.json');
  for(const year of new Set<number>(comps.map((c:{start_date:string})=>Number(c.start_date.slice(0,4))))){
    const scoped=await importedPersonMisc(id,load,year);
    await storeMiscSnapshot(miscSnapshotDir(),scoped,earliest);
  }
  console.log(id,data.myComps,data.totalMet,new Date(earliest).toISOString());
}
