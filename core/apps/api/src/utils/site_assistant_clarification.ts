import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import type { ToolResult } from './site_assistant_tools.js';

function selectCompetitor(original: string, name: string, selected: string, lang: 'zh' | 'en') {
  if (original.includes(name)) return original.replace(name, selected);
  return lang === 'zh' ? `${original}（「${name}」指 ${selected}）` : `${original} (“${name}” means ${selected})`;
}

/** A catalog match is a candidate until an ambiguous spelling is confirmed. */
export function clarifyCompetitor(result: ToolResult, query: string, original: string, lang: 'zh' | 'en'): AssistantAnswer | undefined {
  if (!Array.isArray(result.evidence)) return;
  const people = result.evidence.filter(person => typeof person?.name === 'string' && /^\d{4}[A-Z]{4}\d{2}$/.test(person.wcaId));
  if (!people.length || (people.length === 1 && ['id', 'exact'].includes(people[0].match))) return;
  const choices = people.map(person => {
    const rank = person.worldRank ? (lang === 'zh' ? `，三阶平均世界第 ${person.worldRank}` : `, 3×3 average world #${person.worldRank}`) : '';
    return `${person.name} (${person.wcaId}${rank})`;
  });
  const prompt = lang === 'zh' ? `你说的「${query}」是哪位选手？可以选一位，也可以输入姓名或 WCA ID。`
    : `Which competitor do you mean by “${query}”? Choose one or enter a name or WCA ID.`;
  return { answer: prompt + '\n' + choices.map((label, i) => `${i + 1}. ${label}`).join('\n'),
    artifacts:[{kind:'table',title:lang==='zh'?'候选选手':'Matching competitors',columns:lang==='zh'?['序号','选手','WCA ID','三阶平均世界排名']:['No.','Competitor','WCA ID','3×3 average world rank'],
      rows:people.map((p,i)=>[String(i+1),displayCuberName(p.name,lang==='zh'),p.wcaId,p.worldRank ? String(p.worldRank) : '—']),
      cellLinks:people.map(p=>[null,'/wca/persons/'+p.wcaId,'/wca/persons/'+p.wcaId,null]),personCountries:people.map(p=>p.country ?? null)}],
    clarificationOptions: people.map((person, i) => ({label: choices[i], reply:selectCompetitor(original,query,person.wcaId,lang)})), sources: result.sources };
}

export function normalizeTimedThreshold(question: string) {
  if (!/三阶|魔方|单次|成绩|平均|3[x×]3/i.test(question) || !/几[次个把人]|多少|统计|列出/.test(question)
      || /翻译|改写|术语|是什么意思|最少步|多盲|分钟|分钟数|分\d+秒/.test(question)) return question;
  return question.replace(/(?<![a-z\d])sub[ -]?(\d+(?:\.\d+)?)(?![a-z\d.:])(?:\s*秒)?/gi, '低于$1秒');
}

/** Text-only clients can select a numbered candidate from the most recent turn. */
export function resumeCompetitorSelection(input: string, history: AssistantMessage[]): string {
  const previous = history.at(-1);
  const original = history.at(-2);
  if (previous?.role !== 'assistant' || original?.role !== 'user') return input;
  const subject = /你说的「([^」]+)」是哪位选手|Which competitor do you mean by “([^”]+)”/.exec(previous.content);
  if (!subject) return input;
  const candidates = [...previous.content.matchAll(/^\d+\. ([^\n]*?) \((\d{4}[A-Z]{4}\d{2})(?:[,，)]|$)/gm)];
  const selection = /^(?:我?选)?第?\s*([1-9]|10|[一二三四五六七八九十])\s*(?:个|位|项)?[。.!！]?$/u.exec(input.trim());
  const position = selection ? (Number(selection[1]) || '一二三四五六七八九十'.indexOf(selection[1]) + 1) : 0;
  const typed = input.trim().toLowerCase();
  const byName = candidates.filter(candidate => candidate[1].split(/[()]/u).some(part=>part.trim().toLowerCase()===typed));
  const id = candidates[position - 1]?.[2] ?? (byName.length === 1 ? byName[0][2] : undefined) ?? (/^\d{4}[a-z]{4}\d{2}$/i.test(input.trim()) ? input.trim().toUpperCase() : undefined);
  const name = subject[1] ?? subject[2];
  const corrected = /^(?:我(?:说|指)的是|我是指|I mean)\s*([\p{Script=Han}]{2,5}|[a-z][a-z ’'-]{2,55})[。.!！]?$/iu.exec(input.trim())?.[1];
  const selected = id || corrected?.trim();
  if (!selected) return input;
  const request = original.content.includes(name) ? original.content : resumeCompetitorSelection(original.content, history.slice(0, -2));
  return selectCompetitor(request, name, selected, subject[1] ? 'zh' : 'en');
}
