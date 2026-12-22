import {answerSiteQuestion} from "../src/utils/site_assistant.js";
import {readTransaction} from "../src/utils/site_assistant_turn_transaction.js";
import {semanticThread,inferenceIssues} from '../src/utils/site_assistant_semantic_thread.js';
import {it,expect} from 'vitest';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {assistantAnswerContext,parseAssistantContext,rememberAssistantConversation,rememberQueryScope,type QueryScope,type AssistantContext} from '../src/utils/site_assistant_context.js';
import {coversTask,updateAssistantMemory,committedPrefix,type AssistantMemory} from '../src/utils/site_assistant_memory.js';
import {resolveConditions,conflictingBinding} from '../src/utils/site_assistant_condition_frame.js';
import {checkTurn,unequalChain,equalityConflict} from '../src/utils/site_assistant_decision.js';
import {draftProjection} from '../src/utils/site_assistant_response_frame.js';
import {verifiedReduction,resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {learningView} from '../src/utils/site_assistant_navigation.js';
import {calculationText} from '../src/utils/site_assistant_operand_frame.js';
import {replayMeasures} from '../src/utils/site_assistant_measures.js';
import {discreteProjection} from '../src/utils/site_assistant_discrete_projection.js';
import {withClarificationOptions} from '../src/utils/site_assistant_clarification.js';
import {methodContract,collectionLineage,editorialLineage,editorialPolicy,experimentLineage,focusProjection,inquiryFocus,localAdvice,operandLineage,revisionPolicy,scopedUndo} from '../src/utils/site_assistant_operand_lineage.js';
import {contradictsMechanics,briefEditorial,inheritedConcepts,localRead} from '../src/utils/site_assistant_local_read.js';

function save(prior:AssistantContext|undefined,scope:QueryScope,question='更改条件'){
  const answer=rememberAssistantConversation({answer:'已计算',sources:[]},question,[],prior);
  rememberQueryScope(answer,scope);
  return parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(answer))))!;
}
const query=(priorContext:AssistantContext,question='撤销上一步')=>
  interpretAssistantTask({priorContext,question,history:[],timeZone:'UTC',lang:'zh'});
it('commits only distinct snapshots and pops one revision per undo after reload',()=>{
  const start:QueryScope={kind:'sample',values:[3,6,9],original:[3,6,9],measures:['sum']};
  const middle={...start,values:[6,6,9]};
  const end={...start,values:[6,6,6]};
  const prior=save(save(save(save(undefined,start),middle),end),end);
  const task=query(prior);
  expect(task.sample?.scope).toEqual(middle);
  expect(task.average).toContain('21');
  const next=save(prior,task.sample!.scope,'撤销上一步');
  expect(query(next).sample?.scope).toEqual(start);
  expect(prior.queryScope).toEqual(end);
  expect(query(prior,'新话题，求平均数').state.active).toBeUndefined();
});
it('replays a worksheet from typed inputs and keeps zero length windows',()=>{
  const initial:QueryScope={kind:'practice-target',times:[800,900,null,700],limit:900,inclusive:true,width:2,metric:'segment-windows'};
  const prior=save(save(undefined,initial),{...initial,width:3});
  expect(query(prior).dialogue?.answer).toBe('1-2:1,4-4:0');
  expect(query(prior,'能否撤销上一步？').dialogue).toBeUndefined();
});
it('extends only exact contiguous turns and ignores truncated or sibling history',()=>{
  let memory:AssistantMemory|undefined;
  const history=Array.from({length:13},(_,i)=>'把人数改为'+(10+i)+'人，其他不变').flatMap(content=>{
    memory=updateAssistantMemory(memory,[],content,'已算完',[]);
    return [{role:'user' as const,content},{role:'assistant' as const,content:'已算完'}];
  });
  const recent=history.slice(-10);
  expect(committedPrefix(memory,recent)).toEqual(history.slice(0,-10));
  expect(committedPrefix(memory,[...recent.slice(0,-1),{role:'assistant',content:'其他答复'}])).toEqual([]);
  memory!.episodes.at(-6)!.passages[0].omitted=true;
  expect(committedPrefix(memory,recent)).toEqual([]);
});

