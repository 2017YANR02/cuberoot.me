import {describe,expect,it,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {widenedDeadline} from '../src/utils/site_assistant_continuity.js';
import {unsupportedInference} from '../src/utils/site_assistant_turn_state.js';
import {admissionTotals,groupedMean,marginState} from '../src/utils/site_assistant_branch_facts.js';
import {branchPlan,executeBranch,localImplication,recognitionCursor} from '../src/utils/site_assistant_branch_execution.js';
import {facePowers} from '../src/utils/site_assistant_notation_reading.js';
import {faceSequence} from '../src/utils/site_assistant_turn_projection.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {assistantPlanShape} from '../src/utils/site_assistant_plan.js';

describe('closed turn scopes',()=>{
  it('applies a correction to the ledger once and distinguishes an order from its reserve',()=>{
    const rows=['仓库共有80件物资，领走18件，又补充4件，还剩多少？','领走数量更正为23，重算余额。',
      '需要取走40件，至少留25件，能给吗？'];
    expect(marginState(rows)).toMatchObject({stock:61,margin:-4,canSupply:false});
    expect(marginState([...rows,'留底改为19，只报富余数量。'])).toMatchObject({stock:61,margin:2,canSupply:true});
    expect(marginState([...rows,'又补充3件，另一个人想要5件。'])).toBeUndefined();
    expect(marginState([rows[0].replace('又补充','又领走'),...rows.slice(1)])).toBeUndefined();
  });
  it('replays the departure shift and transfer independently across midnight',()=>{
    const rows=['车在23:43出发，行驶1小时17分，几点到站？','出发推迟12分钟。','换乘需要25分钟，能赶上01:35吗？'];
    expect(marginState(rows)).toMatchObject({arrival:'01:12',ready:'01:37',marginMinutes:-2});
    expect(marginState([...rows,'换乘时间改为20分钟。'])).toMatchObject({ready:'01:32',marginMinutes:3});
    expect(marginState([...rows,'换乘时间改为20分钟，时差2小时。'])).toBeUndefined();
  });
  it('isolates hypothetical rules from a request to look up official rules',()=>{
    const chain=['只有签到才能入座，入座能推出签到吗？','换成只要签到就会入座，入座说明签到吗？'];
    expect(localImplication(chain)).toBe(true);
    expect(branchPlan([chain[0],'换成只要签到就能入座，入座说明签到吗？','按新规则，没入座能说明什么？'])?.scalar).toBeUndefined();
    expect(branchPlan(chain)?.scalar).toMatch(/^不能/);
    expect(branchPlan([...chain,'按新规则，没入座能说明什么？'])?.scalar).toContain('没有签到');
    expect(branchPlan([...chain,'如果入座了，可以推测哪些情况？'])?.scalar).toBeUndefined();
    expect(localImplication([...chain,'按 WCA 官方规则能推出同样结果吗？'])).toBe(false);
  });
  it('reduces a single generator and checks the length of a requested suffix',()=>{
    expect(facePowers('B 连做三遍和哪个动作一样？')).toContain("B'");
    const base=["两次 F' 连做可以简写为什么？"];
    expect(faceSequence([...base,'再接一次 F2 会回到原位吗？只算最后三步'])?.state.turns).toBe(0);
    expect(faceSequence([...base,'再接一次 F2 会回到原位吗？只算最后两步'])).toBeUndefined();
    expect(faceSequence([...base,'再接一次 U2 会回到原位吗？只算最后三步'])).toBeUndefined();
  });
  it('keeps the predicate, width and original indices in independent fields',()=>{
    const first=practiceDialogueAnswer('成绩分别为5、6、5、DNF、6、5秒。每把低于6秒才达标，连续两把算一窗，可重叠，共几窗？');
    expect(first?.answer).toBe('0');
    const next=practiceDialogueAnswer('等于6秒也算，其他规则保持，先只报窗口总数。',first?.scope);
    expect(next?.answer).toBe('3');
    expect(practiceDialogueAnswer('改成连续三把成窗，沿用含等号，列出每段起止把序和各段窗口数。',next?.scope)?.answer).toBe('1-3:1,5-6:0');
  });
  it('does not invent a practice activity for a single acceptance criterion',()=>{
    expect(assistantPlanShape('给一个练习时检查进步的标准。')).toBeUndefined();
    expect(assistantPlanShape('安排三个练习活动，每个活动给一个验收标准。')).toBeDefined();
  });
  it('keeps the negation local to the assertion it qualifies',()=>{
    const survey=['能从小样本调查推断全校结果吗？'];
    expect(unsupportedInference(survey,'不能断言样本肯定偏高。')).toEqual([]);
    expect(unsupportedInference(survey,'结果可能有变化，但是调查结果肯定偏高。')).not.toEqual([]);
  });
  it('preserves the active endpoint in an English translation',()=>{
    const log=['改成下午三点以后登记。'];
    expect(widenedDeadline(log,'Register from 3 pm.')).toBeTruthy();
    expect(widenedDeadline(log,'Register after 3 pm.')).toBeFalsy();
    expect(widenedDeadline([...log,'换成不晚于三点。'],'Register by 3 pm.')).toBeFalsy();
  });
  it('distinguishes replacing the observation from returning an item',()=>{
    const log=['袋中有6颗红球和4颗蓝球，随机抽一颗，抽到蓝球的概率是多少？'];
    expect(branchPlan(log)?.scalar).toBe('2/5');
    log.push('取出一颗蓝球不放回，抽到红球的概率？');
    expect(branchPlan(log)?.scalar).toBe('2/3');
    log.push('更正，刚才取出的是红球，未放回。抽到蓝球的概率？');
    expect(branchPlan(log)?.scalar).toBe('4/9');
    log.push('把那颗放回，抽到红球的概率呢？');
    expect(branchPlan(log)?.scalar).toBe('3/5');
    expect(branchPlan([...log,'又把那颗放回，抽到红球的概率？'])?.scalar).toBeUndefined();
    expect(branchPlan(['有6颗红球和4颗蓝球，随机抽两颗，至少抽到蓝球的概率？'])?.scalar).toBeUndefined();
  });
  it('projects the signed operands without applying a display swap twice',()=>{
    const log=['甲用时11.20秒，乙用时10.83秒，谁更快？给出甲减乙。','把乙写到第一行，减法不变。','反转减法方向。'];
    expect(branchPlan(log)).toMatchObject({active:{minuend:'乙',subtrahend:'甲',milliseconds:{甲:11200,乙:10830}},scalar:'乙 − 甲 = -0.37 秒。'});
  });
  it('retains native reasoning on an isolated Flash request',async()=>{
    const fetcher=vi.fn<typeof fetch>(async()=>Response.json({id:'test',created:1,model:'deepseek-flash',
      choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content:'抽样框覆盖不足，未参加社团的人没有入样机会，不能据此代表全校。'}}]}));
    const result=await answerSiteQuestion('只调查社团成员来估计全校的偏好，有什么抽样偏差？','zh',
      {baseUrl:'https://api.deepseek.com',model:'deepseek-flash',key:'fixture'},AbortSignal.timeout(5000),fetcher,
      [],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toContain('抽样框');
    expect(fetcher).toHaveBeenCalledOnce();
    const wire=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(wire.thinking.type).toBe('enabled');
    expect(wire.tools).toBeUndefined();
  });
});

