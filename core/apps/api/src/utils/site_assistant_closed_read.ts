// A projection owns a turn only when it can account for the complete request.
// Its proof, rather than the previous answer, is the input to deep verification.
import {currentClock} from './site_assistant_revision_state.js';

const blocked=/链接|打开|查找|搜索|网站|实际数据|统计局|提供依据|网址|文献|流程图|引用|原文|附件|翻译|英文|代码|列出|逐|详细|只给|只要数字|字以内|举例|反例|至少|换个问题|新话题|另一个|[<>{}]/;

export function restrictedSample(rows:readonly string[]){
  if(!rows.length || rows.length>6 || rows.some(r=>r.length>90 || blocked.test(r)))return;
  const [root,...rest]=rows;
  const q=rows.at(-1)!;
  // Restrict the sample frame only when both the inclusion criterion and
  // the broader population are explicit. Do not infer the sign of bias.
  const subset=/^(?:只|仅)(?:访问|调查|采访|询问)([^，。和与或、]{2,16}(?:用户|学生|居民|顾客|会员|的人))(?:来|以)(?:调查|了解|推测)(?:所有|全体)/.exec(root);
  if(!rest.length && subset && /代表性|抽样偏差|选择偏差/.test(q) &&
     !/如何|怎么|方案|改进|随机|分层|高估|低估|多少|计算|同时|为什么|多大|举例|是否存在其他/.test(q))
    return {state:{selection:subset[1],unknown:'未被访问者的看法'},
      value:'只访问'+subset[1]+'，其他群体没有入样机会。如果两者看法不同，样本就不能代表总体。仅凭抽样方式不能确定偏差方向。'};
  if(!/抽样|调查|问卷|征集|投票|访问|采访/.test(root) ||
     !/全体|整个|所有|全校|全班|全市|全村|总体|全社区|全公司/.test(root) ||
     !/(?:仅|只)(?:仅)?在(?!全国|全校|全市|全体|所有|各|网上|线上|平台|网络|每|不同|周|早|晚|[0-9])[^，,。和或与、]{1,18}(?:进行|发|调查|征集|收集|访问|询问|投票|采访)/.test(root) ||
     /分层|随机|普查|每人|误差值|置信|样本量计算|百分之|%|[a-z]/i.test(rows.join('')) ||
     !/[?？吗呢]$/.test(q) || /如何|怎么|哪些|方案|多少|改进|建议|分别|另外|实际比例|计算|具体|怎么办|同时|请给/.test(q))return;
  if(/以及|同时|多个|两个|除此|如何|什么原因|但也|还能|降低多少|高估还是低估|还是高估/.test(q))return;
  if(rest.some(r=>!/样本|问卷|抽样|增加|翻倍|高估|低估|偏高|偏低|偏差/.test(r) ||
     /改为|换成|改用|扩大范围|假定|证实|已知|改在|每个|其他地点/.test(r)))return;
  // The sampling frame can be a population (volunteers, members,
  // subscribers) rather than a place. Do not invent a physical venue.
  const cohort=/(?:仅|只)(?:仅)?在([^，。！？,]{1,25}(?:的人|者|学生|学员|成员|会员|用户|同学|顾客|居民))(?:中|里|当中|之间)/.exec(root)?.[1];
  if(cohort && !rest.length && /代表|靠谱|可靠|可信|合理|合适/.test(q))
    return {state:{selection:cohort,unknown:'其他人群的意见'},
      value:'不能保证有代表性。只调查'+cohort+'会遗漏其他人，他们的看法可能不同，因而存在选择偏差。'};
  const limitation='只在一个地点招募，接触不到这个地点的人可能被遗漏，不能保证样本代表总体。';
  const state={selection:'单一地点',observed:'招募范围',unknown:'实际入样概率、未覆盖者的比例和偏好'};
  if(/高估|低估|偏高|偏低/.test(q) && /肯定|一定|必定|必然|确定|断定/.test(q))
    return {state,value:'不能确定偏差方向。'+limitation+'还需要知道不同群体的参与情况，以及未覆盖群体与受访者在所测指标上的差异。'};
  if(/高估|低估|偏高|偏低/.test(q))return;
  if(rest.length && /问卷|样本量|份数/.test(q) && /增|多|翻|收到|收回|扩大|加大|加到/.test(q))
    return {state,value:'仅增加同一渠道的样本量不能排除覆盖偏差。'+limitation};
  if(!rest.length && /代表|靠谱|可靠|可信|合理|合适/.test(q))
    return {state,value:limitation+'仅凭地点也不能断言受访者的特征。'};
}

