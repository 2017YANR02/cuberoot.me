import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { createTimerTapTempo, parseInspectionBeepInput } from '@cuberoot/shared/timer/metronome-settings';
import { parseManualScrambleQueue, takeManualScramble } from '@cuberoot/shared/timer/manual-scramble-queue';
import { formatBinding, timerRebindCaptureDecision } from '@cuberoot/shared/timer/input-contract';

const topics = {
  tap: '计时器节拍器敲击测速',
  beep: '计时器观察报时秒数',
  queue: '计时器手动打乱队列',
  key: '计时器快捷键录制',
} as const;
type Topic = keyof typeof topics;
type Message = {role: string; content: string};

function resolveTopic(prose: string, history: readonly Message[]): Topic | undefined {
  const matches: Topic[] = [];
  if (/节拍器/.test(prose) && /敲|轻点|\bTap\b/i.test(prose)) matches.push('tap');
  if (/观察.{0,5}(?:报时|提醒|提示音)/.test(prose)) matches.push('beep');
  if (/手动(?:输入)?打乱/.test(prose)) matches.push('queue');
  if (/快捷键|改绑按键/.test(prose) && /录制|改绑|编辑器/.test(prose)) matches.push('key');
  if (matches.length) return matches.length === 1 ? matches[0] : undefined;
  const last = history.at(-1);
  if (last?.role !== 'assistant' || !/^(那|如果|换|还是|改成|这次)/.test(prose.trim())) return;
  const lines = last.content.split('\n');
  return (Object.keys(topics) as Topic[]).find(k => lines.includes(topics[k] + ' (/timer)'));
}

function tapAnswer(prose: string, quoted?: string) {
  if (!/毫秒|\bms\b/i.test(prose) || /间隔|每隔|每次敲|每一|每次的|每一下|关闭|没开|没打开/.test(prose)) return;
  const sequence = /\d+(?:\.\d+)?(?:[\s,，、]+\d+(?:\.\d+)?)*/g;
  const parts = quoted === undefined ? prose.match(sequence) : [quoted];
  if (parts?.length !== 1) return;
  const raw = parts[0].trim();
  if (!/^\d+(?:\.\d+)?(?:[\s,，、]+\d+(?:\.\d+)?)*$/.test(raw)) return;
  if (/[+\d-]/.test(quoted === undefined ? prose.replace(raw, '') : prose)) return;
  const times = raw.split(/[\s,，、]+/).map(Number);
  if (times.some((v, i) => v > Number.MAX_SAFE_INTEGER || i > 0 && v < times[i - 1])) return;
  let now = 0;
  const tempo = createTimerTapTempo(() => now);
  let last: number | null = null;
  let previous: number | null = null;
  for (const t of times) {
    now = t;
    last = tempo.tap();
    if (last !== null) previous = last;
  }
  if (last === null) return '最后一次敲击没有产生新的 BPM。需要同一组内至少两次有时间差的敲击，两次相隔超过 3 秒就重新计组。' +
    (previous === null ? '原来的速度设置会保留。' : '显示值仍为 ' + previous + ' BPM。');
  return '最后一次敲击得到 ' + last + ' BPM。节拍器取本组最近最多四次敲击，用平均间隔计算速度，按控件的取整规则显示，范围为 30 到 1800 BPM。';
}

function beepAnswer(prose: string, quoted?: string) {
  if (!/秒|列表|保留|报时|留下/.test(prose) || /提前|间隔|每隔|每次|最早|最晚|第几|(?:有|共)几次|关闭/.test(prose)) return;
  const parts = quoted === undefined ? prose.match(/[-+]?\d+(?:\.\d+)?(?:[,，\s]+[-+]?\d+(?:\.\d+)?)*/g) : [quoted];
  if (parts?.length !== 1) return;
  const input = parts[0];
  if (/[\dA-Za-z]/.test(quoted === undefined ? prose.replace(input, '') : prose)) return;
  const seconds = parseInspectionBeepInput(input);
  return seconds.length ? '保存后的观察报时秒数为 ' + seconds.join('、') + ' 秒。' : '保存后的观察报时列表为空，没有有效秒数。';
}

