import {localPractice,forgetOtherPlan,endRetest} from '../../lib/assistant-coach';
import { assessRecall, recallFeedback, type Recall } from '../../lib/assistant-practice';
import { assistantPanels } from '../../lib/assistant-view';
import { assistantTimeoutMs, assistantTableProse, SITE_ASSISTANT_REFERENCE_MAX_LENGTH } from '@cuberoot/shared/site-assistant';
import { loginWithMiniProgram, clearStoredSession, previewIdentityLinkCode, completeMiniProgramIdentity } from '../../lib/auth';

declare const __MINI_PROGRAM_TARGET__: 'wechat'|'douyin';
const douyin=typeof __MINI_PROGRAM_TARGET__==='string'&&__MINI_PROGRAM_TARGET__==='douyin';
const modes=['auto','fast','deep'] as const;
import { algorithmCaseImage } from '@cuberoot/puzzle-render-core/alg-case-image';
import { createAssistantAlgorithmLoader, replaceAssistantAlgorithm } from '@cuberoot/shared/site-assistant-algorithms';
import type { AssistantAlgorithmCard } from '@cuberoot/shared/site-assistant';
import type { AlgFile } from '@cuberoot/shared/alg-types';
import { ASSISTANT_ERROR_TEXT, assistantAnswerHistory, assistantAnswerText, boundAssistantHistory, isAssistantAlgorithms, SITE_ASSISTANT_ARTIFACT_FORMAT, SITE_ASSISTANT_QUESTION_MAX_LENGTH, type AssistantAnswer, type AssistantAlgorithms, type AssistantMessage, type AssistantErrorCode } from '@cuberoot/shared/site-assistant';
import { getStoredSession, requestJson, ApiError } from '../../lib/auth';
import { miniProgramApi } from '../../lib/platform';
import { getMiniProgramLocale, tr } from '../../lib/i18n';
import { applyNativeAppearance } from '../../lib/appearance';
import { hidePublicShareMenu } from '../../lib/share';
import { API_ORIGIN, SITE_ORIGIN } from '../../lib/runtime-config';
import themes from '../../theme.json';