it('binds a declared field through edits and checks invented quantities independently',()=>{
  const conditions=resolveConditions(['票价为18元，座位是40个','如果票价改为3元呢？','票价改成15元','座位改为35个']);
  expect(conditions.superseded).toEqual([{key:'票价',value:'18元'},{key:'座位',value:'40个'}]);
  expect(conflictingBinding(conditions,'当前票价为21元。')).toBe(true);
  expect(conflictingBinding(conditions,'原票价为18元，票价为15.00元。如果座位是30个呢？')).toBe(false);
  expect(conflictingBinding(conditions,'票价为1500分。')).toBe(false);
});
it('does not record failed mutations or undo into an unrelated dataset',()=>{
  const scope:QueryScope={kind:'sample',values:[7,3,2],original:[7,3,2],measures:['sum']};
  const prior=save(undefined,scope);
  const failed=rememberAssistantConversation({answer:'请求失败',sources:[]},'更改',[],prior);
  rememberQueryScope(failed,{...scope,values:[1,3,2]});
  expect(assistantAnswerContext(failed)?.queryScope).toEqual(scope);
  expect(save(prior,{...scope,original:[4,5,2],values:[4,5,2]}).revisions).toBeUndefined();
});
it('checks all intermediate steps by exact arithmetic independent of routing',()=>{
  for(let k=1;k<30;k++){
    expect(equalityConflict('核算','结果：'+k+'×3÷6='+k+'/2='+k/2)).toBe(false);
    expect(equalityConflict('核算',k+'×3÷6='+(k+1)+'/2='+k/2)).toBe(true);
  }
  expect(equalityConflict('保留两位','1/3=0.33')).toBe(false);
  expect(equalityConflict('试算','0.1+0.2=0.3')).toBe(false);
  expect(equalityConflict('翻译','4+4=6')).toBe(false);
  expect(equalityConflict('验算','\\(1+\\frac{3}{4}=1.5\\)')).toBe(true);
});

it('permits a compact continuation only for a fully matched branch without external facts',()=>{
  const q='测量两组质量，甲组22克，乙组14克。谁更重？';
  const memory=updateAssistantMemory(undefined,[],q,'甲组',[]);
  const history=[{role:'user' as const,content:q},{role:'assistant' as const,content:'甲组'}];
  expect(coversTask(memory,history,[q])).toBe(true);
  expect(coversTask(memory,history,[q+'更正'])).toBe(false);
  expect(coversTask(memory,history.slice(1),[q])).toBe(false);
  memory.episodes[0].sourceIds.push('source');
  expect(coversTask(memory,history,[q])).toBe(false);
});

