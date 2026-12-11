// Dedicated loopback workbench. Leaves the regular :3000 server and its accounts alone.
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { userInfo } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const core=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const repo=resolve(core,'..');
const api=join(core,'apps/api');
const client=join(core,'packages/client');
const store=join(repo,'.local-data/employee-workspace');
const pgData=join(store,'pg');
const socket=join(store,'socket');
const db='employee_workspace_local';
const web='http://127.0.0.1:3040';
const apiOrigin='http://127.0.0.1:3041';
const pgPort='55432';
const username=userInfo().username;
const commonEnv:NodeJS.ProcessEnv={};
for(const key of ['PATH','HOME','USER','TMPDIR','LANG','LC_ALL','TERM','SystemRoot']) if(process.env[key]) commonEnv[key]=process.env[key];

function pgBin() {
  const candidates=[process.env.WORKSPACE_PG_BIN,'/opt/homebrew/opt/postgresql@16/bin','/usr/local/opt/postgresql@16/bin'];
  try { candidates.unshift(execFileSync('pg_config',['--bindir'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()); } catch { /* Try Homebrew. */ }
  const folder=candidates.find(p=>p && existsSync(join(p,'initdb')) && existsSync(join(p,'pg_ctl')));
  if(!folder) throw Error('Install PostgreSQL 16+ (on macOS: brew install postgresql@16), then run cuberoot workspace again.');
  return folder;
}
function credentials() {
  const file=join(repo,'.password.md');
  execFileSync('git',['check-ignore','--quiet','--','.password.md'],{cwd:repo});
  const contents=existsSync(file)?readFileSync(file,'utf8'):'';
  const fields=['LOCAL_WORKSPACE_OWNER_PASSWORD','LOCAL_WORKSPACE_EMPLOYEE_PASSWORD','LOCAL_WORKSPACE_JWT_SECRET'];
  const result:Record<string,string>={};
  const missing=[];
  for(const field of fields) {
    const match=contents.match(new RegExp('^'+field+'=([a-zA-Z0-9_-]{32,})$','m'));
    result[field]=match?.[1]??randomBytes(32).toString('base64url');
    if(!match) missing.push(field+'='+result[field]);
  }
  if(missing.length) appendFileSync(file,'\n## 本机员工工作台（127.0.0.1:3040）\n\n'+missing.join('\n')+'\n',{mode:0o600});
  chmodSync(file,0o600);
  return result;
}
async function assertAvailable(port:number) {
  await new Promise<void>((ok,fail)=>{
    const server=createServer();
    server.once('error',()=>fail(Error('Port '+port+' is occupied. No existing service was stopped.')));
    server.listen(port,'127.0.0.1',()=>server.close(()=>ok()));
  });
}
async function ready(url:string) {
  for(let i=0;i<120;i++){
    if(await fetch(url,{signal:AbortSignal.timeout(1500)}).then(r=>r.ok).catch(()=>false))return;
    await new Promise(r=>setTimeout(r,500));
  }
  throw Error('Local service did not become ready: '+url);
}
export async function startLocalWorkspace() {
  if(process.platform==='win32') throw Error('Run this isolated PostgreSQL workspace under macOS or Linux (including WSL).');
  const mira = new URL(process.env.WORKSPACE_MIRA_ORIGIN || 'http://127.0.0.1:4300');
  if (mira.protocol !== 'http:' || !['localhost','127.0.0.1','[::1]'].includes(mira.hostname) ||
      mira.username || mira.password || !mira.port || mira.href !== mira.origin + '/') {
    throw Error('WORKSPACE_MIRA_ORIGIN must be an HTTP loopback origin with an explicit port.');
  }
  await Promise.all([assertAvailable(3040),assertAvailable(3041)]);
  const bin=pgBin();
  mkdirSync(socket,{recursive:true,mode:0o700});chmodSync(store,0o700);chmodSync(socket,0o700);
  const lock=join(store,'launcher.lock');
  try {mkdirSync(lock,{mode:0o700});} catch {
    const id=Number(existsSync(join(lock,'pid'))?readFileSync(join(lock,'pid'),'utf8'):0);
    let alive=true;
    if(id>0) try{process.kill(id,0);}catch{alive=false;}
    if(alive)throw Error('The local workspace launcher is already running.');
    renameSync(lock,lock+'.stale-'+Date.now());mkdirSync(lock,{mode:0o700});
  }
  writeFileSync(join(lock,'pid'),String(process.pid));
  const pg=(cmd:string,args:string[],input?:string)=>execFileSync(join(bin,cmd),args,{encoding:'utf8',env:commonEnv,input,stdio:['pipe','pipe','inherit'],maxBuffer:16*1024*1024}).trim();
  const pgArgs=['-h',socket,'-p',pgPort,'-U',username];
  const psql=(database:string,sql:string)=>pg('psql',[...pgArgs,'-d',database,'-XqAt','-v','ON_ERROR_STOP=1','-1','-f','-'],sql);
  const children=new Set<ChildProcess>();
  let stopping=false;
  let startedPG=false;
  let done:()=>void=()=>{};
  const completion=new Promise<void>(r=>{done=r;});
  const stop=()=>{
    if(stopping)return;stopping=true;
    for(const child of children)if(child.pid)try{process.kill(-child.pid,'SIGTERM');}catch{/* Already exited. */}
    if(startedPG)try{pg('pg_ctl',['-D',pgData,'-m','fast','-w','stop']);}catch{/* Reported by pg_ctl. */}
    rmSync(lock,{recursive:true,force:true});done();
  };
  function run(args:string[],cwd:string,env:NodeJS.ProcessEnv) {
    const child=spawn(process.execPath,args,{cwd,env,detached:true,stdio:'inherit'});children.add(child);
    child.once('error',err=>{console.error(err.message);process.exitCode=1;stop();});
    child.once('exit',(code,signal)=>{children.delete(child);if(!stopping){console.error('Local workspace service exited:',code??signal);process.exitCode=1;stop();}});
  }
  process.once('SIGTERM',stop);process.once('SIGINT',stop);process.once('SIGHUP',stop);
  try {
    if(!existsSync(join(pgData,'PG_VERSION')))pg('initdb',['-D',pgData,'--auth-local=peer','--auth-host=reject','--encoding=UTF8']);
    // A crashed launcher may leave its own cluster running; verify its identity before reuse.
    let running=false;
    try{pg('pg_ctl',['-D',pgData,'status']);running=true;}catch{/* stopped */}
    if(!running)pg('pg_ctl',['-D',pgData,'-l',join(store,'postgres.log'),'-o',`-h '' -k '${socket}' -p ${pgPort} -c unix_socket_permissions=0700`,'-w','start']);
    if(psql('postgres',"SELECT current_setting('data_directory')")!==pgData)throw Error('Unexpected PostgreSQL cluster.');
    startedPG=true;
    if(!psql('postgres',`SELECT 1 FROM pg_database WHERE datname='${db}'`))pg('createdb',[...pgArgs,db]);
    const migrations=join(api,'migrations');
    const files=readdirSync(migrations).filter(n=>/^\d{4}_[a-z0-9_]+\.sql$/.test(n)).sort();
    if(!psql(db,"SELECT to_regclass('local_workspace_migrations')")) {
      if(psql(db,"SELECT to_regclass('app_users')"))throw Error('Unrecognized existing workspace database.');
      psql(db,readFileSync(join(api,'src/db/schema.pg.sql'),'utf8')+
        '\nCREATE TABLE local_workspace_migrations(name TEXT PRIMARY KEY);\nINSERT INTO local_workspace_migrations(name) VALUES '+
        files.map(n=>"('"+n+"')").join(',')+';');
    } else {
      const applied=new Set(psql(db,'SELECT name FROM local_workspace_migrations').split('\n'));
      for(const file of files)if(!applied.has(file)) {
        console.log('Applying',basename(file));
        psql(db,readFileSync(join(migrations,file),'utf8')+"\nINSERT INTO local_workspace_migrations VALUES ('"+file+"');");
      }
    }
    // The site's inbox counter uses legacy tables omitted from the blank schema snapshot.
    if (!psql(db,"SELECT to_regclass('feedback')")) {
      const scripts=['0049_feedback.sql','0058_feedback_conversation.sql'];
      psql(db,scripts.map(file=>readFileSync(join(migrations,file),'utf8')).join('\n'));
    }
    if (!psql(db,"SELECT to_regclass('alg_submission_reads')")) psql(db,readFileSync(join(migrations,'0059_alg_submission_reads.sql'),'utf8'));
    if (!psql(db,"SELECT to_regclass('wca_persons')")) psql(db,readFileSync(join(api,'src/db/schema_historical_ranks.pg.sql'),'utf8'));
    const secrets=credentials();
    const env={...commonEnv,NODE_ENV:'development',CUBEROOT_LOCAL_WORKSPACE:'1'};
    run(['--import','tsx','--import',join(repo,'scripts/local/inline-api-assets.mjs'),'scripts/workspace-local.ts'],api,{
      ...env,DB_HOST:socket,DB_PORT:pgPort,DB_USER:username,DB_NAME:db,JWT_SECRET:secrets.LOCAL_WORKSPACE_JWT_SECRET,
      LOCAL_OWNER_PASSWORD:secrets.LOCAL_WORKSPACE_OWNER_PASSWORD,LOCAL_EMPLOYEE_PASSWORD:secrets.LOCAL_WORKSPACE_EMPLOYEE_PASSWORD,
      DRIVE_STORAGE_DIR:join(store,'storage'),
    });
    await ready(apiOrigin+'/health/workspace-local');
    if(stopping)return;
    run([join(client,'node_modules/next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port','3040'],client,{
      ...env,NEXT_PUBLIC_LOCAL_WORKSPACE:'1',NEXT_PUBLIC_API_ORIGIN:apiOrigin,NEXT_DEV_DIST_DIR:'.next-workspace',
      NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SHARE_LOCAL_CUBE_WEB:web,SHARE_LOCAL_CUBE_API:apiOrigin,
      NEXT_PUBLIC_SHARE_LOCAL_MIRA_WEB:mira.origin,SHARE_LOCAL_MIRA_WEB:mira.origin,
    });
    await ready(web+'/zh/admin/team?section=hub');
    console.log('Local employee workspace:',web+'/zh/admin/team?section=hub');
    console.log('Use owner@workspace.test or employee@workspace.test. Initial passwords are in .password.md under 本机员工工作台.');
    await completion;
  } finally {stop();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))startLocalWorkspace().catch(err=>{console.error(err.message);process.exitCode=1;});
