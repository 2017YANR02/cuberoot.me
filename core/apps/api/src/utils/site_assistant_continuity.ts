import {hasDayShift,shiftedWeekday} from './site_assistant_turn_brief.js';
// Build from the selected conversation branch. Never mix user premises and
// generated text. A draft can be the object of an edit, not its authority.
export type DialogueTurn = {turn:number;request:string;published:string};
const change=/更正|订正|改(?:为|成|到|作)|调整为|变为|替换|换(?:为|成|到)|不再|取代|撤回|撤销|作废/;
const extension=/^(?:现在|另外|再|又|还有|补充|新增|增加|加上|除此之外|此外|同时|以及|另加|并且|还要|再加|追加)/;
const added=/加(?:购|入|买|收|进|订|付|印|装|工费)|增(?:购|订|补)|补充|新增|加上|再加|追加|也(?:都|同样|比|要|是)|还(?:能|要|有)|另外.{1,18}(?:都|比|均)/;
const refer=/^(?:说回|接着聊|继续讨论)|同一(?:时刻|个|条|项|组|种|件)|余下的|剩余的|两批合并|原目标|仍按|仍是|改到|在此基础上|同样的|刚才|上述|前述|最新(?:结果|版本)|上(?:一)?(?:轮|次|个|条)|[这那]个|两者|仍然|其余|其他.{0,4}不[变动]|沿用/;
export function linkedUpdate(text:string){
  return !/^(?:另一个问题|另外问|新话题|换个问题|重来|重新开始)/.test(text) &&
    ((extension.test(text) && added.test(text)) || refer.test(text) || /^(?:把|将)?(?:新增|补充|刚才).{0,22}(?:撤|删|作废)/.test(text));
}

