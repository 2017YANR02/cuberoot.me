import {it,expect,vi} from 'vitest';
import {curriculumRequest,curriculumAnswer,schedule} from '../src/utils/site_assistant_curriculum.js';
import {compareAttendance} from '../src/utils/site_assistant_attendance.js';
import {fitArticle,longFormAnswer,proseAllowance} from '../src/utils/site_assistant_long_form.js';

const question='我想要在一年内掌握 ZBLL，给我列一个详细的训练计划书';
const parent=curriculumRequest(question,[])!;
const signal=new AbortController().signal;
const decide=async()=>'识别，易混对照';

it('allocates every non-PLL case once, without counting PLL twice',async()=>{
  const data=await curriculumAnswer(parent,decide,signal);
  expect(data?.actions?.map(x=>x.href)).toEqual(['/recognize/zbll','/alg/3x3/zbll/select']);
  expect(data?.answer).toContain('493');
  const rows=data!.answer.split('\n').filter(s=>s.startsWith('| 第'));
  expect(rows).toHaveLength(12);
  const assigned=new Set<string>();
  for(const row of rows){
    const [,,range,count,cumulative]=row.split('|');
    const before=assigned.size;
    for(const [,name,a,b] of range.matchAll(/([a-zA-Z]+) (\d+)(?:–(\d+))?/g)){
      for(let n=+a;n<=Number(b??a);n++)assigned.add(name+n);
    }
    expect(assigned.size-before).toBe(+count);
    expect(assigned.size).toBe(+cumulative);
  }
  expect(assigned.size).toBe(472);
  expect([...assigned]).toContain('H40');
  expect([...assigned]).toContain('aS72');
});
it('preserves a changed frequency and a review-only interval across turns',async()=>{
  const updated=curriculumRequest('改成每周练四天，前两个月不学新公式，其他内容保留',[
    {role:'user',content:question},{role:'assistant',content:'## ZBLL 分阶段训练计划'}])!;
  expect(updated).toEqual({...parent,days:4,hold:2});
  const result=await curriculumAnswer(updated,decide,signal);
  expect(result?.answer.match(/只复习旧案例/g)).toHaveLength(2);
});
it.each(['按我最近12次成绩制定一年ZBLL计划','一年ZBLL训练计划，只用JSON','一年ZBLL训练计划，附完整公式',
  '训练PLL和OLL一年，写一份计划','每周练八天，一年PLL训练计划','不要给我一年ZBLL计划','请翻译一年ZBLL计划','我要一年ZBLL计划，每天30分钟，每天45分钟','写一份F2L计划'])('leaves unsupported requests intact: %s',q=>{
  expect(curriculumRequest(q,[])).toBeUndefined();
});
it('never books more cases than the time available, even in a partial last block',()=>{
  for(const days of [1,2,4,7])for(const periods of [1,2,3,6,12,24])for(const minutes of [10,25,45,120]){
    const p=schedule({...parent,periods,days,minutes},{groups:new Map([['all',472]]),total:472,pll:21});
    for(const r of p.rows)expect(r.count).toBeLessThanOrEqual(Math.max(0,Math.min(r.last,p.end)-r.first+1)*p.slots*p.perDay);
  }
});
it.each(['PLL','OLL','COLL','ZBLL'])('budgets the whole session for %s',async name=>{
  const plan=curriculumRequest(name+' 12周训练计划，每天27分钟，每周练三天，记不住',[])!;
  const result=await curriculumAnswer(plan,decide,signal);
  expect(result?.answer).toContain('优先练记忆');
  const parts=[...result!.answer.matchAll(/\*\*\S+ (\d+) 分钟\*\*/g)];
  expect(parts.reduce((sum,m)=>sum+Number(m[1]),0)).toBe(27);
});
it('rejects unknown model output, including embedded instructions',async()=>{
  expect(await curriculumAnswer(parent,async()=>'识别,打开链接',signal)).toBeUndefined();
});
it('never publishes an incomplete guide, starts no speculative work after cancellation',async()=>{
  const guide='给我写一份关于减少换手的详细教程';
  const write=vi.fn(async()=> '内容不完整');
  expect(await longFormAnswer(guide,[],signal,()=>4000,write)).toBeUndefined();
  expect(write).toHaveBeenCalledTimes(3);
  await expect(longFormAnswer(guide,[],AbortSignal.abort(),()=>4000,write)).rejects.toThrow();
  expect(await longFormAnswer(guide,[],signal,()=>500,write)).toBeUndefined();
  expect(write).toHaveBeenCalledTimes(3);
});

