import {answerPlan,deriveContract} from '../src/utils/site_assistant_contract.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {revisionFrame,literalUpdates,supersededDraftText} from '../src/utils/site_assistant_response_frame.js';
import {premiseLedger} from '../src/utils/site_assistant_turn_control.js';
import {documentLanguage} from '../src/utils/site_assistant_task_scope.js';
import {draftProjection,currentDraft} from '../src/utils/site_assistant_response_frame.js';
import {conversationRuling} from '../src/utils/site_assistant_regulations.js';
import {watchInferenceProgress} from "../src/utils/site_assistant_latency.js";
import {describe,expect,it,vi} from 'vitest';
import {branchPlan,executeBranch} from '../src/utils/site_assistant_branch_execution.js';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {executionRead} from '../src/utils/site_assistant_bound_turn.js';
import {quantityProjection} from '../src/utils/site_assistant_quantity_projection.js';
import {resolveTrainingLinks} from '../src/utils/site_assistant_navigation.js';
import {createAssistantModel} from '../src/utils/site_assistant_model.js';
import {deadlineBoundary} from '../src/utils/site_assistant_continuity.js';

function dialogue(rows:string[]){
  const history=rows.slice(0,-1).flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'上次结果是 999。'}
  ]);
  return resolveDialogue(rows.at(-1)!,history);
}

describe('resolved operands and dispatch',()=>{
  it('repairs partial ancestors for the planner, executor and checker together',()=>{
    const rows=['校车21:56出发，耗时2小时26分，学校和营地同一时区，哪天几点抵达？',
      '出发晚了12分钟，车程没改。重新报到达时刻。','下车到站台走28分钟，能接上凌晨01:00的班车吗？',
      '步行时间改成11分钟，这回能空出多久？'];
    const {authority,contract,decision}=dialogue(rows);
    expect(authority.execution()).toEqual(rows);
    expect(decision?.requests).toEqual(rows);
    expect(contract.versions?.selectedRequests).toEqual(rows.slice(0,-1));
    expect(branchPlan(rows)?.scalar).toContain('早15 分钟');
    expect(dialogue([...rows,'另一个问题，9加6是多少？']).authority.execution()).toHaveLength(1);
  });

  it('compiles changes to the grouping and pause dimensions independently',async()=>{
    for(let n=2;n<=12;n++){
      const rows=[`练${n}组，每组8分钟，组间休息1分钟，共多久？`,'改成2组，其他照旧。',
        '休息压到半分钟。','恢复原来的组数，间隔不变。'];
      expect(quantityProjection(rows)?.state.totalMinutes).toBe(8*n+(n-1)/2);
    }
    const rows=['练8组，每组3分钟，组间休息1分钟，共多久？'];
    const compose=vi.fn(async()=> 'OK');
    expect(await executeBranch(rows,compose,true)).toContain('31');
    expect(compose).toHaveBeenCalledOnce();
    expect(quantityProjection([...rows,'再加2组呢？'])).toBeUndefined();
    expect(quantityProjection([...rows,'现在只想知道休息几分钟？'])).toBeUndefined();
  });

  it('resolves a data label, a raw position and then an edit on the same identity',()=>{
    const rows=['训练表从上到下是安8秒、冰9秒、成6秒。谁最快？','排序前第二行是谁？','把他的时间订正为5秒，新榜第二快的是谁？'];
    expect(dialogue(rows).authority.execution()).toEqual(rows);
    expect(branchPlan(rows)?.scalar).toBe('成');
  });

  it('checks one supplied sample without converting a compound request to a mean',()=>{
    const data='我的五次用时是9.20、8.10、10.00、7.00、4.00秒，';
    expect(branchPlan([data+'去掉最好最差算平均是多少？'])?.scalar).toContain('8.10');
    expect(branchPlan([data+'不要去掉最好最差算平均是多少？'])?.scalar).toBeUndefined();
  });

  it('keeps stock totals separate from a reversible subset',()=>{
    const rows=['买了5箱，每箱12瓶，发走8瓶，剩多少瓶？',
      '其中有7瓶已开，只算未开封的。','购入3箱新货，未开封的有多少了？'];
    expect(quantityProjection(rows)?.value).toBe('81瓶。');
    expect(quantityProjection([...rows,'把开过的也算上呢？'])?.value).toBe('88瓶。');
    expect(quantityProjection([...rows,'新问题，购入3箱新货花了多少钱？'])).toBeUndefined();
    expect(quantityProjection([...rows,'实际是每箱10瓶。'])).toBeUndefined();
  });

  it('retains the domain and the original candidates across a negative classification',()=>{
    const rows=['比赛里 DNS 和 DNF 是什么缩写，怎么区分？','开始后没有完成，归哪一类？','如果还没开始呢？'];
    expect(dialogue(rows).authority.execution()).toEqual(rows);
    expect(dialogue(['这场比赛的官方成绩有多少个 DNS 和 DNF？','开始后没有完成，归哪一类？']).authority.execution()).toHaveLength(1);
  });

  it('does not turn a question about a deadline into permission to change it',()=>{
    const log=['翻译成英文，周二下午四点之前交。'];
    expect(deadlineBoundary([...log,'压线也行吗？'])).toBe(false);
    expect(deadlineBoundary([...log,'如果卡点也可以呢？给译文。'])).toBe(true);
  });

  it('treats a navigation prohibition as a delivery constraint',async()=>{
    const read=vi.fn(async()=>undefined);
    const r=await resolveTrainingLinks('十字最优训练的链接？不用自动跳转。',[],'zh',read);
    expect(r).toMatchObject({navigation:'link',actions:[{href:'/alg/3x3/cross'}]});
    expect(read).not.toHaveBeenCalled();
  });

  it('checks the vector length and keeps failed attempts in the coordinate system',()=>{
    const seed='七次装配耗时依次为4、3、DNF、5、3、2、8秒。连续三次均不超过5秒算一个窗口，可重叠。总共有几个？';
    const start=practiceDialogueAnswer(seed);
    expect(start?.answer).toBe('1');
    expect(practiceDialogueAnswer(seed.replace('七次','八次'))).toBeUndefined();
    const edit=practiceDialogueAnswer('每两次为一窗，其他规则照旧，报总数。',start?.scope);
    expect(edit?.answer).toBe('3');
    expect(practiceDialogueAnswer('条件收紧成严格小于五秒，有几窗？',edit?.scope)?.answer).toBe('2');
    expect(practiceDialogueAnswer('给我各段的起止序号和每段窗口数。',start?.scope)?.answer).toBe('1-2:0,4-6:1');
  });

  it('leaves reasoning on and applies schema checks when the tool-enabled Flash turn returns locally parsed JSON',async()=>{
    const config={key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
    const options={system:'Reply in JSON.',context:{question:'test'},finalOnly:false,allowGeneralText:true,thinking:true,effort:'high' as const,maxTokens:1200};
    const response=(content:string)=>Response.json({id:'test',created:1,model:config.model,
      choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content}}],usage:{prompt_tokens:1,completion_tokens:5}});
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(response('{"answerKind":"general","answer":"Done.","sourceIds":[]}'))
      .mockResolvedValueOnce(response('{"answer":[12]}'));
    const model=createAssistantModel(config,fetcher,AbortSignal.timeout(2000),'');
    expect((await model.complete(options)).answer).toBe('Done.');
    const body=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(body.thinking.type).toBe('enabled');
    expect(body.response_format).toBeUndefined();
    await expect(model.complete(options)).rejects.toThrow();
  });
});

