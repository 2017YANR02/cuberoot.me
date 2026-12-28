import {displayOllName} from './alg_case_display';
import {formatReconSingle} from './recon-utils';
import type {ResourcePlan} from '@cuberoot/shared/site-assistant';
import {EVENT_DISPLAY_EN,EVENT_DISPLAY_ZH} from '@cuberoot/shared/wca-events';
import {formatCompDateTime} from './wca-date';
import type {Snapshot} from './assistant-resource-reader';
import {resourceFields} from './assistant-resource-fields';
import {formatWcaResult} from './wca-format-result';

type Translate=(zh:string,en:string)=>string;

// Decode only trainer dictionary keys quoted by projectResource.
function trainerLabel(path:string){
  const slot=path.slice(0,path.lastIndexOf('.'));
  const bracket=slot.indexOf('[');
  if(bracket<0)return slot.slice(slot.indexOf('.')+1);
  const key:string=JSON.parse(slot.slice(bracket+1,-1));
  const divider=key.indexOf('|');
  if(divider<0)return key;
  const group=key.slice(0,divider),name=key.slice(divider+1);
  if(group.toUpperCase()==='OLL')return 'OLL '+displayOllName(name);
  return group&&!name.startsWith(group+' ')?group+' '+name:name;
}

// Work exclusively from the approved cells. Keep array coordinates intact so
// redaction of one entry can never move its neighbours into another record.
export function resourceSummary(path:string,snapshot:Snapshot,t:Translate,now=Date.now(),detail?:string,valueOnly=false){
  const values=new Map(snapshot.cells.map(c=>[c.path,c.value]));
  const date=(value:string)=>value?formatCompDateTime(value,Intl.DateTimeFormat().resolvedOptions().timeZone):'';
  const text=(key:string)=>String(values.get(key)??'');
  const labels:Record<string,string>={
    requested:t('等待平台审核','Awaiting platform review'),pending:t('处理中','Pending'),
    succeeded:t('已成功','Succeeded'),issued:t('已签发','Issued'),revoked:t('已撤销','Revoked'),
    mastered:t('已掌握','Mastered'),learning:t('学习中','Learning'),active:t('有效','Active'),
    public:t('已公开','Public'),published:t('已发布','Published'),confirmed:t('已确认','Confirmed'),
    denied:t('已拒绝','Denied'),granted:t('已允许','Granted'),friends:t('已是好友','Friends'),
    draft:t('草稿','Draft'),in_progress:t('进行中','In progress'),finished:t('已结束','Finished'),
    expired:t('已过期','Expired'),approved:t('已通过','Approved'),
  };
  const status=(v:string)=>Object.hasOwn(labels,v)?labels[v]:v;
  const eventLabel=(id:string)=>Object.hasOwn(EVENT_DISPLAY_ZH,id)?t(EVENT_DISPLAY_ZH[id],EVENT_DISPLAY_EN[id]):id;
  const rows:string[][]=[];
  // Select by business meaning before localization. A missing requested value
  // must not be disguised by a neighbouring identifier or an unrelated score.
  let incomplete=false;
  function fields(record:Record<string,string>,identity:string[]=[]){
    if(!detail||detail==='未完成任务'&&path==='/v1/platform/me/lesson-tasks'||detail.startsWith('冠军')||detail==='全部'||detail==='任务要求'){rows.push(Object.values(record));return;}
    const field=Object.keys(record).find(key=>key.split('|').some(alias=>detail.includes(alias)));
    if(!field||!record[field]||identity.some(v=>!v)){incomplete=true;return;}
    rows.push(valueOnly?[record[field]]:[...identity,record[field]]);
  }
  function each(prefix:string,fn:(get:(name:string)=>string,raw:(name:string)=>unknown)=>void){
    const seen=new Set<string>();
    for(const key of values.keys()){
      const base=key.match(/^\w*\[\d+\]\./)?.[0];
      if(!base||!base.startsWith(prefix+'[')||seen.has(base))continue;
      seen.add(base);
      fn(k=>text(base+k),k=>values.get(base+k));
    }
  }
  function task(get:(key:string)=>string){
    if(detail==='未完成任务'){
      const done=get('completed');
      if(done!=='true' && done!=='false')incomplete=true;
      if(done!=='false')return;
    }
    const max=get('timerTask.maxMs'),goal=get('timerTask.targetCount');
    const index=get('taskIndex'),count=Number(get('taskCount'));
    const suffix=count>1&&index?' ('+(Number(index)+1)+'/'+count+')':'';
    const title=localized(get,'title')+suffix;
    fields({
      course:localized(get,'courseTitle'),title,
      '目标|需要':goal&&t('目标次数 ','Target ')+goal,
      限时:max&&t('限时 ','Time limit ')+Number(max)/1000+t(' 秒',' s'),
      '达标|合格':get('qualifiedCount')&&t('达标次数 ','Qualified attempts ')+get('qualifiedCount'),
      尝试:get('attemptCount')&&t('尝试次数 ','Attempts ')+get('attemptCount'),
      完成:get('completed')==='true'?t('已完成','Completed'):get('completed')==='false'?t('未完成','Incomplete'):'',
    },[title]);
  }
  const localized=(get:(k:string)=>string,key:string)=>{
    const zh=get(key+'Zh'),en=get(key+'En');
    return t(zh||en,en||zh)||get(key);
  };
  const money=(amount:string,code:string)=>/^\d{1,15}$/.test(amount)&&/^[A-Z]{3}$/.test(code)?
    new Intl.NumberFormat(undefined,{style:'currency',currency:code}).format(Number(amount)/100)+' '+code:'';
  switch(path){
    case '/v1/wca/world-bests': {
      // Each format belongs to a specific event in a specific category.
      // Never zip independently filtered name, time and holder columns.
      const seen=new Set<string>();
      for(const key of values.keys()){
        const row=/^((tabs\[\d+\]\.categories\[\d+\]\.events\[\d+\])\.records\[\d+\])\./.exec(key);
        if(!row||seen.has(row[1]))continue;
        seen.add(row[1]);
        const get=(field:string)=>text(row[1]+'.'+field);
        const event=text(row[2]+'.name')||text(row[2]+'.id');
        if(!event||!get('result')){incomplete=true;continue;}
        rows.push(['UWR',event,get('format'),get('result'),get('cuber'),get('country')||get('iso2'),get('date')].filter(Boolean));
      }
      break;
    }
    case '/v1/competition-info/:slug':
      rows.push([text('info.name'),text('info.city'),text('info.start_date'),
        text('info.start_date')!==text('info.end_date')?text('info.end_date'):'',text('info.venue_address')]);
      break;
    case '/v1/recon/list-persons':
      each('',get=>rows.push([get('person'),get('person_country')]));
      break;
    case '/v1/recon/user-stats':
      if(text('reconCount'))rows.push([t('复盘数','Reconstructions'),text('reconCount')]);
      if(text('addedCount'))rows.push([t('收录数','Added'),text('addedCount')]);
      break;
    case '/v1/platform/orders/:id':
      rows.push([text('orderNumber'),status(text('status')),money(text('totalAmountMinor'),text('currency'))]);
      break;
    case '/v1/platform/competitions/:id/registrations':
      each('registrations',get=>rows.push([get('displayName'),eventLabel(get('project')),status(get('status'))]));
      break;
    case '/v1/platform/competitions/:id/brackets':
      each('matches',get=>rows.push([eventLabel(get('project')),get('side')==='winners'?t('胜者组','Winners'):get('side')==='losers'?t('败者组','Losers'):get('side'),t('轮次 ','Round ')+get('round'),
        '#'+get('number'),status(get('status'))]));
      break;
    case '/v1/platform/competitions/matches/:id':
      rows.push([eventLabel(text('project')),text('bracketSide'),text('bracketRound'),text('bracketNumber'),status(text('status'))]);
      break;
    case '/v1/platform/instructor/dashboard':
      rows.push([t('课程数','Courses'),text('courseCount'),t('学员数','Students'),text('studentCount'),
        money(text('availableMinor'),text('availableCurrency'))]);
      break;
    case '/v1/platform/instructor/earnings':
      if(text('total'))rows.push([t('收入明细条数','Earning entries'),text('total')]);
      break;
    case '/v1/platform/instructor/payouts':
      if(text('availableMinor'))rows.push([t('可提现余额（最小货币单位）','Available balance in minor units'),text('availableMinor')]);
      break;
    case '/v1/platform/membership-plans':
      each('items',get=>rows.push([localized(get,'name'),money(get('amountMinor'),get('currency'))]));
      break;
    case '/v1/platform/entitlements':
      each('items',get=>rows.push([localized(get,'title'),status(get('status')),date(get('validFrom')),date(get('validUntil'))]));
      break;
    case '/v1/platform/me/learning-stage':
      if(values.get('stage')===null&&values.get('assessment')===null){
        rows.push([t('尚未评估学习阶段。','The learning stage has not yet been assessed.')]);
        break;
      }
      rows.push([text('stage'),text('assessment.ao5Ms')&&'Ao5 '+Number(text('assessment.ao5Ms'))/1000+t(' 秒',' s')]);
      break;
    case '/v1/platform/organizer-applications/me':
      each('applications',get=>rows.push([get('name'),status(get('status'))]));
      break;
    case '/v1/platform/competitions/me/supervised':
      each('competitions',get=>rows.push([localized(get,'title'),status(get('status')),date(get('startsAt'))]));
      break;
    case '/v1/news/discoveries':
    case '/v1/news/speedsolving':
      each('items',get=>rows.push([get('title'),get('summary'),get('publishedAt')]));
      break;
    case '/v1/membership/benefits':
      each('items',get=>{if(get('enabled')==='true')rows.push([t(get('zh'),get('en'))]);});
      break;
    case '/v1/teachers':
    case '/v1/teachers/mine':
      each('entries',get=>rows.push([localized(get,'name'),localized(get,'location')]));
      break;
    case '/v1/teachers/scripts/mine':
      each('scripts',get=>rows.push([localized(get,'title'),localized(get,'summary')]));
      break;
    case '/v1/teaching/trial':
      each('',get=>rows.push([localized(get,'title'),localized(get,'outcome'),get('minutes')&&get('minutes')+t(' 分钟',' min')]));
      break;
    case '/v1/teaching/me/learning-contexts':
      each('learningContexts',get=>rows.push([get('organization.name'),get('student.name')]));
      break;
    case '/v1/creator-gallery/captions':
      each('captions',get=>rows.push([localized(get,'caption')]));
      break;
    case '/v1/workspace/contract-drafts':
      each('drafts',get=>rows.push([get('title'),get('name'),get('version')&&t('版本 ','Version ')+get('version')]));
      break;
    case '/v1/workspace/team-rooms':
      each('rooms',get=>rows.push([get('title')]));
      break;
    case '/v1/workspace/my-overview':
      for(const [key,label] of [['range',t('统计天数','Days in range')],['reports.daysInRange',t('提交日报天数','Days reported')],
        ['reports.totalHours',t('工作小时数','Work hours')],['git.totalInRange',t('提交次数','Commits')],['collaboration.todayGoal.body',t('今日目标',"Today's goal")]]){
        if(text(key))rows.push([label,text(key)]);
      }
      break;
    case '/v1/workspace/reports':
      each('reports',get=>rows.push([get('workDate'),get('name'),get('progress'),get('next')]));
      if(!rows.length&&!snapshot.excluded&&values.get('hasMore')===false)rows.push([t('当前没有可见的工作报告。','No work reports are visible.')]);
      break;
    case '/v1/calendar/bootstrap':
      each('calendars',get=>rows.push([get('name'),get('tz')]));
      break;
    case '/v1/music/tracks':
      each('tracks',get=>rows.push([get('title'),get('artist'),get('album')]));
      break;
    case '/v1/sponsors':
      each('',get=>rows.push([get('name'),get('amount'),get('currency')]));
      break;
    case '/v1/alg/preferred-algs/:puzzle/:set':
      for(const [key,value] of values){
        if(!key.startsWith('items[')||!key.endsWith(']'))continue;
        const slot=String(JSON.parse(key.slice(6,-1))).replace('|',' ').replace(/::(\d+)$/, ' #$1').trim();
        rows.push([slot,value===true?t('已设置首选公式','Preferred algorithm set'):String(value)]);
      }
      if(!rows.length&&!snapshot.excluded&&values.has('updatedAt'))rows.push([t('还没有设置首选公式。','No preferred algorithms set.')]);
      break;
    case '/v1/sim-masks/layout':{
      const counts=new Map<string,number>();
      for(const key of values.keys()){
        const index=key.match(/^(\[\d+\])\.groups\[\d+\]\.id$/)?.[1];
        if(index)counts.set(index,(counts.get(index)??0)+1);
      }
      for(const [index,count] of counts){
        const size=text(index+'.cubeSize');
        if(size)rows.push([size+'x'+size,String(count)+t(' 个分组',' groups')]);
      }
      break;
    }
    case '/v1/sim-masks':
      each('',get=>rows.push([localized(get,'label'),get('cubeSize')]));
      break;
    case '/v1/competitions/weekly/meta':
      rows.push([text('current.weekKey'),date(text('current.startsAt')),date(text('current.endsAt')),status(text('current.status'))]);
      break;
    case '/v1/notifications/competitions':
    case '/v1/notifications/records':
      for(const [key,label] of Object.entries({announcements:t('新比赛','New competitions'),systemPush:t('系统通知','Push notifications'),
        countryRegistration:t('本国报名','Domestic registration'),worldTop10:t('世界前十','World top ten'),homeRecords:t('本国纪录','National records')})){
        const value=values.get('preferences.'+key);
        if(typeof value==='boolean')rows.push([label,value?t('已开启','On'):t('已关闭','Off')]);
      }
      break;

    case '/v1/platform/me/checkins':
      for(const [k,label] of Object.entries({current:t('连续签到','Current streak'),longest:t('最长连续签到','Longest streak'),
        total:t('累计签到','Days checked in'),balance:t('积分余额','Point balance'),checkedToday:t('今天','Today')})){
        if(values.has(k)&&(k==='checkedToday'?typeof values.get(k)==='boolean':typeof values.get(k)==='number'))rows.push([label,k==='checkedToday'?(values.get(k)===true?t('已签到','Checked in'):t('未签到','Not checked in')):
          text(k)+(k==='balance'?'':t(' 天',' days'))]);
      }
      break;
    case '/v1/platform/learning/lessons/:lessonId/timer-task':
      if(values.has('lessonId'))task(text);
      else each('items',task);
      break;
    case '/v1/platform/me/privacy/consents':
      each('items',get=>{
        const purpose=get('purpose')==='analytics'?t('数据分析','Analytics'):get('purpose');
        fields({用途:purpose,状态:status(get('status')),版本:get('policyVersion')&&t('政策版本 ','Policy version ')+get('policyVersion')},
          detail?.includes('用途')?[]:[purpose]);
      });
      break;
    case '/v1/membership/gallery':
      each('photos',get=>rows.push([get('memberName')]));
      break;
    case '/v1/membership/gallery/mine':{
      const counts=new Map<string,number>();
      each('photos',get=>counts.set(get('status'),(counts.get(get('status'))??0)+1));
      const wanted=detail?.startsWith('已公开')?'public':detail?.startsWith('待审核')?'pending':undefined;
      if(wanted&&snapshot.excluded===0&&!counts.has(wanted))counts.set(wanted,0);
      for(const [key,n] of counts)if(!wanted||wanted===key)rows.push([key==='pending'?t('待审核','Pending review'):status(key),String(n)+t(' 张',' photos')]);
      break;
    }
    case '/v1/sponsor-claims/mine':
      each('',get=>fields({name:get('sponsor.name'),金额:get('sponsor.amount'),币种:get('sponsor.currency'),状态:status(get('status'))},
        [get('sponsor.name')]));
      break;
    case '/v1/friends/search':
    case '/v1/calendar/people':
    case '/v1/documents/people':
      each(path==='/v1/friends/search'?'users':'people',get=>rows.push([get('name'),status(get('relationship'))]));
      break;
    case '/v1/chat/stickers':{
      let count=0;
      each('',()=>count++);
      rows.push([t('已收藏','Saved'),String(count)+t(' 个表情',' stickers')]);
      break;
    }
    case '/v1/platform/teachers/:id/courses':
      each('items',get=>fields({'名称|课名':localized(get,'title'),状态:status(get('status')),
        '价格|原价':money(get('baseAmountMinor'),get('currency'))},detail&&/名称|课名/.test(detail)?[]:[localized(get,'title')]));
      break;
    case '/v1/group-awards/competitions/:id':
      each('rows',get=>{
        // WCA groups use eventId and place. Some older snapshots used event and rank.
        const group=get('group.type'),age=get('group.age');
        const category=group==='age'&&age?(get('group.under')==='true'?'U':'O')+age:
          group==='female'?t('女子组','Female'):group==='newcomer'?t('新人组','Newcomer'):'';
        const place=get('place')||get('rank');
        const name=get('name'),project=eventLabel(get('eventId')||get('event'));
        const rank=place&&t('排名 ','Rank ')+place;
        const provisional=get('provisional')==='true'?t('暂定','Provisional'):'';
        if(!detail || detail==='获奖名单'||detail==='全部')rows.push([name,project,category,rank,provisional]);
        else {
          const value=detail==='项目'?project:detail==='获奖者'?name:/^(?:名次|排名)$/.test(detail)?rank:'';
          if(!value){incomplete=true;return;}
          const identify=detail==='获奖者' || detail==='项目' ? [] : [name,project,category];
          rows.push(valueOnly?[value,provisional]:[...identify,value,provisional]);
        }
      });
      break;
    case '/v1/alg/:puzzle/:set/submissions':
      each('',get=>rows.push([get('caseName'),get('alg'),get('authorName')]));
      break;
    case '/v1/alg/srs/:puzzle/:set':
      for(const [key,value] of values){
        if(!key.startsWith('recs')||!key.endsWith('.iv')||typeof value!=='number')continue;
        const record=[trainerLabel(key),t('复习间隔 ','Review interval ')+value+t(' 天',' days')];
        const due=values.get(key.slice(0,-2)+'d');
        if(typeof due==='number'){
          // Match the progress page's rounded day offset, including overdue cards.
          const days=Math.round((due-now)/86_400_000);
          record.push(days<0?t(`逾期 ${-days} 天`,`${-days}d overdue`):
            days===0?t('今天','Today'):days===1?t('明天','Tomorrow'):t(`${days} 天后`,`in ${days}d`));
        }
        rows.push(record);
      }
      break;
    case '/v1/recon/history':{
      const changes=new Map<string,Set<string>>();
      for(const key of values.keys()){
        const field=key.match(/^(\[\d+\]\.)(?:before|after)\.(\w+)$/);
        if(!field)continue;
        const keys=changes.get(field[1])??new Set<string>();
        keys.add(field[2]);
        changes.set(field[1],keys);
      }
      for(const [prefix,keys] of changes){
        for(const field of keys){
          const before=text(prefix+'before.'+field),after=text(prefix+'after.'+field);
          if(before!==after)rows.push([text(prefix+'editedBy'),field==='method'?t('解法','Method'):field,before||'—','→',after||'—']);
        }
      }
      break;
    }
    case '/v1/recon/method-cube-history':
      for(const [key,value] of values)if(/^(methods|cubes)\[\d+\]$/.test(key))
        rows.push([key.startsWith('methods')?t('解法','Method'):t('器材','Cube'),String(value)]);
      break;
    case '/v1/recon/pinned':
    case '/v1/recon/today':
    case '/v1/recon/person/:wcaId':
    case '/v1/recon/:id/same-scramble':
    case '/v1/recon/:id':{
      const solve=(get:(k:string)=>string)=>{
        const score=get('value'),event=get('event');
        fields({person:get('person'),competition:get('comp'),event,解法:get('method'),
          '成绩|用时':score&&formatReconSingle(event,score,null),'器材|魔方':get('cube'),
          打乱:get('scramble')&&t('打乱 ','Scramble ')+get('scramble'),
          还原:get('solution')&&t('还原 ','Solution ')+get('solution')});
      };
      if(path==='/v1/recon/:id')solve(text);else each('',solve);
      break;
    }

    case '/v1/platform/me/progress':
      each('items',(get,raw)=>{
        const n=raw('progressBps');
        if(typeof n!=='number'||n<0||n>10000)return;
        const localized=(key:string)=>{
          const zh=get(key+'Zh'),en=get(key+'En');
          return t(zh||en,en||zh);
        };
        const course=localized('courseTitle');
        const lesson=localized('title')||get('title')||t('课时进度','Lesson progress');
        // Saved progress does not grant access to a changed lesson revision.
        const resume=raw('canResume');
        const action=resume===true?(get('status')==='completed'?t('重新学习','Review lesson'):t('继续学习','Resume lesson')):
          resume===false?t('原课时不可直接续学','Original lesson cannot be resumed directly'):'';
        const percent=String(n/100)+'%';
        if(detail){
          const value=detail==='课程名称'?course:detail==='课时名称'?localized('title')||get('title'):
            detail==='学习进度'?percent:'';
          if(value)rows.push([value]);else incomplete=true;
        }else rows.push([course,lesson,percent,action].filter(Boolean));
      });
      break;
    case '/v1/platform/me/lesson-tasks':
      each('items',task);
      if(detail==='未完成任务' && !incomplete && !rows.length && !snapshot.excluded &&
         [...values.keys()].some(k=>/^items\[\d+\]\.completed$/.test(k)))
        rows.push([t('当前可见的任务均已完成。','All visible tasks are complete.')]);
      break;
    case '/v1/platform/orders/:id/refunds':
      each('items',get=>{
        const amount=get('amountMinor'),currency=get('currency');
        if(/^\d{1,15}$/.test(amount)&&/^[A-Z]{3}$/.test(currency)){
          const price=new Intl.NumberFormat(undefined,{style:'currency',currency}).format(Number(amount)/100);
          fields({type:t('退款','Refund'),金额:price,币种:currency,状态:status(get('status'))},[t('退款','Refund')]);
        }
      });
      break;
    case '/v1/platform/competitions/:id/results':
      each('results',(get,raw)=>{
        const score=(k:string,type:'average'|'single')=>{
          const n=raw(k);
          return typeof n==='number'?formatWcaResult(n,get('project'),type):'—';
        };
        if(detail?.startsWith('冠军')&&raw('rank')!==1&&raw('rank')!=='1')return;
        if(valueOnly && detail?.startsWith('冠军')){
          const champion=get('displayName');
          if(champion)rows.push([champion]);else incomplete=true;
          return;
        }
        const name=get('displayName'),project=detail===undefined?get('project'):eventLabel(get('project'));
        if(!name||!project){incomplete=true;return;}
        fields({name,项目:project,'排名|名次':get('rank')&&t('排名 ','Rank ')+get('rank'),
          平均:t('平均 ','Average ')+score('averageCentiseconds','average'),
          单次:t('单次 ','Single ')+score('bestCentiseconds','single')},detail==='项目'?[name]:[name,project]);
      });
      break;
    case '/v1/recon/wca-attempts':
      for(const [key,value] of values){
        const match=/^([a-z0-9]+)_([a-z0-9]+)\.a\[(\d+)\]$/i.exec(key);
        if(!match||typeof value!=='number')continue;
        const [,event,round,index]=match;
        rows.push([event,t('轮次 ','Round ')+round,'#'+(Number(index)+1),formatWcaResult(value,event,'single')]);
      }
      break;
    case '/v1/platform/me/certificates':
      each('items',get=>fields({名称:get('title'),'持有人|获证人':get('recipientName'),状态:status(get('status'))},
        detail?.includes('名称')?[]:[get('title')]));
      break;
    case '/v1/alg/sweep':
      for(const [key,value] of values){
        const part=/^(sets\[\d+\]\.)sweeps\[(".*")\]$/.exec(key);
        if(part&&(!detail?.startsWith('整套')||!JSON.parse(part[2])))rows.push([text(part[1]+'puzzle'),text(part[1]+'set').toUpperCase(),
          JSON.parse(part[2])||t('整套','Entire set'),String(value)+t(' 遍',' passes')]);
      }
      break;
    case '/v1/alg/marks/:puzzle/:set':
      for(const [key,value] of values)if(key.startsWith('marks')&&key.endsWith('.s')&&typeof value==='string')
        rows.push([trainerLabel(key),status(value)]);
      break;
    case '/v1/progress/:algSetId':
      each('data',(get,raw)=>{
        const ms=raw('time_ms');
        if(typeof ms==='number')rows.push([get('case_id'),String(ms/1000)+t(' 秒',' s'),
          raw('correct')===1?t('正确','Correct'):raw('correct')===0?t('错误','Incorrect'):'']);
      });
      break;
    case '/v1/membership/apple/me':
    case '/v1/membership/google/me':
      each('subscriptions',get=>{
        const product=get('product_id'),state=get('state')||get('status');
        const store=path.includes('/apple/')?'Apple':'Google Play';
        fields({store,周期:
          product.endsWith('.monthly')?t('月订阅','Monthly'):product.endsWith('.yearly')?t('年订阅','Yearly'):t('会员订阅','Membership'),
          状态:state==='1'||state==='SUBSCRIPTION_STATE_ACTIVE'?t('有效','Active'):status(state),
          续费:get('auto_renew')==='true'?t('自动续费已开启','Auto-renewal on'):get('auto_renew')==='false'?t('自动续费已关闭','Auto-renewal off'):'',
          到期:get('expires_at')&&t('到期时间 ','Expires ')+date(get('expires_at'))},[store]);
      });
      break;
    case '/v1/recon/comments':
      each('',get=>rows.push([get('authorName'),get('content')]));
      break;
    case '/v1/paint/drawings':
    case '/v1/workspace/share-pages':
    case '/v1/platform/competitions/me/entries':
      for(const prefix of ['','items','drawings','pages','entries'])
        each(prefix,get=>rows.push([get('title')||localized(get,'title'),status(get('status')),date(get('sessionStartsAt'))]));
      break;
  }
  return incomplete?[]:rows.filter(row=>row.some(Boolean));
}