// Replay scope-preserving edits on the user-authored text. Keep the original
// verb, modifiers and objects; do not regenerate unaffected fields.
export function noticeRevision(rows:readonly string[]){
  if(rows.length<2 || rows.length>7 || rows.some(r=>r.length>100 || blocked.test(r) ||
      /别写|撤|取消|先不|删除|去掉|原版|改回|压缩|改写|风格|语气|更正式|字数|加上|额外|另外|能否|还是|两个|分开|迟到|写成|提醒我|[?？]/.test(r)))return;
  const [source,...edits]=rows;
  const match=/^(?:请|麻烦|帮忙|帮我|请帮我)?(?:写|拟)(?:一)?(?:句|条|则)?(?:集合|群)?通知[，,：:](.+)$/.exec(source);
  if(!match || !/集合|见面|开会|上课/.test(match[1]))return;
  const clockEdits=edits.filter(edit=>/^时间/.test(edit));
  const clock=currentClock({source,changes:clockEdits.slice(0,-1),question:clockEdits.at(-1)??source});
  if(!clock)return;
  const time=/(?:早上|晚上|上午|下午|傍晚|晚间)?(?:[零一二两三四五六七八九十]{1,3}|\d{1,2})(?:点(?:半|[零一二两三四五六七八九十]{1,3}分?)?|:\d\d)/;
  if(!time.test(match[1]))return;
  let value=match[1].replace(time,clock);
  for(const edit of edits){
    const [clause,...parts]=edit.replace(/[。！]$/,'').split(/[，,。]/);
    if(parts.some(s=>!(/^(?:完整)?(?:写|发|给)(?:出来|我|出)(?:最终|最新)?(?:版|通知)?$/.test(s) || /^(?:其[他余]|别的)(?:都|内容)?(?:不变|别变|不动|照旧)$/.test(s) ||
       /^(?:请|再|请再)?(?:给我|发我|给出|发|重发|更新|照原来的|照旧)(?:一下|新版|通知|再|发|一遍|完整|最后的|文字)*$/.test(s))))return;
    const change=clause.replace(/^(?:再|如果)?(?:把|将)?/,'');
    if(/^时间(?:改到|改为|调整为|换成|挪到)/.test(change) && time.test(change) &&
       /^(?:时间)(?:改到|改为|调整为|换成|挪到)$/.test(change.replace(time,'')))continue;
    const place=/^(?:地点|集合点|位置|场地)(?:改到|改为|调整为|换成|挪到)([一-龥]{1,12})$/.exec(change);
    const replacement=/^(?:[一-龥]{1,6}从)?([一-龥]{1,8})(?:换成|改成|改为|替换成)([一-龥]{1,10})$/.exec(change);
    const old=place?/(?:在|到)([一-龥]{1,12}?)(?:集合|见面|开会|上课)/.exec(value)?.[1]:replacement?.[1];
    const next=place?.[1]??replacement?.[2];
    if(!old || !next || /延期|另行|改天|取消|再加|另外/.test(next) || value.split(old).length!==2 || /时间|上午|下午|晚上|周|星期|礼拜|点半/.test(old))return;
    value=value.replace(old,next);
  }
  return {state:{clock,edits},value};
}

