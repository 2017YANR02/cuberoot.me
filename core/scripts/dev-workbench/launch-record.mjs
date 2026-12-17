// Both desktop entry points ultimately invoke the same mobile CLI. Keep the last
// device launches per checkout even if the frontend or the workbench is restarted.
import { stopGroup, estimatedDuration } from './build-control.mjs';
import { spawn, execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { stripVTControlCharacters } from 'node:util';

function openStore(core, readOnly = false) {
  const dir = join(core, '..', '.local-data', 'dev-workbench');
  const path = join(dir, 'launch.sqlite');
  if (readOnly) return existsSync(path) ? new DatabaseSync(path, { readOnly: true, timeout: 3000 }) : null;
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path, { timeout: 3000 });
  db.exec('CREATE TABLE IF NOT EXISTS launches (id TEXT PRIMARY KEY, started INTEGER NOT NULL, data TEXT NOT NULL)');
  db.exec('CREATE INDEX IF NOT EXISTS launches_time ON launches(started)');
  return db;
}

function readJob(row) {
  if (!row) return null;
  const job = JSON.parse(row.data);
  if (job.state === 'opening') {
    try { process.kill(job.pid, 0); } catch (error) {
      if (error.code === 'ESRCH') job.state = 'interrupted';
    }
  }
  return job;
}

function latest(db) {
  return readJob(db.prepare('SELECT data FROM launches ORDER BY started DESC, rowid DESC LIMIT 1').get());
}

export function launchActivity(core, days = 7) {
  const db = openStore(core, true);
  try {
    const today = new Date();
    const dates = Array.from({ length: days }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + index + 1);
      return { start: date.getTime(), opened: 0, failed: 0, other: 0 };
    });
    const earliest = db?.prepare('SELECT MIN(started) AS at FROM launches').get().at;
    for (const day of dates) {
      const end = new Date(day.start);
      end.setDate(end.getDate() + 1);
      day.observed = earliest != null && earliest < end.getTime();
    }
    const jobs = db?.prepare('SELECT data FROM launches WHERE started >= ? ORDER BY started DESC, rowid DESC')
      .all(dates[0].start).map(readJob) || [];
    const platforms = {};
    for (const job of jobs) {
      const day = dates.findLast(item => item.start <= job.started);
      day[job.state === 'opened' || job.state === 'failed' ? job.state : 'other']++;
      const platform = { android: 'Android', harmony: 'HarmonyOS', simulator: 'Apple', device: 'Apple' }[job.platform] || '—';
      platforms[platform] = (platforms[platform] || 0) + 1;
    }
    const completed = jobs.filter(job => job.state === 'opened' || job.state === 'failed');
    const successful = completed.filter(job => job.state === 'opened');
    const durations = successful.map(job => job.finished - job.started).sort((a, b) => a - b);
    const middle = Math.floor(durations.length / 2);
    return { days, daily: dates, platforms, problems: jobs.filter(job => ['failed', 'interrupted'].includes(job.state)).slice(0, 20), total: jobs.length, succeeded: successful.length, failed: completed.length - successful.length,
      interrupted: jobs.filter(job => job.state === 'interrupted').length,
      successRate: completed.length ? successful.length / completed.length : null,
      medianMs: durations.length ? (durations[middle] + durations[(durations.length - 1) >> 1]) / 2 : null,
      lastFailure: jobs.find(job => job.state === 'failed' || job.state === 'interrupted') || null,
      recent: jobs.slice(0, 20),
    };
  } finally { db?.close(); }
}

export function latestLaunch(core) {
  const db = openStore(core, true);
  try { return db ? latest(db) : null; } finally { db?.close(); }
}

export function previewTargetId(mode, device) {
  return createHash('sha256').update(JSON.stringify([mode, device])).digest('hex');
}

export function deviceLaunchStates(core) {
  const db = openStore(core, true);
  try {
    const rows = db?.prepare(`
      SELECT data FROM (
        SELECT data, ROW_NUMBER() OVER (
          PARTITION BY json_extract(data, '$.target') ORDER BY started DESC, rowid DESC
        ) AS position FROM launches WHERE json_extract(data, '$.target') IS NOT NULL
      ) WHERE position = 1
    `).all() || [];
    return Object.fromEntries(rows.map(row => {
      const { target, id, state, stage, started, controlId, estimatedEnd, stopping } = readJob(row);
      return [target, state === 'opening' ? { id, state, stage, started, controlId, estimatedEnd, stopping } : { id, state }];
    }));
  } finally { db?.close(); }
}

// Only compare actual rebuilds of this device. Fast resumes skip the build stage.
function previewDuration(db, job) {
  const rows = db.prepare(`
    SELECT data FROM launches
    WHERE json_extract(data, '$.target') = ? AND json_extract(data, '$.state') = 'opened'
      AND EXISTS (SELECT 1 FROM json_each(data, '$.stages') WHERE json_extract(value, '$.name') = 'build')
    ORDER BY started DESC LIMIT 5
  `).all(job.target);
  const durations = rows.map(row => {
    const previous = JSON.parse(row.data);
    return previous.finished - previous.stages.find(s => s.name === 'build').at;
  }).filter(ms => ms > 0);
  return estimatedDuration(durations, { android: 180, harmony: 120, simulator: 180, device: 180 }[job.platform] || 180);
}

