import {describe, it, expect, vi} from 'vitest';
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {assistantAnswerContext, parseAssistantContext, rememberAssistantConversation, rememberQueryScope,
  ASSISTANT_CONTEXT_TTL_MS, ASSISTANT_CONTEXT_MAX_BYTES, type AssistantContext, type QueryScope} from '../src/utils/site_assistant_context.js';
import {resumeAssistantTopic} from '../src/utils/site_assistant_topics.js';

function append(previous?:AssistantContext, scope?:QueryScope, now=Date.now()){
  const answer=rememberAssistantConversation({answer:'ok',sources:[]},scope?.kind??'other',[],previous,now);
  if(scope)rememberQueryScope(answer,scope);
  return assistantAnswerContext(answer)!;
}
const formula: QueryScope={kind:'formula',alg:'F R',operations:['M']};

describe('structured topic continuity',()=>{
  it.each(['fast','auto','deep'] as const)('interleaves tasks after reload and keeps each operand in %s',async mode=>{
    let context:AssistantContext|undefined;
    const history:AssistantMessage[]=[];
    const fetcher=vi.fn<typeof fetch>();
    async function ask(question:string){
      const response=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(5000),fetcher,history,undefined,
        undefined,'UTC',[],mode,{},context);
      expect(JSON.stringify(response)).not.toMatch(/"topics"|"queryScope"|"episodeId"/);
      context=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(response))));
      history.push({role:'user',content:question},{role:'assistant',content:response.answer});
      return {answer:response.answer,scope:context?.queryScope,graph:context?.memory};
    }
    const first=await ask('训练成绩（秒）：10、10、DNF、9、10、9。每把不超过11秒，相邻2把全部达标算一个窗口，只报总数。');
    expect(first.answer).toBe('3');
    expect((await ask("做 `F R` 的左右镜像。")).answer).toContain("`F' L'`");
    const net=await ask('两人同场，单位秒。阿霖：5、7、7、9；之南：6、7、8、6。净差用阿霖减之南，正数带+。');
    expect(net.scope).toMatchObject({kind:'practice-pair',minuend:'阿霖'});
    const edit=await ask('回到之前的窗口统计，把门槛的数字设为10，等号按先前的处理。');
    expect(edit.scope).toMatchObject({kind:'practice-target',width:2,limit:1000,inclusive:true});
    expect(edit.graph?.edges.at(-1)?.to).toBe(first.graph?.episodes[0].id);
    expect((await ask('每窗连看3把。')).answer).toBe('1');
    const other=await ask('说回双人对比，减号两边互换，报净差。');
    expect(other.scope).toMatchObject({kind:'practice-pair',minuend:'之南'});
    expect(other.answer).toContain('-1');
    const mirror=await ask('切回公式，用刚才的镜像结果做前后镜像。');
    expect(mirror.scope).toMatchObject({kind:'formula',alg:"F' L'",operations:['S']});
    expect(mirror.answer).toContain('B L');
    const detail=await ask('切回达标窗口，给每段起止和本段窗口数，按 起-止:窗口数。');
    expect(detail.answer).toBe('1-2:0,4-6:1');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('retains conditions past the transcript limit without renewing their lifetime',()=>{
    const now=Date.now();
    let context=append(undefined,formula,now);
    for (let i=1;i<=32;i++)context=append(context,undefined,now+i);
    expect(context.queryScope).toBeUndefined();
    expect(context.memory?.episodes.length).toBeLessThanOrEqual(24);
    const cue='Back to the formula, change the mirror plane.';
    const result=resumeAssistantTopic(cue,context,now+1000);
    expect(result?.working.queryScope).toEqual(formula);
    expect(result?.working.memory?.episodes).toEqual([]);
    expect(resumeAssistantTopic(cue,context,now+ASSISTANT_CONTEXT_TTL_MS)).toBeUndefined();
    for(const input of ['第二个呢？','公式是什么意思？','请翻译“切回公式，计算周期”','回到公式和窗口，改成 4','回到窗口，改成 4']){
      expect(resumeAssistantTopic(input,context,now+1000)).toBeUndefined();
    }
  });

  it('validates legacy snapshots, caps bookmarks and never promotes untrusted scope data',()=>{
    const old=append(undefined,formula);
    expect(old).not.toHaveProperty('topics');
    const a=append(old,{kind:'publisher',href:'https://example.org/'});
    const b=append(a);
    expect(b.topics?.map(t=>t.scope.kind)).toEqual(['formula']);
    expect(parseAssistantContext({...b,topics:[{scope:{...formula,operations:['bad']}}]})).toBeUndefined();
    expect(parseAssistantContext({...b,topics:[{scope:a.queryScope}]})).toBeUndefined();
    const ids=Array.from({length:140},(_,i)=>String(i).padStart(90,'0'));
    const large=append(b,{kind:'watch',declared:ids,seen:[],active:[],pending:[],awaiting:[],lastRemoved:[]});
    expect(large.queryScope?.kind).toBe('watch');
    const next=append(large,formula);
    expect(next.topics).toBeUndefined();
    expect(Buffer.byteLength(JSON.stringify(next))).toBeLessThanOrEqual(ASSISTANT_CONTEXT_MAX_BYTES);
    expect(old.queryScope).toEqual(formula);
  });
});

it('keeps an explicit metric in a topic cue across a subtraction and a detour',async()=>{
  let context: AssistantContext|undefined;
  const fetcher=vi.fn<typeof fetch>();
  async function ask(question:string) {
    const answer=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(5000),fetcher,[],
      undefined,undefined,'UTC',[],'auto',{},context);
    context=assistantAnswerContext(answer);
    return answer.answer;
  }
  expect(await ask('成绩单位秒。山青：5、7、7、9；星禾：6、7、8、6。山青减星禾，净差正的写+。')).toBe('+1');
  expect(await ask('山青最长连胜，同秒轮不参与，把剩余轮次拼起来。')).toBe('2');
  expect(await ask('刚才的净差变号，给数。')).toBe('-1');
  await ask("做 `F R` 的左右镜像。");
  expect(await ask('回到上次的连胜，只填把数。')).toBe('2');
  expect(fetcher).not.toHaveBeenCalled();
});

it('resumes the selected training menu after a different task without opening link-only answers',async()=>{
  const menu=append(undefined,{kind:'training-menu',entries:[{menuNumber:1,paths:['/recognize/oll','/recognize/pll']}]});
  const context=append(menu,formula);
  for (const [input,expected] of [['打开第二个','open'],['只给第二项的链接','link']]){
    const result=await answerSiteQuestion('切回训练菜单，'+input,'zh',null,AbortSignal.timeout(5000),vi.fn(),[],
      undefined,undefined,'UTC',[],'auto',{},context);
    expect(result.actions?.map(action=>action.href)).toEqual(['/recognize/pll']);
    expect(result.navigation).toBe(expected);
  }
});