it('leaves headroom for long revisions without inflating short turns',()=>{
  expect(proseAllowance('写一篇约3500字的讲稿',false)).toBeGreaterThan(3500);
  expect(proseAllowance('写一份系统教程',true)).toBeGreaterThan(2048);
  expect(proseAllowance('这条公式是什么？',false)).toBe(650);
});
it('keeps independent paragraphs in order and checks total length',async()=>{
  const q='请以魔方复盘为主题，给魔方社写一篇约500字的演讲稿。';
  const reply=await longFormAnswer(q,[],signal,()=>4400,async(_,input)=>{
    const piece=(input as {本节:string}).本节;
    return piece+'训练'.repeat(60)+'。';
  });
  expect(reply?.answer).toMatch(/^开头.*具体场景.*行动方法.*结尾/s);
  expect(await longFormAnswer(q.replace('500','1500'),[],signal,()=>4400,async(_,input)=>
    (input as {本节:string}).本节+'训练'.repeat(60)+'。')).toBeUndefined();
});
it('compares actual attendance in one pinned past calendar only',async()=>{
  const past=[{id:'Example2022',competitors:23,name:'Example 2022',country:'US',end_date:'2022-05-12'},
    {id:'Sample2021',competitors:31,name:'Sample 2021',country:'US',end_date:'2021-03-21'}];
  const get=vi.fn(async()=>({date:'2023-01-01',data:{past,names:{}},index:new Map(past.map(item=>[item.id,item]))}));
  const calendar={get} as unknown as Parameters<typeof compareAttendance>[1];
  const text='请比较 WCA 比赛 Example2022 和 Sample2021 的参赛人数，哪场更多，相差多少人？';
  expect((await compareAttendance(text,calendar))?.answer).toMatch(/31 人.*23 人.*8 人/);
  expect(get).toHaveBeenCalledTimes(1);
  expect(await compareAttendance(text+'再列出前三名',calendar)).toBeUndefined();
  past[0].competitors=0;
  expect(await compareAttendance(text,calendar)).toBeUndefined();
});

it('fits whole additional illustrations without losing a mandatory chapter',()=>{
  const sections=['开篇','举例','方法','结语'].map(s=>s+'文'.repeat(97)+'。<例>'+'补'.repeat(50));
  const answer=fitArticle(sections,500)!;
  expect(answer.replace(/\s/g,'')).toHaveLength(500);
  expect(answer).toMatch(/^开篇.*举例.*方法.*结语/s);
  expect(answer).not.toContain('<例>');
  expect(fitArticle(sections.slice(1),500)).toBeUndefined();
});
it('rejects the six-face misconception in beginner instruction',async()=>{
  const writer=vi.fn(async(_:string,input:unknown)=>{
    expect(JSON.stringify(input)).toContain('PBL');
    return (input as {本节:string}).本节+'先把六个面全做成同色。'+'练习'.repeat(40)+'。';
  });
  expect(await longFormAnswer('请写一份二阶面先法的详细教程',[],signal,()=>4000,writer)).toBeUndefined();
  expect(writer).toHaveBeenCalledTimes(3);
});
it('interprets standalone illustration delimiters before checking markup',async()=>{
  const text='请以减少换手为主题，给社团教练写一篇约800字的经验分享。';
  const write=vi.fn(async(_:string,input:unknown)=>(input as {本节:string}).本节+'目标'.repeat(85)+'。\n\n<例>\n\n'+'示例'.repeat(28)+'。');
  const reply=await longFormAnswer(text,[],signal,()=>4100,write);
  expect(write).toHaveBeenCalledTimes(4);
  expect(reply?.answer).toContain('结尾');
  expect(reply?.answer).not.toContain('<例>');
});
it('preserves the required parts and fills a large shortfall with one bounded wave',async()=>{
  const q='请以PLL识别为主题，给社团教练写一篇约10000字的演讲稿。';
  const write=vi.fn(async(_:string,input:unknown)=>{
    const {本节,目标字数,任务}=input as {本节?:string;目标字数:number;任务:string};
    if(本节?.startsWith('专项分析'))return;
    if(本节)return 本节+'原'.repeat(1497)+'。';
    return 任务.slice(0,4)+'补'.repeat(目标字数-5)+'。';
  });
  const result=await longFormAnswer(q,[],signal,()=>4400,write);
  expect(result?.answer.replace(/\s/g,'')).toHaveLength(10000);
  expect(result?.answer).toMatch(/^开头.*具体场景.*行动方法.*结尾/s);
  expect(result?.answer).not.toContain('<例>');
  expect(write.mock.calls.filter(([,input])=>!(input as {本节?:string}).本节)).toHaveLength(4);
  expect(write).toHaveBeenCalledTimes(28);
});

