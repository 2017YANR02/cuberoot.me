import {it,expect} from 'vitest';
import {localThread,assignmentState,quantityConflict,unsupportedCertainty,threadInput,assignmentProjection} from '../src/utils/site_assistant_thread_scope.js';
import {expressionInput,renderExecution} from '../src/utils/site_assistant_execution_plan.js';
import {unequalChain} from '../src/utils/site_assistant_decision.js';
import {learningView} from '../src/utils/site_assistant_navigation.js';
import {positionProjection,weekdayInterval,conversionError,usageProjection} from '../src/utils/site_assistant_dimension_projection.js';
import {faceRevision} from '../src/utils/site_assistant_notation_reading.js';
import {visualAssessment} from '../src/utils/site_assistant_response_plan.js';

it('recovers intervening edits without trusting intermediate model values',()=>{
 const q=['我有9枚徽章，送出3枚，余几枚？','改成送掉5枚，其他照旧。','现在又收到2枚，手里有多少枚？'];
 const h=q.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'999枚'}]);
 expect(localThread(q[2],h,[q[0],q[2]])).toEqual(q);
 expect(localThread('新问题：改个时间',h,['新问题：改个时间'])).toEqual(['新问题：改个时间']);
 expect(localThread('还有多少枚？',[...h.slice(0,-1),{role:'assistant',content:'本轮请求失败'}],['还有多少枚？'])).toEqual(['还有多少枚？']);
 expect(threadInput([...q,'查询最新官网通知'])).toBeUndefined();
});
it('checks the dimension of a scalar, not other operands or explanations',()=>{
 expect(quantityConflict('一共几分钟？','240米')).toBe(true);
 expect(quantityConflict('一共多少千米？','2公里')).toBe(false);
 expect(quantityConflict('每天几元？','两次合计12元。')).toBe(false);
 expect(expressionInput(['每千瓦时七角']).numbers.map(String)).toContain('0.7');
});
it('permutes assignments, then changes only the named task',()=>{
 const data=['出一条分工通知，小余管舞台，小燕管灯光，周二交。','两个人互换任务','仅舞台延期到周三'];
 const rows=assignmentState(data);
 expect(rows?.map(r=>[r.item,r.person,r.when])).toEqual([['舞台','小燕','周三'],['灯光','小余','周二']]);
 expect(assignmentState([...data,'另问一个不同的问题'])).toBeUndefined();
});
it('does not mistake evidence of absence for lack of evidence',()=>{
 const input=['怎样公平比较两种方法？'];
 expect(unsupportedCertainty(input,'差异不显著，二者完全相同。')).toBe(true);
 expect(unsupportedCertainty(input,'没有显著差异不代表完全相同。')).toBe(false);
 expect(unsupportedCertainty(input,'必须32组。')).toBe(true);
});

