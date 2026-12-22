import {it,expect} from 'vitest';
import {knowledgeGeneration,validatedPublication} from '../src/utils/site_assistant_knowledge.js';
import {publishedPageReader} from '../src/utils/site_assistant_published.js';
import {currentClock,revisionIssues,followUpFocus} from '../src/utils/site_assistant_revision_state.js';
import {quantityGraph,resolveQuantityEdits} from '../src/utils/site_assistant_quantity_graph.js';

it('refreshes nested edits under a reused release and rejects a subsequently private URL',()=>{
  const section={id:'step',title:'使用说明',text:'原说明',path:['入门']};
  const page={lang:'zh',href:'/wiki',title:'页面',text:'摘要',sections:[section]};
  const live={releaseId:'dev',updated:'2026-01-01T00:00:00Z',pages:[page]};
  const before=validatedPublication(live);
  section.text='修订说明';
  section.path[0]='更新';
  const after=validatedPublication(live);
  expect(knowledgeGeneration(after)).not.toBe(knowledgeGeneration(before));
  expect(before.pages[0].sections?.[0].text).toBe('原说明');
  expect(validatedPublication(after)).toBe(after);
  expect(Object.isFrozen(after.pages[0].sections?.[0].path)).toBe(true);
  page.href='/account';
  expect(()=>validatedPublication(live)).toThrow();
});

it('does not promote a slow previous response over an explicit refresh',async()=>{
  const read=publishedPageReader<string>();
  let resolve!:(value:Response)=>void;
  const old=read(()=>new Promise(done=>{resolve=done}),r=>r.text());
  const fresh=await read(async()=>new Response('v2',{headers:{etag:'"2"'}}),r=>r.text(),true);
  resolve(new Response('v1',{headers:{etag:'"1"'}}));
  await old;
  expect(fresh).toBe('v2');
  expect(await read(async tag=>{
    expect(tag).toBe('"2"');
    return new Response(null,{status:304});
  },r=>r.text())).toBe('v2');
});


it('replays clock substitutions and shifts once across translation, even for two equal edits',()=>{
 const frame={source:'写条通知，周四早上8:20开会。',changes:['向后推20分钟。','提前半小时。'],question:'把新通知翻成英文。'};
 expect(currentClock(frame)).toBe('08:10');
 expect(revisionIssues(frame,'See you at 8:10 am on Thursday.')).toEqual([]);
 expect(revisionIssues(frame,'See you at 7:40 am on Thursday.')).not.toEqual([]);
 expect(currentClock({...frame,question:'提前半小时。'})).toBe('07:40');
 expect(currentClock({...frame,question:'改为下午两点。'})).toBe('14:00');
 expect(currentClock({...frame,question:'现在改到22:60。'})).toBeUndefined();
});
it('never invents a second appointment or assumes a clock when a range is present',()=>{
 const f={source:'写个邀请，具体时间待定。',changes:['确定下午五点开始'],question:'最新一版改成英文。'};
 expect(revisionIssues(f,'The event begins at 5 pm, with end time undetermined.')).not.toEqual([]);
 expect(currentClock({...f,source:'周五09:00到12:00，请写通知。'})).toBeUndefined();
 expect(currentClock({...f,question:'请提前10分钟到场。'})).toBeUndefined();
});
it('treats the last unresolved query as a referent, never a premise or a forced new subject',()=>{
 const base=['蓝灯亮能开机吗？','黄灯亮能否开机？'];
 expect(followUpFocus([...base,'现在还要接入电源呢？'])?.priorQuestion).toBe(base[1]);
 expect(followUpFocus([...base,'回到最早的条件呢？'])).toBeUndefined();
 expect(followUpFocus([...base,'换个话题，测温怎样做？'])).toBeUndefined();
});


