import {randomUUID,createHash} from 'node:crypto';
import {mkdir,readFile,rename,unlink,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {validPersonMisc,type PersonMisc} from '@cuberoot/shared/site-assistant';

export function miscSnapshotDir(){
  return resolve(import.meta.dirname,'../../../../../.local-data/assistant-person-misc');
}
const checksum=(body:string)=>createHash('sha256').update(body).digest('hex');
const file=(id:string,year?:number)=>id+(year?'-'+year:'')+'.json';
export async function storeMiscSnapshot(dir:string,data:PersonMisc,observedAt:number){
  if(!validPersonMisc(data,data.wcaId,data.year)||!Number.isSafeInteger(observedAt)||observedAt>Date.now()||
    (data.year!==undefined&&!/^(19|20)\d\d$/.test(String(data.year))))throw Error('Invalid public WCA snapshot');
  const payload=JSON.stringify({data,observedAt});
  await mkdir(dir,{recursive:true});
  const path=join(dir,file(data.wcaId,data.year)),tmp=path+'.'+randomUUID();
  try{
    await writeFile(tmp,JSON.stringify({version:1,payload,digest:checksum(payload)}),{flag:'wx',mode:0o600});
    await rename(tmp,path);
  }finally{await unlink(tmp).catch(()=>{});}
}
export async function readMiscSnapshot(dir:string,id:string,year?:number,rank?:number){
  if(!/^\d{4}[A-Z]{4}\d{2}$/.test(id)||year!==undefined&&!/^(19|20)\d\d$/.test(String(year))||rank!==undefined)return;
  try{
    const entry=JSON.parse(await readFile(join(dir,file(id,year)),'utf8'));
    if(entry.version!==1||typeof entry.payload!=='string'||entry.digest!==checksum(entry.payload))return;
    const {data,observedAt}=JSON.parse(entry.payload);
    const age=Date.now()-observedAt;
    if(!Number.isSafeInteger(observedAt)||age<0||age>24*3600_000||!validPersonMisc(data,id,year))return;
    return {data:data as PersonMisc,observedAt:observedAt as number};
  }catch{return;}
}