it('checks only chains of exact numerical equalities',()=>{
 expect(unequalChain('结果为 (6+3)/(12+3) = 9/15 = 0.7。')).toBe(true);
 expect(unequalChain('9/15=60%')).toBe(false);
 expect(threadInput(['帮我选个比较的角度'])).toBeUndefined();
 expect(threadInput(['已知统计，先说明可选条件'])).toBeUndefined();
});
it('executes derived unit factors without authorizing unrelated constants',()=>{
 const turn={requests:['60瓦灯泡每天开4小时，十天耗电几度？','换25瓦灯，省几度？','每度一元二角，省几元？']} as Parameters<typeof renderExecution>[0];
 expect(renderExecution(turn,'{{(60-25)*4*10/1000*120/100}}元')).toBe('1.68元');
 expect(renderExecution(turn,'{{(60-25)*4*10/1000*130/100}}元')).toBeUndefined();
});
it('projects a work item only after all assignments have been resolved',()=>{
 const a=['工作安排里小方带鼓架，小谭带长笛，周六交。','两人任务互换','仅鼓架改到周日'];
 expect(assignmentProjection([...a,'周六轮到谁，带什么？'])?.value).toBe('周六小方带长笛。');
 expect(assignmentProjection([...a,'周一谁负责长笛？'])).toBeUndefined();
 expect(assignmentProjection([...a,'长笛换别人负责','周六轮到谁？'])).toBeUndefined();
});
it('inherits the view independently from the requested subject',()=>{
 const history=['练习 OLL 识别','不计时如何验收？'].map(content=>({role:'user' as const,content}));
 const content='这项有没有能直接进去的站内识别页？';
 expect(learningView(content,history)).toBe('/recognize/oll');
 expect(learningView('给同类的PLL页面，别发公式库。',[...history,{role:'user',content}])).toBe('/recognize/pll');
});
it('keeps two independent counts across opposite edits and view changes',()=>{
 const a=['合唱队有18人，小刘从前数第4，从后数第几？','在他前面添两人，倒着数怎么算？','再在末尾添3位，倒数呢？'];
 expect(positionProjection(a)?.value).toBe('第18位');
 expect(positionProjection([...a,'这时候他前面总共几个人？'])?.value).toBe('5人');
 expect(positionProjection([...a,'又有3人离开，倒数呢？'])).toBeUndefined();
 const b=['小蓝排在全队倒数第4，队伍一共13个人，正数是几？','有两个人从前面离队，倒数有变吗？','两位新人站到队尾，现在正数第几？'];
 expect(positionProjection(b)?.value).toBe('第8位');
 expect(positionProjection([...b,'此刻排在小蓝之后的有几人？'])?.value).toBe('5人');
 expect(weekdayInterval(['周三开始共12天，首日算第1天，结束周几？','开幕提前一天。','总时长变成8天','恢复原先天数，保留提前的开幕日。'])?.value).toBe('周六');
});
it('keeps a selected face through replacement, direction edits and repetition',()=>{
 for(const face of 'URFDLB'){
   const moves=["三阶F'表示哪面朝哪边转几度？","换成"+face+"',从哪里观察才对？","去掉撇，只写它现在的动作说明。"];
   expect(faceRevision(moves)).toContain(face+' 表示顺时针转90°');
   expect(faceRevision([...moves,'这个动作做两次，用最短记号写。'])).toBe(face+'2');
   expect(faceRevision([...moves,'换成R U','这个动作做两次，用最短记号写。'])).toBeUndefined();
 }
});
it('carries visual assessment scope without taking over navigation or execution',()=>{
 const q=['我想练习 PLL 识别，朝向总是认错。'];
 expect(visualAssessment(['我想练习 PLL 识别'])).toBeUndefined();
 expect(visualAssessment([...q,'不计时怎么验收？'])?.answer).toContain('答案图');
 expect(visualAssessment([...q,'打开识别页面'])).toBeUndefined();
 expect(visualAssessment([...q,'我想改练执行速度'])).toBeUndefined();
 expect(visualAssessment([...q,'怎么练 OLL 识别？'])).toBeUndefined();
 expect(conversionError('耗电量为1500瓦，即1.5度。')).toBe(true);
 expect(conversionError('1500瓦时=1.5千瓦时。')).toBe(false);
});
it('reduces a restated difference only if both independent expressions agree exactly',()=>{
 const turn={requests:['每次12件，原来8次现在5次，相差多少件？']} as Parameters<typeof renderExecution>[0];
 const a='原来{{12*8}}件，现在{{12*5}}件，相差';
 expect(renderExecution(turn,a+'{{96-60}}件。')).toBe('原来96件，现在60件，相差36件。');
 expect(renderExecution(turn,a+'{{95-60}}件。')).toBeUndefined();
 expect(renderExecution(turn,a+'{{96+60}}件。')).toBeUndefined();
 expect(visualAssessment(['我想练习 PLL 识别','每张换四个朝向有什么价值？'])?.answer).toContain('固定视角');
});
it('separates power, energy, exposure and price across revisions',()=>{
 const seed=['一盏80瓦灯每天用3小时，五天消耗几度电？','换成30瓦，其他不变，少用几度电？'];
 expect(usageProjection(seed)?.value).toBe('0.75度电');
 expect(usageProjection([...seed,'每度一元二角，省多少元？'])?.value).toBe('0.9元');
 expect(usageProjection([...seed,'每度一元二角，省多少元？','改为每度八角，其余不变'])?.value).toBe('0.6元');
 expect(usageProjection(['两盏80瓦灯每天开3小时，五天耗几度？'])).toBeUndefined();
 expect(usageProjection([...seed,'再加一台风扇，能省多少？'])).toBeUndefined();
});