function diagnosticText(value) {
  return value.replace(/(https?:\/\/)[^\s/@]+:[^\s/@]+@/gi, '$1[redacted]@')
    .replace(/(\bBearer\s+)\S+/gi, '$1[redacted]')
    .replace(/((?:[\w-]*(?:token|password|secret|api[_-]?key|signature)|authorization)\s*[=:]\s*)[^&\s]+/gi, '$1[redacted]');
}

export async function runRecordedPreview(core, name) {
  const db = openStore(core);
  const job = { id: randomUUID(), pid: process.pid, name, platform: process.argv[2]?.replace(/^--/, ''), started: Date.now(), state: 'opening', stage: 'prepare' };
  if (process.connected) job.controlId = process.env.CUBEROOT_PREVIEW_CONTROL;
  delete process.env.CUBEROOT_PREVIEW_CONTROL;
  job.target = previewTargetId(process.argv[2], process.argv[3]);
  job.stages = [{ name: 'prepare', at: job.started }];
  const save = () => db.prepare('INSERT OR REPLACE INTO launches VALUES(?, ?, ?)').run(job.id, job.started, JSON.stringify(job));
  try {
    db.exec('BEGIN IMMEDIATE');
    const existing = db.prepare(`
      SELECT data FROM launches WHERE json_extract(data, '$.state') = 'opening' AND (
        json_extract(data, '$.target') = ? OR (json_extract(data, '$.target') IS NULL AND json_extract(data, '$.name') = ?)
      )
    `).all(job.target, name);
    if (existing.some(row => readJob(row).state === 'opening')) throw Object.assign(Error('这台设备正在启动，请稍后重试。'), { code: 'PREVIEW_BUSY' });
    db.prepare('DELETE FROM launches WHERE started < ?').run(Date.now() - 30 * 86400000);
    save();
    db.exec('COMMIT');
    let tail = '', errors = '';
    try {
      const child = spawn(process.execPath, process.argv.slice(1), {
        env: { ...process.env, CUBEROOT_PREVIEW_EXECUTION: '1' },
        detached: Boolean(job.controlId) && process.platform !== 'win32',
        windowsHide: true, stdio: ['inherit', 'pipe', 'pipe', 'ipc'],
      });
      let stopping;
      // Only this launcher's direct worker can be cancelled. Long-lived Vite,
      // simulator and connection helpers have independent process groups.
      const cancel = message => {
        if (!job.controlId || message?.cancel !== job.controlId || stopping || !child.pid
          || child.exitCode !== null || child.signalCode !== null) return;
        job.stopping = true;
        save();
        const stop = process.platform === 'win32'
          ? new Promise((resolve, reject) => execFile('taskkill.exe', ['/T', '/F', '/PID', String(child.pid)],
              { windowsHide: true }, error => error ? reject(error) : resolve()))
          : stopGroup(child.pid);
        stopping = stop.catch(() => {
          stopping = undefined;
          delete job.stopping;
          save();
          if (process.connected) process.send({ cancelFailed: true }, () => {});
        });
      };
      if (job.controlId) process.on('message', cancel);
      for (const [stream, output] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
        stream.setEncoding('utf8');
        stream.on('data', chunk => {
          output.write(chunk);
          const plain = stripVTControlCharacters(chunk);
          tail = (tail + plain).slice(-5000);
          for (const line of plain.split(/\r?\n/)) {
            if (/error[: ]|failed|failure|异常|失败/i.test(line)) errors = (errors + line + '\n').slice(-2400);
          }
        });
      }
      child.on('message', message => {
        if (typeof message?.stage === 'string' && message.stage !== job.stage) {
          job.stage = message.stage;
          job.stages.push({ name: job.stage, at: Date.now() });
          if (job.stage === 'build') {
            job.estimatedEnd = Date.now() + previewDuration(db, job);
            message.estimatedEnd = job.estimatedEnd;
          }
          save();
        }
        if (typeof message?.reason === 'string') job.reason = message.reason;
        if (process.connected) process.send(message, () => {});
      });
      const code = await new Promise((ok, fail) => { child.once('error', fail); child.once('close', ok); })
        .finally(() => process.off('message', cancel));
      await stopping;
      if (job.stopping && code !== 0) {
        job.state = 'cancelled';
        if (process.connected) process.send({ cancelled: true }, () => {});
        return;
      }
      if (code !== 0) throw Error(tail.trim() || '设备启动进程已退出。');
      job.state = 'opened';
    } catch (error) {
      job.state = 'failed';
      const output = errors && !error.message.includes(errors.trim()) ? errors + '\n' + error.message : error.message;
      job.detail = diagnosticText(output);
      throw error;
    } finally {
      delete job.stopping;
      job.finished = Date.now();
      save();
    }
  } finally { db?.close(); }
}