it('recomputes dependencies and detaches only a directly replaced node',()=>{
 const base='周一读20页，周二比周一多7页，周三是周二的三倍，周三几页？';
 const steps=[base,'把周一改为18页，其余不变，问周三。','三天合起来几页？'];
 expect(quantityGraph(steps)?.value).toBe('118页');
 expect(quantityGraph([...steps,'把周三改成70页，总数减少几页？'])?.value).toBe('5页');
 expect(quantityGraph([...steps,'把周三改成70页，问周三。','周一改成30页，合计几页？'])?.value).toBe('137页');
 expect(quantityGraph([...steps,'把周三改成70件，问周三。'])).toBeUndefined();
 expect(quantityGraph([...steps,'周一增加10页，另计周四。'])).toBeUndefined();
});
it('does not treat a share or a reported ratio as the state total',()=>{
 const q=['甲和乙数量比为3:2，总计100件，甲几件？','再补进8件乙，报最简比。'];
 expect(quantityGraph(q)?.value).toBe('5:4');
 expect(quantityGraph([...q,'乙占总量几分之几？'])?.value).toBe('4/9');
 expect(quantityGraph([...q,'乙占总量几分之几？','从甲拿走11件，两者还差几件？'])?.value).toBe('1件');
 expect(quantityGraph([...q,'甲拿走100件，两者还差几件？'])).toBeUndefined();
});
it('reconciles totals across generated independent changes',()=>{
 for(const a of [2,17,39,111])for(const diff of [1,3,9])for(const m of [2,4,7]){
   const result=quantityGraph(['甲生产10台，乙比甲多'+diff+'台，丙为乙的'+m+'倍，一共多少台？','甲改为'+a+'台，总计多少台？']);
   expect(result?.value).toBe((a*(2+m)+diff*(m+1))+'台');
 }
});


it('asks about an unbound edit, then resolves the target without consuming a projection',()=>{
 const seq=['甲有24件，乙有16件，合计几件？','改为26件。'];
 const result=resolveQuantityEdits(seq);
 if(result?.kind!=='ask')throw Error('Expected candidates');
 expect(result.options.map(o=>o.label)).toEqual(['甲','乙']);
 for(const item of ['第二项','乙',result.options[1].reply]){
   expect(resolveQuantityEdits([...seq,item])).toMatchObject({kind:'computed',value:'50件'});
   expect(resolveQuantityEdits([...seq,item,'两者还差几件？'])).toMatchObject({value:'2件'});
 }
 expect(resolveQuantityEdits([...seq,'甲改为8件'])).toMatchObject({value:'24件'});
 expect(resolveQuantityEdits([...seq,'第三个'])).toBeUndefined();
 expect(resolveQuantityEdits([...seq,'另一个话题，查询最新排名。'])).toBeUndefined();
});
it('keeps both operand identities in symmetric gap questions after a clarification',()=>{
 const seq=['甲有31张，乙有16张，一共多少张？','改成27张。','第二项'];
 for(const q of ['甲和乙还差几张？','乙与甲相差多少张？','甲乙差多少张？']){
   expect(resolveQuantityEdits([...seq,q])).toMatchObject({kind:'computed',value:'4张'});
 }
 expect(resolveQuantityEdits([...seq,'甲跟丙差几张？'])).toBeUndefined();
});

it('coalesces reordered envelopes but retains operand order and separate evidence checks',async()=>{
 const {scopedComposer}=await import('../src/utils/site_assistant_capabilities.js');
 let calls=0;
 const run=scopedComposer(async()=>String(++calls),{repaired:false});
 const x={question:'q',history:['a','b']};
 expect(await Promise.all([run('write',x),run('write',{history:x.history,question:'q'})])).toEqual(['1','1']);
 expect(await run('write',{...x,history:['b','a']})).toBe('2');
 const repair={...x,issues:['format']};
 expect(await Promise.all([run('fix',repair,true),run('fix',repair,true),run('edit',repair,true)])).toEqual(['3','3',undefined]);
 expect(await run('verify',x,true)).toBe('4');
 expect(await run('new evidence',{...x,evidence:[1]},true)).toBe('5');
 expect(calls).toBe(5);
});
it('evicts unavailable and failed calls without releasing a successful repair',async()=>{
 const {scopedComposer}=await import('../src/utils/site_assistant_capabilities.js');
 let calls=0;
 const run=scopedComposer(async()=>{
   if(++calls===1)throw Error('transport');
   if(calls===3)return 'fixed';
 },{repaired:false});
 const edit=()=>run('edit',{issues:['units']},true);
 await expect(edit()).rejects.toThrow('transport');
 expect(await edit()).toBeUndefined();
 expect(await edit()).toBe('fixed');
 expect(await edit()).toBe('fixed');
 expect(calls).toBe(3);
});

