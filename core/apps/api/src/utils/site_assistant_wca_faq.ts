import { parseHTML } from 'linkedom';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

export const WCA_FAQ = 'https://www.worldcubeassociation.org/faq';
type Lang = 'en' | 'zh';
interface Entry { slug: string; title: string; answer: string }

// Aliases cover whole, standalone requests. Extra clauses, particular events and
// accidents during an attempt still need their own evidence and adjudication.
const aliases = [
  { prefix: 'how-do-i-obtain-a-wca-id-', question: /^(?:我)?(?:该|应该)?(?:怎样才能|如何|怎么|怎样)(?:才能)?(?:获得|获取|申请)\s*(?:一个)?\s*WCA\s*ID(?:\s*(?:和|及)\s*(?:WCA\s*)?个人(?:成绩页|主页))?[？?。!！]?$/i },
  { prefix: 'how-can-i-register-for-a-competition-', question: /^(?:我)?(?:该|应该)?(?:怎么|如何|怎样)报名(?:参加)?(?:一场)?(?:WCA\s*)?比赛[？?。]?(?:\s*如果报名(?:时|遇到)?(?:有)?问题[，,]?\s*(?:我)?(?:应该|可以|该)?联系谁[？?。]?)?$/i },
  { prefix: 'i-lost-a-center-cap-', question: /^(?:我(?:的魔方)?|魔方)?(?:掉了|丢了|缺了)(?:一枚|一个)?中心盖(?:或一个部件)?[，,。]?\s*(?:我)?(?:还)?(?:能|可以)(?:用它|用这个魔方)?参赛吗[？?。]?$/ },
];

const normalize = (question: string) => question.normalize('NFKC').trim().toLowerCase()
  .replace(/^(?:请问[，,]?|(?:could|can) you (?:please )?tell me )/u, '').replace(/[\s\p{P}]+/gu, '');
/** Match a complete newcomer checklist request, leaving named competitions,
 * additional questions and specific rule disputes to the normal planner. */
type GuideTopic = 'overview' | 'packing' | 'checkin' | 'signing';
function newcomerTopic(question:string, followUp=false):GuideTopic | undefined {
  const text=question.normalize('NFKC').trim().replace(/[?!.。]+$/,'');
  const en=/^(?:what (?:should|do) I (?:know|expect)|how (?:should|do|can) I prepare) (?:before|at|for) my first (?:WCA |cubing |speedcubing )?competition$/i;
  if (en.test(text)) return 'overview';
  if (/^what should I (?:bring|pack) (?:to|for) my first (?:WCA |cubing )?competition$/i.test(text) || followUp && /^what should I (?:bring|pack)$/i.test(text)) return 'packing';
  const subject=/(?:(?:新手|新人)?(?:第一次|首次|头一次|头一回|头次|初次)(?:要去|去)?(?:参加(?:正式)?(?:WCA)?(?:魔方)?比赛|打比赛|比魔方|参赛)|(?:新手|新人)参赛|首场(?:WCA)?(?:魔方)?比赛|从没参加过魔方比赛,第一次去)/i;
  const compact=text.replace(/\s/g,'');
  if (!subject.test(compact) && !followUp) return;
  const intent=compact.replace(subject,'');
  // A second clause may request a fee, a specific event or a ruling. Only
  // consume words from the general checklist and its three common follow-ups.
  const words=/注意事项|注意|留意|攻略|提醒|准备|建议|细节|问题|现场流程|基本流程|物品清单|清单|随身|证件|参赛魔方|物品|东西|出门|带上|带|到(?:了)?现场|到场|签到|先去|哪儿|先做|干什么|做什么|之后|以后|然后|停表|拧完|成绩单|确认|请问|有没有|给我|求|讲讲|这是|一份|一个|入门|哪些|些|什么|事项|怎么|如何|需要|应该|可以|要|是|的|了|都|该|有|我|新手|和|先|前|后|吗|能|,|、/g;
  if (intent.replace(words,'')) return;
  if (/成绩单|拧完|停表/.test(intent)) return 'signing';
  if (/签到|到了?现场|到场/.test(intent)) return 'checkin';
  if (/物品|东西|带|证件/.test(intent)) return 'packing';
  if (/流程|注意|留意|提醒|攻略|准备|建议/.test(intent)) return 'overview';
}

