import {assistantResources, reservedResourcePaths, type AssistantResource} from '@cuberoot/shared/site-assistant';
import {resourceFields} from './assistant-resource-fields';

const templates=[...assistantResources.map(r=>r.path),...reservedResourcePaths].map(path=>path.split('/'));
export function resourceArgs(resource:AssistantResource){
  return Array.from(resource.path.matchAll(/:(\w+)/g),m=>m[1]);
}

// A parameter must never select another route such as /mine, /admin or /export.
// Check collisions against *all* catalogue routes including non-readable ones.
function conflicts(template:string, bound:string){
  const parts=bound.split('/');
  const pattern=template.split('/');
  return templates.some(other=>other.length===parts.length&&
    other.every((value,i)=>value===parts[i]||value.startsWith(':')||value==='*')&&
    other.some((v,i)=>pattern[i].startsWith(':')&&!v.startsWith(':')));
}
export function bindResource(resource:AssistantResource,inputs:Record<string,string>,admin:boolean){
  if(!assistantResources.includes(resource)||resource.mode!=='read'||!Object.hasOwn(resourceFields,resource.path)||
      resource.access==='proof'||(resource.access==='admin'&&!admin))throw Error('Unavailable');
  const keys=resourceArgs(resource);
  if(Object.keys(inputs).some(k=>!keys.includes(k)&&!resource.filters.includes(k)))throw Error('Unknown parameter');
  const path=resource.path.replace(/:(\w+)(?:\{([^}]+)\})?/g,(_,key:string,choices?:string)=>{
    const value=inputs[key]?.trim()??'';
    if(!/^[a-zA-Z0-9_-]{1,200}$/.test(value)||choices&&!choices.split('|').includes(value))throw Error('Invalid identifier');
    return value;
  });
  if(!path.startsWith('/v1/')||conflicts(resource.path,path))throw Error('Invalid path');
  const params=new URLSearchParams();
  for(const key of resource.filters){
    const value=inputs[key]?.trim();
    if(!value)continue;
    if(value.length>400||/[\u0000-\u001f]/.test(resource.path==='/v1/wca/translations'&&key==='q'?value.replaceAll('\n',''):value))throw Error('Invalid filter');
    if(resource.path==='/v1/wca/translations'&&key==='q'){
      for(const term of value.split('\n').map(t=>t.trim()).filter(Boolean))params.append(key,term);
    }else params.set(key,value);
  }
  if(resource.path==='/v1/membership/apple/me'||resource.path==='/v1/membership/google/me')params.set('view','status');
  // Keep the same cache version and local-day boundary as the feature pages.
  // Match listTeachingGroupMemberships, listTeachingStudentPackageLedger
  // and listTeachingMakeupCandidates, including explicit page overrides.
  if(resource.path.startsWith('/v1/teaching/organizations/:orgSlug/')&&
    /(?:groups\/:groupId\/students|student-packages\/:studentPackageId\/ledger|makeups\/candidates)$/.test(resource.path)){
    if(!params.has('page'))params.set('page','1');
    if(!params.has('pageSize'))params.set('pageSize',resource.path.endsWith('/makeups/candidates')?'100':'25');
  }
  if(resource.path==='/v1/membership/plans')params.set('v','4');
  if(resource.path==='/v1/membership/benefits')params.set('v','1');
  if(resource.path==='/v1/platform/instructor/dashboard'){
    if(!params.has('view'))params.set('view','overview');
    params.set('v','2');
  }
  if(resource.path==='/v1/platform/me/progress'&&!params.has('context'))params.set('context','lesson');
  if(resource.path==='/v1/wca/pr-streaks'){
    params.set('v','2');
    if(!params.has('page'))params.set('page','1');
    if(!params.has('size'))params.set('size','100');
  }
  if(resource.path==='/v1/calendar/bootstrap'||resource.path==='/v1/platform/me/checkins'){
    const calendar=resource.path==='/v1/calendar/bootstrap';
    const key=calendar?'tz':'timezone';
    if(calendar)params.set('v','2');
    if(!params.has(key))params.set(key,Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  return path+(params.size?'?'+params.toString():'');
}

type Value=string|number|boolean|null;
export type FieldCell={path:string;field:string;value:Value};
export type Snapshot={cells:FieldCell[];excluded:number;empty:boolean;certificateCount?:number};
const secret=/(?:credential|token|cookie|passwd|password|secret|email|privatekey|apikey|signature|bankaccount|accountnumber|passphrase|authorization|encrypted|cipher|salt|ticket|passwordhash|invitecode|^ip$|^key$|^url$|^href$|^__proto__$|^constructor$|^prototype$)/i;
const secretText=/(?:https?:\/\/\S+\?|\bBearer\s+\S+|-----BEGIN [^\n]*KEY|\beyJ[\w-]+\.[\w-]+\.|\bsk-[\w-]{16,})/i;

// Preserve exact array indexes (including excluded siblings), types, zero and null.
// Never stringify an unknown object, render HTML, or return an incomplete total.
export function projectResource(resource:AssistantResource,body:unknown):Snapshot{
  if(!assistantResources.includes(resource)||resource.mode!=='read')throw Error('Unavailable');
  if(resource.path==='/v1/membership/google/me'&&body&&typeof body==='object'&&'obfuscatedAccountId' in body){
    body={available:typeof body.obfuscatedAccountId==='string'&&!!body.obfuscatedAccountId};
  }
  // A null root is a missing record. Null in an approved field is an actual value.
  if(body===null)return {cells:[],excluded:0,empty:true};
  const fields=new Set(resourceFields[resource.path].split(' ').filter(Boolean));
  const cells:FieldCell[]=[];
  // Full competition results include every attempt. Keep the same byte cap
  // and depth guard, with a larger bounded cell count for this schema only.
  const capacity=resource.path==='/v1/recon/wca-results'?120000:15000;
  let excluded=0,nodes=0;
  function visit(value:unknown,path:string,field:string,depth:number){
    if(++nodes>capacity*4||depth>16||cells.length>=capacity)throw RangeError('Narrow the scope');
    if(Array.isArray(value)){
      value.forEach((v,i)=>visit(v,path+'['+i+']',field+'[]',depth+1));
    }else if(value!==null&&typeof value==='object'){
      for(const [key,v] of Object.entries(value)){
        // Trainer identities use subgroup|name or set:subgroup|name. Treat
        // punctuation as data in this dictionary only, never as path segments.
        if((resource.path==='/v1/alg/marks/:puzzle/:set'&&field==='marks')||
           (resource.path==='/v1/alg/srs/:puzzle/:set'&&field==='recs')){
          const legacy=/^[a-zA-Z0-9_-]{1,90}$/.test(key);
          if(key.length>192||(!legacy&&!/^[^|]*\|[^|]+$/.test(key))||secret.test(key)||secretText.test(key)||
            /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069<>]/.test(key)||
            !v||typeof v!=='object'||Array.isArray(v)){excluded++;continue;}
          const slot=legacy?'.'+key:'['+JSON.stringify(key)+']';
          visit(v,path+slot,field+'.$case',depth+1);
          continue;
        }
        // A preference slot is data, not a path. Never expose opaque reference ids.
        if(resource.path==='/v1/alg/preferred-algs/:puzzle/:set'&&field==='items'){
          if(key.length<=192&&!secret.test(key)&&!secretText.test(key)&&/^[^|\x00-\x1f]*\|[^|\x00-\x1f]+::\d+$/.test(key)&&
            typeof v==='string'&&v.length<=4096&&!secretText.test(v)&&/^(?:alg|id):.+$/.test(v)){
            visit(v.startsWith('id:')?true:v.slice(4),path+'['+JSON.stringify(key)+']',field,depth+1);
          }else excluded++;
          continue;
        }
        // A full-set sweep has an empty scope. Scope names are user data,
        // never object paths. Quote them to keep punctuation unambiguous.
        if(resource.path==='/v1/alg/sweep'&&field==='sets[].sweeps'||
          resource.path==='/v1/alg/sweep/:puzzle/:set'&&field==='sweeps'){
          if(!secret.test(key)&&!secretText.test(key)&&key.length<=64&&!/[\u0000-\u001f]/.test(key)&&
            typeof v==='number'&&Number.isSafeInteger(v)&&v>=0){
            visit(v,path+'['+JSON.stringify(key)+']',field,depth+1);
          }else excluded++;
          continue;
        }
        const eventTickets=field==='event'&&key==='tickets'&&Array.isArray(v)&&
          (resource.path==='/v1/platform/events/:id'||resource.path==='/v1/platform/admin/events/:id');
        const newsPath=resource.path==='/v1/news/discoveries'&&field==='items[]'&&key==='href'&&
          (v===null||typeof v==='string'&&/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(v));
        if((secret.test(key)&&!eventTickets&&!newsPath&&!['hasPassword','canResetPassword','passwordUsers','emailReady'].includes(key))||!/^[a-zA-Z0-9_-]{1,90}$/.test(key)){excluded++;continue;}
        visit(v,path?path+'.'+key:key,field?field+'.'+key:key,depth+1);
      }
    }else{
      const simple=field==='[]'?field:field.replace(/(\[\])+$/,'');
      let approvedPath=simple;
      if(resource.path==='/v1/platform/competitions/:id/registrations'&&field==='registrations[].attempts[]'&&
        (value===null||typeof value==='number'&&Number.isSafeInteger(value)))approvedPath=field;
      // Dynamic keys must match the particular endpoint's key and value schema.
      if(resource.path==='/v1/recon/edits'&&/^\d{1,18}\.(?:method|cube|event)$/.test(field)&&typeof value==='string')
        approvedPath=field.replace(/^\d+/,'$solve');
      if(resource.path==='/v1/alg/lsll/htm'&&/^htm\.[a-z0-9_-]{1,90}$/i.test(field)&&
        typeof value==='number'&&Number.isSafeInteger(value)&&value>=0)approvedPath='htm.$case';
      if(field.startsWith('marks.$case.')||field.startsWith('recs.$case.')){
        const valid=field==='marks.$case.s'?value==='learning'||value==='mastered'||value===null:
          (field==='marks.$case.t'||/^recs\.\$case\.(?:d|iv|ef|n|l|st|t|h)$/.test(field))&&typeof value==='number';
        if(!valid){excluded++;return;}
      }
      if(resource.path==='/v1/colpi/lang-counts'&&/^[a-zA-Z_-]{2,25}$/.test(simple)&&typeof value==='number')approvedPath='$language';
      if(resource.path==='/v1/colpi/words')approvedPath=simple.replace(/^[a-zA-Z0-9_-]{1,20}\[\]\./,'$pair[].');
      if(resource.path==='/v1/recon/wca-attempts'&&/^[a-z0-9]{2,12}_[0-9a-z]\.a\[\]$/i.test(field)&&
        (value===null||typeof value==='number'&&Number.isSafeInteger(value)))approvedPath='$eventRound.a';
      if(resource.path==='/v1/wca/comp/:id/schedule'){
        approvedPath=simple.replace(/^schedule\.rounds\.[a-z0-9]+-r\d{1,2}\./i,'schedule.rounds.$round.');
      }
      if(resource.path==='/v1/cubing-registration'){
        approvedPath=simple.replace(/^registrations\.[a-z0-9_-]{1,75}\./i,'registrations.$competition.');
      }
      if(resource.path==='/v1/nav/home-locks'&&typeof value==='boolean'&&/^locks\.[\w-]+$/.test(field))approvedPath='locks.$feature';
      if(resource.path==='/v1/nav/home-order'&&typeof value==='string'&&/^orders\.[\w-]+\[\]$/.test(field))approvedPath='orders.$section';
      if(resource.path==='/v1/forum/t/:id'){
        approvedPath=simple.replace(/^authors\.[0-9]{1,18}\./,'authors.$uid.');
      }
      if(resource.path==='/v1/scramble/stats'&&typeof value==='number'&&Number.isSafeInteger(value)&&value>=0){
        const bucket=/^data\.[\w-]{1,32}\.[\w-]{1,32}\.(min|max|counts\.\d{1,8})$/.exec(simple);
        if(bucket)approvedPath='data.$stage.$color.'+(bucket[1].startsWith('counts.')?'counts.$bin':bucket[1]);
      }
      if(resource.path==='/v1/wca/regulations'&&/^clauses\[\]\.url(?:En|Zh)$/.test(simple)&&value!==null&&
        (typeof value!=='string'||!/^https:\/\/cuberoot\.me\/(?:zh\/)?regulation\/full#[a-zA-Z0-9_-]+$/.test(value))){excluded++;return;}
      if(resource.path==='/v1/notifications/:id/homework'&&simple==='link'&&value!==null&&
        (typeof value!=='string'||!/^\/training\/[a-z0-9-]{1,64}\?start=[a-f0-9-]{36}$/.test(value))){excluded++;return;}
      const approved=fields.has(approvedPath);
      if(!approved||typeof value==='string'&&(secretText.test(value)||value.length>16000)||
        typeof value==='number'&&(!Number.isFinite(value)||Math.abs(value)>Number.MAX_SAFE_INTEGER)||
        value!==null&&!['string','number','boolean'].includes(typeof value)){excluded++;return;}
      cells.push({path,field:approvedPath,value:value as Value});
    }
  }
  visit(body,'','',0);
  const items=resource.path==='/v1/platform/me/certificates' && typeof body==='object' && 'items' in body ? body.items : undefined;
  return {cells,excluded,empty:cells.length===0&&excluded===0,...(Array.isArray(items)&&{certificateCount:items.length})};
}

export async function readResourceResponse(response:Response){
  if(!response.ok||response.redirected||!/^application\/json\b/i.test(response.headers.get('Content-Type')??'')||!response.body)
    throw Error('Unavailable');
  const reader=response.body.getReader();
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,json='';
  try{
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>4*1024*1024)throw RangeError('Narrow the scope');
      json+=decoder.decode(value,{stream:true});
    }
  }finally{await reader.cancel().catch(()=>{});}
  const data=JSON.parse(json+decoder.decode());
  if(data===null)return null;
  if(!data||typeof data!=='object'||data.error||data.success===false||data.ok===false)throw Error('Unavailable');
  return data as unknown;
}