it('rejects conflicting extra clocks in a single final revision',()=>{
 const frame={source:'写通知，14:30开场',changes:['顺延半小时'],question:'改成英文'};
 expect(revisionIssues(frame,'The event starts at 3 pm.')).toEqual([]);
 expect(revisionIssues(frame,'Starts 2:30 pm. Starts 3 pm.')).not.toEqual([]);
});
it('keeps a request for attribution distinct from supplied research',async()=>{
 const {unsupportedClaims}=await import('../src/utils/site_assistant_dialogue_frame.js');
 for(const question of ['请根据前面情况推断。','有没有研究表明蓝色比较好？','这个研究设计可靠吗？']){
   expect(unsupportedClaims([question],'研究显示蓝色比较好。')).not.toEqual([]);
   expect(unsupportedClaims([question],'没有研究显示蓝色比较好。')).toEqual([]);
 }
 expect(unsupportedClaims(['原文写着研究显示结果有差异。','请压缩。'],'研究显示有差异。')).toEqual([]);
});
it('permits shared noun ellipsis without dropping differing qualifiers',()=>{
 const rows=['甲豆与乙豆的重量比为7:3，合计80千克，甲豆多少？','再从甲豆移出32千克，甲乙还差多少？'];
 expect(quantityGraph(rows)?.value).toBe('0千克');
 expect(quantityGraph(rows.map(s=>s.replace('乙豆','乙米')))).toBeUndefined();
});
it('separates explanation from numeric projection and checks which way an extreme pulls',async()=>{
 const {sampleState,sampleInfluence,sampleExplanationIssues}=await import('../src/utils/site_assistant_sample_state.js');
 const {projectMeasures}=await import('../src/utils/site_assistant_projections.js');
 for(const [values,extreme,direction] of [['13、11、16、12、78',78,'拉高'],['1、32、35、33、37',1,'拉低']] as const){
   const first='数据'+values+'，中位数是多少？';
   const q='平均数能代表典型值吗？';
   const state=sampleState([first,q])!;
   expect(projectMeasures([first,q])).toBeUndefined();
   expect(projectMeasures([first,'平均数呢？'])).toBeDefined();
   expect(sampleInfluence(state)).toMatchObject({extreme,direction});
   expect(sampleExplanationIssues(q,state,'26')).not.toEqual([]);
   expect(sampleExplanationIssues(q,state,extreme+'会'+direction+'平均数。')).toEqual([]);
   expect(sampleExplanationIssues(q,state,extreme+'会'+(direction==='拉高'?'拉低':'拉高')+'平均数。')).not.toEqual([]);
 }
 expect(sampleInfluence(sampleState(['数据1、2、3、4、5，中位数是多少？'])!)).toBeUndefined();
});

it('applies labelled quantity edits before renaming and preserves independent fields',async()=>{
 const {materialEdits}=await import('../src/utils/site_assistant_grounding.js');
 const {factConstraints}=await import('../src/utils/site_assistant_execution_plan.js');
 const q='报名通知，名额18人，备份18人，开场时间未定。';
 expect(materialEdits([q,'名额改成27，其他不动。','备份改成20人。']).material).toBe('报名通知，名额27人，备份20人，开场时间未定。');
 expect(factConstraints(q,['确定下午四点开始。']).pending).toBe(false);
 expect(factConstraints(q,['如果确定下午四点呢？']).pending).toBe(true);
});
it('uses the explicit cumulative repetition count for a single named face',async()=>{
 const {facePowers}=await import('../src/utils/site_assistant_notation_reading.js');
 expect(facePowers("再接两个 L'，合计四遍会怎样？")).toContain('回到');
 expect(facePowers("又做2个 U，一共10次结果如何？")).toContain('180');
 expect(facePowers("又做2个 U，一共1次结果如何？")).toBeUndefined();
 expect(facePowers('又转2次 R U，一共4次结果如何？')).toBeUndefined();
});

it('distinguishes a shift in the calendar anchor from editing the duration and resetting the anchor',async()=>{
 const {versionedProjection:v}=await import('../src/utils/site_assistant_versions.js');
 const q=['周二为第1天，连续排班6天，最后一天星期几？','开工向前挪两天，末日周几？','总长度变成8天，末日呢？','还原开始那天，末日呢？'];
 expect(q.map((_,i)=>v(q.slice(0,i+1))?.value)).toEqual(['周日','周五','周日','周二']);
 expect(v([...q,'结束推迟两天，周末跳过'])).toBeUndefined();
});

it('keeps a constant instant when switching cities and permits signed motion through midnight',async()=>{
 const {localClock}=await import('../src/utils/site_assistant_measures.js');
 const q=['甲城比乙城早3小时，乙城周二20:45时，甲城星期几几点？','再过去100分钟，报甲城。','同时乙城呢，日期也写上。','由此往前推半小时，甲城当时几点星期几？'];
 expect(q.map((_,i)=>localClock(q.slice(0,i+1))?.value)).toEqual(['甲城周二23:45','甲城周三01:25','乙城周二22:25','甲城周三00:55']);
 expect(localClock([...q,'同时丙城呢？'])).toBeUndefined();
});

