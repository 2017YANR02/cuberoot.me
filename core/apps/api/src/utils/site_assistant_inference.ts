import {assertedPart,taskFrame} from './site_assistant_task_frame.js';
// Represent the operation independently of the subject of the question.
// Do not transfer a conclusion from a draft into the premises of the next turn.
export type Inquiry = 'coverage' | 'association' | 'comparison' | 'conditional' | 'mechanism';

// A concept named inside a premise is not necessarily the subject of
// a lookup. Require both a supplied premise and an inference operation.
// Live, dated and sourced questions retain their normal evidence route.
// Distinguish a logical implication about an observation from a lookup.
// Never suppress a request to establish whether the observation occurred.
export function reasoningOnly(text:string){
  return text.length<=360 && /(?:推[出断]|证明|断定|意味着|说明|能否判断)/.test(text) &&
    /反例|举例|反过来|仅凭|仅根据|能否推出|必然|充分条件|必要条件/.test(text) &&
    !/实测|来源|引用|数据|记录|事实核对|哪[里天]|查询|搜索|查[找下一看]|核实|检索|官网|预报|最新|当地|实时|新闻|天气|明天|https?:|[0-9]{4}年/.test(text);
}
export function hypotheticalInference(text:string){
  if(reasoningOnly(text))return true;
  if(text.length>640 || /今天|昨天|明天|现在|下周|这周|周末|本月|今年|实时|当地|预报|气象|最新|新闻|https?:|实测|最近|查询|查[下找看一]|联网|核实|检索|来源|官网|实际数据|几度|多少|概率|\d{4}年/.test(text))return false;
  return /假[如设定]|如果|设想|例子|举例|越.{1,28}越/.test(text) &&
    /因果|相关性|混杂|共同原因|影响.{0,8}(?:两[者边项]|双方|变量)|推[断出]|能否说明|因果链|作用路径/.test(text);
}

export function inquiryOf(text: string): Inquiry | undefined {
  if(/越.{1,28}越/.test(text) && /(?:能|可|据此|是否).{0,5}(?:推断|推论|认定|归因)/.test(text) &&
     !/预测|哪一个|是多少|具体数值|大小关系|几倍|几成/.test(text))return 'association';
  // An observation followed by a causal claim is a reasoning task even
  // when no dataset or experiment was named.
  if(/(?:引起|导致|造成|促成|让|使得|影响|归因|因果)/.test(text) &&
     /[?？]|能否|能说明|能证明|能说|是否/.test(text) &&
     /越.{1,28}越|[长短高低早晚多少快慢好差].{0,20}(?:更|也|的.{1,8})[一-龥]{0,8}[长短高低早晚多少快慢好差]/.test(text) &&
     !/怎么|如何|实验设计|设计实验|为什么/.test(text))return 'association';
  // A supplied group, observation and target population define a sampling
  // task even when the user never calls it a survey.
  if(/(?:代表|反映|推及|推广到|推断).{0,8}(?:所有|全体|全[校市厂班]|全部|每[个人位])/.test(text) &&
     /只|仅|评分|意见|评价|打.{0,4}分|统计|记录|样本|反馈/.test(text))return 'coverage';
  if(/(?:所有|每个|每位|凡|一切).{1,26}(?:都|均|一律)|^[^，。！？?]{1,26}(?:全都|一律|无一例外)/.test(text) &&
     /能否|一定|推[出断]|认定|断定|排除|必然|据此/.test(text) && !/抽样|随机|问卷|样本|调查/.test(text))return 'conditional';
  if(/(?:发现|观测|观察|数据显示|记录显示)/.test(text) &&
     /越.{1,24}越|更.{1,20}更/.test(text) && /能说|证明|导致|造成|因为|因果|说明/.test(text))return 'association';
  if(/随机|抽取|抽样/.test(text) && /机会|入选|入样|抽中/.test(text) &&
     /每(?:户|人|位)|住户|居民|参与者|受访者|家庭|单位|成员/.test(text))return 'coverage';
  // Identify the sampling unit independently of the survey vocabulary.
  if(/随机|抽中|抽取|等概率/.test(text) && /全体|全[市校班]|所有|每个|每位/.test(text) &&
     /记录|订单|小票|收据|流水|名单|账号|名册/.test(text) && /抽|挑|选|代表|公平|偏/.test(text))return 'coverage';
  if(/同一/.test(text) && /读数?|测|称|量取/.test(text) &&
     /重复|[几一二三四五六七八九十百0-9][次遍]/.test(text) && /样本|等于|相当于|误差/.test(text))return 'comparison';
  if(/(?:只问|只找|只访问|只访谈|仅问|只调查|只统计|仅调查).{1,38}(?:代表|推及|推断|外推)/.test(text))return 'coverage';
  if (/接受调查|问卷|抽样|抽查|采访|受访|投票|取样|走访|访谈|民调|调查|随机抽/.test(text) &&
      /总体|代表|所有|全体|全[校市班体部]|支持率|推[断广]|偏[差向]|随机|比例|入样|抽中/.test(text)) return 'coverage';
  // Two measured variables and an attribution question form an
  // observational task even without the word "causation".
  if(/观察|记录|发现|数据|统计显示/.test(text) && /[更较越][多少高低快慢长短早晚]|频率|次数/.test(text) &&
     /(?:断定|认定|说明|证明|推出|能说|可以说).{0,28}(?:让|使|导致|带来|因为|原因)/.test(text))return 'association';
  if (/因果|归因|共同原因|混杂|相关性|造成|导致|带来|延长|缩短|增加|减少|降低|提高|改善|促使|影响/.test(text) &&
      /说明|证明|据此|推出|认定|意味着|就能|能否|能说|可以说|能知道|能确定|断定|得出|断言/.test(text) &&
      /观察|发现|记录|数据|相关|人群|结果|得分|表现|相比|[更较越高低多少]/.test(text)) return 'association';
  if(/(?:验证|检验).{0,24}(?:是否|有没有|有无).{0,10}(?:效果|有效|影响)/.test(text) && /实验|对照|比较/.test(text))return 'comparison';
  if (/比较|对照|对比|检验|验证|测试|设计|测出|判断/.test(text) &&
      /公平|变量|对照|实验|试验|怎么测|实测|测量|称量|称重/.test(text)) return 'comparison';
  if (/只[有在].{1,38}才|只要.{1,38}(?:就|即[可能])|如果.{1,38}那么|凡是.{1,38}都|充分条件|必要条件/.test(text)) return 'conditional';
  if(/点光源|发散光|手电筒/.test(text) && /投影|影子|阴影/.test(text) && /变化|大小|变[大小]|如何|怎样/.test(text))return 'mechanism';
  if (/一定|更凉|更热|更烫/.test(text) && /温度|传热|导热/.test(text)) return 'mechanism';
  if (/(?:从哪来|从哪里来|哪儿来|来自哪里|来自哪儿|从哪[里儿]?来的?|来源于什么|怎么产生|如何形成|怎么形成)/.test(text) && /光线|光斑|声音|影子|液滴|水珠|水滴|凝出|结露|雾气|结霜|露水|气泡|电荷|热量/.test(text))return 'mechanism';
  if (/为何|为什么|怎么会|怎么回事|什么原理|原因是什么|是怎么形成|解释一下|怎么来的/.test(text)) return 'mechanism';
}

// Carry a change in the requested property across a shared phenomenon.
// A distinct phenomenon must introduce its own conditions.
export function samePhenomenon(root:string,current:string){
  const phase=/凝结|液化|水蒸气|水珠|水滴|结露|冷凝|露点|蒸发/;
  return phase.test(root) && phase.test(current) &&
    /吸热|放热|释放热|热量|物态|气态|液态|现象|变化/.test(current) &&
    !/另一个|换个|假设|求|计算|[0-9]|查询/.test(current);
}

export function inquiryContinuation(text: string) {
  return /原(?:先|题|本|说法|结论)|两者|这(?:个|一|种|些|两|样|回|条|批|次)|那(?:个|样|么|些)|前者|后者|上文|同样|其余|照旧|刚才|其[中他]|另一个|仍然|改成|换成|反过来|举一|例子|反例|换个|延长|缩短|加倍|翻倍/.test(text) ||
    /^(?:若|如果|假如|假定|那|还|只|仅|继续|再|改|换|把|仍|现在|可以|按|给个|在此)/.test(text);
}

type Operation = 'restatement' | 'alternative' | 'scope' | 'design' | 'contrast' | 'explain';
function operation(q:string):Operation {
  if(/描述|转述|表述|改写/.test(q) && /观察|客观|不夸大|不下结论/.test(q))return 'restatement';
  if (/复述|重述|转述|(?:只|仅).{0,5}(?:原始?|最初|那条)(?:的)?观察|中性|客观(?:地)?(?:写|说|描述)/.test(q)) return 'restatement';
  if (/同时解释|共同原因|另一种解释|第三[个种]因素|同时影响|影响(?:这|那)?两(?:者|个变量)|两条(?:因果)?路径|其他解释|替代解释/.test(q)) return 'alternative';
  // Predicting an outcome is not a request to design the experiment.
  if(/(?:如何|怎么|怎样)(?:变|变化|改变)|会发生什么|有何变化|会怎样/.test(q) &&
     !/怎么做|设计|如何做|如何验证|怎么验证|实验步骤|怎样测|怎么测|实验方案/.test(q))return 'explain';
  if (/控制/.test(q) && /怎么|怎样|如何/.test(q) && /比较|衡量|对比/.test(q))return 'design';
  if (/怎么|如何|怎样|设计/.test(q) && /验证|抽取|测量|试验|实验|对照/.test(q)) return 'design';
  if (/^(?:请|那|应该)?(?:怎样|怎么|如何)/.test(q) && /让|使|操作|设计|抽|保证|避免|解决/.test(q))return 'design';
  if (/能否|能不能|可以说|一定|必然|唯一|证明|结论|保证|就能|意味着|能说|推出|能认定|断言|代表/.test(q)) return 'scope';
  if (/设计|怎么做|怎样做|操作|方案|安排|怎么测|如何测|怎么抽/.test(q)) return 'design';
  if (/换|改|如果|假如|条件|相比|若|反过来|还是|仍然|不变|只把/.test(q)) return 'contrast';
  return 'explain';
}

const tasks: Record<Operation,string> = {
  restatement:'保留观察的主语、时间、比较方向与原有量词。只复述观察，不补原因、均值、分组或建议。',
  alternative:'举一个可能因素，说清它可能怎样分别影响两个对象。不能把假说当成已测事实。',
  scope:'判断所给条件是否足够，区分可能和必然。若不够，直接指出缺少的条件。',
  design:'写出可以执行的步骤，只比较可比对象；说明测量量及判断方向。',
  contrast:'沿用未被改动的条件。只分析本轮改动对问题的影响，未指定的条件不得当作已知。',
  explain:'只回答当前问句。区分现象和解释，不为假设编造观测结果。'
};

