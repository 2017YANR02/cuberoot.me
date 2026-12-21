// @vitest-environment jsdom
import { act, createElement, type AnchorHTMLAttributes, type ReactNode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SITE_ASSISTANT_QUESTION_MAX_LENGTH, type AssistantAnswer } from '@cuberoot/shared/site-assistant';

vi.mock('next/link',()=>({useLinkStatus:()=>({pending:false}),default:({children,prefetch:_prefetch,...props}:AnchorHTMLAttributes<HTMLAnchorElement> & {children?:ReactNode;prefetch?:boolean})=>createElement('a',props,children)}));
vi.mock('next/navigation',()=>({useParams:()=>({lang:'zh'}),usePathname:()=>'/zh/chat'}));
vi.mock('@/hooks/useSpeechToText',()=>({useSpeechToText:()=>({listening:false,start:vi.fn(),stop:vi.fn()})}));
vi.mock('@/lib/site-assistant-request',()=>({sendAssistantEvent:vi.fn().mockResolvedValue({ok:true})}));
vi.mock('@/lib/comp-city',()=>({getCanonicalCompCityLabels:async()=>new Map([['HF2026','Hefei']])}));
vi.mock('@/lib/wca-team-directory',()=>{
  const teams=[{id:7,name:'GAN'}];
  return {getWcaPersonTeams:(id:string)=>id==='2017WANY29'?teams:undefined,subscribeWcaTeams:()=>()=>{},requestWcaPersonTeams:()=>{}};
});
vi.mock('@/lib/site-assistant-images',()=>({prepareAssistantImage:vi.fn()}));
vi.mock('@/lib/assistant-speech',()=>({playAssistantSpeech:vi.fn().mockRejectedValue(new Error('unavailable'))}));
vi.mock('@/lib/country-flags',()=>({
  flagDataVersion:()=>0,loadCompNames:vi.fn(async()=>1),
  loadFlagData:vi.fn(async()=>1),compFlagIso2:(id:string)=>id==='WC2025'?'us':id==='HF2026'?'cn':'tw',
  personFlagIso2:()=>'cn',compNameZh:()=>null,compNameEnFromZh:()=>null,
}));
import SiteAssistantDialog from '@/components/SiteAssistantDialog';
import { loadFlagData } from '@/lib/country-flags';
import { changeAppLanguage } from '@/i18n/i18n-client';
import { sendAssistantEvent } from '@/lib/site-assistant-request';
import { prepareAssistantImage } from '@/lib/site-assistant-images';
import { playAssistantSpeech } from '@/lib/assistant-speech';

const sources=[
  {id:'comp:WC2025',title:'World Championship',href:'/wca/comp/WC2025',read:true},
  {id:'comp:Taipei2026',title:'Taipei',href:'/wca/comp/Taipei2026',read:true},
];
const result:AssistantAnswer={answer:'日期见下表。',sources,actions:sources,
  artifacts:[{kind:'table',title:'比赛',columns:['比赛','城市','地区','日期'],
    columnKinds:['text','text','country','date'],links:sources.map(s=>s.href),
    rows:[['World Championship','Seattle','US','2025-07-03~06'],['Taipei','Taipei','TW','2026-01-01']]}],
};
const roots:Array<ReturnType<typeof createRoot>>=[];
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
});
afterEach(async()=>{await act(async()=>{roots.forEach(root=>root.unmount());});roots.length=0;document.body.innerHTML='';});
async function render(answer:AssistantAnswer,overrides:Partial<ComponentProps<typeof SiteAssistantDialog>>={}) {
  changeAppLanguage('zh');
  (globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.append(host);
  const root=createRoot(host);roots.push(root);
  const props:ComponentProps<typeof SiteAssistantDialog>={
    turns:[{question:'历年世锦赛时间',result:answer}],busy:false,error:null,lang:'zh',draft:'',images:[],onImagesChange:vi.fn(),
    onDraftChange:vi.fn(),onFeedback:vi.fn(),onResume:vi.fn(),onAsk:vi.fn(),onStop:vi.fn(),onClose:vi.fn(),onNew:vi.fn(),
    provider:'bailian',onProviderChange:vi.fn(),thinking:'auto',onThinkingChange:vi.fn(),
    ...overrides,
  };
  await act(async()=>root.render(createElement(SiteAssistantDialog,props)));
  return props;
}

it('lets the user clarify by typing or by choosing the intended competitor', async () => {
  const reply = '对比今年2015WANY01和耿暄一的三阶平均';
  const {onAsk} = await render({answer:'你指哪位选手？', sources:[], clarificationOptions:[{label:'候选选手（2015WANY01）', reply}]});
  const group = document.querySelector('[role="group"][aria-label="补充问题"]')!;
  const [candidate, other] = group.querySelectorAll('button');
  candidate.focus();
  await act(async () => { candidate.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})); });
  expect(document.activeElement).toBe(other);
  await act(async () => { other.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})); });
  expect(document.activeElement).toBe(candidate);
  expect(onAsk).not.toHaveBeenCalled();
  await act(async () => other.click());
  expect(document.activeElement).toBe(document.querySelector('textarea'));
  expect(onAsk).not.toHaveBeenCalled();
  await act(async () => candidate.click());
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(reply);
});

it('lets a user finish an identity option before sending it and preserves an edited draft',async()=>{
  const result={answer:'请提供选手姓名或 WCA ID。',sources:[],clarificationOptions:[{label:'填写姓名',reply:'选手是',compose:true}]};
  const {onAsk,onDraftChange}=await render(result);
  const choice=document.querySelector<HTMLButtonElement>('.site-assistant-choice')!;
  await act(async()=>choice.click());
  expect(onAsk).not.toHaveBeenCalled();
  expect(onDraftChange).toHaveBeenCalledWith('选手是');
  const second=await render(result,{draft:'已输入的选手姓名'});
  const buttons=document.querySelectorAll<HTMLButtonElement>('.site-assistant-choice:not(.site-assistant-choice-custom)');
  await act(async()=>buttons[buttons.length-1].click());
  expect(second.onDraftChange).not.toHaveBeenCalled();
});

it('indexes rendered sections per completed mobile answer, including repeated headings', async () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  const answer = { sources: [], answer: '## 第一步\n\n### 练习\n\n### 练习\n\n```md\n## 示例代码\n```' };
  try {
    const props = await render(answer, { turns: [
      { question: '短回答', result: { sources: [], answer: '一句话' } },
      { question: '长回答', result: answer },
      { question: '正在生成', result: answer, partial: true },
    ] });
    await act(async () => { await vi.dynamicImportSettled(); });
    const menus = () => [...document.querySelectorAll('.assistant-section-nav')];
    expect(menus()).toHaveLength(1);
    expect([...menus()[0].querySelectorAll('button')].map(button => button.textContent)).toEqual(['第一步', '练习', '练习']);
    await act(async () => roots.at(-1)!.render(createElement(SiteAssistantDialog, {
      ...props, turns: props.turns.map(turn => ({ ...turn, partial: false })),
    })));
    expect(menus()).toHaveLength(2);
  } finally { vi.unstubAllGlobals(); }
});