const completed=(...q:string[])=>q.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'上轮完成'}]);
it('maintains the roots of edits when a later question changes the projection',()=>{
  const root='一包重45克，另一包比它少8克，共重多少？';
  const edit='差距改为5克，第一包不变';
  const end='如果第一包再加3克，谁重多少？';
  expect(resolveDialogue(end,completed(root,edit)).authority.rows()).toEqual([root,edit,end]);
  expect(resolveDialogue('新问题，列一个分数例子',completed(root,edit)).authority.rows()).toHaveLength(1);
});
it('checks time, scalar and approximate percentage domains separately',()=>{
  expect(unequalChain('13:02=782分钟。')).toBe(false);
  expect(unequalChain('结果：17+8=22')).toBe(true);
  expect(unequalChain('结果：(2/5+1/2)/2≈45.0%')).toBe(false);
  expect(unequalChain('结果：(2/5+1/2)/2≈55.0%')).toBe(true);
});
it('uses the actual published source when validating a language transformation',()=>{
  const hist=completed('起草开场通知');
  hist[1].content='请在16:54前到达。';
  const question='上述公告转为英文';
  const draft=draftProjection(question,hist)!;
  const decision=resolveDialogue(question,hist).decision;
  expect(draft.context.source).toBe(hist[1].content);
  expect(checkTurn(decision,question,'Please arrive before 16:54.',hist,draft.context)).toEqual([]);
  expect(checkTurn(decision,question,'Please arrive before 16:57.',hist,draft.context).length).toBeGreaterThan(0);
});
it('resumes the last committed data after failure but never applies the failed edit',()=>{
  const scope:QueryScope={kind:'sample',values:[6,9,12],original:[6,9,12],measures:['sum']};
  const history=completed('改第三项为99');
  history[1].content='查询失败';
  const failed=rememberAssistantConversation({answer:history[1].content,sources:[]},history[0].content,[],save(undefined,scope));
  const priorContext=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(failed))))!;
  const resume=(question:string)=>interpretAssistantTask({history,priorContext,question,lang:'zh',timeZone:'UTC'});
  expect(resume('只给平均数的数字').average).toBe('9');
  expect(resume('新问题，只给平均数的数字').average).toBeFalsy();
});
it('resolves stage and activity independently, using only registered destinations',()=>{
  const h=completed('我想学顶层定向公式','换成顶层排列公式','这两类有何差别');
  expect(learningView('后者的识别入口',h)).toBe('/recognize/pll');
  expect(learningView('前者的公式页面',h)).toBe('/alg/3x3/oll');
  expect(learningView('桥式顶层角块的公式链接',[])).toBe('/alg/3x3/cmll');
  expect(learningView('后者的识别入口',completed('公式页面','谈谈训练'))).toBeUndefined();
  expect(learningView('前者和后者的公式页面',h)).toBeUndefined();
  expect(calculationText('5/6\\approx83.33%')).toBe('5/6≈83.33%');
});
it('rebases projections from user data independently of any previously displayed arithmetic',()=>{
  const source='五项得分分别为5、6、4、8、7分，求和';
  const changes=['第2项改为13，均值怎么变了','将第四项删除再求和'];
  for(const [field,expected] of [['均值',7.25],['中位数',6],['极差',9],['总和',29],['最大值',13],['最小值',4]]){
    expect(verifiedReduction([source,...changes,'只给当前的'+field])).toMatchObject({answer:expected+'分。',state:{versions:[[5,6,4,8,7],[5,13,4,8,7],[5,13,4,7]]}});
  }
  for(const extra of ['再去掉最大值','第一项改为5美元','第七项改成2','如果这次不作数呢','再求中位数并说明依据']){
    expect(verifiedReduction([source,...changes,extra,'只要当前的均值'])).toBeUndefined();
  }
  expect(verifiedReduction(['数据是1、2、2、4','用7替掉2','求和'])).toBeUndefined();
});
it('rejects claims that a known fact is absent but does not convert a probe into evidence',()=>{
  const check=(source:string)=>inferenceIssues(semanticThread([source,'补充一个条件，只有登记者才能进门，能判断吗？']),'还缺少“客人进门了”这一事实。');
  expect(check('客人进门了，能判断他登记了吗？')).toHaveLength(1);
  expect(check('能判断客人进门了吗？')).toHaveLength(0);
  expect(check('如果客人进门了，能判断他登记了吗？')).toHaveLength(0);
});
it('drops only conceptual introductions, keeping edits, unit and precision constraints',()=>{
  const sample=['数值是7、6、7，求总和','用4替掉6后怎么变了','只报变化后的平均值'];
  expect(verifiedReduction(['解释一下这些指标的区别',...sample])?.answer).toBe('6。');
  expect(verifiedReduction(['解释时保留一位小数',...sample])).toBeUndefined();
});
it('binds the statement and the probe separately, with one composition shared across readers',async()=>{
  const prior=['每个有票的观众都能入场，艾伦已入场，能断定他有票吗？'];
  const question='只有有票的观众能入场，能确定了吗？';
  const wires:unknown[]=[];
  const tx=readTransaction(async(_,x)=>{wires.push(x);return '能，由新增条件和已经入场可以判定有票。';},()=>[],()=>true);
  const plan={type:'deduction',rows:[...prior,question],guide:'',input:{prior,question}};
  const [first,second]=await Promise.all([tx.run(plan),tx.run(plan)]);
  expect(first).toBeTruthy();
  expect(second).toBe(first);
  expect(wires).toHaveLength(1);
  expect(wires[0]).toMatchObject({prior:[{clauses:[{kind:'input'},{text:'艾伦已入场',kind:'input'},{kind:'query'}]}]});
});
it('routes the same computed version in every mode and asks for a single deep proof',async()=>{
  const config={key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
  const h=completed('五项得分分别为5、6、4、8、7分，求和','第2项改为13，均值怎么变了','将第四项删除再求和');
  const calls:any[]=[];
  const transport:typeof fetch=async(_,init)=>{
    calls.push(JSON.parse(String(init?.body)));
    return Response.json({id:'test',created:1,model:config.model,
      choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content:'{"valid":true}'}}],usage:{prompt_tokens:1,completion_tokens:5}});
  };
  for(const mode of ['fast','auto','deep'] as const){
    const result=await answerSiteQuestion('只给当前的最大值','zh',config,AbortSignal.timeout(3000),transport,h,undefined,undefined,'UTC',[],mode);
    expect(result.answer).toBe('13分。');
    expect(calls.length).toBe(mode==='deep'?1:0);
  }
  expect(calls[0].thinking.type).toBe('enabled');
  expect(JSON.stringify(calls[0].messages)).toContain('versions');
});
it('keeps registered user subjects across a failed illustration without trusting links in the failed answer',async()=>{
  const h=completed('顶层定向公式入口','换成三阶PLL的公式页面');
  h[1].content='查询失败';
  h[3].content='公开入口';
  const config={key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
  const reads:string[]=[];
  const transport:typeof fetch=async url=>{reads.push(String(url));return new Response(null,{status:404});};
  const ask=(q:string)=>answerSiteQuestion(q,'zh',config,AbortSignal.timeout(3000),transport,h,undefined,undefined,'UTC',[],'fast');
  const comparison=await ask('两者的作用有什么不同？');
  expect(comparison.sources.map(s=>s.href)).toEqual(['/alg/3x3/oll','/alg/3x3/pll']);
  expect(comparison.answer).toMatch(/OLL.*PLL/s);
  h.push(...completed('两者的作用有什么不同？'));
  h.at(-1)!.content='查询失败 https://invalid.example/';
  expect((await ask('后者的识别训练入口')).actions?.[0]?.href).toBe('/recognize/pll');
  expect(reads.every(url=>url.endsWith('/catalog'))).toBe(true);
});


it('keeps a position-bound source through intermediate operations and restores the selected version',()=>{
  const original="手顺里先做F再做F'，两个动作有什么关系";
  const edit="把后一个换成F，两步合并怎么表示";
  const read="将合并后的操作重复一遍，与起点一样吗";
  const back="对调最初的两个动作，结果如何";
  expect(resolveDialogue(read,completed(original,edit)).decision?.requests).toEqual([original,edit,read]);
  expect(resolveDialogue(back,completed(original,edit,read)).authority.execution()).toEqual([original,back]);
  expect(operandLineage([original,edit,"新问题，今天几号",read])).toBeUndefined();
  expect(operandLineage([original,edit,"把这两个改成A和B", "新问题，重新开始"])).toBeUndefined();
});

it('carries the last proposition only when the new turn amends its premises',()=>{
  const a='知道结果，可以推断原因吗';
  const b='如果加一条必要条件呢';
  expect(inquiryFocus(['早期问法',a,b])).toEqual({underTest:a,amendment:b});
  expect(inquiryFocus([a,'另一个问题，明天呢'])).toBeUndefined();
});

it('does not assign identifiers or aggregate declarations to a packing capacity',()=>{
  for(const text of ['一盒共有32件，编号从19开始，最后一个是多少','一班共23人，从17开始发号码到多少']){
    const decision=resolveDialogue(text,[]).decision!;
    expect(replayMeasures(decision)).toBeUndefined();
  }
});

it('preserves multiplicity and rejects unconsumed edits in aggregate projections',()=>{
  const data=['说明中位数和众数','用2、3、3、8、9这组分别是多少','追加一个8，众数有哪些'];
  expect(verifiedReduction([...data,'中位数，只给数字'])?.answer).toBe('5.5');
  expect(verifiedReduction([...data,'再删去一个，追加一个2','中位数，只给数字'])).toBeUndefined();
});


it('requires a single proven linear extension and treats links as a separate intent',()=>{
  const data='标签A、B、C、D。A在C后，B在A后，谁在B之前';
  expect(discreteProjection([data,'D在C前，完整顺序是什么'])?.answer).toBe('D、C、A、B');
  expect(discreteProjection([data,'D在B前，完整顺序是什么'])).toBeUndefined();
  expect(discreteProjection([data,'B在C前，完整顺序是什么'])).toBeUndefined();
  expect(discreteProjection([data,'D在C前，完整顺序是什么，解释原因'])).toBeUndefined();
});

it('validates endpoint membership on the original clock grid',()=>{
  expect(discreteProjection(['每隔5分钟响一次，08:50响过，09:10之前还会响几次，不算首次'])?.answer).toBe('3次。');
  expect(discreteProjection(['每隔5分钟响一次，08:50响过，09:10为止还会响几次，不算首次'])?.answer).toBe('4次。');
  expect(discreteProjection(['每隔5分钟响一次，08:50响过，09:10之前暂停几次，不算首次'])).toBeUndefined();
});

it('selects the user-defined next stage, but leaves evidence and navigation requests outside closed prose',()=>{
  const h=completed('三阶CFOP先有什么步骤','前两层已复原但顶面还没同色，下一步学什么');
  expect(learningView('发我对应公式页面',h)).toBe('/alg/3x3/oll');
  expect(localAdvice(['怎么区分练习慢在观察还是执行'])).toBeTruthy();
  expect(localAdvice(['去官网查询怎么区分练习慢在观察还是执行'])).toBeUndefined();
});


it('separates translated imperatives from missing-source requests after an edit',()=>{
  const prior=completed('翻译“请把信息发给经理”为英文');
  const question='收件人改成老师，其他不变';
  const result={answer:'Please send the message to the teacher.',sources:[]};
  expect(withClarificationOptions(result,'zh',false,question,prior)).toEqual(result);
  expect(withClarificationOptions({answer:'Please provide the original text.',sources:[]},'zh',true,question,prior).clarificationOptions).toHaveLength(1);
});

it('keeps a source range through removals, not across independent queries',()=>{
  const data=['连续编号从11开始','取出14至16','再拿走末项，最大是多少'];
  expect(collectionLineage(data)).toEqual(data);
  expect(collectionLineage([data[0],'另一批数据',data[2]])).toBeUndefined();
});
it('binds amendments only to unprojected and complete branches',()=>{
  const prior=['入口条件是什么','进去就能证明有卡吗'];
  const question='如果加一个前提呢';
  const rows=[...prior,question];
  expect(focusProjection(rows,{prior,question})?.question).toBe(prior[1]);
  expect(focusProjection(rows,{prior,question,active:{label:'resolved'}})).toBeUndefined();
  expect(focusProjection(rows,{prior:prior.slice(1),question})).toBeUndefined();
});

it('restores only the withdrawn condition, without dropping a later independent fact',()=>{
  const base='所有受邀者都可入场';
  const restored=scopedUndo([base,'只有受邀者才可以入场','小王没邀请函，能进吗','只保留第一条，能判断小王吗']);
  expect(restored?.conditions).toEqual([base,'小王没邀请函']);
  expect(scopedUndo(['有18个座位','如果减少4个，同时加入两人','回到减少前，还剩多少'])).toBeUndefined();
});

it('inspects only the published revision and separates lookup from material inspection',()=>{
  const history=[{role:'user' as const,content:'通知改成简短英文'},{role:'assistant' as const,content:'See you at noon.'}];
  const q='上一版有没有提地点';
  expect(localRead(q,history,[q])?.data).toEqual({operation:'inspect',question:q,source:history[1].content});
  expect(localRead('上一版有没有提地点，顺便查找入口',history,[q])).toBeUndefined();
  expect(localRead(q,[...history.slice(0,1),{role:'assistant',content:'https://example.org'}],[q])).toBeUndefined();
});

it('preserves a single experiment when a proposed extra difference is a confound',()=>{
  const rows=['为什么刚浇过水的土壤颜色会更深','除了颜色还有什么要控制才能公平对照','一盆放在阳台行吗'];
  expect(experimentLineage(rows)).toEqual(rows);
  expect(revisionPolicy(rows)).toContain('初始读数');
  expect(experimentLineage([...rows,'换个话题，另一个实验可以吗'])).toBeUndefined();
  expect(experimentLineage(['为什么滑轮省力',rows[1]])).toBeUndefined();
});

it('carries the original writing assignment through chained edits but fences lookup requests',()=>{
  const input='给助手写一段致谢，他们整理了选手名单';
  const edit='改成英文，语气轻松';
  const q='再补上打印材料的事';
  const history=[{role:'user' as const,content:input},{role:'assistant' as const,content:'谢谢你们整理名单。'},
    {role:'user' as const,content:edit},{role:'assistant' as const,content:'Thanks for organizing the list.'}];
  const rows=[input,edit,q];
  expect(editorialLineage(rows)).toEqual(rows);
  expect(resolveDialogue(q,history).authority.execution()).toEqual(rows);
  expect(editorialPolicy(rows)).toContain('不新增承诺');
  expect(editorialLineage([input,'今天天气如何',edit])).toBeUndefined();
  expect(resolveDialogue('写一段介绍，查询选手姓名',history).contract.meaning.bounded).toBe(false);
});

it('checks diagnostic coverage separately from method selection',()=>{
  const stages=methodContract(['如何判断是观察慢还是执行慢']);
  expect(stages?.covers('看录像对比开始观察到第一步和连续动作的耗时，单独标记停顿。')).toBe(true);
  expect(stages?.covers('你手速慢。')).toBe(false);
  const study=methodContract(['训练后怎么判断是否变快','怎样检验效果']);
  expect(study?.covers('前后各用一组新样本测量，比较中位数。')).toBe(true);
  expect(study?.covers('只取最好的一次。')).toBe(false);
  expect(methodContract(['练习怎么判断手速慢，给我网站入口'])).toBeUndefined();
});

it('keeps domain advice separate from navigation, and binds a physically stated frame',()=>{
  const q='三阶十字侧色对齐就算完成了吗';
  const guide=localRead(q,[],[q]);
  expect(guide?.accept('各棱还要与底面中心颜色一致。')).toBe(true);
  expect(localRead(q+'打开教程',[],[q])).toBeUndefined();
});

it('projects capacity after rollback without applying a prospective group twice',()=>{
  const inputs=['大厅有30个座位，已占25个，追加9人还差几位','先离开7人，再进入那9人会空几个'];
  expect(verifiedReduction(inputs)?.answer).toBe('3个座位');
  expect(verifiedReduction([...inputs,'如果其中4个座位关闭，够吗','回到关闭前，只报已占几个座位'])?.answer).toBe('27个座位');
  expect(verifiedReduction([...inputs.slice(0,1),'取走5人，再进入那8人会空几个'])).toBeUndefined();
  expect(verifiedReduction([...inputs,'再加入6人，会空几个'])).toBeUndefined();
  expect(verifiedReduction([...inputs,'另有人员未统计，已占几个座位'])).toBeUndefined();
});

it('computes all admissible extrema on a DAG after a scoped rollback',()=>{
  const seed='节点A、B、C、D。C在B前，A在C前，谁在B之前';
  const rows=[seed,'D在A前，完整顺序是什么','去掉关于D的约束，还能确定首位吗'];
  expect(discreteProjection(rows)?.answer).toContain('A或D');
  expect(discreteProjection([...rows,'最后一位能确定吗'])?.answer).toContain('B或D');
  expect(discreteProjection([seed,'D在A前，完整顺序是什么','撤回关于C的条件，能判断末位吗'])).toBeUndefined();
  expect(discreteProjection([seed,'B在A前，完整顺序是什么','首位是谁'])).toBeUndefined();
});

it('binds mechanics to the last completed subject without inheriting other tasks',()=>{
  const prior=[{role:'user' as const,content:'6阶降阶有哪些限制'},{role:'assistant' as const,content:'要先配好棱。'}];
  expect(inheritedConcepts('这会导致奇偶问题吗',prior)?.facts).toContain('Even orders');
  expect(inheritedConcepts('这会导致奇偶问题吗',[...prior,{role:'user',content:'写封邮件'},{role:'assistant',content:'你好。'}])).toBeUndefined();
  expect(inheritedConcepts('配棱公式在哪里',prior)).toBeUndefined();
});

it('does not equate effort with guaranteed success in an editorial task',()=>{
  const source='帮我写一句感谢学生会布置会场';
  const brief=briefEditorial([source,'换成英语']);
  expect(brief?.accept('Thank you for setting up the venue.')).toBe(true);
  expect(brief?.accept('Thank you for ensuring a flawless event.')).toBe(false);
  expect(briefEditorial([source,'换个话题'])).toBeUndefined();
});

it('distinguishes a refuted misconception from an assertion after a contrast',()=>{
  expect(contradictsMechanics('并不是单个翼棱原地翻转。')).toBe(false);
  expect(contradictsMechanics('并非整组交换，而是其中一块翼棱原地翻转。')).toBe(true);
  expect(contradictsMechanics('单个翼棱不能原地翻转。')).toBe(false);
});

it('shares a read only with the original execution plan and keeps the first snapshot',async()=>{
  let calls=0;
  const tx=readTransaction(async()=>{calls++;return '按最后一次登记的数量执行。';},()=>[],()=>true);
  const plan={type:'observation',rows:['先登记','要怎么做？'],input:{prior:['先登记']},guide:'核实登记'};
  const first=tx.run(plan);
  const copy=tx.run(structuredClone(plan));
  plan.input.prior[0]='禁止登记';
  expect(await tx.run(plan)).toBeUndefined();
  expect(await first).toBe('按最后一次登记的数量执行。');
  expect(await copy).toBe(await first);
  expect(calls).toBe(1);
});

it('retains the rejection even if a private view cannot be replayed in a wider prompt',async()=>{
  const tx=readTransaction(async()=> '已经确定通过。',text=>text.includes('确定通过')?['no evidence']:[],()=>false);
  await tx.run({type:'assessment',rows:['材料不全','能下结论吗？'],input:{prior:[]},guide:''});
  expect(tx.recovery).toBeUndefined();
  expect(tx.recheck('已经确定通过。')).toContain('no evidence');
  expect(tx.recheck('无法确认。')).toEqual([]);
});

it('excludes withdrawn fields from the verification view and refuses synthetic turn bindings',()=>{
  const q='丙班又收了15本，三个班合计多少本？';
  const change='乙班记多了7本，修正总和。';
  const {authority}=resolveDialogue(q,completed('甲班收了31本，乙班收了46本，合计多少本？',change));
  const selected=authority.rows();
  expect(selected).toHaveLength(3);
  const view=authority.validationFor(selected.slice(1));
  expect(view.decision?.requests).toEqual(selected.slice(1));
  expect(view.history.map(row=>row.content)).toEqual([change,'上轮完成']);
  expect(authority.validationFor(['地点改为西门',q]).history).toEqual([]);
  expect(authority.validationFor([q]).history).toEqual([]);
  expect(authority.validationFor(selected).decision).toBe(authority.decision);
});

it('verifies computed claims independently of examples and presentation',()=>{
  for(let n=1;n<=40;n++){
    const prefix='“'+n+'+1=0”不正确。';
    const expression='合计为 **'+n+'×4=';
    expect(equalityConflict('计算合计',prefix+expression+n*4+'**。')).toBe(false);
    expect(equalityConflict('计算合计',prefix+expression+(n*4+1)+'**。')).toBe(true);
    expect(equalityConflict('计算合计','「引用」结果：'+n+'×4='+(n*4-1)+'。')).toBe(true);
  }
});
