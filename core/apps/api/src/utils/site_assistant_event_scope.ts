import { assistantPhraseWords } from '@cuberoot/shared/site-assistant';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { EVENT_NAME_BY_ID } from '@cuberoot/shared/record-news';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalizeEvent = (text: string) => text.toLowerCase().replace(/×/g,'x').replace(/\s+/g,' ').trim();
const eventAliases = new Map<string,string>();
// Reuse published names; add qualified spellings of the existing short labels.
// Include known non-WCA names so "四阶金字塔" cannot become a 4x4 attendance filter.
for (const id of Object.keys(EVENT_DISPLAY_ZH)) {
  const labels=[id,EVENT_DISPLAY_ZH[id],EVENT_DISPLAY_EN[id],EVENT_NAME_BY_ID[id]];
  if (/^[345]{3}[a-z]+$/.test(id)) {
    const base=id.slice(0,3);
    labels.push(EVENT_DISPLAY_ZH[base]+(id.endsWith('bf') && !id.includes('mb')?'盲拧':EVENT_DISPLAY_ZH[id]));
    labels.push(EVENT_DISPLAY_EN[base]+' '+EVENT_DISPLAY_EN[id]);
  }
  for (const label of labels) if (label) eventAliases.set(normalizeEvent(label),id);
}
export const eventPattern = new RegExp([...eventAliases.keys()].sort((a,b)=>b.length-a.length).map(label=>{
  const pattern=escape(label).replace(/(\d)x(?=\d)/g,'$1[x×]').replace(/ /g,'\\s+');
  return /[\u3400-\u9fff]/.test(label)?pattern:`\\b${pattern}\\b`;
}).join('|'),'gi');
export const eventAliasId=(label:string)=>eventAliases.get(normalizeEvent(label));
export function eventForLabel(label:string) {
  const id=eventAliasId(label);
  return WCA_EVENT_ORDER.find(event=>event===id);
}

export function roundEventMentions(text:string) {
  return [...text.matchAll(eventPattern)].map(([label])=>({label,event:eventForLabel(label)}));
}

export function singleRoundEvent(text:string) {
  const mentions=roundEventMentions(text);
  if (mentions.length!==1) return;
  const {label,event}=mentions[0];
  return event ? {label,event} : undefined;
}

/** In an explicit “from A to B” edit, A must agree with the verified scope. */
export function normalizeEventReplacement(text:string, previous:string|undefined) {
  const mentions=roundEventMentions(text);
  if (mentions.length!==2 || !previous || mentions[0].event!==previous || !mentions[1].event) return text;
  const [from,to]=mentions;
  const prefix=text.indexOf(from.label), start=prefix+from.label.length, end=text.indexOf(to.label,start);
  if (end<0 || !/^(?:换成|换为|改成|改为|改|换到)$/u.test(text.slice(start,end))) return text;
  return text.slice(0,prefix).replace(/(?:从|把)$/u,'')+'改成'+text.slice(end);
}

// Shared conversational modifiers carry no new fact or filter. Each domain
// supplies the nouns, operations and constraints that it can actually answer.
export function scopeWords(words:string) {
  return assistantPhraseWords(words+` 同时 接着 继续 我想知道 想知道 帮我 给我 告诉我 想查 也问
    还是 仍是 其他 其余 同前 照前 照上题 按上题 上一问 上题 这一问 相同 同一个 那个 当时
    这个 条件 原样 保留 沿用 照样 不改 别改 不换 不要变 先不换 还是问 就行 即可
    改查 换为 改为 调成 切回 换回 改回 改成 这次 接下来 再 又 仍 然后 一起 也 都
    只需 只留 只列 单看 列一下 给出 写 想 我 呢 吗 么 吧 时 为止`);
}