it('opens the real 2×2 diagram on a saved text-only EG1 formula card',async()=>{
  const answer:AssistantAnswer={answer:'EG1',sources:[],artifacts:[{
    kind:'algorithms',version:1,title:'2x2 EG1',puzzle:'2x2',set:'eg1',display:'text',offset:0,total:40,nextOffset:1,cards:[{
      caseId:1,puzzle:'2x2',set:'eg1',name:'EG1 S 1',href:'/alg/2x2/eg1',alg:"U' F' L U2 F2 R U' x'",alternative:0,alternativeCount:9,
      sticker:{kind:'face',uf:'bygg',ur:'byoo',ub:'rybb',ul:'gorr',us:'ogyr'},
    }],
  }]};
  const {onAsk}=await render(answer);
  const card=document.querySelector('.assistant-algorithms')!;
  const toggle=card.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
  const diagram=()=>card.querySelector('[role="img"][aria-label="EG1 S 1"] svg');
  expect(toggle.textContent).toBe('显示状态图');
  expect(diagram()).toBeNull();
  await act(async()=>toggle.click());
  expect(diagram()).not.toBeNull();
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(card.querySelector('code')?.textContent).toBe("U' F' L U2 F2 R U' x'");
  expect(onAsk).not.toHaveBeenCalled();
  const loadMore=card.querySelector<HTMLButtonElement>('.assistant-algorithms-more button')!;
  await act(async()=>loadMore.click());
  expect(onAsk).toHaveBeenLastCalledWith(expect.stringContaining('状态图和公式'));
  await act(async()=>toggle.click());
  expect(diagram()).toBeNull();
});

