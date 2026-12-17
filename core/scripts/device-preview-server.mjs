// Only the developer's computer listens here. The website never supplies shell commands or device IDs.
import { execFile, spawn } from 'node:child_process';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { previewTargetId } from './dev-workbench/launch-record.mjs';
import { promisify } from 'node:util';
const exec = promisify(execFile);
const port = 1431;

export async function discoverDevices(directory) {
  const { stdout } = await exec(process.execPath, [resolve(directory, 'scripts/mobile-ios-live.mjs'), '--list-preview-targets'],
    { cwd: directory, timeout: 60000, windowsHide: true });
  return JSON.parse(stdout);
}

export function startDevicePreview(core, previewUrl) {
  if (!['darwin', 'win32'].includes(process.platform)) return () => {};
  const origins = new Set(['http://localhost:3000', 'http://127.0.0.1:3000', 'https://cuberoot.me', 'https://www.cuberoot.me']);
  if (previewUrl) origins.add(new URL(previewUrl).origin);
  const handleDevices = devicePreviewHandler(core);
  const server = createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (req.headers.host !== `127.0.0.1:${port}` || !origins.has(origin)) {
      res.writeHead(403).end(); return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
      res.setHeader('Access-Control-Allow-Headers', 'X-CubeRoot-Device-Preview');
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
      res.writeHead(204).end(); return;
    }
    await handleDevices(req, res);
  });
  server.on('error', error => console.error(`设备预览不可用（127.0.0.1:${port}）：${error.message}`));
  server.listen(port, '127.0.0.1').unref();
  return () => server.close();
}

export function devicePreviewHandler(core, { reuseRunning = false } = {}) {
  const script = join(core, 'scripts/mobile-ios-live.mjs');
  const secret = randomBytes(32);
  let devices = new Map();
  let listing;
  const opening = new Map();
  const jobs = new Map();
  const controlling = new Set();

  function startJob(key, target) {
    const job = { id: randomUUID(), key, started: Date.now(), stage: 'prepare', state: 'opening' };
    const child = spawn(process.execPath, [script, ...target.arguments], {
      cwd: core, windowsHide: true, env: { ...process.env, CUBEROOT_PREVIEW_NAME: target.name,
        ...(reuseRunning && { CUBEROOT_PREVIEW_CONTROL: job.id }) },
      stdio: ['ignore', 2, 2, 'ipc'],
    });
    if (reuseRunning) {
      job.controlId = job.id;
      job.cancel = () => {
        if (!child.connected || job.stopping) return;
        job.stopping = true;
        child.send({ cancel: job.id }, error => { if (error) job.stopping = false; });
      };
    }
    opening.set(key, job);
    jobs.set(job.id, job);
    child.on('message', message => {
      if (message?.cancelled) job.state = 'cancelled';
      if (message?.cancelFailed) { job.stopping = false; job.cancelFailed = true; }
      if (Number.isFinite(message?.estimatedEnd)) job.estimatedEnd = message.estimatedEnd;
      if (typeof message?.stage === 'string') job.stage = message.stage;
      if (typeof message?.reason === 'string') job.reason = message.reason;
    });
    const done = new Promise(resolve => {
      child.once('error', error => { console.error('[设备预览]', error.message); });
      child.once('close', code => {
        delete job.cancel;
        if (job.state !== 'cancelled') job.state = code === 0 ? 'opened' : 'failed';
        opening.delete(key);
        // Keep finished jobs addressable while clients poll, including after a retry.
        setTimeout(() => jobs.delete(job.id), 10 * 60_000).unref();
        resolve();
      });
    });
    return { job, done };
  }

  async function list() {
    const targets = await discoverDevices(core);
    const next = new Map();
    const result = targets.map(target => {
      const key = createHmac('sha256', secret).update(JSON.stringify(target.arguments)).digest('hex');
      next.set(key, target);
      const [mode, id] = target.arguments;
      const platform = { '--android': 'Android', '--harmony': 'HarmonyOS' }[mode] || 'Apple';
      const kind = mode === '--device' || id.startsWith('phone:') ? 'physical' : 'simulator';
      return {
        key, platform, kind, ...(reuseRunning && { target: previewTargetId(mode, id) }), name: target.name, needsSetup: target.needsSetup === true,
        runtime: kind === 'simulator' && !target.needsSetup ? target.runtime ?? 'unknown' : undefined,
      };
    });
    devices = next;
    return result;
  }

  return async (req, res) => {
    if (req.headers['x-cuberoot-device-preview'] !== '1') { res.writeHead(403).end(); return; }
    try {
      const cancel = /^\/devices\/cancel\/([a-f0-9-]{36})$/.exec(req.url);
      if (reuseRunning && req.method === 'POST' && cancel) {
        const job = jobs.get(cancel[1]);
        if (!job) { res.writeHead(404).end(); return; }
        if (job.state === 'opening') job.cancel?.();
        res.writeHead(204).end(); return;
      }
      const progress = /^\/devices\/progress(?:\?job=([a-f0-9-]+))?$/.exec(req.url);
      if (req.method === 'GET' && progress) {
        const job = progress[1] ? jobs.get(progress[1]) : opening.values().next().value;
        res.writeHead(progress[1] && !job ? 404 : 200, { 'Content-Type': 'application/json' }).end(JSON.stringify(job || {}));
        return;
      }
      if (req.method === 'GET' && req.url === '/devices') {
        listing ??= list().finally(() => { listing = undefined; });
        const targets = await listing;
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(targets)); return;
      }
      const match = /^\/devices\/([a-f0-9]{64})\/(open|focus|stop)$/.exec(req.url);
      const target = match && devices.get(match[1]);
      if (req.method !== 'POST' || !target) { res.writeHead(404).end(); return; }
      const [mode, id] = target.arguments;
      const focusOnly = match[2] === 'focus';
      const simulator = mode === '--simulator' || (mode === '--harmony' && !id.startsWith('phone:')) || (mode === '--android' && id.startsWith('avd:'));
      const stop = match[2] === 'stop';
      if (stop && (!reuseRunning || !simulator || target.needsSetup)) { res.writeHead(404).end(); return; }
      if (opening.has(match[1]) || controlling.has(match[1])) { res.writeHead(409).end(); return; }
      if (reuseRunning && simulator && !target.needsSetup) {
        controlling.add(match[1]);
        try {
          await exec(process.execPath, [script, stop ? '--stop-running' : '--focus-running', mode, id],
            { cwd: core, windowsHide: true, timeout: 25000 });
          res.writeHead(204).end(); return;
        } catch (error) {
          if (error.code !== 3) {
            console.error('[设备预览]', error.message);
            res.writeHead(422).end(); return;
          }
        } finally {
          controlling.delete(match[1]);
        }
      }
      if (stop || focusOnly) { res.writeHead(410).end(); return; }
      const { job, done } = startJob(match[1], target);
      // First-time downloads can outlast a browser's HTTP timeout.
      if (req.headers.accept === 'application/vnd.cuberoot.preview-job+json') {
        res.writeHead(202, { 'Content-Type': 'application/json' }).end(JSON.stringify(job));
        return;
      }
      await done;
      if (job.state === 'opened') res.writeHead(204).end();
      else res.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ reason: job.reason }));
    } catch (error) {
      console.error('[设备预览]', error.message);
      res.writeHead(500).end();
    }
  };
}