// Conditions, observations and questions have different lifetimes. A
// reworded rule supersedes a rule, never an independent observation.
// Keep the user's phrasing so that names, negation and units survive.
export function observationsBefore(requests:string[]){
  const facts:string[]=[];
  for(const request of requests.slice(0,-1)){
    let rule=false;
    if(/^(?:假如|假设|如果)?(?:再)?(?:增[加补]|补充|补一|加上?|追加|撤销|取消|撤回|作废).{0,10}(?:条|条件|前提|规则|规定)/.test(request))continue;
    const parts=request.split(/[，,。；;？?]/);
    for(const [index,part] of parts.entries()){
      const value=part.trim();
      if(!value)continue;
      // Replace an observation, not an implication. Track an explicit
      // subject and a binary predicate; unrelated properties survive.
      const revised=/^(?:现在|这次|观察结果|观察|条件)?(?:改成|改为|换成|换为|更正为)([一-龥]{1,9}?)(没(?:有)?|未|不再|已经|仍然|确实|已)([一-龥]{1,6})$/.exec(value);
      if(revised && !/只要|如果|假设|才|一定|规则|前提|是否|吗|呢|能否|谁|如果|而且|或者|还是|同时/.test(value)){
        const [,name,,verb]=revised;
        const key=verb.replace(/了$|着$/,'');
        const prior=facts.filter(f=>f.replace(/^(?:已知|现在|观察到|此前|已确认|目前|这时|发现)/,'')
          .replace(/了$|着$/,'').replace(/^(.*?)(?:没(?:有)?|未|不再|正在|已经|仍然|确实|已|在)(?=[一-龥]+$)/,'$1')===name+key);
        if(key && prior.length===1){
          facts.splice(facts.indexOf(prior[0]),1,name+revised[2]+verb);
          continue;
        }
      }
      const revision=/^(?:改成|换成|改为)((?:[小阿][一-龥]|[甲乙丙丁])(?:没|未|不曾|已经|已)[一-龥]+?)呢?$/.exec(value);
      if(revision && !/都|只要|只有|是否|吗|怎么|谁|哪/.test(value)){
        const subject=revision[1].slice(0,/^[小阿]/.test(revision[1])?2:1);
        for(let i=facts.length-1;i>=0;i--)if(facts[i].startsWith(subject))facts.splice(i,1);
        facts.push(revision[1]);
        continue;
      }
      if(rule && /就|才|都/.test(value)){rule=false;continue;}
      rule=false;
      // A conditional example can replace an earlier observation in a
      // hypothetical branch. Keep it explicitly conditional.
      const scenario=/^(?:假如|如果|若)([一-龥]{1,6}?)(没[有]?|未)([一-龥]{1,9})$/.exec(value);
      if(scenario && parts.slice(index+1).some(t=>/排除|推出|推断|断定/.test(t))){
        const [,entity,,predicate]=scenario;
        const subject=entity.replace(/^(?:这|那)个/,'').replace(/子$/,'');
        for(let i=facts.length-1;i>=0;i--)
          if(subject && facts[i].replace(/^(?:这|那)个/,'').split(/有|没|未|是|不|贴/)[0].endsWith(subject) &&
             predicate.length>=2 && facts[i].endsWith(predicate.slice(-2)))facts.splice(i,1);
        facts.push('假设情境：'+value);
        continue;
      }
      if(/只要|只有|凡是|如果|除非|所有|每一|一律|均可|均为|的[一-龥]{1,8}(?:都|均)/.test(value)){
        rule=!/就|才|都/.test(value);
        continue;
      }
      if(/^(?:请|假设|举|改|换|若|那|按|只|解释|是否|如何)|是否|吗$|怎么|怎样|能否|能不能|推出|一定|是不是|可不可以|会不会|说明什么/.test(value))continue;
      if(/^(?:只要|只有|改为|换成)|[谁哪]|怎么|为何|什么|能推|推断|解释|能否|也许|可能/.test(value))continue;
      const asserted=parts.slice(index+1).some(s=>s.trim()) && !/假如|除非|反过来|针对|这次|还是|继续|规则|前提/.test(value);
      if(asserted || /了|已|没有|没|未|确实|实际|目前|现在|观察到|发现|持有/.test(value))facts.push(value);
    }
  }
  return [...new Set(facts)];
}

type Obligation={projection?:string;guide:string; satisfied:(answer:string)=>boolean};
// Bind the intervention separately from the controls and the readout.
// A request for one control projects a single field of the existing design;
// it must never regenerate a protocol or silently fix the variable under test.
const factors=[
  {label:'初始温度',match:/初温|起始温度|初始温度|起始水温/},
  {label:'光照强度',match:/光强|光照强度|日照强度|光源功率/},
  {label:'暴露时长',match:/时长|时间|多久/},
  {label:'样品材质',match:/材质|材料|物质种类/},
  {label:'厚度',match:/厚度|薄厚/},
  {label:'表面积',match:/面积|尺寸|大小/},
  {label:'环境温度',match:/室温|气温|环境温度/},
  {label:'颜色',match:/颜色|色泽|深浅/},
  {label:'距离',match:/距离|间距/},
  {label:'施力大小',match:/力度|力道|用力大小/},
  {label:'角度',match:/角度|朝向/},
  {label:'湿度',match:/湿度/},
  {label:'风速',match:/风速|风力/},
  {label:'质量',match:/质量|重量/},
];
const asksOneControl=(q:string)=>/(?:只|仅).{0,5}一[个项条种]/.test(q) && /变量|条件|因素|控制/.test(q) &&
  !/每|各|分别|举例|列出所有/.test(q);
// Build a single-factor protocol only when the stimulus, intervention
// and measured response are all determined. Keep restricted designs in
// the reasoning path, including questions about multiple interventions.
export function controlledHeating(requests:string[]){
  const q=requests.at(-1);
  if(!q || inquiryOf(q)!=='comparison' || operation(q)!=='design' ||
     !/温升|升温/.test(q) || !/实验|试验|验证|检验/.test(q) ||
     !/日照|太阳|阳光|光照|光源/.test(requests[0]+q) ||
     /不能|需要用|只|仅|必须|限制|不用|不许|不要|没有|无光|避光|暗处|用时|多久|达到|时间|[0-9]|英文|为什么|分别|多种因素|解释/.test(q) ||
     /只能|必须|限定|热源|加热器|反应|植物|绝热|真空|恒温|禁止/.test(requests.join(' ')))return;
  const varying=factors.filter(f=>f.match.test(q));
  if(varying.length!==1)return;
  const variable=varying[0].label;
  const controls=['样品材质','厚度','表面积','颜色','角度'];
  if(!controls.includes(variable))return;
  const fixed=controls.filter(f=>f!==variable).join('、');
  return '按'+variable+'分组，每组取多个独立样品。只改变'+variable+'，保持'+fixed+'、环境与初始温度相同。'
    +'在同一光源下等距放置，保持光照强度和照射时长一致。用同一方法测量各样品的初温和末温，以末温减初温，比较各组平均温升。平均温升越大，表示在该条件下升温越多。';
}

export function controlProjection(requests:string[]){
  const q=requests.at(-1)!;
  if(requests.length<2 || !asksOneControl(q) || q.length>36 ||
     /怎么|如何|为何|原因|为什么|解释|理由|影响|不必|不用|不要|除了|以外|排除|换|另|自变量|因变量|改变|变化|英文|只给名称|只写名称|除去|[0-9]/.test(q) ||
     factors.some(f=>f.match.test(q)))return;
  const design=requests.at(-2)!;
  if(/验证|调查|研究|实验|对比/.test(design) && /飞行|滑翔|投掷|抛出/.test(design) &&
     /距离|远近|射程/.test(design) && !/高度|固定|限制|英文|不能|无须|不用/.test(design))
    return '各组的释放高度保持一致。';
  if(inquiryOf(design)!=='comparison' || operation(design)!=='design' ||
     /不变|控制|只能|不能|可用|无法|除了|不同起|初温|初始|起始|温差|热源|是否|升温时间/.test(design))return;
  const thermal=/升温|升高的温度|降温|冷却|变凉/.test(design);
  const exposure=/蒸发|晾干|干燥|吸水量|耐磨|磨损/.test(design);
  if(!thermal && !exposure)return;
  const controlled=factors.find(f=>f.label===(thermal?'初始温度':'环境温度') && !f.match.test(design));
  if(!controlled || !thermal && /温度|气温/.test(design) ||
     /温度对|温度的影响|不同温度|起点不同|不同水温|不同室温/.test(design))return;
  return '各组的'+controlled.label+'要保持一致。';
}

// Derive the required evidence before generation. Use the same checks on
// the delivered draft. Presentation edits keep the original semantic goal.
function transitionRequirements(kind:Inquiry,requests:string[],goal:string):Obligation[]{
  if(/只答|仅答|只要结论|只写|不要解释|英文|翻译|仅给|只报/.test(requests.at(-1)!))return [];
  const context=requests.join(' ');
  // A closed qualitative question may be answered directly from the
  // invariant. A multi-part, constrained or quantitative request still
  // needs synthesis. Keep these answers subject to the normal review.
  const closed=goal.length<=46 && !/另一个|同时|以及|分别|补充|理由以外|列出|之外|反例|但是|不能用|具体|还要|原文|还是|[0-9]|怎么|多少|计算|方法|建议|如何|英文|对比/.test(goal) &&
    !/比喻|小朋友|不要用|保留|只给|只列|用词|字以内|几个字|必须|通俗|两句|三句/.test(requests.at(-1)!);
  if(kind==='coverage' && /每[个一]?[区组层]|按[区组层]|分层|各(?:个)?小?区|挨个小?区/.test(context)){
    // A quota controls sample size, not within-stratum selection.
    if((closed || /抽多少.{0,2}(?:应该|应当|应)?(?:参照|依据)/.test(goal) && !/数字|具体|[0-9]|英文|还要|另外|同时/.test(goal)) && /各|每/.test(goal) && /户|居民/.test(context) &&
       /相同机会|等概率|机会(?:一样|相同)/.test(goal) && /参照|依据|按什么/.test(goal) &&
       !/分别计算|不放回次数|固定比例|权重|只说/.test(goal)){
      const unit=/每户|抽.{0,4}户/.test(context)?'户':'人';
      return [{projection:'按各区'+unit+'数占总'+unit+'数的比例分配名额，再在各区内按'+unit+'简单随机抽取，取整时尽量保持相同抽样比例。',
        guide:'明确按目标单位数分配名额，并在各区内随机抽取。',satisfied:a=>/随机/.test(a) && /比例|占比/.test(a)}];
    }
    if(/(?:全部|整[组层]|都|全员).{0,6}(?:拒答|拒访|不回|不答|未回|没回|未作答)/.test(goal) &&
       /代表|保证/.test(goal) && !/补救|怎么做|原因|举例/.test(goal))
      return [{projection:closed && /代表/.test(goal) && /(?:[组区层班厂]|车间|部门|学校|团队|社区|人群).{0,3}(?:全部|全员)|整[层组]/.test(goal) &&
          !/不会|并非|原来|不再|后来|除外|之外|恢复|只有一人|假设没有/.test(goal)
          ?'不能保证。整组无应答，即使入样机会相等，实际回答也缺少这组的意见，不能由此判断偏差的方向。':undefined,
        guide:'区分入样与回答。即使等概率抽取，整层无应答仍不能保证有代表性。不能推断偏差的方向或把缺答说成抽样框遗漏。',
        satisfied:a=>/无应答|不回|没回|未回|拒答|未作答|不答|缺答|应答缺失|无人回应/.test(a) && !/一定偏[高低]/.test(a)}];
    if(/分配|分名额|名额/.test(goal) && /等概率|相同机会|机会相同/.test(goal))
      return [{guide:'同时交代两步，按层内人数比例分名额，并在每层内简单随机抽人。层规模未知时只说明规则。若需要取整则说明近似性。',
        satisfied:a=>/随机|抽签|等可能抽取/.test(a)}];
  }
  if(kind==='mechanism' && /气体|空气|气球/.test(context) && /通气|气孔|开孔|打.{0,3}孔|排气|漏气/.test(goal) &&
     /能否|还能|确定|一定|必然|保证/.test(goal) && !/密封|堵住|堵塞|关闭|堵上|单向|抽气|真空/.test(goal))
    return [{projection:closed && /瓶|容器|罐/.test(context) && /气球|薄膜|气囊/.test(context) && /鼓起|膨胀|变大/.test(context) && /鼓起|膨胀|变大|同样.{0,3}效果|相同.{0,3}效果/.test(goal) &&
          /温水|受热|升温|加热/.test(context) && /通气|排气|开孔|气孔|打.{0,3}孔/.test(goal) && !/冷水|降温|冷却|冰水|抽出|堵住/.test(context) &&
          !/不鼓|不膨胀|永远|无法|不会|不能|完全|封闭|缓慢|迅速|堵塞|方向|水下|浸没|外力|泵|阻力|液面|停止|吹入/.test(context)
          ?'不能保证，因为受热的气体可能从开口逸出，内外压差未必足够大。':undefined,
        guide:'说明开口允许气体进出，可能减小压差。区分可能与必然，不能把通道存在等同于即时平衡。',
      satisfied:a=>/逸出|泄出|流出|排出|排气|外泄|泄压|泄气|流通|进出|交换|流动|外流|跑出/.test(a) && /压[力差强]|气压/.test(a)}];
  return [];
}

