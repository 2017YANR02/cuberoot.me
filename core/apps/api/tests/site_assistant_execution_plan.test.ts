import {it,expect} from 'vitest';
import {decideTurn,checkTurn} from '../src/utils/site_assistant_decision.js';
import {activeRequests,renderExecution} from '../src/utils/site_assistant_execution_plan.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {replayMeasures,orderProjection,matchesSubtraction} from '../src/utils/site_assistant_measures.js';
import {publisherPage} from '../src/utils/site_assistant_public_document.js';
import {resolveTrainingLinks,trainingObjective} from '../src/utils/site_assistant_navigation.js';

import {focusedTask,settleFocusedLayout} from '../src/utils/site_assistant_task.js';
const input=(q:string)=>decideTurn(deriveContract(q,[]),q);
it('executes multi-slot calculations on supplied numbers without evaluating model code',()=>{
  const state=input('准备了175件，每箱9件，共几箱？');
  expect(renderExecution(state,'{{ceil(175,9)}}箱，余位{{slack(175,9)}}。')).toBe('20箱，余位5。');
  for(const raw of ['{{175+9}}件，共185件','{{175+8}}','{{175/0}}','{{process.exit()}}','{{175+1}} {{9-7}}','{{175+9}} {{','{{ceil(175,0)}}'])
    expect(renderExecution(state,raw)).toBeUndefined();
});
it('handles clock carry without treating hours and minutes as decimals',()=>{
  const state=input('22:59出发，行驶37分钟，再停8分钟，何时结束？');
  expect(renderExecution(state,'{{time(22:59,37+8)}}')).toBe('23:44');
  expect(renderExecution(state,'{{time(23:59,37+8)}}')).toBeUndefined();
});
it('does not replay discarded edits after restore or undo',()=>{
  expect(activeRequests(['原文','加一','加二','撤回上一步','精简'])).toEqual(['原文','加一','精简']);
  expect(activeRequests(['原文','修改标题','回到第一版','换口吻'])).toEqual(['原文','换口吻']);
});

function scenario(...turns:string[]){
  const q=turns.at(-1)!;
  const history=turns.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'旧的计算值为999'}]);
  return decideTurn(deriveContract(q,history),q);
}
it('rebuilds time from separate gap, count and duration slots',()=>{
  const seed='15:58开始，3节每节14分钟，中间休息5分钟，几点结束？';
  expect(replayMeasures(scenario(seed,'间隔换成4分钟。','又多讲一节，间隔照旧。'))?.value).toBe('17:06');
  expect(replayMeasures(scenario(seed,'每节和间隔都改为7分钟和3分钟。'))).toBeUndefined();
});
it('keeps the presentation permutation independent of subtraction',()=>{
  const turns=['南线有18公里，北线有38公里，求北线减南线的差。','把南线放前，方向不变。','反转减法，只给数字。'];
  expect(replayMeasures(scenario(...turns))?.value).toBe('-20');
  expect(replayMeasures(scenario(...turns,'南线增加22公里，仍按刚才方向，只给数字。'))?.value).toBe('+2');
});
it('returns zero slack and refuses an unsupported revision',()=>{
  const q='有88件货物，每箱最多9件，共几箱？';
  expect(replayMeasures(scenario(q,'每箱改为11件。','还差多少件能装满？'))?.value).toBe('0');
  expect(replayMeasures(scenario(q,'去掉第三箱剩下多少件？'))).toBeUndefined();
});
it('preserves cancellation and pending status independently of the subject',()=>{
  const q='压成一句，别漏恢复信息。';
  const turn=scenario('写一则公告，讲座暂停，恢复时间待定。','主体改为画展。',q);
  expect(checkTurn(turn,q,'画展待确认。',[]).length).toBeGreaterThan(0);
  expect(checkTurn(turn,q,'画展暂停，恢复时间待定。',[])).toEqual([]);
});
it('uses only verified RFC aliases for header requests',()=>{
  const url='https://www.rfc-editor.org/rfc/rfc7231.txt';
  expect(publisherPage('查看 '+url+' 的标题')).toBe(url.replace('.txt','.html'));
  for(const suffix of ['?next=foo','#part','/../secret'])expect(publisherPage('查看 '+url+suffix+' 的标题')).toBeUndefined();
  expect(publisherPage('查 '+url+' 第三行的标题')).toBeUndefined();
});
it('applies previous distributions once and replaces only the targeted supplement',()=>{
  const turns=['20人各发3支笔，共有80支，还剩几支？','又来4人也各领3支，够吗？','所有人再各领1支，缺多少？'];
  expect(replayMeasures(scenario(...turns))?.value).toContain('差16支');
  expect(replayMeasures(scenario(...turns,'若只给新来的补发，剩多少？'))?.value).toBe('剩4支。');
});

