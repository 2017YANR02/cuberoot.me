// SPDX-License-Identifier: GPL-3.0-only
// Extracted from CubeRoot Dev. One independent cache and job queue per checkout.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const extensions = new Set('ts tsx js jsx mjs cjs mts cts css scss sass less html vue rs swift kt kts java dart c h cpp hpp cc cs m mm py rb sql php sh bash ps1 lua lean go zig'.split(' '));
const aliases = new Map(Object.entries({ wxss:'css', wxml:'html', wxs:'js', acss:'css', ets:'ts' }));

export async function checkoutStatus(root) {
  const { stdout } = await run('git', ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=normal'],
    { cwd: root, timeout: 10000, maxBuffer: 8 * 1024 * 1024, windowsHide: true });
  const git = { branch: null, head: null, upstream: null, ahead: null, behind: null, staged: 0, modified: 0, untracked: 0, conflicts: 0 };
  const entries = stdout.split('\0');
  for (let i = 0; i < entries.length; i++) {
    const line = entries[i];
    if (line.startsWith('# branch.')) {
      const [key, value, behind] = line.slice(9).split(' ');
      if (key === 'head') git.branch = value;
      if (key === 'oid') git.head = value;
      if (key === 'upstream') git.upstream = value;
      if (key === 'ab') { git.ahead = Number(value); git.behind = Math.abs(Number(behind)); }
    } else if (line.startsWith('? ')) git.untracked++;
    else if (line.startsWith('u ')) git.conflicts++;
    else if (/^[12] /.test(line)) {
      const xy = line.split(' ', 3)[1];
      if (xy[0] !== '.') git.staged++;
      if (xy[1] !== '.') git.modified++;
      if (line[0] === '2') i++; // Original path follows a rename or copy.
    }
  }
  return git;
}

export function checkoutIdentity(root) {
  const options = { cwd:root, windowsHide:true, timeout:5000 };
  return run('git', ['var', 'GIT_AUTHOR_IDENT'], options).then(async ({ stdout }) => {
      const identity = /^((.+) <[^<>]*>) \d+ [+-]\d{4}\s*$/.exec(stdout);
      if (!identity) return { author: '', canonicalAuthor: '' };
      const [, contact, author] = identity;
      // Match git log's mailmapped author names without exposing email addresses.
      const { stdout: mapped } = await run('git', ['check-mailmap', '--', contact], options).catch(() => ({ stdout: contact }));
      const canonicalAuthor = mapped.slice(0, mapped.lastIndexOf(' <')) || author;
      return { author, canonicalAuthor };
    }).catch(() => ({ author: '', canonicalAuthor: '' }));
}