describe('user edits across short reasoning and local calculation',()=>{
  it('keeps the arithmetic direction separate from displayed rows and checks a deep edit once',async()=>{
    const log=['甲跑了15.1秒，乙是14.7秒，用时谁短？算乙减甲。','请先写乙后写甲，带符号给出差值。'];
    expect(branchPlan(log)?.scalar).toContain('-0.40');
    const read=vi.fn(async()=>'YES');
    expect(await executeBranch([...log,'把算式左右对调。'],read,true)).toContain('+0.40');
    expect(read).toHaveBeenCalledOnce();
    expect(await executeBranch([...log,'把算式左右对调。'],async()=>'NO',true)).toBeUndefined();
  });
  it('restores original attempts without discarding another invalid attempt',async()=>{
    const log=['五把平均，用时14.25、15.14、14.88、12.09、15.50秒，去头尾。','第四把判DNF。','第一把也记为DNF。'];
    expect(branchPlan(log)?.active).toMatchObject({trimmedSeconds:'DNF'});
    const restore=[...log,'第一把恢复原值，第四把依旧DNF，报计入的三次用时。'];
    expect(await executeBranch(restore,async()=>'1',true)).toContain('15.14、14.88、15.50');
    expect(await executeBranch(restore,async()=>'4',true)).toBeUndefined();
  });
  it('changes weighting without losing the corrected observations',()=>{
    const root='两组所有人总体平均分是多少？首组3人平均得分12，次组7人平均得分14。';
    const edited=[root,'第一组均值改成10，用简单平均。'];
    expect(groupedMean(edited)?.mean).toBe(12);
    expect(groupedMean([...edited,'重新按人数加权。'])?.mean).toBe(12.8);
    expect(groupedMean([...edited,'再加入两人，重新按人数加权。'])).toBeUndefined();
  });
  it('uses the paid quantity at the discount boundary',()=>{
    const log=['儿童票11元，成人票24元，三位成人、六名儿童。','儿童中有两名免票。','满120减10，还差多少？'];
    expect(admissionTotals(log)).toMatchObject({shortfall:4,payable:116});
    expect(admissionTotals([...log,'门槛改为116元。'])).toMatchObject({shortfall:0,payable:106});
    expect(admissionTotals([...log,'每满60减8。'])).toBeUndefined();
  });
  it('does not treat the second character of recognition as a refusal',()=>{
    const log=['给我PLL识别链接。','换成顶层朝向识别入口，不用打开。'];
    expect(recognitionCursor(log)).toMatchObject({navigation:'link',actions:[{href:'/recognize/oll'}]});
    expect(recognitionCursor([...log,'别发刚才的链接。'])).toBeUndefined();
    expect(faceSequence(["连续做三回 B' 等价于什么？"])?.state.turns).toBe(1);
  });
});

