import { sparseRate } from '../../../lib/video-recon/multi/native/reader-order.mjs';
import { sustained } from './camera-profile.mjs';
import { guidedForward } from './guided-forward.mjs';
import { wideOpening } from './wide-opening.mjs';
import { assert, fs, path, run, sha, read, write, opening, catalog } from './reader-host.mjs';
import { openingModel } from '../../../lib/video-recon/multi/grid-open-votes.ts';
import { openAnchor } from '../../../lib/video-recon/multi/grid-open-locate.ts';
import { openPickup, reprojectPickup, refinePickup } from './open.mjs';
import { applyTurn } from '../../../lib/video-recon/multi/geometry.ts';
import { advance, turns, cube, G } from './turns.mjs';
import { fuse } from './fuse.mjs';
import { phase } from './phase.mjs';
import { recoverOpening } from './recover.mjs';

const full = 2401;
const model = openingModel(cube);
const solvedViews = new Set(G.map((g) => applyTurn(cube.solved, g).join('')));

// Camera diversity and motion costs at 25 Hz. The broad fixed view tolerates
// fast changes of hand position. The close-up favors sticker resolution.
// Columns after mode: beam, frame limit, camera count, layer restriction,
// turn, quick turn, viewpoint, color loss, scale, cadence, final run, repeat.
const forward = [
  ['coverage', 'follow', 'standard', 130, full, 18, 0, 1.35, 1.38, 2, 0.09, 1.25],
  ['light', 'follow', 'standard', 130, full, 18, 0, 1, 1, 1.15, 0.2, 0.85],
  ['hold', 'follow', 'standard', 300, full, 25, 2, 1.35, 1.6, 2.3, 0.09, 1.25],
  ['outer', 'follow', 'final', 196, full, 25, 2, 1, 1.8, 1.5, 0.025, 1.83],
  ['fluid', 'context', 'fluid', 118, full, 19, 0, 0.6, 1.1, 0.98],
];
const backward = [
  ['fast', 'follow', 'cadence', 155, 168, 21, 0, 0.85, 0.9, 1.2, 0.245, 1.3, 1.05, 6, 2.2],
  ['contrast', 'follow', 'standard', 130, full, 18, 0, 0.9, 1.09, 1, 0.245, 1.6],
  ['two', 'context', 'final', 220, 236, 22, 0, 0.64, 0.96, 1, 0.16, 1.19, 1.28, 23, 1.7],
];
// These profiles use a common library of final-layer algorithms, then
// release the remaining moves to the ordinary optical search. They can
// never determine a full solve or initial state by library lookup.
const lastLayer = [
  ['stride', 'follow', 'perm', 242, full, 21, 0, 1.4, 1.1, 3.5, .16, 1.4, .45, .6, 28],
  ['reduced', 'follow', 'perm', 228, full, 20, 3, 1.46, 1.24, 3.5, .16, 1.4, .45, .6, 25],
  ['fixed', 'context', 'perm', 236, full, 20, 4, 1.5, 1.4, 3.2, .14, 1.35, .5, .4, 22],
];
function paired(s) {
  for (let i = 0; i < 96; i += 16) {
    if (s[i+5] !== s[i+6] || s[i+5] !== s[i+9] || s[i+5] !== s[i+10] ||
      s[i+1] !== s[i+2] || s[i+4] !== s[i+8] || s[i+7] !== s[i+11] || s[i+13] !== s[i+14]) return false;
  }
  return true;
}
function reductions(tracks, view) {
  const candidates = [];
  for (const t of tracks) {
    if (t.reverse || t.view !== view) continue;
    let score = 0;
    for (const [i, line] of t.lines.entries()) {
      const fields = line.split(/\s+/);
      score += +fields[3];
      if (!paired(fields.at(-1))) continue;
      candidates.push({ fields, prefix:t.lines.slice(0,i+1), score:score/(i+1), from:t.key });
      break;
    }
  }
  const seen = new Set();
  return candidates.sort((a,b)=>b.score-a.score).filter(({fields}) => {
    const key = fields.at(-1);
    if (seen.has(key) || solvedViews.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0,2);
}
const unseeded = [
  ['lit', 'follow', 'cadence', 198, full, 21, 2, 1, 1, 1.15, 0.2, 0.85],
  ['shaded', 'follow', 'cadence', 184, full, 21, 2, 0.9, 1.09, 1, 0.245, 1.6],
  ['broad', 'follow', 'cadence', 310, full, 30, 2, 0.9, 1.09, 1, 0.245, 1.6],
  ['zoom', 'follow', 'cadence', 220, full, 21, 2, 0.85, 0.9, 1.2, 0.245, 1.3, 1.05, 6, 2.2],
  ['double', 'context', 'final', 220, full, 22, 0, 1.3, 1.42, 2, 0.025, 1.83, 0.74, 22, 2.1],
];
async function mapBounded(list, fn, limit) {
  const result = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, list.length) }, async () => {
      while (next < list.length) {
        const i = next++;
        result[i] = await fn(list[i]);
      }
    }),
  );
  return result.filter(Boolean);
}

