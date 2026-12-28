// Discovery is offline. Never visit a URL, infer a role from a route name or
// mark a data source as verified merely because a component imports it.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inventory} from './assistant-data-audit.mts';

type Audit=ReturnType<typeof inventory>;
const signature=(s:string)=>createHash('sha256').update(s).digest('hex');
const unique=(items:Iterable<string>)=>Array.from(new Set(items)).sort();
const client='packages/client/';
const sources=['app','components','lib','hooks','features','contexts'].map(name=>client+name);
const defaultFiles=()=>execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard','--',...sources,'apps/miniprogram/src'],
  {encoding:'utf8',maxBuffer:32000000}).split('\0').filter(f=>/\.[jt]sx?$/.test(f)&&!/[.](test|spec)[.]/.test(f));

export function scanPanel(source:string){
  const controls=unique(Array.from(source.matchAll(/<(table|dl|th|select|details|[A-Za-z]+(?:Chart|Graph|Plot|Table|Map|Filter|Tabs|Card|Picker))\b/g),m=>m[1]));
  const labels=unique(Array.from(source.matchAll(/<(?:th|dt|h[1-5]|summary)\b[^>]*>\s*(?:\{(?:t\(|tr\(\{\s*zh:\s*)['"])?([^<>{}'"\n]{1,72})(?=['"]|<\/)/g),m=>m[1].trim()).filter(Boolean));
  const selectors=unique(Array.from(source.matchAll(/\b(?:useQueryState|searchParams\.get)\(\s*['"]([\w-]+)['"]/g),m=>m[1]));
  return {controls,labels,selectors};
}

export function pageCatalog(data:Audit=inventory(),files=defaultFiles(),load:(f:string)=>string=f=>readFileSync(f,'utf8')){
  const known=new Set(files);
  const local=new Set(data.localReaders);
  const endpoints=new Map<string,string[]>();
  for(const [url,consumers] of Object.entries(data.consumers))for(const file of consumers){
    if(!endpoints.has(file))endpoints.set(file,[]);
    endpoints.get(file)!.push(url);
  }
  function lookup(origin:string,spec:string){
    const stem=spec.startsWith('@/')?client+spec.slice(2):spec.startsWith('.')?join(dirname(origin),spec):'';
    if(!stem.startsWith(client)&&!stem.startsWith('apps/miniprogram/src/'))return;
    const normalized=stem.replace(/\.jsx?$/,'');
    return [stem,...['.ts','.tsx','.js','.jsx','/index.ts','/index.tsx'].map(ext=>normalized+ext)].find(x=>known.has(x));
  }
  const modules=new Map<string,{deps:string[];hash:string;data:ReturnType<typeof scanPanel>}>();
  const missing:string[]=[];
  for(const file of unique(files)){
    let source:string;
    try{source=load(file);}catch{missing.push(file);continue;}
    const deps=new Set<string>();
    for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)){
      const target=lookup(file,m[1]);
      if(target)deps.add(target);
    }
    modules.set(file,{deps:[...deps],hash:signature(source),data:scanPanel(source)});
  }
  const pages=data.views.map(source=>{
    const reachable=new Set<string>(),stack=[source];
    while(stack.length){
      const file=stack.pop()!;
      if(reachable.has(file))continue;
      reachable.add(file);
      const component=modules.get(file);
      if(!component){missing.push(file);continue;}
      for(const dep of component.deps)stack.push(dep);
    }
    const paths=unique(reachable);
    const revision=signature(JSON.stringify(paths.map(f=>[f,modules.get(f)?.hash])));
    const panels=paths.filter(f=>{
      const m=modules.get(f)?.data;
      return m&&(m.controls.length||m.labels.length||m.selectors.length);
    });
    return {source,revision,panels,local:paths.filter(f=>local.has(f)),
      references:unique(paths.flatMap(f=>endpoints.get(f)??[]))};
  });
  const panels=Object.fromEntries(unique(pages.flatMap(p=>p.panels)).map(f=>[f,modules.get(f)!.data]));
  return {pages,panels,missing:unique(missing)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const catalog=pageCatalog();
  if(process.argv.includes('--list'))console.log(JSON.stringify(catalog,null,2));
  else console.log(JSON.stringify({pages:catalog.pages.length,panels:Object.keys(catalog.panels).length,
    missing:catalog.missing,withLocalReaders:catalog.pages.filter(p=>p.local.length).length,
    withReferences:catalog.pages.filter(p=>p.references.length).length}));
  if(catalog.missing.length)process.exitCode=1;
}
