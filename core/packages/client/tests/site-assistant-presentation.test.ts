// @vitest-environment jsdom
import { act, createElement, type AnchorHTMLAttributes, type ReactNode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SITE_ASSISTANT_QUESTION_MAX_LENGTH, type AssistantAnswer } from '@cuberoot/shared/site-assistant';

vi.mock('next/link',()=>({useLinkStatus:()=>({pending:false}),default:({children,prefetch:_prefetch,...props}:AnchorHTMLAttributes<HTMLAnchorElement> & {children?:ReactNode;prefetch?:boolean})=>createElement('a',props,children)}));
vi.mock('next/navigation',()=>({useParams:()=>({lang:'zh'}),usePathname:()=>'/zh/chat'}));
vi.mock('@/hooks/useSpeechToText',()=>({useSpeechToText:()=>({listening:false,start:vi.fn(),stop:vi.fn()})}));
vi.mock('@/lib/site-assistant-request',()=>({queryCompetitionCount:vi.fn(),sendAssistantEvent:vi.fn().mockResolvedValue({ok:true})}));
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
import { useAuthStore } from '@/lib/auth-store';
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
async function change(input:HTMLInputElement|HTMLSelectElement,value:string){
  await act(async()=>{
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value')!.set!.call(input,value);
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement?'change':'input',{bubbles:true}));
  });
}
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
  const candidate = group.querySelector('button')!;
  const other = group.querySelector('textarea')!;
  candidate.focus();
  await act(async () => { candidate.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})); });
  expect(document.activeElement).toBe(other);
  await act(async () => { other.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})); });
  expect(document.activeElement).toBe(candidate);
  expect(onAsk).not.toHaveBeenCalled();
  await act(async () => candidate.click());
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(reply);
});

async function typeReply(field:HTMLTextAreaElement, value:string) {
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(field,value);
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
}

it('keeps the main draft isolated and lets a user edit a legacy clarification in place',async()=>{
  const result={answer:'请提供选手姓名或 WCA ID。',sources:[],clarificationOptions:[{label:'填写姓名',reply:'选手是',compose:true}]};
  const {onAsk,onDraftChange,onImagesChange}=await render(result,{draft:'主草稿'});
  const choice=document.querySelector<HTMLButtonElement>('.site-assistant-choice')!;
  const field=document.querySelector<HTMLTextAreaElement>('.site-assistant-choice-custom textarea')!;
  await act(async()=>choice.click());
  expect(document.activeElement).toBe(field);
  expect(field.value).toBe('选手是');
  expect(onAsk).not.toHaveBeenCalled();
  await typeReply(field,'选手是王艺衡');
  await act(async()=>field.form!.requestSubmit());
  expect(onAsk).toHaveBeenCalledExactlyOnceWith('选手是王艺衡');
  expect(onDraftChange).not.toHaveBeenCalled();
  expect(onImagesChange).not.toHaveBeenCalled();
});

it('requires an explicit sign-in and send action for a guest choice',async()=>{
  const onAuthSend=vi.fn();
  const {onAsk}=await render({answer:'哪一年？',sources:[],clarificationOptions:[{label:'去年',reply:'去年'}]},
    {authSendLabel:'登录并发送',onAuthSend});
  await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-choice')!.click());
  expect(onAuthSend).not.toHaveBeenCalled();
  const send=document.querySelector<HTMLButtonElement>('.site-assistant-choice-custom [type=submit]')!;
  expect(send.textContent).toBe('登录并发送');
  await act(async()=>send.click());
  expect(onAuthSend).toHaveBeenCalledExactlyOnceWith('去年',[],[]);
  expect(onAsk).not.toHaveBeenCalled();
});

it('restores a free reply on Escape and mode changes, and keeps a failed response for retry',async()=>{
  const onAsk=vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await render({answer:'哪位选手？',sources:[],clarificationOptions:[{
    label:'按编号查询',recommended:true,description:'避免重名',placeholder:'填写编号',reply:'查询编号 ',compose:true,
  }]},{onAsk});
  const field=document.querySelector<HTMLTextAreaElement>('.site-assistant-choice-custom textarea')!;
  const send=field.form!.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const key=(key:string,extra:KeyboardEventInit={})=>act(async()=>{
    field.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extra}));
  });
  expect(send.disabled).toBe(true);
  field.focus();
  await typeReply(field,'自定义要求');
  await key('Enter',{isComposing:true});
  await key('Enter',{shiftKey:true});
  await key('Escape');
  expect(document.activeElement).not.toBe(field);
  expect(field.value).toBe('自定义要求');
  await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-choice')!.click());
  expect(field.placeholder).toBe('填写编号');
  expect(send.disabled).toBe(true);
  await typeReply(field,'2019WANY36');
  await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-choice-clear')!.click());
  expect(field.value).toBe('自定义要求');
  await key('Enter');
  expect(onAsk).toHaveBeenCalledExactlyOnceWith('自定义要求');
  expect(field.value).toBe('自定义要求');
  await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-choice')!.click());
  expect(field.value).toBe('2019WANY36');
  await act(async()=>{send.click();send.click();});
  expect(onAsk).toHaveBeenCalledTimes(2);
  expect(onAsk).toHaveBeenLastCalledWith('查询编号 2019WANY36');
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
    await act(async()=>{document.querySelector<HTMLButtonElement>('button[aria-label="编辑问题"]')!.click();});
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
    await act(async()=>{document.querySelector<HTMLButtonElement>('button[aria-label="新对话"]')!.click();});
    await act(async()=>{finish(image);});
    expect(props.onImagesChange).not.toHaveBeenCalled();
    expect(props.onNew).toHaveBeenCalledTimes(1);
  });
});

