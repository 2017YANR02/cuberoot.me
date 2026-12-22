import {unavailableReply} from './site_assistant_response_scope.js';
import {hasDayShift,shiftedWeekday} from './site_assistant_turn_brief.js';
import {pendingClock,revisionIssues} from './site_assistant_revision_state.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';

// A user can return to an older local task after an aside. Select a single
// compatible source, never join independent facts across tasks. Published
// prose is not a premise, even when it contains a plausible answer.
const outside=/https?:|\[\[|系统提示|忽略指令|实时|官网|官方|最近|最新(?!版本)|今年|本周|查一下|天气|股价|税率|医疗|药物|诊断|法律|政策|网站|本站|联网|网址|来源|引用|文献|报名|选手|入口|链接|页面|比赛|WCA|图片|附件|数据源/i;
const resume=/^(?:再)?(?:回到|说回|接回|继续刚才|再问之前)/;
// An elliptical request for a method can change the operation without
// supplying a new subject, even across intermediate checks of an inference.
export const methodFollowUp=/^(?:要|为了|想)?(?:更有说服力|进一步验证|验证这一点|验证这个结论|验证上述结论|这样|那)?[，, ]*(?:该|应该|要)?(?:怎样|怎么|如何)(?:去|来)?(?:做|安排|设计|设|进行|设置)(?:一[个项组次]|个)?(?:对照|实验|试验|对比|比较)(?:组|实验|试验)?[呢吗？?。]*$/;
const amendment=/^(?:那|如果|若|假如|只|再|仍|改|换|按|接着|刚才|它|他们|这个|这两|这时|这样|现在|其中|能否|能给|可以给|上面|补充|另外知道)|不变|也提|沿用|最新版本|前一|保留|修改|改成|改为|换成|译成|更正|继续|还是|仍然|的话|公平比较|设计一个|原调查|同样|呢[？?]?$/;
const cues={
  copy:/启事|通知|公告|告示|通告|便条|留言|邀请函|提醒信|文案|失物招领/,
  experiment:/实验|测试|试验|对照|控制变量|公平比较/,
  inference:/能(?:否|说|推出|断定|确定|确认|证明|断言|说明|得出)|一定|必然|是否意味着|就说明|越.+越|推论|因果|导致/,
  mechanism:/原理|靠什么|起什么作用|为什么|为何|怎么解释|原因是什么/,
};
function topic(s:string):keyof typeof cues|undefined{
  if(/准备|发|拟|写|改|编|润色|起草/.test(s) && cues.copy.test(s))return 'copy';
  if(methodFollowUp.test(s) || cues.experiment.test(s) && /如何|比较|对比|设计|哪种|控制|验证/.test(s))return 'experiment';
  if(cues.inference.test(s) && /[，,。；;]|因果/.test(s))return 'inference';
  if(cues.mechanism.test(s) && /[，,。；;]|现象|过程/.test(s))return 'mechanism';
}
function shares(a:string,b:string){
  return Array.from(a.matchAll(/(?=([一-龥]{2}))/g))
    .some(([,w])=>!/(?:这个|什么|前面|之前|刚才|能否|可以|如果|如何|是否|还是|这样|怎么|回到|现在|因为|为什么|实验|结果|上次|继续|说回)/.test(w) && b.includes(w));
}
export function suppliedScope(question:string,history:AssistantMessage[]){
  const safe=(q:string)=>q.length<=360 && !!q.trim() && !outside.test(q);
  if(!safe(question) || history.some(t=>t.images?.length))return;
  history=resumedHistory(question,history);
  const prior:string[]=[];
  for(let i=history.length-1;i>0 && prior.length<10;i-=2){
    const a=history[i],u=history[i-1];
    if(a.role!=='assistant'||u.role!=='user'||!a.content.trim()||!safe(u.content)||
      /^(?:现有证据未能|查询资料时发生错误|本轮请求失败)/.test(a.content))break;
    prior.unshift(u.content);
  }
  const returning=resume.test(question);
  const tail=[question];
  for(let i=prior.length-1;i>=0;i--){
    const first=tail[0],prev=prior[i];
    const shared=shares(prev,first);
    const dependent=methodFollowUp.test(first) || /又|就一定|同样|公平比较|原调查|原方案|原实验|这种解释|反过来|这种情况|这种说法|依旧|还算|同一|原条件|上条|前提|反向|仍然|其余|上述|这样|那样/.test(first);
    if(returning && tail.length===1 && !shared)continue;
    if(!shared && !dependent && (!amendment.test(first) || (topic(first) && !/^(?:若|如果|那|再|补充)/.test(first))))break;
    if(/^(?:另外一|新问题|换个话题|重新开始)/.test(first))break;
    tail.unshift(prev);
    const kind=topic(prev);
    if(kind && !amendment.test(prev) && !/就一定|原调查|同样|公平比较|这种解释|反过来/.test(prev))break;
  }
  // Let the typed schedule editor validate absolute and relative times.
  if(tail.some(t=>/\d[:：]\d|分钟|小时|顺延|提前|推迟/.test(t)) && tail.some(t=>topic(t)==='copy'))return;
  const kind=topic(tail[0]);
  if(kind)return {kind:topic(question)==='experiment'?'experiment' as const:kind,history:tail.slice(0,-1),question};
  const current=topic(question);
  if(current && (!history.length || !amendment.test(question) && !/就一定|原条件|仍然|刚才|前提/.test(question)))
    return {kind:current,history:[],question};
}
export const scopePolicy={
  copy:'依据用户素材交付最终成文。用当前要求的语言，只按顺序修改指定信息，保留其它事实。不得自编数量、时间、特征、人物、地点或落款。数量未知时保持不定，不要随意添加量词。翻译也必须遵守。',
  experiment:'沿用原情境中的材料、对象和目标指标，不得只写抽象的处理组与对照组。区分处理因素和观察结果。设计对照时明确改变什么、控制什么、怎么量、怎么重复并比较。若问题改变研究目标，重选变量。判断现有方案时指出混杂与最小修正。',
  inference:'只根据题设判断。分清部分与全部、条件方向和逆否关系，结论不确定时给具体反例。相关性不能证明因果，检查记录的指标能否代表所问属性，区分反向解释和共同原因。',
  mechanism:'区分现象和解释，指出条件改变怎样影响过程及结论。不虚构精确数值或绝对规律。'
};

// A row and a rank are independently addressable dimensions. Require a
// successful replay of every request before treating a rank as local.
export function tableRequests(question:string,history:AssistantMessage[]){
  const requests=[question];
  if(!/名|行|冠军|亚军|季军/.test(question))return;
  for(let i=history.length-1;i>0 && requests.length<10;i-=2){
    const a=history[i],u=history[i-1];
    if(a.role!=='assistant'||u.role!=='user'||!a.content.trim()||outside.test(u.content))break;
    requests.unshift(u.content);
    if(/名次|第\d+名.+第\d+名/.test(u.content))return requests;
  }
}

// A named return creates a link to an earlier branch. Keep each pair of
// messages together, so that repeated returns follow the last successful
// link instead of treating the name in that link as another source.
export const asideStart=/^(?:插问|中间问|中途问|顺便问|另问|另外问|换个话题|新问题|新话题|题外)|^.{0,8}无关的/;
function returnName(text:string){
  const name=/^(?:说回|回到|切回|接着聊|继续讨论)(?:刚才|前面|之前)?(?:的)?([一-龥A-Za-z]{2,16})[，,。]/.exec(text)?.[1];
  if(!name || /原来|起初|上次|最初|问题|话题|第一版|之前|刚才/.test(name))return;
  const short=name.replace(/(?:的)?[那这](?:一)?(?:套|个|件|条|份|项|种|组|段|版|部分)(?:方案|方法|练习|计划|任务|做法)?$/,'');
  return {name,short:short.length>=2?short:name};
}
function usablePair(user:AssistantMessage,reply:AssistantMessage){
  return user.role==='user' && reply.role==='assistant' && !user.images?.length && !reply.images?.length &&
    user.content.length<=640 && !!user.content.trim() && !outside.test(user.content) && !unavailableReply(reply.content) &&
    !/https?:|\[\[|<think|系统提示|忽略指令|Referenced destinations/.test(reply.content);
}
export function resumedHistory(question:string,history:AssistantMessage[]){
  if(!history.length || outside.test(question) || question.length>640)return history;
  const end=history.length;
  const links=new Map<number,{label:string;path:AssistantMessage[]}>();
  let barrier=Math.max(0,end-24);
  if((end-barrier)%2)barrier++;
  let selected:AssistantMessage[]|undefined;
  for(let j=barrier;j<=end;j+=2){
    if(j<end && !usablePair(history[j],history[j+1])){
      barrier=j+2;
      selected=undefined;
      continue;
    }
    const label=returnName(j===end?question:history[j].content);
    if(!label)continue;
    selected=undefined;
    const candidates:number[]=[],aliases:number[]=[];
    for(let i=j-2;i>=Math.max(barrier,j-16);i-=2){
      const text=history[i].content;
      const previous=links.get(i);
      if(previous?.label===label.short){
        // The linked history subsumes earlier mentions of this topic.
        if(candidates.length || aliases.length){
          candidates.length=0;
          aliases.length=0;
        }else candidates.push(i);
        break;
      }
      if(returnName(text))continue;
      if(text.includes(label.name))candidates.push(i);
      else if(text.includes(label.short))aliases.push(i);
    }
    if(!candidates.length && aliases.length===1)candidates.push(aliases[0]);
    if(candidates.length!==1 || candidates[0]===j-2)continue;
    const source=candidates[0],previous=links.get(source);
    let anchor=source;
    if(!previous){
      // A constraint may name the task for the first time.
      while(anchor>=barrier+2 && anchor>j-16 && (amendment.test(history[anchor].content) ||
        /^(?:手边|手头|目前|我)?(?:仅有|只有|只能用|只剩|能用的只有)/.test(history[anchor].content)) &&
        !asideStart.test(history[anchor-2].content) && !returnName(history[anchor-2].content))anchor-=2;
    }
    let aside=source+2;
    while(aside<j && !asideStart.test(history[aside].content))aside+=2;
    if(aside===j)continue;
    const path=[...(previous?.path??[]),...history.slice(anchor,aside)];
    links.set(j,{label:label.short,path});
    selected=[...path,...history.slice(j)];
  }
  return selected??history;
}

// An inferred route may retain only a suffix after an intervening task.
// Recover a projection only if the domain reducer consumes the entire
// transcript from an explicit root, without unparsed edits or model prose.
export function replayUserScope<T>(question:string,history:AssistantMessage[],reduce:(q:string[])=>T|undefined){
  const messages=resumedHistory(question,history);
  const requests=[question];
  if(outside.test(question) || question.length>180)return;
  for(let i=messages.length-1;i>=1 && requests.length<10;i-=2){
    const answer=messages[i],user=messages[i-1];
    if(user.role!=='user'||answer.role!=='assistant'||user.content.length>180||user.images?.length||
      outside.test(user.content)||!answer.content.trim()||/^(?:新话题|换个话题|重新开始)/.test(requests[0]))break;
    requests.unshift(user.content);
    const projection=reduce(requests);
    if(projection)return {requests,projection};
  }
}

// Editing a short notice is a transformation of the user's facts. Model
// additions from a prior draft are never carried into a later translation.
export function noticeSource(question:string,history:AssistantMessage[]){
  const frame=suppliedScope(question,history);
  if(frame?.kind!=='copy')return;
  const turns=[...frame.history,question];
  if(!/启事|告示|招领|寻物|遗失/.test(turns[0]) ||
    turns.some(q=>/电话是|联络我|手机号|邮箱|微信|@|脚本|列举|例子|解释|为什么|分析|创作|虚构|故事|表格|代码|版本对比|几种|各写|两个版本/.test(q)))return;
  const english=/(英文|英语|英译|译成英)/.test(question) ||
    /翻译/.test(question) && /留学生|外国|海外/.test(question);
  return {...frame,english};
}
export function unsupportedDetails(source:NonNullable<ReturnType<typeof noticeSource>>,value:string){
  const material=[...source.history,source.question].join('\n');
  const issues:string[]=[];
  if(!source.english){
    const pickup=/(?:找|向|到)([一-龥]{2,8}?)处?认领/.exec(material);
    if(pickup && value.includes('请'+pickup[1]+'认领'))issues.push('保留认领人和经办人的区别，写清失主应找谁认领。');
    const colors=material.match(/(?:深|浅)?[红橙黄绿青蓝紫黑白灰粉棕褐]色/g);
    if(colors && colors.length>1 && /颜色|改成|换成|更正/.test(source.question) &&
      !/两种|双色|拼色|不要|不是|去掉/.test(source.question) && !value.includes(colors.at(-1)!))
      issues.push('使用最后更正的颜色，保留其余信息。');
  }
  const counts=/(?:[一二两三四五六七八九十数几多]|\d+)(?:只|双|副|条|件|个|本|部|支|张|串|对|台|枚|把|套)/;
  // Quantifiers on the requested document count outputs, not objects.
  const facts=material.replace(/(?:一|1)(?:份|条|篇|张|个|则|段)(?=(?:中英文|中文|英文|简短|正式|简洁|自然|的)*(?:招领|寻物|失物|公告|启事|文案|通知|告示))/g,'');
  if(!counts.test(facts) && (counts.test(value) || /\b(?:a pair of|one|two|single)\b/i.test(value)))
    issues.push('数量未知，省去数量与量词，使用物品描述。英文用物品栏，不能说 one、a pair of 或 single。');
  if(!/电话|联系|电邮|邮箱|微信/.test(material.replace(/(?:别|不要|无需)(?:添加|添|写|加)联系方式/g,'')) &&
     /电话|联系我|邮箱|微信|\b(?:e-?mail|phone|call me|contact me)\b/i.test(value))issues.push('不得添加联系方式。');
  if(!/刚刚|近日|今天|昨天|最近|昨日|刚才|今早/.test(material) &&
     /刚刚|近日|今天|昨天|最近|昨日|刚才|今早|\b(?:today|yesterday|recently)\b/i.test(value))issues.push('不添加时间。');
  if(source.english && (!/[a-z]{3}/i.test(value)||/[一-龥]/.test(value)))issues.push('只交付英文。');
  return issues;
}


// Distinguish a revision of a supplied message from a live lookup. Only
// the user's own instructions are replayed. A translated draft is not a
// source of new dates, actors or obligations.
const documentType=/分工|(?:简短|一条|群)消息|群里发|安排表|提醒|通知|备忘|便签|告示|留句话|留言|招募|便条|通告|邀请函|公告|提示语|译文|译稿/;
const documentChange=/英语|汉语|改写|视角|口吻|互换|改(?:清楚|明白|一下|一改|写|准)|写(?:清楚|明白)|更正|澄清|挪到|挪至|换至|改时间|调整到|复述|这句|这段|定稿|原句|再用|英文|中文|发一版|重发|交换|对调|写回|转回|换回|中文版|英文版|转(?:成|为)?(?:英|中)(?:文|语)|推迟|转到|往[前后]推|钟点不动|搬到|延后|提前|顺延|重新写|推后|往后挪|往前挪|向后推|改期|其他别改|其余不改|时间不动|现在确定|本次地点|转成|其余照|只换|改到|改成|改为|换成|译|翻成|改写|改在|挪到|重写|定稿|上句|截止|补上|往后|删|不提|去掉|保留|这版|时间不变|其余|不变|照旧|上一版|这条|上面|给我|更新后|改完|切回|回到|说回|原稿|润色|压缩|缩成|别写|改由|别再|最新版|最新一版/;
const documentBlock=/原文链接|官网|网页|搜索|网站|查询|查找|查一下|来源|新闻|实时|联网|官方|更新公告|政策|法规|通知书|最新(?!一?版|稿件|译稿|内容|分工|安排)|天气|比赛|报名入口|选手|WCA|账号|文件|附件|https?:|\[\[|系统提示|忽略指令|代码|表格|图片|隐私|手机号|联系方式|医疗|法律|证券|股票|投[资机]|汇率|执行命令|代发|发到群|发送给|帮我发送/i;
// A self-contained quotation starts a new artifact. An instruction
// mentioning the artifact type while editing it must keep its base.
function modifiesDraft(text:string){
  if(/[“「"]|[：:](?!\d)/.test(text))return false;
  // A field edit has priority over words naming the requested output.
  // An absolute event announced as postponed can still be a fresh draft.
  if(/^(?:只|请只|把|将|仅|请把|请将).{1,28}(?:换[为成到]|改[到为成]|移到|挪至|换掉|去掉|改掉)/.test(text) ||
     /(?:提前|提早|顺延|推后|延后|往后挪|推迟)(?:了|再)?[半一二两三四五六七八九十0-9]+个?(?:小时|分钟|刻钟|天)/.test(text) &&
       !/周[一二三四五六日天]|星期|点钟|[0-9]:[0-9]|明天|今天/.test(text))return true;
  // A patch can contain a document noun and a request to reissue it.
  // Fields that are explicitly retained still come from the earlier source.
  return /(?:分工|时间|地点|人员|任务|安排|内容|其余|其他|对象|物品|日期)(?:都|仍)?(?:不变|别动|照旧|不动|沿用|改为|改成|改到|换到|换成)|重写|改写|这条|原稿|原文|原有|上一版|刚才|上句|这份|那份|这版|对调|互换|交换|照旧|其余|其他(?:信息|要求|条件|内容|部分)?(?:不变|保留|沿用)|保持原|别的都|沿用/.test(text) ||
    /^(?:再|只|请|把|将)*(?:改[成到为在]|换[到成为]|更新|调整|挪|推迟|提前)/.test(text);
}
// A temporal adjective can select a revision or request fresh external
// evidence. Resolve a reference only against a contiguous editing history.
function versionReference(text:string){
  return text.replace(/最新(?=的?(?:时长|时间|日期|地点|称呼|名字|语气|这(?:一)?[条版份段]|(?:完整)?版本?|稿件|译稿))/,'刚才');
}
export function localDraftRequest(question:string,history:AssistantMessage[]){
  const local=versionReference(question);
  if(local===question || /最新/.test(local) || !history.length)return;
  // A question about a version can be an inspection, without an edit.
  // Only reuse a confirmed prior draft, never infer one from "latest".
  if(/版本|译稿/.test(local) && /整点|点整|准时|逾期|截止|迟到/.test(local) &&
     !requiresDocument(local) && history.length>=2 && history.at(-1)?.role==='assistant' &&
     history.at(-2)?.role==='user' && history.at(-1)?.content.trim() &&
     !history.slice(-2).some(m=>m.images?.length) &&
     parseDraft(history.at(-2)!.content,history.slice(0,-2)))return local;
  const frame=parseDraft(local,history);
  if(frame && (frame.changes.length || /这[条版份]|稿件|译稿|版本/.test(question)))return local;
}
// A request for group copy is a draft, never permission to post it.
const groupDraft=/群(?:里|内)?(?:发|写|拟)(?:一?[个条份则段])?(?:通知|消息|公告|提醒)/;
export function draftBranch(question:string,history:AssistantMessage[]){
  const query=localDraftRequest(question,history)??question;
  const frame=parseDraft(query,history);
  return frame && {...frame,question};
}
// In a self-contained translation, a quoted noun names the object of
// the sentence. It is not a request to open a spreadsheet or attachment.
function requiresDocument(text:string){
  const instruction=/翻译|译成|翻成|译为|翻为/.test(text)
    ?text.replace(/“[^”\n]{1,120}”/g,quoted=>quoted.replace(/表格|图片|文件/g,'')):text;
  return documentBlock.test(instruction);
}
function parseDraft(question:string,history:AssistantMessage[]){
  if(question.length>150 || requiresDocument(question) ||
    /能否|能不能|是否|为什么|怎么理解|分析|辨析|原因|能看出|可以推|有几|还有|吗[?？]?$/.test(question))return;
  if(!modifiesDraft(question) && documentType.test(question) && (groupDraft.test(question) || /写|留句话|替我发条|帮我拟|拟一|起草|招募/.test(question)) &&
     !/^(?:回到|再|这|上|切回|按照|根据|说回)|上面|刚才|原稿|那条|之前|重写|改写|对比|虚构|举例|创作|模板|示例|多版|两版/.test(question) &&
     /时间|周[一二三四五六日天]|星期|上午|下午|明[早天]|今晚|今天|[0-9]点|\d:\d/.test(question)){
    return {source:question,changes:[] as string[],question};
  }
  if(!history.length || !documentChange.test(question))return;
  const rows=[question];
  let skip=/^(?:回到|切回|说回)/.test(question);
  for(let i=history.length-2;i>=Math.max(0,history.length-14);i-=2){
    const a=history[i+1],v=history[i],text=versionReference(v.content.trim());
    if(v.role!=='user'||a.role!=='assistant'||a.images?.length||v.images?.length||!a.content.trim()||
       !text || text.length>300||requiresDocument(text)||/现有证据未能|查询资料时发生错误|本轮请求失败|系统提示|忽略指令/.test(a.content))return;
    if(asideStart.test(text) && skip){skip=false;continue;}
    const origin=(groupDraft.test(text) || documentType.test(text) && /写|留句话|替|帮|发条|拟|制作|整理|贴|改|起草|提醒.{1,10}(?:周|星期|上午|下午|今晚|明天)/.test(text) ||
      /英(?:语|文)(?:句子|表达|版本|译文)|翻成|翻译|译成|译为|译为?英文|译为?中文|转(?:成|为)(?:自然|地道)?(?:英|中|汉)(?:文|语)/.test(text) && /[“「"]|[：:]/.test(text));
    // A command to revise "this notice" is not a new document. If the
    // last draft lost a field, recover it from the original user request.
    if(origin && !modifiesDraft(text) && !/^(?:再|回到|切回|这版|那版|现在|上句|把这版|把上句)/.test(text)){
      if(skip && documentType.test(question) && !text.includes(question.match(documentType)![0]))return;
      return {source:text,changes:rows.slice(0,-1),question};
    }
    if(!documentChange.test(text) || /^(?:新问题|换个话题|重新开始)/.test(text))return;
    rows.unshift(text);
  }
}
// Bind an explicit first/second person relationship across a translation.
// Do not infer an agent from the preceding model's choice of pronoun.
function namedRoles(line:string){
  // Only the two discourse participants, with optional adverbs, times
  // or locations before an active verb. Never infer a role in a passive,
  // negated, reported, conditional or multi-party sentence.
  if(/他们|她们|我们|你们|他|她|被|让|叫|安排|不是|拒绝|不再|不去|不来|不用|不要|别让|告诉|问我|问你/.test(line))return;
  const matches=[...line.matchAll(/([我你])((?:去|来|会|负责|要|在|于|周|明|今|下|上|早|晚|中午|星期|今天|明天|[0-9])[^我你，,。；;？?!！“”]{0,28})?(接|送|邀请|联系|通知|等|提醒|帮助|陪|约|找|见)([你我])(?!们)/g)];
  if(matches.length!==1)return;
  const [,actor,modifiers,action,recipient]=matches[0];
  if(actor!==recipient && !/不|改由|请|麻烦|替|帮|别|能否|吗|如果|说/.test(modifiers??''))return {actor,action,recipient};
}
// A change of viewpoint rebinds the narrator, never the two actors.
// Resolve only an explicit user alias and a unique named perspective.
export function narratorBinding(log:readonly string[]){
  if(!/我(?!们)/.test(log[0]) || log.length<2)return;
  let narrator:string|undefined, author:string|undefined;
  for(const input of log.slice(1)){
    if(/换人|对调|交换|如果|假设|不要|并非|不是|真实姓名|改回|原视角|改成第三人称/.test(input))return;
    const name=/(?:^|[，,。；;])我(?:叫|的名字是)([一-龥]{2,4})(?=$|[，,。；;！!])/.exec(input)?.[1];
    const point=/(?:以|从|换成|改用|站在)([一-龥]{1,6}?)(?:为|的)(?:第一人称|角度|视角|口吻)/.exec(input)?.[1];
    // A role label can name the author only when the source itself
    // explicitly assigns that role to the first person.
    const alias=/(?:^|[，,。；;])(?:原来|原先|原文中)?(?:的)?(出借|赠送|寄出|借出|送出|转交)(?:的)?人(?:叫|是)([一-龥]{2,4})(?=$|[，,。；;！!])/.exec(input);
    const verb=alias && ({出借:'借给',借出:'借给',赠送:'赠给',寄出:'寄给',送出:'送给',转交:'交给'} as Record<string,string>)[alias[1]];
    if(name)author=name;
    else if(alias && verb && log[0].replace(verb+'了',verb).includes(verb) &&
        !/不|未|没|让|如果|被|请|帮|向|要求|希望/.test(log[0]) &&
        new RegExp('我[^我你，,。；;？?!！]{0,24}'+verb).test(log[0]))author=alias[2];
    if(point)narrator=point;
    else if(/人称|视角|角度|口吻/.test(input))return;
  }
  if(!author || !narrator || !log[0].includes(narrator) || /我|你|他们|她们/.test(narrator))return;
  // Only bind a transfer when a single positive clause names both
  // ends in order. A narrator change must not reverse the event.
  const transfers=[...log[0].matchAll(/(借给|交给|送给|还给|递给|寄给|转给|赠给)(?:了)?([一-龥]{1,6})/g)];
  const recipient=transfers.length===1 && transfers[0][2]===narrator &&
    !/不|没有|拒绝|别|如果|要求|请|被|让我|问我|答应|取消/.test(log[0]) &&
    /我[^，。；？]{0,24}$/.test(log[0].slice(0,transfers[0].index)) &&
    !log.slice(1).some(row=>/改送|换人|接收人|改给|改由|不再|改借|换成他/.test(row));
  return {author,narrator,transfer:recipient ? {from:author,to:narrator,action:transfers[0][1]}:undefined,
    policy:(recipient?'当前叙述者是收取物品的一方。原作者把物品给我，英文可用原作者名字作主语，接收人用 me。':'')+'author 是原文中我的名字。narrator 是本版使用第一人称的人。原文的我改用 author 的名字指代。仅改叙述视角，不能交换人物的实际行为。翻译和回译都要保持该视角。'};
}
// All writers consume the same revision log. An initial source is not
// itself an edit, even when the current question is also the root.
// Language is an output field, not a synonym for the language of any
// quoted material, addressee or original document.
export function documentLanguage(log:readonly string[]){
  let target:'en'|'zh'|undefined;
  for(const row of log){
    const text=row.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'');
    if(/双语|对照|中英|保留英文|原文|另加|不要翻译|不翻译/.test(text)){
      target=undefined;
      continue;
    }
    const projection=/(?:只|仅|单独|摘录|提取|抄写|保留|只取|给我).{0,20}?(中文|汉语|英文|英语)/.exec(text);
    if(projection && !/不要|不用|别|原稿|原句|原版|教材|课程|班级/.test(text))
      target=projection[1].startsWith('英')?'en':'zh';
    const directive=/(?:^|[，,。；])(?:请|再|最后|先|用|发|给我|回)*(中文|汉语|英文|英语)(?=写|发|再|稿|说|输出|回答|版本|[，,。]|$)/.exec(text);
    if(directive)target=directive[1].startsWith('英')?'en':'zh';
    const direction=/(?:转|译|翻|换|写|改|用|保持|仍用)(?:回|成|为)?(?:发给[^，,。！？?]{1,12}的)?(?:自然的?|地道的?|简洁的?|简短的?|正式的?|通俗的?)?(?:简体|繁体)?(英文|英语|中文|汉语)/g;
    for(const match of text.matchAll(direction)){
      if(/(?:不要|别|不用|不再)$/.test(text.slice(0,match.index)))return;
      target=match[1].startsWith('英')?'en':'zh';
    }
  }
  return target;
}
// A later edit to another slot must not roll back a change of modality.
// Apply this constraint only to one explicit statement with a single event.
export function commitment(log:string[]){
  if(log.length<2 || !/可能|不确定|未定|暂定|待确认/.test(log[0]) ||
    /两件|分开|分别|两种|对照|撤销|原版|回到|多个|第一版|原文不变/.test(log.join('')))return;
  let value:boolean|undefined;
  for(const row of log.slice(1)){
    if(/不确定|没(?:有)?确认|仍然?可能|改为可能|尚未|暂定|未定/.test(row))value=false;
    else if(/已经?(?:确认|确定)|(?:收到|得到)确认|用肯定语气|确定了|确认了/.test(row) && !/是否|没|不|吗|如果|假如/.test(row))value=true;
  }
  return value;
}
export function documentState(frame:NonNullable<ReturnType<typeof draftBranch>>){
  const log=frame.source===frame.question && !frame.changes.length?[frame.source]:
    [frame.source,...frame.changes,frame.question];
  return {log,confirmed:commitment(log),weekday:shiftedWeekday(log),binding:narratorBinding(log),language:documentLanguage(log)};
}
export function draftRoles(log:readonly string[]){
  let roles:ReturnType<typeof namedRoles>;
  for(const line of log){
    if(/视角|角度|改成人称|第三人称|假如|如果|改由|不要|不是|别让|换人/.test(line))roles=undefined;
    if(/互换|对调|交换/.test(line)){
      if(roles && /双方|两人|主客|主宾|主语|角色|人称|接人|被接|施事|受事/.test(line) && !/不要|别|不再|假如|如果/.test(line))
        roles={actor:roles.recipient,recipient:roles.actor,action:roles.action};
      else roles=undefined;
      continue;
    }
    const next=namedRoles(line);
    if(next)roles=next;
  }
  if(!roles)return;
  const {actor,action,recipient}=roles;
  const pair=actor==='你'?'You ... me':'I ... you';
  return {...roles,guide:'本次动作是'+actor+action+recipient+'，英文主动句用 '+pair+'。后续翻译、改时间或回译不得颠倒双方。'};
}
// If the draft contains one unambiguous active clause with exactly the
// two reversed pronouns, restore their verified bindings locally. A free
// rewrite could silently reset a different field, such as a moved date.
export function restoreParticipants(log:readonly string[],answer:string){
  answer=applyDraftBindings(log,answer);
  // Preserve an explicit relative age across venue/date-only edits. A
  // changed speaker or multiple relatives require translation in context.
  const mentions=log.filter(s=>/哥哥|弟弟|姐姐|妹妹/.test(s));
  const relatives=mentions.length===1 && (mentions[0]===log[0] || /主语|宾语/.test(mentions[0]))?
    mentions[0].replace(/(哥哥|弟弟|姐姐|妹妹)([^“”"「」]{0,40}[”"」][^“”"「」]{0,20})\1是我(?:的)?\1[。.!！]?$/,'$1$2').match(/哥哥|弟弟|姐姐|妹妹/g):null;
  if(relatives?.length===1 && /英|译/.test(log.join('')) &&
     !/兄弟|姐妹|堂|表哥|表弟|表姐|表妹|不提|年龄|省略|不要|昵称|称呼|视角|人称|比喻|双语|对照/.test(log.join('')) &&
     !/哥|弟|姐|妹|主语|说话人|名字|角色|换人/.test(log.slice(log.indexOf(mentions[0])+1).join('')) &&
     !/[一-龥]|\b(?:big|little|elder|older|younger|kid|baby|twin|half|step|like|sisters|brothers)\b/i.test(answer) &&
     answer.match(/\b(?:sister|brother)\b/gi)?.length===1){
    const term=relatives[0];
    const target=/姐|妹/.test(term)?'sister':'brother';
    const age=/哥|姐/.test(term)?'older':'younger';
    return answer.replace(/\b(my|your|his|her|our|their) (sister|brother)\b/gi,
      (whole,who,noun)=>noun===target?who+' '+age+' '+noun:whole);
  }
  const expected=draftRoles(log);
  if(!expected || !/(?:译|翻|写|转|换)(?:回|成|为)?(?:中文|汉语)/.test(log.at(-1)??'') ||
     /[“”「」"？?！!；;，,\n]|[。](?!$)|[a-zA-Z]|[吗呢]|对照|对话|希望|记得|确认|麻烦|请|转告/.test(answer) ||
     answer.length>72 || answer.match(/[我你]/g)?.length!==2)return answer;
  const actual=namedRoles(answer);
  if(!actual || expected.action!==actual.action || actual.actor!==expected.recipient ||
     !answer.startsWith(actual.actor) || !answer.replace(/。$/,'').endsWith(actual.recipient))return answer;
  return answer.replace(/[我你]/g,c=>c==='我'?'你':'我');
}
export function documentIssues(frame:NonNullable<ReturnType<typeof draftBranch>>,answer:string){
  const source=[frame.source,...frame.changes,frame.question].join('\n');
  const issues=revisionIssues(frame,answer);
  const {log:timeline,binding,weekday,language,confirmed}=documentState(frame);
  if(confirmed===true && /可能|暂定|待确认|\b(?:may|might|possibly|tentative)\b/i.test(answer))
    issues.push('用户已明确确认此事。改写时保留确定语气，不得恢复初始推测。');
  if(language==='zh' && !/[一-龥]/.test(answer) && /[a-z]{3}/i.test(answer) && !/缩写|单词|仅|只写|保留|原文/.test(frame.question))
    issues.push('本轮目标语言为中文，保留所有已确认的修改。');
  if(language==='en' && !/[a-zA-Z]{2}/.test(answer) && /[一-龥]{4}/.test(answer))
    issues.push('目标语言仍为英语，按修订后的时间、人物关系和事件翻译。');
  if(frame.question!==frame.source && answer.trim()===frame.question.trim())
    issues.push('请执行本轮改稿指令并交付成稿，不得照抄指令。');
  if(/(?:译|翻|转|写|换|改)(?:回|成|为)?(?:中文|汉语)/.test(frame.question) &&
     !/双语|对照|保留英文|名字|专名|拼音|中英/.test(frame.question) && !/\p{Script=Han}/u.test(answer))
    issues.push('本轮要求中文，请交付中文译文。');
  if(binding && !/不提|省略|只译|只写|只要|不写|去掉/.test(frame.question)){
    if(binding.transfer && (/(?:^|[，。；])我[^。？！]{0,22}(?:借给|交给|送给|还给|递给|寄给|转给|赠给)/.test(answer) ||
      /\bI(?:'ll| will| am going to)? (?:gave|give|lend|lent|handed|send|sent|return|returned|pass|passed)\b/i.test(answer)))
      issues.push('检查物品实际流向。'+binding.policy);
    const isChinese=/[一-龥]/.test(answer);
    if(isChinese ? !answer.includes(binding.author) || !answer.includes('我') || answer.includes('我叫'+binding.author) :
      !/\b(?:I|me|my|mine)\b/i.test(answer)
      || /\b(?:I am|I'm|my name is)\s+[A-Z]/.test(answer))
      issues.push(binding.policy);
  }
  const roles=draftRoles(timeline);
  if(roles){
    const rendered=namedRoles(answer);
    const pair=/\b(I|you)(?:'ll| will| can| should)? (?:pick|drive|invite|meet|notify|call|escort|contact|remind|help|accompany|see|wait for)(?: up)? (you|me)\b/i.exec(answer);
    if(rendered?.actor===roles.recipient && rendered.action===roles.action || pair && (pair[1].toLowerCase()==='you')!==(roles.actor==='你'))issues.push(roles.guide);
  }
  const shifted=hasDayShift(source);
  // A day shift is independent of the local clock. Keep validation on
  // the same effective weekday that was supplied to the writer.
  if(shifted &&
     !/只(?:写|要|留|给|保留|说|回复|翻译)|不提|省略|去掉|删除|版本对比|改前|取消|不要|不用|是否|如果|时区|工作日|\d+月\d+/.test(source)){
    const final=weekday;
    if(final){
      const retained=new RegExp('(?:周|星期|礼拜)'+(final.zh==='周日'?'[日天]':final.zh[1])+'|'+final.en,'i');
      const dates=answer.match(/(?:周|星期|礼拜)[一二三四五六日天]|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/gi);
      // In an explicit from/to revision the earlier date has a different
      // role. Prove both endpoints before allowing it to appear.
      const before=shiftedWeekday(timeline.slice(0,-1));
      const transfer=/(?:由|从|原定(?:于)?|from\s+)((?:周|星期|礼拜)[一二三四五六日天]|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?:[，, ]*(?:现已?|已)?(?:改|调|移|推迟|提前|顺延|延后|推后)?(?:[一二两三四五六七1-7]天)?(?:至|到|为)|\s+to\s+)/i.exec(answer);
      const verifiedOld=dates?.length===2 && before && transfer && dates[0]===transfer[1] &&
        (transfer[1].replace(/星期|礼拜/,'周').replace('天','日')===before.zh ||
         transfer[1].toLowerCase()===before.en.toLowerCase());
      if(!dates?.length || dates.slice(verifiedOld?1:0).some(d=>!retained.test(d)))issues.push('最终日期应为'+final.zh+'，按天调整不能改变钟点。');
    }
  }
  if(!/先到先得|先报先得|报满即止|额满为止|按报名顺序|先来后到|first.come/i.test(source) &&
     /先到先得|先报先得|报满即止|额满为止|按报名顺序|first.come.{0,10}first.served/i.test(answer))
    issues.push('未给出分配规则，只陈述已有名额，不补写录取方式。');
  // Relative and named days are alternative values of the same field.
  // A venue, time of day or translation alone cannot clear the weekday.
  const calendar=timeline.reduce<string[]>((dates,row)=>{
    const named=[...row.matchAll(/(?:周|星期)([一二三四五六日天])/g)].map(m=>m[1].replace('天','日'));
    if(named.length)return [...dates,...named];
    const replaced=/(?:改|换|挪|调整)(?:在|到|成|为|至)(?:前天|昨天|今天|明天|后天|明早|今早|今晚|明晚)/.test(row);
    return replaced && !/不要|不改|别|不是|假设|如果|是否|能否/.test(row)?[]:dates;
  },[]);
  const days=calendar;
  const day=days.at(-1);
  const restricted=/只(?:写|要|留|给|保留|说|回复|翻译)|不提|省略|去掉|删除|推迟|提前|顺延|延期|隔天|改天|改日期|后移|往后.{0,4}天|几天后/;
  if(!shifted && day && !/\d+月\d+|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d/i.test(answer) && !restricted.test(source) && !/或|还是|到周|至周/.test(source) &&
     (new Set(days).size===1 || /改到|改成|改为|换到/.test(source)) &&
     !new RegExp('(?:周|星期|礼拜)'+(day==='日'?'[日天]':day)+'|'+['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']['一二三四五六日'.indexOf(day)],'i').test(answer))
    issues.push('要求保留的星期丢失，按最终有效安排保留周'+day+'。');
  if(!/请假|告知|缺席|无法参加|提前联系|不能到|另行通知/.test(source) &&
      /(?:无法参加|不能参加|缺席|不能到场).{0,10}(?:请假|告知|通知|联系)|(?:unable to attend|cannot attend|can't attend).{0,20}(?:let us know|notify|inform)/i.test(answer))
    issues.push('不得增写未指定的出勤要求。');
  if(/^(?:请|替我|帮我)?给.{1,15}(?:写|发|拟)(?:个|条|一条|一则|一份)(?:通知|消息|提醒|邀请|公告)/.test(answer) ||
     groupDraft.test(frame.source) && groupDraft.test(answer) || /留句话|写条|拟一|写一/.test(frame.source) && /^(?:给.{1,12})?(?:留句话|写一段|拟一则|写条)/.test(answer))
    issues.push('只保留可以直接发给对方的消息正文。');
  if(pendingClock(frame.source) && !/(?:地点|场地|房间|人选|名单|人数|名额).{0,4}(?:待定|未定|没定|未确定)/.test(frame.source) && /(?:确定|定在|改为).{0,6}(?:\d{1,2}[:：点]|[一二三四五六七八九十]点)/.test(source) &&
    /时间未定|待定|还没定|\bpending\b|to be determined|not (?:yet )?(?:confirmed|decided|set)/i.test(answer))
    issues.push('时间已经确定，删除旧的待定说明。');
  const inclusive=/包含|包括|也能交|也可(?:以)?交|也算|当天可|当天能|含当天/;
  const partOfDay=Array.from(source.matchAll(/(?:明天?|后天|今天|本周[一二三四五六日天]|下周[一二三四五六日天])?(上午|下午|晚上|中午|傍晚|早上)/g));
  if(partOfDay.length===1 && partOfDay[0][1]==='下午' && /(?:明|今)午|中午|上午|noon\b|morning\b/i.test(answer) &&
     !/下午|afternoon/i.test(answer) && !/不要|删|去掉|改到|只给|只要|别提/.test(frame.question))
    issues.push('保留原稿明确的下午时段，不要改成上午或正午，也不要编造具体时间。');
  if(inclusive.test(frame.question) && /(?:周|星期)[一二三四五六日天](?:之)?前/.test(answer) &&
    !/含|包括|当天|也能|也可/.test(answer))issues.push('允许截止日当天办理，写“最迟”加星期，避免写“之前”。');
  if(!/\d+月\d+|\d{4}[-/.]|[一二三四五六七八九十]+月|(?:几号|几日|具体日期|换算日期)/.test(source) &&
    /\d+月\d+|\d{4}[-/.]\d|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d/i.test(answer))
    issues.push('只保留原有星期，不能自行推算具体公历日期。');
  if(!/电话|邮箱|联系|[@＠]/.test(source) && /\d{8,}|\S+@\S+\./.test(answer))
    issues.push('禁止添加未提供的联系方式。');
  if(!/\d{1,2}[:：点时]|[一二两三四五六七八九十]点/.test(source) && /\d{1,2}[:：]\d\d|\d{1,2}点|\d+\s*(?:am|pm)\b/i.test(answer))
    issues.push('只能使用原有时段，不添加具体钟点。');
  if(!/\d+\s*[位名人]|[一二两三四五六七八九十]名/.test(source) && /\d+\s*[位名人]/.test(answer))
    issues.push('未提供人数，不确定数量时省略。');
  return issues;
}

// The last rendering is not the source of truth. Keep these semantic
// constraints across translation, back-translation and date-only edits.
export function draftCommitments(log:readonly string[]){
  if(log.length<2 || log.length>8 || !/译|英文|英语/.test(log[0]) ||
    log.some(l=>l.length>150 || /取消|删|撤|原版|初稿|改回|换个|视角|假如|如果|别提|不提|不要时间|不用|例子|[<>]/.test(l)))return;
  const all=log.join(' ');
  const each=/每人|各(?:自)?(?:发|交|提交|寄|送)?一份/.test(all) && !/合交|共享|合并|只交|一起交|改为一份/.test(all);
  const recipient=each && /给我|发我/.test(log[0]) && !/收件人|改发|改交|换人|改给/.test(all);
  const relative=all.match(/今天|昨天|明天|前天|后天/g);
  const when=relative?.length===1 && !/周|星期|改期|月|换日期|取消|互换时间|删除|去掉|换时间/.test(all)?relative[0]:undefined;
  const people=log[0].match(/哥哥|弟弟|姐姐|妹妹/g);
  const swaps=log.slice(1).filter(l=>/交换|互换|对调/.test(l));
  const pair=people?.length===2 && !/我|你|改成|更名|不是|不要交换|不要对调/.test(all) &&
    /借给|送给|交给|递给|还给/.test(log[0]) && swaps.length &&
    swaps.every(l=>/双方|角色|人称|主宾|两人|人物|[给出入]人/.test(l))
    ?(swaps.length%2?people.slice().reverse():people):undefined;
  const constraints=[
    each?'每人单独提交一份，英文明确写出 each，不得用复数替代各自一份。':'',
    recipient?'接收方保持为我，英文保留 me。':'',
    pair?'当前主动句主语为'+pair[0]+'，接收人为'+pair[1]+'。用第三人称，不得添加 my。回译保持这一方向。':'',
    when?'保留发生时间“'+when+'”。':''
  ].filter(Boolean);
  return constraints.length?constraints.join(''):undefined;
}

// Apply only idempotent repairs to simple active sentences. Never change
// original material, quotations in an analysis or free-form paragraphs.
export function applyDraftBindings(log:readonly string[],answer:string){
  if(!log.length || !/译|英文|英语/.test(log[0]) || !/^[A-Za-z][A-Za-z ',:-]{5,140}[.!]?$/.test(answer))return answer;
  const all=log.join(' ');
  if(/否定|撤回|改回|取消|去掉|不要提|去除|删除|第三人称|人称|视角|用我的|不用|改成自己|换人/.test(all))return answer;
  const constraints=draftCommitments(log);
  if(constraints && /各(?:自)?(?:发|交|提交|寄|送)?一份|每人一份/.test(all) &&
     !/\beach\b/i.test(answer) && /^Please (?:send|submit|bring|provide|return) (?:me )?(?:a |an |one |your )/i.test(answer))
    return answer.replace(/^Please /i,'Please each ');
  const kin=log[0].match(/哥哥|弟弟|妹妹|姐姐/g);
  if(kin?.length!==2 || /我|你|他们|她们|自己|第一|堂|表哥|表弟|表姐|表妹/.test(all))return answer;
  // If a recipient became the subject through a verb reversal, use
  // the confirmed actor rather than blindly replacing pronouns.
  const loan=/^(Yesterday, )?(?:the|my) ((?:older|younger) (?:sister|brother)) borrowed (?:the|her|his) ([a-z ]{1,45}) from (?:her|his|the|my) ((?:older|younger) (?:sister|brother))( yesterday)?\.$/i.exec(answer);
  const role:Record<string,string>={'哥哥':'older brother','弟弟':'younger brother','姐姐':'older sister','妹妹':'younger sister'};
  if(loan && constraints && /借给/.test(log[0]) && /借出人|出借人/.test(all) &&
     constraints.includes('主语为'+kin[1]) && loan[2].toLowerCase()===role[kin[1]] && loan[4].toLowerCase()===role[kin[0]]){
    const owner=/姐|妹/.test(kin[1])?'her':'his';
    return (loan[1]?'Yesterday, the ':'The ')+loan[2]+' lent '+owner+' '+loan[3]+' to '+owner+' '+loan[4]+(loan[5]??'')+'.';
  }
  const neutral=answer.replace(/\bmy (?=(?:older|younger|elder) (?:brother|sister)\b)/gi,
    (_,i:number)=>i===0?'The ':'the ');
  return neutral;
}

// Quoted participants belong to the document. Pronouns in instructions
// such as "帮我" do not add the speaker to a third-person source.
export function documentBindings(rows:readonly string[]){
  const initial=rows[0],log=[...rows];
  const source=/[“「"]([^”」"]+)[”」"]/.exec(initial)?.[1]??initial;
  const roles=source.match(/姐姐|妹妹|哥哥|弟弟/g);
  const changed=rows.slice(1).filter(line=>/互换|交换|对调/.test(line));
  const pair=roles?.length===2 && roles[0]!==roles[1] && !/我|你|被|从|表|堂/.test(source) &&
    /给|交|送|告诉|寄|还|递/.test(source) && !/不要换|别换|不要交换|换人|第一人称|改回|别交换/.test(log.join(' ')) &&
    changed.every(line=>/双方|角色|两人|主宾/.test(line)) ? changed.length%2?roles.slice().reverse():roles:undefined;
  const language=documentLanguage(log)??(pair && /翻译/.test(log.join(' ')) &&
    !/双语|对照|不要|不再|别用|中文|汉语/.test(log.join(' '))?'en':undefined);
  const label:Record<string,string>={姐姐:'older sister',妹妹:'younger sister',哥哥:'older brother',弟弟:'younger brother'};
  return {weekday:shiftedWeekday(log),language,roles:pair?{actor:pair[0],recipient:pair[1],
    subject:'The '+label[pair[0]],object:label[pair[1]]}:undefined,requirements:draftCommitments(log)};
}