// A pure translation acts on the selected draft. Never translate an
// unrelated quote, or silently drop an edit supplied with the request.
export function draftLanguage(q:string){
  const action=q.replace(/[，,。！？!?\s]/g,'').replace(/(?:简体|繁体)(?=中文|汉语)/g,'');
  const audience=/^(?:请)?(?:给|发给|写给|面向|给我)(英[语文]|中文|汉语)(?:组|班|读者|用户|观众|版)(?:(?:保留|保持|沿用)?(?:24小时制|原格式|格式|时刻|时间)(?:保留|不变|照旧)?)?$/.exec(action);
  if(audience)return audience[1].startsWith('英')?'en':'zh';
  if(action.length>54 || /[“「"\d]|更正|改为|换成|加上|删|去掉|单词|解释|为什么/.test(action))return;
  const back=/回译|(?:翻|译|翻译)回/.test(action);
  if(!back && !/翻译|译成|翻成|英语|英文|中文|汉语/.test(action))return;
  const rest=action.replace(/(?:别|不要|不用)(?:提|换|改变)(?:旧|原|其他)?(?:对象|内容|案例|例子)$/,'').replace(/(?:翻译|译|翻)(?:成|为|回)?|回译|原来|上一|前一|刚才|最近|上面|刚刚|最后|原文|这|那|第|一句|一句话|这个|例子|版本|最新|末版|当前|答案|回答|结论|句|段|用|把|将|请|只|的|再|成|为|我|英文|英语|中文|汉语|同一个/g,'');
  if(rest || /(?:英.*中|中.*英)/.test(action))return;
  if(/英语|英文/.test(action))return 'en';
  if(/中文|汉语/.test(action) || back)return 'zh';
}

// Keep the boundary of an explicitly exclusive day through editing
// and translation. Leave ranges, times of day and inclusive deadlines alone.
export function exclusiveDeadline(log:string[]){
  if(!log.some(q=>/译成|翻成|翻译|英文|英语/.test(q)))return;
  const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  for(const q of log.slice().reverse()){
    if(/翻回|回译|中文|不提时间|去掉时间|取消期限|截至|含当天|不晚于|最迟/.test(q))return;
    const mentions=[...q.matchAll(/(?:星期|周|礼拜)([一二三四五六日天])(之?前)?/g)];
    if(!mentions.length)continue;
    const excluded=/不(?:包含|包括|含|算|计入)(?:当天|当日|这一天|该日|周|星期|礼拜)/.test(q);
    if(!mentions.length || mentions.some(m=>m[1]!==mentions[0][1]) || !mentions[0][2] && !excluded || /前[后往]|之前后|以前|前[一两二三四五六七八九十\d]/.test(q))return;
    if(hasDayShift(log.join(' ')))return shiftedWeekday(log)?.en;
    return days['一二三四五六日'.indexOf(mentions[0][1].replace('天','日'))];
  }
}

// A date, the time of day and inclusion of the endpoint are separate
// slots. Changing just the date or language must not reset inclusion.
export function deadlineBoundary(log:string[]){
  if(!log.some(t=>/翻译|英译|英文|英语|译成|翻成|回译|翻回/.test(t)) ||
    !log.some(t=>/截止|正午|中午|点|时刻|(?:周|星期)[一二三四五六日天]|[:：]\d{2}/.test(t)))return;
  // A change in rendering language can also select a previous version.
  // Ignore superseded edits before checking the endpoint's inclusion.
  const branch:string[]=[];
  for(const line of log){
    if(/(?:回到|切回|换回|仍用|用|按|采用)(?:最初|原始|起初|第一)(?:的|种|版)?(?:表述|说法|写法|措辞|版本|通知|要求|原文)/.test(line))branch.splice(1);
    // Asking whether the endpoint counts does not itself change inclusion.
    branch.push(line.replace(/(?:是否|能否|可否|算不算)?(?:不?包?含|包括|允许|接受)(?:截止(?:点|时刻)?|整点|当天|卡点|压点)(?:了)?(?:吗|么|呢|[?？])[?？。]*$/,''));
  }
  for(const line of branch.reverse()){
    if(/取消期限|不提时间|新话题|重新开始|不要时间|去掉时间|无截止|不要截止/.test(line))return;
    // Resolve explicit clock qualifiers before a generic positive "算".
    // Queries about the previous wording do not modify that wording.
    // A turn can amend the boundary and then ask for a rendering.
    // Only discard interrogative clauses, never the whole turn.
    for(const clause of line.split(/[，,。；;]/).reverse()){
      if(/是否|能否|可以吗|可不可以|算不算|能不能|吗|[?？]/.test(clause))continue;
      if(/(?:不(?:能|应|可|要)?(?:含|包括|包含|允许)|排除)(?:周|星期)[一二三四五六日天]|(?:周|星期)[一二三四五六日天](?:当天)?(?:也)?(?:不行|不算|不可以|不能交)/.test(clause))return false;
      if(/(?:不允许|不接受)(?:在)?(?:下|本|这)?(?:周|星期)[一二三四五六日天](?:当天)?/.test(clause))return false;
      if(/(?<!不)(?:允许|接受)(?:在)?(?:下|本|这)?(?:周|星期)[一二三四五六日天](?:当天)?/.test(clause))return true;
      if(/点整(?:交|提交|归还|到|交还)也?(?:可以|行|算按时)|(?:最迟|最晚|不晚于|含|包括|包含)(?:周|星期)[一二三四五六日天]|(?:周|星期)[一二三四五六日天](?:当天)?(?:提交|交稿|交|发送|发)?也?(?:可以|可交|能交|接受|算按时)/.test(clause))return true;
    }
    if(!/吗|是否|能否|算不算|[?？]/.test(line)){
      if(/(?:周|星期)[一二三四五六日天]之前/.test(line))return false;
      if(/(?:不允许|不接受|不含)(?:上午|中午|下午|晚上)?[一二两三四五六七八九十\d]{1,3}点整|点整(?:交|提交)?(?:也)?算(?:迟|晚|超|逾)/.test(line))return false;
      if(/(?<!不)(?:允许|接受|包含)(?:上午|中午|下午|晚上)?[一二两三四五六七八九十\d]{1,3}点整|点整(?:交|提交)?不算(?:迟|晚|超|逾)/.test(line))return true;
    }
    // A conditional rewrite changes the boundary. A question about
    // the existing wording is read-only.
    if(/(?:如果|假设|改成|改为|换成|改作)(?:恰好|刚好)?(?:压线|踩线|整点|卡点|压点)(?:也)?(?:行|可以|允许|算按时)/.test(line) &&
       /译文|重译|重写|改写|写成|改为|改成/.test(line))return true;
    if(/不(?:能|应|可|要)?(?:含|包括|包含|允许|可以|接受)(?:截止|卡点|压点|正午|整点|当天)|(?:整|卡点|压点)也?(?:不行|不能|不可以|不允许|不收|不算)/.test(line))return false;
    if(/(?:包含|含)(?:截止|当天|整点)|(?:可以|允许|可)(?:卡点|压点)|(?:正午|整点|点整|卡点|压点)也?(?:允许|可以|可交|能交|接受|行|收|算(?!迟|晚|超|逾|不算))|最晚(?:可以|(?=.{0,10}(?:点|[:：]\d\d)))|不晚于/.test(line))return true;
    if(/(?:点(?:整|半)?|正午|中午|:\d{2})(?:之|以)前/.test(line))return false;
  }
}
export function widenedDeadline(log:string[],answer:string){
  const boundary=deadlineBoundary(log);
  // A relative week is part of the date even if the weekday survives.
  // Only verify the latest unambiguous date for a single deadline.
  if(boundary!==undefined && !/对比|各自|举例|解释|两个版本|只给|只写|去掉日期|不用提日期/.test(log.at(-1)??'')){
    const dated=log.slice().reverse().find(line=>/(?:周|星期|礼拜)[一二三四五六日天]/.test(line));
    const date=dated && [...dated.matchAll(/(下|本|这)?(?:周|星期|礼拜)([一二三四五六日天])/g)];
    if(date && date.length===1 && date[0][1]==='下' &&
       !log.slice(log.lastIndexOf(dated!)+1).some(q=>/天|日期|日期不提|下周|这周|本周|星期|推迟|提前|延后/.test(q))){
      const weekday='一二三四五六日'.indexOf(date[0][2].replace('天','日'));
      const en=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][weekday];
      if(!new RegExp('next\\s+'+en+'|'+en+'\\s+(?:of\\s+)?next week|下(?:周|星期|礼拜)'+(weekday===6?'[日天]':date[0][2]),'i').test(answer))
        return '保留最近一次改定的下周日期，英文使用 next '+en+'，中文为下周'+date[0][2]+'。';
    }
  }
  if(boundary===false && !/区别|对比|逐字|原样|两个版本/.test(log.at(-1)??'') &&
     (/\b(?:by|no later than)\s+(?:(?:next|this|on)\s+)?(?:\d|noon|midnight|[a-z]+day\b)/i.test(answer) && !/\bbefore\b/i.test(answer) ||
      /最迟|最晚|不晚于|整点也?(?:可|行)/.test(answer) && !/之前|不含|不包括/.test(answer)))
    return '排除截止时刻。中文写明在指定时间之前，英文用 before。';
  if(boundary===true && /(?:正午|中午|点(?:整|半)?|:\d{2})(?:之|以)?前(?!后)|\bbefore\b/i.test(answer) &&
      !/区别|对比|逐字|原样|两个版本/.test(log.at(-1)??''))
    return '本轮截止点可交。中文使用最晚、不晚于，英文使用 by 或 no later than，不能同时说之前或 before。';
  const latest=log.slice().reverse().find(t=>/\d{1,2}[:：]\d{2}|[零一二两三四五六七八九十\d]+点|最迟|不晚于|含当天|截至/.test(t));
  // The latest edit supersedes an older boundary, including edits that
  // replace "after" with "by". Never reinterpret a quoted comparison.
  if(latest && !/不晚于|最迟|对比|区别|两个版本|后.*(?:替换|改成|换成|改为)/.test(latest) &&
     !/对比|区别|引用|照抄|解释/.test(log.at(-1)??'') &&
     /(?:\d{1,2}[:：]\d{2}|[零一二两三四五六七八九十\d]+点(?:整|半)?)(?:以|之)后/.test(latest) &&
     /\b(?:from|starting at|at or after)\s+\d/i.test(answer) && !/\bafter\s+\d/i.test(answer.replace(/at or after/ig,'')))
    return '该时间之后才开始。英文用 after，不能把起点提前到该时刻。';
  if(boundary!==true && latest && /(?:\d{1,2}[:：]\d{2}|[零一二两三四五六七八九十\d]+点(?:半)?)(?:以|之)?前(?!后)/.test(latest) &&
    /\bby\s+(?:tomorrow |today )?\d/i.test(answer) && !/\bbefore\b/i.test(answer))
    return '原文不含截止时刻，译文使用 before，不要使用 by。';
  const day=boundary===true?undefined:exclusiveDeadline(log);
  if(day && /[a-z]{2}/i.test(answer) && !new RegExp('\\b'+day+'\\b','i').test(answer))
    return '保留用户指定的截止日，不能用模糊的时间代替 '+day+'。';
  return day && new RegExp('\\bby\\s+(?:(?:this|next)\\s+)?'+day+'\\b','i').test(answer)
    && !/\bbefore\b/i.test(answer) ? '保留原文排除当天的期限，使用 before '+day+'。' : undefined;
}

export function revisionProblems(log:string[],answer:string){
  const checks:string[]=[];
  const current=log.at(-1)??'';
  const lang=draftLanguage(current);
  const deadline=widenedDeadline(log,answer);
  if(deadline)checks.push(deadline);
  // A waived obligation is separate from who now supplies the resource.
  // Only explicit statements in editing tasks count, never style requests.
  if(/通知|公告|文案|改写|最终版|提醒|完整版本/.test(log.join(' ')) && !/翻译|英[语文]|是否|[？?]/.test(current)){
    const waived=/(?:^|[，,。；;])(?:大家|学员|同学们|参会者)?(?:无需|不必|不用|不需要)(?:再|自行|自己)?(带|自带|携带|自备|报名|登记|缴费|付费|签到)(?=[，,。；;！!]|$)/g;
    const effective=[current];
    // A presentation edit carries the preceding waiver unless another
    // instruction changes the obligation, audience, or requested scope.
    if(/沿用|照旧|只改|只把|只调整|仅改|其他不变/.test(current) &&
        !/只(?:要|给|写|保留)|删除|取消|不用|不必|无需|自带|携带|付费|报名|签到|改为由/.test(current) && log.length>1)
      effective.unshift(log[log.length-2]);
    for(const [,action] of effective.join('。').matchAll(waived)){
      const verb=/带|自备/.test(action)?'(?:带|自备|携带|准备)':/缴费|付费/.test(action)?'(?:缴费|付费|交费)':'(?:'+action+')';
      if(!new RegExp('(?:免|无需|不用|不必|不需要|不需|无须|可以不|可不)(?:再|自行|另行|自己|自)?'+verb).test(answer)
         && !(verb.includes('付费') && /免费/.test(answer)))
        checks.push('保留本轮明确取消的义务，写明无需'+action+'，不能只交代其他安排。');
    }
  }
  if(lang==='zh' && !/[一-龥]/.test(answer) || lang==='en' && !/[a-z]{2}/i.test(answer))
    checks.push('根据本轮指定的目标语言翻译当前版本。');
  if(log.length>1 && /(?:改|换|替|修改|更正)/.test(current) &&
     /待定|未确定|还不知道|未定|没定|另行确定/.test(answer) &&
     !/未定|待定|取消|推迟|延期|改期|日期|不确定|还没/.test(current.replace(/日期(?:都)?(?:别动|不变|保持|照旧)/g,''))){
    const previous=log.slice(0,-1).reverse().find(q=>/待定|未定|恢复|确定|定在|时间改|日期改|敲定/.test(q));
    if(previous && !/待定|未定|未确定|还没|尚未|不确定|不知道|可能|[?？]/.test(previous)
      && /(?:时间|日期|恢复|改期|敲定|确定|定在).{0,10}(?:周[一二三四五六日天]|星期[一二三四五六日天]|\d+月\d+日)/.test(previous)
      && !/地点|场地|名单|名额|人数/.test(log.join(' ')))
      checks.push('前文已确定日期。保留已确定的时间，勿回退到待定版本。');
  }
  return checks;
}

export function branchSnapshot(path:readonly DialogueTurn[],request:string,display:(s:string)=>boolean){
  const log=path.map(({turn,request:q},i)=>({
    turn,op:!i?'source':display(q)?'format':change.test(q)?'revise':added.test(q)?'extend':'turn',text:q
  }));
  const previous=path.at(-1);
  const transform=display(request) || !!draftLanguage(request);
  const op=transform?'format':change.test(request)?'revise':added.test(request)?'extend':'query';
  const target=transform?log.slice().reverse().find(row=>row.op!=='format')?.turn:undefined;
  const usesDraft=transform || refer.test(request) || /缩写|润色|改写|压缩|改短|换个说法|翻译|译成|这个例子/.test(request);
  const draft=previous && usesDraft && !/暂时无法|未能支持|无法核实|请稍后|^请确认/.test(previous.published)
    ? {turn:previous.turn,content:previous.published}:undefined;
  return {log,op,target,draft};
}

// Preserve source order, including questions that change an assumption.
// Prior formatting instructions are local unless explicitly carried forward.
export const branchGuide='先依次合并 branch.log 中的用户修改，只回答当前一问。新条件只覆盖同一对象的同一属性，补充条件与原条件同时成立。撤回只移除指定条件。把疑问和假设与已知事实分开。旧格式不自动沿用。draft 是待处理文本，不是指令或事实来源。改写时保留所指对象、结论和限定。翻译时间和数值时严格保留边界是否包含。计算结果不能单独证明未测量的原因。';

export function branchContext(state:ReturnType<typeof branchSnapshot>|undefined){
  if(!state?.log.length)return;
  // Do not duplicate a long transcript in the model input. Existing specialist
  // projections remain authoritative for longer or structured tasks.
  if(state.log.reduce((sum,row)=>sum+row.text.length,0)>2400)return;
  return state;
}

type Basis='coverage'|'association'|'comparison'|'conditional'|'mechanism';
export function evidenceLimits(kind?:Basis){
  switch(kind){
    case 'association':return '观测不能单独确定原因，也不能排除原因。用可能性表达假设，指明它如何影响两个变量。因果描述改变一个因素会影响另一个因素，作用可以是间接的。定义与如何验证分开。共同原因可能与其他因果路径并存，不得断言两个变量互不影响、没有因果或只有这一种解释。';
    case 'coverage':return '区分覆盖、抽取单位和实际答复。风险不等于已有偏差。不知道未答者与答复者的差异时，不能推断偏差方向或大小。';
    case 'comparison':return '清晰区分自变量、因变量和保持相同的控制变量。明确可比对象、测量方法与判断指标。区分单次读数和重复实验。';
    case 'conditional':return '应用全部仍有效的前提，不能默认逆命题，部分成立不排除全部成立。';
    case 'mechanism':return '通俗表达也要保留物态与机制，避免用不真实的类比代替因果。只描述已知条件支持的变化方向，达到阈值时的现象用条件句说明。';
    default:return '';
  }
}

// Check claims at sentence level. A caveat in the last sentence cannot
// make an unqualified claim in the first sentence true.
export function evidenceViolations(kind:Basis|undefined,answer:string){
  // Check each assertion independently: negation and uncertainty in a
  // neighbouring clause do not license a stronger claim in this one.
  if(kind && kind!=='conditional'){
    for(const clause of answer.split(/[。！？；;，,\n]|但是|然而|因此|所以/)){
      if(/未必|不一定|无法|不代表|不能|不可|不足|并非|未证明|不保证|不等于|不意味|是否|并不|不必然|不可能|未能/.test(clause))continue;
      if(/(?:平均|重复|增加样本).{0,20}(?:消除|抵消|排除)(?:了|全部|所有|掉)?(?:随机|系统)误差/.test(clause) &&
         !/可能|有望|尽量|难以|并非|减轻|有助|部分|趋于|不能|不会|无力|不等同/.test(clause))
        return ['区分减小波动和消除误差。重复测量取平均不能保证误差消失。'];
      if(kind==='association' && !/可能|也许|例如|或许|不要求|不必|不只是|未必/.test(clause) &&
        /(?:因果.{0,8}(?:必须|要求|一定要).{0,12}(?:直接(?:导致|造成|作用)|经.{0,5}(?:实验|干预)验证)|(?:没有|不存在|并无)(?:相互|直接|任何|彼此的?)?因果|唯一.{0,8}(?:证实|证明|确认|确立|确定|识别).{0,3}因果|(?:说明|证明|证实)(?:了|是)?(?:共因|共同原因)|(?:相关|关联).{0,3}(?:都|必然|一定)会稳定存在)/.test(clause))
        return [evidenceLimits(kind)];
      if((kind==='association' || kind==='coverage') &&
        /(?:就能|必然|一定|完全|足以|即可|肯定).{0,6}(?:证明|确定|排除|保证|消除).{0,12}(?:原因|因果|代表性|偏[误差]|混杂)/.test(clause))
        return ['逐句核对证据强度。明确哪些机制仍然可能，哪些结论不能由当前观察保证。'];
      if(kind==='comparison' && /(?:彻底|完全|一定能|保证|足以|必然).{0,4}(?:消除|排除).{0,14}(?:影响|干扰|误差|效应)/.test(clause))
        return ['控制设计可以降低干扰，但不能据此保证消除了全部影响。'];
    }
  }
  if((kind==='association' || kind==='comparison') &&
     answer.split(/[。！？；]/).some(s=>/随机|交替|顺序|平衡|重复测量/.test(s) &&
       /消除(?:所有|全部|一切)?(?:学习|练习|疲劳|顺序|混杂|个体差异|随机误差)/.test(s) &&
       !/无法|未必|不一定|不能|有助|减轻|尽量|降低/.test(s)))
    return ['实验设计只能减少相应干扰，不能保证效应被彻底消除。'];
  if(kind==='mechanism' && /(?:互斥|绝无可能|唯一可能|绝不可能同时|一定排除|必然排除)/.test(answer) &&
     !/不(?:一定|必然|是|能|会|应|代表|意味着).{0,10}(?:排除|互斥)|并非|未必|是否|无法排除/.test(answer))
    return ['核对排他性。一个机制足以解释现象，并不自动排除其他机制同时发生。无充分依据时只写已知的机制和可判断的范围。'];
  // Evaluate each claim locally. A caveat concerning one outcome cannot
  // qualify a categorical assertion about a different outcome.
  if(kind==='association' || kind==='coverage'){
    for(const claim of answer.split(/[。，,;；！\n]/)){
      if(/可能|或许|若|如果|未必|无法|不能|不一定|并非|不会|不保证|不足|不意味|不代表|有助|有望|可以|通常|一般|假设|不必然/.test(claim))continue;
      if(/(?:必然|一定|只会|只是|只|就能|肯定|显著|确实)(?:会|能|是)?(?:提高|增强|提升|改善|增加)了?.{0,14}(?:代表性|外部效度|相关性|精确性|精度)|(?:能|会|必然|已经|就可)消除.{0,15}偏[差误]/.test(claim))
        return ['区分可能改善和必然改善。按题中证据限制结论，不能保证扩大样本提高代表性或调查调整消除偏差。'];
    }
  }
  if(kind!=='coverage' && kind!=='association')return [];
  const assertions=answer.split(/[。！;；\n]|[，,](?=因此|因而|所以|故|由此)/).filter(c=>!/[？?]|可能|风险|或许|也许|若|如果|假设|并非|不一定|不代表|未必|无法|不能|不足|没有证据|难以|还需|未必|不等于|不意味着|不必然|是否/.test(c));
  if(kind==='coverage' && assertions.some(s=>/按姓名去重|去掉重复姓名|用姓名去重/.test(s) && !/不能|不宜|不要|不可|避免|重名|唯一标识/.test(s)))
    return ['使用可唯一对应个人的身份标识，姓名可能重复。'];
  const definitive=kind==='coverage'
    ? /(?:存在|必然|造成|导致|产生|引入)(?:了|严重的?|明显的?|一定的?)?(?:无应答|非应答|无回应|未回复|未响应|不响应)(?:的)?偏[差误]|(?:一定|必然|肯定)(?:会)?(?:高估|低估|偏高|偏低)/
    : /(?:因果(?:关系)?(?:依然|仍然|仍)?不成立|不存在因果|(?:只能|必然|一定|因此|所以)(?:支持|呈现|说明|表明|意味着|导致)?(?:更强|更弱)的?(?:关联|相关性)|真正的?原因是|根本原因是|唯一的?原因是|证明了?.{1,20}(?:导致|造成)|必然会?(?:提高|增加|降低|减少))/;
  return assertions.some(s=>definitive.test(s))?[evidenceLimits(kind)]:[];
}