export function firstCompetitionGuide(question:string, lang:Lang, history:readonly {role:string;content:string}[]=[]):AssistantAnswer | undefined {
  let continued=false;
  for (const turn of history) if (turn.role==='user') continued=!!newcomerTopic(turn.content,continued);
  const topic=newcomerTopic(question,continued) ?? (lang==='zh' && finishProcedure(
    [...history.filter(m=>m.role==='user').map(m=>m.content),question])?'signing':undefined);
  if (!topic) return;
  const zhPacking = '带上各报名项目用的合规魔方，以及能核验姓名、出生日期和代表国家或地区的证件或照片。出发前看主办方的签到说明。';
  const enPacking = 'Bring a legal puzzle for each event and documents or photos that verify your name, date of birth and citizenship. Check the organizer’s check-in instructions.';
  const checkedIn=/签到(?:以|之)?后/.test(question);
  const arrival = lang==='zh' ? (checkedIn ? '签到后' : '先按赛事通知去签到台报到，')+'确认已报项目、分组、轮次和工位安排。签到后留意新人讲解、检录叫号和自己的裁判任务。' : 'Check in as directed by the organizer. Confirm your events, groups and assignments, then listen for the newcomer briefing and group calls.';
  const signing = lang==='zh' ? '停表后先保持魔方原样，让裁判检查并记录成绩和判罚。核对成绩单上的时间和判罚后签字；有异议当场请裁判或 WCA 代表处理。' : 'Leave the puzzle untouched for the judge to inspect. Check the recorded result and penalties before signing, and raise any concern with the judge or WCA Delegate.';
  const answer = topic==='signing' ? signing : topic==='checkin' ? arrival : topic==='packing' ? (lang === 'zh' ? zhPacking : enPacking) : lang === 'zh'
    ? ['1. 出发前确认报名已获接受，核对项目、地点、签到时间和分组。' + zhPacking,
       '2. 到场先签到，留意新人讲解和叫号。轮到自己的组时按指示交魔方打乱，也要看自己有没有裁判或打乱任务。',
       '3. 上场听裁判指示。速拧结束后先放下魔方，再用双手停表，和裁判核对成绩后签字。有疑问当场请裁判或 WCA 代表处理。'].join('\n')
    : ['1. Confirm your registration was accepted, then check your events, venue, check-in time and groups. ' + enPacking,
       '2. Check in, listen for a newcomer briefing and group calls, hand in your puzzle for scrambling and check your judging or scrambling assignments.',
       '3. Follow the judge’s instructions. For speed solving, release the puzzle before stopping the timer with both hands. Check the result and sign. Ask the judge or WCA Delegate about any incident at the station.'].join('\n');
  const href = '/regulation/competitors';
  return {answer: answer + ' [[guide:first-competition]]', sources: [{id:'guide:first-competition',
    title:lang === 'zh' ? '参赛选手指南' : 'Competitor guide', href, read:true}]};
}

export function couldBeWcaFaq(question: string) {
  const text = question.trim();
  if (text.length > 260 || /\d|https?:|\n/i.test(text)) return false;
  return aliases.some(alias => alias.question.test(text))
    || /^(?:how (?:do|can|old)|when are|what are|is my|may i|i (?:am registered|lost)).*\b(?:a wca (?:competition|id)|wca accounts?|a competition|profile picture|puzzle competition legal|magnetic puzzle|cent(?:er|re) cap)\b/i.test(text)
    || /^(?:如何|几岁|参加|我(?:的|已经|可以|丢了)|WCA).*(?:WCA\s*(?:ID|比赛|主页照片|账号|官网)|报名比赛|补报项目|参加比赛吗|中心盖|磁力魔方)/i.test(text);
}

