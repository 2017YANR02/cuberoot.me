// Static review only. Never replay a URL from the API directory or authorize it
// based on a public label: some GETs create jobs, return files or change state.
import { readFileSync } from 'node:fs';
import { resolve,relative } from 'node:path';
import { createRequire } from 'node:module';
import type { ts as TS } from 'ts-morph';
// Use the API workspace's compiler and its real standard libraries.
const ts: typeof TS = createRequire(new URL('../apps/api/package.json',import.meta.url))('typescript');
import { resourceFields } from '../packages/client/lib/assistant-resource-fields.ts';
import { originalPageFields, runtimeFields } from './assistant-data-field-scope.mts';
import { requiredFields } from './assistant-data-required.mts';
import { inventory } from './assistant-data-audit.mts';
import { decisions } from './assistant-data-decisions.mts';
import { pathToFileURL } from 'node:url';

type Data=ReturnType<typeof inventory>;
type Handler={file:string;line:number;query:string[];fields:string[];opaque:boolean};
export function classify(data:Data){
  const rows=new Map<string,string>();

  for(const [group,list] of Object.entries(decisions))for(const decision of list){
    const [access,path]=decision.split(' ');
    if(rows.has(path))throw Error('Duplicate review '+path);
    if(data.catalog[path]?.access!==access)throw Error('Missing or changed access '+path);
    if((group==='existing')!==data.mentioned.includes(path))throw Error('Recheck assistant references '+path);
    rows.set(path,group);
  }
  for(const p of data.registered)if(!rows.has(p))rows.set(p,'registered');
  for(const p of Object.keys(data.catalog))if(!rows.has(p))throw Error('Unreviewed GET '+p);
  return rows;
}