describe('response sources',()=>{
  it('shares edit roles without losing a quoted clause or promoting a permission question',()=>{
    const rows=['起初有20人。','再来8人呢？','人数改成30可以吗？','现在有多少？'];
    const payload={prior:rows.slice(0,-1),question:rows.at(-1)};
    const events=revisionFrame(rows,payload)?.context.events;
    expect(events?.map(e=>e.clauses[0].kind)).toEqual(['input','assumption','query']);
    expect(premiseLedger(['备注改成“原价，现价”，行吗？'])[0].clauses.map(c=>c.kind)).toEqual(['edit','query']);
    expect(revisionFrame(rows,{...payload,active:{sum:29}})).toBeUndefined();
    expect(revisionFrame(rows,{...payload,prior:rows.slice(1,-1)})).toBeUndefined();
    expect(revisionFrame(rows,{...payload,evidence:[]})).toBeUndefined();
    expect(documentLanguage(['改成英文','改为发给队员的中文'])).toBe('zh');
  });
  it('uses a draft only for explicit transformation requests and rejects structured leakage',()=>{
    const history=[{role:'assistant' as const,content:'The gallery closes at 8 pm.'}];
    const edit=draftProjection('把上一句译成中文。',history);
    expect(edit?.context.source).toBe(history[0].content);
    expect(edit?.accept('画廊晚上八点关门。')).toBe(true);
    expect(edit?.accept('{"answer":"画廊"}')).toBe(false);
    expect(draftProjection('把上一句的时间延后两小时呢？',history)).toBeUndefined();
    expect(draftProjection('把上一句译成中文。',[{role:'assistant',content:'[[source]]'}])).toBeUndefined();
  });
  it('only attaches published prose to contiguous copy edits',()=>{
    const log=['写一句登记通知','改为周四','改为英文'];
    const history=log.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'周四登记。'}]);
    expect(currentDraft(log,history)?.source).toBe('周四登记。');
    expect(currentDraft(log,history.slice(0,-2))).toBeUndefined();
    expect(currentDraft([...log.slice(0,-1),'改回第一版'],history)).toBeUndefined();
  });

  it('carries only the latest literal into a subsequent transformation',()=>{
    const log=['写一条招聘通知，岗位为“接待”，上午到。','把岗位改成引导','改成英文'];
    const history=log.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'上午招接待。'}]);
    const draft=currentDraft(log,history);
    expect(draft?.activeLiterals).toEqual(['引导']);
    expect(JSON.stringify(draft)).not.toContain('接待');
    expect(literalUpdates(['写一句招聘“接待”和“收银”','岗位改为导购'])).toEqual([]);
    expect(literalUpdates([...log,'改回原版'])).toEqual([]);
    expect(supersededDraftText(log.slice(0,2),'招引导兼接待。')).toBe(true);
    expect(supersededDraftText(log.slice(0,2),'招引导。')).toBe(false);
    expect(literalUpdates(['写一句在“东区”招聘的通知','岗位改成导游'])).toEqual([]);
  });
  it('rebuilds the clock from independent duration and start updates in either order',()=>{
    const root='21:43开始，持续127分钟，几点结束？';
    const first='开始时间提前一刻钟呢？',second='时长延长了38分钟，几点结束？';
    for(const edits of [[first,second],[second,first]]){
      expect(branchPlan([root,...edits])?.scalar).toBe('次日00:13');
      expect(branchPlan([root,...edits,'时长改为40分钟'])?.scalar).toBe('当天22:08');
    }
    for(const extra of ['又多了38分钟','出发时间提前10分钟，算两组','开始延后10分钟，结束不变','开始提前3000分钟']){
      expect(quantityProjection([root,extra])).toBeUndefined();
    }
  });
  it('does not silently consume a numeric suffix or collapse dimensions',()=>{
    for(const row of ['练1.5组，每组3分钟，组间休息1分钟，共多久？',
      '买了１２３４５６箱，每箱8瓶，发出2瓶，还剩多少瓶？',
      '练四组，每组3分钟，组间休息1.001分钟，共多久？',
      '买了2包，每包8包，卖出1包，还剩多少包？']){
      expect(quantityProjection([row])).toBeUndefined();
    }
  });
  it('checks a range of start and duration offsets against a separate clock',async()=>{
    for(let h=0;h<24;h+=3)for(let d=37;d<=803;d+=177){
      const rows=[String(h)+':45出发，耗时'+d+'分钟，几点到达？','出发推迟12分钟','途中多用17分钟'];
      const date=new Date(Date.UTC(2026,0,1,h,45+d+12+17));
      const expected=(date.getUTCDate()===1?'当天':'次日')+date.toISOString().slice(11,16);
      expect(quantityProjection(rows)?.value).toBe(expected);
    }
    const rows=['23:45出发，耗时32分钟，几点到达？','出发提前一刻钟','途中少用17分钟'];
    const read=vi.fn(async()=> 'OK');
    expect(await executeBranch(rows,read,true)).toBe('当天23:45');
    expect(read).toHaveBeenCalledOnce();
  });
  it('keeps clock fields dimensionally distinct',()=>{
    expect(quantityProjection(['秒表显示2:03.75，一共多少毫秒？'])?.state.millis).toBe(123750);
    for(const text of ['秒表显示1:79.90，共多少秒？','15:59出发，多久？','计时器显示6:15是多少秒？'])
      expect(quantityProjection([text])).toBeUndefined();
  });
  it('recomputes a relative reading from the saved, unpenalized measurement',()=>{
    const saved={unit:'seconds' as const,value:14.9};
    expect(conversationRuling('再多用2.1秒，跟上次一样吗？',[],saved).current).toEqual({kind:'standard',times:[17]});
    expect(conversationRuling('少用0.3秒呢？',[],saved).current).toEqual({kind:'standard',times:[14.6]});
    expect(conversationRuling('再多用2.1秒，跟上次一样吗？',[]).current).toBeUndefined();
  });
});
describe('silent transport recovery',()=>{
  it('cancels the stalled read before restarting, never more than once', async()=>{
    const events:string[]=[];
    const result=await watchInferenceProgress(new AbortController().signal,1,(signal,_,retry)=>{
      if(retry){events.push('retry');return Promise.resolve('confirmed');}
      events.push('start');
      return new Promise<string>((_,reject)=>signal.addEventListener('abort',()=>{
        events.push('cancel');reject(signal.reason);
      },{once:true}));
    },()=>true);
    expect(events).toEqual(['start','cancel','retry']);
    expect(result).toBe('confirmed');
  });
  it('detects a mid-stream stall after an initial token',async()=>{
    const value=await watchInferenceProgress(new AbortController().signal,5,async(signal,progress,retry)=>{
      if(retry)return 'complete';
      progress();
      return new Promise<string>((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
    },()=>true);
    expect(value).toBe('complete');
  });
  it('does not restart an active reasoning stream or a cancelled turn',async()=>{
    const claim=vi.fn(()=>true);
    const result=await watchInferenceProgress(new AbortController().signal,30,async(_,progress)=>{
      for(let i=0;i<8;i++){progress();await new Promise(r=>setTimeout(r,6));}return 'verified';
    },claim);
    expect(result).toBe('verified');
    const parent=new AbortController();
    const work=watchInferenceProgress(parent.signal,50,async signal=>{
      parent.abort(new Error('stopped'));signal.throwIfAborted();
    },claim);
    await expect(work).rejects.toThrow('stopped');
    expect(claim).not.toHaveBeenCalled();
  });
});

describe('Flash answer transport and independent verification',()=>{
  const config={key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
  const options={system:'Return JSON.',context:{question:'重新计算总数'},finalOnly:false,thinking:true,effort:'high' as const,maxTokens:1200};
  function turn(content:string,finish='stop'){
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:'test',created:1,model:config.model,
      choices:[{index:0,finish_reason:finish,message:{role:'assistant',content}}],usage:{prompt_tokens:1,completion_tokens:5}}));
    const client=createAssistantModel(config,fetcher,AbortSignal.timeout(2000),'',[
      {role:'user',content:'每包12片，两包。'},{role:'assistant',content:'合计24片。'}
    ]);
    return {client,fetcher};
  }
  it('accepts a complete verified numeric reply without a new generation or disabling thinking',async()=>{
    const {client,fetcher}=turn('24片（12×2）。');
    const result=await client.complete({...options,acceptLocalEnvelope:answer=>answer==='24片（12×2）。'});
    expect(result).toMatchObject({answerKind:'general',sourceIds:[],answer:'24片（12×2）。'});
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).thinking.type).toBe('enabled');
  });
  it('accepts disjoint complete metadata but rejects overlapping objects and unsupported references',async()=>{
    const prefix='{"answerKind":"general","answer":"内容。"},';
    expect(await turn(prefix+'"sourceIds":[]}').client.complete(options)).toMatchObject({answer:'内容。'});
    for(const tail of ['"sourceIds":["p"]}', '"sourceIds":[],"answer":"替换"}','"sourceIds":[],"plan":{}}']){
      await expect(turn(prefix+tail).client.complete(options)).rejects.toThrow();
    }
  });
  it('preserves verified scalar precision in native thinking mode',async()=>{
    const {client,fetcher}=turn('-3.40%');
    const result=await client.complete({...options,shortReasoning:true,acceptLocalEnvelope:t=>t==='-3.40%'});
    expect(result).toMatchObject({answer:'-3.40%'});
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).thinking.type).toBe('enabled');
    await expect(turn('-3.40%').client.complete({...options,acceptLocalEnvelope:()=>false})).rejects.toThrow();
  });
  it('keeps the provider schema when history is the only reason to prefer prose',async()=>{
    const {client,fetcher}=turn('24片。');
    await expect(client.complete(options)).rejects.toThrow();
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).response_format.type).toBe('json_object');
  });
  it.each([['24片。','length'],['总计（24片。','stop'],['总计24片[[a]]。','stop'],
    ['总计24片。NEED_TOOLS。','stop'],['总计24片？','stop'],['总计24片。https://example.org。','stop']])(
    'rejects unsafe or unfinished prose %s',async(content,finish)=>{
      const {client}=turn(content,finish);
      const check=vi.fn(()=>true);
      await expect(client.complete({...options,allowGeneralText:true,acceptLocalEnvelope:check})).rejects.toThrow();
      expect(check).not.toHaveBeenCalled();
    });
  it('does not bypass the application check via the general prose decoder',async()=>{
    const {client}=turn('总计25片。');
    const check=vi.fn(()=>false);
    await expect(client.complete({...options,allowGeneralText:true,acceptLocalEnvelope:check})).rejects.toThrow();
    expect(check).toHaveBeenCalledTimes(1);
  });
});

