'use client';
import {useLayoutEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useT} from '@/hooks/useT';
import {getAuthUser,getRolePreview} from '@/lib/auth-store';
import {readerIdentity} from '@/lib/assistant-reader-identity';
import {assistantConversations,assistantOwner} from '@/lib/assistant-conversations';
import {cleanPreferences,defaults,events,quickTasks,readPreferences,rememberPreferences,type Preferences,type Origin} from '@/lib/assistant-workspace';
import {eventInfo} from '@cuberoot/shared/timer/types';
import type {PracticeBaseline} from '@/lib/assistant-coach';
import {useDialogMotion,useModalBackdrop} from '@/hooks/useModalDismiss';
import LiquidGlassChips from './LiquidGlassChips';
import {ClearButton} from './ClearButton';
import AssistantCoach from './AssistantCoach';
import AppLink from './AppLink';

export type WorkspaceView='coach'|'context'|'preferences';
export default function AssistantWorkspace({owner,temporary,view,page,plan,onPlan,onDraft,onClose,onView,onDetach,canDraft,available,profile,onProfile}:{
  owner:string;temporary:boolean;view:WorkspaceView;page?:Origin;plan?:PracticeBaseline;
  onPlan:(next?:PracticeBaseline)=>void;onDraft:(value:string)=>void;onClose:()=>void;
  onView:(view:WorkspaceView)=>void;onDetach:()=>void;canDraft:boolean;available:number;profile?:Preferences;onProfile:(p?:Preferences)=>void;
}){
  const ref=useRef<HTMLDialogElement>(null);
  const title=useId();
  const body=useId();
  const scroll=useRef<HTMLDivElement>(null);
  const {motionRef,close,isClosing}=useDialogMotion(onClose,{sheet:true});
  const backdrop=useModalBackdrop(close);
  const t=useT();
  const [identity]=useState(()=>readerIdentity());
  const valid=()=>!!identity&&identity===readerIdentity()&&assistantOwner(getAuthUser())===owner&&!getRolePreview();
  const [saved,setSaved]=useState(()=>valid()&&!temporary?readPreferences(owner):undefined);
  const [settings,update]=useState(profile??saved??defaults);
  const [message,notice]=useState('');
  const [tooLong,warn]=useState(false);
  useLayoutEffect(()=>{
    if(scroll.current)scroll.current.scrollTop=0;
  },[view,plan?.start]);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    if(!dialog)return;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  if(!valid())return <button type="button" onClick={onClose}>{t('身份已变化，请关闭后重试。','Session changed. Close and retry.')}</button>;
  const name=(id:Preferences['event'])=>t(eventInfo(id).nameZh,eventInfo(id).nameEn);
  const prompts={
    timer:t('帮我分析计时器里的训练成绩。','Help me review my timer results.'),
    sim:t('帮我解释模拟器中的这段转动，公式是 ','Explain the following moves in the simulator. '),
    alg:t('我想学习这组公式 ','Help me learn this algorithm set '),
    stats:t('请帮我解释这项 WCA 统计的口径 ','Explain the scope of this WCA statistic '),
    course:t('帮我安排这节课的练习 ','Help me practise this lesson '),
    person:t('查看这位选手的成绩 ','Show results for '),
    competition:t('查询这场比赛的赛程 ','Find the schedule for '),
    recon:t('请分析这段复盘 ','Help me analyse this reconstruction '),
  };
  function apply(persist:boolean){
    if(!valid()||!cleanPreferences(settings))return;
    if(persist&&!rememberPreferences(owner,settings)){notice(t('未能保存，请检查浏览器存储。','Storage unavailable. Check browser settings.'));return;}
    if(persist)setSaved(settings);
    onProfile(settings);
    notice(persist?t('已在本机为当前账号保存。','Saved on this device for this account.'):t('已应用到本次对话。','Applied to this chat.'));
  }
  const append=(text:string)=>{
    if(!valid()||!canDraft)return;
    if(text.length>available){warn(true);return;}
    onDraft(text);
  };
  const chosen=profile??saved;
  const instruction=chosen&&[
    name(chosen.event),chosen.method!=='none'&&chosen.method,
    chosen.goal>0&&t('目标低于 '+chosen.goal+' 秒','Target under '+chosen.goal+' seconds'),
    chosen.typicalSeconds&&t('平时用时约 '+chosen.typicalSeconds+' 秒','Typical time around '+chosen.typicalSeconds+' seconds'),
    chosen.hand==='left'&&t('惯用左手','Left-handed'),
    chosen.hand==='right'&&t('惯用右手','Right-handed'),
    chosen.hand==='both'&&t('左右手均可','Comfortable with either hand'),
    chosen.language==='zh'&&t('用中文回答','Answer in Chinese'),
    chosen.language==='en'&&t('用英文回答','Answer in English'),
    chosen.detail==='brief'&&t('只写结论和必要依据','Give the conclusion and key evidence'),
    chosen.detail==='full'&&t('分步解释并说明依据','Explain step by step with evidence')
  ].filter(Boolean).join(t('，',', '));
  return createPortal(<dialog ref={ref} className="assistant-workspace" aria-labelledby={title}
    onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();close();}}>
    <div className="ax-backdrop" ref={motionRef} {...backdrop}>
      <div className="ax-sheet" data-site-surface="panel" data-af-glass-optics="frosted" inert={isClosing}>
        <header>
          <h2 id={title}>{t('对话工具','Chat tools')}</h2>
          <ClearButton variant="standalone" onClick={close} ariaLabel={t('关闭','Close')}/>
        </header>
        <LiquidGlassChips<WorkspaceView> ariaLabel={t('对话工具','Chat tools')} controls={body}
          value={view} onChange={onView} items={[
            {value:'context',label:t('引用','Context')},
            {value:'coach',label:t('训练','Coach')},
            {value:'preferences',label:t('偏好','Preferences')},
          ]}/>
        <div className="ax-content" id={body} ref={scroll}>
          {view==='coach'?<AssistantCoach key={JSON.stringify([owner,temporary])} owner={owner} temporary={temporary} profile={chosen??defaults}
            plan={plan?.workout?.owner===owner&&plan.workout.temporary===temporary?plan:undefined} onPlan={onPlan}/>:view==='preferences'?<>
            <div className="ax-controls ax-preferences">
              <label>{t('主练项目','Event')}<select className="ax-select" value={settings.event} onChange={e=>update({...settings,event:e.target.value as Preferences['event'],typicalSeconds:undefined})}>
                {events.map(id=><option value={id} key={id}>{name(id)}</option>)}</select></label>
              <label>{t('方法','Method')}<select className="ax-select" value={settings.method} onChange={e=>update({...settings,method:e.target.value as Preferences['method']})}>
                <option value="none">{t('不限','Any')}</option><option>CFOP</option><option>Roux</option><option>LBL</option></select></label>
              <label>{t('目标秒数','Target seconds')}<input className="ax-input" type="number" min={0} max={3600} step={0.01} placeholder={t('选填','Optional')} value={settings.goal||''} onChange={e=>update({...settings,goal:Number(e.target.value)})}/></label>
              <label>{t('平时用时（秒）','Typical time (s)')}
                <input className="ax-input" type="number" min={0.01} max={3600} step={0.01} placeholder={t('选填','Optional')}
                  value={settings.typicalSeconds??''} onChange={e=>update({...settings,typicalSeconds:e.target.value?Number(e.target.value):undefined})}/>
              </label>
              <label>{t('惯用手','Hand preference')}
                <select className="ax-select" value={settings.hand??''} onChange={e=>update({...settings,hand:(e.target.value||undefined) as Preferences['hand']})}>
                  <option value="">{t('不限','Any')}</option><option value="left">{t('左手','Left')}</option>
                  <option value="right">{t('右手','Right')}</option><option value="both">{t('左右手均可','Either')}</option>
                </select>
              </label>
              <label>{t('回答语言','Response language')}
                <select className="ax-select" value={settings.language??''} onChange={e=>update({...settings,language:(e.target.value||undefined) as Preferences['language']})}>
                  <option value="">{t('跟随提问','Match question')}</option><option value="zh">{t('中文','Chinese')}</option>
                  <option value="en">{t('英文','English')}</option>
                </select>
              </label>
              <label>{t('回答风格','Detail')}<select className="ax-select" value={settings.detail} onChange={e=>update({...settings,detail:e.target.value as Preferences['detail']})}>
                <option value="brief">{t('简洁','Brief')}</option><option value="normal">{t('标准','Standard')}</option><option value="full">{t('详细','Detailed')}</option></select></label>
            </div>
            <p>{t('项目和目标用于本机训练分析。提问时可从引用中加入偏好，发送前可以编辑。','Event and target inform local analysis. Add preferences from Context and edit before sending.')}</p>
            <div className="ax-options"><button className="btn-primary" type="button" disabled={!cleanPreferences(settings)} onClick={()=>apply(false)}>{t('仅本次对话','Use for this chat')}</button>
              {!temporary&&<button className="btn-secondary" type="button" disabled={!cleanPreferences(settings)} onClick={()=>apply(true)}>{t('在本机记住','Remember here')}</button>}
              {(profile||saved)&&<button className="ax-discard" type="button" onClick={()=>{
                if(!valid())return;
                if(saved&&!rememberPreferences(owner)){notice(t('清除失败，请重试。','Could not clear. Retry.'));return;}
                update(defaults);onProfile(undefined);setSaved(undefined);notice(t('偏好已清除。','Preferences cleared.'));
              }}>{t('清除偏好','Clear preferences')}</button>}
            </div>
            <p role="status">{!cleanPreferences(settings)?t('目标请填写 0 至 3600 秒。','Enter a target between 0 and 3600 seconds.'):message}</p>
            {!temporary&&<><h3>{t('临时对话','Temporary chat')}</h3>
              <p>{t('不读取已保存的偏好，不写入本机最近或置顶列表。刷新后无法从本机找回，服务端仍按原规则处理请求。','Skips saved preferences and local recent and pinned lists. Reloading loses local access. Server retention is unchanged.')}</p>
              <button className="btn-secondary" type="button" onClick={()=>{if(valid()){onClose();assistantConversations.create(owner,crypto.randomUUID(),'',undefined,true);}}}>{t('新建临时对话','New temporary chat')}</button></>}
          </>:<>
            <p>{t('只把你选择的内容放进输入框，不会自动发送。','Only selected text goes into your draft. Nothing is sent automatically.')}</p>
            {tooLong&&<p role="alert">{t('草稿空间不足，请先缩短问题。','Shorten the draft to make space for this text.')}</p>}
            {page&&<div className="ax-options"><button className="btn-secondary" type="button" disabled={!canDraft} onClick={()=>append(prompts[page.kind]+(page.subject??''))}>{prompts[page.kind]}{page.subject}</button>
              <button className="ax-discard" type="button" onClick={onDetach}>{t('移除页面','Remove page')}</button></div>}
            {instruction&&<button className="btn-secondary" type="button" disabled={!canDraft} onClick={()=>append(instruction)}>{instruction}</button>}
            {!instruction&&<button className="btn-secondary" type="button" onClick={()=>onView('preferences')}>{t('设置训练偏好','Set training preferences')}</button>}
            <h3>{t('常用任务','Quick tasks')}</h3>
            <div className="ax-options">
              <button className="btn-secondary" type="button" onClick={()=>onView('coach')}>{t('分析本机成绩','Review local results')}</button>
              {quickTasks.map(task=><button key={task.value} className="btn-secondary" type="button" disabled={!canDraft}
                onClick={()=>append(t(task.prompt.zh,task.prompt.en))}>{t(task.label.zh,task.label.en)}</button>)}
              <AppLink className="btn-secondary" href="/recognize/pll" prefetch={false} target="_blank" rel="noopener noreferrer">{t('练习 PLL 识别','Practise PLL recognition')}</AppLink>
            </div>
          </>}
        </div>
      </div>
    </div>
  </dialog>,document.body);
}
