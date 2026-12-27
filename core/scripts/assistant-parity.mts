// A binding or successful HTTP response is never evidence of page parity.
// This module compares paired, independently captured views. Never fetch
// the catalogue, log values or put credentials into the output.
import {pageCatalog} from './assistant-page-catalog.mts';
import {miscSections} from '../packages/shared/src/person_misc.ts';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {inventory,fingerprint} from './assistant-data-audit.mts';
import {classify} from './assistant-data-contracts.mts';
import {requiredFields} from './assistant-data-required.mts';
import {resourceFields} from '../packages/client/lib/assistant-resource-fields.ts';

type Need={kind:'page'|'asset'|'local'|'endpoint'|'section'|'panel',revision?:string,source:string,access:string,fields:string[]};
export function parityInventory(data=inventory()):Need[]{
  const decisions=classify(data);
  const catalog=pageCatalog(data);
  if(catalog.missing.length)throw Error('Unreadable page dependency: '+catalog.missing.join(', '));
  const revisions=new Map(catalog.pages.map(p=>[p.source,p.revision]));
  const files=(kind:Need['kind'],names:string[])=>names.map(source=>({kind,source,access:'review',fields:[],
    revision:revisions.get(source)??fingerprint(readFileSync(source,'utf8'))}));
  const sections=Object.entries(miscSections).map(([metric,definition])=>({
    kind:'section' as const,source:'/wca/persons/:id?tab=misc#'+metric,access:'public',fields:[...definition.fields],
    revision:fingerprint([definition,...['packages/client/components/persons/sections/MiscTab.tsx',
      'packages/shared/src/person_misc.ts','apps/api/src/utils/person_misc.ts','apps/api/src/utils/site_assistant_person_data.ts',
      'apps/api/src/utils/site_assistant_misc_intent.ts','apps/api/src/utils/site_assistant_peer_meets.ts',
      'apps/api/src/utils/person_misc_snapshot.ts','apps/api/src/routes/wca_stats_extra.ts',
      'packages/shared/src/person_misc_official.ts','packages/shared/src/pr_streak.ts',
      'packages/client/lib/wca-person-api.ts','packages/client/lib/assistant-misc-snapshot.ts'].map(f=>readFileSync(f,'utf8'))])}));
  const panels=Object.entries(catalog.panels).map(([source,display])=>({
    kind:'panel' as const,source,access:'review',fields:[],revision:fingerprint([display,readFileSync(source,'utf8')])
  }));
  return [...panels,...sections,...files('page',data.views),...files('asset',data.assets),...files('local',data.localReaders),
    ...Object.entries(data.catalog).map(([source,{access}])=>{
      const fields=Object.hasOwn(resourceFields,source)?resourceFields[source].split(' ').filter(Boolean):
        data.registered.includes(source)||decisions.get(source)==='existing'?requiredFields(source):[];
      return {source,access,fields,kind:'endpoint' as const};
    })];
}
type Role='public'|'login'|'admin';
type View={role:Role,principal:string,scope:string,revision:string,status:number,
  cells:{field:string,row:string,value:null|string|number|boolean}[]};
type Pair={kind:Need['kind'],source:string,page:View,answer:View};
type Review={kind:Need['kind'],source:string,reason:string,access:Role,
  // Supplement opaque schemas. An explicitly out-of-scope source must
  // have no required display fields and cannot erase any recorded mismatch.
  fields:string[],excluded?:'no-view-data'|'credential'|'action'|'internal'};