function queueAnswer(prose: string, input?: string) {
  if (input === undefined || /删|跳过|倒数|倒序|随机|从第\s*(?:[二三四五六七八九十]|\d)|接着上次|去重|分别|再取|跳到|追加|接着取|上一把/.test(prose)) return;
  const indexes = [...prose.matchAll(/第\s*(\d+)\s*(?:把|次|条)/g)];
  if (indexes.length > 1 || /\d/.test(prose.replace(/第\s*\d+\s*(把|次|条)/g, ''))) return;
  const index = Number(indexes[0]?.[1]);
  if (indexes.length && (!Number.isSafeInteger(index) || index < 1)) return;
  if (!indexes.length && (/第(?!一条算)/.test(prose) || !/几条|多少条|队列有多长/.test(prose))) return;
  const queue = parseManualScrambleQueue(input);
  let answer = '队列共 ' + queue.length + ' 条打乱。';
  if (indexes.length) answer += queue.length ? '从头循环取，第 ' + index + ' 把是「' +
    takeManualScramble(queue, index - 1).scramble + '」。' : '没有可取的打乱。';
  return answer;
}

const codes: Record<string, string> = {
  '方向左': 'ArrowLeft', '方向右': 'ArrowRight', 'enter键': 'Enter', '回车键': 'Enter', '空格键': 'Space', 'esc': 'Escape', 'escape': 'Escape', '回车': 'Enter', 'enter': 'Enter', '空格': 'Space', 'space': 'Space',
  'shift': 'ShiftLeft', '左shift': 'ShiftLeft', '右shift': 'ShiftRight', '逗号': 'Comma', ',': 'Comma',
  '左方向键': 'ArrowLeft', '右方向键': 'ArrowRight', '上方向键': 'ArrowUp', '下方向键': 'ArrowDown',
};

function keyAnswer(prose: string, input?: string) {
  if (/冲突|原来|原先|之前|旧键|快捷键是什么|默认|连续|先按|再按/.test(prose)) return;
  const pressed = /(?:按下?|敲)\s*((?:(?:ctrl|control|cmd|command|alt|option|meta|shift)\s*\+\s*)*(?:[左右]\s*shift|[a-z0-9]+|回车键?|空格键?|[左右上下]方向键|逗号))/i.exec(prose);
  const chord = input ?? pressed?.[1];
  if (/[a-z0-9+]/i.test(input === undefined && pressed ? prose.replace(pressed[0], '') : prose)) return;
  if (!chord) return;
  const parts = chord.replace(/\s+/g, '').toLowerCase().split('+');
  const key = parts.pop()!;
  const code = codes[key] ?? (/^[a-z]$/.test(key) ? 'Key' + key.toUpperCase() :
    /^\d$/.test(key) ? 'Digit' + key : undefined);
  if (!code || parts.some(p => !['shift','ctrl','control','cmd','command','alt','option','meta'].includes(p))) return;
  const decision = timerRebindCaptureDecision({ code, shiftKey: parts.includes('shift'),
    ctrlKey: parts.includes('ctrl') || parts.includes('control'), metaKey: parts.some(p => ['cmd','command','meta'].includes(p)),
    altKey: parts.includes('alt') || parts.includes('option') });
  switch (decision.kind) {
    case 'cancel': return '会取消这次快捷键录制，保留原来的绑定。';
    case 'wait-for-key': return '单按 Shift 会继续等待下一个键；此时还没有绑定新快捷键。';
    case 'bind': return '可以绑定，录制结果是 ' + formatBinding(decision.binding) + '。';
    case 'reject': return decision.reason === 'reserved'
      ? '不能绑定。这个键是计时器开始、停止或取消操作的保留键。'
      : '不能绑定。这类修饰键组合留给浏览器或系统。';
  }
}

export function timerControlExample(question: string, history: readonly Message[] = []): AssistantAnswer | undefined {
  if (question.length > 2000) return;
  const quoted = [...question.matchAll(/```(?:text|txt)?[ \t]*\r?\n([\s\S]*?)\r?\n```|「([^」]*)」|“([^”]*)”|`([^`]*)`/g)];
  if (quoted.length > 1) return;
  const block = !quoted.length && /手动(?:输入)?打乱/.test(question)
    ? /(?:如下|内容|列表)[：:]\s*\n([\s\S]+)$/.exec(question) : null;
  const prose = quoted.length ? question.replace(quoted[0][0], ' ') : block ? question.slice(0, block.index) : question;
  if (/另外|顺便|并且|以及|入口|打开页面|源代码|文档|引用|链接|解释每|旧值|怎么改|替我设置|帮我改|假设改成|为什么.*(?:不响|没声)/.test(prose)) return;
  const topic = resolveTopic(prose, history);
  if (!topic) return;
  const input = quoted[0]?.slice(1).find(v => v !== undefined) ?? block?.[1];
  const answer = { tap: tapAnswer, beep: beepAnswer, queue: queueAnswer, key: keyAnswer }[topic](prose, input);
  return answer ? {answer: answer + ' [[page:/timer]]', sources: [{id:'page:/timer', title:topics[topic], href:'/timer', read:true}]} : undefined;
}