export function createActivity({root, project, area}) {
  const options = { cwd:root, windowsHide:true, timeout:15000, maxBuffer:12*1024*1024 };
  const cache = join(root, '.tmp', 'cache', 'dev-code');
  const jobs = new Map();

  async function git(args, input, encoding = 'utf8') {
    const task = run('git', args, { cwd:root, windowsHide:true, maxBuffer:48*1024*1024, timeout:30000, encoding });
    task.child.stdin.on('error', () => {}).end(input);
    return (await task).stdout;
  }

  async function changes(head, first, now) {
    const raw = await git(['log', '--no-merges', '--no-show-signature', '--no-decorate', '--raw', '--numstat', '-z',
      '--no-abbrev', '-M', '--format=%x00%aN%x00%s', '--since-as-filter='+first.toISOString(), '--until='+now.toISOString(), head]);
    const fields = raw.split('\0'), files = [], paths = new Set();
    const byPath = new Map();
    let name, scope;
    for (let i = 0; i < fields.length - 1;) {
      const record = fields[i++].trimStart();
      if (!record) {
        byPath.clear();
        name = fields[i++];
        scope = /^\w+\(([^)]+)\)/.exec(fields[i++])?.[1]?.toLowerCase() ?? '';
        continue;
      }
      if (!record.startsWith(':')) {
        const [,added,removed,single] = /^([\d-]+)\t([\d-]+)\t(.*)$/s.exec(record);
        if (!single) i++; // numstat emits both paths after a rename
        const file = byPath.get(single || fields[i++]);
        if (file && added !== '-') file.git = [Number(added), 0, Number(removed)];
        continue;
      }
      const [oldMode, newMode, before, after, kind] = record.split(' ');
      const original = fields[i++], path = kind.startsWith('R') ? fields[i++] : original;
      if (before === after || !/^:(100\d{3}|000000)$/.test(oldMode) || !/^(100\d{3}|000000)$/.test(newMode)) continue;
      if (/(^|\/)(vendor|third_party|node_modules|generated|dist|output|\.generated|build)\/|\.(generated|min)\./i.test(path)) continue;
      const suffix = path.split('.').pop().toLowerCase();
      const ext = aliases.get(suffix) ?? suffix;
      if (!extensions.has(ext)) continue;
      paths.add(path);
      files.push({ name, path, area:area(path, scope), before, after, ext, key:before+after+'.'+ext });
      byPath.set(path, files.at(-1));
    }
    if (!paths.size) return [];
    const attrs = (await git(['check-attr','-z','--stdin','linguist-generated','linguist-vendored'], [...paths].join('\0')+'\0')).split('\0');
    for (let i = 0; i < attrs.length; i += 3) if (['set','true'].includes(attrs[i+2])) paths.delete(attrs[i]);
    return files.filter(file => file.git && paths.has(file.path));
  }

  // Bounded batches read both revisions from the object database, never the working files.
  async function measure(batch, env) {
    const dir = await mkdtemp(join(cache, 'diff-'));
    try {
      await Promise.all(['a','b','source'].map(side => mkdir(join(dir, side))));
      const inputs = [];
      batch.forEach(({before, after, ext}, i) => {
        if (!/^0+$/.test(before)) inputs.push([before, 'a'+i+'.'+ext]);
        if (!/^0+$/.test(after)) inputs.push([after, 'b'+i+'.'+ext]);
      });
      const blobs = await git(['cat-file','--batch'], inputs.map(([sha]) => sha+'\n').join(''), 'buffer');
      let offset = 0;
      const empty = new Set();
      for (const [sha, file] of inputs) {
        const end = blobs.indexOf(10, offset);
        const [id, type, size] = blobs.toString('ascii', offset, end).split(' ');
        if (sha !== id || type !== 'blob') throw Error('Missing Git blob');
        if (size === '0') empty.add(file);
        const content = blobs.subarray(end+1,end+1+Number(size));
        // In valid TS/JS an unpaired /* after the last */ is literal text (e.g.
        // a route wildcard). Keep its line but avoid cloc's runaway comment regex.
        if (/\.[cm]?[jt]sx?$/.test(file)) {
          const lastEnd = content.lastIndexOf('*/');
          for (let pos = content.lastIndexOf('/*'); pos > lastEnd; pos = content.lastIndexOf('/*', pos-1)) {
            content[pos+1] = 31;
            if (!pos) break;
          }
        }
        await writeFile(join(dir,'source',file), content);
        offset = end+2+Number(size);
      }
      // Strip whole files so multiline comments keep their context. Git's native
      // diff is much faster than cloc's Perl diff on repeated lines in large files.
      const options = { cwd:dir, env, timeout:60000, windowsHide:true, maxBuffer:48*1024*1024 };
      const { stderr } = await run('cloc', ['--by-file','--skip-uniqueness','--json','--quiet','--show-errors',
        '--report-file=counts.json','--timeout=1','--strip-comments=code','source'], options);
      const errors = new Set([...stderr.matchAll(/source[\\/]([ab]\d+\.\w+)/g)].map(match => match[1]));
      const report = JSON.parse(await readFile(join(dir,'counts.json'),'utf8'));
      const result = new Map(batch.map(item => [item.key, [0,0,0]]));
      for (const [,file] of inputs) {
        if (empty.has(file)) continue; // cloc omits zero-byte inputs
        const row = report['source/'+file] ?? report['source\\'+file];
        const id = file.slice(1, file.indexOf('.'));
        if (!row || errors.has(file)) {
          result.set(batch[id].key, null);
        } else if (row.code > 0) {
          await rename(join(dir,file+'.code'), join(dir,file[0],id));
        }
      }
      const diff = await run('git', ['diff','--no-index','--no-ext-diff','--no-color','--no-renames','-U0','a','b'], options)
        .catch(error => { if (error.code !== 1) throw error; return error; });
      let totals;
      for (const match of diff.stdout.matchAll(/^diff --git .*\/(\d+)$|^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/gm)) {
        const [,id,oldLines='1',newLines='1'] = match;
        if (id !== undefined) totals = result.get(batch[id].key);
        else if (totals) {
          const modified = Math.min(Number(oldLines), Number(newLines));
          totals[0] += Number(newLines) - modified;
          totals[1] += modified;
          totals[2] += Number(oldLines) - modified;
        }
      }
      return result;
    } finally {
      await rm(dir, { recursive:true, force:true });
    }
  }

  async function calculate(job, files, env) {
    const { stdout } = await run('cloc', ['--version'], { env, cwd:root, timeout:5000, windowsHide:true });
    const version = stdout.trim().replace(/[^0-9.]/g, '');
    const store = join(cache, 'pairs-v4-'+version+'.json');
    await mkdir(cache, {recursive:true});
    const readCounts = () => readFile(store, 'utf8').then(data => new Map(JSON.parse(data))).catch(() => new Map());
    const counts = await readCounts();
    if (files.every(file => counts.get(file.key))) {
      job.data = { state:'ready', ...summarize(files, counts), version };
      return;
    }
    // Only cold ranges wait for the writer. A cached week can open during a 90-day scan.
    const task = queue.then(async () => fillCache(job, files, env, store, version, await readCounts()));
    queue = task.catch(() => {}); // keep the queue usable, propagate errors to this job below
    return task;
  }

  async function fillCache(job, files, env, store, version, counts) {
    const unique = new Map(files.map(file => [file.key, file]));
    const pending = [...unique.values()].filter(file => !counts.get(file.key));
    const total = unique.size;
    const hashes = new Set(pending.flatMap(file => [file.before, file.after]).filter(id => !/^0+$/.test(id)));
    const sizes = new Map();
    if (hashes.size) {
      const info = await git(['cat-file','--batch-check=%(objectname) %(objectsize)'], [...hashes].join('\n')+'\n');
      for (const line of info.trim().split('\n')) {
        const [hash,size] = line.split(' ');
        sizes.set(hash, Number(size));
      }
    }
    for (let i = 0; i < pending.length;) {
      if (jobs.get(job.days) !== job) return;
      Object.assign(job.data, {done:total-pending.length+i, total});
      const batches = [];
      for (let worker = 0; worker < 3 && i < pending.length; worker++) {
        const batch = [];
        let bytes = 0;
        while (i < pending.length && batch.length < 240 && bytes < 12*1024*1024) {
          const item = pending[i++];
          const size = (sizes.get(item.before) || 0) + (sizes.get(item.after) || 0);
          if (size > 16*1024*1024) continue;
          bytes += size;
          batch.push(item);
        }
        if (batch.length) batches.push(batch);
      }
      const results = await Promise.allSettled(batches.map(batch => measure(batch, env)));
      for (const result of results) {
        if (result.status === 'rejected') throw result.reason;
        for (const [key,value] of result.value) counts.set(key,value);
      }
      if (jobs.get(job.days) !== job) return;
      const temp = store+'.'+process.pid;
      await writeFile(temp, JSON.stringify([...counts]));
      await rename(temp, store);
    }
    job.data = { state:'ready', ...summarize(files, counts), version };
  }

  function summarize(files, counts) {
    const authors = new Map();
    let skipped = 0;
    for (const file of files) {
      const values = counts ? counts.get(file.key) : file.git;
      if (!values) { skipped++; continue; }
      const [added, modified, removed] = values;
      const row = authors.get(file.name) ?? { name:file.name, added:0, modified:0, removed:0, areas:{} };
      row.added += added;
      row.modified += modified;
      row.removed += removed;
      const lines = added + modified + removed;
      if (lines) row.areas[file.area] = (row.areas[file.area] || 0) + lines;
      authors.set(file.name, row);
    }
    return { rows:[...authors.values()], skipped };
  }

  let queue = Promise.resolve();
  function startCodeActivity(days, head, first, now, env) {
    const key = head + ':' + first.getTime();
    const current = jobs.get(days);
    if (current?.key === key && !['failed','missing'].includes(current.data.state)) return current.data;
    const job = { key, days, data:{state:'running'} };
    jobs.set(days, job);
    // Keep the Git preview available even if cloc isn't installed or another range is busy.
    changes(head, first, now).then(files => {
      if (jobs.get(days) !== job) return;
      Object.assign(job.data, summarize(files));
      return calculate(job, files, env);
    }).catch(failed);
    function failed(error) {
      console.error('Code activity:', error.message.slice(0,300));
      job.data.state = error.code === 'ENOENT' && error.path === 'cloc' ? 'missing' : 'failed';
    }
    return job.data;
  }

  function codeActivity(days) {
    return jobs.get(days)?.data ?? {state:'failed'};
  }

  async function repositoryActivity(days, env) {
    if (![7, 30, 90].includes(days)) throw Error('Unsupported range');
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
    const status = await checkoutStatus(root);
    const result = await run('git', ['log', '--no-show-signature', '--no-decorate', '--since-as-filter=' + first.toISOString(),
        '--until=' + now.toISOString(), '-z', '--format=%H%x00%ct%x00%aN%x00%s', status.head === '(initial)' ? 'HEAD' : status.head], options)
        .catch(error => {
          if (/bad revision 'HEAD'|does not have any commits yet|unknown revision/i.test(error.stderr || '')) return { stdout: '' };
          throw error;
        });
    const fields = result.stdout.split('\0'), commits = [];
    const daily = Array.from({ length: days }, (_, index) => {
      const day = new Date(first);
      day.setDate(day.getDate() + index);
      return { start: day.getTime(), count: 0 };
    });
    const types = {}, contributors = new Map();
    for (let index = 0; index + 3 < fields.length; index += 4) {
      const [hash, seconds, author, title] = fields.slice(index, index + 4);
      const timestamp = Number(seconds) * 1000;
      const dayIndex = daily.findLastIndex(item => item.start <= timestamp);
      if (dayIndex < 0 || timestamp > now.getTime()) continue;
      const day = daily[dayIndex];
      const prefix = /^(\w+)(?:\([^)]*\))?!?:/.exec(title)?.[1]?.toLowerCase();
      const type = prefix === 'feat' ? 'feature' : prefix === 'fix' ? 'fix' : prefix === 'docs' ? 'docs' : 'other';
      types[type] = (types[type] || 0) + 1;
      let entry = contributors.get(author);
      if (!entry) {
        entry = { name:author, count:0, counts:Array(days).fill(0) };
        contributors.set(author, entry);
      }
      entry.count++;
      entry.counts[dayIndex]++;
      day.count++;
      commits.push({ hash, at: timestamp, author, title, type, day: day.start });
    }
    commits.sort((a, b) => b.at - a.at);
    const authorCounts = Array.from(contributors.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const code = commits.length ? startCodeActivity(days, status.head, first, now, env) : {state:'ready', rows:[]};
    return { status, daily, types, authorCounts, code, total: commits.length, authors: contributors.size, recent: commits.slice(0, 12),
      // Each chart point can show the most recent five changes that day.
      highlights: Object.fromEntries(daily.map(day => [day.start, commits.filter(c => c.day === day.start).slice(0, 5)])),
      asOf: now.getTime() };
  }

  let ciRequest, cachedCI;
  async function ciRuns(env) {
    if (cachedCI && Date.now() - cachedCI.at < 60000) return cachedCI;
    ciRequest ??= run('gh', ['run', 'list', '--repo', project, '--limit', '20', '--json',
      'databaseId,workflowName,displayTitle,status,conclusion,headBranch,createdAt,updatedAt,url'], {
      ...options, env,
    }).then(({ stdout }) => {
      cachedCI = { runs: JSON.parse(stdout), at: Date.now() };
      return cachedCI;
    }).catch(error => ({
      unavailable: error.code === 'ENOENT' ? 'missing' : error.code === 4 || /gh auth login|not logged|HTTP 401/i.test(error.stderr || '') ? 'auth' : 'network',
    })).finally(() => { ciRequest = null; });
    return ciRequest;
  }

  return { repositoryActivity, codeActivity, ciRuns, cancel: () => jobs.clear() };
}