interface Turn { question:string; result:AssistantAnswer; requestId?:string }
interface Group extends AssistantAlgorithms { artifactIndex:number; cards: Array<AssistantAlgorithms['cards'][number] & {key:string;image?:string;imageFailed?:boolean;switching?:boolean;switchFailed?:boolean}> }
interface ViewTurn extends ReturnType<typeof assistantPanels> {id:string; question:string; answer:string; groups:Group[]; other:string; requestId?:string}
const labels = () => ({
  tools:tr({zh:'对话工具',en:'Chat tools'}), reference:tr({zh:'引用',en:'Quote'}), remove:tr({zh:'移除引用',en:'Remove quote'}),
  full:tr({zh:'打开网页版助手',en:'Open web chat'}), training:tr({zh:'训练',en:'Practice'}),
  analyse:tr({zh:'分析本机成绩',en:'Read local results'}),refresh:tr({zh:'刷新成绩',en:'Refresh results'}),
  local:tr({zh:'仅在本机分析当前分组和项目的最近 12 把，成绩不发给模型。复测仅在本次小程序运行期间保留。',en:'The latest 12 attempts in the current session and event stay on this device. Retests last until the mini program exits.'}),
  timer:tr({zh:'打开计时器',en:'Open timer'}),retest:tr({zh:'建立复测计划 12 把',en:'Retest 12 solves'}),
  finish:tr({zh:'结束复测',en:'End retest'}),close:tr({zh:'收起',en:'Close'}),
  mode:tr({zh:'回答模式',en:'Reply mode'}), modes:[tr({zh:'自动',en:'Auto'}),tr({zh:'快速',en:'Fast'}),tr({zh:'深度思考',en:'Deep thinking'})],
  copyLink:tr({zh:'复制链接',en:'Copy link'}), signIn:tr({zh:'同意并登录',en:'Agree and sign in'}), signOut:tr({zh:'退出登录',en:'Sign out'}),
  consent:tr({zh:'登录前请阅读并同意以下条款。发送后，问题和最近对话将交给模型处理。',en:'Read and accept these policies before signing in. Sent questions and recent chat are shared with the model.'}),
  terms:tr({zh:'用户协议',en:'Terms'}), privacy:tr({zh:'隐私政策',en:'Privacy policy'}),
  linkPrompt:tr({zh:'已有账号请在网站账号设置中获取六位关联码。确认账号后再完成关联。',en:'Get a six-digit link code in your website account settings. Check the account before linking.'}),
  preview:tr({zh:'核对账号',en:'Check account'}),link:tr({zh:'确认关联',en:'Confirm link'}),
  create:tr({zh:'创建新账号',en:'Create account'}),cancel:tr({zh:'取消',en:'Cancel'}),
  createInfo:tr({zh:'新账号不会继承原账号的成绩或权益。',en:'A new account does not inherit existing results or benefits.'}),
  logoutFailed:tr({zh:'退出失败，请重试。',en:'Sign-out failed. Try again.'}),
  failed:tr({zh:'未能完成登录，请检查账号后重试。',en:'Sign-in failed. Check your account and try again.'}),
  retryQuestion:tr({zh:'重新编辑',en:'Edit question'}),copyAnswer:tr({zh:'复制回答',en:'Copy reply'}),
  drill:tr({zh:'练习此案例',en:'Practise this case'}), show:tr({zh:'核对手顺',en:'Check moves'}),
  done:tr({zh:'结束练习',en:'End practice'}), right:tr({zh:'独立完成',en:'Unaided'}), wrong:tr({zh:'需要提示',en:'Needed help'}),
  private:tr({zh:'仅本次练习可见，结果不发送给模型。',en:'Results stay in this drill and are never sent to the model.'}),
  practicePrompt:tr({zh:'请帮我制定一份三阶训练计划。',en:'Help me design a 3x3 practice plan.'}),
  welcome:tr({zh:'想了解什么？',en:'What would you like to know?'}),
  examples:[tr({zh:'如何练习十字预判？',en:'How can I practise cross planning?'}),tr({zh:'请展示三阶 PLL Ub 的公式和练习入口。',en:'Show the 3x3 PLL Ub algorithm and its practice link.'})],
  title:tr({zh:'问 CubeRoot',en:'Ask CubeRoot'}), send:tr({zh:'发送',en:'Send'}),
  stop:tr({zh:'停止',en:'Stop'}), thinking:tr({zh:'正在查询…',en:'Looking up sources…'}), copy:tr({zh:'复制公式',en:'Copy algorithm'}),
  another:tr({zh:'换一条公式',en:'Another algorithm'}), more:tr({zh:'加载更多',en:'Load more'}), clear:tr({zh:'清除',en:'Clear'}),
  formula:tr({zh:'公式',en:'Algorithm'}), loading:tr({zh:'加载中…',en:'Loading…'}), retry:tr({zh:'重试',en:'Retry'}),
  switchFailed:tr({zh:'公式加载失败，请重试。',en:'Could not load algorithms. Please retry.'}),
  newChat:tr({zh:'新对话',en:'New conversation'}), account:tr({zh:'前往账号',en:'Open account'}),
  placeholder:tr({zh:'例如：展示所有 PLL',en:'For example: show all PLL cases'}),
  share:tr({zh:'分享回答',en:'Share response'}), imageFailed:tr({zh:'状态图加载失败',en:'Diagram could not be loaded'}),
  pdf:tr({zh:'导出 PDF',en:'Export PDF'}), exporting:tr({zh:'正在导出…',en:'Exporting…'}),
});
function view(turn:Turn, index:number):ViewTurn {
  const groups = turn.result.artifacts?.flatMap((a,artifactIndex)=>isAssistantAlgorithms(a) ? [{...a,artifactIndex}] : []) ?? [];
  return {...assistantPanels(turn.result),id:turn.requestId || String(index), question:turn.question, requestId:turn.requestId,
    answer:assistantTableProse(turn.result).replace(/\[\[([^\]\n]+)\]\]/g, (_m,id:string)=>turn.result.sources.find(s=>s.id===id)?.title ?? ''),
    groups:groups.map(a=>({...a,cards:a.cards.map((c,cardIndex)=>({...c,key:c.caseId!==undefined?`${c.caseId}-${cardIndex}`:String(cardIndex)}))})),
    other:assistantAnswerText({...turn.result, answer:'', artifacts:turn.result.artifacts?.filter(a=>a.kind!=='algorithms'&&a.kind!=='table'&&a.kind!=='progress')},SITE_ORIGIN),
  };
}
function mode(a:AssistantAlgorithms) { return {both:{zh:'状态图和公式',en:'diagrams and algorithms'},image:{zh:'只显示状态图',en:'diagrams only'},text:{zh:'只显示公式文字',en:'algorithm text only'}}[a.display]; }
const loadNextAlgorithm = createAssistantAlgorithmLoader((puzzle,set)=>requestJson<AlgFile>(`/alg/sets/${encodeURIComponent(puzzle)}/${encodeURIComponent(set)}`,{timeoutMs:10000}));

