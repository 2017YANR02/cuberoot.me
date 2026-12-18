// SPDX-License-Identifier: GPL-3.0-only
// Extracted from CubeRoot Dev. One independent cache and job queue per checkout.
import { createHash, randomUUID } from 'node:crypto';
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

const digest = text => createHash('sha256').update(text).digest('hex');
const normalize = value => value.trim().toLowerCase();
const githubMail = /^(?:(\d+)\+)?([a-z0-9-]+)@users\.noreply\.github\.com$/;
const toolName = /^(?:codex|github-actions|dependabot)(?:\[bot\])?$|\[bot\]$/i;

function signature(rawName, rawEmail, name, email) {
  const address = normalize(rawEmail);
  const local = address.split('@')[0].replace(/^\d+\+/, '');
  // Never infer a human from a tool's committer, pusher or shared signing address.
  const tool = toolName.test(rawName) ? rawName : toolName.test(local) ? local : '';
  if (tool) return { tool: normalize(tool).replace(/\[bot\]$/, ''), name: tool, address };
  return { name: name.trim() || rawName || 'Git', address: normalize(email),
    mapped: rawName !== name || address !== normalize(email), original: address };
}

async function currentSignature(root) {
  const options = { cwd:root, windowsHide:true, timeout:5000 };
  try {
    const { stdout } = await run('git', ['var', 'GIT_AUTHOR_IDENT'], options);
    const match = /^((.+) <([^<>]*)>) \d+ [+-]\d{4}\s*$/.exec(stdout);
    if (!match) return;
    const [, contact, author, email] = match;
    const { stdout: mapped } = await run('git', ['check-mailmap', '--', contact], options)
      .catch(() => ({ stdout:contact }));
    const resolved = /^(.+) <([^<>]*)>\s*$/.exec(mapped);
    return { author, ...signature(author, email, resolved?.[1] ?? author, resolved?.[2] ?? email) };
  } catch { return; }
}

export async function checkoutIdentity(root) {
  const current = await currentSignature(root);
  return { author: current?.author ?? '', canonicalAuthor: current?.name ?? '' };
}

// Optional enrichment for ordinary addresses. Ask only about hashes already
// reachable from this project's origin/main. Never send local names or emails.
async function githubAuthors(project, cache, contacts, options, env) {
  const accounts = new Map();
  if (!/^[\w.-]+\/[\w.-]+$/.test(project)) return accounts;
  const file = join(cache, 'authors-v1.json');
  const saved = await readFile(file, 'utf8').then(data => new Map(JSON.parse(data))).catch(() => new Map());
  const missing = new Set();
  const now = Date.now();
  const emails = new Set(contacts.filter(c => !c.tool && c.address === c.original).map(c => c.address));
  for (const email of emails) {
    if (!email || githubMail.exec(email)?.[1]) continue;
    const key = digest(project+'\0'+email);
    const entry = saved.get(key);
    if (typeof entry?.id === 'string' && /^\d+$/.test(entry.id)) accounts.set(email, entry.id);
    if (!Number.isFinite(entry?.at) || now - entry.at > (entry.id ? 7 : 1) * 86400000) missing.add(email);
  }
  if (!missing.size) return accounts;
  try {
    const { stdout } = await run('git', ['log', '--no-show-signature', '--no-decorate', '-z',
      '--format=%H%x00%ae', '--max-count=10000', 'refs/remotes/origin/main'], options);
    const fields = stdout.split('\0'), batch = [];
    for (let i = 0; i + 1 < fields.length && missing.size && batch.length < 40; i += 2) {
      const hash = fields[i], email = normalize(fields[i+1]);
      if (missing.delete(email) && /^[a-f0-9]{40}$/.test(hash)) batch.push({ hash, email });
    }
    if (!batch.length) return accounts;
    const [owner, repo] = project.split('/');
    const objects = batch.map(({hash}, i) =>
      'c'+i+':object(oid:"'+hash+'"){... on Commit{author{user{databaseId}}}}').join(' ');
    const query = 'query {repository(owner:"'+owner+'",name:"'+repo+'"){'+objects+'}}';
    const response = await run('gh', ['api', 'graphql', '--hostname', 'github.com', '-f', 'query='+query],
      { ...options, env, timeout:3500 });
    const repository = JSON.parse(response.stdout).data.repository;
    for (const [i, {email}] of batch.entries()) {
      const author = repository?.['c'+i]?.author;
      if (!author) continue;
      const id = author.user?.databaseId;
      if (Number.isSafeInteger(id) && id > 0) accounts.set(email, String(id));
      else accounts.delete(email);
      saved.set(digest(project+'\0'+email), { id:accounts.get(email), at:now });
    }
    await mkdir(cache, { recursive:true });
    const temp = file+'.'+randomUUID();
    await writeFile(temp, JSON.stringify([...saved]), { mode:0o600 });
    await rename(temp, file);
  } catch { /* Missing gh, offline or private repository. Keep local and cached evidence. */ }
  return accounts;
}