function inspectFields(checker:TS.TypeChecker,expr:TS.Expression,fields:Set<string>){
  let opaque=false;
  function scan(type:TS.Type,base:string,depth:number){
    if(depth>10||fields.size>500){opaque=true;return;}
    if(type.isUnion()){for(const sub of type.types)scan(sub,base,depth);return;}
    if(type.flags&(ts.TypeFlags.Any|ts.TypeFlags.Unknown|ts.TypeFlags.TypeParameter)){opaque=true;return;}
    if(!(type.flags&ts.TypeFlags.Object)||['Date','Uint8Array','Buffer'].includes(type.symbol?.name))return;
    if(checker.isArrayType(type)||checker.isTupleType(type)){
      const el=type.getNumberIndexType();
      if(el)scan(el,base+'[]',depth+1);
      return;
    }
    if(type.getStringIndexType())opaque=true;
    for(const prop of type.getProperties()){
      if(prop.flags&ts.SymbolFlags.Method||!/^\w+$/.test(prop.name))continue;
      const key=base?base+'.'+prop.name:prop.name;
      fields.add(key);
      scan(checker.getTypeOfSymbolAtLocation(prop,expr),key,depth+1);
    }
  }
  const type=checker.getTypeAtLocation(expr);
  scan(checker.getAwaitedType(type)??type,'',0);
  return opaque;
}
function routePaths(value:TS.Expression|undefined):string[]{
  if(!value)return [];
  if(ts.isArrayLiteralExpression(value))return value.elements.flatMap(routePaths);
  if(ts.isStringLiteralLike(value))return [value.text];
  // Hono can reuse one module constant for middleware and multiple verbs.
  // Only resolve direct module-level registrations to avoid shadowed bindings.
  if(ts.isIdentifier(value)&&ts.isCallExpression(value.parent)&&
      ts.isExpressionStatement(value.parent.parent)&&ts.isSourceFile(value.parent.parent.parent)){
    for(const statement of value.parent.parent.parent.statements){
      if(!ts.isVariableStatement(statement)||!(statement.declarationList.flags&ts.NodeFlags.Const))continue;
      for(const {name,initializer} of statement.declarationList.declarations){
        if(ts.isIdentifier(name)&&name.text===value.text&&initializer&&ts.isStringLiteralLike(initializer))return [initializer.text];
      }
    }
  }
  if(ts.isTemplateExpression(value)){
    const path=value.getText().slice(1,-1);
    if(path==='/recon/${collection.list}')return Array.from(value.getSourceFile().text.matchAll(/list: '(pinned|featured)'/g),m=>'/recon/'+m[1]);
    const root=/const root = '([^']+)'/.exec(value.getSourceFile().text)?.[1];
    if(root)return [path.replace('${root}',root)];
  }
  return [];
}
export function handlers(data:Data,deep=false){
  const results=new Map<string,Handler>();
  const main=readFileSync('apps/api/src/index.ts','utf8');
  const mounts=new Map(Array.from(main.matchAll(/app\.route\('([^']+)', (\w+)\)/g),m=>[m[2],m[1]]));
  const config=ts.readConfigFile('apps/api/tsconfig.json',ts.sys.readFile);
  const opts=ts.parseJsonConfigFileContent(config.config,ts.sys,resolve('apps/api'));
  const program=deep?ts.createProgram(opts.fileNames,opts.options):undefined;
  const checker=program?.getTypeChecker();
  if(program?.getGlobalDiagnostics().length)throw Error('Incomplete TS type environment');
  for(const path of opts.fileNames){
    const file=relative(process.cwd(),path).replaceAll('\\','/');
    if(!file.startsWith('apps/api/src/'))continue;
    const source=readFileSync(path,'utf8');
    if(!/\.(get|on|all)\(/.test(source))continue;
    const unit=program?.getSourceFile(path)??ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true);
    function walk(n:TS.Node){
      if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
        const method=n.expression.name.text;
        const router=n.expression.expression.getText(unit);
        if(method==='get'||method==='on'&&routePaths(n.arguments[0]).includes('GET')||method==='all'&&router==='workspaceRoutes'){
          const paths=routePaths(n.arguments[method==='on'?1:0]);
          for(const part of paths){
            if(!part.startsWith('/'))continue;
            const prefix=router==='app'?'':mounts.get(router)??'/v1';
            const endpoint=(prefix+'/'+part).replaceAll(/\/{2,}/g,'/').replace(/\/$/,'');
            if(!data.catalog[endpoint]&&endpoint!=='/v1/workspace/:action')continue;
            const params=new Set<string>(),fields=new Set<string>();
            let opaque=false;
            const body=n.getText(unit);
            for(const m of body.matchAll(/(?:\.query|searchParams\.get)\(\s*['"]([\w-]+)['"]/g))params.add(m[1]);
            if(checker){
              const visited=new Set<TS.Node>();
              function visit(child:TS.Node){
                if(visited.has(child))return;
                visited.add(child);
                if(ts.isCallExpression(child)&&ts.isPropertyAccessExpression(child.expression)
                  && /(?:\.query|searchParams\.get)$/.test(child.expression.getText())&&child.arguments.length&&ts.isStringLiteralLike(child.arguments[0])){
                  params.add(child.arguments[0].text);
                }
                if(ts.isCallExpression(child)&&ts.isIdentifier(child.expression)&&visited.size<3000){
                  const target=checker!.getResolvedSignature(child)?.declaration;
                  if(target&&ts.isFunctionDeclaration(target)&&target.body&&target.getSourceFile()===unit&&target.body.getText(unit).includes('.json('))visit(target.body);
                }
                if(ts.isIdentifier(child)&&child.parent===n){
                  const target=checker!.getSymbolAtLocation(child)?.valueDeclaration;
                  if(target&&ts.isFunctionDeclaration(target)&&target.body)visit(target.body);
                }
                if(ts.isCallExpression(child)&&ts.isPropertyAccessExpression(child.expression)&&child.expression.name.text==='json'&&child.arguments[0]){
                  const status=child.arguments[1]?.getText(unit);
                  if(!status||/^2\d\d$/.test(status))opaque=inspectFields(checker!,child.arguments[0],fields)||opaque;
                }
                ts.forEachChild(child,visit);
              }
              visit(n);
            }
            const row={file,line:unit.getLineAndCharacterOfPosition(n.getStart(unit)).line+1,query:[...params].sort(),fields:[...fields].sort(),opaque:opaque||!fields.size};
            if(endpoint==='/v1/workspace/:action'){
              const service=readFileSync('apps/api/src/workspace/service.ts','utf8').split('async post(')[0];
              for(const k of Object.keys(data.catalog).filter(k=>k.startsWith('/v1/workspace/'))){
                const action=k.slice('/v1/workspace/'.length);
                if(service.includes("'"+action+"'")||body.includes("'"+action+"'"))results.set(k,{...row,fields:[],opaque:true});
              }
            } else results.set(endpoint,row);
          }
        }
      }
      ts.forEachChild(n,walk);
    }
    walk(unit);
  }
  // Workspace uses one transport handler. Follow each switch arm separately,
  // avoiding nested callbacks so one employee view cannot inherit another's fields.
  const workspace='apps/api/src/workspace/service.ts';
  const service=program?.getSourceFile(resolve(workspace));
  if(checker&&service){
    function arm(node:TS.Node){
      const action=ts.isCaseClause(node)&&ts.isStringLiteralLike(node.expression)?node.expression.text:
        ts.isIfStatement(node)&&node.expression.getText()==="action === 'member-request'"?'member-request':null;
      const row=action&&results.get('/v1/workspace/'+action);
      if(row){
        const fields=new Set<string>();
        const params=new Set<string>();
        function read(n:TS.Node){
          if(ts.isFunctionLike(n))return;
          if(ts.isReturnStatement(n)&&n.expression){
            inspectFields(checker!,n.expression,fields);
            if(ts.isCallExpression(n.expression)){
              const fn=checker!.getResolvedSignature(n.expression)?.declaration;
              if(fn)for(const m of fn.getText().matchAll(/search\.get\(['"]([a-zA-Z]+)['"]/g))params.add(m[1]);
            }
          }
          ts.forEachChild(n,read);
        }
        read(node);
        for(const m of node.getText().matchAll(/search\.get\(['"]([a-zA-Z]+)['"]/g))params.add(m[1]);
        if(fields.size)Object.assign(row,{file:workspace,line:service!.getLineAndCharacterOfPosition(node.getStart()).line+1,
          fields:[...fields].sort(),query:[...params].sort(),opaque:true});
      }
      ts.forEachChild(node,arm);
    }
    arm(service);
  }
  const preview=results.get('/v1/workspace/contract-preview');
  if(service&&preview)Object.assign(preview,{fields:['text'],query:['id','version']});
  const rust='apps/fmc-solver/cubelib-server/src/main.rs';
  const lines=readFileSync(rust,'utf8').split('\n');
  for(const part of ['/solve','/solve_stream']){
    const line=lines.findIndex(l=>l.includes('"'+part+'"'))+1;
    if(line)results.set('/v1/fmc'+part,{file:rust,line,query:[],fields:[],opaque:true});
  }
  // These repositories return a generic JsonObject. Only inspect their actual
  // return literals when the API still exposes the corresponding envelope.
  if(program)for(const [key,file,method] of [
    ['summary','organizations','getOrganizationSummary'],
    ['dashboard','dashboard','getOrganizationDashboard'],
  ]){
    const entry=results.get('/v1/teaching/organizations/:orgSlug/'+key);
    const repo=program.getSourceFile(resolve('apps/api/src/teaching/repository/'+file+'.ts'));
    if(!entry?.fields.includes(key)||!repo)continue;
    const fields=new Set(entry.fields);
    const visitReturn=(n:TS.Node)=>{
      if(ts.isReturnStatement(n)&&n.expression&&ts.isObjectLiteralExpression(n.expression)){
        for(const prop of n.expression.properties){
          if(prop.name&&ts.isIdentifier(prop.name))fields.add(key+'.'+prop.name.text);
        }
      }
      ts.forEachChild(n,visitReturn);
    };
    const visitMethod=(n:TS.Node)=>{
      if(ts.isMethodDeclaration(n)&&n.name.getText(repo)===method&&n.body)visitReturn(n.body);
      else ts.forEachChild(n,visitMethod);
    };
    visitMethod(repo);
    entry.fields=[...fields].sort();
  }
  // Recon uses dynamically keyed rows. Reconcile selected SQL aliases with the
  // serialization map rather than assuming the DB spelling appears in JSON.
  if(program){
    const route=readFileSync('apps/api/src/routes/recon.ts','utf8');
    const helpers=readFileSync('apps/api/src/utils/recon_helpers.ts','utf8');
    const map=helpers.match(/const FIELD_MAP_JSON_TO_SQL[^=]*= \{([^}]+)\}/)?.[1]??'';
    const aliases=new Map(Array.from(map.matchAll(/(\w+):\s*'(\w+)'/g),m=>[m[2],m[1]]));
    const fields=route.match(/const LIST_COLUMNS = \[([\s\S]+?)\]\.join/)?.[1]??'';
    const cols=Array.from(fields.matchAll(/'(\w+)'| AS (\w+)"/g),m=>m[1]??m[2]);
    for(const [key,selection] of [['list','LIST_COLUMNS'],['favorites','TODAY_COLUMNS']]){
      const row=results.get('/v1/recon/'+key);
      if(!row)continue;
      const block=route.slice(route.indexOf("reconRoutes.get('/recon/"+key+"'")).split('\n});')[0];
      if(!block.includes('SELECT ${'+selection+'}')||!block.includes('reconRowsToJson(rows)'))continue;
      const extra=key==='favorites'?route.match(/const TODAY_COLUMNS = LIST_COLUMNS \+ ', ([^']+)'/)?.[1].split(', ')??[]:[];
      row.fields=[...cols,...extra].map(col=>'[].'+(aliases.get(col)??col)).sort();
    }
  }
  return results;
}

export function verifyFields(rows:ReturnType<typeof report>){
  const problems:string[]=[];
  for(const row of rows){
    if(Object.hasOwn(resourceFields,row.path)){
      // Review schema drift in both directions without granting access. The
      // exact exceptions cover opaque serializers and source-only fields.
      const source=new Set(row.origin?.fields??[]);
      const local=new Set(resourceFields[row.path].split(' ').filter(Boolean));
      const check=(left:Set<string>,right:Set<string>,allowed:string|undefined,label:string)=>{
        const reviewed=new Set(allowed?.split(' ')??[]);
        for(const field of left){
          if(!right.has(field)&&!reviewed.delete(field))problems.push(row.path+' '+label+' '+field);
        }
        for(const field of reviewed)problems.push(row.path+' stale '+label+' '+field);
      };
      check(source,local,originalPageFields[row.path],'source-only');
      check(local,source,runtimeFields[row.path],'runtime-only');
      continue;
    }
    if(!row.registered&&row.review!=='existing')continue;
    const fields=requiredFields(row.path);
    if(!fields.length)problems.push(row.path+' no field contract');
    for(const field of fields)if(!row.origin?.fields.includes(field))problems.push(row.path+' missing '+field);
  }
  return problems;
}
export function report(data:Data,deep=false){
  const decisions=classify(data);
  const origins=handlers(data,deep);
  return Object.entries(data.catalog).map(([path,entry])=>({
    path,...entry,registered:data.registered.includes(path),review:decisions.get(path),origin:origins.get(path),literalConsumers:data.consumers[path]??[],
  }));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=report(inventory(),process.argv.includes('--fields'));
  if(process.argv.includes('--fields')){
    const errors=verifyFields(rows);
    if(errors.length)throw Error(errors.join('\n'));
  }
  const missing=rows.filter(r=>!r.origin).map(r=>r.path);
  if(missing.length)throw Error('Missing GET handler: '+missing.join(', '));
  console.log(JSON.stringify(process.argv.includes('--list')?rows:Object.fromEntries(
    Array.from(new Set(rows.map(r=>r.review)),k=>[k,rows.filter(r=>r.review===k).length])),null,2));
}