describe('assistant general conversation controls',()=>{
  it('submits the selected example once and keeps it for retry if delivery fails',async()=>{
    let rejectDelivery!: (accepted:boolean)=>void;
    const onAsk=vi.fn(()=>new Promise<boolean>(resolve=>{rejectDelivery=resolve;}));
    const {onDraftChange}=await render(result,{turns:[],onAsk});
    const example=document.querySelector<HTMLButtonElement>('.site-assistant-featured button')!;
    await act(async()=>{example.click();example.click();});
    expect(onAsk).toHaveBeenCalledExactlyOnceWith(example.textContent,false,[],[],'queue');
    await act(async()=>rejectDelivery(false));
    expect(onDraftChange).toHaveBeenCalledWith(example.textContent);
  });
  it('opens the image picker without sending and submits the selected image with its own question',async()=>{
    const image={mediaType:'image/png' as const,data:'fixture'};
    vi.mocked(prepareAssistantImage).mockResolvedValue(image);
    const props=await render(result,{turns:[]});
    expect(document.querySelectorAll('.site-assistant-featured button')).toHaveLength(4);
    const details=document.querySelector('details.site-assistant-more-examples')!;
    expect(details.hasAttribute('open')).toBe(true);
    await act(async()=>details.querySelector('summary')!.click());
    expect(details.hasAttribute('open')).toBe(false);
    await act(async()=>details.querySelector('summary')!.click());
    expect(details.hasAttribute('open')).toBe(true);
    const question=details.querySelector<HTMLButtonElement>('[aria-label^="选择图片"]')!;
    const picker=document.querySelector<HTMLInputElement>('input[type=file]')!;
    const choose=vi.spyOn(picker,'click');
    await act(async()=>question.click());
    expect(choose).toHaveBeenCalledOnce();
    expect(props.onAsk).not.toHaveBeenCalled();
    Object.defineProperty(picker,'files',{value:[new File(['a'],'a.png',{type:'image/png'})]});
    await act(async()=>picker.dispatchEvent(new Event('change',{bubbles:true})));
    expect(props.onAsk).toHaveBeenCalledExactlyOnceWith(question.textContent,false,[image],[],'queue');
  });
  it('attaches resume to the failed root even with a later queued question',async()=>{
    const onResume=vi.fn();
    const props=await render(result,{onResume,paused:true,turns:[
      {messageId:'failed',question:'first',deliveryState:'error',deliveryError:'timeout',endState:'error'},
      {messageId:'next',question:'second',deliveryState:'queued'},
    ]});
    const turns=document.querySelectorAll('.site-assistant-turn');
    await act(async()=>turns[0].querySelector<HTMLButtonElement>('.site-assistant-recovery button')!.click());
    expect(turns[1].querySelector('.site-assistant-recovery')).toBeNull();
    expect(onResume).toHaveBeenCalledOnce();
    expect(props.onAsk).not.toHaveBeenCalled();
  });
  it('sends only one recovery while a retry is pending and retains the attachment and draft',async()=>{
    let finish!: (value:boolean)=>void;
    const onAsk=vi.fn(()=>new Promise<boolean>(resolve=>{finish=resolve;}));
    const images=[{mediaType:'image/png' as const,data:'previous-image'}];
    const props=await render(result,{error:'network',draft:'只算三阶',onAsk,turns:[{question:'失败的问题',images,endState:'error',result,partial:true}]});
    const retry=document.querySelector<HTMLButtonElement>('.site-assistant-recovery button')!;
    await act(async()=>{retry.click();retry.click();});
    expect(retry.disabled).toBe(true);
    expect(onAsk).toHaveBeenCalledExactlyOnceWith('失败的问题',true,images,undefined,'queue');
    expect(document.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('只算三阶');
    await act(async()=>finish(false));
    expect(retry.disabled).toBe(false);
    expect(props.onImagesChange).not.toHaveBeenCalled();
  });
  it('labels the new chat explicitly when a paused legacy turn has no resumable message ID',async()=>{
    const props=await render(result,{paused:true,error:'timeout',turns:[{question:'Legacy question',endState:'error'}]});
    const retry=document.querySelector<HTMLButtonElement>('.site-assistant-recovery button')!;
    expect(retry.textContent).toBe('在新对话重新提问');
    await act(async()=>retry.click());
    expect(props.onAsk).toHaveBeenCalledWith('Legacy question',true,undefined,undefined,'parallel');
    expect(props.onResume).not.toHaveBeenCalled();
  });
  it('starts sign-in and send with the selected guest question',async()=>{
    const onAuthSend=vi.fn();
    const {onAsk,onDraftChange}=await render(result,{turns:[],authSendLabel:'登录并发送',onAuthSend});
    const example=document.querySelector<HTMLButtonElement>('.site-assistant-featured button')!;
    await act(async()=>example.click());
    expect(onDraftChange).toHaveBeenCalledWith(example.textContent);
    expect(onAsk).not.toHaveBeenCalled();
    expect(onAuthSend).toHaveBeenCalledExactlyOnceWith(example.textContent,[],[]);
    expect(example.getAttribute('aria-label')).toContain('登录并发送');
  });
  it('sends a frozen text selection while running and preserves the draft if acceptance fails',async()=>{
    const onAsk=vi.fn().mockResolvedValue(false),onDraftChange=vi.fn();
    const turn={messageId:'run-one',answerVersion:3,question:'统计 2020—2025 年中国选手的三阶成绩',partial:true,result:{answer:'共涉及 128 场比赛。',sources:[]}};
    const props=await render(turn.result,{turns:[turn],draft:'只看平均成绩',busy:true,onAsk,onDraftChange});
    expect(document.querySelector<HTMLTextAreaElement>('.site-assistant-compose textarea')!.disabled).toBe(false);
    const paragraph=document.querySelector('.site-assistant-response p')!;
    const range=document.createRange();range.selectNodeContents(paragraph);
    window.getSelection()!.removeAllRanges();window.getSelection()!.addRange(range);
    await act(async()=>paragraph.dispatchEvent(new Event('pointerup',{bubbles:true})));
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-quote-selection')!.click());
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,turns:[{...turn,answerVersion:4,result:{answer:turn.result.answer+'后续内容。',sources:[]}}]})));
    expect(document.querySelector('.site-assistant-compose .site-assistant-quote-text')?.textContent).toBe(turn.result.answer);
    await act(async()=>document.querySelector<HTMLButtonElement>('button[aria-label="调整当前任务"][type="submit"]')!.click());
    expect(onAsk).toHaveBeenCalledWith('只看平均成绩',false,[],[{messageId:'run-one:assistant',messageVersion:3,role:'assistant',selectedText:turn.result.answer,sourceStatus:'partial'}],'steer');
    expect(onDraftChange).not.toHaveBeenCalled();
    expect(document.querySelector('.site-assistant-compose .site-assistant-quote')).not.toBeNull();
  });
  it('shows the answer quote only together with the completed answer toolbar',async()=>{
    const turn={messageId:'run-one',question:'解释概率',partial:true,result:{answer:'概率表示事件发生的可能性。',sources:[]}};
    const props=await render(turn.result,{turns:[turn],busy:true});
    const expectHidden=()=>{
      expect(document.querySelector('[aria-label="引用回答"]')).toBeNull();
      expect(document.querySelector('.assistant-answer-toolbar')).toBeNull();
    };
    expectHidden();
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,turns:[{...turn,partial:false}]})));
    expectHidden();
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,busy:false,turns:[{...turn,partial:false,endState:'complete'}]})));
    const toolbar=document.querySelector('.assistant-answer-toolbar')!;
    expect(document.querySelectorAll('[aria-label="引用回答"]')).toHaveLength(1);
    expect(toolbar.querySelector('[aria-label="引用回答"]')).not.toBeNull();
    expect(toolbar.querySelector('[aria-label="复制"]')).not.toBeNull();
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,busy:false,turns:[{...turn,endState:'stopped'}]})));
    expectHidden();
  });
  it.each([true,false])('uses the motion preference for a jump to a quoted message (%s)',async reduced=>{
    const turn={messageId:'source',question:'Original',result};
    await render(result,{turns:[turn,{question:'Follow-up',references:[{messageId:'source:user',messageVersion:1,role:'user',selectedText:'Original',sourceStatus:'complete'}]}]});
    const original=document.querySelector<HTMLElement>('.site-assistant-turn')!;
    original.scrollIntoView=vi.fn();
    vi.stubGlobal('matchMedia',vi.fn(()=>({matches:reduced})));
    try {
      await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-quote-content')!.click());
      expect(original.scrollIntoView).toHaveBeenCalledWith({block:'center',behavior:reduced?'instant':'smooth'});
    } finally {vi.unstubAllGlobals();}
  });
  it('quotes an exact selection from an older message outside the history window',async()=>{
    const turns=Array.from({length:12},(_,i)=>({messageId:`turn-${i}`,question:`Question ${i}`,result:{answer:`Answer ${i}: exact phrase.`,sources:[]}}));
    const onAsk=vi.fn().mockResolvedValue(true);
    await render(turns[0].result,{turns,draft:'Explain this',onAsk});
    const paragraph=document.querySelector('.site-assistant-response p')!;
    const range=document.createRange();range.setStart(paragraph.firstChild!,10);range.setEnd(paragraph.firstChild!,22);
    window.getSelection()!.removeAllRanges();window.getSelection()!.addRange(range);
    await act(async()=>paragraph.dispatchEvent(new Event('pointerup',{bubbles:true})));
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-quote-selection')!.click());
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-compose button[type="submit"]')!.click());
    expect(onAsk.mock.calls[0][3]).toEqual([{messageId:'turn-0:assistant',messageVersion:1,role:'assistant',selectedText:'exact phrase',sourceStatus:'complete'}]);
    expect(document.querySelector('.site-assistant-compose .site-assistant-quote')).toBeNull();
  });
  it('distinguishes stopping from confirmed stop and prevents duplicate submissions while stopping',async()=>{
    const props=await render({answer:'',sources:[]},{busy:true,stopping:true,draft:'new conditions',turns:[{question:'original',createdAt:Date.now()}]});
    expect(document.querySelector('.site-assistant-progress-heading')?.textContent).toContain('正在停止');
    expect(document.querySelector<HTMLButtonElement>('button[aria-label="调整当前任务"][type="submit"]')?.disabled).toBe(true);
    await act(async()=>document.querySelector('form.site-assistant-compose')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
    expect(props.onAsk).not.toHaveBeenCalled();
  });
  it('queues a follow-up explicitly and keeps active progress on the running task',async()=>{
    const onAsk=vi.fn().mockResolvedValue(true);
    const props=await render({answer:'',sources:[]},{busy:true,activeMessageId:'root',draft:'next task',onAsk,turns:[{messageId:'root',question:'running',deliveryState:'running',progress:[{id:1,phase:'tool',tool:'statistics',state:'running',elapsedMs:10}]},{messageId:'next',question:'queued',deliveryState:'queued'}]});
    expect(document.querySelectorAll('.site-assistant-turn')[0].textContent).toContain('正在查询统计数据');
    expect(document.querySelectorAll('.site-assistant-turn')[1].textContent).toContain('等待本对话的上一条回复');
    await act(async()=>document.querySelector<HTMLButtonElement>('[aria-label="发送方式"]')!.click());
    await act(async()=>Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(option=>option.textContent?.includes('加入队列'))!.click());
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-compose button[type="submit"]')!.click());
    expect(onAsk).toHaveBeenCalledWith('next task',false,[],[],'queue');
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,busy:false,paused:true})));
    expect(document.body.textContent).toContain('任务和队列已暂停');expect(document.body.textContent).toContain('恢复队列');
  });
  it('keeps thinking controls and only the Qwen filing when the model is fixed', async () => {
    await render({answer:'',sources:[]},{turns:[],embedded:true,providers:['bailian']});
    expect(document.querySelector('[aria-label="聊天模型"]')).toBeNull();
    expect(document.querySelector('[aria-label="思考模式"]')).toBeTruthy();
    expect(document.body.textContent).toContain('ZheJiang-TongYiQianWen-20230901');
    expect(document.body.textContent).not.toContain('DeepSeek');
  });
  it('offers Qwen and DeepSeek in the composer',async()=>{
    const props=await render({answer:'',sources:[]},{turns:[],embedded:true,providers:['bailian','deepseek']});
    const button=document.querySelector<HTMLButtonElement>('[aria-label="聊天模型"]')!;
    expect(button.textContent).toContain('Qwen-3.8 Flash');
    await act(async()=>button.click());
    const options=[...document.querySelectorAll<HTMLElement>('[role="radio"]')];
    expect(options.map(option=>option.textContent)).toEqual(['Qwen-3.8 Flash','DeepSeek Flash']);
    await act(async()=>options[1].click());
    expect(props.onProviderChange).toHaveBeenCalledWith('deepseek');
  });
  it('keeps model and thinking choices independent in the combined composer menu', async () => {
    const props = await render({ answer: '', sources: [] }, { turns: [], embedded: true, providers: ['openai','bailian','deepseek'] });
    const trigger = document.querySelector<HTMLButtonElement>('button[aria-label="模型和思考模式"]')!;
    await act(async () => trigger.click());
    const panel = document.querySelector('.site-assistant-settings-menu')!;
    const [models, modes] = panel.querySelectorAll('[role="radiogroup"]');
    const choices = (group: Element) => Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    expect(choices(models).map(item => item.textContent)).toEqual(['GPT-6 Luna', 'Qwen-3.8 Flash', 'DeepSeek Flash']);
    await act(async () => choices(models)[2].click());
    await act(async () => choices(modes)[1].click());
    expect(props.onProviderChange).toHaveBeenCalledWith('deepseek');
    expect(props.onThinkingChange).toHaveBeenCalledWith('fast');
    await act(async () => roots.at(-1)!.render(createElement(SiteAssistantDialog, { ...props, provider: 'deepseek', thinking: 'fast' })));
    expect(models.querySelector('[aria-checked="true"]')?.textContent).toBe('DeepSeek Flash');
    expect(modes.querySelector('[aria-checked="true"]')?.textContent).toBe('快速');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
  it('shows actual execution states and collapses them after completion while revealing a complete answer and table immediately',async()=>{
    const createdAt=Date.now()-2000;
    const steps=[
      {id:1,phase:'model' as const,activity:'plan' as const,state:'running' as const,elapsedMs:0},
      {id:2,phase:'tool' as const,state:'running' as const,tool:'person',scope:{event:'333' as const},elapsedMs:10,durationMs:30,sourceCount:2},
      {id:3,phase:'review' as const,state:'running' as const,elapsedMs:40},
      {id:4,phase:'model' as const,activity:'write' as const,state:'running' as const,elapsedMs:80},
    ];
    const turns=[{question:'对比成绩',createdAt,requestId:'fixture-request',progress:[steps[0]]}];
    const props=await render({answer:'',sources:[]},{turns,busy:true});
    expect(document.querySelector('.site-assistant-progress-heading')?.textContent).toContain('第 1 步 正在梳理问题并规划回答');
    for(const [index,label] of ['正在读取选手成绩 三阶','正在对照证据核对回答','正在组织内容并生成回答'].entries()){
      const step=index+1;
      const progress=steps.slice(0,step+1).map((item,i)=>i===step?item:{...item,state:'complete' as const});
      await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,turns:[{...turns[0],progress}]})));
      expect(document.querySelectorAll('.site-assistant-progress-heading')).toHaveLength(1);
      expect(document.querySelector('.site-assistant-progress-heading')?.textContent).toContain(`第 ${step+1} 步 ${label}`);
      expect(document.querySelector('.site-assistant-progress-steps')).toBeNull();
      expect(document.querySelector('.site-assistant-progress .more-toggle')).toBeNull();
    }
    const longAnswer='完整回答，不需要等待逐字播放。'.repeat(150);
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,busy:false,turns:[{...turns[0],result:{answer:longAnswer,sources:[],artifacts:[{kind:'table',title:'结果',columns:['成绩'],rows:[['12.34']]}]},partial:false,endState:'complete',finishedAt:Date.now(),progress:steps.map(p=>({...p,state:'complete' as const,durationMs:100}))}]})));
    expect(document.querySelector('.site-assistant-prose')?.textContent).toContain(longAnswer);
    expect(document.querySelector('.site-assistant-table')?.textContent).toContain('12.34');
    expect(document.querySelector('.site-assistant-progress .more-toggle')?.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelectorAll('.site-assistant-letter')).toHaveLength(0);
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-progress .more-toggle')!.click());
    expect(document.querySelector('.site-assistant-progress .more-toggle')?.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelectorAll('.site-assistant-progress-steps li')).toHaveLength(4);
    expect(document.querySelector('.site-assistant-progress')?.textContent).not.toContain('·');
    expect(document.querySelector('.site-assistant-progress-steps')?.textContent).toContain('已读取 2 条来源');
  });
  it('summarizes incomplete query evidence before a later planning timeout, with all steps still available',async()=>{
    await render(result,{error:'timeout',turns:[{question:'查比赛',deliveryError:'timeout',endState:'error',progress:[
      {id:1,phase:'tool',state:'partial',tool:'analysis_query',elapsedMs:100,reused:true},
      {id:2,phase:'model',activity:'plan',state:'running',elapsedMs:200},
    ]}]});
    const heading=document.querySelector('.site-assistant-progress-heading')!;
    await act(async()=>heading.querySelector<HTMLButtonElement>('button')!.click());
    const details=document.querySelector('.site-assistant-progress .more-toggle-panel')!;
    expect(details.textContent).toContain('资料不完整');
    expect(details.textContent).toContain('可缩小范围后再查');
    expect(document.querySelectorAll('.site-assistant-progress-steps li')).toHaveLength(2);
  });
  it('identifies the timed-out action in one line and suppresses an empty unfinished draft',async()=>{
    await render({answer:'',sources:[]},{busy:false,error:'timeout',turns:[{
      question:'近三个月谁夺冠最多',endState:'error',deliveryError:'timeout',partial:true,result:{answer:'',sources:[]},createdAt:0,finishedAt:58000,
      progress:[{id:2,phase:'tool',tool:'recent_3x3_champions',state:'running',elapsedMs:10,scope:{from:'2026-08-23',to:'2026-11-23'}}],
    }]});
    expect(document.querySelectorAll('.site-assistant-progress-heading')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-progress-heading')?.textContent).toBe('用时 58秒');
    expect(document.body.textContent).toContain('这次查询超时了');
    expect(document.querySelector('.site-assistant-incomplete')).toBeNull();
    expect(document.querySelector('.site-assistant-response')).toBeNull();
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-progress .more-toggle')!.click());
    expect(document.querySelector('.site-assistant-progress-steps')?.textContent).toContain('统计 WCA 三阶决赛夺冠次数');
  });
  it('marks a cancelled running step as interrupted, never completed',async()=>{
    await render({answer:'',sources:[]},{busy:false,turns:[{question:'查询',createdAt:Date.now()-1000,finishedAt:Date.now(),endState:'stopped',progress:[{id:1,phase:'tool',tool:'pages',state:'running',elapsedMs:20}]}]});
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-progress .more-toggle')!.click());
    expect(document.querySelector('.site-assistant-progress-steps [data-state="stopped"]')?.textContent).toContain('已中断');
    expect(document.querySelector('.site-assistant-progress-steps [data-state="complete"]')).toBeNull();
  });
  it('accepts longer writing prompts and shows an editable thinking choice',async()=>{
    const draft='内容'.repeat(1000);
    const props=await render({answer:'',sources:[]},{draft,turns:[]});
    expect(document.querySelector<HTMLTextAreaElement>('.site-assistant-compose textarea')?.maxLength).toBe(SITE_ASSISTANT_QUESTION_MAX_LENGTH);
    expect(document.querySelector('.site-assistant-input-count')).toBeNull();
    expect(document.body.textContent).toContain('写作与翻译');
    const choose=document.querySelector<HTMLButtonElement>('button[aria-label="思考模式"]')!;
    await act(async()=>choose.click());
    await act(async()=>{Array.from(document.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find(option=>option.textContent==='深入')!.click();});
    expect(props.onThinkingChange).toHaveBeenCalledWith('deep');
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-compose button[type="submit"]')!.click());
    expect(props.onAsk).toHaveBeenCalledWith(draft,false,[],[],'queue');
  });
  it('only shows the length count near the limit and keeps the mode fixed during generation',async()=>{
    await render({answer:'',sources:[]},{draft:'x'.repeat(SITE_ASSISTANT_QUESTION_MAX_LENGTH),busy:true});
    expect(document.querySelector('.site-assistant-input-count')?.textContent).toBe(`${SITE_ASSISTANT_QUESTION_MAX_LENGTH}/${SITE_ASSISTANT_QUESTION_MAX_LENGTH}`);
    expect(document.querySelector('button[aria-label="思考模式"]')).toBeNull();
    expect(document.querySelector('button[aria-label="发送方式"]')).not.toBeNull();
  });
});

