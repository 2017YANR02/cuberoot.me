// Run from the repository root. The board reads ledger.js directly. This command
// validates the claims, stages only explicitly selected local photos and updates the short Markdown view.
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync, existsSync, realpathSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import './ledger.js';

const checking = process.argv.includes('--check');
const base = 'design/space/progress/';
const tracker = 'docs/design/space/shanghai-3a-game-tracker.md';
const record = '.local-data/space/mac-20261229/';
const pictures = '.local-data/space/progress/images/';
const md = readFileSync(tracker, 'utf8');
const client = resolve('core/packages/client/package.json');
const load = createRequire(client);
const { require: fromTS } = load('tsx/cjs/api');
const { atlasSiteIndex, atlasScenes } = fromTS('./app/[lang]/space/atlas/regions.ts', client);
const { inside } = fromTS('./app/[lang]/space/space-shanghai-sightlines.ts', client);
const areas = load('./app/[lang]/space/atlas/progress-areas.json');
const cameras = load('./app/[lang]/space/space-shanghai-cameras.json');
const sites = atlasSiteIndex();
// Only file: readers need a snapshot. The local server imports Atlas on request.
const offlineIndex = 'globalThis.atlasSites=' + JSON.stringify(sites) + ';\n';
if (checking) assert.equal(readFileSync(base + 'sites.js', 'utf8'), offlineIndex, 'Refresh offline labels with sync.mjs');
const { stages, groups, districts, updated, edition, scope, application } = globalThis.huangpuProgress;
const all = groups.flatMap(g => g.tasks);
const ids = new Set();
const media = new Map();
function unique(key) {
  assert(/^[A-Za-z0-9-]{1,46}$/.test(key) && !ids.has(key), key);
  ids.add(key);
}
function material(file) {
  const path = resolve(record, file);
  assert(path.startsWith(resolve(record) + '/') && existsSync(path) && path === realpathSync(path), file);
  return path;
}
const scoped = Object.values(scope).flat();
assert(new Set(scoped).size === scoped.length && scoped.every(id => all.some(t => t.id === id)), 'Check evidence scopes');
const custom = {
  waterline:all.find(t => t.id === 'switch').evidence.replace(/controls\/steer7c02\/result.json$/, 'water/rail7b20w01/sd-turn-jump-open.jpg'),
  curb02:'reviews/comfort/curb02-comparison.png',
  switch:all.find(t => t.id === 'switch').evidence.replace(/result\.json$/, 'fresh-keyboard.jpg'),
  lujiazui:'stills1/lujiazui-night.jpg',
  bund:'stills1/bundPanorama-night.jpg',
  northBund:'stills1/northBund-night.jpg',
};
for (const g of groups) {
  unique(g.id);
  assert(g.goal && g.tasks.length && g.priority.split(' / ').every(label => /^P[0-2]$/.test(label)));
  for (const t of g.tasks) {
    unique(t.id);
    assert(t.title && t.next && t.detail && Object.hasOwn(stages,t.state), t.id);
    if (t.state === 'pass') assert(t.evidence && scoped.includes(t.id) && t.detail.includes(edition), 'Missing scoped evidence for ' + t.id);
    if (t.evidence) material(t.evidence);
    if (t.gallery) assert(readFileSync(material('reports/status/7c.js'), 'utf8').includes("'" + t.gallery + "'"), t.gallery);
    if (t.image) media.set('check-' + t.image, material(custom[t.image] || 'reports/' + t.image + '.jpg'));
    for (const row of t.comparisons ?? []) {
      assert(row.title && /^[a-zA-Z0-9]+$/.test(row.scene) && /^[a-z]+$/.test(row.mode));
      assert(row.shots.length === 2);
      for (const shot of row.shots) {
        const key = 'check-' + t.id + '-' + shot.key;
        assert(shot.label && /^check-[a-z0-9-]{1,52}$/.test(key) && !media.has(key), key);
        media.set(key, material(shot.source));
      }
    }
  }
}
assert.deepEqual([...districts.map(d => d.id)].sort(), [...sites.map(s => s.id)].sort(), 'Keep every map site');
// Each camera anchor and map label must belong to exactly one review area.
// A moved camera or an overlapping neighbouring polygon needs a boundary review.
assert.deepEqual(Object.keys(areas).sort(), sites.map(s => s.id).sort(), 'Keep every map area');
for (const { id, sceneId, anchor } of atlasScenes) {
  const [x, , z] = cameras[sceneId][anchor];
  for (const [px, pz] of [[x, z], areas[id].label]) {
    const owners = Object.keys(areas).filter(key =>
      areas[key].polygons.some(([points, ...holes]) => inside({ points, holes }, px, pz)));
    assert.deepEqual(owners, [id], 'Check the review area for ' + id);
  }
}
// Cross-city campaigns (e.g. the 16-stop tour) are tracked separately.
// A local result needs its own capture and a record for every linked check.
const regional = new Set(['atlas', 'weather', 'quay', 'far']);
function checkDistrict(d, site) {
  const report = JSON.parse(readFileSync(material(d.evidence), 'utf8'));
  assert(report.id === site.id && report.sceneId === site.sceneId && report.edition === edition, d.id);
  assert(report.photo === d.photo && d.caption && report.scope === d.next && report.detail === d.detail, d.id);
  assert.equal(report.status, d.state, d.id);
  assert.deepEqual(Object.keys(report.checks).sort(), [...d.tasks].sort(), d.id);
  if (d.state === 'pass') {
    const run = d.photo.slice(0, d.photo.lastIndexOf('/') + 1);
    const summary = JSON.parse(readFileSync(material(run + 'summary.json'), 'utf8'));
    const page = JSON.parse(readFileSync(material(run + 'info.json'), 'utf8'));
    if (summary.signed?.runtime?.kind === 'isolated-marina-water-v1') {
      assert(summary.ok && summary.errors === 0 && !summary.invalid.length, d.id);
    } else {
      assert.deepEqual(summary.errors, [], d.id);
      assert.deepEqual(summary.assetFailures, [], d.id);
    }
    // MapLibre cancels obsolete tiles while zooming or leaving the atlas.
    // Game assets still need a response, as do map requests with no explicit cancellation.
    assert(!page.err.length && page.reqs.some(r => r.url.startsWith('shanghai-stream/')), d.id);
    for (const request of page.reqs) {
      if (request.status == null && request.failure === 'net::ERR_ABORTED' && request.url.startsWith('atlas/')) continue;
      assert.equal(request.status, 200, d.id + '/' + request.url);
    }
    assert(page.marks.length > 0 && page.marks.every(m => !m.gl && !m.guard), d.id);
    for (const key of d.tasks) {
      const task = all.find(t => t.id === key);
      const check = report.checks[key];
      assert(task.state === 'pass' || (regional.has(key) && task.state === 'doing'), key);
      assert(check.status === 'pass' && check.result && check.files.length, d.id + '/' + key);
      for (const file of check.files) material(file);
      if (key === 'atlas') {
        const entry = check.files.find(file => file.endsWith('/arrival.json'));
        const { place, entered } = JSON.parse(readFileSync(material(entry), 'utf8'));
        assert(place.id === d.id && entered.view === site.sceneId, d.id);
      }
      if (key === 'weather') {
        const images = check.files.filter(file => file.endsWith('.jpg'));
        const log = check.files.find(file => file.endsWith('/evidence.json'));
        const captures = JSON.parse(readFileSync(material(log), 'utf8'));
        for (const [period, time] of [['day', '10:45'], ['night', '19:25']]) {
          const image = images.find(file => file.endsWith('-' + period + '.jpg'));
          const capture = captures.find(c => log.replace(/evidence\.json$/, c.tag + '.jpg') === image);
          assert(capture && capture.time === time && capture.weather === 'sunny' && capture.tiles.length &&
            capture.distance < .15 && capture.errors === 0 && capture.protect === 'normal', d.id + '/' + period);
        }
      }
      if (key === 'lights') {
        const log = check.files.find(file => file.endsWith('/shibu/result.json'));
        const lamps = JSON.parse(readFileSync(material(log), 'utf8'));
        assert(lamps.updatedHeads >= 6 && lamps.shots >= 3 * lamps.updatedHeads &&
          lamps.holds >= 16 && lamps.physicalPasses >= 36 && lamps.stopRange[0] > 0, d.id + '/' + key);
      }
      if (key === 'moire') {
        const gate = check.files.find(file => file.endsWith('/gate.json'));
        const { measures, sweep, points } = JSON.parse(readFileSync(material(gate), 'utf8'));
        assert(sweep === false && points === 90, d.id);
        for (const action of ['yaw', 'dolly']) for (const step of ['out', 'back']) {
          const result = measures[action + '-after-' + step];
          assert(result.screenPass && result.adjacentPairs >= 8 && result.ratio <= .85 &&
            result.contrast >= .85 && result.relative <= .94 && Math.abs(result.drift) <= 1, d.id);
        }
      }
    }
  }
}
for (const d of districts) {
  unique(d.id);
  assert(d.next && d.detail && Object.hasOwn(stages,d.state), d.id);
  const site = sites.find(s => s.id === d.id);
  assert(d.tasks.length && d.tasks.every(k => all.some(t => t.id === k)), d.id);
  if (d.state === 'pass') assert(d.evidence && d.photo, 'Site needs its own sign-off');
  if (d.evidence) checkDistrict(d, site);
  media.set('area-' + d.id, material(d.photo || 'atlas1226/run-atlas/' + site.sceneId + '.jpg'));
}
if (!checking) mkdirSync(pictures, {recursive:true});
const sharp = load('sharp');
for (const [key, path] of media) {
  const file = pictures + key + '.jpg';
  if (checking) {
    const info = await sharp(file).metadata();
    assert(info.width > 0 && info.height > 0 && info.format === 'jpeg', key);
  } else {
    const data = await sharp(path).resize({width:1280,withoutEnlargement:true}).jpeg({quality:89,chromaSubsampling:'4:4:4'}).toBuffer();
    if (!existsSync(file) || !readFileSync(file).equals(data)) writeFileSync(file, data);
  }
}
const keys = Object.keys(stages);
const count = (tasks, k) => tasks.filter(t => t.state === k).length;
const cells = items => keys.map(k => count(items,k)).join(' | ');
const start = '<!-- shanghai-progress:start -->';
const end = '<!-- shanghai-progress:end -->';
assert(md.split(start).length === 2 && md.split(end).length === 2 && md.indexOf(start) < md.indexOf(end));
const body = [
  start,
  '[打开交互看板](../../../design/space/progress/index.html)　[查看地理分区](../../../design/space/progress/index.html#places)　[查看待修复项](../../../design/space/progress/index.html#work?state=fix)',
  '',
  updated + '（北京时间）　' + edition + ' 测试版，' + application + '。' + groups.length + ' 个功能板块，' + all.length + ' 项本轮验收。黄色表示已有功能或模型，等待本轮实测验收。绿色只覆盖写明的测试范围。',
  '',
  '| 板块 | ' + keys.map(k => stages[k][2] + ' ' + stages[k][0]).join(' | ') + ' |',
  '| --- | ---: | ---: | ---: | ---: |',
  ...groups.map(g => '| [' + g.title + '](../../../design/space/progress/index.html#work/' + g.id + ') | ' + cells(g.tasks) + ' |'),
  '| **本轮合计** | ' + cells(all) + ' |',
  '',
  '地图上的 ' + districts.length + ' 个区块独立统计。' + keys.map(k => stages[k][2] + ' ' + stages[k][0] + ' ' + count(districts,k) + ' 个').join('，') + '。进入地点只验证了入口，不能据此认定整区已验收。',
  '',
  '| 地图区块 | 当前状态 | 验收范围或待办 |',
  '| --- | --- | --- |',
  ...districts.map(d => {
    const site = sites.find(s => s.id === d.id);
    return '| [' + site.name + '](../../../design/space/progress/index.html#places/' + d.id + ') | ' +
      stages[d.state][2] + ' ' + stages[d.state][0] + ' | ' + d.next + ' |';
  }),
  end,
].join('\n');
const next = md.slice(0,md.indexOf(start)) + body + md.slice(md.indexOf(end) + end.length);
if (checking) assert(next === md, 'Update the Markdown summary with node design/space/progress/sync.mjs');
else if (next !== md) {
  assert(md === readFileSync(tracker, 'utf8'), 'Tracker changed during refresh');
  writeFileSync(tracker, next);
}
if (!checking) writeFileSync(base + 'sites.js', offlineIndex);
console.log({edition, updated, groups: groups.length, tasks: all.length, status:cells(all), districts:districts.length, districtStatus:cells(districts), photos:media.size});
