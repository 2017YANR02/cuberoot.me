/** Standalone, offline review. Counts come from Row, never from the displayed status text. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { resolveWorkspacePath } from '../resolve-workspace-path.mjs';
import type { Color, Outcome, Row } from './types.mts';

const labels: Record<Color, string> = { white: '白', yellow: '黄', red: '红', orange: '橙', green: '绿', blue: '蓝' };
const colors = Object.keys(labels) as Color[];
const outcome: Record<Outcome, string> = { correct: '正确', wrong: '答错', 'no-answer': '未答' };
const split = { all: '全部样本', dev: '开发集', holdout: '留出集' };
const source = { raw: '自动网格', reliable: '自动网格 · 仅高置信', oracle: '给定角点', baseline: '基线 · 自动网格', yolo: 'YOLO · 投影配对' };
type Source = keyof typeof source;
type Pairs = Map<string, Row>;

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const unique = (values: string[]) => [...new Set(values)];
const option = (key: string, label: string) => `<option value="${escape(key)}">${escape(label)}</option>`;
const pct = (n: number, total: number) => total ? `${(100 * n / total).toFixed(1)}%` : '—';
const ratio = (n: number, total: number) => total ? `${n}/${total} <small>${pct(n, total)}</small>` : '—';
const correct = (row: Row) => row.outcome === 'correct';
const wrong = (row: Row) => row.outcome === 'wrong';

function pairs(rows: Row[], baseline: Row[]): Pairs {
  const index = new Map(baseline.map(row => [row.id, row]));
  return new Map(rows.flatMap(row => {
    const before = index.get(row.id);
    return before && (['split', 'group', 'size', 'light', 'target', 'caseName'] as const).every(k => row[k] === before[k])
      && row.truth.join() === before.truth.join() ? [[row.id, before] as const] : [];
  }));
}

function times(values: number[]) {
  const ms = values.filter(Number.isFinite).sort((a, b) => a - b);
  const quantile = (p: number) => ms[Math.ceil(ms.length * p) - 1].toFixed(1);
  return ms.length ? `${quantile(.5)} / ${quantile(.95)} ms` : '—';
}

function table(headers: string[], rows: (string | number)[][], style = '') {
  return `<table class="${style}"><thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([title, ...cells]) => `<tr><th scope="row">${title}</th>${cells.map((v, i) =>
      `<td data-title="${headers[i + 1]}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function lightTable(rows: Row[], before?: Pairs) {
  const groups = unique(rows.map(r => r.light));
  return table(['光照', '结果分布', ...(before ? ['基线答对'] : []), '本轮答对', '答错', '未答', '给定角点答对'],
    [...groups, null].map(light => {
      const set = light === null ? rows : rows.filter(r => r.light === light);
      const count = set.length, yes = set.filter(correct).length, no = set.filter(wrong).length;
      const title = light === null ? '合计' : `<a href="#samples" data-light="${escape(light)}">${escape(light)}</a>`;
      return [title, `<span class="bar" aria-hidden="true"><i style="flex:${yes}"></i><i style="flex:${no}"></i><i style="flex:${count - yes - no}"></i></span>`,
        ...(before ? [ratio(set.filter(r => correct(before.get(r.id)!)).length, count)] : []),
        ratio(yes, count), no, count - yes - no, ratio(set.filter(r => r.oracle === 'correct').length, count)];
    }), 'lights');
}

function diagnostics(rows: Row[], before?: Pairs) {
  const metrics: [string, (rows: Row[]) => string][] = [
    ['网格定位通过', rs => ratio(rs.filter(r => r.gridOk).length, rs.length)],
    ['唯一恢复正确状态', rs => ratio(rs.filter(r => r.exactState).length, rs.length)],
    ['已返回公式中答错', rs => ratio(rs.filter(wrong).length, rs.filter(r => r.outcome !== 'no-answer').length)],
    ['自动未答对，给定角点后答对', rs => ratio(rs.filter(r => !correct(r) && r.oracle === 'correct').length, rs.length)],
    ['自动答对，给定角点后未答对', rs => ratio(rs.filter(r => correct(r) && r.oracle !== 'correct').length, rs.length)],
    ['给定角点后仍未答对', rs => ratio(rs.filter(r => !correct(r) && r.oracle !== 'correct').length, rs.length)],
    ['自动查公式耗时 P50 / P95', rs => times(rs.map(r => r.elapsedMs))],
  ];
  const prior = before && rows.map(r => before.get(r.id)!);
  return `<h2>定位对结果的影响</h2>
    <p>网格通过要求阶数正确，且每个目标色块的采样中心都在对应格的安全区，不含侧面校色用的中心。给定角点时同时提供正确阶数，颜色仍由算法判断。剩余失败也可能来自状态歧义或公式匹配。</p>
    ${table(['指标', ...(prior ? ['基线'] : []), '本轮'], metrics.map(([k, fn]) => [k, ...(prior ? [fn(prior)] : []), fn(rows)]), 'metrics')}
    <p>各项按图片统计。耗时取本机单张自动流程的第 50 和第 95 百分位，不含图像解码和辅助实验。</p>`;
}

function hybridTable(rows: Row[]) {
  if (!rows.every(r => r.assisted)) return '';
  const used = rows.filter(r => r.assisted!.used);
  const fitted = used.filter(r => r.assisted!.fitted);
  const sized = fitted.filter(r => r.assisted!.detectedSize != null);
  const predictions = [2, 3, 4].map(n => `${n} 阶 ${sized.filter(r => r.assisted!.detectedSize === n).length} 张`).join('、');
  const sizeSummary = [
    fitted.length && `模型在 ${fitted.length} 张图上拟合出网格，其中 ${fitted.filter(r => r.assisted!.gridOk).length} 张通过真实投影复核。`,
    sized.length && `模型判定为 ${predictions}，共 ${sized.filter(r => r.assisted!.detectedSize !== r.size).length} 张判错阶数。`,
    sized.length < fitted.length && `有 ${fitted.length - sized.length} 张旧记录未保存判阶结果。`,
  ].filter(Boolean).join('');
  const output = rows.map(r => r.assisted!);
  const no = output.filter(a => a.outcome === 'wrong').length;
  const yes = output.filter(a => a.outcome === 'correct').length;
  return `<h2>CV 未答时再用 YOLO</h2>
    <p>只对 CV 没有返回指定公式的 ${used.length} 张图尝试补识别。模型只根据图像拟合网格，评测程序不向它提供真实阶数、角点或颜色。网页自动重试会考虑所有类别的结果。</p>
    ${sizeSummary ? `<p>${sizeSummary}</p>` : ''}
    <p>合并后答对 <b>${ratio(yes, rows.length)}</b>，答错 ${no} 张，未答 ${rows.length - no - yes} 张。自动流程合计耗时 P50 / P95 为 ${times(output.map(a => a.elapsedMs))}，不含首次加载模型。</p>
    ${table(['光照', '仅 CV 答对', '触发补识别', '拟合出网格', '合并后答对', '答错', '未答'],
      [...unique(rows.map(r => r.light)), null].map(light => {
        const set = light === null ? rows : rows.filter(r => r.light === light);
        const a = set.map(r => r.assisted!);
        return [light === null ? '合计' : escape(light), ratio(set.filter(correct).length, set.length), a.filter(v => v.used).length,
          a.filter(v => v.fitted).length, ratio(a.filter(v => v.outcome === 'correct').length, set.length),
          a.filter(v => v.outcome === 'wrong').length, a.filter(v => v.outcome === 'no-answer').length];
      }), 'comparison')}`;
}

function yoloNotes(rows: Row[], fromBaseline: boolean) {
  const probes = rows.filter(r => r.yolo);
  if (!probes.length) return '';
  const cells = probes.flatMap(r => r.truth.map((color, i) => ({ color, found: r.yolo!.colors[i] })));
  const seen = cells.filter(c => c.found != null);
  const hits = seen.filter(c => c.color === c.found).length;
  return `<h2>YOLO 单图检测</h2>
    <p>${fromBaseline ? '下表沿用基线的同图单独检测记录。' : ''}评分时用已知投影配对色块，只衡量检测覆盖和颜色准确率，与用模型自己拟合网格查公式分开统计。</p>
    ${table(['指标', '观测结果'], [
      ['运行检测的图片', ratio(probes.length, rows.length)],
      ['检测到魔方框', ratio(probes.filter(r => r.yolo!.box).length, probes.length)],
      ['已配对色块 / 待识别色块', ratio(seen.length, cells.length)],
      ['判对 / 已配对色块', ratio(hits, seen.length)],
      ['判对 / 待识别色块', ratio(hits, cells.length)],
      ['单图检测耗时 P50 / P95', times(probes.map(r => r.yolo!.elapsedMs))],
    ], 'metrics')}`;
}

function readings(r: Row, mode: Source, before?: Row) {
  if (mode === 'yolo') return r.yolo?.colors ?? [];
  if (mode === 'oracle') return r.oracleRaw;
  if (mode === 'baseline') return before?.raw ?? [];
  if (mode === 'reliable') return r.raw.map((c, i) => r.reliable[i] ? c : null);
  return r.raw;
}

function matrix(rows: Row[], mode: Source, before?: Pairs) {
  const counts = colors.map(() => colors.map(() => 0));
  let total = 0, hits = 0, matchedImages = 0;
  for (const row of rows) {
    const measured = readings(row, mode, before?.get(row.id));
    if (measured.some(Boolean)) matchedImages++;
    row.truth.forEach((c, i) => {
      const value = measured[i];
      if (!value) return;
      counts[colors.indexOf(c)][colors.indexOf(value)]++;
      total++;
      if (value === c) hits++;
    });
  }
  const peak = Math.max(1, ...counts.flatMap((row, i) => row.filter((_, j) => i !== j)));
  const errors = counts.map((row, i) => [labels[colors[i]], ...row.map((n, j) => {
    if (i === j) return `<span class="diag">${n}</span>`;
    if (!n) return '0';
    const pair = `${mode}-${i}-${j}`, label = `${labels[colors[i]]}判成${labels[colors[j]]}`;
    return `<a href="#samples" data-pair="${pair}" data-label="${label}" aria-label="${label}，${n} 格" style="--heat:${10 + 32 * n / peak}%">${n}</a>`;
  })]);
  return `<div data-mode="${mode}" ${mode === 'raw' ? '' : 'hidden'}>
    <p>${matchedImages} 张图有可计数的色块，判对 ${ratio(hits, total)}，误判 ${total - hits} 格。行是真实颜色，列是判定颜色。</p>
    ${table(['真 / 判', ...colors.map(c => labels[c])], errors, 'matrix')}</div>`;
}

function examples(rows: Row[], before?: Pairs) {
  // A fixed choice, independent of success. Same camera and cube in all three views.
  const first = rows.filter(r => r.group === rows[0].group);
  const photos = ['soft', 'gloss', 'back'].map(mode => first.find(r => r.id.endsWith('-' + mode)));
  if (photos.some(r => !r)) return '';
  return `<div class="examples">${photos.map(row => {
    const r = row!, prior = before?.get(r.id);
    const image = 'images/' + encodeURIComponent(r.id) + '.png';
    return `<figure><a href="${image}" target="_blank" rel="noopener"><img src="${image}" loading="lazy" alt="${escape(r.light + '下的' + r.caseName)}"></a>
      <figcaption><strong>${escape(r.light)}</strong> · ${prior ? '基线' + outcome[prior.outcome] + '，' : ''}CV ${outcome[r.outcome]}${r.assisted?.used ? '，补识别' + outcome[r.assisted.outcome] : ''}</figcaption></figure>`;
  }).join('')}</div>`;
}

function section(rows: Row[], fromBaseline: boolean, baseline?: Row[]) {
  const matches = baseline && pairs(rows, baseline);
  const before = matches?.size === rows.length ? matches : undefined;
  const yes = rows.filter(correct).length, no = rows.filter(wrong).length;
  const modes: Source[] = ['raw', 'reliable', 'oracle'];
  if (before) modes.push('baseline');
  if (rows.some(r => r.yolo)) modes.push('yolo');
  const change = before
    ? `同图对照中，${rows.filter(r => correct(r) && !correct(before.get(r.id)!)).length} 张由未答对变为答对，${rows.filter(r => !correct(r) && correct(before.get(r.id)!)).length} 张由答对变为未答对。`
    : baseline ? `基线仅匹配 ${matches?.size} 张，未作整组对比。` : '';
  return `<p class="lead">${unique(rows.map(r => r.group)).length} 组模拟图，CV 答对 <b>${yes}/${rows.length}（${pct(yes, rows.length)}）</b>，答错 ${no} 张，未答 ${rows.length - yes - no} 张。</p>
    ${rows.every(r => r.assisted) ? `<p class="lead">加上 YOLO 补识别，答对 <b>${ratio(rows.filter(r => r.assisted!.outcome === 'correct').length, rows.length)}</b>，答错 ${rows.filter(r => r.assisted!.outcome === 'wrong').length} 张，未答 ${rows.filter(r => r.assisted!.outcome === 'no-answer').length} 张。</p>` : ''}
    <p>${change}同组固定魔方状态、材质和视角，只换光照。模拟结果不代表真实拍照成功率。</p>
    ${examples(rows, before)}
    <h2>不同光照下的 CV 公式成功率</h2>
    <p>按每种光照的全部图片计算。将指定类别返回的公式连同顶层调整作用于真实状态，达到目标算答对。未返回指定公式算未答，即使其他类别有结果。</p>
    <div class="key"><span>答对</span><span>答错</span><span>未答</span></div>
    ${lightTable(rows, before)}
    ${hybridTable(rows)}
    ${diagnostics(rows, before)}
    ${yoloNotes(rows, fromBaseline)}
    <div class="heading"><h2>色块混淆矩阵</h2>
      <label>取值方式 <select class="source">${modes.map(m => option(m, source[m])).join('')}</select></label></div>
    <p>初判包含低置信度颜色，不代表最终采信或推断的颜色。自动网格排除未定位和阶数错误的图片，仅高置信模式再排除低置信色块。${modes.includes('yolo') ? 'YOLO 只计配对成功的色块。' : ''}选择误判数可查看对应图片。</p>
    ${modes.map(m => matrix(rows, m, before)).join('')}`;
}

function sample(row: Row, before?: Row) {
  const { id, light, caseName, target, detectedSize, size, raw, group, truth, reliable, alg } = row;
  const image = `images/${encodeURIComponent(id)}.png`;
  const grid = detectedSize == null || row.status === 'no-grid' ? '未定位' : detectedSize !== size ? `识为 ${detectedSize} 阶`
    : row.gridOk ? '网格通过' : '网格偏移';
  const side = size === 2 ? 4 : size;
  const errors = truth.flatMap((c, i) => {
    if (!raw[i] || raw[i] === c) return [];
    const cell = i < size ** 2 ? `U${i + 1}` : i < size ** 2 + side ? `F${i - size ** 2 + 1}` : `R${i - size ** 2 - side + 1}`;
    return [`${cell} ${labels[c]}→${labels[raw[i]]}${reliable[i] ? '' : '（低）'}`];
  });
  const pairs = (Object.keys(source) as Source[]).flatMap(mode => {
    const read = readings(row, mode, before);
    return truth.flatMap((c, i) => read[i] && read[i] !== c ? [`${mode}-${colors.indexOf(c)}-${colors.indexOf(read[i])}`] : []);
  });
  const categories: string[] = ['all', row.outcome];
  const a = row.assisted;
  let model = '';
  if (a?.used) {
    categories.push('assist-' + a.outcome);
    if (!a.fitted) categories.push('assist-no-grid');
    if (a.detectedSize != null && a.detectedSize !== size) categories.push('assist-wrong-size');
    const info = !a.fitted ? '未拟合出网格' : a.detectedSize != null && a.detectedSize !== size
      ? `误判为 ${a.detectedSize} 阶`
      : `${a.detectedSize != null ? a.detectedSize + ' 阶 · ' : ''}${a.gridOk ? '网格通过' : '网格偏移'}`;
    model = `<p>模型补识别　<strong class="${a.outcome}">${outcome[a.outcome]}</strong> · ${info}</p>${a.alg ? '<code>' + escape(a.alg) + '</code>' : ''}`;
  }
  if (!correct(row)) categories.push('failed', row.oracle === 'correct' ? 'rescued' : 'unresolved');
  if (!row.gridOk) categories.push('grid');
  if (before && correct(before) !== correct(row)) categories.push(correct(row) ? 'improved' : 'regressed');
  return `<figure data-split="${row.split}" data-group="${escape(group)}" data-light="${escape(light)}" data-filter="${categories.join(' ')}" data-errors="${unique(pairs).join(' ')}" hidden>
    <a href="${image}" target="_blank" rel="noopener"><img loading="lazy" src="${image}" alt="${escape(caseName)}，${escape(light)}模拟图"></a>
    <figcaption>
      <strong class="${row.outcome}">CV ${outcome[row.outcome]}</strong> · ${escape(light)} · ${escape(caseName.toLowerCase().startsWith(target.toLowerCase()) ? caseName : target.toUpperCase() + ' ' + caseName)}
      <p>${grid} · 给定角点${outcome[row.oracle]}${before ? ` · 基线${outcome[before.outcome]}` : ''}</p>
      ${raw.length ? `<p>${errors.length ? `自动初判误差　${errors.join('、')}` : '自动初判全部相符'}</p>` : ''}
      ${alg ? `<code>${escape(alg)}</code>` : ''}
      ${model}
      <p class="caption"><span>${escape(id)}</span><button type="button" data-group="${escape(group)}">查看同组</button></p>
    </figcaption></figure>`;
}

function gallery(rows: Row[], baseline?: Row[]) {
  const matched = pairs(rows, baseline ?? []);
  const categories = { failed: 'CV 未答对', wrong: 'CV 答错', 'no-answer': 'CV 未答',
    ...(rows.some(r => r.assisted) ? { 'assist-correct': '补识别答对', 'assist-wrong': '补识别答错', 'assist-no-answer': '补识别仍未答',
      'assist-no-grid': '模型未拟合出网格', 'assist-wrong-size': '模型判错阶数' } : {}),
    rescued: '给定角点后答对', unresolved: '给定角点仍未答对',
    grid: '网格未通过', ...(matched.size ? { regressed: '由答对变为未答对', improved: '由未答对变为答对' } : {}), correct: '答对', all: '全部结果' };
  const order = ['wrong', 'no-answer', 'correct'];
  const ranges = [...new Set(rows.map(r => r.size))].map(n => {
    const side = n === 2 ? 4 : n;
    return `${n} 阶取 U1–U${n * n}、F1–F${side}、R1–R${side}`;
  });
  return `<section id="samples">
    <h2>样本复查</h2>
    <p>误差按真实颜色到 CV 初判颜色排列，低置信度标为“低”。U、F、R 分别表示顶面、前面、右面，各面按行从 1 起编号。${ranges.join('。')}。</p>
    <div class="controls">
      <label>结果 <select id="filter">${Object.entries(categories).map(([k, v]) => option(k, v)).join('')}</select></label>
      <label>光照 <select id="light">${option('', '全部光照')}${unique(rows.map(r => r.light)).map(l => option(l, l)).join('')}</select></label>
      <button type="button" id="clear">清除筛选</button>
    </div>
    <div class="controls pager"><span id="count" aria-live="polite"></span><button type="button" id="prev">上一页</button><button type="button" id="next">下一页</button></div>
    <div id="gallery">${[...rows].sort((a, b) => order.indexOf(a.outcome) - order.indexOf(b.outcome)).map(r => sample(r, matched.get(r.id))).join('')}</div>
  </section>`;
}

// Keep the script data-free. All row values are escaped in text or quoted attributes above.
const script = `
const get = id => document.getElementById(id);
const split = get('split'), light = get('light'), result = get('filter'), photos = [...document.querySelectorAll('#gallery figure')];
let page = 0, group = '', error = '', label = '';
function update() {
  const perPage = 9;
  const selected = photos.filter(({ dataset: d }) =>
    (split.value === 'all' || split.value === d.split) && (!light.value || light.value === d.light) &&
    (!group || group === d.group) && d.filter.split(' ').includes(result.value) && (!error || d.errors.split(' ').includes(error)));
  const start = page * perPage;
  const visible = new Set(selected.slice(start, start + perPage));
  photos.forEach(f => f.hidden = !visible.has(f));
  get('prev').disabled = page === 0;
  get('next').disabled = start + perPage >= selected.length;
  get('count').textContent = [label, selected.length ? (start + 1) + '–' + (start + visible.size) + ' / ' + selected.length + ' 张' : '没有符合条件的图片'].filter(Boolean).join(' · ');
}
function reset() {
  page = 0;
  group = error = label = light.value = '';
  result.value = 'all';
}
function switchSplit() {
  document.querySelectorAll('[data-scope]').forEach(part => part.hidden = part.dataset.scope !== split.value);
  reset();
  result.value = 'failed';
  update();
}
split.onchange = switchSplit;
light.onchange = result.onchange = () => { page = 0; update(); };
get('prev').onclick = () => { page--; update(); };
get('next').onclick = () => { page++; update(); };
get('clear').onclick = () => { reset(); update(); };
document.querySelectorAll('select.source').forEach(select => {
  select.onchange = () => select.closest('section').querySelectorAll('[data-mode]').forEach(m => m.hidden = m.dataset.mode !== select.value);
});
document.querySelectorAll('a[data-light],a[data-pair],button[data-group]').forEach(control => {
  control.onclick = () => {
    reset();
    const d = control.dataset;
    if (d.light) light.value = d.light;
    if (d.group) { group = d.group; label = '同组 ' + group; }
    if (d.pair) {
      error = d.pair;
      label = control.closest('section').querySelector('select.source').selectedOptions[0].text + ' · ' + d.label;
    }
    update();
    get('samples').scrollIntoView();
  };
});
switchSplit();
`;

const style = `
:root {
  color-scheme: light dark;
  --background: light-dark(var(--classic-light-background),var(--classic-dark-background));
  --foreground: light-dark(var(--classic-light-foreground),var(--classic-dark-foreground));
  --accent: light-dark(var(--classic-light-accent),var(--classic-dark-accent));
  --muted-foreground: color-mix(in srgb,var(--foreground) 72%,var(--background));
  --border-default: color-mix(in srgb,var(--foreground) 15%,var(--background));
  --signal-success: color-mix(in srgb,var(--classic-signal-success) 80%,var(--foreground));
  --signal-danger: color-mix(in srgb,var(--accent) 80%,var(--foreground));
  --link: color-mix(in srgb,var(--classic-signal-info) 45%,var(--foreground));
  --neutral: color-mix(in srgb,var(--foreground) 23%,var(--background));
}
* { box-sizing:border-box; }
body { margin:0; background:var(--background); color:var(--foreground); font:17px/1.58 system-ui,sans-serif; font-variant-numeric:tabular-nums; }
main { max-width:1120px; margin:auto; padding:clamp(24px,4vw,52px) clamp(16px,4vw,40px) 64px; }
header,.heading,.controls,.key,.caption { display:flex; flex-wrap:wrap; align-items:center; gap:10px 20px; }
header,.heading,.caption { justify-content:space-between; }
header { border-bottom:1px solid var(--border-default); padding-bottom:15px; }
h1,h2,p,figure { margin:0; }
h1 { font-size:clamp(25px,4vw,36px); letter-spacing:-.03em; }
h2 { font-size:clamp(21px,3vw,25px); }
h2,.heading { margin:38px 0 10px; }
.heading h2 { margin:0; }
p { max-width:50em; margin-block:8px; color:var(--muted-foreground); }
.lead { color:var(--foreground); font-size:clamp(18px,2.1vw,22px); margin-top:20px; }
a,button { color:var(--link); text-underline-offset:4px; }
button,select { font:inherit; cursor:pointer; border:0; background:none; padding:6px 0; }
button:disabled { color:var(--muted-foreground); opacity:.55; cursor:default; }
select { padding:6px 8px; background:var(--background); color:var(--foreground); border:1px solid var(--neutral); border-radius:7px; max-width:100%; }
label,button,table,small,.key,.pager,figcaption { font-size:16px; }
table { width:100%; border-collapse:collapse; text-align:right; margin:16px 0; }
th,td { padding:10px 6px; border-bottom:1px solid var(--border-default); }
th { font-weight:550; }
th:first-child { text-align:left; padding-left:0; }
small,thead,caption,.key,.pager,.caption { color:var(--muted-foreground); }
small { display:inline-block; min-width:7ch; }
.lights tbody tr:last-child,.comparison tbody tr:last-child { font-weight:650; }
.lights td:nth-child(2) { width:17%; }
.lights th:nth-child(2) { text-align:center; }
.bar { display:flex; height:10px; border-radius:3px; overflow:hidden; }
.key { margin-top:14px; }
.key span::before { content:''; display:inline-block; width:.75em; height:.75em; border-radius:2px; margin-right:6px; }
.bar i:first-child,.key span:first-child::before { background:var(--signal-success); }
.bar i:nth-child(2),.key span:nth-child(2)::before { background:var(--signal-danger); }
.bar i:last-child,.key span:last-child::before { background:var(--neutral); }
.matrix { table-layout:fixed; text-align:center; }
.matrix th,.matrix td { padding:3px 0; }
.matrix th:first-child { text-align:center; }
.matrix a,.diag { display:block; padding:7px 0; border-radius:4px; }
.matrix a { color:var(--foreground); font-weight:600; background:color-mix(in srgb,var(--accent) var(--heat),transparent); }
.diag { background:color-mix(in srgb,var(--signal-success) 12%,transparent); }
.controls { margin:14px 0; }
.pager span { margin-right:auto; }
#samples { scroll-margin-top:20px; }
#gallery { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,285px),1fr)); gap:26px 22px; }
.examples { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; margin-top:24px; }
.examples img { aspect-ratio:20/17; }
figure { min-width:0; overflow-wrap:anywhere; }
figure img { display:block; width:100%; aspect-ratio:4/3; object-fit:contain; background:color-mix(in srgb,var(--foreground) 4%,transparent); }
figcaption { margin-top:10px; }
figcaption p { margin:3px 0; }
.wrong { color:var(--signal-danger); }
.caption span { font-family:ui-monospace,monospace; }
code { font:15px/1.45 ui-monospace,monospace; }
@media (max-width:850px) {
  :is(.lights,.comparison) thead { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
  :is(.lights,.comparison) tbody { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr)); gap:18px; }
  :is(.lights,.comparison),:is(.lights,.comparison) tr { display:block; }
  :is(.lights,.comparison) :is(td,th) { display:flex; padding:2px 0; gap:10px; border:0; }
  :is(.lights,.comparison) td::before { content:attr(data-title); margin-right:auto; color:var(--muted-foreground); }
  .lights td:nth-child(2) { width:100%; display:block; padding:8px 0; }
  .lights td:nth-child(2)::before { display:none; }
}
@media (max-width:600px) {
  .examples { grid-template-columns:1fr; }
  .metrics th:first-child { width:43%; }
  .metrics td { overflow-wrap:anywhere; }
  .metrics small { display:block; min-width:0; }
  .matrix { font-size:15px; }
}
@media print { .controls,button,select,label { display:none; } figure,tr { break-inside:avoid; } }
`;

export function writeReport(dir: string, name: string, rows: Row[], baseline?: Row[]): void {
  if (!rows.length) throw new Error('An evaluation report needs at least one sample');
  const shared = resolve(import.meta.dirname, '../..', resolveWorkspacePath('@cuberoot/shared'));
  const palette = readFileSync(join(shared, 'src/timer/classic-appearance.css'), 'utf8');
  const fromBaseline = !rows.some(r => r.yolo) && !!baseline?.some(r => r.yolo);
  if (fromBaseline) {
    const matched = pairs(rows, baseline!);
    rows = rows.map(r => ({ ...r, yolo: matched.get(r.id)?.yolo }));
  }
  const mixed = rows.some(r => r.split !== rows[0].split);
  const scopes = (Object.keys(split) as (keyof typeof split)[]).map(key => ({
    key, data: key === 'all' ? rows : rows.filter(r => r.split === key),
  })).filter(s => s.data.length && (s.key !== 'all' || mixed));
  const sizes = unique(rows.map(r => `${r.size}×${r.size}`)).join('、');
  const title = `拍照查公式 · ${sizes} 光照评测`;
  const html = `<!DOCTYPE html>
<html lang="zh-Hans">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · CubeRoot</title><style>${palette}\n${style}</style></head>
<body><main>
<header><h1>${title}</h1><label>数据集 <select id="split">${scopes.map(s => option(s.key, split[s.key])).join('')}</select></label></header>
${scopes.map(({ key, data }, i) => `<section data-scope="${key}" ${i ? 'hidden' : ''}>${section(data, fromBaseline, baseline)}</section>`).join('')}
${gallery(rows, baseline)}
<p>本轮记录　${escape(name)} · ${sizes} 模拟图。每组照片共享同一场景，不能当作独立实拍样本。</p>
<noscript>请启用 JavaScript 以切换样本和查看图片。</noscript>
</main><script>${script}</script></body></html>`;
  writeFileSync(join(dir, `${name}.html`), html);
}