describe('assistant linked table presentation',()=>{
  it('displays the full numeric distribution and a separate one-row summary without table controls',async()=>{
    await render({answer:'',sources:[],artifacts:[
      {kind:'table',title:'见过的魔友',columns:['同场次数','人数'],rows:[['4','2'],['3','31'],['2','71'],['1','651']]},
      {kind:'table',title:'同场记录和连续个人纪录',columns:['参赛场数','见过的魔友','当前连续 PR','最长连续 PR'],rows:[['5','755','5','5']]},
    ]});
    const table=document.querySelector('.site-assistant-table[data-balanced]')!;
    expect([...table.querySelectorAll('th.assistant-number')].map(el=>el.textContent)).toEqual(['同场次数','人数']);
    const summary=document.querySelector('.assistant-stat-summary dl')!;
    expect([...summary.children].map(item=>[item.querySelector('dt')?.textContent,item.querySelector('dd')?.textContent]))
      .toEqual([['参赛场数','5'],['见过的魔友','755'],['当前连续 PR','5'],['最长连续 PR','5']]);
    expect(table.closest('section')?.querySelector('button,input')).toBeNull();
    expect([...table.querySelectorAll('tbody tr')].map(row=>[...row.querySelectorAll('td')].map(cell=>cell.textContent)))
      .toEqual([['4','2'],['3','31'],['2','71'],['1','651']]);
    expect(document.querySelectorAll('.assistant-stat-summary')).toHaveLength(1);
  });
  it('keeps linked numbers and dates in their original cells and balances numeric Markdown',async()=>{
    await render({answer:'| 同场次数 | 人数 |\n| --- | --- |\n| 4 | 2 |\n| 3 | 31 |',sources:[],artifacts:[
      {kind:'table',title:'选手',columns:['编号','成绩'],rows:[['12','8.00']],cellLinks:[['/wca/persons/2023GENG02',null]]},
      {kind:'table',title:'统计',columns:['年份','人数'],rows:[['2026','31']],columnKinds:['date','text']},
    ]});
    expect(document.querySelectorAll('.site-assistant-prose .site-assistant-table[data-balanced] tbody tr')).toHaveLength(2);
    expect(document.querySelector('.site-assistant-table td a')?.getAttribute('href')).toContain('2023GENG02');
    expect(document.querySelector('.site-assistant-date')?.textContent).toBe('2026');
    expect(document.querySelector('.assistant-stat-summary')).toBeNull();
  });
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
  it.each(['[[pll]]','先看侧面色块。','先看侧面色块。 [[pll]]'])('shows a single verified training destination once for %s',async answer=>{
    const pll={id:'pll',title:'PLL 识别训练',href:'/recognize/pll',read:false};
    await render({answer,sources:[pll],actions:[pll],navigation:'link'});
    const pill=document.querySelector('.site-assistant-navigation .is-pill');
    expect(pill?.textContent).toBe('开始 PLL 识别训练');
    expect(pill?.getAttribute('href')).toBe('/zh/recognize/pll');
    expect(document.querySelector('.site-assistant-citation')).toBeNull();
    expect(document.querySelector('.site-assistant-prose')?.textContent ?? '').toBe(answer.startsWith('先看')?'先看侧面色块。':'');
  });
  it('keeps a read guide in an explicit destination menu alongside the exercise',async()=>{
    const links=[
      {id:'guide',title:'PLL 识别指南',href:'/recognize/pll/guide',read:true},
      {id:'trainer',title:'PLL 识别训练',href:'/recognize/pll',read:false},
    ];
    await render({answer:'1. [[guide]]\n2. [[trainer]]',navigation:'choose',sources:links,actions:links});
    expect(document.querySelectorAll('.site-assistant-navigation .is-row')).toHaveLength(2);
    expect(document.querySelector('.site-assistant-citation')).toBeNull();
  });
  it('keeps solver guidance and folds only the extra verified destinations',async()=>{
    const links=[
      {id:'cube',title:'全局求解',href:'/scramble/solver',read:false},
      {id:'stage',title:'阶段求解',href:'/solver',read:false},
      {id:'timer',title:'计时器',href:'/timer',read:false},
    ];
    await render({answer:'请选择要打开的入口。\n\n1. [[cube]] — 求整个魔方的解。\n2. [[stage]] — 单独分析十字。\n3. [[timer]]',
      navigation:'choose',sources:links,actions:[...links,links[0],{id:'bad',title:'不可用',href:'javascript:void(0)'}]});
    const nav=document.querySelector('.site-assistant-navigation')!;
    expect(document.querySelector('.site-assistant-prose')?.textContent).toBe('请选择要打开的入口。');
    expect([...nav.querySelectorAll('.is-row small')].map(n=>n.textContent)).toEqual(['求整个魔方的解。','单独分析十字。']);
    const toggle=nav.querySelector('button')!;
    expect(toggle.textContent).toContain('更多入口（1）');
    await act(async()=>toggle.click());
    expect([...nav.querySelectorAll('a')].map(a=>a.getAttribute('href'))).toEqual(['/zh/scramble/solver','/zh/solver','/zh/timer']);
    await act(async()=>toggle.click());
    expect(nav.querySelector('[aria-hidden="true"][inert]')?.textContent).toContain('计时器');
  });
  it('keeps the original URL, target and click event for a training case',async()=>{
    const action={id:'train:case:pll',title:'练习 PLL',href:'/timer?content=pll'};
    const result={answer:'[[train:case:pll]]',sources:[{...action,read:false}],actions:[action]};
    await render(result,{turns:[{question:'练习',requestId:'training-link',result}]});
    const link=document.querySelector<HTMLAnchorElement>('.site-assistant-navigation a')!;
    expect(link.textContent).toBe(action.title);
    expect(link.getAttribute('href')).toBe('/zh/timer?content=pll');
    expect(link.target).toBe('_blank');
    link.addEventListener('click',event=>event.preventDefault());
    await act(async()=>link.click());
    expect(sendAssistantEvent).toHaveBeenCalledWith('training-link',{type:'click',kind:'action',id:action.id});
    expect(result.answer).toBe('[[train:case:pll]]');
  });
  it('separates appended guide links while preserving an embedded citation',async()=>{
    const links=[
      {id:'guide',title:'PLL 指南',href:'/recognize/pll/guide',read:false},
      {id:'practice',title:'PLL 识别训练',href:'/recognize/pll',read:false},
    ];
    await render({answer:'参照 [[guide]] 观察色块。 [[guide]] [[practice]]',sources:links,actions:links});
    expect(document.querySelector('.site-assistant-prose')?.textContent).toBe('参照 PLL 指南 观察色块。');
    expect(document.querySelectorAll('a[href="/zh/recognize/pll/guide"]')).toHaveLength(1);
    expect(document.querySelector('.site-assistant-navigation a')?.getAttribute('href')).toBe('/zh/recognize/pll');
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
  const reasons=document.querySelector('[aria-label="补充反馈"]')!;
  await act(async()=>Array.from(reasons.querySelectorAll('button')).find(b=>b.textContent==='来源有误')!.click());
  expect(props.onFeedback).toHaveBeenLastCalledWith(id,'bad_source');
  expect(document.querySelector('[aria-label="补充反馈"]')).toBeNull();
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
  const external=document.querySelector('a[href="https://docs.example.org/guide"]');
  expect(external?.getAttribute('target')).toBe('_blank');
  expect(external?.getAttribute('rel')).toBe('noopener noreferrer');
  expect(external?.querySelector('svg')).not.toBeNull();
  expect(document.querySelector('a[href*="localhost"]')).toBeNull();
  expect(document.querySelector('a[href*="unverified.example"]')).toBeNull();
});

it('keeps the WCA clause anchor and moves sentence punctuation ahead of the compact citation',async()=>{
  const source={id:'wca:regulations:9',title:'WCA Regulations — Article 9',href:'https://www.worldcubeassociation.org/regulations#9f',read:true};
  await render({answer:'取剩余三次的平均[[wca:regulations:9]]。',sources:[source]});
  const link=document.querySelector<HTMLAnchorElement>('.site-assistant-citation')!;
  expect(link.href).toBe(source.href);
  expect(link.textContent).toBe('WCA 规则第 9 条');
  expect(link.previousSibling?.textContent).toBe('取剩余三次的平均。');
  expect(link.target).toBe('_blank');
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
  expect(evidence.querySelector('summary')?.textContent).toBe('来源（2）');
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

it('keeps one citation per destination without merging distinct clause anchors',async()=>{
  const base={id:'first',title:'WCA',href:'https://www.worldcubeassociation.org/regulations#9f',read:true};
  await render({answer:'第一段：[[first]]。\n\n第二段[[alias]]。[[other]]\n\n来源：[[first]]',
    sources:[base,{...base,id:'alias'},{...base,id:'other',href:base.href+'9'}]});
  const prose=document.querySelector('.site-assistant-prose')!;
  expect(Array.from(prose.querySelectorAll('a'),a=>a.href)).toEqual([base.href,base.href+'9']);
  expect(prose.querySelectorAll('p')).toHaveLength(2);
  expect(prose.textContent).not.toContain('：。');
});

it('keeps distinct scope information while citing a profile only once',async()=>{
  const profile={id:'p',title:'选手甲',href:'/wca/persons/2017WANY29',read:true};
  await render({answer:'成绩[[p]]。[[q]]\n\n来源：选手甲档案 /wca/persons/2017WANY29。\n\n数据来源：选手甲（/wca/persons/2017WANY29）。\n\n无平均成绩。数据来源为本站中选手甲的 WCA 个人主页 [[p]]。\n\n来源：选手甲档案，数据仅含决赛。[[p]]\n\n数据来源的页面是选手甲的 WCA 个人页面。[[p]]',
    sources:[{...profile,statistics:{basis:'个人最佳',dataDate:'2026-07-02'}},
      {...profile,id:'q',statistics:{basis:'按开赛日期统计',dataDate:'2026-07-02'}}],
    artifacts:[{kind:'table',title:profile.title,titleHref:profile.href,columns:['项目','单次','世界排名','平均','世界排名'],
      rows:[['三阶','6.42','111','8.16','222']]}]});
  expect(document.querySelectorAll('a[href*="/persons/2017WANY29"]')).toHaveLength(1);
  expect(Array.from(document.querySelectorAll('.site-assistant-prose p'),p=>p.textContent))
    .toEqual(['成绩。','无平均成绩。','来源：选手甲档案，数据仅含决赛。']);
  expect(document.querySelectorAll('.assistant-personal-bests dt')).toHaveLength(2);
  expect(document.querySelector('.assistant-personal-bests')?.textContent).toContain('6.42 秒');
  const scope=document.querySelector('.assistant-answer-evidence')!.textContent!;
  expect(scope).toContain('个人最佳');
  expect(scope).toContain('按开赛日期统计');
  expect(scope.match(/2026-07-02/g)).toHaveLength(1);
});

it('breaks dense paragraphs at sentences without editing dates, code, or the text itself',async()=>{
  const body='2026-02-02 的成绩是 9.23 秒。'+'实际用时以正式轮次成绩为准。'.repeat(12);
  await render({answer:body+'\n\n`10.02 秒`',sources:[]});
  const text=document.querySelector('.site-assistant-prose')!;
  expect(text.querySelectorAll('p').length).toBeGreaterThan(2);
  expect(text.textContent).toContain(body);
  expect(text.querySelector('strong')?.textContent).toBe('9.23 秒');
  expect(text.querySelector('code')?.textContent).toBe('10.02 秒');
  expect(text.querySelector('code strong')).toBeNull();
});

it('only discards equivalent PR rows including units and an explanation for missing averages',async()=>{
  const table={kind:'table' as const,title:'选手甲',titleHref:'/wca/persons/2017WANY29',
    columns:['项目','单次','世界排名','平均','世界排名'],
    rows:[['三阶','6.42','111','8.16','222'],['最少步','28','50','—','—']]};
  const grid=['| 项目 | 个人最好单次 | 单次世界排名 | 平均最佳 | 平均世界排名 |',
    '|---|---|---|---|---|','| 三阶 | 6.42 秒 | 111 | 8.16 秒 | 222 |','| 最少步 | 28 步 | 50 | —（无平均成绩） | — |'].join('\n');
  await render({answer:grid+'\n\n'+grid.replace('111','112'),sources:[],artifacts:[table]});
  expect(document.querySelectorAll('.site-assistant-prose table')).toHaveLength(1);
  expect(document.querySelector('.site-assistant-prose table')?.textContent).toContain('112');
  expect(document.querySelectorAll('.assistant-profile-grid tbody tr')).toHaveLength(2);
});

describe('verified follow-up comparisons',()=>{
  function count(region:string,total:number,changed?:'region'|'period',year=2025,dataDate='2026-01-01'):AssistantAnswer {
    return {answer:'统计结果',sources:[{id:'catalog',title:'WCA',href:'/wca/comp',read:true,
      statistics:{basis:'按开赛日期',dataDate,competitionCount:{
        from:year+'-01-01',before:(year+1)+'-01-01',region,total,period:year+' 年',changed,
      }}}]};
  }
  it('compares verified counts including zero without recapping the questions',async()=>{
    const turns=[
      {question:'2025 年亚洲有多少场比赛？',result:count('亚洲',3)},
      {question:'那欧洲呢？',result:count('欧洲',0,'region')},
      {question:'那 2024 年呢？',result:count('欧洲',1,'period',2024)},
    ];
    await render(turns[0].result,{turns});
    expect(document.body.textContent).not.toMatch(/沿用|相较上一问|起始问题|查看前文/);
    const figures=document.querySelectorAll('.assistant-count-compare');
    expect(figures[0].textContent).toContain('比亚洲少 3 场');
    expect(figures[1].textContent).toContain('比 2025 年多 1 场');
    expect((figures[0].querySelector('.assistant-count-track > span') as HTMLElement).style.width).toBe('0%');
  });
  it('switches the comparison locally and limits each axis to matching counts',async()=>{
    const turns=[
      {question:'2025 年亚洲有多少场比赛？',result:count('亚洲',6)},
      {question:'那欧洲呢？',result:count('欧洲',3,'region')},
      {question:'同年，非洲呢？',result:count('非洲',9,'region')},
      {question:'改成 2024 年',result:count('非洲',11,'period',2024)},
      {question:'那亚洲呢？',result:count('亚洲',18,'region',2024)},
      {question:'将上一个回答翻译成英文',result:{answer:'18 competitions',sources:[]}},
    ];
    const props=await render(turns[0].result,{turns});
    const figures=document.querySelectorAll('.assistant-count-compare');
    expect(figures[1].querySelectorAll('.assistant-count-row')).toHaveLength(3);
    expect(figures[1].textContent).toContain('比欧洲多 6 场');
    const asia=figures[1].querySelectorAll('button')[1];
    await act(async()=>asia.click());
    expect(asia.getAttribute('aria-pressed')).toBe('true');
    expect(figures[1].textContent).toContain('比亚洲多 3 场');
    expect(figures[0].textContent).toContain('比亚洲少 3 场');
    expect(figures[2].querySelectorAll('.assistant-count-row')).toHaveLength(2);
    expect(figures[3].textContent).not.toContain('欧洲');
    expect(document.querySelectorAll('.site-assistant-prose')[5].textContent).toContain('18 competitions');
    expect(document.body.textContent).not.toMatch(/沿用|相较上一问|起始问题|查看前文/);
    expect(props.onAsk).not.toHaveBeenCalled();
  });
  it('keeps a selected quote in the question only and goes straight to the reply',async()=>{
    const result={answer:'欧洲共 3 场。',sources:[]};
    await render(result,{turns:[
      {question:'欧洲有多少场？',messageId:'source',result},
      {question:'把上一句翻译成英文',references:[{messageId:'source:assistant',messageVersion:1,role:'assistant',
        selectedText:result.answer,sourceStatus:'complete'}],result:{answer:'3 competitions in Europe.',sources:[]}},
    ]});
    const last=document.querySelectorAll('.site-assistant-turn')[1];
    expect(last.querySelector('.site-assistant-question .site-assistant-quote-text')?.textContent).toBe(result.answer);
    expect(last.querySelector('.site-assistant-prose')?.textContent).toContain('3 competitions in Europe.');
    expect(last.textContent).not.toMatch(/查看前文|起始问题|上一问|沿用/);
  });
  it('skips different snapshots, combined changes, unrelated queries and incomplete responses',async()=>{
    const first={question:'原问题',result:count('亚洲',8)};
    const next={question:'那欧洲呢？',result:count('欧洲',9,'region')};
    await render(first.result,{turns:[
      first,{...next,result:count('欧洲',9,'region',2024)},first,{...next,result:count('欧洲',9,'region',2025,'2026-02-02')},
      first,{...next,result:count('欧洲',9)},first,{...next,partial:true},next,
    ]});
    expect(document.querySelector('.assistant-count-compare')).toBeNull();
  });
});

it('offers a local Ao5 example without rewriting a reply or sending a new message',async()=>{
  const answer={answer:'五次取平均时，一次 DNF 可去掉。',sources:[]};
  const props=await render(answer,{turns:[
    {question:'五次里有一次 DNF，平均成绩还有效吗？',result:answer},
    {question:'那两次 DNF 呢？',result:answer},
    {question:'五次 9.20、8.80、9.60、9.40、DNF 怎么算？',result:answer},
    {question:'三次平均有 DNF 呢？',result:answer},
  ]});
  const samples=document.querySelectorAll('.assistant-ao5');
  expect(samples).toHaveLength(2);
  expect(samples[0].querySelectorAll('li[data-dropped=true]')).toHaveLength(2);
  expect(samples[0].querySelector('.assistant-ao5-equation')?.textContent).toContain('9.40 秒');
  expect(samples[1].querySelector('.assistant-ao5-equation')?.textContent).toContain('DNF');
  await act(async()=>samples[0].querySelectorAll('button')[1].click());
  expect(samples[0].querySelector('.assistant-ao5-equation')?.textContent).toContain('DNF');
  expect(props.onAsk).not.toHaveBeenCalled();
});

describe('feature destination controls',()=>{
  const preset={id:'batch',href:'/scramble/gen?mode=batch&batchEvent=444&count=12',title:'生成 12 条四阶打乱',read:false};
  it('changes the active batch link without mutating the stored answer',async()=>{
    await render({answer:'[[batch]]',sources:[preset],actions:[preset],navigation:'link'});
    const nav=document.querySelector('.assistant-batch')!;
    expect(nav.querySelector('input')?.value).toBe('12');
    await act(async()=>nav.querySelector<HTMLButtonElement>('button[aria-label="增加一条"]')!.click());
    expect(nav.querySelector('a')?.getAttribute('href')).toBe('/zh/scramble/gen?mode=batch&batchEvent=444&count=13');
    expect(preset.href).toContain('count=12');
  });
  it('respects a link-only request',async()=>{
    const response:AssistantAnswer={answer:'[[batch]]',sources:[preset],actions:[preset],navigation:'link'};
    await render(response,{turns:[{question:'只给我12条四阶打乱的链接，不要打开',result:response}]});
    expect(document.querySelector('.assistant-batch')).toBeNull();
    expect(document.querySelector('.site-assistant-navigation a')?.getAttribute('href')).toBe('/zh'+preset.href);
  });
  it('distinguishes one device from separate devices',async()=>{
    const links=[{id:'two',href:'/timer?players=2',title:'双人计时',read:false},{id:'net',href:'/timer?players=net',title:'联机对战',read:false}];
    await render({answer:'1. [[two]]\n2. [[net]]',sources:links,actions:links,navigation:'choose'});
    const rows=document.querySelectorAll('.site-assistant-navigation small');
    expect(rows[0].textContent).toContain('共用一台设备');
    expect(rows[1].textContent).toContain('各用一台设备');
  });
  it('offers guests a sign-in link with a fixed return page and no draft text',async()=>{
    const props=await render(result,{turns:[],authSendLabel:'登录并发送',draft:'打开我的课程笔记'});
    const a=document.querySelector('.site-assistant-compose nav a');
    expect(a?.textContent).toContain('登录后查看');
    expect(a?.getAttribute('href')).toBe('/zh/account?next=%2Fzh%2Fplatform%2Faccount%2Fnotes');
    expect(props.onAsk).not.toHaveBeenCalled();
  });
});

describe('contextual destinations',()=>{
  it('shows the two global views only for finished verified competition counts',async()=>{
    const source={id:'wca:competition-catalog',title:'比赛目录',href:'https://www.worldcubeassociation.org/competitions',read:true,
      statistics:{basis:'按举办地统计',competitionCount:{region:'亚洲',period:'2025 年',from:'2025-01-01',before:'2026-01-01',total:471}}};
    const data={answer:'共有 471 场。',sources:[source]};
    await render(data,{turns:[{question:'亚洲有几场？',result:data},
      {question:'欧洲呢？',result:{...data,sources:[{...source,read:false}]}},
      {question:'北美洲呢？',result:data,partial:true}]});
    expect(Array.from(document.querySelectorAll('.assistant-data-links a'),a=>a.getAttribute('href')))
      .toEqual(['/zh/wca/comp?view=list','/zh/wca/comp?view=globe']);
  });

  it('carries the verified host and interval into both competition views',async()=>{
    const source={id:'wca:competition-catalog',title:'比赛目录',href:'https://www.worldcubeassociation.org/competitions',read:true,
      statistics:{basis:'按举办地统计',competitionCount:{host:'_Asia',region:'亚洲',period:'2025 年',from:'2025-01-01',before:'2026-01-01',total:471}}};
    await render({answer:'共有 471 场。',sources:[source]});
    expect(Array.from(document.querySelectorAll('.assistant-data-links a'),a=>a.getAttribute('href')))
      .toEqual(['list','globe'].map(view=>'/zh/wca/comp?view='+view+'&country=AS&basis=wca&from=2025-01&to=2025-12'));
  });

  it('only links profile tabs when the verified table identifies the same person',async()=>{
    const href='/wca/persons/2017WANY29';
    const data:AssistantAnswer={answer:'个人最佳',sources:[{id:'person:2017WANY29',title:'选手',href,read:true,statistics:{basis:'个人最佳'}}],
      artifacts:[{kind:'table',title:'成绩',titleHref:href,columns:['项目','单次'],rows:[['三阶','6.42']]}]};
    await render(data,{turns:[{question:'成绩',result:data},
      {question:'另一个人',result:{...data,sources:[{...data.sources[0],href:'/wca/persons/2024LUUZ11'}]}}]});
    expect(Array.from(document.querySelectorAll('.assistant-data-links a'),a=>a.getAttribute('href')))
      .toEqual(['/zh'+href+'?tab=events','/zh'+href+'?tab=milestones']);
  });

  it('offers chapters for a tutorial but leaves a link-only request alone',async()=>{
    const item={id:'tutorial',href:'/tutorial/lbl',title:'层先法',read:false};
    const data:AssistantAnswer={answer:'[[tutorial]]',navigation:'link',sources:[item],actions:[item]};
    await render(data,{turns:[{question:'我想学层先法',result:data},{question:'只给我层先法的链接',result:data}]});
    expect(document.querySelectorAll('[aria-label="选择教程章节"]')).toHaveLength(1);
    expect(document.querySelectorAll('a[href="/zh/tutorial/lbl"]')).toHaveLength(2);
  });

  it('preserves the lesson position before and after signing in',async()=>{
    const course={id:'my-learning-progress',title:'我的课程',href:'/platform/account/courses',read:true};
    const lesson={id:'my-next-lesson',title:'继续学习',href:'/platform/courses/test/learn/pairs?t=91',read:true};
    await render({answer:'进度 42%。 [[my-learning-progress]] 接着学。 [[my-next-lesson]]',sources:[course,lesson],actions:[lesson,course]});
    const loggedOut = document.querySelector<HTMLAnchorElement>('.site-assistant-navigation a')!;
    expect(new URL(loggedOut.href).pathname).toBe('/zh/account');
    expect(new URL(loggedOut.href).searchParams.get('next')).toBe('/zh/platform/courses/test/learn/pairs?t=91');
    const previous = useAuthStore.getState().user;
    try {
      await act(async()=>useAuthStore.setState({user:{wcaId:'',name:'test',country:'',avatar:'',avatarSource:'auto',avatarPreset:null,isAdmin:false}}));
      expect(document.querySelectorAll('a[href*="pairs?t=91"]')).toHaveLength(1);
      expect(document.querySelector('.site-assistant-navigation a')?.textContent).toContain('继续学习');
    } finally {
      await act(async()=>useAuthStore.setState({user:previous}));
    }
  });
});

it('opens real steps on a long request and returns to a collapsed duration when finished',async()=>{
  const turn={question:'查成绩',requestId:'long',createdAt:Date.now()-7500,progress:[
    {id:1,phase:'model' as const,state:'complete' as const,elapsedMs:0},
    {id:2,phase:'tool' as const,tool:'person',state:'running' as const,elapsedMs:1400},
  ]};
  const props=await render({answer:'',sources:[]},{turns:[turn],busy:true});
  const toggle=()=>document.querySelector<HTMLButtonElement>('.site-assistant-progress .more-toggle')!;
  expect(toggle().textContent).toContain('已完成 1 步');
  await act(async()=>toggle().click());
  expect(document.querySelectorAll('.site-assistant-progress-steps li')).toHaveLength(2);
  await act(async()=>roots.at(-1)!.render(createElement(SiteAssistantDialog,{...props,busy:false,
    turns:[{...turn,endState:'complete',finishedAt:turn.createdAt+8000,result:{answer:'完成',sources:[]}}]})));
  expect(toggle().getAttribute('aria-expanded')).toBe('false');
  expect(toggle().textContent).toBe('用时 8秒');
});

it('keeps a single teaching row separate from the explanation and citations',async()=>{
  const action={id:'coach:/recognize/oll',href:'/recognize/oll',title:'OLL 识别训练'};
  const {onAsk}=await render({answer:'先看侧面贴纸。',actions:[action],sources:[]});
  const links=document.querySelectorAll('.site-assistant-navigation[data-coaching] a');
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute('href')).toBe('/zh/recognize/oll');
  expect(links[0].querySelector('small')?.textContent).toContain('区分');
  expect(document.querySelector('.site-assistant-prose')?.textContent).toBe('先看侧面贴纸。');
  expect(onAsk).not.toHaveBeenCalled();
});

function countReply(year=2025,region='亚洲',total=471):AssistantAnswer {
  const count={host:region==='亚洲'?'_Asia':'_Europe',region,period:year+' 年',from:year+'-01-01',before:(year+1)+'-01-01',total};
  const source={id:'catalog',title:'比赛目录',href:'/wca/comp',read:true,statistics:{basis:'按举办地统计',competitionCount:count}};
  return {answer:`${year} 年${region}已收录的 WCA 比赛共有 ${total} 场。`,sources:[source]};
}

async function chooseFilter(label:string,value:string) {
  await act(async()=>document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click());
  await act(async()=>Array.from(document.querySelectorAll<HTMLElement>('[role=option]')).find(n=>n.textContent===value)!.click());
}

it('keeps the comparison and live filters distinct on a saved follow-up',async()=>{
  const first=countReply();
  const follow=countReply(2025,'欧洲',500);
  follow.sources[0].statistics!.competitionCount!.changed='region';
  const errors=vi.spyOn(console,'error');
  try {
    await render(first,{turns:[
      {requestId:'first',question:'2025 年亚洲有多少场比赛？',result:first},
      {requestId:'second',question:'那欧洲呢？',result:follow},
    ],onCountChange:vi.fn()});
    expect(document.querySelector('.assistant-count-compare')?.textContent).toContain('比亚洲多 29 场');
    expect(document.querySelectorAll('[aria-label="举办地"]')).toHaveLength(2);
    expect(errors.mock.calls.flat().join(' ')).not.toContain('same key');
  } finally {
    errors.mockRestore();
  }
});

it('queries immediately and applies only the last year and host selection in place',async()=>{
  const {queryCompetitionCount}=await import('@/lib/site-assistant-request');
  const first=Promise.withResolvers<AssistantAnswer>();
  const second=Promise.withResolvers<AssistantAnswer>();
  const query=vi.mocked(queryCompetitionCount).mockReset().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const onCountChange=vi.fn();
  const props=await render(countReply(),{onCountChange,draft:'草稿'});
  expect(document.body.textContent).not.toContain('新查询');
  await chooseFilter('开赛年份','2025');
  expect(query).not.toHaveBeenCalled();
  await chooseFilter('开赛年份','2024');
  expect(query).toHaveBeenCalledWith(2024,'亚洲','zh',expect.any(AbortSignal));
  expect(document.body.textContent).toContain('查询中');
  await chooseFilter('举办地','欧洲');
  expect(query.mock.calls[0][3].aborted).toBe(true);
  expect(query).toHaveBeenLastCalledWith(2024,'欧洲','zh',expect.any(AbortSignal));
  const next=countReply(2024,'欧洲',500);
  await act(async()=>second.resolve(next));
  await act(async()=>first.resolve(countReply(2024)));
  expect(onCountChange).toHaveBeenCalledExactlyOnceWith(0,props.turns[0].result,next);
  expect(props.onAsk).not.toHaveBeenCalled();
  expect(props.onDraftChange).not.toHaveBeenCalled();
});

it('cancels a pending edit when switching back to the visible result',async()=>{
  const {queryCompetitionCount}=await import('@/lib/site-assistant-request');
  const request=Promise.withResolvers<AssistantAnswer>();
  const query=vi.mocked(queryCompetitionCount).mockReset().mockReturnValueOnce(request.promise);
  const onCountChange=vi.fn();
  await render(countReply(),{onCountChange});
  await chooseFilter('举办地','欧洲');
  await chooseFilter('举办地','亚洲');
  expect(query).toHaveBeenCalledTimes(1);
  expect(query.mock.calls[0][3].aborted).toBe(true);
  await act(async()=>request.reject(new Error('cancelled')));
  expect(document.body.textContent).not.toMatch(/查询中|查询失败/);
  expect(onCountChange).not.toHaveBeenCalled();
});

it('restores displayed filters after failure and retries without submitting a turn',async()=>{
  const {queryCompetitionCount}=await import('@/lib/site-assistant-request');
  const onCountChange=vi.fn();
  const props=await render(countReply(),{onCountChange,draft:'草稿'});
  const next=countReply(2025,'欧洲',500);
  const query=vi.mocked(queryCompetitionCount).mockReset().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(next);
  await chooseFilter('举办地','欧洲');
  expect(document.body.textContent).toContain('查询失败');
  expect(document.body.textContent).toContain('471');
  expect(document.querySelector('[aria-label="举办地"]')?.textContent).toContain('亚洲');
  expect(onCountChange).not.toHaveBeenCalled();
  await act(async()=>document.querySelector<HTMLButtonElement>('.assistant-query-retry')!.click());
  expect(query).toHaveBeenCalledTimes(2);
  expect(query).toHaveBeenLastCalledWith(2025,'欧洲','zh',expect.any(AbortSignal));
  expect(onCountChange).toHaveBeenCalledWith(0,props.turns[0].result,next);
  expect(props.onAsk).not.toHaveBeenCalled();
  expect(props.onDraftChange).not.toHaveBeenCalled();
});

it('highlights only a verified count and disables read-only filters',async()=>{
  const result=countReply();
  const props=await render(result);
  expect(document.querySelector('.assistant-count-value')?.textContent).toBe('471');
  expect(document.querySelector<HTMLButtonElement>('[aria-label="举办地"]')!.disabled).toBe(true);
  expect(document.querySelector<HTMLButtonElement>('[aria-label="开赛年份"]')!.disabled).toBe(true);
  expect(props.onAsk).not.toHaveBeenCalled();
  await render({...result,answer:'比赛共有 472 场。'});
  expect(document.querySelectorAll('.assistant-count-value')).toHaveLength(1);
});

it('renders the same verified penalty card for historical prose and structured replies',async()=>{
  const question='我在练习中有 5 次成绩，分别为 10.00、12.00、DNF、13.00、14.00（+2）。我的平均成绩是多少？';
  const result={answer:'去掉 DNF（最差）和 10.00（最好），取中间三项：12.00 + 13.00 + 16.00 = 41.00，除以 3 ≈ **13.67**。',sources:[]};
  const structured={answer:'按原始把序计算，未按快慢重新编号。\n10.00, 12.00, DNF, 13.00, 16.00 → Ao5 = 13.67 秒。',sources:[],averages:[{inputs:['10.00','12.00','DNF','13.00','16.00'],trimmed:true}]};
  await render(result,{turns:[
    {question,result},{question,result:structured},
    {question,result:{...result,answer:'平均为 13.00 秒'}},
    {question:question.replace('（+2）','+2'),result},
    {question:question.replace('DNF','DNF（+2）'),result},
    {question:question.replace('5 次','6 次'),result},
  ]});
  const cards=document.querySelectorAll('.assistant-ao5');
  expect(cards).toHaveLength(2);
  expect(document.body.textContent).not.toContain('未按快慢重新编号');
  expect(document.body.textContent).toContain('Ao5 = 13.67 秒');
  for(const card of cards){
    expect(card.textContent).toContain('14.00 + 2 = 16.00');
    expect(Array.from(card.querySelectorAll('li[data-dropped=true] strong'),n=>n.textContent)).toEqual(['10.00','DNF']);
    expect(card.querySelector('.assistant-ao5-equation span')?.textContent).toBe('(12.00 + 13.00 + 16.00) ÷ 3');
    expect(card.querySelector('.assistant-ao5-equation strong')?.textContent).toBe('13.67 秒');
  }
});

it('shows exact dropped attempts on a saved reply, a DNF edit and a tied round',async()=>{
  const question='如果这 5 把中的 9.21 秒为 DNF，平均成绩又是多少呢？';
  const result={answer:'五个成绩为：DNF、8.64、6.53、7.62、6.44。平均 = (6.53 + 7.62 + 8.64) ÷ 3 ≈ 7.60 秒',sources:[]};
  const structured=(inputs:string[],trimmed=true)=>({answer:'计算完成',sources:[],averages:[{inputs,trimmed}]});
  await render(result,{turns:[
    {question,result},
    {question,result:structured(['DNF','8.64','6.53','7.62','6.44'])},
    {question:'算一下 Ao5',result:structured(['8','8','8','8','8'])},
    {question:'再把第二把改成 DNS',result:structured(['DNF','DNS','6.53','7.62','6.44'])},
    {question:'普通平均',result:structured(['9','10','11'],false)},
    {question,result,partial:true},
    {question:'三阶成绩平均排名',result:{answer:'成绩为 8.00、9.00、10.00，平均 9.00 秒',sources:[]}},
    {question,result:{...result,answer:result.answer.replace('7.60','8.60')}},
  ]});
  const rows=document.querySelectorAll('.assistant-ao5');
  expect(rows).toHaveLength(5);
  const dropped=(i:number)=>Array.from(rows[i].querySelectorAll('li')).flatMap((li,j)=>li.dataset.dropped==='true'?[j]:[]);
  for(const i of [0,1]){
    expect(dropped(i)).toEqual([0,4]);
    expect(rows[i].querySelector('.assistant-ao5-equation span')?.textContent).toBe('(8.64 + 6.53 + 7.62) ÷ 3');
    expect(rows[i].querySelector('.assistant-ao5-equation strong')?.textContent).toBe('7.60 秒');
  }
  expect(dropped(2)).toEqual([0,4]);
  expect(dropped(3)).toEqual([1,4]);
  expect(rows[3].querySelector('.assistant-ao5-equation strong')?.textContent).toBe('DNF');
  expect(dropped(4)).toEqual([]);
  expect(rows[4].querySelector('.assistant-ao5-equation strong')?.textContent).toBe('10.00 秒');
});

it('keeps the comparison but lists the five attempts only once, and respects a result-only request',async()=>{
  const inputs=['DNF','8.64','6.53','7.62','6.44'];
  const result={answer:'平均不变。DNF, 8.64, 6.53, 7.62, 6.44 → Ao5 = 7.60 秒。去掉 6.44 和 DNF，计入 6.53、7.62、8.64。',sources:[],averages:[{inputs,trimmed:true}]};
  await render(result,{turns:[
    {question:'第一把改成 DNF',result},
    {question:'只给数字',result:{...result,answer:'7.60'}},
  ]});
  expect(document.querySelectorAll('.assistant-ao5')).toHaveLength(1);
  expect(document.querySelector('.site-assistant-prose')?.textContent).toBe('平均不变。Ao5 = 7.60 秒。');
});

describe('local answer tools',()=>{
  it('appends a quick task to the active draft without sending or replacing it',async()=>{
    const {onAsk,onDraftChange}=await render(result,{workspaceOwner:'test',draft:'保留草稿'});
    const trigger=document.querySelector<HTMLButtonElement>('.site-assistant-attachments button')!;
    await act(async()=>trigger.click());
    const task=Array.from(document.querySelectorAll<HTMLButtonElement>('.site-assistant-attachment-menu button')).find(b=>b.textContent==='学习进度');
    expect(task).toBeTruthy();
    await act(async()=>task!.click());
    expect(onDraftChange).toHaveBeenCalledWith('保留草稿\n查看我的课程学习进度。');
    expect(onAsk).not.toHaveBeenCalled();
  });
  it('keeps private task shortcuts out of guest menus',async()=>{
    await render(result,{workspaceOwner:'guest'});
    await act(async()=>document.querySelector<HTMLButtonElement>('.site-assistant-attachments button')!.click());
    const menu=document.querySelector('.site-assistant-attachment-menu');
    expect(menu?.textContent).toContain('照片');
    expect(menu?.textContent).not.toMatch(/本机训练|学习进度|今日复习/);
  });
  it('distinguishes short completions from missing timestamps, without fabricating zero seconds',async()=>{
    const result={answer:'完成',sources:[]};
    const turn={question:'测试',createdAt:1000,endState:'complete' as const,result};
    await render(result,{turns:[{...turn,finishedAt:1032},{...turn,finishedAt:2234},turn,
      {...turn,progress:[{id:1,phase:'model',activity:'plan',state:'complete',elapsedMs:10}]}]});
    expect(Array.from(document.querySelectorAll('.site-assistant-progress-heading'),el=>el.textContent))
      .toEqual(['用时 <0.1秒','用时 1.2秒','处理过程']);
  });

  it('lets the reader simulate a new Ao5 without mutating the original answer or submitting',async()=>{
    const answer={answer:'Ao5 = 12.00 秒',sources:[],averages:[{trimmed:true,inputs:['10','11','12','13','14']}]};
    const {onAsk}=await render(answer);
    const trial=document.querySelector<HTMLDetailsElement>('.ax-trial')!;
    expect(trial).toBeTruthy();
    await act(async()=>{trial.open=true;trial.dispatchEvent(new Event('toggle'));});
    await change(trial.querySelectorAll('input')[2],'16');
    expect(trial.querySelector('.ax-delta')?.textContent).toContain('12.00 → 12.67 +0.67 秒');
    await change(trial.querySelectorAll('select')[0],'+2');
    expect(trial.textContent).toContain('13.00');
    await change(trial.querySelectorAll('select')[0],'DNS');
    await change(trial.querySelectorAll('select')[1],'DNF');
    expect(trial.querySelector('input')!.disabled).toBe(true);
    expect(trial.querySelector('.ax-delta')?.textContent?.trim()).toBe('12.00 → DNF');
    await act(async()=>trial.querySelector('button')!.click());
    expect(trial.querySelectorAll('input')[2].value).toBe('12');
    expect(trial.textContent).toContain('12.00');
    expect(answer.averages[0].inputs).toEqual(['10','11','12','13','14']);
    expect(onAsk).not.toHaveBeenCalled();
  });
  it('shows all competition links in order without row selection or search',async()=>{
    const {onAsk}=await render(result);
    const table=document.querySelector('.site-assistant-table')!;
    expect(table.closest('section')?.querySelector('button[aria-expanded],input')).toBeNull();
    const rows=table.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector('a')?.getAttribute('href')).toContain('/wca/comp/WC2025');
    expect(rows[1].querySelector('a')?.getAttribute('href')).toContain('/wca/comp/Taipei2026');
    expect(onAsk).not.toHaveBeenCalled();
  });
});
