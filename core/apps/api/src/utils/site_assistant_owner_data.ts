import {isKnownCompetitionCity} from '@cuberoot/shared/city-localize';
import {packagedCount} from './site_assistant_quantity_projection.js';
import {roundEventMentions} from './site_assistant_event_scope.js';
import {EVENT_DISPLAY_EN,EVENT_DISPLAY_ZH} from '@cuberoot/shared/wca-events';
import {platformCollections,ownerDataViews, resolveAssistantTime, type AssistantAnswer, type OwnerDataKey,
  type OwnerDataRequest} from '@cuberoot/shared/site-assistant';
import {accountCityQualifier} from '@cuberoot/shared/account';
import {getAccountBasicProfile} from './account.js';
import {runDataTool, type JsonReader} from './site_assistant_tools.js';
import type {QueryScope} from './site_assistant_context.js';

const collections: [OwnerDataKey,RegExp][]=[
  ['my-recons',/收藏的(?:公开)?复盘|复盘收藏|favou?rite reconstructions?/i],
  ['my-threads',/主题帖|论坛(?:里|中)?发的帖|发(?:表|布)?的(?:论坛)?帖子|my (?:forum )?threads/i],
  ['my-replies',/论坛回复|在论坛(?:里|中)?的回复|my forum replies/i],
  ['my-music',/我(?:的|上传的)(?:音乐|歌曲|曲目)|my uploaded (?:tracks|music)/i],
  ['feedback-unread',/未读反馈|反馈未读|unread feedback/i],
  ['my-feedback',/我(?:的|提交的)反馈|my feedback/i],
  ['recent-notices',/最近(?:的)?通知|recent notifications/i],
  ['unread',/未读通知|未读的通知|unread notifications/i],
  ['drive',/(?:云盘|网盘).{0,8}(?:容量|空间|配额)|drive (?:storage|quota|space)/i],
  ['quiz',/我(?:提交|出)的(?:社区)?题|my quiz questions/i],
  ['incoming',/收到的好友申请|收到多少好友申请|incoming friend requests/i],
  ['outgoing',/发出的好友申请|发了多少好友申请|sent friend requests/i],
  ['blocked',/黑名单|屏蔽的用户|blocked users/i],
  ['friends',/好友(?:名单|列表|有多少|有哪些|数量)|多少(?:个|位)?好友|my friends/i],
  ['account-memberships',/课程会员|课程权益会员|course memberships?/i],
  ['membership',/会员(?:状态|到期|有效期|什么时候|还剩)|是会员吗|site membership/i],
  ['pb',/站内(?:个人)?\s*PB|非官方(?:个人)?\s*PB|personal PB history/i],
  ['marks',/公式(?:标记|掌握|学习进度)|标记的公式|algorithm (?:marks|progress)/i],
  ['follows',/关注的(?:比赛|赛事)|followed competitions/i],
  ['account-wishlist',/心愿单|愿望单|wish\s*list/i],
  ['account-favorites',/平台收藏|课程收藏|收藏的课程|platform favorites/i],
  ['account-courses',/已购课程|已买的课程|购买的课程|我的课程(?:列表|清单|有哪些|有几门|有多少门)|my (?:purchased )?courses/i],
  ['account-badges',/徽章|成就列表|badges?/i],
  ['account-notes',/课时笔记|课程笔记|lesson notes?/i],
  ['orders',/订单|orders?\b/i],
];
const personal=/我的|我(?:上传的|发表的|发的|发布的|关注|收藏|购买|已购|已买|是会员|的|在|资料|填写|填的|保存|有|设置|住|出的|提交的|收到|发出|屏蔽|今天|明天|这周|下周|本月|下月|本周)|本人|个人资料|个人信息|账号资料|账户资料|\b(?:my|mine)\b/i;
const cityEvents=/(?:我(?:的|所在的?|资料里的?|填写的?)?(?:所在地|所在城市|城市|附近|本地|这里)|个人(?:信息|资料).{0,9}(?:城市|所在地)|\b(?:my city|near me)\b)/i;
const shipping=/收货地址|寄送地址|配送地址|shipping address|delivery address/i;
const changes=/修改|删除|新增|怎么填|如何|为什么|编辑|打开|入口|设置页面|取消|退款|支付|怎么|翻译|\b(?:how(?! many\b)|why|open|edit|change|delete|refund|cancel|translate)\b/i;
// A recommendation consumes location, date and event. Past attendance and
// the previous competition are not constraints on where a person can go.
function citiesIn(q:string){
  const place=q.normalize('NFKC').replace(/^(?:我住在|我在|从|改成|换到|换成|那|就看|人在|我住|出发地是)/,'').replace(/(?:出发|呢|市|[。.?!])+$/g,'').trim();
  if (isKnownCompetitionCity(place)) return [place];
  const words=q.match(/[\u3400-\u9fff]+|[A-Za-z]+(?: [A-Za-z]+)*/g)??[];
  const cities=new Set<string>();
  for(const word of words){
    if(/^[a-z]/i.test(word)){
      const tokens=word.toLowerCase().trim().split(/\s+/);
      for(let i=0;i<tokens.length;i++)for(let count=Math.min(tokens.length-i,5);count>0;count--){
        const name=tokens.slice(i,i+count).join(' ');
        if(isKnownCompetitionCity(name)){cities.add(name);i+=count-1;break;}
      }
      continue;
    }
    for(let i=0;i<word.length;i++)for(let n=Math.min(9,word.length-i);n>=2;n--){
      const city=word.slice(i,i+n);
      if(isKnownCompetitionCity(city)){cities.add(city);i+=n-1;break;}
    }
  }
  return [...cities];
}