it('changes only one relation and proves the rank across all orders',()=>{
  const turns=['红在蓝之前，蓝在绿之前，三人没有并列，写出顺序。','翻转第一条，谁第二？'];
  expect(orderProjection(turns)?.value).toContain('不能唯一确定');
  expect(orderProjection([...turns,'第一是谁？只给名字。'])?.value).toBe('蓝');
  expect(orderProjection([...turns,'列出所有排序。'])?.value.split('\n').sort()).toEqual(['蓝、红、绿','蓝、绿、红'].sort());
  expect(orderProjection([...turns,'增加紫，谁第二？'])).toBeUndefined();
});
it('an initial recipient is not a request to reset previous transactions',()=>{
  const d=scenario('给12个小组各分3罐颜料，库存40罐，余量多少？','新增1个组按同标准领，够吗？','所有组再领一罐，缺几罐？','只给最初的组补发呢，缺多少？');
  expect(d.requests.length).toBe(4);
  expect(replayMeasures(d)?.value).toContain('差11罐');
});
it('retains single links across an intervening summary but not a different topic',async()=>{
  const history=['先找识别','Navigation destination: /recognize/oll','换一个','Navigation destination: /recognize/pll','前面两个训练是什么？','两个识别练习。'].map((content,i)=>({role:i%2?'assistant' as const:'user' as const,content}));
  const first=await resolveTrainingLinks('只把第二项链接发我。',history,'zh',async()=>undefined);
  expect(first?.actions?.[0].href).toBe('/recognize/pll');
  history[4].content='另一件事。';
  expect(await resolveTrainingLinks('只把第二项链接发我。',history,'zh',async()=>undefined)).toBeUndefined();
});
it('keeps a comparison baseline separate from the active weighted inventory',()=>{
  const seed='大车坐8人，小车坐5人，各4辆都满了，共多少人？';
  const turns=[seed,'撤走一辆大车，现在能坐多少人？','再添两辆小车，比最初能坐多少人？'];
  expect(replayMeasures(scenario(...turns))?.value).toBe('比最初多2人。');
  expect(replayMeasures(scenario(...turns,'大车和小车各有几辆？'))?.value).toBe('大车3，小车6');
  expect(replayMeasures(scenario(seed,'撤走5辆大车，共有几人？'))).toBeUndefined();
});
it('preserves both clauses when a generic heading displaces a requested row',()=>{
  const task=focusedTask('请分两行，第二行仅说恢复时间。',[]);
  expect(settleFocusedLayout(task,'公告\n场馆暂停开放。恢复时间待定。')).toBe('场馆暂停开放。\n恢复时间待定。');
  expect(settleFocusedLayout(task,'场馆暂停开放。\n恢复时间待定。')).toBe('场馆暂停开放。\n恢复时间待定。');
});
it('uses real navigation labels for a recap without treating a menu as a selection',()=>{
  const entries=['/recognize/oll','/recognize/pll'].map(path=>({paths:[path],menuNumber:0}));
  const q='我先后找的两项是什么？';
  expect(trainingObjective(q,{kind:'training-menu',entries})).toMatch(/OLL.*PLL/);
  expect(trainingObjective(q,{kind:'training-menu',entries:[{paths:entries.flatMap(e=>e.paths),menuNumber:1}]})).toBeUndefined();
});

it('checks both identity and operands independently of the numerical difference',()=>{
  const expected={from:'北',a:13,subtract:'南',b:19};
  const proof={...expected,difference:-6};
  expect(matchesSubtraction(expected,JSON.stringify(proof))).toBe(true);
  for(const patch of [{from:'南',subtract:'北'},{a:14,b:20},{difference:6},{a:'13'}])
    expect(matchesSubtraction(expected,JSON.stringify({...proof,...patch}))).toBe(false);
  expect(matchesSubtraction(expected,'OK')).toBe(false);
});

it('captures the previous operands by value before each update',()=>{
  const turns=['南线跑了15公里，北线跑了29公里，求北线减南线。','先写南线，减法不变。','反向相减，只给数字。','南线又跑了20公里，仍按刚才的方向。'];
  expect(replayMeasures(scenario(...turns))?.state).toMatchObject({
    previous:{from:'南线',a:15,subtract:'北线',b:29},
    subtraction:{from:'南线',a:35,subtract:'北线',b:29}
  });
});