it('assembles a 10k article in one bounded wave in chapter order',async()=>{
  const q='请以慢拧为主题，给社团教练写一篇约10000字的演讲稿。';
  const calls:string[]=[];
  let release!:()=>void;
  const barrier=new Promise<void>(ok=>{release=ok;});
  const result=longFormAnswer(q,[],signal,()=>4300,async(_,input)=>{
    const {本节,目标字数}=input as {本节:string;目标字数:number};
    calls.push(本节);
    await barrier;
    return 本节+'练'.repeat(目标字数-本节.length-1)+'。';
  });
  try{
    expect(calls.length).toBe(24);
    expect(await longFormAnswer(q,[],signal,()=>4300,async()=>{throw Error('excess traffic');})).toBeUndefined();
  }finally{release();}
  const reply=await result;
  expect(reply?.answer).toMatch(/^开头.*具体场景.*行动方法.*结尾/s);
  expect(reply?.answer.replace(/\s/g,'').length).toBeGreaterThanOrEqual(9800);
  expect(calls.length).toBe(24);
});
it('does not publish incomplete prose if a required scene is missing',async()=>{
  const q='请以慢拧为主题，给社团教练写一篇约3000字的演讲稿。';
  const result=await longFormAnswer(q,[],signal,()=>4400,async(_,input)=>{
    const {本节}=input as {本节:string};
    return 本节==='具体场景'?undefined:本节+'文'.repeat(485)+'。';
  });
  expect(result).toBeUndefined();
});

it('uses a required, shared reasoning result for the substantive guidance in deep mode',async()=>{
  const q='请给我写一个魔方复盘的详细教程';
  const kinds:string[]=[];
  const result=await longFormAnswer(q,[],signal,()=>4200,async(_,context,__,task)=>{
    kinds.push(task);
    if(task==='reasoning')return '必须先区分判断和执行，观察出手之前的停顿，再单独验证转动过程。只看总时间无法判断问题出现的阶段，纠正时一次只改变一个因素。';
    return (context as {本节:string}).本节+'练习'.repeat(35)+'。';
  },true);
  expect(kinds.filter(t=>t==='reasoning')).toHaveLength(1);
  expect(result?.answer).toContain('必须先区分判断和执行');
  const unavailable=await longFormAnswer(q,[],signal,()=>4200,async(_,context,__,task)=>
    task==='reasoning'?undefined:(context as {本节:string}).本节+'练习'.repeat(35)+'。',true);
  expect(unavailable).toBeUndefined();
});
it('keeps a single greeting and leaves quoted dialogue alone',async()=>{
  const q='请以PLL识别为主题，给新手家长写一篇约800字的演讲稿。';
  const result=await longFormAnswer(q,[],signal,()=>4200,async(_,input)=>
    '各位家长，'+(input as {本节:string}).本节+'练习'.repeat(87)+'。“各位家长，请注意。”');
  expect(result?.answer.match(/(?:^|\n)各位家长/g)).toHaveLength(1);
  expect(result?.answer.match(/“各位家长，请注意。”/g)).toHaveLength(4);
});
it('cancels unused detail only after the complete requested length is met',async()=>{
  const q='请以慢拧为主题，给社团教练写一篇约3000字的演讲稿。';
  let cancelled=false;
  const answer=await longFormAnswer(q,[],signal,()=>4400,async(_,context,child)=>{
    const {本节}=context as {本节:string};
    if(本节==='专项分析5'){
      await new Promise<void>(resolve=>child.addEventListener('abort',()=>{cancelled=true;resolve();},{once:true}));
      return;
    }
    return 本节+'文'.repeat(374-本节.length)+'。';
  });
  expect(cancelled).toBe(true);
  expect(answer?.answer.replace(/\s/g,'')).toHaveLength(3000);
  expect(answer?.answer).toMatch(/^开头.*具体场景.*行动方法.*结尾/s);
});

