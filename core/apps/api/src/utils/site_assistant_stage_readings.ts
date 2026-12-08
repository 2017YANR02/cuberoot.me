/** Read a visitor's split log without mixing stopwatch readings and lap durations. */
type Turn = { role: string; content: string };
type Quantity = 'elapsed' | 'lap';
type SplitLog = {
  stages: string[];
  kind: Quantity;
  values: number[]; // Milliseconds in the original input convention.
  original: number[];
  history: number[][];
};

const cfop = ['十字', 'F2L', 'OLL', 'PLL'];
const blind = ['记忆', '执行'];
const stage = '十字|cross|f2l|oll|pll|记忆|执行|停表|终点';
const number = /(\d{1,5}(?:\.\d{1,3})?)/.source;
const elapsedHeading = /累计(?:读数|时间点|时间|秒数|打点|表显|完工时间)|从(?:起表|零)(?:开始|起计|算起)(?:的)?(?:打点|计时|读数|完成时刻)/;
const lapHeading = /(?:各段|每段|分段)(?:单独|净)?(?:用时|耗时|时长)/;
const plainNumbers = /(?:只|仅)(?:给|写|回|发|要)(?:我|出)?(?:(?:一|两|二|三|四|\d+)个)?(?:数字|数值)/;
const edit = new RegExp('(' + stage + ')\\s*(?:完成时?|结束时?)?的?\\s*(?:累计)?(读数|表显|时间点|结束打点|结束时刻|段用时|段耗时)\\s*(?:也要|也|要)?(更正为|应为|改成|改到|改为|恢复为|还原为|往前移|往后移|提前|推迟|缩短|延长)\\s*(最早的|原来的)?' + number + '\\s*秒', 'i');
const undo = new RegExp('^(?:只)?(?:撤回|取消|撤掉|还原|撤销)(' + stage + ')的(?:更正|修改)(?:[，,]\\s*保留(' + stage + ')的' + number + '秒)?(?=[，,。；;]|$)', 'i');
const unchanged = /其余读数不动|其余不变|其他不变|其他原始记录照旧|另一处更正保留/g;
const toMs = (s: string) => Math.round(Number(s) * 1000);

function indexOfStage(label: string, stages: string[]) {
  if (/停表|终点/.test(label)) return stages.length - 1;
  return stages.indexOf(label.toLowerCase() === 'cross' ? '十字' : label.toUpperCase());
}

function valid(values: number[], kind: Quantity) {
  return values.every((ms, i) => Number.isSafeInteger(ms) && ms >= (kind === 'elapsed' && i ? values[i - 1] : 0));
}

function parseLog(text: string) {
  if (!elapsedHeading.test(text) && !lapHeading.test(text)) return;
  const firstStage = new RegExp('(?:' + stage + ')\\s*(?:完成|结束|读数|表显|为|是|在|[:：=]|\\d)', 'i').exec(text);
  if (!firstStage) return;
  const heading = text.slice(0, firstStage.index);
  const elapsed = elapsedHeading.test(heading);
  if (elapsed === lapHeading.test(heading)) return;
  const kind: Quantity = elapsed ? 'elapsed' : 'lap';
  const stages = /盲拧|盲解/.test(text) ? blind : /CFOP|十字|cross/i.test(text) ? cfop : undefined;
  if (!stages) return;
  const commonUnit = /单位(?:为|是)?\s*秒/.test(heading);
  const unit = commonUnit ? '(?:\\s*秒)?' : '\\s*秒';
  const entry = new RegExp('(' + stage + ')\\s*(?:完成时?|结束时?)?\\s*(?:读数|表显)?\\s*(?:为|是|在|[:：=])?\\s*' + number + unit + '(?=\\s*(?:[、,，/；;。！？?!]|$))', 'gi');
  const matches = [...text.matchAll(entry)];
  if (matches.length !== stages.length) return;
  const values: number[] = Array(stages.length).fill(NaN);
  let end = firstStage.index;
  for (const m of matches) {
    if (!/^[\s、，,/;；。]*$/.test(text.slice(end, m.index))) return;
    const idx = indexOfStage(m[1], stages);
    if (idx < 0 || Number.isFinite(values[idx])) return;
    values[idx] = toMs(m[2]);
    end = m.index! + m[0].length;
  }
  if (!valid(values, kind)) return;
  const log: SplitLog = { kind, stages, values, original: [...values], history: stages.map(() => []) };
  return { log, request: text.slice(end) };
}