export function readWcaFaq(html: string, lang: Lang): Entry[] {
  const { document } = parseHTML(html);
  const entries: Entry[] = [];
  for (const item of document.querySelectorAll('li.list-group-item')) {
    const heading = item.querySelector('.list-group-item-heading [id]');
    const body = item.querySelector('.list-group-item-text');
    if (!heading || !body || !/^[a-z0-9-]{1,160}$/.test(heading.id)) continue;
    const title = (heading.textContent ?? '').trim();
    if (/\p{Script=Han}/u.test(title) !== (lang === 'zh')) continue;
    for (const el of body.querySelectorAll('script,style,form,input,button')) el.remove();
    for (const link of body.querySelectorAll('a[href]')) {
      const url = URL.parse(link.getAttribute('href')!, WCA_FAQ);
      if (url?.origin === new URL(WCA_FAQ).origin && !/[()\s]/.test(url.href)) {
        link.replaceWith(document.createTextNode('[' + (link.textContent ?? '').trim() + '](' + url.href + ')'));
      }
    }
    const paragraphs = [...body.querySelectorAll('p')].map(p => (p.textContent ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (paragraphs.length) entries.push({ slug: heading.id, title, answer: paragraphs.join('\n\n') });
  }
  return entries;
}

export function matchedWcaFaq(question: string, entries: Entry[]): AssistantAnswer | undefined {
  const match = (text: string) => {
    const key = normalize(text);
    const alias = aliases.find(a => a.question.test(text.trim()));
    return entries.find(e => normalize(e.title) === key || (alias && e.slug.startsWith(alias.prefix)));
  };
  const whole = match(question);
  const clauses = question.split(/(?<=[?？])\s*/u).map(s => s.trim()).filter(Boolean);
  const matched = whole ? [whole] : clauses.map(match);
  if (!matched.length || matched.some(entry => !entry)) return;
  const distinct = [...new Set(matched.filter((entry): entry is Entry => !!entry))];
  const sources = distinct.map(entry => ({ id: 'wca:faq:' + entry.slug, title: entry.title, href: WCA_FAQ + '#' + entry.slug, read: true }));
  const answer = distinct.map((entry, i) => (distinct.length > 1 ? (i + 1) + '. ' : '')
    + entry.answer.split('\n\n').map(p => p + ' [[' + sources[i].id + ']]').join('\n\n')).join('\n\n');
  return { answer, sources };
}

export function organizerQuestion(question: string) {
  const allStars = /\bCubingUSA\s+All[- ]Stars\s+(\d{4})\b/i.exec(question);
  const edition = /\b(?:WC(\d{4})|(?:WCA\s+)?World Championship\s+(\d{4}))\b/i.exec(question);
  const explicit = /worldcubeassociation\.org\/competitions\/([A-Za-z0-9]{3,70}\d{4})\b/i.exec(question)
    ?? /^\[([A-Za-z][A-Za-z0-9]{2,65}\d{4})\]/.exec(question);
  const id = explicit?.[1] ?? (allStars ? 'CubingUSAAllStars'+allStars[1] : edition && 'WC'+(edition[1] ?? edition[2]));
  if (!id || !/refund|spectat|vendor|sell|photo|recording|compet|qualif|regist|events|accommodation|invitation|sponsor|booth|ticket|deadline|format|advancement/i.test(question)) return;
  const text = question.replace(/^\[[^\]]+\]\s*/, '').replace(/https?:\/\/www\.worldcubeassociation\.org\/competitions\/[A-Za-z0-9]+\/?/ig,'')
    .replace(/\s+(?:at|for|in)\s+(?:the\s+)?(?:Rubik['’]s x TheCubicle\s+)?CubingUSA All[- ]Stars \d{4}(?=[?.!]|$)/ig,'')
    .replace(/\s+(?:at|for|in)\s+(?:the\s+)?(?:Rubik['’]s\s+)?(?:WCA\s+)?World Championship\s+\d{4}(?=[?.!]|$)/ig,'').trim();
  return {id,text};
}

export function organizerFaqUrl(record: {id?: string; website?: string; contact?: string}, id: string) {
  if (record?.id!==id || typeof record.website!=='string') return;
  const site=URL.parse(record.website);
  const href=/\((https:\/\/[^()\s]+)\)/.exec(record.contact ?? '')?.[1];
  const datedPath='/nationals/'+id.slice(-4);
  const contact=href ? URL.parse(href) : site?.pathname.replace(/\/$/,'')===datedPath
    ? URL.parse(datedPath+'/contact',site.origin) : undefined;
  if (!site || !contact || ![site,contact].every(u=>u.protocol==='https:' && !u.username && !u.password && !u.port
      && ['cubingusa.org','www.cubingusa.org'].includes(u.hostname))) return;
  if (contact.search || contact.hash || !contact.pathname.startsWith(site.pathname.replace(/\/$/,'')+'/')) return;
  return contact.href;
}

export function organizerFaqAnswer(html: string, url: string, id: string, question: string): AssistantAnswer | undefined {
  const {document}=parseHTML(html);
  if (!document.title.includes(id.slice(-4)) && new URL(url).pathname!=='/nationals/'+id.slice(-4)+'/contact') return;
  const cards=[...document.querySelectorAll('#faq .card')];
  const match=(text:string)=>cards.find(card=>normalize(card.querySelector('.card-header')?.textContent ?? '')===normalize(text));
  const whole=match(question);
  const items=whole?[whole]:question.split(/(?<=\?)\s*/u).map(s=>s.trim()).filter(Boolean).map(match);
  if (!items.length || items.some(card=>!card)) return;
  const answers:string[]=[], sources:AssistantAnswer['sources']=[];
  for (const card of new Set(items)) {
    const heading=card!.querySelector('.card-header');
    const body=card!.querySelector('.card-body');
    if (!body || !heading || !/^[\w-]+$/.test(heading.id)) return;
    for (const link of body.querySelectorAll('a[href]')) {
      const href=URL.parse(link.getAttribute('href')!,url);
      if (href?.protocol==='https:' && !href.username && !href.password && !/[\s()]/.test(href.href))
        link.replaceWith(document.createTextNode('['+link.textContent?.trim()+']('+href.href+')'));
    }
    const text=body.textContent?.replace(/\s+/g,' ').trim();
    if (!text || text.length>4000 || text.includes('[[')) return;
    const source={id:'organizer:'+id+':'+heading.id,href:url+'#'+heading.id,title:id+' '+heading.textContent!.trim(),read:true};
    sources.push(source);answers.push(text+' [['+source.id+']]');
  }
  return {answer:answers.join('\n\n'),sources};
}

export const ukGuideIndex = 'https://www.ukca.org/parents-guide';

export function ukGuideQuestion(question: string) {
  const match = /^(?:\[(?:UK Cube Association|UKCA)\]\s*|according to (?:the )?(?:UKCA|UK Cube Association)(?: parents[’']? guide)?,\s*|(?:in the UK|at UK competitions),\s*)(.+)$/i.exec(question.trim());
  return match?.[1];
}

// The index and article sometimes use different titles, or combine two questions
// on the same page. Require a whole question and an unambiguous official link.
function guideTitles(title: string) {
  return [title, ...title.split(/(?<=\?)\s+/)].map(s => normalize(s.replace(/\bmake it to\b/gi, 'make').replace(/\b(?:a|the) waiting list\b/gi,'waiting list')));
}

export function ukGuideArticle(index: string, question: string) {
  const key = guideTitles(question)[0];
  const urls = new Set<string>();
  for (const a of parseHTML(index).document.querySelectorAll('main a[href]')) {
    const url = URL.parse(a.getAttribute('href')!, ukGuideIndex);
    if (!url || url.origin !== new URL(ukGuideIndex).origin || !/^\/parents-guide-[a-z0-9-]+$/.test(url.pathname) || url.search || url.hash) continue;
    if (guideTitles(a.textContent ?? '').includes(key)) urls.add(url.href);
  }
  return urls.size === 1 ? [...urls][0] : undefined;
}

export function ukGuideAnswer(html: string, url: string, question: string): AssistantAnswer | undefined {
  const doc = parseHTML(html).document;
  const main = doc.querySelector('main');
  const heading = main?.querySelector('h1')?.textContent?.trim();
  if (!main || !heading) return;
  const key = guideTitles(question)[0];
  if (!guideTitles(heading).includes(key)) {
    // The directory links to the canonical article; its editorial H1 can
    // differ from the published page title. Require both identifiers here.
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const pageTitle = /^Parents[’'] Guide:\s*(.+?)\s+[—–]\s+UK Cube Association$/i.exec(doc.title)?.[1];
    if (canonical !== url || !pageTitle || !guideTitles(pageTitle).includes(key)) return;
  }
  for (const el of main.querySelectorAll('script,style,form,sup,button,iframe')) el.remove();
  const paragraphs: string[] = [];
  for (const el of main.querySelectorAll('.sqs-code-container, .sqs-html-content > p, .sqs-html-content > ul, .sqs-html-content > ol')) {
    if (el.classList.contains('sqs-code-container') && el.parentElement?.closest('.sqs-code-container')) continue;
    const value = (el.textContent ?? '').replace(/\s+/g,' ').trim();
    if (/^(?:glossary\s*:|\(back to index\))/i.test(value)) break;
    if (value && !value.includes('[[')) paragraphs.push(value);
  }
  const body = paragraphs.join('\n\n');
  if (!body || body.length > 5500) return;
  const source = { id:'ukca:'+new URL(url).pathname.replace(/^\/parents-guide-/,''), href:url, title:heading, read:true };
  return {answer:paragraphs.map(line=>line+' [['+source.id+']]').join('\n\n'), sources:[source]};
}

// Training a routine is not adjudicating an incident. These are drills for
// ordinary speedsolving, with references to the site's bilingual rulebook.
const rehearsal={
  start:{
    zh:'起表前不能先拿住魔方。先确认计时器已归零。掌心朝下，双手手指接触两侧感应区，等就绪指示亮起再移开双手。确认显示从零开始走时，再碰魔方。可以先不拿魔方，单独练习起表。',
    en:'Do not hold the puzzle while starting the timer. Reset the timer. Put your fingers on both sensors with palms facing down. Wait for the ready signal, then lift your hands. Check that time starts running before touching the puzzle. Practise this without a puzzle first.'
  },
  stop:{
    zh:'先完全放开魔方，再用双手掌心向下平放在感应区停表。停表时手里还握着魔方，动作就不对。确认计时停止，保持魔方原样，等裁判检查。',
    en:'Release the puzzle completely before stopping the timer with both hands flat on the sensors, palms down. Still holding it when you stop is incorrect. Check that the timer has stopped and leave the puzzle untouched for the judge.'
  },
  overview:{
    zh:'可以这样模拟一轮普通速拧比赛。请同伴扮演裁判，模拟叫号、交魔方打乱、到位和确认准备好。揭罩后先观察，不转动魔方。按下面的顺序练习起表和停表，最后核对记录的成绩和判罚，再签字。',
    en:'Rehearse an ordinary speedsolving attempt with a friend acting as judge. Practise responding to your group call, handing in your puzzle, taking your seat and confirming readiness. Inspect without turning after the cover comes off. Practise starting and stopping as below, then check the time and any penalties before signing.'
  }
};
export function competitionRehearsal(q:string,lang:Lang,prior:readonly string[]):AssistantAnswer|undefined{
  const exclude=/判罚|罚时|规则|条款|争议|成绩有效|DNF|\+2|计时软件|网页|功能|哪里|链接|打开|型号|报名|设备|手机|盲拧|多盲|最少步|单手|双人|上传|蓝牙|故障|图片|视频|原文|为什么|[0-9]|regulation|penalty|blindfold|one.hand|website/i;
  const practice=/练|模拟|熟悉|自查|演练|rehears|practi[sc]/i;
  const competition=/参赛|比赛|赛前|竞赛|速拧赛|WCA|competition/i;
  const outside=(line:string)=>exclude.test(line.replace(/(?:双手(?:按|停表)?还是单手|单手(?:按|停表)?还是双手)/g,'双手'));
  const timerAction=/起表|停表|开表|按停|停好|开始计时|停止计时|计时器启动/;
  // A follow-up can narrow a referenced drill to a section. The
  // section selector cannot grant a topic, remove a safety exclusion,
  // or inherit coverage from an intervening unrelated practice.
  const section=(text:string)=>text.length<52 &&
    /只|仅|单独|专门/.test(text) && /保留|练习|只练|只看|只讲|提取|留下/.test(text) &&
    /计时器|计时操作|起停|起表|停表/.test(text) &&
    !/不|别|再|另外|同时|软件|手机|如何|怎么|改|删除|去掉|其他|比较|如果|分析|重写|英文|译/.test(text);
  const narrowed=prior.length>0 && section(q) && !outside(q);
  const detail=timerAction.test(q) && prior.length>0 && /手|指|感应|按|接触|裁判|检查|松开|拿|抓|碰|握|魔方/.test(q);
  if((!practice.test(q) && !detail && !narrowed) || outside(q) || q.length>95)return;
  let relevant=competition.test(q);
  for(const line of prior.slice(-4).reverse()){
    if(relevant)break;
    if(!(practice.test(line) || timerAction.test(line) || section(line)) || outside(line) || /换个问题|换话题/.test(line))return;
    relevant=competition.test(line);
  }
  if(!relevant)return;
  const start=/起表|启动计时|开始计时|开表|start(?:ing)?.{0,8}timer/i.test(q);
  const stop=/停表|停好|按停|停止计时|收尾|stop(?:ping)?.{0,8}timer/i.test(q);
  const both=narrowed && !start && !stop;
  const overview=!narrowed && /流程|过程|程序|模拟一|全程|routine|procedure/i.test(q) && competition.test(q);
  if(!start && !stop && !overview && !both || /物品|要带|路线|时长|时间|几点|紧张|证件|怎么选|区别|对比|多久|复盘|手法|提速|准备什么/.test(q))return;
  const sections:string[]=[],ids:string[]=[];
  if(overview)sections.push(rehearsal.overview[lang]);
  if(start || overview || both){sections.push(rehearsal.start[lang]);ids.push('A4b','A4d');}
  if(stop || overview || both){sections.push(rehearsal.stop[lang]);ids.push('A6c','A6d');}
  return {answer:sections.join('\n\n')+' '+ids.map(id=>'[[wca:clause:'+id+']]').join(' '),
    sources:ids.map(id=>({id:'wca:clause:'+id,href:'/regulation/full#'+id,title:'WCA '+id,read:true}))};
}

export function finishProcedure(rows:readonly string[]){
  return rows.length>1 && rows.length<=8 && /比赛|参赛|竞赛/.test(rows[0]) &&
    /停表|结束计时|按停/.test(rows.join(' ')) &&
    rows.slice(1).every(q=>/停表|按|手|拿|碰|检查|裁判|签字|成绩单|记分|计分/.test(q)) &&
    !/罚|规则|申诉|盲|设备|设置|故障|成绩有效|条款|DNF|链接|对决|视频|跳转|换个问题/i.test(rows.join(' ')) &&
    /签[名字]|记分|计分|成绩单|确认成绩|检查.{0,6}(对齐|魔方)|拿起|触碰/.test(rows.at(-1)!);
}
