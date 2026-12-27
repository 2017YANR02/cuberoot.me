// Compare observations, never probe an endpoint or infer access from a path.
import {inventory,checkRegistry,fingerprint} from './assistant-data-audit.mts';
import {report,verifyFields} from './assistant-data-contracts.mts';
import {assistantResources} from '../packages/shared/src/assistant_resources.ts';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';

export type Check={path:string;role:string;access:string;fingerprint:string;allowed:boolean;status:number;
  pageDigest?:string;answerDigest?:string;privateLeak:boolean};
export function verified(check:Check){
  if(check.privateLeak!==false||!check.role?.trim()||!check.path?.startsWith('/v1/'))return false;
  if(check.allowed===false)return [401,403].includes(check.status)&&!check.answerDigest;
  return check.allowed===true&&check.status===200&&/^[0-9a-f]{64}$/.test(check.pageDigest??'')&&check.pageDigest===check.answerDigest;
}
// Only an actual positive projection proves readability. Private projections
// must also refuse lower roles. Guarded actions never become read probes.
export function coverageGap(access:string,checks:Check[]){
  const valid=checks.filter(verified);
  const positive=valid.some(c=>c.allowed&&c.role===access);
  const denied=(role:string)=>valid.some(c=>!c.allowed&&c.role===role);
  if(!positive)return 'unverified';
  if(access==='login'&&!denied('public'))return 'guest-access';
  if(access==='admin'&&(!denied('public')||!denied('login')))return 'role-access';
  if(!['login','admin','public'].includes(access))return 'review';
  if(valid.some(c=>c.allowed&&c.role!==access||!c.allowed&&c.role===access))return 'role-mismatch';
  return undefined;
}
export function coverage(observed:Check[]=[]){
  const data=inventory(),entries=report(data,true);
  const errors=[...checkRegistry(data),...verifyFields(entries)];
  if(errors.length)throw Error(errors.join('\n'));
  const access=new Map(assistantResources.map(r=>[r.path,r]));
  const rows=entries.map(row=>{
    const resource=access.get(row.path);
    if(resource&&resource.access!==row.access)throw Error('access drift '+row.path);
    const fingerprintValue=fingerprint({path:row.path,access:row.access,origin:row.origin,resource});
    const checks=observed.filter(c=>c.path===row.path&&c.fingerprint===fingerprintValue&&c.access===row.access);
    const gap=resource&&resource.mode!=='read'?'guarded':coverageGap(row.access,checks);
    const fieldsMatch=checks.some(c=>c.allowed&&verified(c));
    const denied=checks.some(c=>!c.allowed&&verified(c));
    return {path:row.path,domain:row.domain,access:row.access,review:row.review,mode:resource?.mode,
      gap,registered:row.registered,page:resource?.page,fingerprint:fingerprintValue,
      read:checks.some(c=>c.allowed&&c.status===200),fieldsMatch,denied,
      roles:[...new Set(checks.filter(verified).map(c=>c.role))],
      failures:checks.filter(c=>!verified(c)).length};
  });
  const stale=observed.filter(c=>!rows.some(r=>r.path===c.path&&r.access===c.access&&r.fingerprint===c.fingerprint)).length;
  const missing=rows.filter(r=>r.gap&&r.gap!=='guarded').map(r=>r.path);
  const guarded=rows.filter(r=>r.gap==='guarded').length;
  const failures=rows.reduce((sum,row)=>sum+row.failures,0);
  return {rows,stale,guarded,missing,failures,passed:!stale&&!failures&&!missing.length&&rows.length>guarded};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=coverage(process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):[]);
  console.log(JSON.stringify(result,null,2));
  if(!result.passed)process.exitCode=1;
}
