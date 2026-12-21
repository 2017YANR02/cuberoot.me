import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caseThumbPlan } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { LBT_PALETTE, renderFtoEifSvg } from '@cuberoot/puzzle-render-core/fto-eif-image';
import { ftoResultDiagram } from '../../lib/fto-check-diagram';
import { recognitionCode } from '../../lib/fto-recognition';
import type { catalog } from './catalog';
import type { Audit } from './report';
import { thumb } from './verify';

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function credit({ source, raw, prefix, suffix }: { source: string; raw: string; prefix?: string; suffix?: string }) {
  const [file, page] = source.split('#');
  const old = source.startsWith('LowCubes/');
  const href = old ? 'https://www.lowcubes.com/fto/' + file.split('/')[1]
    : './' + encodeURIComponent(file) + (page ? '#page=' + page : '');
  const name = file + (page ? ' 第 ' + page + ' 页' : '');
  const extra = (prefix ? '起手补 ' + prefix : '') + (prefix && suffix ? '，' : '') + (suffix ? '收尾补 ' + suffix : '');
  return `<div class="credit"><a href="${escape(href)}" target="_blank" rel="noreferrer">${escape(name)}</a>
    <div>${old ? 'EIF' : 'CIF'} <code>${escape(raw)}</code>${extra ? '　' + escape(extra) + ' (EIF)' : ''}</div></div>`;
}

const decisions: Record<string, string> = {
  mismatch: '从原图起手无法达标，已剔除',
  needsInitialAdjustment: '原图需要额外起手，改用同题其他做法',
  orange: '原表标橙，建议改选另一对',
  avoid: '原表第 4 页，建议换组合',
  sameResultLonger: '全部贴片去向相同，保留较短做法',
  longer: '比同题最短做法多至少三步，未收录',
  duplicate: '等价做法已合并出处',
};

export function htmlReport(audit: Audit, { data, lbtDiagrams }: ReturnType<typeof catalog>) {
  // Intern identical pictures. In particular, the last stage has many
  // solutions but just a few possible final grips. Load only the visible rows.
  const pictures = new Map<string, number>();
  const start = new Map<string, string>();
  const entries: string[] = [];
  function figure(svg: string, name: string, caption: string) {
    if (!pictures.has(svg)) pictures.set(svg, pictures.size);
    return `<figure><img width="116" height="116" data-pic="${pictures.get(svg)}" alt="${escape(name)} ${caption}"><figcaption>${caption}</figcaption></figure>`;
  }
  function entry(set: string, id: string, reason: string, figures: string, body: string) {
    const family = set === 'tcp' ? 'TCP / 1L3T' : set === 'lbt'
      ? id.startsWith('CO-') ? 'COLBT' : '第三角' : set.toUpperCase();
    const hint = recognitionCode(id);
    entries.push(`<article hidden data-set="${set}" data-kind="${reason}">
      <div class="pair">${figures}</div><div><h2>${family} ${escape(id)} ${hint}<span>${decisions[reason] || '已通过'}</span></h2>
      ${body}</div></article>`);
  }
  // Check every displayed LBT start against the independent drawing, including
  // the cases omitted from the published library that have no legal setup saved.
  for (const [id, { co, highlights }] of lbtDiagrams) {
    start.set(id, renderFtoEifSvg('', LBT_PALETTE, {
      visibleSlots: [], highlights, view: co ? undefined : 'Rt Ro Lo', unfoldRim: co,
    }));
  }
  const codes = new Map<string, string>();
  for (const { set, item, evidence: { id } } of data) {
    if (set === '1l3t' && codes.get(id) === 'tcp') continue;
    assert(!codes.has(id), 'Ambiguous report code ' + id);
    codes.set(id, set);
    const svg = thumb(set, item);
    if (set === 'lbt') assert.equal(start.get(id), svg, 'LBT print vs case ' + id);
    start.set(id, svg);
    const goal = set === 'l2c' ? (id.startsWith('42-') ? '两中心完成' : '可收尾的 4-2')
      : set === 'lbt' ? (id.startsWith('CO-') ? '归位并定向' : '第三角归位')
      : set === '1lp' ? '达到 6c' : '八面同色';
    for (const { alg, ftoSources } of item.algs.flat()) {
      assert(ftoSources?.length);
      const after = caseThumbPlan({ puzzle: 'fto', set, alg: '', ...ftoResultDiagram(set, item, alg, true) });
      assert(after.renderer === 'inline-svg');
      entry(set, id, 'kept', figure(svg, id, '起手图') + figure(after.svg, id, goal),
        `<code class="alg">${escape(alg)}</code><details><summary>原式与出处（${ftoSources.length}）</summary>
        ${ftoSources.map(credit).join('')}<p>示范打乱 (EIF)　<code>${escape(item.setup)}</code></p></details>`);
    }
  }
  assert.equal(codes.size, audit.totals.distinctDiagrams);
  assert.equal(entries.length, audit.totals.distinctMethods);
  for (const e of audit.excluded) {
    const reason = e.alignment ? 'needsInitialAdjustment' : e.reason;
    const svg = start.get(e.id);
    assert(svg && decisions[reason], e.id);
    entry(codes.get(e.id) ?? 'lbt', e.id, reason, figure(svg, e.id, '对照图'),
      credit(e) + (e.alignment ? `<p>额外起手 (EIF)　<code>${escape(e.alignment)}</code></p>` : ''));
  }
  const numbers = { ...audit.counts, ...audit.totals, ...audit.tests };
  const template = readFileSync(new URL('./review.html', import.meta.url), 'utf8');
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (name === 'pictures') return JSON.stringify([...pictures.keys()]).replaceAll('<', '\\u003c');
    if (name === 'entries') return entries.join('\n');
    if (name === 'sources') return audit.books ? '已比对 20 份原件。' : '本次只使用转录，未重读原件。';
    const value = numbers[name as keyof typeof numbers];
    assert.equal(typeof value, 'number', name);
    return String(value);
  });
}