/** Chat uses plain text only. Never fall back to serializing the response or
 * rendering internal identifiers when a summary cannot be produced. */
export function resourceReply(plan:ResourcePlan,
  snapshot:Snapshot,rows:string[][],t:Translate){
  const projection=plan.projection;
  if(projection){
    const missing=t('当前记录无法确认这项信息。','This detail is unavailable in the current records.');
    if(projection.kind==='column'){
      // Match only scalar cells already projected by the resource allowlist.
      // Avoid exposing opaque identifiers and links through the generic view.
      const name=projection.field.split('.').at(-1)!.replace(/(?:\[\])+$/,'');

      const schema=resourceFields[plan.path]?.split(' ')??[];
      // Resolve a short label against the entire schema. Looking only at the
      // current page could silently change the meaning on an empty page.
      const candidates=schema.filter(name=>name===projection.field||name.endsWith('.'+projection.field));
      // The membership page lists new purchases and renewals separately.
      const primary=plan.path==='/v1/membership/plans'?'plans[].'+projection.field:undefined;
      const field=schema.includes(projection.field)?projection.field:primary&&schema.includes(primary)?primary:
        candidates.length===1?candidates[0]:undefined;
      if(!field)return missing;
      const cells=snapshot.cells.filter(cell=>cell.field===field);
      if(!cells.length)return missing;
      const publicWcaId=(
        plan.path==='/v1/membership/members'&&field==='members[].wcaId' ||
        plan.path==='/v1/notifications/records'&&field==='ownWcaId' ||
        (plan.path==='/v1/article/me'||plan.path==='/v1/wiki/me')&&field==='wcaId'
      )&&cells.every(c=>c.value===null||typeof c.value==='string'&&/^\d{4}[A-Z]{4}\d{2}$/.test(c.value));
      const eventSlug=plan.path==='/v1/wca/world-bests'&&field==='tabs[].categories[].events[].id'&&
        cells.every(c=>typeof c.value==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.value)&&c.value.length<=160);
      if(!publicWcaId&&!eventSlug&&name!=='eventId'&&
          /(?:id|url|href|link|key|hash|code)$/i.test(name)&&!['paid','valid'].includes(name))return missing;
      rows=cells.map(({value})=>[value===null?t('空值','null'):value===''?t('空字符串','Empty string'):
        typeof value==='boolean'?(value?t('是','Yes'):t('否','No')):String(value)]);
    }else{
      if(plan.path!=='/v1/platform/me/certificates'||snapshot.certificateCount===undefined)return missing;
      const statuses=snapshot.cells.filter(c=>/^items\[\d+\]\.status$/.test(c.path));
      if(statuses.length!==snapshot.certificateCount||statuses.some(c=>c.value!=='issued'&&c.value!=='revoked'))return missing;
      const selected=statuses.filter(c=>!projection.status||c.value===projection.status);
      if(projection.count)return t('证书数量 ','Certificates: ')+selected.length;
      if(!selected.length)return t('没有符合条件的证书。','No certificates match these filters.');
      const keep=new Set(selected.map(c=>c.path.split('.')[0]));
      snapshot={...snapshot,cells:snapshot.cells.filter(c=>keep.has(c.path.split('.')[0]))};
      rows=resourceSummary(plan.path,snapshot,t,Date.now(),plan.detail,plan.valueOnly);
      if(rows.length!==selected.length)return missing;
    }
  }
  if(plan.focus){
    const value=snapshot.cells.find(c=>c.path===plan.focus)?.value;
    if(plan.focus==='checkedToday'&&typeof value==='boolean')return value?t('今天已签到。','Checked in today.'):t('今天还没签到。','Not checked in today.');
    if(plan.focus!=='checkedToday'&&typeof value==='number'&&Number.isSafeInteger(value)){
      const labels={current:t('当前连续签到','Current streak'),longest:t('最长连续签到','Longest streak'),
        total:t('累计签到','Total days checked in'),balance:t('积分余额','Point balance'),checkedToday:''};
      return labels[plan.focus]+' '+value+(plan.focus==='balance'?'':t(' 天',' days'));
    }
    return t('当前记录无法确认这项信息。','This detail is unavailable in the current records.');
  }
  if(!projection&&(plan.detail||plan.path==='/v1/platform/competitions/:id/results')){
    rows=resourceSummary(plan.path,snapshot,t,Date.now(),plan.detail??'',plan.valueOnly);
    if(!rows.length&&plan.detail==='冠军'&&snapshot.empty)
      return t('当前成绩中还没有第一名。','No first place is listed yet.');
    if(!rows.length&&!snapshot.empty)
      return t('当前记录无法确认这项信息。','This detail is unavailable in the current records.');
  }
  if(rows.length){
    const text=rows.slice(0,50).map(row=>row.filter(Boolean).join(t('，',', '))).join('\n');
    return rows.length>50?text+'\n'+t('这里只列出前 50 项。','Showing the first 50 entries.'):text;
  }
  if(snapshot.empty||!snapshot.cells.length&&!snapshot.excluded)return t('当前条件下没有可见的记录。','No visible records match these filters.');
  return t('请说明要查哪一项信息。','Which detail would you like to check?');
}
