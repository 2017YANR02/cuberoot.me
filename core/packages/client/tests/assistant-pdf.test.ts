import {describe, expect, it} from 'vitest';
import {assistantPdfDocument} from '@/lib/assistant-pdf';
import {documentExportBlocks, documentExportText} from '@/lib/document-export';
import type {AssistantAlgorithms} from '@cuberoot/shared/site-assistant';

describe('assistant PDF Markdown', () => {
  it('preserves roles, Markdown structure and literal user input', async () => {
    const doc = await assistantPdfDocument('问题 **保持原文**', '# 标题\n\n**重点**和 `R U`\n\n1. 第一步\n2. 第二步\n\n> 引用\n\n```js\nconst x = 1;\n```\n\n[来源](https://cuberoot.me)', 'zh');
    const blocks = documentExportBlocks(doc);
    expect(documentExportText(doc)).toContain('用户\n问题 **保持原文**');
    expect(documentExportText(doc)).toContain('CubeRoot · AI 助手');
    expect(blocks.find(b => b.segments.some(s => s.text === '标题'))?.level).toBe(1);
    expect(blocks.some(b => b.segments.some(s => s.text === '重点' && s.bold))).toBe(true);
    expect(blocks.some(b => b.quote)).toBe(true);
    expect(blocks.filter(b => b.list).map(b => b.list?.index)).toEqual([1, 2]);
    expect(blocks.find(b => b.kind === 'code')?.segments[0].text).toBe('const x = 1;');
    expect(documentExportText(doc)).toContain('https://cuberoot.me');
  });
});

describe('PDF punctuation wrapping', () => {
  it('keeps closing punctuation with preceding text across bold boundaries', async () => {
    const {wrapDocumentPdfSegments} = await import('@/lib/document-export');
    const style = {bold:false, italic:false, strike:false, code:false};
    const lines = wrapDocumentPdfSegments([
      {...style, text:'容易误以为没效果', bold:true}, {...style, text:'。下一句。'},
    ], 8, value => Array.from(value).length);
    expect(lines.map(line => line.map(run => run.text).join(''))).toEqual(['容易误以为没效', '果。下一句。']);
    expect(lines[1][0].bold).toBe(true);
    expect(lines[1][1].bold).toBe(false);
  });
  it('moves opening brackets with their contents and preserves explicit breaks', async () => {
    const {wrapDocumentPdfSegments} = await import('@/lib/document-export');
    const style = {bold:false, italic:false, strike:false, code:false};
    const lines = wrapDocumentPdfSegments([{...style,text:'测试「内容」。\n下一段。'}], 3, value => Array.from(value).length);
    expect(lines.map(line => line.map(run => run.text).join(''))).toEqual(['测试', '「内', '容」。', '下一', '段。']);
  });
});

it('exports structured tables and chart values without flattening them into Markdown', async () => {
  const doc = await assistantPdfDocument('成绩？', '如下。', 'zh', [
    {kind:'table', title:'比赛', columns:['名称', '日期'], rows:[['含 | 符号的比赛', '2026-10-31']]},
    {kind:'progress', title:'平均成绩', event:'333', metric:'average', points:[
      {date:'2026-01-01', value:8653, person:'测试选手', label:'比赛一'},
      {date:'2026-02-01', value:-1, person:'测试选手', label:'比赛二'},
    ]},
  ]);
  const tables = doc.content!.filter(node => node.type === 'table');
  expect(tables).toHaveLength(2);
  expect(documentExportText(tables[0])).toContain('含 | 符号的比赛');
  expect(documentExportText(tables[1])).toContain('1:26.53');
  expect(documentExportText(tables[1])).toContain('DNF');
  expect(doc.content!.find(node => node.type === 'pdfChart')?.pdfChart).toEqual([
    {date:'2026-01-01', value:8653, label:'1:26.53'},
  ]);
});

