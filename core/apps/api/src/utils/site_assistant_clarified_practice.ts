import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';

const eventMention = /多个三阶盲拧|多盲|三阶盲拧|三盲/g;
type BlindEvent = '三盲' | '多盲';
function eventFrom(text: string): BlindEvent | undefined {
  const selected = new Set<BlindEvent>(), excluded = new Set<BlindEvent>();
  let explicit: BlindEvent | undefined;
  for (const m of text.matchAll(eventMention)) {
    const event = m[0].startsWith('多') ? '多盲' : '三盲';
    const prefix = text.slice(0, m.index).split(/[，,。；;？！]/).at(-1) ?? '';
    const suffix = text.slice(m.index + m[0].length);
    if (/(?:不(?:是要|是|要|用|想|再|打算|准备)?(?:练习?|做|选|看)?|排除|剔除|放弃|不考虑)$/.test(prefix) || /^(?:(?:我)?(?:暂时|先)放(?:下|一边)|已排除|先不练|是我讲错)/.test(suffix)) { excluded.add(event); continue; }
    selected.add(event);
    if (/(?:只(?:想|要)?(?:做|练|学|选)|(?:已经|本次|我|这回|今天|这次)选(?:定|了)?|改为|更正为|换到|改练|我要(?:单个)?|项目是)$/.test(prefix)) explicit = event;
  }
  if (explicit && !excluded.has(explicit)) return explicit;
  const remaining = [...selected].filter(e => !excluded.has(e));
  return remaining.length === 1 ? remaining[0] : undefined;
}
/** A choice may arrive as a bare value from the option button or the composer.
 * Only resume the immediately preceding pending question. */