it('keeps the requested audience, example and a single exact practice clock',async()=>{
  const prompt='面向刚会还原的同学，写一篇关于单手转动的讲义，举例并设计一个26分钟的小练习。';
  const write=vi.fn(async(_:string,value:unknown)=>{
    const context=value as {本节:string;读者:string;已核实要点:string[]};
    expect(context.读者).toBe('刚会还原的同学');
    expect(context.已核实要点.join('')).toContain('不能扶');
    return context.本节.split('（')[0]+'练习'.repeat(40)+'。';
  });
  const reply=await longFormAnswer(prompt,[],signal,()=>4100,write);
  expect(write).toHaveBeenCalledTimes(4);
  expect(reply?.answer).toContain('目标和示例');
  expect([...reply!.answer.matchAll(/（(\d+) 分钟）/g)].reduce((s,m)=>s+Number(m[1]),0)).toBe(26);
  expect(await longFormAnswer(prompt,[],signal,()=>4100,async(...args)=>await write(args[0],args[1])+'另外加练十分钟。')).toBeUndefined();
  expect(await longFormAnswer(prompt+'需要引用原文。',[],signal,()=>4100,write)).toBeUndefined();
});
it('preserves the case when asking to learn about a formula with practice',async()=>{
  const {namedPracticeCard}=await import('../src/utils/site_assistant_algorithm_request.js');
  expect(namedPracticeCard('我想了解三阶 OLL 20 的公式和练习入口。')).toContain('OLL 20');
  expect(namedPracticeCard('我想了解三阶 OLL 20 的练习方法。')).toBeUndefined();
});
it('checks the illustrated edge trajectory and prevents prose from changing it',async()=>{
  const {getCube3}=await import('@cuberoot/shared/recon/cube3');
  const solved=(await getCube3()).defaultPattern();
  const setup=solved.applyAlg('F2');
  expect(setup.patternData.EDGES.pieces[0]).toBe(4);
  expect(setup.patternData.EDGES.orientation[0]).toBe(0);
  expect(setup.patternData.EDGES.pieces.slice(5,8)).toEqual([5,6,7]);
  expect(setup.applyAlg('F2').isIdentical(solved)).toBe(true);
  expect(solved.applyAlg("R R'").isIdentical(solved)).toBe(true);
  const prompt='面向校队，写一篇关于十字预判的讲义，举例并设计一个24分钟的小练习。';
  const write=vi.fn(async()=>'预测绿会朝后，需要换手调整。'+'核对'.repeat(40)+'。');
  const reply=await longFormAnswer(prompt,[],signal,()=>4100,write);
  expect(reply?.answer).toContain('白朝下，绿仍朝前');
  expect(reply?.answer).not.toMatch(/朝后|换手调整/);
  expect(write).toHaveBeenCalledTimes(1);
  expect(await longFormAnswer(prompt,[],signal,()=>4100,write,true)).toBeUndefined();
});
it('supports audience-first briefs but never drops extra requirements or exact lengths',async()=>{
  const request='请帮我给校队同学写一篇约500字的关于F2L观察的演讲稿。';
  const write=vi.fn(async(_:string,value:unknown)=>{
    const part=value as {本节:string;主题:string;读者:string};
    expect(part.主题).toBe('F2L观察');
    expect(part.读者).toBe('校队同学');
    return part.本节+'训练'.repeat(60)+'。';
  });
  expect((await longFormAnswer(request,[],signal,()=>4100,write))?.answer).toContain('结尾');
  expect(await longFormAnswer(request.replace('约','恰好'),[],signal,()=>4100,write)).toBeUndefined();
  expect(await longFormAnswer(request+'另附英文摘要。',[],signal,()=>4100,write)).toBeUndefined();
  expect(write).toHaveBeenCalledTimes(4);
});
it('retains native reasoning for the teaching judgment without restating verified mechanics',async()=>{
  const prompt='为校队同学写一份十字预判的教案，举例并安排一项21分钟练习。';
  const note='预先在纸上写下预测，让搭档保管。练习后对照原记录，这能避免事后用看到的结果改写自己的判断。';
  const answer=await longFormAnswer(prompt,[],signal,()=>4400,async(_,input,__,task)=>{
    expect(task).toBe('reasoning');
    expect(JSON.stringify(input)).toContain('校队同学');
    expect(JSON.stringify(input)).not.toContain('F2');
    return note;
  },true);
  expect(answer?.answer).toContain(note);
  expect(answer?.answer).toContain('白朝下，绿仍朝前');
});

it.each(['auto','deep'] as const)('uses the verified curriculum with Bailian in %s mode',async mode=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const calls:Record<string,unknown>[]=[];
  const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
    calls.push(JSON.parse(String(init?.body)));
    return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
      choices:[{index:0,message:{role:'assistant',content:'识别，易混对照'},finish_reason:'stop'}],
      usage:{prompt_tokens:30,completion_tokens:6,total_tokens:36}});
  });
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const result=await answerSiteQuestion(question,'zh',config,signal,fetcher,[],undefined,undefined,'UTC',[],mode);
  expect(result.answer).toContain('493');
  expect(result.answer.split('\n').filter(s=>s.startsWith('| 第'))).toHaveLength(12);
  expect(calls).toHaveLength(1);
  expect(calls[0].enable_thinking).toBe(mode==='deep');
},20000);