async function openAnswerMenu() {
  await act(async()=>document.querySelector<HTMLButtonElement>('.assistant-answer-toolbar button[aria-label="更多"]')!.click());
}

async function chooseAnswerAction(label: string) {
  await openAnswerMenu();
  await act(async()=>Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(el=>el.textContent?.includes(label))!.click());
}

describe('assistant image interactions',()=>{
  const image={mediaType:'image/png' as const,data:'fixture'};
  const empty={answer:'Screenshot',sources:[]};
  it('sends image-only messages and keeps original images for regeneration and edits',async()=>{
    const props=await render(empty,{images:[image],turns:[{question:'',images:[image],result:empty}]});
    await act(async()=>{document.querySelector<HTMLButtonElement>('.site-assistant-compose button[type="submit"]')!.click();});
    expect(props.onAsk).toHaveBeenCalledWith('',false,[image],[],'queue');
    expect(props.onImagesChange).toHaveBeenCalledWith([]);
    await chooseAnswerAction('重试');
    expect(props.onAsk).toHaveBeenCalledWith('',true,[image]);
    await act(async()=>{document.querySelector<HTMLButtonElement>('button[title="编辑问题"]')!.click();});
    expect(document.querySelector('.site-assistant-edit img')).not.toBeNull();
    await act(async()=>{document.querySelector<HTMLButtonElement>('.site-assistant-edit button[type="submit"]')!.click();});
    expect(props.onAsk).toHaveBeenLastCalledWith('',true,[image]);
  });
  it('accepts pasted and selected image files through the same preparation boundary',async()=>{
    vi.mocked(prepareAssistantImage).mockResolvedValue(image);
    const props=await render(empty);
    const file=new File(['test'],'test.png',{type:'image/png'});
    const paste=new Event('paste',{bubbles:true,cancelable:true});
    Object.defineProperty(paste,'clipboardData',{value:{files:[file]}});
    await act(async()=>{document.querySelector('.site-assistant-compose textarea')!.dispatchEvent(paste);});
    expect(paste.defaultPrevented).toBe(true);
    expect(props.onImagesChange).toHaveBeenCalledWith([image]);
    const input=document.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input,'files',{value:[file]});
    await act(async()=>{input.dispatchEvent(new Event('change',{bubbles:true}));});
    expect(prepareAssistantImage).toHaveBeenCalledWith(file);
  });
  it('discards a pending image conversion when a new conversation starts',async()=>{
    let finish!:(value:typeof image)=>void;
    vi.mocked(prepareAssistantImage).mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
    const props=await render(empty);
    const input=document.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input,'files',{value:[new File(['test'],'test.png',{type:'image/png'})]});
    await act(async()=>{input.dispatchEvent(new Event('change',{bubbles:true}));});
    await act(async()=>{document.querySelector<HTMLButtonElement>('button[title="新对话"]')!.click();});
    await act(async()=>{finish(image);});
    expect(props.onImagesChange).not.toHaveBeenCalled();
    expect(props.onNew).toHaveBeenCalledTimes(1);
  });
});