it('keeps the revised total and the named subset distinct across proportional queries',()=>{
  const rows=['训练共12轮，每轮练10次，合计多少次？','把其中4轮改为每轮20次，其余不变，一共多少次？','其中40次达标，达标率是百分之几？'];
  expect(quantityProjection(rows)?.value).toBe('25%。');
  expect(quantityProjection([...rows,'未达标的平均分为6组，每组多少次？'])?.value).toBe('20 次。');
  for(const follow of ['未达标平均分成6组，每组多少秒？','无效平均分成6组，每组多少次？','未达标平均分成7组，每组多少次？']){
    expect(quantityProjection([...rows,follow])).toBeUndefined();
  }
  expect(quantityProjection([...rows.slice(0,2),'其中40次有效，达标率是百分之几？'])).toBeUndefined();
});

it('accepts recording metadata while rejecting unaccounted samples and filters',()=>{
  const data='14秒、23秒、18秒，求中位数是多少秒？';
  for(const intro of ['我在日志里记下三次用时','教练刚刚记录了三把成绩','我刚才三次分别花了']){
    expect(quantityProjection([intro+data])?.value).toBe('18 秒。');
  }
  for(const intro of ['剔除超时后','我记录了五次成绩','不统计第一次，']){
    expect(quantityProjection([intro+data])).toBeUndefined();
  }
});