function inferInitial(tracks) {
  const groups = new Map();
  for (const t of tracks) {
    assert(t.reverse);
    const lines = t.lines.map((s) => s.split(/\s+/));
    if (+lines.at(-1)[0] !== 0) continue;
    let s = cube.solved;
    for (const [j, a] of lines.entries()) {
      assert.equal(+a[0], lines.length - j - 1);
      if (a[2] !== '-') s = applyTurn(s, turns.get(a[2]));
      assert.equal(a.at(-1), s.join(''));
    }
    const initial = lines.slice(-10);
    const fit = initial.reduce((sum, a) => sum + Number(a[3]), 0) / initial.length;
    const stable = initial.every((a) => a[2] === '-');
    const canonical = G.map((g) => applyTurn(s, g).join('')).sort()[0];
    const fullFit = lines.reduce((sum, a) => sum + Number(a[3]), 0) / lines.length;
    const group = groups.get(canonical) ?? [];
    group.push({ track: t.key, start: s.join(''), fit, stable, fullFit });
    groups.set(canonical, group);
  }
  const ranking = [...groups.values()]
    .map((list) => {
      list.sort((a, b) => Number(b.stable) - Number(a.stable) || b.fit - a.fit);
      const best = list[0],
        votes = list.filter((o) => o.stable && o.fit > 0.8).length;
      return {
        value: 0.6 * best.fit + 0.4 * best.fullFit + (best.stable ? 0 : -0.25) + 0.025 * Math.log1p(votes),
        best,
        votes,
        list,
      };
    })
    .sort((a, b) => b.value - a.value);
  // A stationary solved spare cube can have the best image fit throughout
  // the clip. It provides no evidence of a scrambled opening. Keep its
  // score in the diagnostics but never seed the search with it.
  for (const group of ranking) {
    if (solvedViews.has(group.best.start)) group.rejected = 'solved-opening';
  }
  const winner = ranking.find((group) => !group.rejected)?.best;
  const initial = winner?.stable && winner.fit >= 0.83 ? Uint8Array.from(winner.start, Number) : undefined;
  return { initial, ranking };
}