// Eligibility and past attendance are filters. A proposal to enter a
// future event is an intent, not evidence of a prior registration.
function restrictsAttendance(text:string){
  return /我(?:已经?|曾经?|之前|过去|去年)?(?:参加|去|报)(?:了|过|的|名了|名过|名的)|参赛记录|过往|历史|previously attended|I (?:have )?(?:entered|attended|registered)/i.test(text);
}
export function recommendationRequest(text:string,prior?:QueryScope){
  if(restrictsAttendance(text)&&!/没(?:有)?(?:参加|去|报)过|从未|never/i.test(text))return false;
  if(text.length>200||/冠军|成绩|路线|车票|酒店|积分|复盘|判罚|选手|排名|历史|收货地址|赛事视频|比赛用|买什么|什么魔方|注意事项|装备|推荐.{0,5}魔方(?!比赛)/.test(text))return false;
  if(/比赛|赛事|参赛|competitions?|\bmeet\b/i.test(text)&&
    /推荐|去哪(?:儿|里)?(?:参加|参赛|比)|适合.{0,10}(?:参加|新手)|想报哪|报哪场|选哪场|recommend|where (?:can|should|could) I/i.test(text))return true;
  if(prior?.kind!=='home-events'||!prior.recommend||text.length>54)return false;
  const city=citiesIn(text)[0];
  if(!city)return false;
  const other=text.toLowerCase().replace(city.toLowerCase(),'').replace(/市|\s|[?？！。，,.!]/g,'');
  return /^(?:那|从|人在|我住在|我在|我住|改成|换成|换到|只看|就看|出发地是|whatabout|howabout|from|in)?(?:出发|附近|当地)?(?:的比赛|的赛事)?(?:呢|吧|可以吗)?$/i.test(other);

}