it('weights outcomes by population across unequal cohorts and refuses deduplication without data',()=>{
  const rows=['甲班30人，9人晋级，乙班70人，35人晋级。甲班晋级率是百分之几？','换成乙班的晋级率，请用百分数？','两个分组合计有多少人晋级？'];
  for(const intent of ['按总人数汇总','按实际人数计算','把所有记录合并后']){
    expect(quantityProjection([...rows,intent+'，整体晋级率是百分之多少？'])?.value).toBe('44%。');
  }
  for(const intent of ['按去重后人数计算','把晋级率相加','按未报名人数计算','丙班一起算']){
    expect(quantityProjection([...rows,intent+'，整体晋级率是百分之多少？'])).toBeUndefined();
  }
});

it('counts visible facelets only when order and all declared dimensions agree',()=>{
  const answer=(q:string)=>executionRead([],q,[q])?.proof?.answer;
  expect(answer('四阶魔方，六个面一共有多少个色格？')).toBe('96 个色格。');
  expect(answer('7阶正方体魔方，每个面有7行7列，每面有多少个方格？')).toBe('49 个色格。');
  for(const side of ['左面','右面','上面','下面','前面','后面','顶面','底面','单面','其中一面']){
    expect(answer('对于17阶正方体魔方，'+side+'有多少个小方格？')).toBe('289 个色格。');
  }
  expect(answer('七阶魔方，右面除掉边缘有多少个小方格？')).toBeUndefined();
  expect(answer('四阶魔方，每面有4行3列，左面有多少个方格？')).toBeUndefined();
  for(const q of ['4阶魔方，每面有4行3列，六面有多少个方格？','三阶魔方，六面有多少个角块？','四阶魔方，除去中心，六面一共有多少个色格？']){
    expect(answer(q)).toBeUndefined();
  }
});

it('distinguishes grid dimensions from the requested number of lines in the delivered answer',async()=>{
  const q='6阶正方体魔方，每面分成6行6列，六个面一共有多少个色格？';
  expect(answerPlan(deriveContract(q,[])).lines).toBeUndefined();
  expect(answerPlan(deriveContract(q+'请把答案写成两行。',[])).lines).toBe(2);
  const fetcher=vi.fn<typeof fetch>().mockRejectedValue(new Error('unexpected request'));
  const result=await answerSiteQuestion(q,'zh',{key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'},AbortSignal.timeout(5000),fetcher);
  expect(result.answer).toBe('216 个色格。');
  expect(fetcher).not.toHaveBeenCalled();
});

it('uses a single difference for elapsed seconds without capturing percentages or contradictions',()=>{
  const solve=(q:string)=>executionRead([],q,[q])?.proof?.answer;
  expect(solve('训练从128秒缩短到109秒，节省了几秒？')).toBe('128 − 109 = 19 秒。');
  expect(solve('训练从128秒缩短到109秒，节省了百分之几？')).toBeUndefined();
  expect(solve('训练从105秒缩短到109秒，节省了几秒？')).toBeUndefined();
});