// A restart can move a camera estimate from source coordinates into the
// moving crop. Its observed facelets must still agree at the splice.
function restartPose(images, view, line) {
  const p = line.slice(9, 22).map(Number);
  if (view === 'follow') return p;
  const {
    selection: {
      display: [width, height],
      crop,
    },
    context,
    boxes,
  } = images;
  const [x, y, w] = boxes[+line[0]],
    sx = (width * crop.width) / context.w,
    sy = (height * crop.height) / context.h;
  return [
    (width * crop.x + p[0] * sx - x) / (w / 256),
    (height * crop.y + p[1] * sy - y) / (w / 256),
    (p[2] * sx) / (w / 256),
    ...p.slice(3),
  ];
}
function resumeAtEnd(last) {
  const ordinary = [234, 26, 0, 1.5, 1.62, 2, 0.14, 1.32, 0, 0, 0, 0.06, 1, 0];
  // Additional columns are wide cost, inner cost, and how many initial
  // frames after this anchor to restrict to outer turns.
  return [
    [
      ['early', 'zoom', 240, ordinary],
      ['late', 'double', 177, ordinary],
      ['shell', 'shaded', 85, [360, 32, 0, 1.3, 1.32, 1.26, 0.12, 1.05, 0.08, 0, 0, 0.16, 0.96, 75], 150],
    ],
    [['middle', 'shell', 200, [300, 25, 2, 1.35, 1.6, 2.3, 0.09, 1.25, 0, 0, 0, 0.2, 1, 0]]],
    [['centres', 'middle', last - 80, [210, 22, 2, 2.4, 2.3, 3.4, 0.09, 1.25, 0, 0, 0, 0.06, 1.25, 0]]],
    [['approach', 'centres', last - 24, [198, 25, 2, 1, 1, 1.15, 0.2, 0.85, 0, 0, 0, 0.1, 1, 0]]],
  ];
}