describe('assistant linked table presentation',()=>{
  it('renders Markdown result tables and leaves missing scores empty',async()=>{
    await render({answer:'个人最好成绩：\n\n| 项目 | 单次 | 平均 |\n| --- | --- | --- |\n| 三阶 | 7.50 | 8.03 |\n| 单手 | 15.82 |',sources:[]});
    const table=document.querySelector('.site-assistant-prose .site-assistant-table table')!;
    expect([...table.querySelectorAll('th')].map(cell=>cell.textContent)).toEqual(['项目','单次','平均']);
    expect([...table.querySelectorAll('tbody tr')].map(row=>[...row.querySelectorAll('td')].map(cell=>cell.textContent))).toEqual([
      ['三阶','7.50','8.03'],['单手','15.82',''],
    ]);
  });
  it('updates a streaming table without losing cells when the answer completes',async()=>{
    const header='| 项目 | 单次 | 平均 |\n| --- | --- | --- |\n';
    const turn={question:'成绩',partial:true,result:{answer:header+'| 三阶 | 7.',sources:[]}};
    const props=await render(turn.result,{busy:true,turns:[turn]});
    expect([...document.querySelectorAll('.site-assistant-prose td')].map(cell=>cell.textContent)).toEqual(['三阶','7.','']);
    await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,busy:false,turns:[{...turn,partial:false,result:{answer:header+'| 三阶 | 7.50 | 8.03 |',sources:[]}}]})));
    expect([...document.querySelectorAll('.site-assistant-prose td')].map(cell=>cell.textContent)).toEqual(['三阶','7.50','8.03']);
  });
  it('preserves table citations and code while rejecting unverified links',async()=>{
    const person={id:'person:2019LIUZ14',title:'个人成绩',href:'/wca/persons/2019LIUZ14',read:true};
    const table='| 项目 | 来源 |\n| --- | --- |\n| ~~旧值~~ `333` | [[person:2019LIUZ14]] |\n| [未知](https://example.com) | — |';
    await render({answer:table+'\n\n```text\n'+table+'\n```',sources:[person]});
    expect(document.querySelectorAll('.site-assistant-prose table')).toHaveLength(1);
    expect(document.querySelector('td code')?.textContent).toBe('333');
    expect(document.querySelector('td del')?.textContent).toBe('旧值');
    expect(document.querySelector('td .site-assistant-citation')?.getAttribute('href')).toBe('/zh/wca/persons/2019LIUZ14');
    expect(document.querySelector('a[href="https://example.com"]')).toBeNull();
    expect(document.querySelector('pre code')?.textContent).toContain('| --- | --- |');
  });
  it.each([false,true])('omits actions already shown as citations (explicit: %s)',async(explicit)=>{
    const person={id:'person:2017YANR02',title:'颜瑞民',href:'/wca/persons/2017YANR02',read:true};
    await render({
      answer:`颜瑞民参加过 26 场比赛。${explicit ? ` [[${person.id}]]` : ''}`,
      sources:[person],
      actions:[person,{id:'timer',title:'计时器',href:'/timer'}],
    });
    expect(document.querySelectorAll('a[href="/zh/wca/persons/2017YANR02"]')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-citation')?.textContent).toBe('颜瑞民');
    expect(document.querySelector('.site-assistant-navigation')?.textContent).toBe('打开 计时器');
  });
  it('keeps actions for sources that are not cited',async()=>{
    await render({answer:`比赛见来源。 [[${sources[0].id}]]`,sources,actions:sources});
    expect(document.querySelectorAll('.site-assistant-navigation a')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-navigation a')?.getAttribute('href')).toBe('/zh/wca/comp/Taipei2026');
  });
  it('puts the host flag before competition names outside the first column',async()=>{
    await render({answer:'排名见下表。',sources:[],actions:[sources[0]],artifacts:[{
      kind:'table',title:'排名',columns:['名次','选手','WCA ID','成绩','地区','比赛','日期'],
      columnKinds:['text','text','text','text','country','text','date'],
      rows:[['1','One','2017WANY29','12.71','CN','World Championship 2025','2025-07-03'],['2','Two','2024LUUZ11','15.05','CN','Taipei 2026','2026-01-01']],
      links:['/wca/persons/2017WANY29','/wca/persons/2024LUUZ11'],
      cellLinks:[[null,null,null,null,null,sources[0].href,null],[null,null,null,null,null,sources[1].href,null]],
    }]});
    const rows=document.querySelectorAll('.site-assistant-table tbody tr');
    expect(rows[0].children[1].querySelector('.fi-cn')).not.toBeNull();
    expect(rows[0].children[1].querySelector('a[href="/zh/wca/teams?team=7"]')).not.toBeNull();
    expect(rows[0].children[1].querySelector('a[href="/zh/wca/persons/2017WANY29"]')?.textContent).toBe('One');
    expect(rows[0].children[0].querySelector('a')).toBeNull();
    expect(Array.from(document.querySelectorAll('.site-assistant-table th'), cell => cell.textContent)).not.toContain('WCA ID');
    expect(rows[0].children[3].textContent?.trim()).toBe('中国');
    const competition=rows[0].children[4];
    expect(competition.querySelector('a')?.getAttribute('href')).toBe('/zh/wca/comp/WC2025');
    expect(competition.querySelector('.comp-cell')?.firstElementChild?.classList.contains('fi-us')).toBe(true);
    expect(competition.textContent).toBe(' 世界锦标赛');
    expect(rows[1].children[4].querySelector('img.cr-flag-img')?.getAttribute('alt')).toBe('Chinese Taipei');
    expect(document.querySelector('a[href="/zh/wca/persons/2017WANY29"]')).not.toBeNull();
    expect(document.querySelector('.site-assistant-navigation')).toBeNull();
  });
  it('shows verified profiles, teams and venue locations in Markdown results',async()=>{
    await render({answer:'| 选手 | 比赛 |\n| --- | --- |\n| One | 合肥公开赛 |',sources:[
      {id:'p',title:'One',href:'/wca/persons/2017WANY29',read:true},
      {id:'c',title:'合肥公开赛',href:'/wca/comp/HF2026',read:true},
    ]});
    const table=document.querySelector('.site-assistant-prose table.wse-table')!;
    expect(table.querySelector('a[href="/zh/wca/persons/2017WANY29"]')?.textContent).toBe('One');
    expect(table.querySelector('a[href="/zh/wca/teams?team=7"]')).not.toBeNull();
    expect(table.querySelector('a[href="/zh/wca/comp/HF2026"]')).not.toBeNull();
    expect(table.querySelector('.site-assistant-venue')?.textContent).toMatch(/安徽.*合肥/);
  });
  it('preserves both identities in a shared podium cell',async()=>{
    const first='https://www.worldcubeassociation.org/persons/2017WANY29',second='https://www.worldcubeassociation.org/persons/2024LUUZ11';
    await render({answer:'',sources:[],artifacts:[{kind:'table',title:'同场选手',columns:['选手组合'],rows:[[`[One](${first})、[Two](${second})`]]}]});
    const cell=document.querySelector('.site-assistant-table td')!;
    expect(cell.querySelector('a[href="/zh/wca/persons/2017WANY29"]')?.textContent).toBe('One');
    expect(cell.querySelector('a[href="/zh/wca/persons/2024LUUZ11"]')?.textContent).toBe('Two');
    expect(cell.textContent).not.toContain('https://');
  });
  it('shows each competition once in the table and omits duplicate open actions',async()=>{
    await render(result);
    expect(document.querySelectorAll('.site-assistant-table tbody tr')).toHaveLength(2);
    expect(document.querySelector('.site-assistant-navigation')).toBeNull();
    expect(document.querySelectorAll('a[href="/zh/wca/comp/WC2025"]')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-prose')?.textContent).toBe('日期见下表。');
    expect(loadFlagData).toHaveBeenCalledWith({persons:false});
  });

  it('shows dates and registration notes but no second list or citation strip in a saved paragraph',async()=>{
    const sources = [
      {id:'comp:A',title:'台北公开赛',href:'/wca/comp/A',read:true},
      {id:'comp:B',title:'东京冬季赛',href:'/wca/comp/B',read:true},
    ];
    await render({answer:'“最近”按 12 月 1 至 14 日理解。已查到的近期赛事包括：12 月 2 日，台北的台北公开赛；12 月 4 日，东京的东京冬季赛。 [[comp:A]] [[comp:B]] 报名截止时间尚待确认。',
      sources,artifacts:[{kind:'table',title:'比赛（共 5 场，列出前 2 场）',columns:['比赛','城市','国家或地区','日期'],columnKinds:['text','text','country','date'],
        rows:[['台北公开赛','台北','TW','2026-12-02'],['东京冬季赛','东京','JP','2026-12-04']],links:sources.map(s=>s.href)}]});
    const prose=document.querySelector('.site-assistant-prose')?.textContent;
    expect(prose).toContain('12 月 1 至 14 日');
    expect(prose).toContain('报名截止时间尚待确认');
    expect(prose).not.toMatch(/公开赛|冬季赛/);
    expect(document.querySelectorAll('.site-assistant-citation')).toHaveLength(0);
    expect(document.querySelectorAll('.site-assistant-table tbody tr')).toHaveLength(2);
  });

  it('renders a saved single-country directory once and retains new details outside the rows',async()=>{
    const source={id:'comp:Nanchang2026',title:'南昌冬季赛',href:'/wca/comp/Nanchang2026',read:true};
    const row={...result.artifacts![0],kind:'table' as const,title:'比赛',columns:['比赛','城市','地区','日期'],
      columnKinds:['text','text','country','date'] as const,rows:[['南昌冬季赛','Nanchang, Jiangxi','CN','2026-11-29']],links:[source.href]};
    await render({answer:'接下来在中国举行的比赛有：\n\n- 11月29日：南昌冬季赛（江西南昌）\n\n报名截止时间尚待确认。 [[comp:Nanchang2026]]',
      sources:[source],actions:[source],artifacts:[{...row,columnKinds:[...row.columnKinds]}]});
    expect(document.querySelector('.site-assistant-prose')?.textContent).toBe('报名截止时间尚待确认。');
    expect(document.querySelectorAll('a[href="/zh/wca/comp/Nanchang2026"]')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-table')?.textContent).toContain('南昌');
    expect(document.querySelector('.site-assistant-table')?.textContent).not.toMatch(/Nanchang|Jiangxi|地区/);
    expect(document.querySelector('.site-assistant-table .country-flag')).toBeNull();
  });

  it('uses canonical country flags, including the Chinese Taipei asset, and date cells',async()=>{
    await render(result);
    const countries=document.querySelectorAll('td.site-assistant-country');
    expect(countries[0].querySelector('.fi-us.country-flag')).not.toBeNull();
    expect(countries[0].textContent?.trim()).toBe('美国');
    expect(countries[1].querySelector('img.cr-flag-img.country-flag-ct')?.getAttribute('alt')).toBe('Chinese Taipei');
    expect(document.querySelectorAll('.comp-cell')).toHaveLength(2);
    expect([...document.querySelectorAll('td.site-assistant-date')].map(n=>n.textContent)).toEqual(['2025-07-03~06','2026-01-01']);
  });

  it('retains unrelated navigation and avoids a redundant single-source citation',async()=>{
    await render({...result,sources:[sources[0]],actions:[...sources,{id:'tool',title:'计时器',href:'/timer'},{id:'duplicate',title:'计时器',href:'/timer'}]});
    expect(document.querySelectorAll('.site-assistant-navigation a')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-navigation a')?.getAttribute('href')).toBe('/zh/timer');
    expect(document.querySelector('.site-assistant-citation')).toBeNull();
  });
});

it('keeps feedback in one menu and does not apply failed saves',async()=>{
  const id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
  const props=await render(result,{turns:[{question:'PLL?',result,requestId:id,feedback:'helpful'}]});
  const open = openAnswerMenu;
  const bad = async()=>act(async()=>Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(el=>el.textContent?.includes('回复不佳'))!.click());
  await open();
  expect(document.querySelector('[role="option"][aria-selected="true"]')?.textContent).toContain('回复优秀');
  vi.mocked(sendAssistantEvent).mockRejectedValueOnce(new Error('offline'));
  await bad();
  expect(props.onFeedback).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain('反馈未保存');
  await open(); await bad();
  expect(props.onFeedback).toHaveBeenCalledWith(id,'other');
});

it('opens a single-message share preview without publishing it and offers branching',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch');
  const onBranch=vi.fn();
  await render(result,{onBranch,turns:[{question:'PLL?',result,createdAt:1793034000000}]});
  const labels=Array.from(document.querySelectorAll('.assistant-answer-toolbar button')).map(el=>el.getAttribute('aria-label'));
  expect(labels).toEqual(['复制','引用回答','朗读','更多']);
  await chooseAnswerAction('分享');
  await act(async()=>{ await vi.dynamicImportSettled(); });
  expect(document.querySelector('.assistant-share-dialog')?.textContent).toContain('分享这条消息的公开链接');
  expect(fetcher.mock.calls.some(([url])=>String(url).includes('/site-assistant/shares'))).toBe(false);
  await act(async()=>document.querySelector<HTMLButtonElement>('.assistant-share-dialog button[aria-label="关闭"]')!.click());
  await act(async()=>document.querySelector<HTMLButtonElement>('button[aria-label="更多"]')!.click());
  await act(async()=>Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(el=>el.textContent?.includes('创建对话分支'))!.click());
  expect(onBranch).toHaveBeenCalledWith(0);
  fetcher.mockRestore();
});

it('cancels cloud generation without showing a failure or starting browser speech',async()=>{
  let signal:AbortSignal|undefined;
  vi.mocked(playAssistantSpeech).mockImplementationOnce(async(_input,current)=>{
    signal=current;
    await new Promise<void>((_resolve,reject)=>current.addEventListener('abort',()=>reject(current.reason),{once:true}));
  });
  await render({answer:'回答',sources:[]});
  await act(async()=>document.querySelector<HTMLButtonElement>('button[aria-label="朗读"]')!.click());
  expect(document.body.textContent).toContain('正在生成语音');
  expect(document.querySelector('button[aria-label="选择语速"]')).not.toBeNull();
  await act(async()=>document.querySelector<HTMLButtonElement>('button[aria-label="停止朗读"]')!.click());
  expect(document.querySelector('button[aria-label="选择语速"]')).toBeNull();
  expect(signal?.aborted).toBe(true);
  expect(document.body.textContent).not.toContain('使用浏览器朗读');
  expect(document.querySelector('button[aria-label="朗读"]')).not.toBeNull();
});

it('switches read aloud to stop and ignores queued speech after stopping',async()=>{
  const speak = vi.fn(), cancel = vi.fn();
  vi.stubGlobal('speechSynthesis', { speak, cancel });
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  try {
    await render({ answer: '这是用于验证朗读停止的长回答。'.repeat(50), sources: [] });
    await act(async()=>document.querySelector<HTMLButtonElement>('button[aria-label="朗读"]')!.click());
    expect(speak).not.toHaveBeenCalled();
    await act(async()=>Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(button=>button.textContent==='使用浏览器朗读')!.click());
    expect(speak).toHaveBeenCalledTimes(1);
    const first = speak.mock.calls[0][0];
    await act(async()=>document.querySelector<HTMLButtonElement>('button[aria-label="停止朗读"]')!.click());
    await act(async()=>first.onend());
    expect(speak).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(document.querySelector('button[aria-label="朗读"]')).not.toBeNull();
  } finally { vi.unstubAllGlobals(); }
});

it('links verified addresses in the answer body and preserves Markdown labels',async()=>{
  await render({answer:'训练：/recognize/pll（PLL 观察）。也可打开 [识别训练](/zh/recognize/pll) 或 /timer?content=pll。',sources:[
    {id:'pll',title:'观察',href:'/recognize/pll',read:true},
  ],actions:[{id:'trainer',title:'公式训练',href:'/timer?content=pll'}]});
  const links=[...document.querySelectorAll<HTMLAnchorElement>('.site-assistant-inline-link')];
  expect(links.map(a=>[a.textContent,a.getAttribute('href')])).toEqual([
    ['/recognize/pll','/zh/recognize/pll'],
    ['识别训练','/zh/recognize/pll'],
    ['/timer?content=pll','/zh/timer?content=pll'],
  ]);
});

it('links the verified 2x2 solver address in a reply with multiple sources',async()=>{
  await render({answer:'二阶魔方求解器在这里：二阶 — 求解器（/scramble/solver?event=222）。你也可以先打开魔方求解器总入口。',sources:[
    {id:'solver-222',title:'二阶 — 求解器',href:'/scramble/solver?event=222',read:false},
    {id:'solver',title:'魔方求解器',href:'/scramble/solver',read:false},
  ]});
  const link=document.querySelector<HTMLAnchorElement>('.site-assistant-inline-link');
  expect(link?.textContent).toBe('/scramble/solver?event=222');
  expect(link?.getAttribute('href')).toBe('/zh/scramble/solver?event=222');
});

it('does not link code, unverified paths, or partial matches of a verified path',async()=>{
  await render({answer:'`/recognize/pll` /recognize/pll/unknown /recognize/pll?unknown=1 https://evil.example/recognize/pll [未知](/unknown)\n\n```text\n/recognize/pll\n```',sources:[
    {id:'pll',title:'观察',href:'/recognize/pll',read:true},
  ]});
  expect(document.querySelector('.site-assistant-inline-link')).toBeNull();
  expect(document.querySelectorAll('code')).toHaveLength(2);
  expect(document.querySelector('a[href="/zh/unknown"]')).toBeNull();
});

it('renders verified public source metadata while rejecting private addresses and unverified Markdown links',async()=>{
  await render({answer:'公告。[[news:official]] [[external]] 不可信链接。[[bad]] [自行生成的链接](https://unverified.example/path)',sources:[
    {id:'news:official',title:'Official news',href:'https://www.worldcubeassociation.org/posts/example',read:true},
    {id:'external',title:'Retrieved documentation',href:'https://docs.example.org/guide',read:true},
    {id:'bad',title:'Bad source',href:'https://localhost/private',read:true},
  ]});
  expect(document.querySelector('a[href="https://www.worldcubeassociation.org/posts/example"]')).not.toBeNull();
  expect(document.querySelector('a[href="https://docs.example.org/guide"]')).not.toBeNull();
  expect(document.querySelector('a[href*="localhost"]')).toBeNull();
  expect(document.querySelector('a[href*="unverified.example"]')).toBeNull();
});

it('groups verified statistics sources by scope and dataset date',async()=>{
  const stats={basis:'按比赛开始日期统计',dataDate:'2026-10-01'};
  await render({answer:'统计结果',sources:[
    ...sources.map(source=>({...source,statistics:stats})),
    {...sources[0],id:'duplicate',statistics:stats},
    {...sources[0],read:false,statistics:{basis:'unread'}},
    {...sources[0],href:'javascript:void(0)',statistics:{basis:'unsafe'}},
  ]});
  const evidence=document.querySelector('.assistant-answer-evidence')!;
  expect(evidence.textContent).toContain(stats.basis);
  expect(evidence.textContent).toContain(stats.dataDate);
  expect(evidence.querySelectorAll('strong')).toHaveLength(1);
  expect(evidence.querySelectorAll('details li a')).toHaveLength(2);
  expect(evidence.textContent).not.toMatch(/unread|unsafe/);
});

it('keeps ordinary replies and legacy citations free of inferred statistics',async()=>{
  await render({answer:'这是一条说明。',sources});
  expect(document.querySelector('.assistant-answer-evidence')).toBeNull();
});

it('renders the overnight itinerary as linked cards and keeps the copy text out of the visible answer', async () => {
  const id = 'DongguanDecade2026';
  const train = { code: 'D931', from: '上海虹桥', to: '虎门', sleeper: true, durationMinutes: 644,
    departure: '2026-12-19 20:00', arrival: '2026-12-20 06:44', marginMinutes: 6 };
  await render({
    answer: '复制用的纯文字行程', sources: [
      { id: 'comp:' + id, href: '/wca/comp/' + id, title: 'Dongguan Decade 2026', read: true },
      { id: 'trip:out', href: 'https://train.qunar.com/train/tickets/shanghai-to-humen/2026-12-19', title: 'D931', read: true },
    ], trip: {
      id, name: 'Dongguan Decade 2026', nameZh: '2026WCA东莞十年魔方赛', startDate: '2026-12-20', endDate: '2026-12-20',
      address: '厚街酒店', origin: '上海', destination: '东莞', mode: 'both',
      schedule: { arriveBy: '2026-12-20 07:30', leaveAt: '2026-12-20 18:50', finish: 'day' },
      rail: { hub: '虎门', outbound: train, venueArrival: '2026-12-20 07:24', departAfter: '2026-12-20 19:50',
        outboundQuery: { from: '上海虹桥', fromCode: 'AOH', to: '虎门', toCode: 'IUQ', date: '2026-12-19' },
        inboundQuery: { from: '虎门', fromCode: 'IUQ', to: '上海虹桥', toCode: 'AOH', date: '2026-12-20' },
        inbound: { ...train, from: '虎门', to: '上海虹桥', code: 'D933', marginMinutes: -12,
          departure: '2026-12-20 19:38', arrival: '2026-12-21 06:47' },
        transfer: { name: '虎门火车站', mins: 30, via: '▶ 乘地铁 → 步行' } },
    },
  });
  const card = document.querySelector('.ct-trip')!;
  expect(card.textContent).toContain('东莞十年赛');
  expect(card.textContent).not.toContain('Dongguan');
  expect(document.querySelector('.site-assistant-prose')).toBeNull();
  expect(card.querySelector('[data-risk="tight"]')?.querySelector('.ct-verdict')?.textContent).toContain('07:24 到场');
  expect(card.querySelector('[data-risk="tight"]')?.querySelector('.ct-badge')?.textContent).toBe('仅余 6 分钟');
  expect(card.querySelector('[data-risk="miss"]')?.querySelector('.ct-verdict')?.textContent).toContain('不建议赶');
  expect(card.querySelector('[data-risk="miss"]')?.querySelector('.ct-badge')?.textContent).toBe('差 12 分钟');
  expect(card.querySelectorAll('sup')).toHaveLength(2);
  expect(card.querySelector('a.ct-code')?.textContent).toBe('D931');
  expect(card.querySelector('a.ct-code')?.getAttribute('href')).toContain('train.qunar.com');
  expect([...card.querySelectorAll<HTMLAnchorElement>('.ct-rail-links a')].map(a => decodeURI(a.href))).toEqual([
    'https://kyfw.12306.cn/otn/leftTicket/init?linktypeid=dc&fs=上海虹桥,AOH&ts=虎门,IUQ&date=2026-12-19&flag=N,N,Y',
    'https://kyfw.12306.cn/otn/leftTicket/init?linktypeid=dc&fs=虎门,IUQ&ts=上海虹桥,AOH&date=2026-12-20&flag=N,N,Y',
    'https://kyfw.12306.cn/otn/leftTicket/init?linktypeid=dc&fs=虎门,IUQ&ts=上海虹桥,AOH&date=2026-12-21&flag=N,N,Y',
  ]);
  const directions = card.querySelector('details')!;
  expect(directions.open).toBe(false);
  await act(async () => directions.querySelector('summary')!.click());
  expect(directions.open).toBe(true);
  expect(directions.querySelectorAll('li')).toHaveLength(2);
});