function applyChange(text: string, log: SplitLog): string | undefined {
  const revert = undo.exec(text);
  if (revert) {
    const index = indexOfStage(revert[1], log.stages);
    if (revert[2]) {
      const kept = indexOfStage(revert[2], log.stages);
      if (kept < 0 || kept === index || log.values[kept] !== toMs(revert[3])) return;
    }
    const previous = log.history[index]?.pop();
    if (previous === undefined) return;
    log.values[index] = previous;
    return valid(log.values, log.kind) ? text.slice(revert[0].length) : undefined;
  }
  const m = edit.exec(text);
  if (!m) return text;
  if (!/^(?:[：:,，。\s]|把|将|更正一下|我抄错了|请|这次|刚才记错了|刚才|另外|订正一个地方|这把补个修正|重看录像后改一下|用这个新读数)*$/.test(text.slice(0, m.index))) return;
  const idx = indexOfStage(m[1], log.stages);
  const kind: Quantity = m[2].startsWith('段') ? 'lap' : 'elapsed';
  if (idx < 0 || kind !== log.kind) return;
  const raw = toMs(m[5]);
  const old = log.values[idx];
  const decrement = /往前移|提前|缩短/.test(m[3]);
  const increment = /往后移|推迟|延长/.test(m[3]);
  const value = decrement ? old - raw : increment ? old + raw : raw;
  if (m[4] && value !== log.original[idx]) return;
  log.history[idx].push(old);
  log.values[idx] = value;
  return valid(log.values, log.kind) ? text.slice(m.index + m[0].length) : undefined;
}

function renderDurations(request: string, log: SplitLog) {
  const oneStage = '(?:' + stage + ')';
  const group = oneStage + '(?:\\s*(?:、|和|与)\\s*' + oneStage + ')*';
  const explicit = new RegExp('整把总用时|全程总用时|(?:到)?(' + group + ')(?:的)?(结束时刻|完成时刻|做完时|段用时|耗时)?', 'gi');
  const targets = [...request.matchAll(explicit)].flatMap(match => {
    if (!match[1]) return [{ i: log.stages.length - 1, elapsed: true, label: '整把总用时' }];
    const elapsed = /结束时刻|完成时刻|做完时/.test(match[2] ?? '');
    return [...match[1].matchAll(new RegExp(stage, 'gi'))].map(([name]) => ({
      i: indexOfStage(name, log.stages), elapsed, label: elapsed ? name + '结束时刻' : name,
    }));
  });
  if (!targets.length || targets.some(t => t.i < 0)) return;
  if (!/耗时|用时|这(?:一)?段|分段秒数|用了|花了|做完时|结束时刻|完成时刻/.test(request)) return;
  // Decline unsupported conditions, compound operations and presentation contracts.
  const remainder = request.replace(explicit, '').replace(plainNumbers, '').replace(unchanged, '')
    .replace(/秒表从起点走了多久|单位(?:是|为)?秒|(?:用)?逗号(?:隔开|分隔)|[（(]秒[）)]/g, '')
    .replace(/这一段|这段|分段|秒数|(?:各|两|三|四)段|净|这一|本身|顺序|按|再报|报|告诉我|给出|给我|分别|各自|实际|现在|一共|总共|各|用了|用时|耗时|花了|是多少|多少|几秒|秒|请|和|与|的|是|[，,、。；;！？?!：:\s]/g, '');
  if (remainder) return;
  if (new Set(targets.map(t => t.i + '/' + t.elapsed)).size !== targets.length) return;
  const numbers = plainNumbers.test(request);
  if (numbers && targets.length > 1 && !/逗号|用[,]隔开/.test(request)) return;
  return targets.map(({ i, elapsed, label }) => {
    let ms = log.values[i];
    if (elapsed && log.kind === 'lap') ms = log.values.slice(0, i + 1).reduce((a, b) => a + b, 0);
    if (!elapsed && log.kind === 'elapsed') ms -= i ? log.values[i - 1] : 0;
    const value = (ms / 1000).toFixed(ms % 10 ? 3 : 2);
    return numbers ? value : label + ' ' + value + ' 秒';
  }).join(numbers ? ',' : '，') + (numbers ? '' : '。');
}

export function stageReadingAnswer(question: string, history: readonly Turn[]) {
  if (!/耗时|用时|分段|用了|花了|这(?:一)?段|做完时|结束时刻|完成时刻/.test(question)) return;
  const users = [...history.filter(turn => turn.role === 'user').map(turn => turn.content), question];
  let log: SplitLog | undefined;
  let answer: string | undefined;
  for (const turn of users) {
    answer = undefined;
    if (turn.length > 900 || /如果|假如|假设|可能|不是|不要|不求|不算|别算|另一把|两把|多把|不含|不计|不确定|大约|约为|毫秒|分钟|罚时|DN[FS]|[+＋]2|负数/i.test(turn)) {
      log = undefined;
      continue;
    }
    const seeded = parseLog(turn);
    if (seeded) log = seeded.log;
    if (!log) continue;
    const request = seeded?.request ?? applyChange(turn, log);
    if (request !== undefined) {
      if (!request.replace(unchanged, '').replace(/[。，,；;\s]/g, '')) continue;
      answer = renderDurations(request, log);
    }
    if (answer === undefined) log = undefined;
  }
  return answer;
}