export async function reconstruct({
  root,
  images,
  executable,
  video,
  python,
  frameTimes,
  scramble = '',
  threads = 3,
  log = () => {},
  viewMode = 'both',
}) {
  assert(['both', 'follow', 'context'].includes(viewMode));
  assert(Number.isInteger(threads) && threads >= 1 && threads <= 4);
  const select = (v) => (viewMode === 'both' ? v : viewMode);
  const views = [...new Set(['follow', 'context'].map(select))];
  const dir = path.join(root, (scramble ? 'given' : 'unknown') + '-' + viewMode);
  fs.mkdirSync(dir, { recursive: true });
  const moving = sustained(images.profile);
  const id = {
    scramble,
    exe: sha(fs.readFileSync(executable)),
    views: moving ? [images.context.hash] : views.map((v) => images[v].hash),
    ...(images.profile ? { profile: images.profile, boxes: sha(JSON.stringify(images.boxes)) } : {}),
    selection: images.selection,
    ...(images.inspection ? {inspection:images.inspection.hash} : {}),
  };
  const plan = path.join(dir, 'inputs.json');
  if (fs.existsSync(plan))
    assert.deepEqual(read(plan), id, 'A different solve was already evaluated in this directory');
  else write(plan, id);
  const shape = path.join(root, 'shape.txt');
  const base = (v) => path.join(root, v + '.bin');
  const finish = {},
    starts = {},
    events = [];
  const note = (label, details) => {
    events.push({ at: new Date().toISOString(), label, ...details });
    log(label);
    write(path.join(dir, 'trace.json'), events);
  };
  const fail = (reason) => {
    note('failed', { reason });
    return { status: 'failed', reason, scramble, viewMode, mode: scramble ? 'given' : 'unknown' };
  };
  async function cameraFinish(v) {
    const file = path.join(dir, 'finish-' + v + '.txt');
    try {
      const { stdout } = await run(executable, ['finish-motion', shape, base(v), file]);
      finish[v] = file;
      note('finish-' + v, { summary: stdout.trim() });
    } catch (error) {
      if (!error.stderr?.includes('No stable solved anchor')) throw error;
      note('no-finish-' + v, {});
    }
  }
  for (const v of moving ? ['context'] : views) await cameraFinish(v);
  const canGuide = viewMode === 'both' && video && python;
  if (!Object.keys(finish).length && !(canGuide && scramble)) return fail('no-finish');
  // A clip that already starts with a legible, stationary cube can
  // use the last stable solved interval as its backward anchor. An
  // inspection/pickup run keeps the motion-coherent anchor instead.
  const motionFinish = {...finish};
  let triedStatic = false;
  async function useStaticFinish() {
    if (triedStatic) return;
    triedStatic = true;
    for (const v of views) {
      if (!motionFinish[v]) continue;
      const file = path.join(dir, 'static-' + v + '.txt');
      try {
        const { stdout } = await run(executable, ['finish', shape, base(v), file]);
        finish[v] = file;
        note('static-finish-' + v, {summary:stdout.trim()});
      } catch(error) {
        if (!error.stderr?.includes('No stable solved anchor')) throw error;
        note('keep-motion-finish-' + v, {});
      }
    }
  }
  async function track(config, reverse, restart) {
    const [key, preferred, mode, beam, limit, cameras, style, ...costs] = config;
    const view = select(preferred);
    const anchor = restart?.file ?? (reverse ? (mode === 'perm' ? motionFinish : finish)[view] : starts[view]);
    if (!anchor) return;
    const output = path.join(dir, key);
    const penalties = costs.slice(0, 8);
    while (penalties.length < 8) penalties.push(0);
    const args = [
      mode,
      shape,
      base(view),
      beam,
      limit,
      cameras,
      style,
      reverse ? 'reverse' : 'forward',
      output,
      ...penalties,
      anchor,
      ...costs.slice(8),
      ...(mode === 'perm' ? [catalog] : []),
    ].map(String);
    const configId = sha(JSON.stringify([args, sha(fs.readFileSync(anchor)), restart?.prefix?.at(-1)]));
    const file = output + '.dat',
      meta = output + '.json';
    let lines;
    if (fs.existsSync(meta)) {
      const record = read(meta),
        data = fs.readFileSync(file, 'utf8');
      assert.equal(record.configId, configId);
      assert.equal(record.digest, sha(data));
      if (mode === 'pickup') assert.equal(record.beam, sha(fs.readFileSync(output + '.beam')));
      lines = data.trim().split('\n');
      note('cached-' + key, { view });
    } else {
      const now = performance.now();
      try {
        await run(executable, args);
      } catch (error) {
        if (!/Lost the puzzle|No admissible frame transition/.test(error.stderr ?? '')) throw error;
        note('lost-' + key, { view });
        return;
      }
      lines = fs.readFileSync(file, 'utf8').trim().split('\n');
      if (restart?.prefix) {
        const prior = restart.prefix,
          head = prior.at(-1).split(/\s+/),
          next = lines.shift().split(/\s+/);
        assert.equal(head[0], next[0]);
        assert.equal(head.at(-1), next.at(-1));
        const tail = lines.map((line) => {
          const parts = line.split(/\s+/);
          for (const col of [6,7]) parts[col] = String(Number(parts[col]) + Number(head[col]));
          return parts.join(' ');
        });
        lines = prior.concat(tail);
        fs.writeFileSync(file, lines.join('\n') + '\n');
      }
      const record = {
        key,
        view,
        reverse,
        config,
        configId,
        digest: sha(fs.readFileSync(file)),
        ...(mode === 'pickup' ? {beam:sha(fs.readFileSync(output+'.beam'))} : {}),
        ms: performance.now() - now,
      };
      write(meta, record);
      note(key, { view, frames: lines.length, ms: record.ms });
    }
    return { key, reverse, view, lines };
  }
  const scan = (configs, reverse) => mapBounded(configs, (c) => track(c, reverse), threads);
  let start, recovered, inverseTracks;
  if (scramble) {
    start = advance(cube.solved, scramble);
  } else {
    inverseTracks = await scan(lastLayer, true);
    recovered = await recoverOpening({
      tracks:inverseTracks, images, dir, track, views, executable, shape, note,
      inspection: images.inspection ? path.join(root,'inspection.bin') : undefined,
    });
    if (recovered) {
      start = recovered.initial;
      write(path.join(dir,'initial.json'), {selected:start.join(''), evidence:recovered.evidence});
      const {key,view,lines} = recovered.track;
      const data = lines.join('\n')+'\n';
      fs.writeFileSync(path.join(dir,key+'.dat'),data);
      write(path.join(dir,key+'.json'),{key,view,reverse:true,digest:sha(data),source:recovered.evidence.source});
    }
  }
  if (!start) {
    // No information about the actual initial state enters this branch.
    await useStaticFinish();
    const initialTracks = await scan(unseeded, true);
    const last = Number(
      fs.readFileSync(finish[select('follow')] ?? Object.values(finish)[0], 'utf8').split(' ')[0],
    );
    const restartBatch = async (batch) => {
      const next = await mapBounded(
        batch,
        async ([name, from, age, [beam, ...tuning], limit = full]) => {
          const previous = initialTracks.find((x) => x.key === from);
          if (!previous || age < 1 || age > last - 4 || !previous.lines[age]) return;
          const line = previous.lines[age].split(/\s+/),
            p = restartPose(images, previous.view === select('follow') ? 'follow' : previous.view, line);
          assert(p.every(Number.isFinite));
          const file = path.join(dir, name + '.anchor');
          fs.writeFileSync(file, [line[0], ...p, line.at(-1)].join(' ') + '\n');
          return track([name, 'follow', 'restart', beam, limit, ...tuning], true, {
            file,
            prefix: previous.lines.slice(0, age + 1),
          });
        },
        threads,
      );
      initialTracks.push(...next);
    };
    for (const batch of resumeAtEnd(last)) await restartBatch(batch);
    let { initial, ranking } = inferInitial(initialTracks);
    // A nearly complete reverse read can still lose the first few seconds
    // after motion blur or a brief regrip. Discard only that unstable prefix.
    // Use the highest overall image fit, then require agreement from
    // multiple restarts on the same stable starting colours.
    if (!initial && last > 60) {
      const paths = ranking
        .filter((group) => !group.rejected)
        .flatMap((group) => group.list)
        .sort((a, b) => b.fullFit - a.fullFit)
        .filter((candidate) => candidate.fullFit > 0.7)
        .slice(0, 2);
      const profiles = [
        [75, [234, 26, 0, 1.5, 1.62, 2, 0.14, 1.32, 0, 0, 0, 0.06, 1, 0]],
        [75, [420, 40, 0, 0.88, 0.94, 1.12, 0.15, 0.84, 0, 0, 0, 0.04, 0.5, 0]],
        [100, [310, 30, 0, 0.9, 1.09, 1, 0.245, 1.6, 0, 0, 0, 0.02, 0.45, 0]],
        [100, [384, 36, 2, 1.3, 1.64, 2.3, 0.09, 1.25, 0, 0, 0, 0.12, 0.85, 0]],
      ];
      const restart = paths.flatMap(({ track: from }, j) => {
        const prior = initialTracks.find((t) => t.key === from);
        const limit = +prior.lines[0].split(' ')[0];
        return profiles.map(([index, args], i) => [
          'recover' + String.fromCharCode(97 + 4 * j + i),
          from,
          limit - Math.min(index, Math.floor(limit / 2)),
          args,
        ]);
      });
      if (restart.length) {
        note('retry-opening', { from: paths.map((a) => a.track) });
        await restartBatch(restart);
        const recovery = inferInitial(initialTracks);
        ranking = recovery.ranking;
        if (ranking.find((group) => !group.rejected)?.votes >= 2) initial = recovery.initial;
      }
    }
    start = initial;
    if (ranking.some((group) => group.rejected)) note('reject-solved-opening', {});
    write(path.join(dir, 'initial.json'), { ranking, selected: initial?.join('') });
    if (!start) return fail('ambiguous-initial-state');
  }
  const heads = {}, anchors = {}, direct = {};
  function saveOpening(v, anchor, name, cue) {
    const { index, pose: q, weight, agreement } = anchor;
    const file = path.join(dir, name + '.txt');
    fs.writeFileSync(
      file,
      [index, q.x, q.y, q.scale, q.perspective, ...q.right, ...q.up, ...q.toward, start.join('')].join(' ') +
        '\n',
    );
    note(name, {
      index, time: heads[v][index].time, cue, weight, agreement,
      pickup: !direct[v], projectedFrom: anchor.projectedFrom,
    });
    return file;
  }
  const guide = () => canGuide && !recovered?.track
    ? guidedForward({ root, dir, video, python, frameTimes, images, initial: start,
        seed: starts.context, executable, shape, note })
    : undefined;
  const tracks = [];
  let guided, combined = {};
  if (moving) {
    // Motion uses the sustained pickup in the fixed crop. Steady fits its
    // own magnified pickup. Neither needs the ordinary close-up grid.
    if (images.profile === 'motion') {
      const frames = heads.context = opening(root, 'context', images.context);
      const hit = direct.context = openAnchor(frames, model, start, 'sustained-motion');
      if (hit) starts.context = saveOpening('context', hit, 'motion-open-context', 'sustained-motion');
    }
    if (starts.context || images.profile === 'steady') guided = await guide();
    if (guided?.solved) {
      tracks.push(guided);
      combined = fuse(start, tracks);
      if (guided.steady) {
        if (combined.best) {
          assert(combined.best.example.f === guided.key && !combined.best.example.r);
          images.evidence = { root: guided.evidenceRoot, steady: guided.steady };
        } else {
          tracks.pop();
          fs.rmSync(path.join(guided.evidenceRoot, 'follow.bin'), { force: true });
        }
      }
    }
    if (!combined.best) {
      await images.loadFollow();
      await cameraFinish('follow');
      Object.assign(motionFinish, finish);
      delete starts.context;
    }
  }
  const ordinary = combined.best ? [] : views;
  for (const v of ordinary) {
    heads[v] ??= opening(root, v, images[v]);
    direct[v] = openAnchor(heads[v], model, start);
  }
  for (const v of ordinary) {
    const frames = heads[v];
    const other = v === 'follow' ? 'context' : 'follow';
    const anchor = direct[v] ?? reprojectPickup(frames, model, start, images, other, direct[other])
      ?? openPickup(frames, model, start)
      ?? reprojectPickup(frames, model, start, images, other, anchors[other]);
    if (!anchor) {
      note('missing-opening-' + v, {});
      continue;
    }
    anchors[v] = anchor;
    starts[v] = saveOpening(v, anchor, 'open-' + v, direct[v] ? 'after-hold' : 'pickup');
  }
  // With few samples per move, following every turn from the opening can
  // exhaust the deadline before the independent finish is even considered.
  // Both supplied and visually inferred starts can use these anchors.
  // Keep the guided attempt if either anchor is missing or fusion fails.
  const bidirectionalFirst = canGuide && frameTimes?.length > 1 &&
    sparseRate((frameTimes.length - 1) / (frameTimes.at(-1) - frameTimes[0])) &&
    Object.keys(finish).length > 0 && Object.keys(starts).length > 0;
  async function expanded() {
    try {
      return await wideOpening({ root, dir, images, video, python, start, tracks, anchors, starts, note });
    } catch (error) {
      if (!error.stderr?.includes('No stable solved anchor')) throw error;
      note('no-finish-expanded', {});
    }
  }
  const expandedFirst = images.profile === 'expanded';
  if (expandedFirst) combined = await expanded() ?? {};
  const expandedClosed = expandedFirst && combined.best;
  if (!combined.best && !moving && !bidirectionalFirst) {
    guided = await guide();
    if (guided) tracks.push(...[guided, guided.inverse].filter(Boolean));
    if (guided?.solved || guided?.inverse) combined = fuse(start, tracks);
  }
  const closed = combined.best || guided?.solved || guided?.inverse;
  // A single guided track can close despite an unobserved slice or an
  // extra inverse pair. Keep it eligible, but also look for independent
  // support from the close view, the context view and the solved end.
  const first = combined.best;
  const confirm = !moving && !expandedClosed && first?.across === 1 && !guided?.occlusion &&
    (first.stats.slices > 0 || first.stats.bad > 0 || first.selection.unpaired.length > 0) &&
    views.every(v => starts[v] && finish[v]);
  if (confirm) note('confirm-guided', { source: first.example.f, count: first.count, stats: first.stats });
  if (!combined.best || confirm) {
    if (!Object.keys(finish).length) return fail('no-finish');
    if (!Object.keys(starts).length) return fail('no-opening');
    if (views.every(v=>direct[v])) await useStaticFinish();
    tracks.push(...await mapBounded([...forward, ...backward], (c) => track(c, backward.includes(c)), threads));
    combined = fuse(start, tracks);
  }
  if (!combined.best || confirm || (!closed && views.some(v=>!direct[v]))) {
    const extra = [];
    const view = select('follow');
    if (anchors[view] && !combined.best) {
      const refined = refinePickup(heads[view], model, start, anchors[view]);
      if (refined) {
        const {index, pose:q, agreement} = refined;
        const file = path.join(dir, 'grip.anchor');
        fs.writeFileSync(file,[index,q.x,q.y,q.scale,q.perspective,...q.right,...q.up,...q.toward,start.join('')].join(' ')+'\n');
        note('refine-opening',{view,index,agreement});
        extra.push(() => track(['grip', ...forward[2].slice(1)],false,{file}));
      }
    }
    if (finish[view]) {
      const finalIndex = Number(fs.readFileSync(finish[view], 'utf8').split(' ')[0]);
      // A colour-complete reduction is a natural point to relax the 4x4
      // motion prior. Keep general tracks for parity and interrupted pairing.
      for (const [j, {fields,prefix,from}] of reductions(tracks,view).entries()) {
        const limit = finalIndex - Number(fields[0]) + 4;
        if (limit < 8) continue;
        const name = j?'alternate':'paired';
        const file = path.join(dir,name+'.anchor');
        fs.writeFileSync(file,[fields[0],...fields.slice(9)].join(' ')+'\n');
        note('restart-paired',{view,from,index:Number(fields[0])});
        for (const [key,beam,cameras,...cost] of [
          ['focus',240,22,.73,.87,1.2,.28,.96,2,1,3],
          ['steady',270,22,1.36,1.51,2.2,.09,1.25,.46,1,3],
          ['rigid',220,20,1.12,1.05,3,.265,1.12,1.1,2,5],
        ]) extra.push(()=>track([name+key,view,'paired',beam,limit,cameras,1,...cost],false,{file,prefix}));
      }
    }
    if (inverseTracks) tracks.push(...inverseTracks);
    else for (const spec of lastLayer) extra.push(()=>track(spec,true));
    tracks.push(...await mapBounded(extra, fn=>fn(), threads));
    combined = fuse(start, tracks);
  }
  if (!combined.best && recovered) {
    tracks.push(recovered.track);
    combined = fuse(start, tracks);
  }
  // Keep the first complete reconstruction. If the end did not connect,
  // register the original scramble at a second, independently detected
  // pickup and run only the changed forward views against the same end.
  if (!combined.best && scramble) {
    const alternatives = {};
    for (const v of views) {
      const anchor = openAnchor(heads[v], model, start, 'sustained-motion');
      if (!anchor || (direct[v] && anchor.index === direct[v].index)) continue;
      alternatives[v] = saveOpening(v, anchor, 'motion-open-' + v, 'sustained-motion');
    }
    const configs = forward.filter(([, view]) => alternatives[select(view)]);
    if (configs.length) {
      const resumed = await mapBounded(configs, ([name, view, ...params]) =>
        track(['motion-' + name, view, ...params], false, { file: alternatives[select(view)] }), threads);
      tracks.push(...resumed);
      combined = fuse(start, tracks);
    }
  }
  // Only expand the moving crop after the existing paths have failed.
  // A successful earlier result must not be re-ranked by this recovery.
  if (!combined.best && bidirectionalFirst) {
    guided = await guide();
    if (guided) {
      tracks.push(guided);
      if (guided.inverse) tracks.push(guided.inverse);
      combined = fuse(start, tracks);
    }
  }
  if (!combined.best && !expandedFirst && scramble && canGuide && frameTimes?.length === images.selection.frames) {
    combined = await expanded() ?? combined;
  }
  const { best, combinations, ratings, diagnostics: fusionDiagnostics } = combined;
  const phaseChanges = await phase({ best, tracks, root: images.evidence?.root ?? root, dir, executable, shape });
  if (phaseChanges.length) {
    const row = ratings.find((r) => r.key === best.key);
    if (row) Object.assign(row, { rawCount: row.count, count: best.count });
    note('phase', { changes: phaseChanges });
  }
  write(path.join(dir, 'ranked.json'), { combinations, ratings });
  if (!best) {
    // Keep a machine-readable failure boundary. A plain `no-consistent-path`
    // is too coarse for later debugging because it can mean a missing opening,
    // a missing direction of motion, or a failed forward/backward splice.
    const trackSummary = tracks.map((track) => {
      const rows = track.lines.map((line) => line.split(/\s+/));
      const moves = rows.filter((row) => row[2] && row[2] !== '-');
      return {
        key: track.key,
        view: track.view,
        reverse: track.reverse,
        frames: rows.length,
        turns: moves.length,
        firstTurn: moves[0]?.[0] ?? null,
        lastTurn: moves.at(-1)?.[0] ?? null,
        firstState: rows[0]?.at(-1) ?? null,
        lastState: rows.at(-1)?.at(-1) ?? null,
      };
    });
    const forwardTurns = trackSummary.filter((track) => !track.reverse && track.turns > 0).length;
    const backwardTurns = trackSummary.filter((track) => track.reverse && track.turns > 0).length;
    const missingDirect = views.filter((view) => !direct[view]);
    const primary = forwardTurns === 0
      ? 'forward-action-extraction'
      : backwardTurns === 0
        ? 'reverse-action-extraction'
        : 'path-fusion';
    const diagnostic = {
      stage: primary,
      reason: 'no-consistent-path',
      views,
      opening: {
        direct: Object.fromEntries(views.map((view) => [view, Boolean(direct[view])])),
        registered: Object.keys(starts),
        missingDirect,
        anchors: Object.keys(anchors),
      },
      finish: Object.fromEntries(Object.entries(finish).map(([view, file]) => [
        view,
        { file: path.basename(file), state: fs.readFileSync(file, 'utf8').trim().split(/\s+/).at(-1) },
      ])),
      tracks: trackSummary,
      fusion: {
        combinations: combinations ?? 0,
        ratings: ratings?.length ?? 0,
        nearestPair: fusionDiagnostics ?? null,
      },
      contributing: missingDirect.length ? ['partial-opening-registration'] : [],
    };
    write(path.join(dir, 'failure-diagnostics.json'), diagnostic);
    note('failure-diagnostics', {
      stage: primary,
      missingDirect,
      registered: Object.keys(starts),
      forwardTurns,
      backwardTurns,
      combinations: combinations ?? 0,
    });
    return fail('no-consistent-path');
  }
  if (guided?.occlusion && best.example.f === guided.key) {
    const { first, after } = guided.occlusion;
    best.occlusion = { first, after };
    for (const item of best.items) {
      if (item.i < first || item.i >= after) continue;
      item.estimated = true;
      item.reason = 'occluded';
    }
  }
  const end = advance(start, best.words);
  assert(G.some((g) => applyTurn(cube.solved, g).join('') === end.join('')));
  assert(
    best.items.every(
      (a, i, all) => a.i >= 0 && a.i < images.context.frames && (!i || a.at + 0.0001 >= all[i - 1].at),
    ),
  );
  note('candidate', {
    count: best.count,
    estimated: best.items.filter((t) => t.turn && t.estimated).length,
    combinations,
  });
  return { status: 'candidate', mode: scramble ? 'given' : 'unknown', scramble, viewMode, ...best, rank: 1 };
}
