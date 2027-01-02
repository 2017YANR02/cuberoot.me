import type { Clip } from './benchmark-multi-cases.mts';
import type { Input, Output } from './benchmark-multi-infer.mts';
import type { probeClip, decodeClip } from './benchmark-multi-pixels.mts';
import type { scoreResult } from './benchmark-multi-score.mts';
import type { MultiIssue } from '../../lib/video-recon/multi/types';

export type Mode = 'blind' | 'known';
export interface Attempt extends Output, Clip {
  mode: Mode; input: Input; at: string; analyzerSha256: string;
  video: ReturnType<typeof probeClip>['info'] & Awaited<ReturnType<typeof decodeClip>>;
  probeMs: number; wallMs: number;
  score: Awaited<ReturnType<typeof scoreResult>>;
}
export type Skipped = { set: string; id: string; mode: 'known'; reason: 'no-scramble' | 'derived-scramble' };

const complete = (a: Attempt) => !a.result.segment && !a.result.additionalSegments?.length && (a.result.status === 'matched' || a.result.status === 'inferred');
const portions = (a: Attempt) => [...(a.score.segment ? [a.score.segment] : []), ...(a.score.additionalSegments ?? [])];
const requestedFps = (a: Attempt) => a.video.requestedDenseFps ?? a.input.denseFps;
function resultClock(a: Attempt) {
  const t = a.result.frameTimes;
  if (!t?.length) return 'unknown';
  const same = (times?: number[]) => times?.length === t.length && times.every((v, i) => t[i] === v);
  if (same(a.video.frameTimes)) return 'main';
  return same(a.video.denseFrameTimes) ? 'dense' : 'other';
}
const percent = (n: number, d: number) => d ? (100 * n / d).toFixed(1) + '%' : '—';
const modeText: Record<Mode, string> = { known: '有打乱', blind: '无打乱' };
const stateText = { solved: '还原', unsolved: '未还原', invalid: '记号无效', unchecked: '未核验' };
const statusText = { matched: '已匹配', inferred: '已推断', partial: '部分', failed: '失败' };
const issueText: Record<MultiIssue, string> = {
  'invalid-scramble': '打乱记号与项目不符', 'no-puzzle': '未定位魔方', 'no-motion': '未检测到清晰转动',
  'no-finish': '结尾还原状态不清', ambiguous: '多种转动均可能', inconsistent: '动作与画面或打乱冲突',
  insufficient: '清晰画面不足', decode: '无法读取选区', limit: '超出处理上限', engine: '程序错误',
  timeout: '识别超时', 'local-stop': '本机复盘已停止', 'local-limit': '超出本机处理上限', 'local-engine': '本机复盘程序错误',
};
const escapeCell = (s: string) => s.replaceAll('|', '\\|').replace(/\s+/g, ' ');
function quantile(times: number[], q: number) {
  times.sort((a, b) => a - b);
  if (q === .5 && times.length % 2 === 0) return (times[times.length / 2 - 1] + times[times.length / 2]) / 2;
  return times[Math.ceil(times.length * q) - 1];
}

