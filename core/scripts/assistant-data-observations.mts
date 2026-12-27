// Bridge paired local observations to the endpoint audit. Only the digests,
// never private field values or user identities, belong in the saved report.
import {fingerprint} from './assistant-data-audit.mts';
import {compareAccess} from './assistant-parity.mts';
import type {coverage,Check} from './assistant-data-coverage.mts';

type Pair=Parameters<typeof compareAccess>[2][number];
type Entry=ReturnType<typeof coverage>['rows'][number];
type Need=Parameters<typeof compareAccess>[0][number];
export type EndpointObservation=Pair & {privateLeak:boolean;fingerprint:string};

export function observedChecks(entry:Entry,need:Need,samples:EndpointObservation[]):Check[]{
  const {path,access}=entry;
  if(entry.mode&&entry.mode!=='read'||entry.gap==='guarded'||need.kind!=='endpoint'||need.source!==path||
    need.access!==access||!need.fields.length||!samples.length)throw Error('No eligible read contract for '+path);
  for(const sample of samples){
    if(sample.privateLeak!==false||sample.fingerprint!==entry.fingerprint||sample.kind!==need.kind||
      sample.source!==path||sample.page===sample.answer||sample.page.cells===sample.answer.cells)
      throw Error('Unsafe, stale or unpaired observation for '+path);
  }
  // Compare the entire set before issuing any receipts. In particular, a
  // denial for one subject cannot validate access to a different subject.
  if(!compareAccess([need],[],samples).passed)throw Error('Incomplete or inconsistent observation for '+path);
  return samples.map(({page,answer})=>({
    path,access,role:page.role,allowed:page.status===200,status:page.status,privateLeak:false,
    fingerprint:entry.fingerprint,...(page.status===200?{pageDigest:fingerprint(page),answerDigest:fingerprint(answer)}:{}),
  }));
}