function methodRequirements(kind:Inquiry,goal:Operation,root:string,current:string,target?:string):Obligation[]{
  if(target && kind==='mechanism' && /结露|凝结|水珠|凝出|起雾/.test(root) &&
     /更干|更潮湿|湿度(?:变低|变高|降低|升高)/.test(target) &&
     /室温|气温|环境温度/.test(target) && /壁温|壶温|表面温度|杯温|瓶温/.test(target) &&
     /不变|不动|照旧/.test(target) && /更容易|更难|不容易/.test(target) &&
     /小朋友|孩子|小学生|通俗|简单|浅显/.test(current) &&
     !/英文|两句|比喻|字以内|举例|保留|原因以外|为什么|变冷|升温|提高温|加热/.test(target+current) &&
     !(/更干|降低|变低/.test(target) && /更潮湿|升高|变高/.test(target))){
    const lower=/更干|降低|变低/.test(target);
    return [{projection:'温度不变时，空气里的水蒸气'+(lower?'变少了，就更难':'变多了，就更容易')+'在冷的表面凝成小水珠。',
      guide:'水汽是气态的水，遇冷后才凝成液滴，说明湿度变化方向。',
      satisfied:a=>/水汽|水蒸气/.test(a) && /凝|变成/.test(a)}];
  }
  if(target && kind==='mechanism' && /湿度|干燥程度/.test(target) && /降低|提高|增加|减少|变[低高]|变化/.test(target)){
    const lower=/降低|减少|变低/.test(target);
    return [{guide:'说明上轮湿度变化的影响，保留原来的表面温度条件，不重复最初的现象。',
      satisfied:a=>/湿|干|水汽|水蒸气/.test(a) && /更|容易|不易|少|多|难/.test(a) &&
        !/被冻|冻成|结冰/.test(a) && (!/结露|凝结|水珠/.test(root) || (lower?/不易|不容易|更难|越难|难以|少/:/容易|易于|更多|越多/).test(a))}];
  }
  if(kind==='coverage' && /同名|重名|姓名|名字/.test(current) && /合|并|去重|当成|视为/.test(current) && !/翻译|只答|仅答/.test(current))
    return [{guide:'姓名相同不能推定身份相同。先说明不应仅凭姓名合并不同个人，建议按唯一标识核验。',satisfied:a=>/同名|重名|姓名|名字/.test(a) && /编号|标识|ID|证号|学号|号码|身份|核实/.test(a) && !/^(?:可以|应该|应当)[，。且]/.test(a)}];
  if(kind==='comparison'){
    const required:Obligation[]=[];
    if(goal==='design' && !asksOneControl(current) && /飞行|滑翔|飞行距离|试飞/.test(root))
      required.push({guide:'每组独立制作多个样品分别试验，比较各组测量值的平均数。明确控制用材、结构和投放条件中除自变量外的因素。',
        satisfied:a=>/各组|每组|每种/.test(a) && /独立|多[架个份次]|若干|重复/.test(a) && /均值|平均/.test(a)});
    if(asksOneControl(current))
      required.push({guide:'只选一个变量，单独写明如何控制它，不写括号、备选项、其他条件或整个方案。',
        satisfied:a=>!/[、]|另外|此外|以及|[（(].{0,25}(?:例如|比如|或|等)|还要控制/.test(a) &&
          factors.filter(f=>f.match.test(a.split(/因为|以免|避免/)[0])).length<=1});
    if(/称量|称重|称出/.test(current) && /吸水|吸液|增重|失水/.test(root) && !/只报|只给|仅答/.test(current))
      required.push({guide:'前后两次须称同一份样本。先称初重，处理后再称，不能用另取的样本代替初重。',satisfied:a=>/同一|各自|每份|每块/.test(a) && !/另取|再取|另外|另称/.test(a)});
    if(/吸水|吸液/.test(root) && /湿重/.test(current) && /相同|一样|等同|相等/.test(current) && !/干重|初始质量|等重|原重|只给|只答|仅答/.test(root+current))
      required.push({guide:'对每份样品独立计算净变化。湿重相同不代表干重相同，不可把先前建议控制的条件当作本次已知数据。',satisfied:a=>/干重|初始质量|原重|原始质量/.test(a) && !/^(?:可以|能|相同|能证明|一样|是的)[，。！]/.test(a)});
    const protocol=goal==='design' && !/只(?:需|要|给|能|许|限|用|列|说|问|允许|写|有)|仅|一次|单个|无法|不足|条件有限|不能|没有|是否|哪些变量[？?]?$/.test(current);
    if(protocol){
      if(/日照|晒|阳光|太阳|光照|照射/.test(root) && /升温|温升/.test(root) &&
         !/不同光照|改变光照|光照强度的影响|不同日照|照射时间的影响/.test(root))
        required.push({guide:'明确使用同一光源，相同光照强度与受照时长，比较各组平均温升，不以笼统的加热替代原实验光照。',
          satisfied:a=>/光照|照射|阳光|日照|太阳|光源|受光/.test(a)});
      // A valid comparison must specify the common stimulus and baseline,
      // not just a pair of before/after numbers.
      if(/升温|温升|加热/.test(root) && !/不同热源|不同光照|不同日照|初温|起始温度|初始温度|改变光照|加热方式|热源的影响|放热|反应/.test(root))
        required.push({guide:'说明如何给两组相同的外部加热条件，统一起始温度，在相同时间内比较温升。',
          satisfied:a=>/光照|光源|照射|阳光|日照|太阳|加热|热源|辐照/.test(a) &&
            /相同|等距|同样|一致|同一|统一/.test(a) && /同温|初温|初始温度|起始温度/.test(a)});
      const practice=/练法|训练方法|练习方法|指法|手法/.test(root) && /速拧|魔方|F2L|PLL|OLL|打乱|复原|换手/i.test(root);
      if(practice&&/顺序|先后/.test(current)&&!/整套|完整|设计实验/.test(current)){
        required.push({guide:'只回答顺序安排。用配对平衡或随机化降低顺序效应。',satisfied:a=>/随机|对调|轮换|交替|平衡/.test(a)});
      }else if(practice){
        required.push({guide:'两种练法用同一组打乱，等次数交替重复。记录每次用时和错误，比较配对结果。按要求简述即可。',
          satisfied:a=>/相同|同一|同样|配对|一致/.test(a)&&/重复|多轮|多次|多组|各做|各练|每次|每轮/.test(a)&&/用时|时间|错误|失误|正确率|成功率/.test(a)});
      }else required.push({guide:'逐组用多个独立样本重复实验并比较组均值，不虚构样本数量，不由两个水平推断连续单调趋势。',satisfied:a=>/独立|重复|若干|各取多|多[只个块组片份张次]|[二三四五六七八九十2-9]+[只个块片份张]样/.test(a)});
      // Measuring a baseline is distinct from controlling it. Require
      // comparable starts unless initial state is the independent variable.
      if(/升温|降温|冷却|变凉/.test(root) && /快慢|速度|速率|更快|更慢/.test(root) &&
          !/初温|初始温度|起始温度|不同温|温差|温度不同|温度变化对/.test(root))
        required.push({guide:'各组起始温度相同，比较同等时长内的温度变化，或比较达到同一温度的时间。仅记录初温不能消除起点差异。',
          satisfied:a=>/(?:初温|初始温度|起始温度|开始时的温度)[^。；]{0,15}(?:相同|相等|一致|一样|统一)|(?:同一|相同|相等|一致|统一|相同的|同样的)(?:初温|初始温度|起始温度)|同温[度起]/.test(a)});
      if(/干燥|蒸发|变干|晾干/.test(root) && !/改变温|改变湿|温度的影响|湿度的影响|不同温|不同湿/.test(root))
        required.push({guide:'交代温湿度等其他环境条件保持一致。',satisfied:a=>/温湿|温度.*湿度|湿度.*温度|同[样一]?环境|环境.{0,5}(?:相同|一致)/.test(a)});
    }
    if(/融化|熔化|变干|干燥|变凉|降温|升温|蒸发|耐磨|吸水/.test(root) &&
       /哪(?:一|组|种|款)|判断|判定|怎么比|设计|怎样|如何/.test(current) && /快|慢|强|好|效果|耐磨|优劣/.test(current) &&
       !/只.{0,4}指标|原因|为什么|影响|会不会|能否|可以吗|只.{0,4}控制/.test(current))
      required.push({guide:'明确写出可比较的指标和判断方向，用“越…越…”说明哪组表现更好，比较基准相同。',satisfied:a=>/越|较[快慢大小高低短长多少]|[大小高低短长多少]者|更[快慢大小高低短长多少好]|则说明|说明.*快/.test(a)});
    if(/冰|熔化|融化/.test(root) && /保温|融化|熔化/.test(root))
      required.push({guide:'相变时不可用温度变化判定融化量，应在相同时间比较未融化部分的质量。',satisfied:a=>!/温降|温升|温度变化/.test(a) || /不宜|不能|不应|不可靠/.test(a)});
    if(/重复|多次|同一.{0,24}(?:独立|样本)/.test(current))
      required.push({guide:'只说明重复读数是否增加独立样本，不讨论统计效力。',satisfied:a=>!/(?:不能|不会|无法|不可能|不能够|不影响).{0,8}(?:统计效力|检验效能)/.test(a) || /统计效力|检验效能/.test(current)});
    if(protocol && /风速|气流|吹风/.test(root) && /干燥|蒸发|变干|晾干/.test(root) && !/远近|距离/.test(root))
      required.push({guide:'控制位置与距离，样品材质尺寸和初始含水量一致。比较速率时说明单位时间的变化量或达到同一终点的时间。',satisfied:a=>/距离|间距|位置|相距|等距/.test(a) && /时长|时间|计时|用时|每秒|每分钟|等时|单位时|时段/.test(a)});
    required.push({guide:'同一指标用一个方向描述，不混用相反的比较词。',satisfied:a=>!/(?:少|低)[一-龥]{1,3}出更多|多[一-龥]{1,3}出更少/.test(a)});
    return required;
  }
  if(goal!=='design' || /只(?:说|写|要|列)|仅|不做|观察性/.test(current))return [];
  if(kind==='coverage' && /同等|相等|相同|等可能|一样|均等/.test(current))
    return [{guide:'给出可执行的等概率抽取步骤，从覆盖目标群体的完整名单按唯一对象去重后简单随机抽取，不要只分析旧办法。',satisfied:a=>/随机|抽签|等概率抽取/.test(a)}];
  if(kind!=='association' || !/人|顾客|员工|居民|学生|读者/.test(root) || !/对照|试验|实验/.test(current))return [];
  return [
    {guide:'自愿参加，多名独立参与者随机分组。',satisfied:a=>/随机/.test(a) && /重复|多[名位人个]|若干|独立/.test(a)},
    {guide:'两组完成相同任务，统一起点和观察条件，只改变待验证因素。',satisfied:a=>/(?:同[样一等]?|统一|一致).{0,10}(?:任务|起点|时间|时长|项目|流程|基线|商品|条件)|(?:任务|起点|时间|时长|项目|流程|基线|商品|条件).{0,5}(?:相同|一致)/.test(a)},
    {guide:'干预前后分别测量原指标，比较两组变化量，写明判断方向，不预设结果或显著性。',satisfied:a=>/比较|对比|差异|差别/.test(a)}
  ];
}

export function inquiryFrame(requests:string[]) {
  const root=requests[0];
  if (!root) return;
  const initial=inquiryOf(root)??(/(?:怎么|如何|怎样|设计).{0,12}(?:验证|检验|测量|比较).{1,60}(?:影响|关系|有关)/.test(root)?'comparison':undefined);
  if (!initial) return;
  const current=requests.at(-1)!;
  const {target,conditions:context}=taskFrame(requests);
  const goal=operation(target??current);
  // A method question starts a protocol inside an explanation. Keep the
  // original phenomenon as evidence, but use the protocol for obligations.
  // Do not carry a hypothetical intervention into a fresh study design.
  const active=target??current;
  const protocol=initial==='mechanism' &&
    (goal==='design' || asksOneControl(active) || /自变量|因变量|控制变量/.test(active))
    ? [active,...context.slice().reverse()].find(q=>operation(q)==='design' &&
        (inquiryOf(q)==='comparison' || /实验|对照|比较两组/.test(q)))
    : undefined;
  // A change of objective is different from starting a conversation.
  // Keep the population and evidence when moving from a causal question
  // to sample selection, but retire causal obligations for that subtask.
  const sampling=initial==='association' &&
    [...context,active].some(q=>inquiryOf(q)==='coverage' || /(?:拒答|拒访|没回|无应答|偏差方向)/.test(q));
  const kind=sampling && !/因果|共同原因|导致|混杂/.test(active)?'coverage':protocol?'comparison':initial;
  const scope=kind==='mechanism'?withdrawnSource(active):undefined;
  // Ordinary questions in the middle of a thread are not statements of
  // fact. Separate their assumptions from the user's original observation.
  const changes=context.map(assertedPart).filter(q=>/若|假如|如果|改|换|不变|现在|假设|增加|减少|条件|只有|只要|高于|低于|相等/.test(q));
  const guide=tasks[goal]+(kind==='association'?'观察中未排除其他原因，不推测是否实际存在混杂。随机对照只是可选方案，不是推断因果的唯一方法。设计时可将不同参与者随机分组，同一任务、同样条件，只改变待验证因素，独立重复比较目标指标。':
    kind==='coverage'?'区分抽取单位、目标总体和实际回答者；入样机会不等、覆盖不到与拒答是三件事。不能假定未覆盖群体的人数、占比、偏好或偏差大小。只在本轮明确说全部作答的群体内排除拒答。切换抽样方案后，不沿用原方案的作答情况。':
    kind==='comparison'?'同一对象重复测量不能增加独立样本数，也不能消除个体差异，未给结果时只说明潜在干扰。':'');
  // A presentation edit operates on the last semantic turn. Preserve
  // the active independent variable, even across successive rewrites.
  const subject=protocol?root+' '+protocol:root;
  const requirements=methodRequirements(kind,goal,subject,current,target);
  requirements.push(...transitionRequirements(kind,requests,target??current));
  const focus=requirements.map(item=>item.guide);
  if(scope)focus.push(scope.guide);
  if(protocol)focus.push('按新的实验目标重新选择处理条件。前面假设的情景不自动成为实验限制。只说明如何检验，不预设观察结果，也不从温度等单个观察量推断未测量量。');
  if(kind==='mechanism' && /练习|学习|纠错|纠正错误/.test(root))
    focus.push('只解释练习或学习机制。举例中要保留当前技能和目标，不能杜撰固定倍数、统一效果或必然结果。个体差异只说明不能保证相同，不表示必然不同。');
  if(kind==='mechanism' && /凝|水滴|水珠/.test(root) && /封|盖严|盖上/.test(active))
    focus.push('密封容器并未去除外界水汽。说清发生条件，不得保证一定会有冷凝水。');
  if(kind==='mechanism' && /水珠|水滴|水蒸气|凝结|液化|湿度/.test(requests.join(' ')))
    focus.push('表面温度低于露点才有利于结露。减少水汽会降低露点，只表示更难凝结，不推断绝对温差大小，单凭比空气冷不足以断定凝结。发生凝结的是空气中的水蒸气，不是空气整体。区分水蒸气和凝结后产生的液滴。');
  if(target)
    focus.push('只改写 restyle 指定的最近答案，保留 target 的条件、具体对象、变化方向和结果。原始问题仅供理解背景，严禁改回原题答案。');
  if(kind==='mechanism' && !/数值|计算|多少|举例|[0-9]/.test(requests.join(' ')))focus.push('只解释机制，不添加题设没有给出或询问的数值、阈值和测量条件。');
  if(kind==='mechanism' && /通气|气孔|开孔|打.{0,3}孔|排气|漏气/.test(requests.join(' ')) && /气体|气球|气压/.test(root))
    focus.push('气体可通过开口交换，是否鼓起取决于受热膨胀、排气速率及所需压差。通气不等于即时等压，两个方向都不能断言。');
  if(kind==='mechanism' && /接触|摸|触[觉感]|手感|一拿|光脚/.test(root))
    focus.push('若未说明同温或已达热平衡，只在温度相近和接触条件相当的假设下比较传热，不把同处一室推成必然同温。');
  if(kind==='comparison' || kind==='association')focus.push('观察和可能解释分开。条件不一致时，不能断定差异主要归因于哪一项。');
  if(kind==='coverage' && /拒访|拒答|未回应|无应答|不回问卷/.test(active))
    focus.push('区分回应者的构成与估计偏高或偏低。未给出未回应者的意见时方向未知。不得假设拒访原因、擅自替换样本或要求反复联系拒访者。');
  if(kind==='coverage')focus.push('去重时标识必须对应目标单位。同一人可有多笔记录，姓名也可能重复。先识别对象是否有入样机会，再区分入样后有没有回答。全员回复只解决该组无应答，不保证样本量。回复率的分母为抽中者。整组完全缺失时不能单靠加权修复，需要追访或补充采集。');
  if(kind==='association' && /只[问说给写要]/.test(current))
    focus.push('只答本轮所求的操作或量，不复述因果讨论，不附加建议。');
  if(kind==='mechanism')focus.push('把一般趋势和一定发生区分开。未说明平衡时不可断言已经平衡。具体温度未知时用“即使同温”解释触感，不能推断已经同温。问能否确定时，说明未控制的因素即可，不引申绝对判断。不凭观察到的现象排除其他可能的成因。避免对空间分布或时刻作全称判断，未问诊断方法时不扩展。');
  if(kind==='mechanism' && /影子|阴影|投影/.test(root) && /光|灯|手电/.test(root))
    focus.push('区分遮挡物、光源和投影面。近似点光源时投影宽度与光源到屏的距离成正比，与光源到遮挡物的距离成反比。只改变一个距离时核对两者的变化，别加入未问的清晰度。');
  if(kind==='mechanism' && /蒸发|变干|晾|干燥/.test(root) && /饱和|百分之百|100%/.test(active))
    focus.push('在同温饱和条件下说明双向分子交换与净蒸发的区别。');
  if(kind==='mechanism' && /气球|薄膜|气囊/.test(root))focus.push('形变取决于内外压差与弹性阻力，只说明趋势，不承诺形变大小或物体进入其他位置。');
  if(kind==='mechanism' && /热|传导/.test(active))focus.push('传递的是热量，温度相等时无净传热。勿将无净传热说成没有能量交换。');
  if(kind==='mechanism' && /影子|阴影|投影/.test(root))focus.push('遮挡物靠近点光源且屏和光源不动时影子变大。多光源先说明可能性，取决于照明方向、遮挡和投影是否重合。');
  if(kind==='conditional')focus.push('确定每条有效规则对当前观察分别能推出什么，问哪些时逐项答全。反例保留最近一次观察，构造同时满足全部有效前提的情况。');
  if(kind==='association' && goal==='alternative')
    focus.push('共同原因必须先于两个结果，不能由其中一个结果导致。只选一个独立的上游变量，分别写它可能如何影响两者，不把中介变量当成共同原因。');
  if(kind==='association' && goal==='design' && /同一(?:批|组|人)|自身对照/.test(active))focus.push('自身对照时每名参与者都做两种条件，随机或平衡顺序，控制任务难度，比较同一人前后结果。');
  if(kind==='mechanism' && context.length){
    focus.push('本轮改变自变量时，以最近相同实验为参照，从固定量和变化量重新推导方向，先明确结果再解释。题目问是否相反时检查回答中的两个方向。');
  }
  if(kind==='conditional' && /可以|允许|有权|有资格|能[够一-龥]/.test(root))
    focus.push('保留原文的情态词。获准、有资格或有能力完成某动作不等于实际完成。');
  if(kind==='conditional' && /部分|有的|有些/.test(requests.join(' ')))
    focus.push('存在量词只能保证至少一个，不能由有些推出全部，也不能仅凭有些推出必有例外。判断旧结论是否仍能推出时，说明允许例外和实际存在例外之间的差别。');
  if(kind==='conditional')focus.push('先确定有向关系。只有A才B允许由B推出A或由非A推出非B，不能反推。只要A就B以及A类全都B只允许由A推B或由非B推非A。只给必要的这一步，不追加无关推论。勿举假想故障或把可能说成事实。仅有一条单向前提时，反方向不能确定，不能说已经证明逆命题为假。只用当前有效前提。直接用具体事实解释，不用前件、后件、充分或必要等术语，除非用户明确询问术语。');
  if(goal==='alternative')focus.push('第一句用“一个可能的解释是”提出假设。用户要单个解释时，选一个明确变量。不能用“或”并列多个候选。说明它可能如何分别影响观察到的两个量。');
  if(kind==='association' && goal==='design')focus.push('若比较变化量，须在干预前后均测量。随机分组有助于平衡混杂，不保证完全消除。');
  if(kind==='mechanism')focus.push('说明哪些是趋势、哪些是未知。可能发生不表示必然发生。不假定额外特性或具体参数。只问简短结论时给直接依据。');
  if(kind==='comparison' && /测|读|称|量/.test(root) && goal!=='design')
    focus.push('区分实验对象、重复读数与仪器偏移。独立随机误差可通过平均减弱，固定偏移需校准，不声称所有误差都会减小。');
  if(kind==='coverage' && /各[区组层]|每[个一]?[区组层]|按[区组层]|分层/.test(requests.join(' '))){
    focus.push('各层内简单随机抽样时，个体入样概率为该层名额除以该层人数。规模未知时不假定相等或不等。名额按人数比例分配且各层内等概率随机抽人，取整后可能只是近似。');
  }else if(kind==='coverage'){
    focus.push('未提供记录频次分布时不要断言个人概率必然不同，只能说明可能不等。按记录抽样须首先说明记录多者入样机会较大与无记录者遗漏，不能从记录推测使用偏好。去重后仅限有记录者等概率。随机波动与系统偏差不同。若已换用完整名单，以新抽法为准。');
    focus.push('抽样方法只给一个可行例子，不断言是唯一方法，名单内等概率不能外推到名单外。');
    focus.push('抽样地点只能确定谁会经过，不推断经过者的身份、交通方式或目的。区分可能覆盖和实际覆盖，不能同时断言全覆盖和漏选。');
    if(/小票|收据|订单|流水|签到|行程|记录/.test(root))focus.push('若提出去重或随机抽人，要限定为名单内的人，名单外的人仍无入样机会。');
    if(/去重|重名/.test(current))focus.push('若用姓名不能唯一识别，还须建议改用唯一编号。');
    if(/流水|记录|签到|订单/.test(root))focus.push('少量记录仍有机会入样，没有记录才无机会。说明记录越多，越容易抽中。');
    focus.push('覆盖不足是一种设计风险，不等于一定有偏。区分零次、一次、多次记录，不能说有记录的人入样机会为零。去重只解决名单内的重复。解释等概率抽样时只介绍简单随机抽取。');
    if(/订单|票据|行程|次记录|流水|访问量|点击/.test(root) && /顾客|人|买家|客户|乘客|用户/.test(root))
      focus.push('先对应抽取的记录与目标个体。同一个人可产生多条记录，说明这对入样机会的影响。没有调查回复信息时不推测拒答。');
    if(goal==='design')focus.push('抽人要在抽样前对完整名单按个人去重，禁止先抽记录再去重。答具体做法。不放回等概率抽样的入样事件一般不独立。分层时须按各层规模分配名额，保持各层抽样比例相同。');
    if(/全|每/.test(current))focus.push('说明可能漏掉哪类人，不给额外的时段或必然偏差。');
  }
  if(kind==='association'){
    if(goal==='restatement')focus.push('直接复述source描述的两项观察和关系，忽略所有后续猜测和分析，不回答中途提出的问题。');
    const skill=/^会([一-龥]{1,6})的(?:人|学生|居民|员工|同学|孩子)/.exec(root)?.[1];
    if(skill && goal==='alternative')
      focus.push('原观察的第一项严格指掌握了“'+skill+'”这一技能。前半句明确写出一个假设因素如何提供学习这项技能的动机或机会，后半句再说它怎样影响另一指标。');
    focus.push('核对观察指标与提问的结果变量，若不同要指出不能用代理指标代替目标。用原题的变量和量词。能力不等于行为频率。若只需判断能否推出因果，说明还未排除其他解释即可，不要擅自给出例子或建议。');
    if(goal!=='design' && /扩|增加|加.{0,8}家|样本|翻倍/.test(current))focus.push('更多观察可能改善估计精度，不能保证显著性、外推能力或排除混杂。');
    if(goal==='alternative')focus.push('按因果路径逐项核对。时间长短不等于质量、规律或次数。先写可能的因素，再说明它如何影响第一项、如何影响第二项。');
    if(goal==='alternative')focus.push('两边的结果必须与原观察完全相同。若原文说会做某事，解释学习或掌握技能的机会，不用做这件事的频率代替技能。假想原因不排斥其他原因。');

  }
  if(kind==='comparison' && (goal==='design' || /设计|实验方案/.test(current)))
    focus.push('两组各需多个独立样本并比较组均值。不要编造样本数。');
  if(kind==='mechanism' && /吸热|放热|热量|热传递/.test(current))
    focus.push('只问能量方向时只回答方向和发生的过程。不假定相变一定伴随温度或平均动能变化，不引入数值常数。');
  if(kind==='mechanism'){
    const topic=requests.join(' ');
    if(scopeRelations.some(r=>r.member.test(current)) && /不再|没|无|去掉|撤|取消/.test(current))
      focus.push('本轮只取消了某一个条件，不能擅自取消整个类别，其他条件未知。');
    if(/饱和/.test(topic) && /分子|液面|蒸发/.test(topic))
      focus.push('饱和平衡时蒸发和凝结继续进行，速率相等。只解释分子交换，不扩展到题外的扰动。');
    if(/温度|热|冷|烫|凉|触感|升温|降温/.test(topic))
      focus.push('区分物体温度、触感和传热速率。其余条件相同时，先确定热流方向，皮肤得热越快通常感觉越暖，失热越快通常越凉。未给定的初温、时间、材料性质不能推定。区分不同波段的吸收与发射，不由可见外观推断红外性质。');
    if(/液滴|水滴|湿度|蒸发/.test(topic))focus.push('相对湿度未知时不能断言液滴一定蒸发消失。');
    if(/气压|压强|气球|通气|气孔/.test(topic))focus.push('分清瞬时过程和最终平衡，存在交换通道不保证交换速率足够大，不能断言始终等压。');
    if(/声音|声波|振动|听到|传播/.test(topic))focus.push('区分传播与感知，说明传播路径和感知条件，不设固定的感知阈值。');
    if(/仅凭|单凭|足以|就能|肯定|一定/.test(current))
      focus.push('先判断证据够不够。条件被撤去时，只解释原机制为何不足以确定结果，不猜测替代机制成立或反向变化。');
  }
  // A question can contain evidence before its interrogative clause.
  // Retain that evidence, but keep the proposed conclusion out of it.
  const evidence=kind==='association'?assertedPart(root)||root:root;
  const updates=context.map(assertedPart).filter(Boolean);
  if(updates.length && kind==='mechanism')focus.push('background 按时间排列。同一物理量的后一次条件取代之前条件，先确定热量或物质当前传递的方向，不得沿用原方向。');
  return {kind,goal,target,guide:guide+focus.join(''),source:root,subject,evidence,
    projection:requirements.length===1?requirements[0].projection:undefined,
    updates:protocol===current?[]:updates,changes,
    checklist:requirements.length?requirements.map(r=>r.guide):undefined};

}

// Negating one member of a class does not negate the whole class.
// Check the assertion in its own clause, not a negation in another sentence.
const scopeRelations=[
  {member:/日照|晒|阳光|太阳|灯光/,whole:/辐射(?:源|热源)?|光源|热源/},
  {member:/空气|水|金属杆|固体/,whole:/传播介质|任何介质/},
  {member:/传导|辐射|对流/,whole:/任何热交换|任何传热|热量传递/},
  {member:/风扇|风力|吹风/,whole:/空气流动|气流/},
];
// Resolve the scope of a negation before generation. A missing subtype
// cannot establish a universal negative. Bind it to its own clause.
function withdrawnSource(current:string){
  for(const clause of current.split(/[，,。；;？?]/)){
    if(!/没|无|不再|取消|去掉|移走|撤|关掉|不晒|背阴|避光|关闭|切断/.test(clause) ||
       /并非|不是没|不能说|不代表|不等于|不一定/.test(clause))continue;
    const scope=scopeRelations.find(r=>r.member.test(clause) && !r.whole.test(clause));
    if(!scope)continue;
    return {guide:'仅撤去当前条件中的一个来源，不能假定所有同类来源或途径均消失。回答应说明还可能有哪些途径或条件未确定，不以更强的假设替代题设。'};
  }
}
function unsupportedGeneralization(requests:string[],clauses:string[]){
  const current=requests.at(-1)!;
  if(!/没|无|不再|取消|去掉|移走|撤|关掉|不晒|背阴|避光/.test(current))return false;
  return scopeRelations.some(({member,whole})=>member.test(current) && !whole.test(current) &&
    clauses.some(c=>whole.test(c) && /没有|无任何|不存在|完全无|不再有/.test(c) &&
      !/不代表|不等于|并非|未必|不意味|不能|无法|假设|如果|除非|倘若|若|可能/.test(c)));
}

const physicalQuantity=/\d+(?:\.\d+)?\s*(?:毫秒|秒|分贝|赫兹|焦耳|摄氏度|℃|千米|米每秒)/;
// A named reference point already supplied by the user can legitimately
// be expressed in units. Strip just the equivalent, not other quantities.
function addedQuantity(requests:string[],answer:string){
  const source=requests.join(' ');
  if(/冰点/.test(source) && !/盐|溶液|海水|混合物|酒精|高压|低压|真空/.test(source))
    answer=answer.replace(/(?<![\d.负+\-])0(?:\.0+)?\s*(?:摄氏度|℃)/g,'');
  return physicalQuantity.test(answer);
}
function qualitativeOnly(requests:string[]){
  return !/数值|定量|计算|多少|举例|[0-9]|时间差|阈值|至少|温度是|具体|详细|距离是|多远|多久|多长|常数/.test(requests.join(' '));
}

// The carrier gas and the condensing substance have distinct roles.
// Only expand an explicit subject in a generated humidity explanation.
function moistureSubject(requests:string[],answer:string){
  const context=requests.join(' ');
  if(!/湿度|水蒸气|水珠|露点|结露/.test(context) ||
     /液化空气|液氮|低温分离|深冷|空气液化|原文|引用|改错|翻译|逐字|照抄|复述/.test(context) ||
     /[“”「」"'‘’]|并非|不是|而非|误以为|错误地|说法/.test(answer))return answer;
  return answer.replace(/(^|[，。；]|导致|使得|所以|因此|因而|从而|此时|这时)空气(?=(?:更难|更容易|容易|不易|会|开始|就会|越难|越容易|难以)?(?:在[^，。！？、；\s]{1,12}(?:上|表面|外壁|内壁))?(?:凝结|冷凝|结露))/g,'$1空气中的水蒸气');
}

// Only an optional quantitative aside may be dropped from an otherwise
// complete causal explanation. Never remove a premise or user-supplied data.
export function qualitativeExplanation(requests:string[],answer:string){
  answer=moistureSubject(requests,answer);
  if(!qualitativeOnly(requests) || !addedQuantity(requests,answer) ||
      !/为什么|为何|原理|原因/.test(requests.at(-1)!) || /几个|两|三|举|先|分别|条件|比较|同时|还要|并说/.test(requests.at(-1)!))return answer;
  const sentences=answer.trim().split(/(?<=。)/);
  const last=sentences.at(-1)!;
  const main=sentences.slice(0,-1).join('').trim();
  if(main.length<22 || !/因为|由于|导致|从而|使得|因此|就会|所以|于是/.test(main) ||
     !/^(?:例如|比如|举例|一般来说|通常情况下|举个例子|举例来说)/.test(last.trim()) ||
     !physicalQuantity.test(last) || physicalQuantity.test(main))return answer;
  return main;
}

export function inferenceChecks(requests:string[],answer:string,frame=inquiryFrame(requests)) {
  if (!frame) return [];
  const clauses=answer.split(/[，,。！？；\n]/);
  const unsupported=(re:RegExp)=>clauses.some(c=>re.test(c) &&
    !/未必|可能|不一定|不能|无法|未能|不会|并不|不必|不需要|难以|不能排除|未排除|不代表|并非|不等于|不意味着|假设|如果|例如|比如|或许|有可能|可以是|也许|若/.test(c));
  const issues:string[]=[];
  // A channel permits exchange. Without transport rates or an equilibrium
  // assumption, a pressure difference cannot be excluded during the process.
  const supplied=requests.join(' ');
  if(frame.kind==='mechanism' && /通气|开孔|气孔|漏气|气口|排气|小孔/.test(supplied) &&
     !/充分平衡|始终等压|达到平衡|忽略压差|始终相等/.test(supplied) &&
     unsupported(/始终.{0,10}平衡|完全等压|(?:压强|气压).{0,12}(?:保持一致|锁定|相等|平衡)|(?:压差|压力差)(?:完全)?消失|消除.{0,8}压差/))
    issues.push('排气可能减小压差，是否足以平衡还取决于通气速度，不保证内外始终等压。');
  if(frame.kind==='mechanism' && /通气|开孔|气孔|漏气|气口|排气/.test(supplied) &&
     /破坏|失去|不会|不能|停止|不再/.test(answer) && /热胀冷缩|气体膨胀/.test(answer) &&
     !/排出|逸出|压差|流出|泄压|交换|气压|压强/.test(answer))
    issues.push('连通允许气体流出，可能减小压差，不否定热膨胀规律本身。');
  if(frame.kind==='association' && frame.goal==='alternative' &&
     !/可能|或许|比如|例如|假设|一种解释|可以是|也许|假如/.test(answer) &&
     !/只给|只写|只答|仅给|仅写|只说/.test(requests.at(-1)!))
    issues.push('将共同原因及其作用描述为可能的解释，不说成已证实的事实。');
  if(frame.kind==='mechanism' && /黑|白|色泽|颜色/.test(supplied) &&
     !/近红外|光谱|波段/.test(supplied) && unsupported(/近红外/))
    issues.push('删除不可由颜色推断的近红外性质，只陈述典型情况下的趋势。');
  if(frame.kind==='coverage' && /每[个一]?[区组层]|各[区组层]|分层/.test(supplied) &&
     !/(?:规模|总数|人口|人数|大小)(?:各不相同|不同|不等)|分别有/.test(supplied) &&
     !/[0-9]+人.{1,12}[0-9]+人/.test(supplied) &&
     (/^(?:各|每)(?:个)?(?:区|组|层|车间)(?:人口|人数|规模)(?:不同|不等|不一样)[，。]/.test(answer) ||
      !/若|如果|未必|取决于|不一定|不能确定|不能保证|除非|可能/.test(answer) &&
       /不同|不等|不相同|不一样/.test(answer)))
    issues.push('层内等概率随机时用名额除以人数。层规模未知，说明相等和不等各自的条件，不要直接断言。');
  if(requests.length===1 && frame.kind==='association' && frame.goal==='scope' && /(?:更多|较多|频繁|更少|较少)/.test(frame.source) &&
     /更爱|喜欢|兴趣|偏好/.test(frame.source) && !/不等于|不能代表|未必代表|不能直接|代替|指标|反映|不一定|等同|不代表/.test(answer))
    issues.push('区分观察的行为和主观偏好，前者不能直接代表后者。');
  if(frame.kind==='mechanism' && /声波|声音|回声/.test(supplied) && !/光滑|坚硬/.test(supplied) &&
     unsupported(/光滑|坚硬/))issues.push('未给定材质时只说明反射路径与时间差，不假定表面材质。');
  const boundary=frame.updates.at(-1)??'';
  if(frame.kind==='mechanism' && /热|暖|凉|冷|烫|传热/.test(requests.at(-1)!) &&
     !/换|改|反过来|如果|假如|假设|若|只知道|只知/.test(requests.at(-1)!)){
    const warmer=/比(?:手|脚|手心|手掌|皮肤)(?:都|更)?(?:热|暖|烫)|(?:手|脚|皮肤)比.{1,12}(?:都冷|更冷|更凉|温度低)/.test(boundary);
    const cooler=/比(?:手|脚|手心|手掌|皮肤)(?:都|更)?(?:冷|凉)|(?:手|脚|皮肤)比.{1,12}(?:都热|更热|温度高)/.test(boundary);
    if(warmer!==cooler && (warmer?unsupported(/(?:手|皮肤|脚).{0,4}(?:失热|热量流失|散热)|从(?:手|皮肤|脚).{0,6}(?:带走|流向|传到)|带走.{0,4}(?:手|皮肤|脚)/):
       unsupported(/(?:皮肤|脚|手).{0,4}吸热|热量.{0,10}(?:流向|传到)(?:手|皮肤|脚)/)))
      issues.push('核对最新温度边界：'+boundary+'只按这一条件推导热量流向与触感。');
  }
  if(frame.kind==='mechanism' && /湿度|干燥/.test(supplied) && /露点/.test(answer) &&
     /(?:温差|差距).{0,4}(?:变小|变大|增大|减小|缩小|扩大)|(?:缩小|扩大|增大|减小).{0,15}(?:温差|差距)/.test(answer) && !/高于露点时|低于露点时|仍低于|仍高于/.test(answer))
    issues.push('只说明露点移动的方向和对结露的影响，不确定是否跨过表面温度时不要断言绝对温差变化。');
  if(frame.kind==='mechanism' && /湿度/.test(requests.join(' ')) &&
    unsupported(/高于.{0,6}新.{0,2}露点|必然.{0,8}高于.{0,6}露点/))
    issues.push('湿度降低时只说明露点下降，不能假定镜面或物体表面必然已高于露点。');
  if(frame.kind==='association' && frame.goal==='alternative' && /一个|一种|举个/.test(requests.at(-1)!) &&
     /[一-龥]{2,8}(?:或|或者)[一-龥]{2,9}/.test(answer.split(/[，。；]/)[0]))
    issues.push('选一个因素，不在主语中并列多个不同的解释。');
  if(frame.kind==='association' && frame.goal==='alternative' && /一个|一种|举个/.test(requests.at(-1)!) &&
     /^(?:[^。；，]{1,20}[：:])?[^。；，]{1,16}(?:或者|或)[^。；，]{1,13}(?:可能是|是可能|是一个|均可)/.test(answer))
    issues.push('只保留一种共同原因，并说明对两个观察指标各自的影响。');
  if(frame.kind==='comparison' && unsupported(/差异.{0,10}主要(?:源于|来自|归因于|由)/))
    issues.push('只说明存在干扰因素，不能确定差异的主要来源。');
  if(frame.kind==='mechanism' && /水汽|水珠|变潮|水蒸气|湿度|凝结/.test(requests.join(' ')) &&
     /只要.{0,16}比.{0,8}空气.{0,5}冷/.test(answer) && !/露点|饱和|足够冷/.test(answer))
    issues.push('表面较冷不保证结露。保留水汽不足时可能不会凝结的条件。');
  if(frame.kind==='mechanism' && unsupportedGeneralization(requests,clauses))
    issues.push('撤去一个来源不排除其他来源。未给出的因素仍是未知，不得推断全部消失或反向变化。');
  if(frame.kind==='mechanism' && /露点/.test(answer) &&
     /(?:露点高于.{0,6}(?:温度|杯壁)|温度低于.{0,5}露点).{0,15}(?:就|则|因而|时)不会(?:凝结|结露|变潮)/.test(answer))
    issues.push('温度低于露点时有利于水汽凝结，务必核对温度和露点的相对方向。');
  if(frame.kind==='mechanism' && /练习|学习|纠正/.test(supplied) && /数倍|几倍|必然不同|一定不同/.test(answer) &&
     !/倍|一定不同|必然不同/.test(supplied))issues.push('不补造倍数，不能保证相同并不等于必然不同。');
  if(frame.kind==='mechanism' && qualitativeOnly(requests) && addedQuantity(requests,answer))
    issues.push('只解释一般机制，去掉未经题设确认的具体物理数值或阈值。');
  if(frame.kind==='mechanism' && /净|速率|速度/.test(requests.at(-1)!) && unsupported(/直至|直到|最终必/))
    issues.push('当前变化率不能保证最终状态，只说明当前趋势。');
  if(frame.kind==='mechanism' && /水珠|水蒸气|液化|湿度|水滴|凝结/.test(requests.join(' ')) &&
     unsupported(/(?:藏着|空气里有|看不见的|水蒸气是).{0,8}小?水(?:珠|滴)/))
    issues.push('水蒸气是气态的水，不能描述为悬浮的小液滴。');
  if(frame.kind==='mechanism' && /触摸|摸|接触|皮肤|触感/.test(supplied) &&
     !/电流|通电|电热|电阻|电路/.test(supplied) && !/不是焦耳热|并非焦耳热/.test(answer) && /焦耳热/.test(answer))
    issues.push('接触时是热传导，不要把传递的热量误写成电流产生的焦耳热。');
  if(frame.kind==='conditional' && !/故障|灯坏|电源|坏了|断电|反例|举例/.test(supplied) && /故障|灯坏|电源|坏了|断电/.test(answer) &&
     (!/未排除|不能排除|也可能|可能由|比如|例如|假如/.test(answer) || /不举例|只用|不要假设|不假设/.test(supplied)))
    issues.push('用当前规则直接说明能否反推，不添加外部假设或例子。');
  if(frame.kind==='conditional' && /(?:逆命题|否命题)/.test(answer) && !/逆命题|否命题|逆否|术语/.test(requests.at(-1)!) &&
      /的逆命题|是否命题|是逆命题/.test(answer))
    issues.push('直接写明条件方向和推断依据，不给单个事实贴命题标签。');
  if(frame.kind==='mechanism' && /水滴|水珠|液滴/.test(frame.source) && /一定均匀|只会.{0,6}均匀|必然均匀|肯定均匀/.test(answer))
    issues.push('题设未限定表面性质和各处温度，不断言必然均匀。');
  if(frame.kind==='conditional' && !/逆否|充分|必要|术语|逻辑形式/.test(requests.at(-1)!) &&
      /必要结果|必然结果|的逆否命题|必要条件.{0,8}(?:意味着|这说明|也就是|即)/.test(answer))
    issues.push('按题设方向重新推理，直接用题目中的事实解释，不给条件命名，不推断反方向或添加反例。');
  if(frame.kind==='coverage'){
    if(/去重|合并|区分|同名/.test(requests.at(-1)!) && /人|观众|顾客|用户|读者|买家|会员/.test(frame.source) &&
       clauses.some(c=>/(?:订单号|流水号|票号|交易号)/.test(c) &&
         !/不能|不要|不可|而非|不应|不是|不宜|不可用|不等于|而不是|无法|只能标识/.test(c)))
      issues.push('按抽样目标的身份去重，用稳定的个人标识。同一个人可以有多笔交易，记录编号不代表个人。');
    if(frame.goal==='design' && /先.{0,10}抽(?:取|样|中).{0,20}(?:去重|合并)|抽中.{0,10}(?:去重|合并)/.test(answer) &&
       /等概率|同样机会|机会相等/.test(answer) && !/不能|不应|无法|错误|不是/.test(answer))
      issues.push('先从完整记录按人去重，再随机抽人。不能只在抽中的记录中去重。');
    const selection=[frame.source,...frame.updates,requests.at(-1)].join(' ');
    if(/没(?:有)?(?:答|回复|回应)|未(?:作答|回复|应答)|只有.{1,6}回复/.test(selection) &&
       /覆盖不足|覆盖风险|覆盖不全|覆盖偏差/.test(answer) && !/无应答|未回应|不回复|非应答|无回复/.test(answer))
      issues.push('核对名册范围和抽中后未答的区别，明确未答引起的非应答风险。');
    if(/都没答|全(?:部|员)未|无人回复/.test(selection) && /加权|权重/.test(answer) && !/不能|不足|无法|追访|补充/.test(answer))
      issues.push('整组没有观测，不能仅依赖调整权重。给出具体追访措施。');
    if(/解决了?(?:样本量|样本数|人数)(?:不足|过少|偏小)/.test(answer) && !/样本量|样本数|人数/.test(selection))
      issues.push('只回答是否消除无应答风险和是否解决覆盖问题。样本量足够与否未知。');
    if(/只有.{0,26}(?:去重|随机).{0,18}才/.test(answer) && !/只有/.test(frame.source))
      issues.push('不要把一种可行的设计说成唯一可能的设计，说明能触及的范围。');
    if(unsupported(/(?:已经|就|本身|也|确实)?覆盖了(?:所有|全体|全部)/) && /覆盖不足|遗漏|未覆盖/.test(answer) && !/原先|修改前|相比之下|改为/.test(answer))
      issues.push('核对调查所能触及的人群，不能同时声称全部覆盖和覆盖不足。');
    if(/合并|去重|同名/.test(requests.at(-1)!) && /(?:目标总体|总体人数)(?:会|被)?(?:变小|减少|缩小)/.test(answer))
      issues.push('目标总体不变，区分抽样名单中的人数与原总体人数。');
    if(/姓名/.test(requests.at(-1)!) && /去重/.test(requests.at(-1)!) && !/仅|只/.test(requests.at(-1)!) && !/编号|唯一|标识|证号|学号|会员号|ID/.test(answer))
      issues.push('说明同名风险并建议使用唯一标识。');
    if(/记录|流水|订单/.test(frame.source) && /遗漏|排除|无法入样/.test(answer) && /极少|很少|偶尔/.test(answer) && !/机会|概率|较少|较低/.test(answer))
      issues.push('零记录才无法入样，少数记录仍有被抽中的机会，说明多条记录会提高入样机会。');
    if(!/当晚|晚间|早晨|下午|上午|早上|夜里|晚上/.test(requests.join(' ')) &&
       unsupported(/当晚|当天下午|当天上午|当天早上/))
      issues.push('保留原始抽样场景，不要自行指定调查发生的时段。');
    if(/流水|记录|订单|行程/.test(frame.source) && /唯一|去重|只保留/.test(requests.at(-1)!) &&
      /每位|每名|每个|所有|全部/.test(answer) && /等概率|机会.{0,6}相等|机会.{0,6}一样/.test(answer) &&
      !/完整|全体|全校|全市/.test(requests.at(-1)!) && !/内的|中的|覆盖|没有|未|零|留下|不在|限于|前提|有记录|有过|出现过/.test(answer))
      issues.push('去重后机会相同仅限名册内的对象，未留下记录者仍然无法入样。');
    if(/拒访|不回答|未作答|不回问卷|拒答|无人回答/.test(requests.at(-1)!) &&
       /全厂|完整|按区|分层/.test(selection) && /覆盖缺失|覆盖不足|覆盖偏差|覆盖不全/.test(answer) &&
       !/而非覆盖|不是覆盖|并非覆盖/.test(answer))
      issues.push('抽取名单已含该组。整组没有回复属于无应答，不能当作未纳入名单。');
    if(/分层/.test(answer) && /相同|相等|等概率/.test(answer) && !/按比例|比例分|抽样比|相同抽样率|等比例/.test(answer))
      issues.push('不等比例的分层抽样不能保证等概率。');
    if(unsupported(/明显的?选择偏差|产生选择偏差|严重偏向|会导致.{0,10}偏差|几乎被完全排除|甚至为零/))
      issues.push('区分可能的风险与实际发生的偏差，不能夸大程度。');
  }
  if(frame.kind==='mechanism' && /同屋|同一间|同一房间|同一室内/.test(frame.source) &&
     /达到热平衡|已.{0,4}同温|两者同温|温度相同|趋于相同温度|已趋于同一室温|温度接近室温|两者温差很小/.test(answer) && !/热平衡|同温|温度相同|一样热|温度一样/.test(supplied) &&
     !/可能|如果|假定|假设|若|通常|即使|趋近|温度应接近|不一定|不能确定|即便|足够久|达到热平衡后/.test(answer))
    issues.push('热平衡是一种假设，共处一室本身不足以断定温度已经相同。');
  if(frame.kind==='mechanism' && /同屋|同一间|同一房间|同一室内/.test(frame.source) && requests.length===1 &&
     /温度相同|温度一样|两者同温/.test(answer) && !/若|如果|假设|可能|即便|即使|放置|足够久|达到热平衡/.test(answer))
    issues.push('需要放置足够久达到热平衡才能假设两物体同温。');
  if(frame.kind==='mechanism' && !/[a-z]{4,}|双语|英文|外语/i.test(requests.join(' ')) &&
     /[一-龥]\s+[a-z]{4,}\s+[一-龥]/.test(answer))issues.push('通俗说明改用连贯的中文。');
  const obligations=methodRequirements(frame.kind,frame.goal,frame.subject,requests.at(-1)!,frame.target);
  obligations.push(...transitionRequirements(frame.kind,requests,frame.target??requests.at(-1)!));
  for(const requirement of obligations)if(!requirement.satisfied(answer))issues.push(requirement.guide);
  if(frame.kind==='association' && frame.goal==='alternative'  &&
    /会[一-龥]{1,5}的/.test(frame.source) && /频率|更常|更倾向|次数更多/.test(answer) && !/掌握|技能|学会|能力/.test(answer))
    issues.push('能力和频率不是同一变量，分别解释假设因素如何影响原始的两项指标。');
  if(frame.kind==='association' && unsupported(/真正原因|唯一原因|一定导致|必然导致|确实导致|只有这一种解释|混杂因素确实存在/))
    issues.push('去掉未由观察证明的因果断言，指出哪些解释仍未排除。');
  if(frame.kind==='coverage' && unsupported(/保证.{0,10}代表性|彻底消除.{0,8}偏差|一定(?:高估|低估)|必定有偏/))
    issues.push('抽样设计不能保证实际样本必然具有代表性，也不能确定偏差方向。');
  if(frame.goal==='restatement' && frame.kind==='association' && !/平均|均值/.test(frame.source) && /平均|均值/.test(answer))
    issues.push('复述中不能补入未给定的统计量。');
  if(frame.kind==='association' && unsupported(/(?:必须|需要|只有).{0,10}随机.{0,12}才(?:可|能)|(?:必须|需通过|需要通过)随机对照/))
    issues.push('随机试验是可选方案，不能声称它是因果推断唯一可行的方法。');
  if(frame.kind==='coverage' && !/大多数|多数人|严重/.test(frame.source) && unsupported(/严重的?.{0,16}偏差|绝?大多数.{0,12}(?:不|没|未)/))
    issues.push('未提供偏差大小和未覆盖者比例，不要擅自推断。');
  if(frame.kind==='association' && unsupported(/(?:强化|增强|提高)(?:了)?(?:这种|已有的?)?相关性|一定更稳定/))
    issues.push('增加观测不保证相关性增强。');
  if(frame.kind==='association' && unsupported(/提高统计显著性|必然显著|必定提高.{0,5}效度/))
    issues.push('样本多不能保证统计显著性或代表性提高。');
  if(frame.kind==='coverage' && /订单|交易记录|借阅流水|抽车次/.test(frame.source) && requests.length===1 &&
     /代表/.test(frame.source) && /人|顾客|买家|读者|客户|乘客/.test(frame.source) &&
     !/多次|多条|多笔|重复|频率|次数|越多|不止一|频繁|多单|一对一|多份|多张|多件|一人|不等概率|机会|高频/.test(answer))
    issues.push('说明为何按记录抽会让重复出现的人更易被抽中。');
  return issues;
}


// When a causal input disappears, distinguish loss of one pathway from
// removal of all energy transfer. Project only a sufficiency judgement,
// never a measurement or a prediction of the new direction.
export function scopeProjection(turns:string[]){
  if(turns.length!==2)return;
  const [source,q]=turns;
  if(/外壁|外面|外侧|表面/.test(source) && /水珠|水滴|凝出|凝结/.test(source) &&
     /冰水|冷水|冰镇|冷藏/.test(source) && /盖严|封住|密封|盖紧/.test(q) &&
     /外面|外壁|外侧/.test(q) && /不会湿|不会再?有水|不会再?结露/.test(q) &&
     !/假定|温度|加热|真空|保温|擦|湿度|漏|破裂|英文|同时|解释给|只答|干燥|冷凝器|另/.test(source+q))
    return '不能保证。即使盖严，外壁仍接触周围空气。若外壁温度低于周围空气的露点，空气中的水蒸气仍可能在外壁凝结。';
  if(!withdrawnSource(q) || !/仅凭|单凭|光凭/.test(q) || !/肯定|一定|断定|确定/.test(q) ||
     /分别|为什么|变化量|举例|只答|英文|比较实验|同时|其他条件|光谱|已知|同样|[0-9]|还是/.test(q))return;
  const solar=/太阳|阳光|日照/;
  const appearance=/颜色|色泽|黑色|白色|深色|浅色/;
  const temperature=/热|烫|温度|升温/;
  if(solar.test(source) && appearance.test(source) && temperature.test(source) &&
     /没(?:有)?(?:晒|日照|太阳|阳光)|不晒|避光|背阴/.test(q) &&
     appearance.test(q) && temperature.test(q) && !/没有任何|绝热|恒温|真空|发光|散热器|植物|光合/.test(source+q))
    return '不能确定。没有日晒时，温度仍受其他辐射、传导和对流等影响，不能只凭可见颜色判断谁更热。';
}

// A sensation ranks the *rate* of heat transfer, not the bodies'
// temperatures. Bind the contact surface independently of the sign of
// the temperature difference. Only compare ordinary bare surfaces from
// distinct classes, with comparable contact and initial temperatures.
export function contactComparison(turns:string[]){
  const root=turns[0], q=turns.at(-1);
  if(!root || !q || turns.length<2 || !/触[摸感]|碰|摸|踩|接触/.test(root) ||
     /[0-9]|分别|体感温度|涂层|包裹|薄片|金属膜|表面处理|湿|浸|热源|加热|室外|日晒|不同温|温度不同|温度不一样|第三|三个|另外|更换|换成|其中|一冷|一热|左[脚手]|右[脚手]|各自/.test(turns.join(' ')) ||
     /最初|回到|不|加|改|只|仅|另|英文|实验|举例|字|句|若|假如|如果|假设|还是|同时|比较一下/.test(q.replace(/是不是|能不能/g,'')))return;
  const solid=[...new Set(root.match(/瓷砖|石板|铁凳|铁板|金属板|钢板|金属勺|铁勺|铝板|钢勺|大理石/g))];
  const insulating=[...new Set(root.match(/地毯|毛毯|木凳|木板|木勺|泡沫板|软木板/g))];
  if(solid.length!==1 || insulating.length!==1)return;
  const [fast]=solid,[slow]=insulating;
  if(turns.length===2 && /温度/.test(q) && /更低|更高|高低/.test(q) &&
     /推断|确定|证明|说明|可以说|意味着/.test(q) && !/测得|测量|同温|温度相同/.test(root))
    return '仅凭触感不能确定温度高低。即使两者同温，接触时'+fast+'通常也比'+slow+'传热快，皮肤温度变化更快，感觉就会不同。';
  if(!/哪|谁/.test(q) || !/更[热烫凉暖冷]/.test(q))return;
  const condition=turns.at(-2)!;
  if(!/两|二者|都/.test(condition) || /不|没有|并非|未|相反|之后|一个|或|至少|只有/.test(condition))return;
  const hotter=/(?:脚|手|皮肤)比.{0,10}都(?:冷|凉)|都比(?:脚|手|皮肤)(?:更)?(?:热|暖|烫)/.test(condition);
  const colder=/(?:脚|手|皮肤)比.{0,10}都(?:热|暖|烫)|都比(?:脚|手|皮肤)(?:更)?(?:冷|凉)/.test(condition);
  if(hotter===colder || hotter!==/更[热暖烫]/.test(q))return;
  const body=/脚/.test(condition)?'脚':'皮肤';
  return '若两者温度相近、接触条件相同，'+fast+'通常感觉更'+(hotter?'热':'凉')+'。因为'+fast+'比'+slow+'传热快，'+
    (hotter?'热量从物体传给'+body+'，'+body+'升温更快。':'热量从'+body+'传给物体，'+body+'降温更快。');
}

// Only project the direction for a single unambiguous two-body thermal
// relation. A new condition invalidates older comparisons.
export function heatDirection(turns:string[]){
  if(turns.length<2 || !/只.{0,9}(?:流向|往哪|传给|方向)/.test(turns.at(-1)!) ||
     /解释|原因|最初|举例|对比|分别|若|如果|反过来|高于|低于|变|换|改|重新|回到|英文|列出|不能|不要|假设/.test(turns.at(-1)!.replace(/不要再说谁更[冷热]/,'')))return;
  const last=turns.at(-2)!;
  if(!/两(?:样|种|个|者|块|把|根|件|片|支|只|条|杯|瓶|张|份)|二者/.test(last) || /没|不|未|并非|一冷|忽|另|后来|之后|是否|假如|先后|至少|其中|之一|一个|分别|还是|或|可能|保证|更换|变为|高于皮肤.{1,6}低于/.test(last))return;
  const matches=[...last.matchAll(/(高于|低于|比)(?:皮肤(?:的温度|温度)?|手温|体表温度)(更?[高低冷热])?/g)];
  if(matches.length!==1)return;
  const [,relation,modifier]=matches[0];
  if((relation==='比')!==!!modifier)return;
  const hot=relation==='高于'||relation==='比' && /热|高/.test(modifier);
  return hot?'热量从两种物体流向皮肤。':'热量从皮肤流向两种物体。';
}

// Bound what can be inferred when only the number of observations
// changes. A redesigned sample or an intervention is a different task.
export function precisionLimit(turns:string[]){
  if(turns.length<2 || inquiryOf(turns[0])!=='association')return;
  const q=turns.at(-1)!;
  // Compare within-subject change, not end values. Differences in
  // initial levels alone cannot establish an effect or regression.
  if(/分数|得分|考试|测验/.test(turns[0]) && /两组|各组/.test(q) && /进步|变化幅度|增幅|提升幅度/.test(q) &&
      /起点|基线|初始|期初|前.{0,10}(?:不同|差异|不一)/.test(q) &&
      /只(?:用|看|比较|比|根据).{0,6}(?:末次|期末|最终|结束|事后|后测)/.test(q) &&
      !/英文|详细|举例|只回答|仅答|计算|[0-9]|同时|以及|分别|相同|没有差异/.test(q))
    return '不能只看最终分数。两组起点不同，应先用每个人的最终分数减去自己的起始分数，再比较两组的平均变化。仅凭变化差异仍不能判定因果。';
  if(q.length>48 || !/样本|记录|规模|数量|数据量|数据|翻倍|十倍/.test(q) ||
    !/扩大|增加|更多|再多|翻|倍|加大/.test(q) ||
    !/能.{0,12}(?:排除|消除|因果|证明|保证|断定)/.test(q) ||
    /随机|干预|控制变量|分组|调整|换|详细|逐条|例子|为什么|英文|几句|只|仅|不增加|没增加|同时|分别|[0-9]/.test(q.replace(/只靠|单靠|仅靠/,'')))return;
  if(/干预|随机分组|控制变量|改变抽样|重新抽样/.test(turns.slice(1,-1).join(" ")))return;
  if(/因果/.test(q))return '不能。更多同类观测可能使估计更精确，但不能排除混杂，因此不能单凭样本量认定因果关系。';
  if(!/混杂|自选|疑虑|解释|因素/.test(q))return;
  return '不能。扩大样本可能减小随机误差，却没有改变研究设计，仍不能排除原有的其他解释。';
}

// Distinguish selection, coverage and participation. A larger response
// count does not change the frame from which units were selected.
// Response is a separate stage after selection. An update to the
// sampling frame invalidates old response information; an explicit
// refusal is different from an unanswered invitation.
function participation(turns:string[]){
  const missing=/拒访|拒答|拒绝回答|没回复|未回复|无应答|未回应|不回问卷|未作答/;
  const q=turns.at(-1)!;
  const active:string[]=[];
  for(const t of turns){
    if(/改从|改用|换成|全部回答|都回复/.test(t))active.length=0;
    active.push(t);
  }
  const latest=active.join(' ');
  if(!latest || !missing.test(latest) ||
     /不再|无人拒|没人拒|没有拒|无人未|都回复|态度已知|更愿意|更不愿|更容易|多为|倾向|主要是|更常|集中在|更可能|偏好|已知|假如|假设|如果|均为|全部是|更高|更低/.test(latest) ||
     /同时|另外|具体例子|分别|以及|不许|不能用|不要|除了|只给|只报|仅答|一句|说明原因/.test(q))return;
  const direction=/偏向哪|偏差方向|偏高还是偏低|高估还是低估/.test(q);
  const remedy=/补救|改进|办法|措施|解决|弥补/.test(q);
  if(direction && !remedy && /结果|估计|偏差|比例/.test(q) && !/群体|群人|哪类人|哪些人|样本偏/.test(q))
    return '不能确定偏差方向。结果只反映实际回答者的意见。未回应者的意见与回答者有何差异尚不清楚，所以不能判定高估还是低估。';
  if(remedy && !direction && /一[个条项种]/.test(q) && !/两个|第[一二]|替换|再给|换一|另一个|各给/.test(q)){
    if(/拒/.test(latest)){
      if(/全部|整[组层]|都不|无人/.test(latest) || !/名册|抽样框|完整名单/.test(latest))return;
      return '如果名册里有分组信息，可以按组做无应答加权，使各组权重反映原抽样结构。前提是各组均有人回答，且组内回答者能代表未回答者。';
    }
    return '在对方同意的前提下，换一个时间联系未回应的原抽中者，补收缺失回答。';
  }
}

export function samplingProjection(turns:string[]){
  const root=turns[0],q=turns.at(-1);
  if(!root || !q || inquiryOf(root)!=='coverage' || turns.length>6 ||
    /英文|翻译|举例|只答|逐|分点|分层|加权|分别|写成|字以内|概率是多少|数字|百分|[0-9]/.test(q))return;
  // A venue filter and a quota are different designs. Selecting as many
  // passers-by as before never restores units outside the sampling frame.
  const frame=turns.at(-2)??'';
  const intercept=/(?:只在|只问|仅在|专在)[一-龥]{1,12}(?:门口|入口|出口|路口|门外)/;
  const household=/每户|住户|多少户|按户/.test(root);
  const bounded=!/分层|限制|没有名单|没有名册|只能|概率是多少|偏高|偏低|方向|不经过|全员|例子|拒绝|未答|另一个|同时|还有/.test(q);
  if(bounded && household && /社区|小区|住户/.test(root)){
    if(intercept.test(frame) && /改善|改进|纠正|补救/.test(q) && /办法|抽样|做法|方案/.test(q))
      return '用覆盖所有目标住户的完整名册，按户去重后简单随机抽户。';
    if(intercept.test(q) && /同样多|相同数量|等量/.test(q) && /机会|概率/.test(root))
      return '不能保证每户机会相同。未经过该地点的住户可能被漏掉，经过得多的住户更容易被问到。';
  }
  if(turns.length===1 && /主动|自愿|自行/.test(root) && /问卷|访谈|受访|调查/.test(root) &&
     /只在|只收|仅在|仅收/.test(root) && /门口|出入口|出口|入口/.test(root) &&
     /哪些偏差|偏差.{0,4}在哪|什么偏差/.test(root) && !/改进|建议|方向|如何|举例|分别|只说|只给|一个|英文|随机|权重/.test(root))
    return '可能有覆盖不足和自选偏差。不经过该地点的人可能没机会参与，经过的人中愿意主动回答的也未必能代表其余人。仅凭这些信息无法确定偏差方向。';
  // A newly selected record frame supersedes earlier filters. Old
  // response data cannot determine selection probabilities in that frame.
  if(turns.length>1 && /改为|改成|改从|换成|换为/.test(q) &&
     /全部|所有|完整/.test(q) && /随机抽(?:取)?记录|随机抽(?:取)?流水|随机抽(?:取)?订单/.test(q) &&
     /每个?人|个人/.test(q) && /机会|概率/.test(q) && /相等|一样|相同|公平/.test(q) &&
     !/一次|各有|同样多|固定|都[有只]|每人一|去重|权重|分层|全部抽|独立抽|金额|名单|举例|怎么|如何|建议/.test(q))
    return '不能保证每个人的入样机会相等。抽的是记录，同一个人可能对应多条记录，记录越多通常越容易被抽到。';
  const response=participation(turns);
  if(response)return response;
  // A record key identifies an occurrence, whereas a sampling-unit key
  // must be invariant across occurrences and distinct across individuals.
  const populationUnit=/观众|买家|居民|顾客|读者|学生|用户|会员|受访者|乘客|游客/.exec(root)?.[0];
  if(/记录|小票|收据|流水|订单/.test(root) && /抽|随机|等概率/.test(root) &&
     !/频率|原因|同时|分层|保证|比较|比例|分组|只问|完整名单|样本量|排除|不能|规定|只针对|每笔金额/.test(q)){
    const changeFrame=/改从|换成|名册|名单|已有|拒|未答|条件|实际|假设|每人.{0,6}(?:一|相同)|按金额|不等概率|分层|权重|不重复|每笔都|普查/;
    if(populationUnit && !changeFrame.test(turns.join(' ')) && !/每[户家]|解释|另外|而且|分别|建议|多个|举[个例]|具体数/.test(q)){
      const equal=/等概率|等可能|同样机会|机会相同|机会一样|概率相同|概率一样/.test(q);
      if(equal && turns.length===1 && /随机|等概率/.test(root) && !/怎么|如何|去重|为什么|只抽|几次|不少于/.test(q))
        return '不能保证。按记录等概率抽样时，记录较多的'+populationUnit+'通常更容易入样，没有记录的人则无法入样。';
      if(equal && turns.length>1 && /如何|怎么|怎样/.test(q) && /这些|有记录|有订单|下单|买家|有过/.test(q) &&
         !/全[部体]|所有|另外|同时|分别|只按|无法|没有|不含|去重/.test(turns.slice(1).join(' ')))
        return '先用稳定的个人标识对全部记录去重，形成每人一行的完整名单，再从中简单随机抽取。这样只能保证有记录的人入样机会相同。';
    }
    const label=/小票|收据/.test(root)?'消费凭证':/订单/.test(root)?'订单':'记录';
    if(turns.length===1 && /全体|所有/.test(root) && /随机/.test(root) &&
        /偏向|公平吗/.test(root) && !/去重|每人|改进|如何|怎么|没有|不放回|只抽一|哪些问题/.test(root))
      return '按'+label+'随机抽取，对人来说并不公平。'+label+'多的人更容易入样，没有'+label+'的人没有入样机会。';
    if(turns.length===2 && /谁.{0,8}更容易入样/.test(q) && !/合并|去重/.test(q))
      return label+'较多的人更容易入样，因为能被抽中的'+label+'更多。';
    if(turns.length===2 && /每人只留一|按人去重|一人一/.test(q) && /谁|哪些人/.test(q) && /进不了|仍未|漏掉|没机会/.test(q))
      return '没有'+label+'的人仍无法入样。去重只能消除重复，不能补全名单。';
  }
  if(populationUnit && /流水|记录|交易|订单|借阅|签到|购票/.test(root) &&
     /(?:仅|只|单)(?:凭|用|按|靠|看)(?:姓名|名字|人名)/.test(q) && /合并|去重|识别|区分/.test(q) &&
     /够|行吗|可以吗|合适吗|可靠吗|可行吗/.test(q) &&
     !/同时|如何|另|再|并且|还要|和|以及|唯一|保证|同一人|已知|假如|假设|规定|如果|方案|改成问句|一句/.test(q) &&
     !/姓名唯一|姓名都不同|没有重名|不存在同名/.test(turns.join(' ')))
    return '不够。不同'+populationUnit+'可能同名，合并会漏掉人。应按每位'+populationUnit+'跨记录不变、彼此不同的个人标识去重，不能用单笔记录的编号代替。';
  if(/流水|订单|记录|行程|小票|收据/.test(root) && /去重|唯一编号|只保留一|每[个人]只留一|按.{1,8}号合并/.test(q) &&
    /随机/.test(root+q) && /好处|好在|改善|纠正|解决|消除/.test(q) &&
    !/完整|姓名|同名|全体|另一个|换成|只抽|缺失|加权|不等概率|分层/.test(turns.slice(1).join(' ')))
    return '按唯一编号去重后随机抽人，名单里每个人的入样机会相等，多条记录不再带来优势。但未留下记录的人依旧不在抽样范围内。';
  // The observed sampling frame is a place, not a demographic. Neither
  // trip purpose nor mode of transport follows from crossing a boundary.
  const venue=/^(?:根据|在)([一-龥]{2,12}(?:入口|出口|门口|门外))的?(?:抽样调查|问卷调查|调查|抽查|随机采访)[，,]/.exec(root)?.[1];
  const population=/(?:推断|代表|反映)((?:全市|全校|全体|全部|所有)(?:学生|顾客|居民|读者|员工|会员|游客))/.exec(root)?.[1];
  if(venue && population && !/原因|建议|怎么办|其他地点|改|举例|加权|分层|另外|未必|不同|增加地点|正好|必须|唯一|全都|均需|不经过|按规定|只要/.test(turns.join(' '))){
    const omission='未经过'+venue+'的人没有机会在这里被抽到';
    if(turns.length===1 && /[吗呢][？?]?$/.test(root))return '不能保证。'+omission+'，样本未必能代表'+population+'。';
    if(turns.length===2 && /增加|扩大|加倍|翻倍/.test(q) && /人数|样本量|规模/.test(q) &&
       /解决|弥补|消除|代表/.test(q) && !/时间|地点|场地|范围|方式|方法/.test(q))
      return '不能。'+omission+'，只增加样本量无法解决覆盖范围的问题。';
  }
  const group=/^(?:只|仅)(?:调查|采访|访问|询问|问)([一-龥]{2,12})[，,]/.exec(root)?.[1];
  const target=/((?:全市|全校|全体|全部|所有)(?:的)?(?:居民|师生|同学|学生|员工|顾客|会员|读者|用户))/.exec(root)?.[1];
  if(!group || !target || group===target || /^(?:全市|全校|全体|全部|所有)/.test(group) || /全部|所有|每|全体|随机|抽取|样本|一共|各|代表团/.test(group) ||
    /假如|假设|除外|排除|只占|人数|如何|怎样|为什么/.test(root))return;
  if(turns.length===1 && /能|代表|反映|推断/.test(root))
    return '不能保证。只调查'+group+'可能漏掉其他人，无法据此得出'+target+'的总体情况。';
  if(turns.length===2 && /^(?:即使|即便|如果|假如|就算|那)/.test(q) && /每|全|所有/.test(q) &&
     /都(?:受访|填|回答|答|回复)/.test(q) && !/另外|换|改|抽|不|没|其他/.test(q) &&
     !q.includes(target) && q.includes(group.slice(-2)))
    return '仍不能保证。即便'+group+'全部回答，也只消除了这组人的无应答问题，无法弥补调查范围与'+target+'之间可能存在的缺口。';
}

// A census at a particular venue changes response coverage inside the
// frame, not who could have been approached. Never infer visitor motives.
export function surveyScope(requests:string[]){
  const source=requests[0],q=requests.at(-1);
  if(!source || !q || inquiryOf(source)!=='coverage' || q.length>56 ||
    /解释|建议|逐|分点|举例|英文|仅|只要|只说|只答|一句|改写|多少|百分|如何|怎样|为什么|[0-9]/.test(q))return;
  if(requests.length>1 && /^(?:那|这些|那些)?(?:没|未|没有)(?:回答|填写|回应|回复|交卷)(?:的)?(?:人|那批人)(?:都|就|是不是|一定|肯定|全部|是|会)+(?:反对|赞成|支持|满意|不满意)(?:吗|吧)?[？?。]?$/.test(q))
    return '不能确定。没有收到回答只能说明态度未知，不能据此给未回答者指定立场。';
  if(requests.length>2 || /全员到|必须|必经|唯一通道|必经之路|全[校市]都|无一例外|假设|随机|或者|分别|同时/.test(source))return;
  const site=/^在([一-龥]{2,9})出口(?:做|进行|发放|发)?(?:访谈|采访|问卷|调查)/.exec(source)?.[1];
  const target=/(全校(?:的)?(?:学生|同学|师生)|全市(?:的)?居民|全体(?:的)?(?:员工|学生|会员))/.exec(source)?.[1];
  if(!site || !target || !/代表|推断|反映/.test(source))return;
  const census=requests.length===2;
  if(census && (!/(?:全部|所有|每位|每个).{0,12}(?:都答|都回答|都填|全答)/.test(q) ||
     !/出口|离场|到场/.test(q) || /全校|全市|全体|改|换|增加|其他|包括|没|不|还要/.test(q)))return;
  return (census?'仍不能保证。即使离场者全部回答，也只解决了受访范围内的无应答问题。':'不能保证。')+
    '只在'+site+'出口调查，可能遗漏没有经过这里的人，不能据此认定结果代表'+target+'。';
}

// A measured total alone gives a non-strict bound. Missing rest time can
// include zero, even if the person definitely practised.
export function unknownPracticeDuration(text:string){
  if(text.length>110)return;
  const q=text.normalize('NFKC').replace(/\s/g,'');
  const total=/^(?:我(?:的)?)?(?:训练|练习)(?:用时|时间|时长)?(?:一共|总共|合计|总计|共)?(?:是|为|了)?([1-9]\d{0,3}(?:\.\d{1,2})?(?:分钟|小时|秒)),(?:但|不过)?(?:没说|没记录|没记|没有记录|不知道|未说明|未记录)(?:中途)?休息(?:了?多久|时间|时长),?(?:请问)?(?:能否|能|可以|能不能)(?:精确|准确)?(?:算出|计算出?|确定|知道)(?:实际|真正|有效)(?:拧魔方|练习|训练|复原)的?(?:时间|用时|时长)(?:吗)?[?。]?$/.exec(q)?.[1];
  if(!total)return;
  return {answer:'无法精确计算。实际练习时间最多为'+total+'，还需要知道休息等非练习时间一共占了多久。',total};
}

// Bind the two predicates and the same individual in a closed one-rule
// question. Extra facts, negative predicates and changed subjects stay in
// the general inference reader.
export function membershipInference(text:string){
  if(text.length>110 || /否定|不|未|若|只有|或|并且|除外|除了|除非|才|也许|可能|至少|部分|没有|有些|仅限|禁止|无权/.test(text))return;
  const premise=/^(?:(?:已知|只根据以下信息判断|有如下前提|(?:已知)?在[\p{Script=Han}]{2,10}中),?)?所有([\p{Script=Han}]{2,10})都([\p{Script=Han}]{2,18}),([\p{Script=Han}]{3,26}),(?:能|可以|能否|可否)(?:推出|推断|断定|确定)([\p{Script=Han}]{3,26})吗?[?。]?$/u.exec(text.normalize('NFKC').trim());
  if(!premise)return;
  const [,group,action,fact,target]=premise;
  const membership='是'+group;
  if(action===membership || /也|都|且|所有|条件|仅|是否/.test(action+group))return;
  const forward=fact.endsWith(membership),given=forward?membership:action;
  if(!fact.endsWith(given))return;
  const subject=fact.slice(0,-given.length),claim=forward?action:membership;
  const goal=target.replace(/吗$/,'');
  if(subject.length<2||subject.length>5||/所有|有人|谁|大家|他们/.test(subject)||
      goal!==subject+claim && goal!==subject+'也'+claim)return;
  return {state:{group,action,subject,forward},answer:forward
    ? '可以。'+subject+membership+'，按题设，'+subject+'也'+action+'。'
    : '不能断定。题设只说明所有'+group+'都'+action+'，没有说明只有'+group+'才会这样。'};
}