describe('replaying independent condition dimensions',()=>{
  it('moves the date and then the duration without dropping inclusive counting',()=>{
    const log=['从周一起连续八天，第一天也算，最后一天星期几？','开始日往后挪两天。','天数缩短到四天。','结束次日星期几？'];
    expect(branchPlan(log)?.scalar).toBe('周日');
    expect(branchPlan([...log.slice(0,-1),'只算工作日。'])?.scalar).toBeUndefined();
  });
  it('looks up an original row with its time instead of sorting it',()=>{
    const log=['用时（秒）为：甲2.8、乙2.1、丙2.6。谁最快？','排序前第二行是谁，多少秒？'];
    expect(branchPlan(log)?.scalar).toBe('乙，2.1 秒。');
  });
  it('keeps the deadline inclusive when the date moves',()=>{
    const log=['把周四十一点前交作业翻成英语。','允许上午十一点整交，重写英文。','延期一天，重写译文。'];
    expect(widenedDeadline(log,'Submit before 11 on Friday.')).toBeTruthy();
    expect(widenedDeadline(log,'Submit by 11 on Friday.')).toBeFalsy();
  });
  it('combines an updated credit with a reserve without double debiting',()=>{
    const log=['开始有65升，放出15升，注入6升，还剩多少？','注入更正为8升。','留够23升，可以拿出42升吗？'];
    expect(marginState(log)).toMatchObject({stock:58,after:16,margin:-7});
  });
});

describe('practice data and output shape',()=>{
  it('only treats qualifying runs as segments and keeps a run with no windows',()=>{
    const first=practiceDialogueAnswer('训练用时6、7、DNF、6、DNF、6、7秒，单把低于7秒算达标，连续两把达标算一窗，允许重叠。总共几窗？');
    expect(first?.answer).toBe('0');
    const second=practiceDialogueAnswer('改为不超过7秒，其余不动，只给窗口总数。',first?.scope);
    expect(second?.answer).toBe('2');
    const third=practiceDialogueAnswer('门槛不动，连续两把为一窗，列出每段起止和各段窗口数，不要漏掉单把段。',second?.scope);
    expect(third?.answer).toBe('1-2:1,4-4:0,6-7:1');
    expect(practiceDialogueAnswer('不再接受刚好七秒，窗宽沿用上轮，零窗区间也要写出来。',third?.scope)?.answer)
      .toBe('1-1:0,4-4:0,6-6:0');
  });
});

it('keeps the opening balance and replaces a posted flow before a reservation',()=>{
  const opening='开始有63本，借出23本又收回7本，还剩多少？';
  expect(marginState([opening,'收回改为11本，余额呢？'])).toMatchObject({stock:51,balanceUnit:'本'});
  expect(marginState([opening,'收回改为11箱，余额呢？'])).toBeUndefined();
});