it('replays data, answer and constraints from one active branch through multiple undos',()=>{
  const history=['写一句话给学生','用英文，必须包含“Go”','语气温和','撤销上次修改'].flatMap((content,i)=>[
    {role:'user' as const,content},{role:'assistant' as const,content:['原文','Go','Go!','Go'][i]}]);
  const q='撤销上次修改';
  const task=deriveContract(q,history);
  expect(task.versions?.selected?.published).toBe('原文');
  expect(task.versions?.fields).toEqual({audience:'写一句话给学生'});
  expect(decideTurn(task,q).state.locked).toEqual([]);
});
it('only navigates for actual commands and does not revive abandoned edits',()=>{
  expect(activeRequests(['初稿','改地点','切回第一版','改日期','撤销上一步','翻译“撤回上一步”']))
    .toEqual(['初稿','翻译“撤回上一步”']);
});

it('keeps an interval anchored when the start and duration change independently', async()=>{
  const {intervalProjection}=await import('../src/utils/site_assistant_measures.js');
  const turns=['火车09:12出发，行程87分钟，何时抵达？','出发提前3分钟，重算','行程缩短5分钟，几点到达？'];
  expect(intervalProjection(turns)?.value).toBe('10:31');
  expect(intervalProjection([...turns,'相比原定早了几分钟'])?.value).toBe('早8分钟');
  expect(intervalProjection([...turns,'减少两小时，重算'])).toBeUndefined();
  expect(intervalProjection([...turns,'出发推迟5分钟，行程再增加3分钟，几点到达？'])).toBeUndefined();
});

it('checks decimal capacity and residue without rounding a floating point quotient',()=>{
  const d=input('共有0.3升，每瓶0.1升，能装满多少瓶？');
  expect(renderExecution(d,'{{floor(0.3,0.1)}}')).toBe('3');
  expect(renderExecution(d,'{{slack(0.3,0.1)}}')).toBe('0');
  expect(renderExecution(d,'{{ceil(0.3,0.1)}}')).toBe('3');
  expect(renderExecution(d,'{{floor(0.3,0.2)}}')).toBeUndefined();
});
it('enumerates only valid orders and applies new constraints before display transformations',()=>{
  const root='丁排在丙前面，甲排在丁后面。三人无并列，能确定最后一名吗？';
  expect(orderProjection([root])?.value).toContain('不能唯一确定');
  const path=[root,'再限定甲早于丙，第二位是谁？'];
  expect(orderProjection(path)?.value).toBe('第二是甲。');
  expect(orderProjection([...path,'整个顺序倒着报'])?.value).toBe('丙、甲、丁');
});

it('decouples unit rates, counts and residual quantities and declines unresolved changes',async()=>{
  const {resourceProjection}=await import('../src/utils/site_assistant_resources.js');
  const t=['共有16升，装了4瓶，每瓶1.25升，还剩多少？','瓶数从4调到6，其他不变。'];
  expect(resourceProjection(t)?.value).toBe('8.5升');
  expect(resourceProjection([...t,'剩余的还能装几整瓶？'])?.value).toBe('6瓶');
  expect(resourceProjection([...t,'数量从3改为7，重算'])).toBeUndefined();
  expect(resourceProjection([...t,'每瓶改成4千克，看看余量'])).toBeUndefined();
});
it('retains new premises without promoting requests into premises',()=>{
  const t=['凡是注册用户都能查看。','再增加条件，访客全部不能查看，且只有注册用户和访客两类，再回答首问。'];
  const history=t.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已读'}]);
  const q='没法查看的是访客吗？';
  expect(decideTurn(deriveContract(q,history),q).premises).toEqual(['凡是注册用户都能查看','访客全部不能查看','且只有注册用户和访客两类']);
});

it('reduces positional corrections and appends as distinct sample operations',()=>{
  const base='三次读数分别为7、11、6米，求算术平均值。';
  const corrected='第二项改为8米，重新求平均。';
  expect(replayMeasures(scenario(base,corrected))?.value).toBe('7米');
  expect(replayMeasures(scenario(base,corrected,'再追加一个15米，求平均，只给数字。'))?.value).toBe('9');
  expect(replayMeasures(scenario(base,corrected,'再追加一个15秒，求平均。'))).toBeUndefined();
  expect(replayMeasures(scenario(base,'第四项改为8米。'))).toBeUndefined();
  expect(replayMeasures(scenario(base,'再追加一个15米，去掉最小值后求平均。'))).toBeUndefined();
});

it('changes transaction values independently of the final comparison target',()=>{
 const base='仓库有20箱，取走9箱，入库12箱，目前有几箱？';
 const edits=['取走数改为7箱。','再入库4箱，只给数字。'];
 expect(replayMeasures(scenario(base,...edits))?.value).toBe('29');
 expect(replayMeasures(scenario(base,...edits,'比原先20箱多几箱？'))?.value).toBe('9箱');
 expect(replayMeasures(scenario(base,...edits,'比原先20件多几箱？'))).toBeUndefined();
 expect(replayMeasures(scenario(base,...edits,'入库数量改成7箱。'))).toBeUndefined();
});