export function summarize(rows: Attempt[]) {
  const groups = new Map<string, Attempt[]>();
  for (const row of rows) {
    const key = row.set + '/' + row.mode;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  return Array.from(groups.values(), group => {
    const { set, mode } = group[0];
    const scored = group.filter(a => a.score.alignment);
    const alignments = scored.map(a => a.score.alignment!);
    const sum = (key: 'matched' | 'expected' | 'predicted' | 'exact' | 'distance' | 'timedBoundaries') =>
      alignments.reduce((n, a) => n + a[key], 0);
    const timed = sum('timedBoundaries');
    const full = scored.filter(a => complete(a) && a.score.alignment!.sameTurns).length;
    const inFrame = scored.filter(a => a.score.scrambleFrame);
    const paths = scored.filter(a => a.score.trajectory);
    const fixed = scored.filter(a => a.score.fixedGrip);
    const sticker = scored.filter(a => a.score.stickerPath);
    const physical = sticker.filter(a => complete(a) && a.score.stickerPath!.samePath);
    const reported = group.flatMap(portions);
    const segments = reported.filter(s => !s.rejected);
    const timedSegments = segments.filter(s => s.verified !== null);
    const replayed = group.filter(a => a.score.state.prediction !== 'unchecked');
    const requested = group.filter(requestedFps);
    const expected = sum('expected'), predicted = sum('predicted'), matched = sum('matched');
    return {
      set, mode, attempted: group.length, scored: scored.length, unlabelled: group.length - scored.length,
      ...(requested.length ? {
        denseRequested: requested.length,
        denseEnabled: requested.filter(a => a.input.denseFps).length,
        denseSelected: requested.filter(a => resultClock(a) === 'dense').length,
        denseUnsupported: requested.filter(a => !a.input.denseFps).length,
      } : {}),
      partial: group.filter(a => a.result.status === 'partial').length, failed: group.filter(a => a.result.status === 'failed').length,
      completed: group.filter(complete).length, full,
      scrambleFrameScored: inFrame.length, scrambleFrameFull: inFrame.filter(a => complete(a) && a.score.scrambleFrame!.sameTurns).length,
      scrambleFrameMatched: inFrame.reduce((n, a) => n + a.score.scrambleFrame!.matched, 0),
      scrambleFrameExpected: inFrame.reduce((n, a) => n + a.score.scrambleFrame!.expected, 0),
      trajectoryScored: paths.length, trajectoryFull: paths.filter(a => complete(a) && a.score.trajectory!.sameTurns).length,
      trajectoryMatched: paths.reduce((n, a) => n + a.score.trajectory!.matched, 0),
      trajectoryExpected: paths.reduce((n, a) => n + a.score.trajectory!.expected, 0),
      trajectoryInvalid: paths.filter(a => a.score.trajectory!.error).length,
      fixedGripScored: fixed.length, fixedGripFull: fixed.filter(a => complete(a) && a.score.fixedGrip!.sameTurns).length,
      fixedGripMatched: fixed.reduce((n, a) => n + a.score.fixedGrip!.matched, 0),
      fixedGripExpected: fixed.reduce((n, a) => n + a.score.fixedGrip!.expected, 0),
      stickerPathScored: sticker.length, stickerPathFull: physical.length,
      stickerPathInduced: physical.filter(a => {
        const path = a.score.stickerPath!;
        return 'inducedRotations' in path && path.inducedRotations.length;
      }).length,
      stickerPathNoScramble: sticker.filter(a => !a.scramble).length,
      stickerPathNoScrambleFull: physical.filter(a => !a.scramble).length,
      segmentReported: reported.length, segmentRejected: reported.length - segments.length,
      segmentOverlapping: reported.filter(s => s.rejected === 'overlap').length,
      segmentReliable: segments.filter(s => s.reliable).length,
      segmentReliableActions: segments.reduce((n, s) => n + (s.reliable ? s.count : 0), 0),
      segmentActions: segments.reduce((n, s) => n + s.count, 0),
      segmentScored: timedSegments.length, segmentUntimed: segments.filter(s => !s.comparison).length,
      segmentPartialCoverage: segments.filter(s => s.comparison && !s.comparison.fullyCovered).length,
      segmentVerified: timedSegments.filter(s => s.verified).length,
      segmentVerifiedActions: timedSegments.reduce((n, s) => n + (s.verified ? s.comparison!.actions.matched : 0), 0),
      literal: scored.filter(a => complete(a) && a.score.alignment!.literalSequence).length,
      incorrectComplete: scored.filter(a => complete(a) && !a.score.alignment!.sameTurns).length,
      expected, predicted, matched, exact: sum('exact'), distance: sum('distance'),
      precision: predicted ? matched / predicted : null, recall: expected ? matched / expected : null,
      f1: expected ? 2 * matched / (expected + predicted) : null,
      timedBoundaries: timed,
      meanAbsoluteMs: timed ? alignments.reduce((n, a) => n + (a.meanAbsoluteMs ?? 0) * a.timedBoundaries, 0) / timed : null,
      replayed: replayed.length, solved: replayed.filter(a => a.score.state.prediction === 'solved').length,
      medianAnalyzeMs: quantile(group.map(a => a.analyzeMs), .5), medianWallMs: quantile(group.map(a => a.wallMs), .5),
      p95WallMs: quantile(group.map(a => a.wallMs), .95),
    };
  });
}

export function markdown(name: string, rows: Attempt[], skipped: Skipped[]) {
  const lines = [
    '# 视频复盘验收 ' + name, '',
    '## 独立逐步核对', '',
    '|素材组|输入|实测|无逐步答案|原始动作一致|原始记号逐字一致|命中/答案|命中/输出|编辑距离合计|边界平均绝对误差|报完整但动作不同|',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ];
  const table = (cells: (string | number)[]) => lines.push('|' + cells.map(c => escapeCell(String(c))).join('|') + '|');
  const stats = summarize(rows);
  for (const s of stats) {
    table([s.set, modeText[s.mode], s.attempted, s.unlabelled,
      s.scored ? s.full + '/' + s.scored + ' (' + percent(s.full, s.scored) + ')' : '—',
      s.scored ? s.literal + '/' + s.scored : '—',
      s.expected ? s.matched + '/' + s.expected + ' (' + percent(s.matched, s.expected) + ')' : '—',
      percent(s.matched, s.predicted),
      s.scored ? s.distance : '—', s.meanAbsoluteMs === null ? '—' : s.meanAbsoluteMs.toFixed(1) + ' ms',
      s.scored ? s.incorrectComplete : '—']);
  }
  lines.push('', '## 打乱朝向与外部打乱辅助核对', '',
    '|素材组|输入|转层整段一致|命中转层|状态轨迹整段一致|命中中间与最终状态|无效输出轨迹|',
    '|---|---|---:|---:|---:|---:|---:|');
  const ratio = (n: number, d: number) => d ? n + '/' + d : '—';
  for (const s of stats) {
    table([s.set, modeText[s.mode], ratio(s.scrambleFrameFull, s.scrambleFrameScored),
      ratio(s.scrambleFrameMatched, s.scrambleFrameExpected), ratio(s.trajectoryFull, s.trajectoryScored),
      ratio(s.trajectoryMatched, s.trajectoryExpected), s.trajectoryScored ? s.trajectoryInvalid : '—']);
  }
  lines.push('', '## 固定手持朝向与逐步贴纸核对', '',
    '以下结果单独列出。贴纸路径要求有还原结尾的独立证据。没有外部打乱的片段也可以比较路径，不能据此确认原始打乱。', '',
    '|素材组|输入|固定朝向一致|转层位置命中|贴纸路径一致|其中发生互补层等价|无外部打乱时贴纸路径一致|',
    '|---|---|---:|---:|---:|---:|---:|');
  for (const s of stats) {
    table([s.set, modeText[s.mode], ratio(s.fixedGripFull, s.fixedGripScored), ratio(s.fixedGripMatched, s.fixedGripExpected),
      ratio(s.stickerPathFull, s.stickerPathScored), s.stickerPathScored ? s.stickerPathInduced : '—',
      ratio(s.stickerPathNoScrambleFull, s.stickerPathNoScramble)]);
  }
  const different = rows.filter(a => complete(a) && a.score.alignment && !a.score.alignment.sameTurns);
  if (different.length) {
    lines.push('', '### 原始记号有差异的完整识别', '',
      '|组与编号|输入|固定朝向命中/转层|贴纸路径一致|互补层等价的转层序号|独立片尾证据|',
      '|---|---|---:|---|---|---|');
    for (const a of different) {
      const { fixedGrip: f, stickerPath: p } = a.score;
      const changes = p && 'inducedRotations' in p ? p.inducedRotations : [];
      table([a.set + '/' + a.id, modeText[a.mode], f ? ratio(f.matched, f.expected) : '—',
        !p ? '—' : p.samePath ? '是' : '否', changes.length ? changes.join('、') : '—',
        a.evaluation?.evidence ?? (a.evaluation?.solvedAtEnd ? '已标注还原' : '—')]);
    }
  }
  const segments = rows.flatMap(a => portions(a).map(s => ({ a, s })));
  if (segments.length) {
    const timed = segments.filter(({ s }) => s.verified !== null);
    const verified = timed.filter(({ s }) => s.verified);
    lines.push('', '## 局部识别', '',
      '报告 ' + segments.length + ' 段，剔除 ' + segments.filter(({ s }) => s.rejected).length +
      ' 段无效或重叠记录，' + timed.length + ' 段有完整独立时间对照。' +
      (timed.length ? '独立核对通过 ' + verified.length + ' 段。' : '其他证据不足以判定区间正确率。'),
      '', '|组与编号|输入|片段|原片区间 (s)|动作数|本段重放|独立标注区间 (s)|命中/标注|起止偏差 (ms)|独立核对|',
      '|---|---|---|---|---:|---|---|---:|---|---|');
    for (const { a, s } of segments) {
      const c = s.comparison;
      const ref = c?.reference;
      const verdict = s.rejected === 'overlap' ? '与第 ' + s.overlaps.join('、') + ' 段重叠，剔除'
        : s.rejected ? '无效，剔除' : !c ? '无独立区间' : !c.fullyCovered ? '仅局部有标注'
          : s.verified ? '通过' : '未通过';
      table([a.set + '/' + a.id + ' #' + s.part, modeText[a.mode], s.kind === 'prefix' ? '开头' : '结尾',
        s.start.toFixed(3) + '–' + s.end.toFixed(3), s.count, !s.reliable ? '须复核' : s.solved ? '还原' : '合法',
        ref?.length ? ref[0].startSeconds!.toFixed(3) + '–' + ref.at(-1)!.endSeconds!.toFixed(3) : '—',
        c ? ratio(c.actions.matched, c.actions.expected) : '—',
        c && c.startDeltaMs !== null ? c.startDeltaMs + '/' + c.endDeltaMs : '—',
        verdict]);
    }
  }
  lines.push('', '## 识别结果与本机耗时', '',
    '|素材组|输入|识别器报完整|部分|失败|外部打乱复验还原|分析中位数|总耗时中位数|总耗时 P95|',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of stats) {
    table([s.set, modeText[s.mode], s.completed, s.partial, s.failed, s.replayed ? s.solved + '/' + s.replayed : '—',
      Math.round(s.medianAnalyzeMs) + ' ms', Math.round(s.medianWallMs) + ' ms', Math.round(s.p95WallMs) + ' ms']);
  }
  const dense = rows.filter(requestedFps);
  if (dense.length) {
    lines.push('', '## 额外采样', '',
      '主帧保持原有 30 fps 时标。项目或选区时长不支持额外采样时，只送入主帧。全部采样包括主帧，低帧率区间不补帧。两路时标与 RGBA 摘要分别保存在逐次记录中。结果时标逐项核对，两路完全相同时记作主帧。', '',
      '|组与编号|输入|请求 (fps)|启用额外采样|主帧|额外帧|全部采样|结果时标|',
      '|---|---|---:|---|---:|---:|---:|---|');
    const clock = { main: '主帧', dense: '全部采样', unknown: '未返回', other: '与采样不符' };
    for (const a of dense) {
      const primary = a.video.frameTimes.length, total = a.video.denseFrameTimes?.length ?? primary;
      table([a.set + '/' + a.id, modeText[a.mode], requestedFps(a)!, a.input.denseFps ? '是' : '不支持',
        primary, total - primary, total, clock[resultClock(a)]]);
    }
  }
  lines.push('', '## 逐片核对', '',
    '|组与编号|项目|输入|结果及原因|原始动作一致|转层一致|轨迹一致|命中/答案|输出动作|编辑距离|答案复验|输出复验|初态相同|主帧数|分析/总耗时 (ms)|',
    '|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|---:|---:|');
  for (const row of rows) {
    const { result, score: { alignment: a, state, scrambleFrame, trajectory } } = row;
    table([row.set + '/' + row.id, row.event, modeText[row.mode],
      [statusText[result.status], result.issue && issueText[result.issue], row.error].filter(Boolean).join(' '),
      !a ? '无答案' : complete(row) && a.sameTurns ? '是' : '否',
      !scrambleFrame ? '—' : complete(row) && scrambleFrame.sameTurns ? '是' : '否',
      !trajectory ? '—' : trajectory.error ? '无效' : complete(row) && trajectory.sameTurns ? '是' : '否',
      a ? a.matched + '/' + a.expected : '—', a?.predicted ?? result.moves.length, a?.distance ?? '—',
      stateText[state.reference], stateText[state.prediction],
      state.sameSetup === null ? '—' : !state.sameSetup ? '否' : row.mode === 'known' ? '已提供' : '是',
      row.video.frameTimes.length, Math.round(row.analyzeMs) + '/' + Math.round(row.wallMs)]);
  }
  if (skipped.length) lines.push('', '无独立打乱，跳过有打乱模式的片段有 ' +
    skipped.map(a => a.set + '/' + a.id + (a.reason === 'derived-scramble' ? '（仅有反推摆法）' : '')).join('、') + '。');
  lines.push('', '## 逐步差异摘录', '',
    '按「答案序号 动作 → 输出序号 动作」列出每次识别的前 10 处差异。空位表示漏识别或多识别。', '');
  for (const row of rows) {
    const mismatch = row.score.alignment?.differences.filter(d => d.kind !== 'exact' && d.kind !== 'equivalent');
    if (!mismatch?.length) continue;
    const examples = mismatch.slice(0, 10).map(d => [
      d.reference ? d.referenceIndex + ' ' + d.reference.token : '∅', '→',
      d.prediction ? d.predictionIndex + ' ' + d.prediction.token : '∅',
    ].join(' '));
    lines.push('- ' + [row.set, row.id, modeText[row.mode], '共 ' + mismatch.length + ' 处', examples.join('，')].join('  '));
  }
  lines.push('', '## 统计口径与限制', '',
    '- 每轮启动独立进程。识别器仅接收项目、时长、输入打乱、采样配置、RGBA 像素和原片时间。无打乱时输入固定为空。主帧采样上限 30 fps，最长边 384 像素。',
    '- 本批共用固定的 [识别器与权重](analyzer.mjs)。[运行清单](plan.json) 保存产物 SHA-256、实际引用的模块和运行环境。每次启动前校验识别器文件。',
    '- 独立答案来自素材清单或 take.json。无逐步答案的片段只记录识别状态、耗时与可核验的终态，排除在动作统计之外。整段一致要求识别器报完整，且对齐后没有多步、漏步或错步。部分和失败也计入有答案片段的分母。',
    '- 原始动作保留答案转体及识别器明确给出的初始转体，按最小编辑距离对齐，允许单步等价记号。逐字一致额外要求记号完全相同。动作数可能不同于比赛步数。时间误差只统计已匹配且有独立边界标注的动作。实拍手工标注的时间为目测近似值。',
    '- 转层核对将双方明确记录的初始朝向和转体逐步应用，改写为打乱时的朝向后仅比较转层动作。无法改写的片段不参与这项统计。不会根据答案猜测或调整朝向。',
    '- 状态轨迹核对要求有外部打乱与独立动作答案。从相同打乱出发，在每次转层后比较全部贴纸，忽略整转。方块、斜转和 FTO 各 24 种朝向，金字塔 12 种，五魔 60 种，SQ-1 支持原位、y2、x2 和 z2。无法重放的答案不参加轨迹统计，非法输出按整条未命中计。',
    '- 固定手持朝向核对只选一次整体朝向，其后仅使用明确记录的转体，按转层顺序逐位比较。LowCubes 记号的 FTO 独立答案会先按标注改写为模拟器记号。动作片段也可参加本项核对。',
    '- 贴纸路径只在独立标注明确确认片尾已还原时核对。分别从还原终态反推各自局部起点，为每张贴纸编号，逐步检验起点与每次转层后的对应关系。只选一次初始朝向，互补层导致的整体转向由双方动作唯一确定，禁止逐步重新选取朝向。缺失独立证据以横线表示。',
    '- 整段对齐只使用主片段的原始输出。局部识别按片段分别重放，使用本段的起始状态和初始朝向。片尾不套用这把的原始打乱。重叠片段全部剔除，不跨未识别的间隔拼接动作。结尾片段须能还原。',
    '- 局部独立核对按动作时间中点选择标注，检查是否确实位于对应端点，再按固定手持朝向逐步对照。核验动作数只统计通过核对的转层，排除整转。无独立区间或只有局部对照时不计片段正确率。局部命中不会计为整段命中。',
    '- 复验分别将答案和输出施加在外部打乱上，输出包含识别器提供的初始转体。还原状态无法证明复盘顺序正确。无打乱的初态核对采用同朝向贴纸状态，不以推断打乱自证。',
    '- 五魔复验先归一化模拟器的别名，再将本站 DR、DL、DBL、DBR 依次改写成 cubing.js 的 FR、FL、DL、DR。原始动作、逐字核对和贴纸轨迹均保留本站记号。',
    '- 总耗时包括启动 Node 子进程、FFmpeg 解码、像素传输和分析，不含文件校验、ffprobe 探测与离线评分。分析耗时只计识别器内部调用。本机结果不能替代浏览器或手机实测。',
    '- [完整结果](report.json) 与 [逐次记录](results.jsonl) 保存来源、文件与像素摘要、时间、打乱、独立答案、识别结果及全量对齐。来源文件路径相对项目根目录。', '');
  return lines.join('\n');
}
