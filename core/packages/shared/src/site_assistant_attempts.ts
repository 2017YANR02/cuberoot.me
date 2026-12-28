// A parenthesized penalty belongs to the preceding time. Bare "+2" can be
// arithmetic or an already adjusted time and must stay with the planner.
const attempt = /^(\d{1,5}(?:\.\d{1,3})?)\s*(?:秒|seconds?|s)?\s*(\(\s*\+\s*2\s*(?:秒|seconds?|s)?\s*\))?$/i;
// A measurement has an optional circumstance, speaker and count. Move
// only the speaker, never a time, count or penalty, to canonical order.
function frameSubject(text:string) {
  // Reorder only a complete time/speaker prefix. Keep declared counts
  // and reject qualifiers such as 'fastest', 'excluding' or penalties.
  return text.replace(/^(?:我)?(?:昨晚|昨天|今早|早上|上午|下午|晚上|刚刚|刚才|今天)(?:我)?(?=连?续?(?:做|练|计|测|记|抄|拧|录))/,'我')
    .replace(/^我?(?:连续?|刚)?(?:做|练|抄下|录下|拧|测|记下)了?(?=这?[三五35](?:把|次))/,'测了')
    .replace(/^((?:我)?(?:测了|记录了|有)?这?[三五35](?:把|次))三阶(?=计时|用时|成绩)/,'$1')
    .replace(/^((?:(?:今天|这次|刚才|三阶)?(?:训练|计时|练习)(?:时|中|里)))\s*我(?=(?:有|测|记|计))/, '我$1')
    .replace(/^(三阶)?这(?:一)?[轮组]的?(?=成绩|用时|时间)/,'$1');
}
const practice = /^(?:我(?:的|在)?)?(?:这次|今天|刚才?)?(?:三阶的?)?(?:练习|训练|计时)?(?:中|时|里|的)?(?:有|记录了?|测了|计了|记下了?|测得)?(?:以下|如下|下列|这组|这)?\s*(?:([三五]|\d{1,4})\s*(?:次|把|个))?\s*(?:计时(?:成绩|结果)?|成绩|用时|时间)?\s*[,、]?\s*(?:分别|依次)?(?:为|是|拧了|用时|耗时|测得)?\s*:?\s*(?=DN[FS]|\d)/i;
const ask = /[,。.;]?\s*(?:请|帮我|请帮我)?(?:算一下|求|计算|算)?\s*(?:我的|这组的?)?\s*(平均(?:成绩|值)?|[am]o\d{1,4})\s*(?:是|为)?(?:多少秒?|怎么算)?呢?[?。.!]?$/i;

export function readPracticeAttempts(question:string) {
  if(!/(?:三|五|\d{1,4})(?:次|把)(?:用时|成绩)?(?:分别|依次)|[+＋]\s*[2２]|练习|训练|计时|去(?:掉)?(?:头尾|最高最低|最好最差)|WCA\s*平均|(?:计了|记录了?|测了|记下了?|测得|^这(?:一)?[轮组]的?)(?:以下|如下|下列|这组|这)?[三五\d]+(?:次|把)/i.test(question))return;
  // Normalize an explicitly trimmed metric before reading attempts. Do not
  // discard penalties, count declarations, or other instructions.
  const text=question.normalize('NFKC').trim().replace(/\s+/g,' ')
    .replace(/(?:按)?去(?:掉)?(?:头尾|最高最低|最好最差|两端)(?:的)?(?:算|求|计算)?\s*(?:五次)?(?:平均(?:值)?|ao5)(?=[?。.!]?$)/i,'Ao5')
    .replace(/WCA\s*平均(?:几秒|是多少)?(?=[?。.!]?$)/i,'Ao5')
    .replace(/^(?:请|帮我|帮忙)?(?:求|计算|算|结算)?(?:一下)?(?:这一组|这组|这一轮|这轮)(?:的)?(?=\s*(?:[三五]?次|[三五]?把|成绩|用时|\d))/,'')
    .replace(/^我刚(?=计时|练习|训练)/,'我刚才');
  const prefix=/^(?:请|帮我|请帮我)?(?:计算|算一下|求|算)?\s*([am]o\d{1,4})\s*:\s*/i.exec(text)
    ?? /^what(?:'s| is) (?:the )?(ao\d{1,4}|mo\d{1,4}|average|mean) (?:of|for) /i.exec(text);
  let list:string, metric:string, declared:string|undefined;
  if(prefix){
    metric=prefix[1];
    list=text.slice(prefix[0].length).replace(/[?。.]$/,'');
  }else{
    const body=frameSubject(text);
    const intro=practice.exec(body);
    const request=ask.exec(body);
    if(!intro || !request)return;
    metric=request[1];
    declared=intro[1];
    list=body.slice(intro[0].length,request.index);
  }
  const tokens=list.split(/\s*(?:,\s*and\b|[,、和及]|\band\b)\s*/i);
  const n=tokens.length;
  const size=/^[am]o(\d+)$/i.exec(metric);
  if(n<3 || n>1000)return;
  const count=declared==='五'?5:declared==='三'?3:Number(declared);
  if(declared && count!==n)return;
  if(size ? Number(size[1])!==n : n!==3 && n!==5)return;
  const trimmed=/^ao/i.test(metric) || (n===5 && !/^(?:mo|mean)/i.test(metric));
  if(trimmed && n<5)return;
  if(!/\d\.\d|秒|seconds?|\ds\b|DN[FS]|\+\s*2/i.test(list))return;
  const inputs:string[]=[],original:string[]=[];
  for(const token of tokens){
    const value=token.trim();
    if(/^DN[FS]$/i.test(value)){
      inputs.push(value.toUpperCase());
      original.push(value.toUpperCase());
      continue;
    }
    const time=attempt.exec(value);
    if(!time)return;
    const ms=Math.round(Number(time[1])*1000);
    const adjusted=ms+(time[2]?2000:0);
    if(ms<=0 || adjusted>86400000)return;
    original.push(time[1]);
    inputs.push(time[2]?(adjusted/1000).toFixed(adjusted%10?3:2):time[1]);
  }
  return {inputs,original,trimmed};
}
