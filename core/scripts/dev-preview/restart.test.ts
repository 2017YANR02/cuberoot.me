import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cp, { spawnSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { discardPreBootRecord } from './restart.ts';

const scratch = fileURLToPath(new URL('../../../.tmp/scratch/', import.meta.url));
const moduleUrl = new URL('./restart.ts', import.meta.url).href;
function fixture() { mkdirSync(scratch, { recursive: true }); return mkdtempSync(join(scratch, 'restart-')); }
test('Mac restart discards only records older than the kernel boot time', { skip: process.platform !== 'darwin' }, t => {
  const root = fixture();
  const lock = join(root, 'runner.pid');
  try {
    writeFileSync(lock, String(process.pid));
    const written = Math.floor(statSync(lock).ctimeMs / 1000);
    let bootInfo = 'unavailable';
    t.mock.method(cp, 'execFileSync', () => bootInfo);
    syncBuiltinESMExports();
    discardPreBootRecord(lock);
    assert.ok(existsSync(lock));
    bootInfo = `{ sec = ${written}, usec = 0 }`;
    discardPreBootRecord(lock);
    assert.ok(existsSync(lock), 'preserve the record created during this boot');
    bootInfo = `{ sec = ${written + 1}, usec = 0 }`;
    discardPreBootRecord(lock);
    assert.equal(existsSync(lock), false, 'a reused live PID does not own a pre-boot record');
  } finally {
    t.mock.restoreAll();
    syncBuiltinESMExports();
    rmSync(root, { recursive: true, force: true });
  }
});
test('authenticated restart stops only the registered session and allows a replacement', () => {
  const root = fixture();
  try {
    const worker = join(root, 'worker.mjs');
    writeFileSync(worker, `import {registerSession} from ${JSON.stringify(moduleUrl)}; await registerSession(${JSON.stringify(root)},()=>process.exit(0)); console.log('ready'); setInterval(()=>{},1000);`);
    const script = `
      import {spawn} from 'node:child_process'; import assert from 'node:assert/strict';
      import {restartManaged,registerSession} from ${JSON.stringify(moduleUrl)};
      const child=spawn(process.execPath,[${JSON.stringify(worker)}],{stdio:['ignore','pipe','pipe']});
      const exited=new Promise(resolve=>child.once('exit',resolve));
      try {
        await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.stderr.once('data',data=>reject(Error(String(data))));});
        await restartManaged(${JSON.stringify(root)}); assert.equal(await exited,0);
        const release=await registerSession(${JSON.stringify(root)},()=>{}); release();
      } finally { if(child.exitCode===null)child.kill(); }
    `;
    const result=spawnSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',env:{...process.env,HOME:root,USERPROFILE:root},timeout:15000});
    assert.equal(result.status,0,result.stderr);
  } finally { rmSync(root,{recursive:true,force:true}); }
});
test('an unrelated port owner is neither killed nor allowed to lose its cache', {skip:process.platform==='win32'}, () => {
  const root=fixture(),client=join(root,'client');mkdirSync(join(client,'.next'),{recursive:true});
  const sentinel=join(client,'.next/keep');writeFileSync(sentinel,'keep');
  try {
    const script=`
      import cp from 'node:child_process';import {syncBuiltinESMExports} from 'node:module';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
      cp.execFileSync=(command,args)=>command==='ps'?process.getuid()+' 54321 1 Sun Nov 22 02:59:26 2026 python unrelated.py':args.includes('-d')?'n/another/project':'p54321\\nn*:3000';
      process.kill=()=>{throw Error('Must not signal unrelated process');};syncBuiltinESMExports();
      const {clearPreviousDev}=await import(${JSON.stringify(moduleUrl)});
      await assert.rejects(clearPreviousDev(${JSON.stringify(root)},${JSON.stringify(client)}),/unrecognized service/);
      assert.equal(readFileSync(${JSON.stringify(sentinel)},'utf8'),'keep');
    `;
    const result=spawnSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',timeout:5000});assert.equal(result.status,0,result.stderr);
  } finally {rmSync(root,{recursive:true,force:true});}
});

for (const scenario of ['watcher', 'late', 'replaced', 'foreign', 'orphan', 'reparented']) test(
  scenario === 'reparented' ? 'workbench stops the checkout Next listener even after its launcher has exited' :
  scenario === 'orphan' ? 'workbench stop removes the orphaned listener tree but preserves cache and other watchers' :
  scenario === 'foreign' ? 'reclaims the foreign port owner while preserving its child and the device proxy' :
  scenario === 'replaced' ? 'rescans a replaced listener and recognizes a Next child before its title changes' :
  scenario === 'late' ? 'rechecks ownership when Next starts listening after the first scan' : 'stops only this checkout’s watcher before Next listens',
  { skip: process.platform === 'win32' }, () => {
    const root = fixture(), client = join(root, 'client');
    mkdirSync(join(client, '.next'), { recursive: true });
    try {
      const script = `
        import assert from 'node:assert/strict';
        import cp from 'node:child_process';
        import fs from 'node:fs';
        import net from 'node:net';
        import { EventEmitter } from 'node:events';
        import { syncBuiltinESMExports } from 'node:module';
        const root = fs.realpathSync(${JSON.stringify(root)}), client = fs.realpathSync(${JSON.stringify(client)});
        const uid = process.getuid();
        const foreign = ${scenario === 'foreign'};
        const orphan = ${scenario === 'orphan' || scenario === 'reparented'};
        const reparented = ${scenario === 'reparented'};
        const late = ${['late', 'replaced'].includes(scenario)}, replaced = ${scenario === 'replaced'}, stopped = [];
        const watch = '/bin/turbo watch dev:serve --filter=@cuberoot/client';
        const rows = new Map([[54321, [1, watch, root]], [54322, [1, watch, '/other/checkout']]]);
        rows.set(54326, [1, 'node mobile-ios-live.mjs --paired-proxy', root]);
        if (orphan) {
          rows.set(54323, [reparented ? 1 : 54321, 'next-server (v16.4.6)', client]);
          rows.set(54329, [1, watch, root]);
        }
        if (foreign) {
          rows.set(54327, [1, 'python server.py', '/another/project']);
          rows.set(54328, [54327, 'python worker.py', '/another/project']);
        }
        if (late) rows.set(54323, [1, 'node /repo/next dev -p 3000', client]);
        if (replaced) rows.set(54324, [54323, 'node worker.js', client]);
        let scans = 0;
        const realpath = fs.realpathSync;
        fs.realpathSync = path => path.startsWith('/proc/') ? rows.get(Number(path.split('/')[2]))?.[2] : realpath(path);
        cp.execFileSync = (command, args, options) => {
          if (command === 'ps') {
            const started = options?.env?.LC_ALL === 'C' ? 'Sun Nov 22 02:59:26 2026' : '日 11月/22 02:59:26 2026';
            if (replaced && scans === 1) return [uid, 54325, 1, started, 'node worker.js'].join(' ');
            return [...rows].filter(([pid]) => !late || scans > 1 || pid === 54322)
              .map(([pid, [parent, cmd]]) => [uid, pid, parent, started, cmd].join(' ')).join('\\n');
          }
          if (args.includes('-d')) return 'n' + rows.get(Number(args[args.indexOf('-p') + 1]))?.[2];
          scans++;
          const device = 'p54326\\nn[fd30:a35d:3de5::2]:3000';
          if (rows.has(54327)) return device + '\\np54327\\ntIPv4\\nn*:3000';
          if (replaced && scans === 1) return device + '\\np54325\\nn127.0.0.1:3000';
          if ((orphan || scans > 1) && rows.has(54323)) return device + '\\np' + (replaced ? '54324' : '54323') + '\\nn127.0.0.1:3000';
          return device;
        };
        net.createConnection = () => {
          const socket = new EventEmitter(); socket.destroy = () => {}; socket.setTimeout = () => {};
          queueMicrotask(() => socket.emit(rows.has(54323) || rows.has(54327) ? 'connect' : 'error'));
          return socket;
        };
        process.kill = (pid, signal) => {
          if (!rows.has(pid)) throw Object.assign(Error('gone'), { code: 'ESRCH' });
          assert.equal(signal, 'SIGTERM'); stopped.push(pid); rows.delete(pid);
        };
        syncBuiltinESMExports();
        const { clearPreviousDev, stopLocalSite } = await import(${JSON.stringify(moduleUrl)});
        if (orphan) {
          await stopLocalSite(root, client);
          assert.equal(rows.has(54329), true);
        } else await clearPreviousDev(root, client, { reclaimPort: foreign });
        if (foreign) assert.equal(rows.has(54328), true);
        assert.deepEqual(stopped, reparented ? [54323] : orphan ? [54321, 54323] : foreign ? [54321, 54327] : replaced ? [54323, 54324, 54321] : late ? [54323, 54321] : [54321]);
        assert.equal(rows.has(54322), true);
        assert.equal(rows.has(54326), true);
        assert.equal(fs.existsSync(client + '/.next'), orphan);
      `;
      const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
        encoding: 'utf8', env: { ...process.env, LC_ALL: 'zh_CN.UTF-8' }, timeout: 5000,
      });
      assert.equal(result.status, 0, result.stderr);
    } finally { rmSync(root, { recursive: true, force: true }); }
  },
);