function resolveAuthors(commits, current, accounts) {
  // A legacy GitHub address is safe to link only if its login is unambiguous.
  const logins = new Map();
  for (const {contact} of commits) {
    const [, id, login] = githubMail.exec(contact.address) ?? [];
    if (id) logins.set(login, logins.has(login) && logins.get(login) !== id ? null : id);
  }
  function key(contact) {
    if (contact.tool) return 'tool:'+contact.tool;
    const [, id, login] = githubMail.exec(contact.address) ?? [];
    const account = id ?? accounts.get(contact.address) ?? logins.get(login);
    if (account) return 'github:'+account;
    return contact.address ? 'mail:'+contact.address : 'unknown:'+contact.name;
  }

  // One label per identity for all time ranges. Prefer explicit mailmap names,
  // then frequency over the full 90 days. A name alone never links two emails.
  const groups = new Map();
  for (const {contact} of commits) {
    const id = key(contact);
    if (!groups.has(id)) groups.set(id, new Map());
    const names = groups.get(id);
    const candidate = names.get(contact.name) ?? { name:contact.name, count:0, mapped:false };
    candidate.count++;
    candidate.mapped ||= !!contact.mapped;
    names.set(contact.name, candidate);
  }
  const labels = new Map(), counts = new Map();
  for (const [id, names] of groups) {
    const best = [...names.values()].sort((a,b) => Number(b.mapped)-Number(a.mapped)
      || b.count-a.count || a.name.localeCompare(b.name, 'en'))[0];
    const name = best.name.slice(0, 80);
    labels.set(id, name);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const used = new Set();
  for (const [id, name] of labels) {
    let label = name;
    for (let n = 0; counts.get(label) > 1 || used.has(label) || (label !== name && counts.has(label)); n++) {
      label = name.slice(0, 71)+' ('+digest(id+':'+n).slice(0, 6)+')';
    }
    used.add(label);
    labels.set(id, label);
  }
  for (const commit of commits) {
    commit.author = labels.get(key(commit.contact));
    commit.automation = !!commit.contact.tool;
    delete commit.contact;
  }
  if (!current || current.tool) return '';
  return labels.get(key(current)) ?? (counts.has(current.name) ? '' : current.name);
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

  async function changes(head, first, now, byCommit) {
    const raw = await git(['log', '--no-merges', '--no-show-signature', '--no-decorate', '--raw', '--numstat', '-z',
      '--no-abbrev', '-M', '--format=%x00%H%x00%s', '--since-as-filter='+first.toISOString(), '--until='+now.toISOString(), head]);
    const fields = raw.split('\0'), files = [], paths = new Set();
    const byPath = new Map();
    let name, scope;
    for (let i = 0; i < fields.length - 1;) {
      const record = fields[i++].trimStart();
      if (!record) {
        byPath.clear();
        name = byCommit.get(fields[i++]);
        if (!name) throw Error('Unknown commit in code activity');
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
  function startCodeActivity(days, head, first, now, env, byCommit) {
    // A local mailmap edit or a new account association can change authors without moving HEAD.
    const key = head + ':' + first.getTime() + ':' + digest(JSON.stringify([...byCommit]));
    const current = jobs.get(days);
    if (current?.key === key && !['failed','missing'].includes(current.data.state)) return current.data;
    const job = { key, days, data:{state:'running'} };
    jobs.set(days, job);
    // Keep the Git preview available even if cloc isn't installed or another range is busy.
    changes(head, first, now, byCommit).then(files => {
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

  async function history(env) {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89);
    const [status, current] = await Promise.all([checkoutStatus(root), currentSignature(root)]);
    const commits = [];
    if (status.head && status.head !== '(initial)') {
      const { stdout } = await run('git', ['log', '--no-show-signature', '--no-decorate',
        '--since-as-filter='+first.toISOString(), '--until='+now.toISOString(), '-z',
        '--format=%H%x00%ct%x00%an%x00%ae%x00%aN%x00%aE%x00%s', status.head], options);
      const fields = stdout.split('\0');
      for (let i = 0; i + 6 < fields.length; i += 7) {
        const [hash, seconds, rawName, rawEmail, name, email, title] = fields.slice(i, i+7);
        const at = Number(seconds) * 1000;
        if (at < first.getTime() || at > now.getTime()) continue;
        const prefix = /^(\w+)(?:\([^)]*\))?!?:/.exec(title)?.[1]?.toLowerCase();
        const type = prefix === 'feat' ? 'feature' : prefix === 'fix' ? 'fix' : prefix === 'docs' ? 'docs' : 'other';
        commits.push({ hash, at, contact:signature(rawName, rawEmail, name, email), title, type });
      }
    }
    const accounts = await githubAuthors(project, cache, commits.map(c => c.contact), options, env);
    const activeAuthor = resolveAuthors(commits, current, accounts);
    return { now, status, commits, activeAuthor };
  }

  async function repositoryActivity(days, env) {
    if (![7, 30, 90].includes(days)) throw Error('Unsupported range');
    const { now, status, commits:all, activeAuthor } = await history(env);
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
    const commits = all.filter(commit => commit.at >= first.getTime());
    const daily = Array.from({ length: days }, (_, index) => {
      const day = new Date(first);
      day.setDate(day.getDate() + index);
      return { start: day.getTime(), count: 0 };
    });
    const types = {}, contributors = new Map();
    for (const commit of commits) {
      const { at, author, type, automation } = commit;
      const dayIndex = daily.findLastIndex(item => item.start <= at);
      const day = daily[dayIndex];
      types[type] = (types[type] || 0) + 1;
      let entry = contributors.get(author);
      if (!entry) {
        entry = { name:author, automation, count:0, counts:Array(days).fill(0) };
        contributors.set(author, entry);
      }
      entry.count++;
      entry.counts[dayIndex]++;
      day.count++;
      commit.day = day.start;
    }
    commits.sort((a, b) => b.at - a.at);
    const authorCounts = Array.from(contributors.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const byCommit = new Map(commits.map(c => [c.hash, c.author]));
    const code = commits.length ? startCodeActivity(days, status.head, first, now, env, byCommit) : {state:'ready', rows:[]};
    return { status, activeAuthor, daily, types, authorCounts, code, total: commits.length, authors: contributors.size, recent: commits.slice(0, 12),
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

  return { history, repositoryActivity, codeActivity, ciRuns, cancel: () => jobs.clear() };
}
