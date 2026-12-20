import type { Exclusion } from './catalog';

export interface Audit {
  sets: Array<{ set: string; cases: number; algorithms: number }>;
  totals: { distinctDiagrams: number; distinctMethods: number };
  counts: Record<string, number>;
  tests: { mutations: number; mismaps: number };
  lessons: string[];
  recognition: { shapes: number; tcp: number; oneLook: number };
  legacyChecks: number;
  pixels: { diagrams: number; stickers: number; minPixels: number };
  books?: Array<{ name: string; rows: number; failed: string[] }>;
  installed?: { practice: number; reference: number };
  excluded: Exclusion[];
  sha256: string;
}

export function markdown({ sets, totals, counts, tests, recognition, legacyChecks, lessons, pixels, books, installed, excluded, sha256 }: Audit) {
  const ids = (type: string) => [...new Set(excluded.filter(e => e.reason === type).map(e => e.id))].join('、');
  const omitted = excluded.filter(e => e.reason === 'mismatch');
  const mismatches = omitted.filter(e => !e.alignment);
  const realign = omitted.filter(e => e.alignment);
  const lines = (entries: Exclusion[]) => entries.map(e => {
    const source = e.source.replace(/#(\d+)$/, ' 第 $1 页');
    return '| ' + e.id + ' | ' + source + ' | `' + e.raw + '` |' + (e.alignment ? ' `' + e.alignment + '` |' : '');
  }).join('\n');
  return `# FTO 图式校验报告

本次校验通过。TCP 和 1L3T 的 T 组共用 18 个情况。合并后共 ${totals.distinctDiagrams} 个练习情况，${totals.distinctMethods} 种做法。每个情况单独去重，保留各版本的出处。

[按图查公式与筛选记录](audit.html)

| 公式集 | 练习图 | 做法 | 校验目标 |
| --- | ---: | ---: | --- |
${sets.map(s => '| ' + s.set.toUpperCase() + ' | ' + s.cases + ' | ' + s.algorithms + ' | ' + ({
    l2c: '转成可收尾的 4-2，或完成两中心。保留已经做好的角组',
    lbt: '选定的角和两个中心归位。COLBT 还要检查三个顶角的朝向',
    '1lp': '黄色配对成 6c，已完成部分不变，可接 TCP',
    tcp: '八面各自同色',
    '1l3t': '八面各自同色。另保留 Os0 还原参考图，计数不含此图',
  } as Record<string, string>)[s.set] + ' |').join('\n')}

## 检查范围

- ${books ? '20 个原件的 SHA-256 全部匹配。已读取 PDF 图文和 JPG 识别区，并核对公式转录。' : '本次使用已转录数据，没有重读原件。加 --sources 可核对 20 个原件。'}
- ${installed ? '已比对读接口中的 ' + installed.practice + ' 个练习情况、' + installed.reference + ' 个还原参考及各集首图。' : '已比对迁移文件。未指定 --installed，未读取部署或预览接口。'}
- 已复核 ${recognition.shapes} 种黄色形状、${recognition.oneLook} 个 1L3T 观察结果和 ${recognition.tcp} 个 TCP 中文识别码。另查旧库 PF、TL、LT 共 ${legacyChecks} 题，依据原库和 0157、0159 两次起手修正核对阶段衔接，这些题未计入上表。
- 把每张起始图及执行公式后的状态交给贴片模型和三维模型，逐一比较 72 个贴片的去向。只给部分色块的题目按原图标出的条件和该阶段目标检查，未标出的颜色不作为识别要求。
- 按 88 像素栅格化 ${pixels.diagrams} 张缩略图，核对 ${pixels.stickers} 个识别色块。每块最少有 ${pixels.minPixels} 个完整着色像素。
- 逐条反转第一个非转体动作，拦下 ${tests.mutations} 条。逐题换成同集另一张图，拦下 ${tests.mismaps} 张。教程回放通过 ${lessons.length} 个示例，包括同一第三角的四种选法。

## 图式不符的 ${mismatches.length} 条备选

以下原式未进入练习库。原表用 CIF，LowCubes 用 EIF。同题还有其他正确做法时只去掉这条。

| 情况 | 出处 | 原式 |
| --- | --- | --- |
${lines(mismatches)}

Hakuken's TCP 第 1 页的 Tb+ 图与 Ts+ 重复。以 TCP 识别码重建 Tb+，对照《FTO-L3T 2.8》的 72 个贴片和公式结果。这里修正的是配图，不另算一条错式。

## 需要额外起手的 ${realign.length} 条旧式

原图直接起手不成立，按下表额外调整后可匹配。保留核对记录，练习库采用同题其他做法。最后一列为网站 EIF 记号。

| 情况 | 出处 | 原式 | 额外起手 |
| --- | --- | --- | --- |
${lines(realign)}

## 取舍和合并

- LBT 原表橙底的 ${counts.orange} 条建议改选同色的另一块。涉及 ${ids('orange')}。
- LBT 第 4 页的 ${counts.avoid} 条不列为实战练习。涉及 ${ids('avoid')}。
- ${ids('sameResultLonger')} 各略去一条较长的手法。统一拿法后，全部 72 枚贴片的最终位置与保留的做法相同。
- TCP 与 1L3T 同一情况的候选中，略去比最短做法多至少三步的 ${counts.longer} 条。先展开简写，转体不计步。这是本次选编标准，不评价个人手感。
- 归并 ${counts.duplicate} 条重复记录。完整公式、补转、来源、旧版核对结果和每条取舍见 [audit.json](audit.json)。
${books ? `
## 1L3T 各版逐图复查

采用 2.8 和 2026 beta6.2 的候选。其余版本用于比对。beta6 的 V 页有四处把 V 写成 Z，6.2 已修正。2.2 以前的 Jr+、Ll- 曾印作 Zr+、Sl-，按贴片位置识别。下列数目包括需调整起手的旧式，各版本重复印刷不累加为新情况。

| 版本 | 印刷公式 | 不能从原图直接起手 | 情况 |
| --- | ---: | ---: | --- |
${books.map(b => '| ' + b.name + ' | ' + b.rows + ' | ' + b.failed.length + ' | ' + b.failed.join('、') + ' |').join('\n')}
` : ''}
## 复查

在项目的 \`core\` 目录运行 \`pnpm --filter @cuberoot/client check:fto --sources --report\`。原件在本报告同目录。SQL 的 SHA-256 为 \`${sha256}\`。
`;
}