// Match a conserved transfer only when both account identifiers, the
// direction and the units are explicit. Do not infer a debit from row order.
export function conservedTransfer(rows:readonly string[]){
  if(rows.length!==1 || rows[0].length>120)return;
  const clauses=rows[0].normalize('NFKC').replace(/\s/g,'').split(/[,;。]/);
  if(clauses.length!==4 || !/^(?:两[班组队人家边]|现在|这时|现在哪边|现在两[班组队人家边])?(?:谁|哪[班组队人家边])?(?:的[一-龥]{1,3})?(?:更)?多(?:呢)?\?$/.test(clauses[3]))return;
  const stock=/^([甲乙丙丁A-Z])([班队组店家]?)(?:原有|现有|已有|有)(\d{1,6})([本张套件个盒袋枚支])([一-龥]{0,3})$/;
  const a=stock.exec(clauses[0]),b=stock.exec(clauses[1]);
  if(!a || !b || a[1]===b[1] || a[2]!==b[2] || a[4]!==b[4] || a[5] && b[5] && a[5]!==b[5])return;
  const move=/^(?:把|将|从)?([甲乙丙丁A-Z])([班队组店家]?)(?:的|拿出|转出|运出|运)?(\d{1,6})([本张套件个盒袋枚支])(?:送给|给|到|转给|交给|运到)([甲乙丙丁A-Z])([班队组店家]?)$/.exec(clauses[2]);
  if(!move || move[4]!==a[4] || move[2] && move[2]!==a[2] || move[6] && move[6]!==a[2])return;
  const from=move[1],to=move[5],amount=+move[3];
  const before={[a[1]]:+a[3],[b[1]]:+b[3]};
  if(from===to || !Object.hasOwn(before,from) || !Object.hasOwn(before,to) || before[from]<amount)return;
  const after={[from]:before[from]-amount,[to]:before[to]+amount};
  const delta=after[a[1]]-after[b[1]],unit=a[4];
  const statement=delta===0?'两边一样多，各有'+after[from]+unit:
    (delta>0?a[1]:b[1])+a[2]+'多'+Math.abs(delta)+unit;
  return {state:{before,from,to,amount,after},value:statement+'。'};
}

// Provenance is a property of data collection, independent of where it
// was published. Only bind a shared dataset when the source says so.
export function sharedCollection(rows:readonly string[]){
  if(!rows.length || rows.length>6 || rows.some(r=>r.length>78 ||
    /[{}<>\d]|链接|搜索|上网|原文|资料|表格|代码|格式|翻译|英文|举例|只答|改为|改成|换成|重新开始|样本量|各自|分别|不同问卷/.test(r)))return;
  const [root]=rows, q=rows.at(-1)!;
  if(!/(?:引|引用|转发|报道|采用|转载|发布|转述)(?:自|的|了)?同一(?:份|项|次|组)(?:问卷|调查|数据|研究)/.test(root) ||
      !/独立|同源|几份/.test(root))return;
  if(rows.length===1 && /独立/.test(q) && /两|多|不同/.test(q) && !/能否合并|比较|设计|可信度|多少人/.test(q)){
    return {state:{collections:1},value:'不能算作多份独立调查。多个渠道引用的是同一批原始数据，只有一个调查来源。'};
  }
  if(rows.length>1 && /最早|起初|最初|原来/.test(q) && /代表|得出|推断|说明/.test(q) &&
    /整个|全体|总体|全市|全省|全国|所有/.test(q) &&
    !/样本|抽样|随机|人群|覆盖|访问了|普查|受访|调查了|测量|计算/.test(root+q) &&
    rows.slice(1,-1).every(s=>/发卷|抽样|调查|引用|转发|转载|发布|报道|稿子/.test(s)))
    return {state:{collections:1,coverage:'未知'},value:'仅凭原来的报道不能推断整个群体。发布渠道没有交代抽样范围和入样方式，无法确认样本是否有代表性。'};
}

// Balance the order, not the outcome. A within-subject experiment must
// keep the participant constant, including across a method follow-up.
export function crossoverDesign(rows:readonly string[]){
  if(rows.length<2 || rows.length>6 || rows.some(r=>r.length>88 || blocked.test(r) ||
     /(?:换|不同|多个)(?:人|选手|参与者)|分组|多种|至少|比较方案|时间表|统计检验|取消|不考虑|英文|表格|具体|[0-9]/.test(r)))return;
  const prior=rows.at(-2)!, q=rows.at(-1)!;
  if(!/同一(?:位|名|个)?(?:人|选手|参与者|受试者)/.test(prior) ||
     !/先.{1,18}再|固定顺序|顺序固定/.test(prior) ||
     !/两(?:种|个|项|套)/.test(q) || !/怎么|如何|怎样/.test(q) ||
     !/顺序|先后/.test(q) || !/减轻|减少|减小|降低|控制/.test(q))return;
  return {state:{conditions:2,sameSubject:true},value:'让同一人分多轮交替使用两种条件。一半轮次先 A 后 B，另一半先 B 后 A，随机决定各轮采用哪种顺序。保持每次练习量和休息间隔一致。这样能减轻热身和疲劳的影响，仍不能保证排除所有干扰。'};
}
