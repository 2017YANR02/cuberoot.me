// Standalone loopback UI. Opening the workbench must also work when Next is down.
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { stopLocalSite } from '../dev-preview/restart.ts';
import { resolveWorkspacePath } from '../resolve-workspace-path.mjs';
import { devicePreviewHandler } from '../device-preview-server.mjs';
import { latestLaunch, launchActivity, deviceLaunchStates } from './launch-record.mjs';

import { core, failureReport, gitStatus, localSite, probeSite, serverMemoryBytes, workspaceSnapshot } from './context.mjs';
import { codeActivity } from './code-activity.mjs';
import { repositoryActivity, repositorySyncSnapshot, ciRuns, installGitHubCLI, gitIdentity, switchGitIdentity } from './repository.mjs';
import { ensureDeskPetServer } from '../ensure-deskpet-server.mjs';
import { handleBuilds } from './manual-builds.mjs';
import { handleLinks } from './links-store.mjs';
import { openStatsLog, startStats, statsStatus } from './scramble-stats.mjs';
const devices = devicePreviewHandler(core, { reuseRunning: true });
const execute = promisify(execFile);
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/native-panels.js', ['native-panels.js', 'text/javascript']],
  ['/workbench.js', ['workbench.js', 'text/javascript']],
  ['/links.js', ['links.js', 'text/javascript']],
  ['/manual-builds.js', ['manual-builds.js', 'text/javascript']],
  ['/dashboard.js', ['dashboard.js', 'text/javascript']],
  ['/dashboard.css', ['dashboard.css', 'text/css']],
  ['/icon.png', ['icon.png', 'image/png']],
  ['/charts.js', ['charts.js', 'text/javascript']],
  ['/insights.js', ['insights.js', 'text/javascript']],
  ['/workbench.css', ['workbench.css', 'text/css']],
  ['/palette.css', ['../../packages/shared/src/timer/classic-appearance.css', 'text/css']],
]);
let origin, lastSeen = Date.now(), starting = 0, stopping = false;