it('conserves fixed reservations across compartment edits, unit changes and split count changes',async()=>{
 const {versionedProjection:v}=await import('../src/utils/site_assistant_versions.js');
 const q=['会议总共100分钟，准备占10，整理10，其余分成相等的四段，每段多久？','整理减少5分钟后均分为五段，每段多长？','改为两段，其他照第二版，每段几分几秒？','只把准备时间再加1分钟，每段还有多久？'];
 expect(q.map((_,i)=>v(q.slice(0,i+1))?.value)).toEqual(['20分钟','17分钟','42分30秒','42分钟']);
 expect(v([...q,'准备减少30分钟，每段多长？'])).toBeUndefined();
});

it('retains submission buckets and switches the projection without mutating them',async()=>{
 const {versionedProjection:v}=await import('../src/utils/site_assistant_versions.js');
 const q=['收集40份问卷，其中4人各提交两次，其他人只提交一次，共有多少人？','其中3人实际交了三次，总份数没变，再算人数。','若一人只留一份，要去掉多少份？','去重后留下的是几份？'];
 expect(q.map((_,i)=>v(q.slice(0,i+1))?.value)).toEqual(['36人','33人','7份','33份']);
 expect(v([q[0],q[1].replace('3人','5人')])).toBeUndefined();
});

it('separates topic coaching, recognition links and registered algorithm directories',async()=>{
 const {catalogRequest}=await import('../src/utils/site_assistant_navigation.js');
 const {techniqueContext}=await import('../src/utils/site_assistant_capabilities.js');
 expect(catalogRequest('想去本站的三阶模拟器，给我入口。',[])?.href).toBe('/sim');
 expect(catalogRequest('改为 PLL 公式列表',[])?.href).toBe('/alg/3x3/pll');
 expect(catalogRequest('想练 OLL 识别，给对应训练页而非公式列表',[])?.href).toBe('/recognize/oll');
 expect(techniqueContext(['魔方十字怎么练？'],'如何减少停顿？')).toBe(true);
 expect(techniqueContext(['魔方十字怎么练？'],'给个练习入口')).toBe(false);
 expect(techniqueContext(['魔方十字怎么练？'],'如何训练跑步？')).toBe(false);
 expect(techniqueContext([],'介绍 OLL，再给我公式卡片')).toBe(false);
});

it('conserves measured work across rate, duration and precision changes',async()=>{
 const {versionedProjection:v}=await import('../src/utils/site_assistant_versions.js');
 const q=['节拍器每分钟80拍，持续3分30秒共几拍？','改为每分钟110拍，保持这个时长。','要保持最初的拍数，按现在的速度要几分钟？'];
 expect(v(q.slice(0,2))?.value).toBe('385拍');
 expect(v(q)).toBeUndefined();
 q[1]='改为每分钟140拍，保持这个时长。';
 expect(v(q)?.value).toBe('2分钟');
 expect(v([...q,'若只给84秒，最少要调到多少拍每分？'])?.value).toBe('200拍/分钟');
 const pages=['打印机每分钟印20页，持续工作6分30秒一共几页？','升级到每分钟26页，印同样多需几分钟？'];
 expect(v([...pages,'新机节省了多少秒？'])?.value).toBe('90秒');
 expect(v([...pages,'新机节省了多少元？'])).toBeUndefined();
 expect(v([pages[0],'改成每分钟24页。'])).toBeUndefined();
});

it('separates viewing direction, single turn angle and repeated sequences',async()=>{
 const {facePowers}=await import('../src/utils/site_assistant_notation_reading.js');
 expect(facePowers("手顺里的 L' 应怎样看方向才不容易弄反？")).toContain('逆时针转90');
 expect(facePowers('F2 需要从该视角转多少度？')).toContain('180');
 expect(facePowers("F2 R' 怎么看方向？")).toBeUndefined();
});

it('detects opposite predicates and unit contradictions without rewriting cited drafts',async()=>{
 const {checkTurn}=await import('../src/utils/site_assistant_decision.js');
 for(const a of ['一致。检验后两者不同。','周五 23:65 开始。','两种方法相差8元。50-30=20元。','甲是乙的充分条件，但乙不是甲的必要条件。']){
   expect(checkTurn(undefined,'结论是什么？',a,[])).not.toEqual([]);
 }
 expect(checkTurn(undefined,'请原文引用。','一致。检验后两者不同。',[])).toEqual([]);
});

