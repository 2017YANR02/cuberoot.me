// A parenthesized penalty belongs to the preceding time. Bare "+2" can be
// arithmetic or an already adjusted time and must stay with the planner.
const attempt = /^(\d{1,5}(?:\.\d{1,3})?)\s*(?:秒|seconds?|s)?\s*(\(\s*\+\s*2\s*(?:秒|seconds?|s)?\s*\))?$/i;
const practice = /^(?:我(?:的|在)?)?(?:这次|今天|刚才)?(?:三阶)?(?:练习|训练|计时)?(?:中|时|里)?(?:有|记录了|测了|这)?\s*(?:([三五]|\d{1,4})\s*(?:次|把|个))?\s*(?:成绩|用时|时间)?\s*[,、]?\s*(?:分别|依次)?(?:为|是)?\s*:?\s*(?=DN[FS]|\d)/i;
const ask = /[,。.;]?\s*(?:请|帮我|请帮我)?(?:算一下|求|计算|算)?(?:我的|这组的?)?\s*(平均(?:成绩|值)?|[am]o\d{1,4})\s*(?:是|为)?(?:多少秒?|怎么算)?呢?[?。.!]?$/i;

export function readPracticeAttempts(question:string) {
  if(!/[+＋]\s*[2２]|练习|训练|计时/.test(question))return;
  const text=question.normalize('NFKC').trim().replace(/\s+/g,' ');
  const prefix=/^(?:请|帮我|请帮我)?(?:计算|算一下|求|算)?\s*([am]o\d{1,4})\s*:\s*/i.exec(text)
    ?? /^what(?:'s| is) (?:the )?(ao\d{1,4}|mo\d{1,4}|average|mean) (?:of|for) /i.exec(text);
  let list:string, metric:string, declared:string|undefined;
  if(prefix){
    metric=prefix[1];
    list=text.slice(prefix[0].length).replace(/[?。.]$/,'');
  }else{
    const intro=practice.exec(text);
    const request=ask.exec(text);
    if(!intro || !request)return;
    metric=request[1];
    declared=intro[1];
    list=text.slice(intro[0].length,request.index);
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