describe('operand scope after follow-up edits',()=>{
  it('distinguishes a cancelled discount from the number of people reimbursing a payer',()=>{
    const split=['四位同事午餐共160元，另收20元服务费，四人均摊呢？','用满150减20元的券。','取消券，一人垫付，其他三人一共转多少，只报数字？'];
    expect(branchPlan(split)?.scalar).toBe('135');
    expect(branchPlan([...split.slice(0,2),split[2].replace('三人','两人')])?.scalar).toBeUndefined();
  });
  it('keeps both output columns for runs too short to form a window',()=>{
    const first=practiceDialogueAnswer('成绩为3、4、DNF、3秒，单把小于4秒，连续两把达标算一窗，能重叠，共有几窗？');
    expect(first?.answer).toBe('0');
    expect(practiceDialogueAnswer('按段列出起止及窗数。',first?.scope)?.answer).toBe('1-1:0,4-4:0');
  });
  it('distinguishes notation from applied turns, including a single extra repetition',()=>{
    const rows=["从正面看 F 面，F 与 F' 的方向有什么区别？","连续三回 F' 等价于什么？","再加一回 F'，能回到原位吗？"];
    expect(faceSequence(rows)?.state.turns).toBe(0);
    expect(faceSequence([...rows.slice(0,2),"再加两回 F'，能回到原位吗？"])).toBeUndefined();
  });
  it('resolves an inclusive interval after independently editing the start and duration',()=>{
    const rows=['从周五开始连续十二天，第一天算在内，最后一天星期几？','开始提前一天。','时长改为三天。','结束的第二天安排领奖，领奖是星期几？'];
    expect(branchPlan(rows)?.scalar).toBe('周日');
  });
});

describe('subject and quantity changes',()=>{
  it('binds the training choice by conversational order, independent of method order',()=>{
    const history=['三阶PLL识别训练地址在哪？','换成OLL识别，我要链接。','后选的解决朝向还是位置？'];
    expect(recognitionCursor(history)?.answer).toContain('OLL');
    expect(recognitionCursor([...history,'先选的英文全称呢？'])?.answer).toContain('Permutation');
  });
  it('uses the latest duration, period and tariff and never bills energy savings as full use',()=>{
    const log=['80瓦每天用2小时，12天共多少千瓦时？','每天改为3小时，多少度？','电费每度0.5元，电费多少？','天数减半为6天，电费多少？'];
    expect(branchPlan(log)?.scalar).toBe('0.72元');
    expect(branchPlan([...log.slice(0,3),'天数减半为7天，电费多少？'])?.scalar).toBeUndefined();
  });
  it('recomputes decimal means from corrections and original weights',()=>{
    const history=['第一组6人平均成绩12秒，第二组14人平均成绩17秒，合并平均多少？','两组等权。','第二组平均成绩改为15秒。','按人数加权，只写数字。'];
    expect(branchPlan(history)?.scalar).toBe('14.1');
  });
});

it('checks navigation order even when the active execution branch contains only a reference',async()=>{
  const fetcher=vi.fn<typeof fetch>(async()=>Response.json({id:'test',created:1,model:'deepseek-flash',
    choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content:'{"valid":true}'}}]}));
  const history=[
    {role:'user',content:'给我 PLL 识别页面链接。'},{role:'assistant',content:'[PLL 识别](/recognize/pll)'},
    {role:'user',content:'再换成 OLL 识别训练地址。'},{role:'assistant',content:'[OLL 识别](/recognize/oll)'},
  ] as const;
  const result=await answerSiteQuestion('后选的训练解决的是朝向还是位置？','zh',
    {baseUrl:'https://api.deepseek.com',model:'deepseek-flash',key:'fixture'},AbortSignal.timeout(5000),fetcher,
    [...history],undefined,undefined,'UTC',[],'deep',{},{
      version:1,createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),
      sources:[],observations:[],queryScope:{kind:'training-menu',entries:[
        {menuNumber:0,paths:['/recognize/pll']},{menuNumber:0,paths:['/recognize/oll']}]}
    });
  expect(result.answer).toContain('OLL');
  expect(fetcher).toHaveBeenCalledOnce();
  const wire=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
  expect(wire.thinking.type).toBe('enabled');
  expect(JSON.parse(wire.messages.at(-1).content).selectionOrder).toEqual(['PLL','OLL']);
});