test('only an orphaned tunnel with the expected command is stopped', { skip: process.platform === 'win32' }, () => {
  const script = `
    import assert from 'node:assert/strict';
    import cp from 'node:child_process';
    import { syncBuiltinESMExports } from 'node:module';
    const started = 'Sun Nov 22 02:59:26 2026';
    const args = ['-NT', '-R', '127.0.0.1:7106:127.0.0.1:3000', 'preview'];
    const command = ['ssh', ...args].join(' ');
    const rows = new Map([[54321, [1, command]], [54322, [2, command]], [54323, [1, command + '-other']]]);
    cp.execFileSync = () => [...rows].map(([pid, [parent, cmd]]) => [process.getuid(), pid, parent, started, cmd].join(' ')).join('\\n');
    process.kill = (pid, signal) => {
      if (!rows.has(pid)) throw Object.assign(Error('gone'), { code: 'ESRCH' });
      assert.equal(signal, 'SIGTERM'); assert.equal(pid, 54321); rows.delete(pid);
    };
    syncBuiltinESMExports();
    const { stopOrphanedPreviewTunnel } = await import(${JSON.stringify(moduleUrl)});
    await stopOrphanedPreviewTunnel(args);
    assert.deepEqual([...rows.keys()], [54322, 54323]);
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 0, result.stderr);
});