export function ownerRequest(question:string,prior?:QueryScope):OwnerDataRequest|'clarify'|'calendar'|undefined{
  const text=question.normalize('NFKC').trim();
  if((changes.test(text)&&!/(?:邮件通知|邮件提醒)(?:是)?打开了吗[?.。]?$/.test(text))||/\b[0-9]{4}[A-Z]{4}[0-9]{2}\b/i.test(text)||/他[的们]|她[的们]|别人|其他人|别人的|他人|their |someone else|\b(?:his|her)\b/i.test(text))return;
  if(!/我|本人|\bmy\b/i.test(text)&&/.+的个人(?:资料|信息)/.test(text))return;
  // Physical items can share a name with an account collection.
  // Require a complete pack-size calculation before declining the lookup.
  if(packagedCount(text))return;
  if(recommendationRequest(text,prior))return 'calendar';
  const count=/多少|几[个笔枚门条份名]|how many|\bcount\b/i.test(text);
  const mentions=roundEventMentions(text);
  const events=mentions.flatMap(m=>m.event?[m.event]:[]);
  if(prior?.kind==='owner-data'&&prior.view==='agenda'&&prior.period&&
    /^(?:共有|总共|一共)?(?:有)?(?:多少|几)(?:项|件|个|条)?[?.。]?$/.test(text))return {key:'agenda',period:prior.period,count:true};
  if(/(?:我|本人).{0,10}(?:机构|校区)|my (?:teaching )?organi[sz]ation/i.test(text)){
    if(/添加|注册|申请|绑定|移除|登录|入驻|退出|导出|余额|[0-9]|今年|本周|今天|上周|本月|未完成|已完成/.test(text))return;
    if(/运营概览|运营统计|运营概况|operations overview/i.test(text))return {key:'org-operations'};
    if(/机构看板|机构仪表盘|organization dashboard/i.test(text))return {key:'org-dashboard'};
    if(/周报|weekly reports/i.test(text))return {key:'org-reports',count};
    if(/审计记录|审计日志|audit (?:events|log)/i.test(text))return {key:'org-audit',count};
    const sections=([
      ['org-summary',/概览|概况|summary/i],['org-students',/学员|学生|students/i],
      ['org-groups',/班级|classes/i],['org-members',/成员|members/i],['org-campuses',/校区|campuses/i],
      ['org-sessions',/课次|课表|排课|sessions/i],['org-packages',/课包|packages/i],
      ['org-templates',/训练模板|templates/i],['org-assignments',/训练任务|assignments/i],
    ] as const).filter(([,r])=>r.test(text));
    if(sections.length===1)return {key:sections[0][0],count};
    if(!sections.length&&/教学机构|我的机构|my (?:teaching )?organi[sz]ation/i.test(text))return {key:'organizations',count};
    return;
  }
  if(/后台|管理端|管理员|讲师端|讲师后台|我教的|我的学员|admin|instructor|my students/i.test(text)){
    const instructor=/讲师端|讲师后台|我教的|我的学员|instructor portal|my students/i.test(text);
    for(const [key,[,,zh,en]] of Object.entries(platformCollections)){
      if(instructor!==key.startsWith('instructor-'))continue;
      const noun=zh.replace(/管理$/,'').replace(/^讲师(?=课程|学员)/,'');
      if(text.includes(noun)||text.toLowerCase().includes(en.toLowerCase().replace(/ management$|^instructor (?=courses|students)/g,''))){
        if(/明细|详情|筛选|最近|本月|今年|上周|今天|昨日|待审|未支付|已支付|收入|金额/.test(text))return;
        return {key:key as OwnerDataKey,count:count||key==='admin-logs'||key==='admin-invites'};
      }
    }
    return;
  }
  if(personal.test(text)){
    if(/邮件通知|邮件提醒|email notifications?/i.test(text)&&!/开通|开启一下|帮我关|退订|取消|订阅|打开(?!了吗)|关掉|启用|disable|enable\b/i.test(text))
      return {key:'my-email-pref'};
    if(/公式(?:的)?(?:复习进度|复习统计|记忆进度|记忆强度)|到期(?:要|需要|待)?复习的公式|公式.{0,5}到期|algorithm (?:review|memory) (?:progress|stats)|algorithms? (?:are )?due for review/i.test(text)
        &&!events.length&&!/OLL|PLL|F2L|上周|昨天|本月|今年|本周|明天|预测|近[0-9]|last (?:week|month)|tomorrow/i.test(text))return {key:'srs'};
    if(/日历(?:的)?导入(?:记录|历史|批次)|calendar imports/i.test(text)&&!/撤销|本月|上月|今天|昨天|上周|本周/.test(text))
      return {key:'my-imports',count};
    if(/领养的桌宠|桌宠(?:等级|有多少|列表|有哪些)|adopted pets/i.test(text)&&!/升级|还差|喂食|哪只最高/.test(text))
      return {key:'my-pets',count:count&&!/等级|经验|level/i.test(text)};
  }
  const meetings=prior?.kind==='owner-data'&&['my-meetings','my-past-meetings'].includes(prior.view);
  if((personal.test(text)&&/视频会议|线上会议|video meetings?/i.test(text))||
    (meetings&&/^(?:那|换成)?(?:过去|未来|之前|接下来)(?:30天)?(?:呢)?[?.。]?$/.test(text))){
    if(/链接|会议号|主持|创建|安排一个|预约一个|今年|本月|上月|下月|今天|明天|昨天|本周|这周|下周|上周|\d{4}|\d+月|(?<!\d)(?!30天)\d+天|today|tomorrow|week|month/i.test(text))return;
    return {key:/过去|之前|以前|past|previous/i.test(text)?'my-past-meetings':'my-meetings',count};
  }
  if((personal.test(text)&&/日程|个人日历|我的日历|my (?:agenda|calendar|schedule)/i.test(text))||
    (prior?.kind==='owner-data'&&prior.view==='agenda'&&/^(?:那|换成)?(?:明天|后天|今天|下周|本月|下个月|这周|上周|本周|下周末|tomorrow|today)(?:呢)?[?.。]?$/i.test(text))){
    if(/安排一个|新建|添加|导入|导出|提醒|同步|共享|取消|比赛/.test(text))return;
    const {periods}=resolveAssistantTime(text,new Date());
    return {key:'agenda',period:periods.length===1&&periods[0].unit!=='year'?periods[0].phrase:undefined,count};
  }
  if(prior?.kind==='owner-data'&&Object.hasOwn(ownerDataViews,prior.view)){
    if(prior.view==='profile'&&/^(?:那|再看|还有)?(?:城市|省份|地区|国家|生日|出生日期|姓名|性别|所在地)(?:呢)?[?.。]?$/i.test(text))
      return ownerRequest('我的个人资料'+text);
    if(prior.view==='shipping-addresses'&&/^(?:那|只看)?(?:默认|全部|城市)(?:的)?(?:呢)?[?.。]?$/.test(text))
      return ownerRequest('我的收货地址'+text);
    if((prior.view==='pb'||prior.view==='timer')&&events.length&&text.length<16&&/^(?:那|换成|再看|只看)|呢[?.。]?$/.test(text)
      &&!/比赛|公式|判罚|冠军|训练|复盘|纪录|排名|举例/.test(text))return {key:prior.view,events};
    if(/^(?:一共|总共|共有|那有)?(?:有)?多少(?:个|条|笔|门|名|枚|场)?[?.。]?$|^how many\??$/i.test(text)&&
      !['profile','membership','timer','marks','srs','drive','agenda','unread','my-email-pref','recent-notices','feedback-unread'].includes(prior.view))
      return {key:prior.view as OwnerDataKey,count:true,events:prior.events};
  }
  if((cityEvents.test(text)&&/比赛|赛事|competitions?/i.test(text)) ||
    (prior?.kind==='home-events'&&(!!events.length&&text.length<18&&/^(?:那|再看|改成|换成|只看)|呢[?.。]?$/.test(text)&&!/训练|公式|成绩|排名|纪录|选手|判罚/.test(text)||/^(?:那|再|改成|换成)?(?:下个月|本月|这个月|下月|下周|本周|明年|这个周末|下周末|next month|this month)(?:呢)?[?.。]?$/i.test(text))))return 'calendar';
  // Recognize first-person counters in either word order without relaxing
  // the ownership gate for arbitrary records, filters or write requests.
  const counter=text.replace(/\s/g,'').match(/^(?:请|请问|查一下|看看)?(?:我|本人)(?:的)?(?:现在|目前)?(?:还剩|还有|有|尚有|共有)?(?:(?:多少条?|几条)未读的?(通知|反馈)|(通知|反馈)(?:还有|有|还剩)?(?:几条|多少条?)(?:未读|没看|没有读))(?:呢|吗)?[?.。]?$/);
  if(counter)return {key:(counter[1]??counter[2])==='通知'?'unread':'feedback-unread',count:true};
  if(!personal.test(text)&&! /^(?:查看|请查看|查一下)?(?:默认|全部)?(?:收货|寄送|配送)地址[?.。]?$|^(?:本机|本地|这台设备)|^(?:local|this device.s) timer/i.test(text))return;
  if(shipping.test(text))return {key:'shipping-addresses',selection:/默认|default/i.test(text)?'default':'all',
    cityOnly:/城市|哪座市|city/i.test(text),count};
  if(/(?:本机|本地|这台设备).{0,10}计时器|(?:local|this device.s) timer/i.test(text))
    return {key:'timer',events:roundEventMentions(text).flatMap(m=>m.event?[m.event]:[])};
  if(!personal.test(text))return;

  for(const [key,pattern] of collections)if(pattern.test(text)&&
    !((key.startsWith('my-')||key==='recent-notices')&&(/最近[0-9一二三四五六七八九十]+|今年|本月|今天|本周|上周|昨天|本年|已读|未读|最多|筛选|内容包含|搜索/.test(text)||key==='recent-notices'&&count))&&
    !(key!=='my-recons'&&/复盘/.test(text))&&
    !/训练|推荐|分析|课程进度|学到|剩余课时|复习|课程表|讲师|管理员|给我买|排名|物流|发货|一共花|消费|金额|invoice|spent|amount/i.test(text))return {key,count,...(key==='pb'?{events:roundEventMentions(text).flatMap(m=>m.event?[m.event]:[])}:{})};
  const profile=/个人(?:资料|信息)|账号(?:资料|信息)|账户(?:资料|信息)|资料(?:页|里|中)|我填(?:写)?的|profile/i.test(text);
  if(!profile&&/我的地址|我(?:填的|保存的|的)住址|my address/i.test(text))return 'clarify';
  if(!profile&&!/^(?:请问|查看|查一下|告诉我)?我(?:的)?(?:生日|出生日期|性别|真实姓名|所在城市|所在省份|所在地|所在的城市)(?:是(?:什么|哪[里个座天]|多少)?|在哪|吗)?[?.。]?$|^what(?: is|'s) my (?:birth date|birthday|gender|city)\??$/i.test(text))return;
  if(/比赛|赛事|成绩|天气|附近|排名|定位|现在在哪|当前在哪|\b(?:weather|results?|gps|location now)\b/i.test(text))return;
  const fields:NonNullable<OwnerDataRequest['fields']>=[];
  if(/国家|国籍|country|nationality/i.test(text))fields.push('countryIso2');
  if(/省|地区|region|province/i.test(text))fields.push('regionCode');
  if(/市|city|town/i.test(text))fields.push('cityName');
  if(/出生|生日|birth/i.test(text))fields.push('birthDate');
  if(/性别|gender/i.test(text))fields.push('gender');
  if(/姓名|名字|full name/i.test(text))fields.push('fullName');
  if(/地址|所在地|住址|location|address/i.test(text))fields.push('regionCode','cityName');
  if(!fields.length&&!/^(?:查看|显示|查一下|看看|展示)?(?:我的)?个人(?:资料|信息)(?:有哪些|是什么|都有啥)?[?.。]?$|^(?:show )?my profile\??$/i.test(text))return;
  return {key:'profile',fields:fields.length?[...new Set(fields)]:['fullName','countryIso2','regionCode','cityName','birthDate','gender']};
}

export async function ownerDataAnswer(q:string,lang:'zh'|'en',uid:number|undefined,prior:QueryScope|undefined,
  read:JsonReader,zone:string,signal:AbortSignal,profile=getAccountBasicProfile):Promise<{result:AssistantAnswer;scope?:QueryScope}|undefined>{
  const request=ownerRequest(q,prior);
  if(!request)return;
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  const message=(answer:string)=>({result:{answer,sources:[]}});
  if(!uid&&request!=='calendar')return message(t('请登录后查看自己的数据。','Sign in to view your own data.'));
  if(request==='clarify')return {result:{answer:t('你想查看哪个地址？','Which address do you mean?'),sources:[],
    clarificationOptions:[t('个人资料里的所在地','Location in my profile'),t('我的默认收货地址','My default shipping address'),t('我的全部收货地址','All my shipping addresses')].map(reply=>({label:reply,reply}))}};
  if(request!=='calendar'){
    if(request.key==='agenda'&&!request.period)return {result:{answer:t('要查哪段时间的个人日程？','Which dates should I check in your calendar?'),sources:[],
      clarificationOptions:[t('今天','Today'),t('明天','Tomorrow'),t('本周','This week'),t('下周','Next week')].map(label=>({label,reply:t('我的日程','My calendar ')+label}))}};
    const [,href,zh,en]=ownerDataViews[request.key];
    // Only the descriptor is persisted. Neither the model nor monitoring, sharing
    // and export receive the data returned by the authenticated page.
    return {scope:{kind:'owner-data',view:request.key,period:request.period,events:request.events},result:{answer:t(zh,en),ownerView:request,sources:[{id:'owner:'+request.key,href,title:t('原页','Source page'),read:false}]}};
  }
  const saved=prior?.kind==='home-events'?prior:undefined;
  const recommend=recommendationRequest(q,prior)||!!saved?.recommend;
  const places=recommend ? citiesIn(q) : [];
  const explicit=places.length===1?places[0]:undefined;
  const chosen=explicit??(/我的城市|我所在|我附近|资料|my city|near me/i.test(q)?undefined:saved?.city);
  const mentions=roundEventMentions(q);
  const requiredEvents=mentions.length?mentions.flatMap(m=>m.event?[m.event]:[]):/所有项目|不限项目/.test(q)?[]:saved?.events??[];
  const attendance=recommend?restrictsAttendance(q)&&!/没(?:有)?(?:参加|去|报)过|从未|never/i.test(q):/我参加|我报|我去过|过去/.test(q);
  if(mentions.some(m=>!m.event)||attendance||/报名|公里|km\b|注册|registration|registered|距离|或者|任一|排除/i.test(q)){
    const scope:QueryScope|undefined=recommend&&!attendance?
      {kind:'home-events',recommend:true,city:chosen,events:requiredEvents,from:saved?.from,to:saved?.to}:undefined;
    return {scope,result:{answer:t('可以按资料中的城市查赛程。还需要限定哪些项目、报名状态或距离？','I can filter by profile city. Which event, registration status or distance should I use?'),sources:[],
      clarificationOptions:[{label:t('只看同城赛程','City schedule only'),reply:t('我所在城市接下来有哪些比赛','Upcoming competitions in my city')}]}};
  }
  const {today,periods}=resolveAssistantTime(q,new Date(),zone);
  if(periods.length>1)return message(t('请指定一个比赛时间范围。','Please specify one time range.'));
  try{
    const period=periods[0];
    const keepDate=!period&&!/接下来|未来|不限日期|upcoming/i.test(q);
    const from=period?.start??(keepDate?saved?.from:undefined),to=period?.end??(keepDate?saved?.to:undefined);
    const scope:QueryScope={kind:'home-events',events:requiredEvents,from,to,...(recommend?{recommend:true,city:chosen}:{})};
    if(places.length>1)return {scope,result:{answer:t('从哪个城市出发？','Which city are you starting from?'),sources:[],
      clarificationOptions:places.slice(0,5).map(label=>({label,reply:label}))}};
    if(!uid&&!recommend)return message(t('请登录后查看自己的数据。','Sign in to view your own data.'));
    const current=chosen?{countryIso2:null,cityName:chosen,regionCode:null}:uid?await profile(uid):null;
    signal.throwIfAborted();
    if(recommend && !current?.cityName && !/^(?:CN-)?(BJ|SH|TJ|CQ)$/.test(current?.regionCode??'')){
      return {scope,result:{answer:t('你准备从哪个城市出发？可以直接输入城市名。','Which city will you travel from? Type the city name.'),sources:[],
        clarificationOptions:[t('北京','Beijing'),t('上海','Shanghai'),t('广州','Guangzhou')].map(label=>({label,reply:label}))}};
    }
    if(!current)return message(t('未能读取个人资料。','Profile unavailable.'));
    const municipalities:Record<string,string>={BJ:'Beijing',SH:'Shanghai',TJ:'Tianjin',CQ:'Chongqing'};
    const region=current.regionCode?.replace(/^CN-/,'');
    const city=current.countryIso2==='CN'&&region&&Object.hasOwn(municipalities,region)
      ? municipalities[region] : current.cityName;
    if(!city)return message(t('个人资料中还没有城市，请填写城市或直接告诉我城市名。','No city is saved. Enter a city or update your profile.'));
    const qualifier=accountCityQualifier(current.countryIso2,current.regionCode,city);
    if(qualifier===null)return message(t('有多个同名城市，请补充省份。','Several cities share this name. Please specify the province.'));
    const result=await runDataTool({tool:'competitions',query:'',country:current.countryIso2??'',city,requiredEvents,
      upcoming:true,preferRegistrationWindow:recommend,limit:recommend?3:20,from,to},lang,read,undefined,today,zone,false,qualifier);
    const data=result.evidence as {total:number;unknownEvents?:number;ambiguousCities?:number};
    if(!Number.isSafeInteger(data?.total))throw Error('Missing competition total');
    // Do not pass the profile to model evidence or store it in the task state.
    const filters=requiredEvents.map(id=>(lang==='zh'?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[id]).join(', ');
    const missing=data.unknownEvents?t('另有 '+data.unknownEvents+' 场尚未公布项目，未计入。',' Events unavailable for '+data.unknownEvents+' other competitions.'):'';
    const unclear=data.ambiguousCities?t('另有 '+data.ambiguousCities+' 场同名城市的比赛无法确认省份，未计入。',' Excluded '+data.ambiguousCities+' ambiguous locations.'):'';
    if(recommend){
      const basis=chosen?t('按指定城市','Using your selected city'):t('按资料中的城市','Using your profile city');
      const answer=data.total ? t(basis+'推荐，优先列出仍在报名期的比赛。请在赛事页核实项目、名额和截止时间。',basis+', prioritizing open registration windows. Verify events, availability and deadlines on the competition page.')
        :t(basis+'没有找到符合条件的近期赛事。可以换个城市或时间。',basis+', no upcoming meet matched. Try another city or date.');
      return {scope,result:{answer:answer+missing+unclear,sources:result.sources.map(({statistics:_,...s})=>s),artifacts:data.total?result.artifacts:[]}};
    }
    return {scope,result:{answer:t('按个人资料中的城市匹配'+filters+'赛程，共 '+data.total+' 场。','Scheduled competitions in your profile city ('+(filters||'all events')+'): '+data.total+'.')+missing+unclear,
      sources:result.sources.map(({statistics:_,...source})=>source),artifacts:result.artifacts}};
  }catch{
    signal.throwIfAborted();
    return message(t('暂时无法读取资料或赛事目录，请稍后重试。','Profile or schedule unavailable. Please retry.'));
  }
}
