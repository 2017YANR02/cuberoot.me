// Run from core. Only source declarations are inspected, never response bodies or user files.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { FUN_STATS } from '../packages/shared/src/wca_fun_stats.ts';
import { personDataPaths, ownerDataViews } from '../packages/shared/src/site_assistant_data.ts';
import { pathToFileURL } from 'node:url';

const roots = ['packages/client/app','packages/client/lib','packages/client/components','packages/shared/src',
  'packages/app-ui/src','apps/api/src','apps/api/migrations','apps/miniprogram/src','packages/client/public'];
export function inventory() {
  const files = execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard','--',...roots],
    {encoding:'utf8',maxBuffer:32_000_000}).split('\0').filter(Boolean).sort();
  const localReaders:string[]=[];
  const views:string[] = [], assets:string[] = [], tables = new Set<string>();
  const readers = new Map<string,Set<string>>(), handlers:string[] = [];
  const references=new Set<string>();
  const fields:Record<string,string[]>={};
  const catalog = new Map<string,{domain:string; access:string; label:string}>();
  for (const file of files) {
    if (/\/page\.[tj]sx?$/.test(file)) views.push(file);
    if (/\.(json|csv|md|tsv)$/.test(file)) assets.push(file);
    if (!/\.(?:[jt]sx?|sql)$/.test(file) || /\.(test|spec)\./.test(file)) continue;
    let source:string;
    try { source = readFileSync(file,'utf8'); } catch { continue; } // tracked deletion
    if(file.startsWith('packages/client/')&&/\b(?:localStorage|sessionStorage|indexedDB|openDB|useLiveQuery|Dexie|caches\.open)\b/.test(source))
      localReaders.push(file);
    if (file.endsWith('/dev/api/page.tsx')) {
      for(const [,domain,path,access,label] of source.matchAll(/d: '([^']+)', m: 'GET', p: '([^']+)', g: '([^']+)'[^\n]*?zh: '([^']+)'/g))
        catalog.set(path,{domain,access,label});
      continue;
    }
    if (/^packages\/(client\/lib|shared\/src)\//.test(file)){
      for(const [,name,body] of source.matchAll(/export (?:interface|type) (\w+) (?:= )?\{([^{}]*)\}/g)){
        const keys=Array.from(body.matchAll(/(?:^|[;\n])\s*(?:readonly )?(\w+)\??:/g),m=>m[1]);
        if(keys.length)fields[file+'#'+name]=keys;
      }
    }
    if (file.startsWith('apps/api/')) {
      if (/\/site_assistant[^/]*\.ts$/.test(file)){
        for(const [,path] of source.matchAll(/(?:\/v1|\$\{api\}|api\s*\+\s*['"])(\/[a-z0-9_/-]+)/gi))references.add('/v1'+path.replace(/\/$/,''));
      }
      for (const [,table] of source.matchAll(/CREATE\s+(?:OR REPLACE\s+)?(?:TABLE|(?:MATERIALIZED\s+)?VIEW)\s+(?:IF NOT EXISTS\s+)?([\w.]+)/gi)) tables.add(table);
      for (const [,handler,path] of source.matchAll(/(\w+)\.get\(\s*['"`](\/[^'"`\n]*)['"`]/g))
        handlers.push(file+'#'+handler+':'+path);
      continue;
    }
    for (const [,path] of source.matchAll(/['"`](\/v1\/[\w/.:_-]+)/g)) {
      if (!readers.has(path)) readers.set(path,new Set());
      readers.get(path)!.add(file);
    }
  }
  const access:Record<string,string>={};
  for(const stat of FUN_STATS)access[stat.endpoint]="public";
  for(const p of Object.values(personDataPaths))access[p]='public';
  for(const [key,[path]] of Object.entries(ownerDataViews))if(path.startsWith('/'))
    access[path]=key.startsWith('admin-')?'admin':'login';
  const registered=Object.keys(access);
  // These are discovery hints, not a claim of feature or permission parity.
  const mentioned=[...catalog.keys()].filter(p=>references.has(p)&&!access[p]);
  const review=[...catalog.keys()].filter(p=>!references.has(p)&&!access[p]);
  return {views,assets,localReaders,fields,access,registered,mentioned,review,tables:[...tables].sort(),handlers,catalog:Object.fromEntries(catalog),
    consumers:Object.fromEntries([...readers].map(([key,set])=>[key,[...set]]))};
}
export function checkRegistry(data:ReturnType<typeof inventory>){
  const problems:string[]=[];
  for(const [path,expected] of Object.entries(data.access)){
    const actual=data.catalog[path]?.access;
    if(actual!==expected)problems.push(path+' expected '+expected+' but catalog says '+(actual??'missing'));
    const handler=data.handlers.some(h=>h.endsWith(':'+path.slice(3))||
      (path.startsWith('/v1/platform/') && h.startsWith('apps/api/src/platform/') &&
        h.endsWith(':'+path.slice('/v1/platform'.length))));
    if(!handler)problems.push(path+' missing '+expected+' GET handler');
  }
  const gateway=readFileSync('packages/client/lib/platform-gateway.ts','utf8');
  const routes=readFileSync('packages/client/lib/platform-routes.ts','utf8');
  for(const [key,[path,href]] of Object.entries(ownerDataViews)){
    if(!path.startsWith('/v1/platform/'))continue;
    if(!gateway.split('\n').some(line=>line.includes("case '"+key+"':")&&line.includes(path)))problems.push(key+' differs from platform gateway');
    if(!routes.includes("pattern: '"+href.replace(/^\/platform\//,'')+"'"))problems.push(href+' missing page');
  }
  const person=readFileSync('packages/client/lib/wca-person-api.ts','utf8');
  const awards=readFileSync('packages/client/lib/competition-group-awards.ts','utf8');
  for(const k of Object.keys(personDataPaths))if(!(k==='categories'?awards:person).includes("personDataPath('"+k+"'"))problems.push(k+' is not shared with the page');
  return problems;
}
export function fingerprint(values:unknown){
  return createHash('sha256').update(JSON.stringify(values)).digest('hex');
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const data=inventory();
  const summary=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,Object.keys(v).length]));
  if(!data.views.length||!data.catalog['/v1/auth/profile']||!data.handlers.some(p=>p.endsWith(':/wca/person-misc')))
    throw Error('Incomplete repository inventory');
  const errors=checkRegistry(data);
  summary.notRegisteredOrMentioned=summary.review;
  delete summary.review;
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(process.argv.includes('--list')?data:{...summary,
    catalogSha256:fingerprint(data.catalog)},null,2));
}