it('distinguishes hypothetical equalization from mutations and rejects inconsistent inventories',async()=>{
 const {versionedProjection:v}=await import('../src/utils/site_assistant_versions.js');
 const root='箱中只有甲书和乙书，共38本，乙书比甲书少8本，甲书有几本？';
 const edits=[root,'又放入5本乙书，两种相差多少本？','还需要增加几本乙书才能相等？'];
 expect(v([root])?.value).toBe('23本');
 expect(v(edits)?.value).toBe('3本');
 expect(v([...edits,'改成取出甲书追平呢？'])?.value).toBe('3本');
 expect(v([...edits,'改成取出乙书追平呢？'])).toBeUndefined();
 expect(v([root.replace('38','37')])).toBeUndefined();
 expect(v([...edits,'取出19本甲书并改名，差几本？'])).toBeUndefined();
 expect(v([...edits,'拿走24本甲书，差几本？'])).toBeUndefined();
});

it('checks implication direction through framing text and quotation marks',async()=>{
 const {checkTurn}=await import('../src/utils/site_assistant_decision.js');
 expect(checkTurn(undefined,'能推出吗？','已知“入场”是“持票”的充分条件，但持票不是入场的必要条件。',[])).not.toEqual([]);
 expect(checkTurn(undefined,'能推出吗？','已知入场是持票的充分条件，但持票不是入场的充分条件。',[])).toEqual([]);
});

it('checks the conclusion against the active proposition, not merely the last polarity',async()=>{
 const {checkTurn,measurementConstraints}=await import('../src/utils/site_assistant_decision.js');
 const prior=[{role:'user' as const,content:'从合格还能推出它已登记吗？'}];
 const answer='不能。若合格则入围。因此，由合格能推出它已登记。';
 expect(checkTurn(undefined,'补一条入围都登记，重答上一问。',answer,prior)).not.toEqual([]);
 expect(checkTurn(undefined,'从合格还能推出它已报名吗？',answer,[])).toEqual([]);
 expect(checkTurn(undefined,'原文引用。',answer,prior)).toEqual([]);
 expect(measurementConstraints('怎样设计冷却实验？')).toContain('重复');
 expect(measurementConstraints('沸点一定是100度？')).toContain('外压');
 expect(measurementConstraints('把实验步骤翻译成英文')).toBe('');
});

it('retains drill scope on angle assessments and binds bilingual terms to a single subject',async()=>{
 const {dictionarySubject}=await import('../src/utils/site_assistant_capabilities.js');
 const {stageExercise}=await import('../src/utils/site_assistant_response_plan.js');
 expect(dictionarySubject('给初学者解释一下魔方中的预判是什么含义，英文怎么说？')).toBe('预判');
 const plan={context:['练习OLL识别，怎么改变观察方向？'],operation:'drill' as const,question:'怎么查出哪个角度是弱项？'};
 expect(stageExercise(plan)?.answer).toContain('该角度测试数');
 expect(stageExercise({...plan,question:'我只练执行速度'})).toBeUndefined();
});

it('requires relevant measurement controls while allowing narrowly scoped requests',async()=>{
 const {checkTurn}=await import('../src/utils/site_assistant_decision.js');
 const inspect=(q:string,a:string)=>checkTurn(undefined,q,a,[]);
 const q='怎样设计对照实验比较两杯水降温的快慢？';
 expect(inspect(q,'取两杯同初温的水，等时间测温。')).not.toEqual([]);
 expect(inspect(q,'取两杯等量、同初温的水，用同款容器，等时测温并重复实验。')).toEqual([]);
 expect(inspect('请翻译这段实验。','取两杯水。')).toEqual([]);
 expect(inspect('冰和水共存时温度是0度需要什么条件？','只需标准气压。')).not.toEqual([]);
 expect(inspect('如何验证弹簧拉力随长度变化？','测原长后逐步拉伸，读力的示数。')).not.toEqual([]);
});

it('recognizes independent samples and checks claims about uncertainty clause by clause',async()=>{
 const {checkTurn}=await import('../src/utils/site_assistant_decision.js');
 const q='如何设计保温杯对照实验？';
 expect(checkTurn(undefined,q,'两组各取多个独立样品，装等量同初温热水，在相同环境等时比较平均温降。',[])).toEqual([]);
 expect(checkTurn(undefined,q,'不能改变环境，重复测量即可排除偶然误差。',[])).not.toEqual([]);
 expect(checkTurn(undefined,q,'重复测量取平均能减弱波动，但不能排除偶然误差。',[])).toEqual([]);
});