it('reads multiple views from the same edited series and rejects inconsistent sizes',()=>{
  const base='数字4、3、2，平均是多少？';
  const append='再加入一个7，求平均。';
  expect(replayMeasures(scenario(base,append,'只给这四项中的最小值与最大值。'))?.value).toBe('最小值2，最大值7');
  expect(replayMeasures(scenario(base,append,'只给这三项中的最大值和最小值。'))).toBeUndefined();
});

import {comparisonGraph} from '../src/utils/site_assistant_task_frame.js';
import {quantityState} from '../src/utils/site_assistant_quantity_state.js';
import {projectMeasures} from '../src/utils/site_assistant_projections.js';

it('keeps ordered transformations distinct from their totals and difference views',()=>{
  const t=['原价200元减去30%,结账多少钱?','折后再减20元','先减20元再减余额的30%'];
  expect(t.map((_,i)=>quantityState(t.slice(0,i+1))?.value)).toEqual(['140元','120元','126元']);
  expect(quantityState([...t,'比换顺序前多付还是少付?'])?.value).toBe('多付6元');
  expect(quantityState([...t,'换一家店后加收打包费怎么办?'])).toBeUndefined();
  expect(quantityState(['买8本书,每本11元,运费7元,合计多少?','三本取消','免运费后平摊给5人'])?.value).toBe('11元');
  expect(quantityState(['买8本书,每本11元,运费7元,合计多少?','九本取消'])).toBeUndefined();
});
it('preserves a component to total switch while projecting one part',()=>{
  const t=['甲和乙按质量3比5配,乙80克,甲多少克?','现在合计400克,各多少?'];
  expect(quantityState(t)?.value).toBe('甲150克，乙250克');
  expect(quantityState([...t,'只报乙的数字'])?.value).toBe('250');
  expect(quantityState([...t,'把两份互换并加一倍'])?.value).toBeUndefined();
});
it('treats a sample append and an indexed correction as separate operations',()=>{
  const t=['3、17、8、4、6的中位数','最后一个数换成9后再求','加入一个18,这次取中间两项的均值'];
  expect(projectMeasures(t)?.value).toBe('8.5');
  expect(projectMeasures([...t,'撤回末项的修改,求中位数'])?.value).toBe('7');
});
it('updates incident edges and preserves unaffected minima under a partial ordering',()=>{
  const h=['甲比乙重，乙比丙重，谁最轻？','现在丙超过甲，其他不变，从重到轻排列'];
  expect(comparisonGraph(h)?.value).toBe('丙、甲、乙');
  h.push('新增一人丁，只知道他比乙重，谁最重？');
  expect(comparisonGraph(h)?.value).toContain('不能确定');
  expect(comparisonGraph([...h,'谁最轻？'])?.value).toBe('乙');
  expect(comparisonGraph(['甲比乙重，乙比丙重，丙比甲重，谁最重？'])).toBeUndefined();
  expect(comparisonGraph(['甲比乙高，乙比丙重，谁最高？'])).toBeUndefined();
});

it('keeps the corrected sample, later additions and undo target distinct',()=>{
  const edits=['数据为16、40、25分钟,中位数是多少?','第二次录错,应为7分钟,求中位数','按修正数据再加一次30分钟,只报新平均数'];
  expect(projectMeasures(edits)?.value).toBe('19.5分钟');
  expect(projectMeasures([...edits,'撤回对第二项的修改,求中位数'])?.value).toBe('27.5分钟');
  expect(projectMeasures([...edits,'撤回对第一项的修改,求中位数'])).toBeUndefined();
  expect(projectMeasures([...edits,'再加入一个23分钟,取中间两项的均值'])).toBeUndefined();
});
it('retains the axis when the projection is an elliptical extreme',()=>{
  const requests=['青比红低,白比红高,谁最高?','现在青超过白,其他不变,请从高到低排'];
  expect(comparisonGraph(requests)?.value).toBe('青、白、红');
  expect(comparisonGraph([...requests,'那最低的呢,只说名字'])?.value).toBe('红');
  expect(comparisonGraph([...requests,'那最轻的呢'])).toBeUndefined();
});
it('keeps elapsed time distinct from motion and refuses unknown units and edits',()=>{
  const trip=['去程15千米用时30分钟,均速多少?','回程原路用了60分钟,往返平均速度呢?'];
  expect(quantityState(trip)?.value).toBe('20公里/小时');
  expect(quantityState([...trip,'加上休息10分钟,保留两位小数'])?.value).toBe('18.00公里/小时');
  expect(quantityState([...trip,'加上休息10分钟','只算回程'])?.value).toBe('15公里/小时');
  expect(quantityState([...trip,'加上休息10分钟,每分钟几米'])).toBeUndefined();
  expect(quantityState(['买4件,每件50元,配送费20元,总价多少?','免运费'])).toBeUndefined();
});
