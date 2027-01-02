import { sparseRate } from '../../../lib/video-recon/multi/native/reader-order.mjs';
import { guidedForward } from './guided-forward.mjs';
import { wideOpening } from './wide-opening.mjs';
import { assert, fs, path, run, sha, read, write, opening, catalog } from './reader-host.mjs';
import { openingModel } from '../../../lib/video-recon/multi/grid-open-votes.ts';
import { openAnchor } from '../../../lib/video-recon/multi/grid-open-locate.ts';
import { openPickup, refinePickup } from './open.mjs';
import { applyTurn } from '../../../lib/video-recon/multi/geometry.ts';
import { advance, turns, cube, G } from './turns.mjs';
import { fuse } from './fuse.mjs';
import { phase } from './phase.mjs';
import { recoverOpening } from './recover.mjs';

const full = 2401;
const model = openingModel(cube);
const solvedViews = new Set(G.map((g) => applyTurn(cube.solved, g).join('')));

// Different motion costs operate on the same moving grid at 25 Hz.
// Columns after mode: beam, frame limit, camera count, layer restriction,
// turn, quick turn, viewpoint, color loss, scale, cadence, final run, repeat.
const forward = [
  ['coverage', 'follow', 'standard', 130, full, 18, 0, 1.35, 1.38, 2, 0.09, 1.25],
  ['light', 'follow', 'standard', 130, full, 18, 0, 1, 1, 1.15, 0.2, 0.85],
  ['hold', 'follow', 'standard', 300, full, 25, 2, 1.35, 1.6, 2.3, 0.09, 1.25],
  ['outer', 'follow', 'final', 196, full, 25, 2, 1, 1.8, 1.5, 0.025, 1.83],
  ['fluid', 'follow', 'fluid', 118, full, 19, 0, 0.6, 1.1, 0.98],
];
const backward = [
  ['fast', 'follow', 'cadence', 155, 168, 21, 0, 0.85, 0.9, 1.2, 0.245, 1.3, 1.05, 6, 2.2],
  ['contrast', 'follow', 'standard', 130, full, 18, 0, 0.9, 1.09, 1, 0.245, 1.6],
  ['two', 'follow', 'final', 220, 236, 22, 0, 0.64, 0.96, 1, 0.16, 1.19, 1.28, 23, 1.7],
];
// These profiles use a common library of final-layer algorithms, then
// release the remaining moves to the ordinary optical search. They can
// never determine a full solve or initial state by library lookup.
const lastLayer = [
  ['stride', 'follow', 'perm', 242, full, 21, 0, 1.4, 1.1, 3.5, .16, 1.4, .45, .6, 28],
  ['reduced', 'follow', 'perm', 228, full, 20, 3, 1.46, 1.24, 3.5, .16, 1.4, .45, .6, 25],
  ['restricted', 'follow', 'perm', 236, full, 20, 4, 1.5, 1.4, 3.2, .14, 1.35, .5, .4, 22],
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
  ['double', 'follow', 'final', 220, full, 22, 0, 1.3, 1.42, 2, 0.025, 1.83, 0.74, 22, 2.1],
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

// The strongest solved view may be during release. Walk back to the first
// supported pose in that same short burst, allowing one blurred frame.
// Never cross a longer gap or look outside the selected moving crops.
function earlierFinish(views, last, times) {
  let first;
  for (let j = (views?.length ?? 0) - 1; j >= 0; j--) {
    const view = views[j];
    if (view.i >= last) continue;
    if ((first?.i ?? last) - view.i > 2 || times[last] - times[view.i] > .2) break;
    first = view;
  }
  return first;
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
  cameraRuntime,
  frameTimes,
  scramble = '',
  threads = 3,
  log = () => {},
}) {
  assert(Number.isInteger(threads) && threads >= 1 && threads <= 4);
  const viewMode = 'follow';
  const views = [viewMode];
  assert.equal(images.follow.frames, images.selection.frames);
  assert.equal(images.boxes.length, images.follow.frames);
  const dir = path.join(root, (scramble ? 'given' : 'unknown') + '-' + viewMode);
  fs.mkdirSync(dir, { recursive: true });
  const id = {
    scramble,
    exe: sha(fs.readFileSync(executable)),
    follow: images.follow.hash,
    boxes: sha(JSON.stringify(images.boxes)),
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
  await cameraFinish(viewMode);
  const canGuide = !!(video && cameraRuntime);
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
    const [key, view, mode, beam, limit, cameras, style, ...costs] = config;
    assert.equal(view, viewMode);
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
        ...(restart?.finish && { finish: restart.finish }),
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
      tracks:inverseTracks, dir, track, executable, shape, note,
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
      fs.readFileSync(finish.follow, 'utf8').split(' ')[0],
    );
    const restartBatch = async (batch) => {
      const next = await mapBounded(
        batch,
        async ([name, from, age, [beam, ...tuning], limit = full]) => {
          const previous = initialTracks.find((x) => x.key === from);
          if (!previous || age < 1 || age > last - 4 || !previous.lines[age]) return;
          const line = previous.lines[age].split(/\s+/),
            p = line.slice(9, 22).map(Number);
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
  function writeAnchor(file, index, q, state) {
    fs.writeFileSync(
      file,
      [index, q.x, q.y, q.scale, q.perspective, ...q.right, ...q.up, ...q.toward, state.join('')].join(' ') +
        '\n',
    );
  }
  function saveOpening(v, anchor, name, cue) {
    const { index, pose, weight, agreement } = anchor;
    const file = path.join(dir, name + '.txt');
    writeAnchor(file, index, pose, start);
    note(name, {
      index, time: heads[v][index].time, cue, weight, agreement,
      pickup: !direct[v],
    });
    return file;
  }
  const frames = heads.follow = opening(root, viewMode, images.follow);
  direct.follow = openAnchor(frames, model, start);
  const anchor = direct.follow ?? openPickup(frames, model, start)
    ?? openAnchor(frames, model, start, 'sustained-motion');
  if (anchor) {
    anchors.follow = anchor;
    starts.follow = saveOpening(viewMode, anchor, 'open-follow', direct.follow ? 'after-hold' : 'pickup');
  } else note('missing-opening-follow', {});

  const tracks = [];
  const fps = frameTimes?.length > 1 ? (frameTimes.length - 1) / (frameTimes.at(-1) - frameTimes[0]) : 0;
  const lowRate = sparseRate(fps);
  let guided;
  let combined = {};
  // A second, stabilized trajectory may recover an occluded pickup. Project
  // it back into the primary moving crop before comparing any paths.
  async function guide() {
    if (!canGuide || recovered?.track) return;
    guided = await guidedForward({ root, dir, video, cameraRuntime, frameTimes, images, initial: start,
      seed: starts.follow, executable, shape, note, lowRate });
    if (guided) {
      tracks.push(guided);
      if (guided.inverse) tracks.push(guided.inverse);
      combined = fuse(start, tracks);
    }
  }
  async function expanded() {
    try {
      return await wideOpening({ root, dir, images, video, cameraRuntime, start, tracks, anchors, starts, note });
    } catch (error) {
      if (!error.stderr?.includes('No stable solved anchor')) throw error;
      note('no-finish-expanded', {});
    }
  }
  // Few samples per turn favour an independent scan from the solved end.
  // At higher rates, try the centre and pairing landmarks first.
  const bidirectional = !!(starts.follow && finish.follow);
  if (!lowRate || !bidirectional) await guide();
  if (!combined.best && bidirectional) {
    if (direct.follow) await useStaticFinish();
    tracks.push(...await mapBounded([...forward, ...backward], (c) => track(c, backward.includes(c)), threads));
    combined = fuse(start, tracks);
  }
  if (bidirectional && (!combined.best || !direct.follow)) {
    const extra = [];
    const view = viewMode;
    if (anchors[view] && !combined.best) {
      const refined = refinePickup(heads[view], model, start, anchors[view]);
      if (refined) {
        const {index, pose:q, agreement} = refined;
        const file = path.join(dir, 'grip.anchor');
        writeAnchor(file, index, q, start);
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
  // pickup and retry only if it lands on a different frame.
  if (!combined.best && scramble && bidirectional) {
    const second = openAnchor(frames, model, start, 'sustained-motion');
    if (second && second.index !== anchor.index) {
      const file = saveOpening(viewMode, second, 'motion-open-follow', 'sustained-motion');
      const resumed = await mapBounded(forward, ([name, ...params]) =>
        track(['motion-' + name, ...params], false, { file }), threads);
      tracks.push(...resumed);
      combined = fuse(start, tracks);
    }
  }
  // Preserve every existing direct match. Only retry the backward half
  // when the registered opening still cannot meet the solved end.
  if (!combined.best && scramble && lowRate && bidirectional) {
    const last = Number(fs.readFileSync(finish.follow, 'utf8').split(' ')[0]);
    const earlier = earlierFinish(images.follow.finishViews, last, frameTimes);
    if (earlier) {
      const file = path.join(dir, 'release.anchor');
      writeAnchor(file, earlier.i, earlier.pose, cube.solved);
      const summary = `finish before release best ${earlier.i} fit ${earlier.fit}`;
      note('before-release', { index: earlier.i, last, summary });
      const resumed = await mapBounded(backward, ([name, ...params]) =>
        track(['release-' + name, ...params], true, { file, finish: summary }), threads);
      tracks.push(...resumed);
      combined = fuse(start, tracks);
    }
  }
  // Recover fast pickup motion with a larger per-frame crop. Never
  // substitute an observation from a stationary field of view.
  if (!combined.best && scramble && starts.follow && canGuide && frameTimes?.length === images.selection.frames) {
    combined = await expanded() ?? combined;
  }
  if (!combined.best && lowRate && bidirectional) await guide();
  if (!combined.best && !finish.follow) return fail('no-finish');
  if (!combined.best && !starts.follow) return fail('no-opening');
  const { best, combinations, ratings, diagnostics: fusionDiagnostics } = combined;
  const phaseChanges = await phase({ best, tracks, root, dir, executable, shape });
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
      (a, i, all) => a.i >= 0 && a.i < images.follow.frames && (!i || a.at + 0.0001 >= all[i - 1].at),
    ),
  );
  note('candidate', {
    count: best.count,
    estimated: best.items.filter((t) => t.turn && t.estimated).length,
    combinations,
  });
  return { status: 'candidate', mode: scramble ? 'given' : 'unknown', scramble, viewMode, ...best, rank: 1 };
}