it('exports library diagrams and exact algorithms in the requested display mode', async () => {
  const artifact: AssistantAlgorithms = {kind:'algorithms', version:1, title:'PLL', display:'both', puzzle:'3x3',set:'pll',offset:0,total:1,cards:[{
    name:'T',caseId:1,puzzle:'3x3',set:'pll',href:'/alg/3x3/pll#case-1',alg:"R U R' U' R' F R2 U' R' U' R U R' F'",sticker:{kind:'raw',tag:'pll',attrs:{}},alternative:0,alternativeCount:1,
  }]};
  for (const display of ['both','image','text'] as const) {
    const doc = await assistantPdfDocument('展示 T', '如下', 'zh', [{...artifact,display}]);
    const diagrams = doc.content!.filter(node => node.type==='pdfSvg');
    expect(diagrams.length).toBe(display==='text' ? 0 : 1);
    expect(documentExportText(doc).includes(artifact.cards[0].alg)).toBe(display!=='image');
    if (display!=='text') expect(doc.content!.find(node => node.type==='pdfSvg')?.pdfSvg).toContain('<svg');
  }
});

it.each([
  ['5x5', 'l2e', 'L2E 1', "Rw' U' R' U R' F R F' Rw", /<polygon\b/g, 78],
  ['6x6', 'l2c', 'L2C 1', "3L' U 3R U' 3L U 3R'", /<polygon\b/g, 111],
  ['sq1', 'co', '2-2', '1,0 / -1,0', /<path\b/g, 40],
] as const)('exports a complete %s %s case diagram', async (puzzle, set, name, alg, shape, count) => {
  const artifact: AssistantAlgorithms = {
    kind: 'algorithms', version: 1, title: name, display: 'both', puzzle, set, offset: 0, total: 1,
    cards: [{ name, puzzle, set, href: `/alg/${puzzle}/${set}`, alg,
      sticker: { kind: 'raw', tag: '', attrs: {} }, alternative: 0, alternativeCount: 1 }],
  };
  const doc = await assistantPdfDocument(name, '如下', 'zh', [artifact]);
  const svg = doc.content?.find(node => node.type === 'pdfSvg')?.pdfSvg ?? '';
  expect(svg.match(shape)).toHaveLength(count);
  if (puzzle === 'sq1') {
    const [, , width, height] = svg.match(/viewBox="([^"]+)"/)![1].split(' ').map(Number);
    expect(width).toBeGreaterThan(height);
    expect(svg.match(/<rect\b/g)).toHaveLength(4);
    expect(svg).toContain('fill="#FFFF00"');
  }
});

it('omits ID columns from both Markdown and structured PDF tables without editing the question', async () => {
  const doc = await assistantPdfDocument('WCA ID 是什么？',
    '| **WCA ID** | 选手 |\n| --- | --- |\n| 2019WANY36 | **甲** |', 'zh',
    [{kind:'table',title:'候选',columns:['姓名','WCAID'],rows:[['乙','2025WANY02']]}]);
  const tables = doc.content!.filter(node => node.type === 'table');
  expect(tables.map(t => t.content?.[0].content?.length)).toEqual([1,1]);
  expect(documentExportText(doc)).toContain('WCA ID 是什么？');
  expect(tables.map(documentExportText).join(' ')).not.toMatch(/WCA.?ID|2019WANY36|2025WANY02/i);
});

it('embeds first-party AIGC provenance only in labelled PDF exports', async () => {
  const { assistantXmp } = await import('@/lib/assistant-provenance');
  const { jsPDF } = await import('jspdf');
  const id = 'a0222e4f-3ec2-4629-9c05-3930f6d295f7';
  const pdf = new jsPDF();
  pdf.addMetadata(assistantXmp(id), true);
  const raw = pdf.output();
  const payload = raw.match(/<cr:AIGC>(.*?)<\/cr:AIGC>/)?.[1];
  expect(JSON.parse(payload!).AIGC).toEqual({
    Label: '1', ProduceID: id, PropagateID: id, ReservedCode1: '', ReservedCode2: '',
    ContentProducer: 'ShanghaiCubeRootTechnologyCo.,Ltd.',
    ContentPropagator: 'ShanghaiCubeRootTechnologyCo.,Ltd.',
  });
  expect(assistantXmp('<test>')).not.toContain('<test>');
  expect(new jsPDF().output()).not.toContain('AIGC');
});