const id=(x:Pick<Need,'kind'|'source'>)=>x.kind+' '+x.source;
function paired(page:View,answer:View){
  if(!page.principal||!page.scope||!page.revision||!['public','login','admin'].includes(page.role)||
    !isDeepStrictEqual(page,answer))return false;
  const seen=new Set<string>();
  for(const {field,row,value} of page.cells){
    const key=JSON.stringify([field,row]);
    if(!field||!row||seen.has(key)||value!==null&&!['number','string','boolean'].includes(typeof value)||
      typeof value==='number'&&!Number.isFinite(value))return false;
    seen.add(key);
  }
  return page.status===200?page.cells.length>0:[401,403].includes(page.status)&&page.cells.length===0;
}
export function compareAccess(needs:Need[],reviews:Review[],pairs:Pair[]){
  const registry=new Map(needs.map(n=>[id(n),n]));
  if(!needs.length||registry.size!==needs.length)throw Error('empty or duplicate parity inventory');
  const reviewed=new Map<string,Review>(),samples=new Map<string,Pair[]>();
  for(const item of reviews){
    const n=registry.get(id(item));
    // A service proof is not a visitor role. A dedicated page can still
    // expose authorized data through that backend. It needs an explicit
    // page role plus field-level observations, or a documented exclusion.
    const requiresReview=n?.access==='review'||n?.access==='proof';
    if(!n||!item.reason.trim()||!['public','login','admin'].includes(item.access)||
      item.excluded&&!['no-view-data','credential','action','internal'].includes(item.excluded)||
      !Array.isArray(item.fields)||item.fields.some(f=>typeof f!=='string'||!f.trim())||reviewed.has(id(item))||!requiresReview&&n.access!==item.access||
      item.excluded&&(n.fields.length||item.fields.length))throw Error('invalid review '+id(item));
    reviewed.set(id(item),item);
  }
  for(const pair of pairs){
    const key=id(pair);
    if(!registry.has(key)||reviewed.get(key)?.excluded)throw Error('unregistered observation '+key);
    if(!samples.has(key))samples.set(key,[]);
    samples.get(key)!.push(pair);
  }
  const missing:string[]=[],mismatched=new Set<string>();
  let complete=0,excluded=0;
  for(const n of needs){
    const key=id(n),review=reviewed.get(key);
    if(review?.excluded){excluded++;continue;}
    const access=review?.access??n.access;
    const fields=new Set([...n.fields,...review?.fields??[]]);
    const values=new Map<string,View['cells'][number]['value']>();
    const byScope=new Map<string,Set<string>>(),seen=new Set<string>(),denials=new Map<string,Set<Role>>(),scopes=new Set<string>();
    for(const {page,answer} of samples.get(key)??[]){
      if(!paired(page,answer)){mismatched.add(key);continue;}
      const scope=JSON.stringify([page.scope,page.revision]);
      if(page.status!==200){
        if(page.role===access)mismatched.add(key);
        if(!denials.has(scope))denials.set(scope,new Set());
        denials.get(scope)!.add(page.role);
        continue;
      }
      scopes.add(scope);
      if(page.role!==access){mismatched.add(key);continue;}
      const sampleKey=JSON.stringify([scope,page.principal]);
      const collected=byScope.get(sampleKey)??new Set<string>();
      byScope.set(sampleKey,collected);
      for(const cell of page.cells){
        const address=JSON.stringify([sampleKey,cell.row,cell.field]);
        if(values.has(address)&&values.get(address)!==cell.value)mismatched.add(key);
        values.set(address,cell.value);
        collected.add(cell.field);
        if(!fields.has(cell.field))mismatched.add(key);
        seen.add(cell.field);
      }
    }
    const denied=access==='public'||[...scopes].every(scope=>{
      const refused=denials.get(scope);
      return refused?.has('public')&&(access==='login'||access==='admin'&&refused.has('login'));
    });
    if(!fields.size||seen.size!==fields.size||!byScope.size||[...byScope.values()].some(group=>group.size!==fields.size)||!denied||mismatched.has(key))missing.push(key);
    else complete++;
  }
  return {fingerprint:fingerprint(needs),total:needs.length,complete,excluded,missing,mismatched:[...mismatched],
    passed:complete>0 && !missing.length && !mismatched.size};
}
// Bind the evidence to the exact inventory used when collecting it.
// Only aggregate results and names of reviewed sources leave this process.
export function checkEvidence(needs:Need[],sample:{fingerprint:string;reviews:Review[];pairs:Pair[]}){
  if(sample.fingerprint!==fingerprint(needs))throw Error('stale parity inventory');
  if(!Array.isArray(sample.reviews)||!Array.isArray(sample.pairs))throw Error('incomplete parity evidence');
  return compareAccess(needs,sample.reviews,sample.pairs);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const needs=parityInventory();
  const counts=Object.fromEntries(['page','asset','local','endpoint','section','panel'].map(k=>[k,needs.filter(n=>n.kind===k).length]));
  const args=process.argv.slice(2);
  if(args[0]==='--check'&&args.length===2){
    const result=checkEvidence(needs,JSON.parse(readFileSync(args[1],'utf8')));
    console.log(JSON.stringify(result,null,2));
    if(!result.passed)process.exitCode=1;
  }else if(!args.length||args.length===1&&args[0]==='--list'){
    console.log(JSON.stringify(args.length?needs:{counts,fingerprint:fingerprint(needs)},null,2));
  }else throw Error('Expected --list or --check FILE');
}