const emptyChoice={choosing:false,linkCode:'',targetName:'',targetId:0};
const pending=new WeakMap<object,{ticket:string;expires:number}>();

Page({
  data:{...emptyChoice,coach:null as ReturnType<typeof localPractice>|null,questionLimit:SITE_ASSISTANT_QUESTION_MAX_LENGTH,drill:null as Recall|null,feedback:'',douyin,loginBusy:false,signedIn:false,tools:false,modeIndex:0,reference:-1,appearanceStyle:'',copy:labels(),draft:'',turns:[] as ViewTurn[],busy:false,error:'',needsAccount:false,shared:false,pdfBusy:false,changingFormula:false},
  records:[] as Turn[],owner:'',job:0,selectionEpoch:0,controller:null as AbortController|null,observer:null as WechatMiniprogram.IntersectionObserver|null,
  imageJobs:new Set<string>(),switchJobs:new Set<string>(),shareId:'',sharing:false,active:true,
  onLoad(options:Record<string,string>) { if(/^[A-Za-z0-9_-]{24}$/.test(options.shareId ?? '')) { this.shareId=options.shareId; this.setData({shared:true}); void this.readShare(); } },
  onShow() {
    this.active=true; applyNativeAppearance(); hidePublicShareMenu(); this.setData({copy:labels()});
    miniProgramApi().setNavigationBarTitle({title:labels().title});
    if(this.shareId) return;
    this.syncOwner();
    this.observeImages();
  },
  syncOwner(restore = true) {
    const user=getStoredSession()?.user, owner=user?.uid ? `${user.uid}:${user.wcaId ?? ''}` : '';
    if(owner!==this.owner) {
      this.stop(); if(!douyin)forgetOtherPlan(owner); this.owner=owner; this.records=[];
      this.setData({signedIn:!!owner,reference:-1,modeIndex:0,tools:false,draft:'',turns:[],error:'',needsAccount:false});
      if(!restore) return false;
      try { const saved=owner ? miniProgramApi().getStorageSync(`assistant:${owner}`) : null;
        if(Array.isArray(saved)) this.records=saved.filter(t=>typeof t?.question==='string' && typeof t?.result?.answer==='string' && Array.isArray(t.result.sources) && (!t.result.artifacts || t.result.artifacts.every((a:{kind:string})=>a.kind!=='algorithms' || isAssistantAlgorithms(a)))).slice(-6);
      } catch { /* Keep the conversation usable without local storage. */ }
      this.render();
      return false;
    }
    return true;
  },
  onReady() { this.observeImages(); },
  onHide() { this.active=false; this.stop(); this.observer?.disconnect(); },
  onUnload() { this.onHide(); },
  input(e:WechatMiniprogram.Input) { this.setData({draft:e.detail.value}); },
  clear() { this.setData({draft:''}); },
  account() { if(!douyin)miniProgramApi().switchTab({url:'/pages/account/index'}); },
  web() { if(!douyin)miniProgramApi().navigateTo({url:'/pages/web/index?key=assistant'}); },
  policy(e:WechatMiniprogram.TouchEvent) {
    const kind=e.currentTarget.dataset.kind==='terms'?'terms':'privacy';
    miniProgramApi().navigateTo({url:'/pages/privacy/index?document='+kind});
  },
  async authorize(){
    if(!douyin||this.shareId||this.data.loginBusy||this.owner||!this.active)return;
    const job=++this.job;
    this.setData({loginBusy:true,error:''});
    try {
      await loginWithMiniProgram({isCurrent:()=>this.active&&job===this.job&&!getStoredSession()});
      if(this.active&&job===this.job){this.setData({loginBusy:false});this.syncOwner();}
    } catch(error) {
      if(!this.active||job!==this.job||getStoredSession())return;
      const identity=error instanceof ApiError?error.pending:null;
      if(identity?.provider==='douyin'&&!identity.phoneAccount){
        pending.set(this,{ticket:identity.ticket,expires:Date.now()+identity.expiresInSeconds*1000});
        this.setData({...emptyChoice,choosing:true});
      }else this.setData({error:labels().failed});
    }
    finally {if(this.active&&job===this.job)this.setData({loginBusy:false});}
  },
  codeInput(e:WechatMiniprogram.Input){
    if(!this.data.loginBusy)this.setData({linkCode:e.detail.value.replace(/\D/g,'').slice(0,6),targetId:0,targetName:'',error:''});
  },
  async identity(e:WechatMiniprogram.TouchEvent){
    if(!douyin||!this.active||this.shareId||this.data.loginBusy||getStoredSession())return;
    const kind=e.currentTarget.dataset.kind,entry=pending.get(this);
    if(kind==='cancel'||!entry||entry.expires<=Date.now()){
      pending.delete(this);
      this.setData({...emptyChoice,error:kind==='cancel'?'':labels().failed});
      return;
    }
    const {targetId,linkCode}=this.data;
    if(kind!=='create'&&(!/^\d{6}$/.test(linkCode)||!['preview','link'].includes(kind)||kind==='link'&&!targetId))return;
    const job=++this.job;
    const isCurrent=()=>this.active&&job===this.job&&!getStoredSession()&&pending.get(this)===entry&&Date.now()<entry.expires;
    this.setData({loginBusy:true,error:''});
    try{
      if(kind==='preview'){
        const user=await previewIdentityLinkCode(entry.ticket,linkCode);
        if(isCurrent())this.setData({targetId:user.id,targetName:user.displayName});
        return;
      }
      if(kind==='create'){
        const ok=await new Promise<boolean>(resolve=>miniProgramApi().showModal({title:labels().create,content:labels().createInfo,
          success:r=>resolve(r.confirm),fail:()=>resolve(false)}));
        if(!ok||!isCurrent())return;
      }
      if(!isCurrent())return;
      await completeMiniProgramIdentity(entry.ticket,kind==='create'?'create':'link_with_code',
        {isCurrent,...(kind==='link'?{expectedUid:targetId,linkCode}:{})});
      if(this.active&&job===this.job)this.syncOwner();
    }catch{if(this.active&&job===this.job)this.setData({error:labels().failed,targetName:'',targetId:0});}
    finally{if(this.active&&job===this.job)this.setData({loginBusy:false});}
  },
  signOut(){if(douyin&&!this.shareId){if(!clearStoredSession())this.setData({error:labels().logoutFailed});this.syncOwner();}},
  practise(e:WechatMiniprogram.TouchEvent){
    if(this.data.busy||this.shareId||!this.syncOwner()||this.data.changingFormula)return;
    const {t,g,c,kind}=e.currentTarget.dataset;
    const card=this.data.turns[Number(t)]?.groups[Number(g)]?.cards[Number(c)];
    if(!card?.alg)return;
    const key=[t,g,c].join('-');
    const drill=this.data.drill;
    if(kind==='start'){
      this.setData({drill:{key,attempts:[],shown:false},feedback:recallFeedback([])});
    }else if(drill?.key===key){
      if(kind==='stop'){this.setData({drill:null,feedback:''});return;}
      if(kind==='show'){this.setData({'drill.shown':true});return;}
      if(kind!=='right'&&kind!=='wrong')return;
      const next=assessRecall(drill,key,kind==='right');
      this.setData({drill:next,feedback:recallFeedback(next.attempts)});
    }
  },
  coaching(e:WechatMiniprogram.TouchEvent){
    if(douyin||this.shareId||!this.active||this.data.busy||!this.syncOwner())return;
    const kind=e.currentTarget.dataset.kind;
    if(kind==='close'){this.setData({coach:null});return;}
    if(kind==='timer'){miniProgramApi().switchTab({url:'/pages/timer/index'});return;}
    if(kind==='finish')endRetest();
    const coach=localPractice(key=>miniProgramApi().getStorageSync(key),this.owner,kind==='start');
    this.setData({coach,tools:false},()=>miniProgramApi().pageScrollTo?.({selector:'.assistant-local',duration:0}));
  },
  toggleTools(){this.setData({tools:!this.data.tools});},
  changeMode(e:WechatMiniprogram.TouchEvent){
    const i=Number(e.currentTarget.dataset.i);
    if(modes[i]&&!this.data.busy)this.setData({modeIndex:i});
  },
  compose(e:WechatMiniprogram.TouchEvent){
    if(this.shareId||this.data.busy||!this.syncOwner())return;
    const {t,i,kind}=e.currentTarget.dataset;
    const turn=this.data.turns[Number(t)];
    if(kind==='quote'&&turn){this.setData({reference:Number(t),tools:false});return;}
    if(kind==='clear'){this.setData({reference:-1});return;}
    const option=turn?.choices[Number(i)];
    const text=kind==='edit'?turn?.question:kind==='choice'?option?.reply:
      kind==='practice'?labels().practicePrompt:labels().examples[Number(i)];
    if(!text)return;
    if(this.data.draft.trim()&&kind==='choice'){
      this.setData({draft:[this.data.draft,text].join('\n').slice(0,SITE_ASSISTANT_QUESTION_MAX_LENGTH),tools:false});
      return;
    }
    this.setData({draft:text,tools:false});
    if(kind==='choice'&&option&&!option.compose)void this.ask(text);
  },
  copyOutput(e:WechatMiniprogram.TouchEvent){
    if(!this.shareId&&!this.syncOwner())return;
    const {t,i}=e.currentTarget.dataset,turn=this.records[Number(t)];
    if(!turn)return;
    const data=i===undefined?assistantAnswerText(turn.result,SITE_ORIGIN):this.data.turns[Number(t)]?.links[Number(i)]?.url;
    if(data)miniProgramApi().setClipboardData({data});
  },
  stop() {
    ++this.job; ++this.selectionEpoch; this.controller?.abort(); this.controller=null; this.imageJobs.clear(); this.switchJobs.clear(); this.sharing=false;
    pending.delete(this);
    const patch:Record<string,unknown>={...emptyChoice,coach:null,drill:null,feedback:'',busy:false,loginBusy:false,pdfBusy:false,changingFormula:false};
    this.data.turns.forEach((turn,t)=>turn.groups.forEach((group,g)=>group.cards.forEach((card,c)=>{
      if(card.switching)patch[`turns[${t}].groups[${g}].cards[${c}].switching`]=false;
    })));
    this.setData(patch);
  },
  newChat() {
    const clearSaved = this.syncOwner(false) && !this.shareId;
    this.stop(); this.records=[];
    this.shareId=''; this.setData({shared:false,reference:-1,tools:false,draft:'',error:''});
    if(clearSaved) this.persist();
    this.render();
  },
  persist() { if(this.owner) try { miniProgramApi().setStorageSync(`assistant:${this.owner}`,this.records.slice(-6)); } catch { /* Storage is optional. */ } },
  render() { this.imageJobs.clear(); this.setData({turns:this.records.map(view)},()=>this.observeImages()); },
  observeImages() {
    this.observer?.disconnect();
    if(!this.active || !this.data.turns.length) return;
    if(typeof miniProgramApi().createIntersectionObserver!=='function'){
      this.data.turns.forEach((turn,t)=>turn.groups.forEach((group,g)=>group.cards.forEach((_,c)=>void this.draw(t,g,c))));
      return;
    }
    this.observer=miniProgramApi().createIntersectionObserver(this,{observeAll:true});
    this.observer.relativeToViewport({bottom:160}).observe('.assistant-card',entry=>{
      if(entry.intersectionRatio<=0) return;
      const [t,g,c]=entry.id.replace('card-','').split('-').map(Number);
      void this.draw(t,g,c);
    });
  },
  async cardImage(card:AssistantAlgorithmCard) {
    const image=await algorithmCaseImage(card);
    // SVG image documents cannot inherit the page's CSS variables.
    const muted = this.data.appearanceStyle.match(/(?:^|;)--cr-muted:([^;]+)/)?.[1] ?? themes.light.tabBarColor;
    const encoded = image.svg ? encodeURIComponent(image.svg.replace(/var\(--muted-foreground\)/g,muted)).replace(/%([0-9A-F]{2})/g,(_m,hex:string)=>String.fromCharCode(parseInt(hex,16))) : '';
    const src=encoded ? `data:image/svg+xml;base64,${miniProgramApi().arrayBufferToBase64(Uint8Array.from(encoded,c=>c.charCodeAt(0)).buffer)}` : image.src ? image.src.startsWith('/v1/') ? `${API_ORIGIN}${image.src.slice(3)}` : `${SITE_ORIGIN}${image.src}` : '';
    if(!src) throw new Error('no image');
    return src;
  },
  async draw(t:number,g:number,c:number) {
    const group=this.data.turns[t]?.groups[g],card=group?.cards[c],key=`${t}:${g}:${c}`,job=this.job;
    if(!card || group.display==='text' || card.image || this.imageJobs.has(key)) return;
    this.imageJobs.add(key);
    try {
      const src=await this.cardImage(card);
      if(this.active && this.job===job && this.data.turns[t]?.groups[g]?.cards[c]===card) this.setData({[`turns[${t}].groups[${g}].cards[${c}].image`]:src});
    } catch { if(this.active && this.job===job && this.data.turns[t]?.groups[g]?.cards[c]===card) this.setData({[`turns[${t}].groups[${g}].cards[${c}].imageFailed`]:true}); }
    finally { this.imageJobs.delete(key); }
  },
  imageError(e:WechatMiniprogram.TouchEvent) {
    const {t,g,c}=e.currentTarget.dataset;
    this.setData({[`turns[${t}].groups[${g}].cards[${c}].image`]:'',[`turns[${t}].groups[${g}].cards[${c}].imageFailed`]:true});
  },
  copyAlg(e:WechatMiniprogram.TouchEvent) {
    const {t,g,c}=e.currentTarget.dataset; const card=this.data.turns[Number(t)]?.groups[Number(g)]?.cards[Number(c)];
    if(card) miniProgramApi().setClipboardData({data:card.alg});
  },
  async another(e:WechatMiniprogram.TouchEvent) {
    const t=Number(e.currentTarget.dataset.t),g=Number(e.currentTarget.dataset.g),c=Number(e.currentTarget.dataset.c);
    const group=this.data.turns[t]?.groups[g],artifact=this.records[t]?.result.artifacts?.[group?.artifactIndex];
    const card=artifact?.kind==='algorithms' ? artifact.cards[c] : undefined,key=`${t}:${g}:${c}`,epoch=this.selectionEpoch,owner=this.owner;
    if(this.data.drill || this.shareId || this.data.pdfBusy || !card || card.caseId===undefined || this.switchJobs.has(key)) return;
    const current=()=>{
      const latest=this.records[t]?.result.artifacts?.[group.artifactIndex];
      return this.active && this.selectionEpoch===epoch && this.owner===owner && latest?.kind==='algorithms' && latest.cards[c]===card;
    };
    this.switchJobs.add(key);
    this.setData({changingFormula:true,[`turns[${t}].groups[${g}].cards[${c}].switching`]:true,[`turns[${t}].groups[${g}].cards[${c}].switchFailed`]:false});
    try {
      const next=await loadNextAlgorithm(card);
      if(!current())return;
      const image=group.display==='text' ? undefined : await this.cardImage(next);
      if(!current())return;
      const turn=this.records[t];
      if(!turn)return;
      const result=replaceAssistantAlgorithm(turn.result,group.artifactIndex,c,card,next);
      if(result===turn.result)return;
      this.records=this.records.map((item,i)=>i===t ? {...item,result} : item);
      this.persist();
      const cardKey = this.data.turns[t]?.groups[g]?.cards[c]?.key ?? (next.caseId !== undefined ? `${next.caseId}-${c}` : String(c));
      this.setData({[`turns[${t}].groups[${g}].cards[${c}]`]:{...next,key:cardKey,...(image?{image}:{}),switching:false}});
    } catch { if(current())this.setData({[`turns[${t}].groups[${g}].cards[${c}].switchFailed`]:true}); }
    finally {
      if(this.selectionEpoch===epoch) {this.switchJobs.delete(key);this.setData({changingFormula:this.switchJobs.size>0});}
      if(current())this.setData({[`turns[${t}].groups[${g}].cards[${c}].switching`]:false});
    }
  },
  more(e:WechatMiniprogram.TouchEvent) {
    const {t,g}=e.currentTarget.dataset,a=this.data.turns[Number(t)]?.groups[Number(g)];
    if(a?.nextOffset!==undefined) void this.ask(tr({zh:`继续展示 ${a.puzzle} ${a.set} ${a.query ?? ''}，从第 ${a.nextOffset+1} 个 case 开始，${mode(a).zh}。`,en:`Continue ${a.puzzle} ${a.set} ${a.query ?? ''}, starting at case ${a.nextOffset+1}, ${mode(a).en}.`}));
  },
  send() { void this.ask(this.data.draft); },
  async pdf(e:WechatMiniprogram.TouchEvent) {
    if(!this.shareId && !this.syncOwner()) return;
    const turn=this.records[Number(e.currentTarget.dataset.t)],epoch=this.selectionEpoch,owner=this.owner,token=getStoredSession()?.token;
    if(!turn || !this.active || this.data.pdfBusy || this.switchJobs.size) return;
    const current=()=>this.active && this.selectionEpoch===epoch && this.owner===owner && getStoredSession()?.token===token && this.records.some(item=>item===turn);
    const check=()=>{if(!current()) throw new Error('PDF export cancelled');};
    this.setData({pdfBusy:true,error:''});
    try {
      const pdf=typeof __MINI_PROGRAM_TARGET__==='string'&&__MINI_PROGRAM_TARGET__==='douyin'?null:await import('../../lib/assistant-pdf');
      if(!pdf)return;
      const {assistantPdfCanvas, buildAssistantPdf, openAssistantPdf}=pdf;
      check();
      const canvas=await assistantPdfCanvas(this);
      const bytes=await buildAssistantPdf(turn.question,turn.result,getMiniProgramLocale(),canvas,check);
      check();await openAssistantPdf(bytes,turn.question,check);
    } catch {if(current()) this.setData({error:tr({zh:'PDF 导出失败，请重试。',en:'PDF export failed. Please retry.'})});}
    finally {if(this.selectionEpoch===epoch) this.setData({pdfBusy:false});}
  },
  async ask(raw:string) {
    if(!this.active || this.shareId || !this.syncOwner()) return;
    const question=raw.trim(); if(this.data.busy || !question || question.length>SITE_ASSISTANT_QUESTION_MAX_LENGTH) return;
    const session=getStoredSession();
    if(!session?.token || !session.user?.uid) { this.setData({error:tr(ASSISTANT_ERROR_TEXT.login_required),needsAccount:true}); return; }
    const job=++this.job, token=session.token; this.controller=new AbortController();
    this.setData({busy:true,coach:null,drill:null,feedback:'',error:'',needsAccount:false});
    const thinking=modes[this.data.modeIndex]??'auto';
    const selected=this.data.turns[this.data.reference];
    const references=selected?.answer?[{messageId:selected.id,messageVersion:1,role:'assistant',sourceStatus:'complete',selectedText:selected.answer.slice(0,SITE_ASSISTANT_REFERENCE_MAX_LENGTH)}]:undefined;
    const history:AssistantMessage[]=this.records.flatMap(t=>[{role:'user' as const,content:t.question},{role:'assistant' as const,content:assistantAnswerHistory(t.result,SITE_ORIGIN)}]);
    try {
      let requestId:string|undefined;
      const result=await requestJson<AssistantAnswer>(`/site-assistant?artifactFormat=${SITE_ASSISTANT_ARTIFACT_FORMAT}`,{method:'POST',token,timeoutMs:assistantTimeoutMs(thinking),signal:this.controller.signal,
        onResponseHeaders:headers=>{ const value=Object.entries(headers).find(([key])=>key.toLowerCase()==='x-assistant-request-id')?.[1]; if(typeof value==='string' && /^[0-9a-f-]{36}$/i.test(value)) requestId=value; },
        body:{question,lang:getMiniProgramLocale(),thinking,...(references?{references}:{}),history:boundAssistantHistory(history)}});
      if(job!==this.job || !this.syncOwner()) return;
      if(getStoredSession()?.token!==token) { this.setData({busy:false}); return; }
      this.records=[...this.records,{question,result,requestId}].slice(-6); this.persist(); this.setData({draft:'',busy:false,reference:-1,tools:false}); this.render();
    } catch(error) {
      if(job!==this.job || !this.syncOwner()) return;
      const code=error instanceof ApiError && error.message in ASSISTANT_ERROR_TEXT ? error.message as AssistantErrorCode : 'network';
      this.setData({error:tr(ASSISTANT_ERROR_TEXT[code]),busy:false,needsAccount:code==='login_required'||code==='wca_link_required'});
    }
  },
  async share(e:WechatMiniprogram.TouchEvent) {
    if(this.shareId || !this.syncOwner()) return;
    const turn=this.records[Number(e.currentTarget.dataset.t)],session=getStoredSession();
    if(!turn?.requestId || !session || !this.active || this.sharing) return;
    const epoch=this.selectionEpoch,owner=this.owner;
    const current=()=>this.active && this.selectionEpoch===epoch && this.owner===owner && getStoredSession()?.token===session.token;
    this.sharing=true;
    this.setData({error:''});
    try {
      const confirmed=await new Promise<boolean>(resolve=>miniProgramApi().showModal({title:labels().share,
        content:tr({zh:'任何拥有链接的人都能看到这条回答及公式状态图。',en:'Anyone with the link can view this answer and its algorithm diagrams.'}),success:r=>resolve(r.confirm),fail:()=>resolve(false)}));
      if(!confirmed || !current()) return;
      // A formula switch may finish while the confirmation is open. Snapshot
      // the latest saved selection, and never copy a superseded response URL.
      const latest=this.records.find(item=>item.requestId===turn.requestId);
      if(!latest) return;
      const result=await requestJson<{id:string}>('/site-assistant/shares',{method:'POST',token:session.token,body:{requestId:latest.requestId,question:latest.question,
        answer:assistantAnswerText({...latest.result,artifacts:latest.result.artifacts?.filter(a=>a.kind!=='algorithms')},SITE_ORIGIN) || latest.result.answer,
        algorithms:latest.result.artifacts?.filter(isAssistantAlgorithms)}});
      if(!current()) return;
      if(this.records.find(item=>item.requestId===turn.requestId)?.result!==latest.result) throw new Error('selection changed');
      miniProgramApi().setClipboardData({data:`${SITE_ORIGIN}/chat/share?id=${result.id}`});
    } catch { if(current()) this.setData({error:tr({zh:'分享失败，请重试。',en:'Sharing failed. Please retry.'})}); }
    finally { if(this.selectionEpoch===epoch) this.sharing=false; }
  },
  async readShare() {
    const shareId=this.shareId;
    try {
      const saved=await requestJson<{question:string;answer:string;algorithms?:AssistantAlgorithms[]}>(`/site-assistant/shares/${this.shareId}`);
      if(this.shareId!==shareId) return;
      this.records=[{question:saved.question,result:{answer:saved.answer,sources:[],artifacts:saved.algorithms?.filter(isAssistantAlgorithms)}}]; this.render();
    } catch { if(this.shareId===shareId) this.setData({error:tr({zh:'分享已失效。',en:'This share is unavailable.'})}); }
  },
});