export function resumePracticeOrCompetition(q: string, history: AssistantMessage[]): string {
  const prompt = history.at(-1), original = history.at(-2);
  if (prompt?.role !== 'assistant' || original?.role !== 'user') return q;
  if (/你想练三阶盲拧，还是多个三阶盲拧/.test(prompt.content)) {
    const selected = /^(?:我想练|我选)?(三盲|多盲|三阶盲拧|多个三阶盲拧)(?:，请给我练习建议)?[。！]?$/u.exec(q.trim());
    if (selected) return original.content + '。本次选' + selected[1] + '。';
  }
  if (/你想关注哪场比赛/.test(prompt.content)) {
    const id = /^(?:(?:赛事|比赛)(?:编号|名称|ID)(?:是|为|[:：])?\s*)?([A-Za-z][A-Za-z0-9_-]{1,94}(?:19|20)\d{2})[。！]?$/u.exec(q.trim());
    if (id) return original.content + '。赛事编号是 ' + id[1] + '。';
  }
  return q;
}
export function clarifiedBlindPractice(q: string, history: AssistantMessage[]): AssistantAnswer | undefined {
  const last = history.filter(m => m.role === 'user').at(-1)?.content ?? '';
  const event = eventFrom(q) ?? (!q.match(eventMention) && /记忆|编码|执行|复述/.test(q) ? eventFrom(last) : undefined);
  const practice = /练|记忆|编码|编号|[顺次]序|执行|验收|自查|漏记/.test(q);
  if (!practice || /公式|入口|网址|链接|视频|比赛规则|报名|资格|判罚|纪录|排名|比赛时间|比赛地点|奖金|型号|价格|每周|计划表|翻译/.test(q)) return;
  if (!event) {
    if (!q.includes('三盲') || !q.includes('多盲') || !/还是|先.{0,4}(?:问|选)|还没想好|让我确认/.test(q)) return;
    return {
      answer: '你想练三阶盲拧，还是多个三阶盲拧？', sources: [], clarificationOptions: [
        { label: '三阶盲拧', reply: '我想练三阶盲拧，请给我练习建议。' }, { label: '多个三阶盲拧', reply: '我想练多个三阶盲拧，请给我练习建议。' }]
    };
  }
  const requirements = q.includes('请给我练习建议') ? last + '。' + q : q;
  if (/(?:和|与).{0,6}(?:区别|对比)|为什么|几种|[二两三四五六七八九十2-9]\s*(?:种|项|套|个练习|条建议)|一周|几分钟|\d+\s*分钟/.test(requirements)) return;
  if (/分开计时|分段计时/.test(requirements)) return { answer: '看第一块时开始计时，闭眼准备执行时记一个分段，最后一步完成时停表。第一段是记忆用时，第二段是执行用时；分开记录两段和是否成功。', sources: [] };
  // Local replies cover a definition, a drill or timing. Identifying a
  // cause requires observations and a discrimination test, not a definition.
  if(/诊断|排查|区分|怎么判断|如何判断|如何确定|分辨/.test(requirements) &&
     /错误|失败|不足|出错|失误|记错|执行错|问题出在|不对/.test(requirements))return;
  // Select the learning objective first. Mentioning a memorisation
  // phase in a question does not imply a request for a memory drill.
  if(/指什么|是什么|定义|含义|区分|分别.{0,4}说/.test(requirements) &&
      /记忆/.test(requirements) && /执行/.test(requirements) && !/验收|练法|举例|如何练|怎么练/.test(requirements))
    return {answer:'记忆阶段观察魔方，追踪需要复原的块并记住顺序。执行阶段遮住视线，按记住的信息实际转动魔方完成复原。',sources:[]};
  if(/只(?:计|测|看|算)(?:算)?执行|执行(?:阶段|部分|段)?(?:怎么|如何)?计时/.test(requirements) &&
      !/比赛|规则|判罚|公式|计划/.test(requirements))
    return {answer:'单练执行时，先完成记忆并遮住视线，从第一次转动开始计时，到最后一步完成时停表。另记是否复原成功，这段用时不包含记忆。',sources:[]};
  if(/指什么|是什么|定义|含义|分别|比较|哪段|时间占比/.test(requirements))return;
  // The available exercise isolates recall. Never substitute a drill
  // for another stage, even if that stage is mentioned as the control.
  if(/执行/.test(requirements) && !/只(?:练|测|验|检查|看|想练)(?:习)?记忆/.test(requirements))return;
  const drill = event === '多盲' ? '给每颗魔方编号，按编号顺序分别编码，每颗放在不同的记忆地点。遮住魔方后按编号逐颗复述。' : '只打乱一颗三阶，先沿自己的缓冲块追踪棱块，把编码按字母对记下作底稿。盖住底稿，闭眼复述一次。';
  const verify = event === '多盲' ? '逐颗对照编号和原始编码，每颗顺序一致、没有串到下一颗就通过。' : '把复述的编码与底稿逐对核对，顺序一致且没有漏记、重记就通过。';
  if (!/练|验收|通过|怎么|如何|怎样|确认|自查|检查|防止|说|记录|判断/.test(requirements)) return;
  // Comparing a recollection with its memo checks recall, but cannot detect
  // a mistake in the original trace. Recheck the unchanged scramble instead.
  if (event === '三盲' && /编码自查|自查编码|(?:检查|核对|验证)编码(?:完整|对不对|是否正确)/.test(requirements)) {
    return {
      answer: '三盲编码自查：保留同一打乱，盖住第一份编码，再从同一缓冲块独立追踪一次。逐对核对两份目标贴纸和循环断点，并检查是否遗漏独立循环或原地翻色、扭色的块。有差异就回到第一处不同的贴纸对照实物。',
      sources: [],
    };
  }
  const only = /只(?:给|要|想|教|说).{0,12}(?:验收|核对|检查|通过标准)|怎么核对|(?:验收|通过)标准(?:就行|即可|就好)/.test(q) && !/练习.{0,10}(?:和|及)/.test(q);
  const log = /记录什么/.test(q) ? '记下记忆耗时、编码对数和第一次错漏的位置。' : '';
  return { answer: event + '记忆' + (only ? '验收：' + verify : '练习：' + drill + ' 验收：' + verify) + log, sources: [] };
}