function openURL(url) {
  if (process.platform === 'win32') return execute('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true });
  return execute('/usr/bin/open', [url]);
}

async function siteState() {
  if (stopping) return 'stopping';
  const state = await probeSite();
  if (state === 'online') starting = 0;
  if (starting && Date.now() - starting < 120000) return 'starting';
  return starting ? 'timeout' : state;
}

const server = createServer(async (req, res) => {
  const requestOrigin = req.headers.origin;
  if (req.headers.host !== new URL(origin).host || (requestOrigin && requestOrigin !== origin)) {
    res.writeHead(403).end(); return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  lastSeen = Date.now();
  try {
    // SwiftUI AsyncImage needs a bitmap. Keep the original SVG for the web view.
    const nativeLogo = /^\/link-logos\/([a-z-]+\.svg)\.png$/.exec(req.url);
    if (nativeLogo && req.method === 'GET') {
      const { default: sharp } = await import('sharp');
      const svg = await readFile(resolve(import.meta.dirname, 'link-logos', nativeLogo[1]));
      const png = await sharp(svg, { density: 216 }).resize(52, 52, { fit: 'inside' }).png().toBuffer();
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(png); return;
    }
    const logo = /^\/link-logos\/([a-z-]+)\.(svg|png)$/.exec(req.url);
    const asset = files.get(req.url) ?? (logo && [
      'link-logos/' + logo[1] + '.' + logo[2],
      logo[2] === 'svg' ? 'image/svg+xml' : 'image/png',
    ]);
    if (asset && req.method === 'GET') {
      const data = await readFile(resolve(import.meta.dirname, asset[0]));
      res.writeHead(200, { 'Content-Type': asset[1].startsWith('text/') ? asset[1] + '; charset=utf-8' : asset[1] }).end(data); return;
    }
    if (req.headers['x-cuberoot-device-preview'] !== '1' || (req.method === 'POST' && requestOrigin !== origin)) {
      res.writeHead(403).end(); return;
    }
    if (req.url === '/builds' || req.url.startsWith('/builds/')) {
      await handleBuilds(req, res); return;
    }
    if (req.url === '/links' && ['GET', 'POST'].includes(req.method)) {
      await handleLinks(core, req, res); return;
    }
    if (req.url === '/scramble-stats' && req.method === 'GET') {
      const status = await statsStatus();
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(status)); return;
    }
    if (req.method === 'POST' && ['/scramble-stats/start', '/scramble-stats/log'].includes(req.url)) {
      if (req.url.endsWith('/start')) await startStats(core);
      else await openStatsLog();
      res.writeHead(204).end(); return;
    }
    const identityProfile = /^\/git-identity\/(yuan|huizhi|ruimin)$/.exec(req.url)?.[1];
    if ((req.method === 'GET' && req.url === '/git-identity') || (req.method === 'POST' && identityProfile)) {
      try {
        const identity = identityProfile ? await switchGitIdentity(identityProfile) : await gitIdentity();
        if (!identity) { res.writeHead(409).end(); return; }
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(identity));
      } catch {
        res.writeHead(500).end();
      }
      return;
    }
    const lines = /^\/code-activity\?days=(7|30|90)$/.exec(req.url);
    if (req.method === 'GET' && lines) {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(codeActivity(Number(lines[1])))); return;
    }
    const range = /^\/repository\?days=(7|30|90)$/.exec(req.url);
    if (req.method === 'POST' && req.url === '/ci/install') {
      const result = await installGitHubCLI();
      if (result.state === 'manual') await openURL('https://cli.github.com/');
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result)); return;
    }
    if (req.method === 'POST' && req.url === '/ci/install-guide') {
      await openURL('https://cli.github.com/');
      res.writeHead(204).end(); return;
    }
    if (req.method === 'GET' && req.url === '/git-snapshot') {
      const data = await repositorySyncSnapshot();
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data)); return;
    }
    if (req.method === 'GET' && (range || req.url === '/ci')) {
      const data = range ? await repositoryActivity(Number(range[1])) : await ciRuns();
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data)); return;
    }
    if (req.method === 'GET' && ['/activity', '/context', '/ai-config', '/failure'].includes(req.url)) {
      const data = req.url === '/ai-config'
        ? { mcpServers: { 'cuberoot-dev': { command: process.execPath, args: [resolve(import.meta.dirname, 'mcp.mjs')] } } }
        : req.url === '/failure' ? failureReport(launchActivity(core).lastFailure)
        : req.url === '/context' ? await workspaceSnapshot() : { activity: launchActivity(core), git: await gitStatus().catch(error => ({ error: error.message })) };
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data)); return;
    }
    if (req.url === '/status' && req.method === 'GET') {
      const server = await siteState();
      const memoryBytes = server === 'online' || server === 'starting' ? await serverMemoryBytes() : null;
      const state = { server, memoryBytes, launch: latestLaunch(core), devices: deviceLaunchStates(core) };
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(state)); return;
    }
    if (req.url === '/site/stop' && req.method === 'POST') {
      if (stopping) { res.writeHead(409).end(); return; }
      stopping = true;
      try {
        // Readiness can fail while Next is compiling or shutting down. Verify
        // the registered session and local listener, not an HTTP response.
        await stopLocalSite(core, resolve(core, resolveWorkspacePath('@cuberoot/client', core)));
        starting = 0;
        res.writeHead(204).end(); return;
      } finally { stopping = false; }
    }
    if (req.url === '/site/open' && req.method === 'POST') {
      const state = await siteState();
      if (state === 'online') {
        const browserURL = new URL(localSite);
        browserURL.hostname = 'localhost';
        await openURL(browserURL.href);
      } else if (state !== 'starting' && state !== 'stopping') {
        starting = Date.now();
        try { ensureDeskPetServer(); await openURL('cuberoot-dev://switch-to-local'); }
        catch (error) { starting = 0; throw error; }
      }
      res.writeHead(204).end(); return;
    }
    await devices(req, res);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error.message.slice(-1500));
  }
});
server.listen(0, '127.0.0.1', async () => {
  origin = 'http://localhost:' + server.address().port;
  if (process.argv.includes('--browser')) {
    try { await openURL(origin); } catch (error) { console.error(error.message); server.close(); return; }
    const timer = setInterval(() => {
      if (Date.now() - lastSeen > 10 * 60_000) { clearInterval(timer); server.close(); }
    }, 60000);
    timer.unref();
  } else {
    process.stdout.write(origin + '\n');
    process.stdin.resume();
    process.stdin.on('end', () => server.close());
  }
});
