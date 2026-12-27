import { collectionRows, isOrgKey, teachingRows } from './assistant-collections';
import { ownerDataViews, resolveAssistantTime, type OwnerDataRequest } from '@cuberoot/shared/site-assistant';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { pbRecordOptionLabel } from '@cuberoot/shared/pb';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import { fetchAccountBasicProfile } from './account-api';
import { fetchAccountRegions, profileCityLabel, profileRegionLabel } from './account-locations';
import { countryName } from './country-name';
import { loadPlatformResource, loadPlatformShippingAddresses, localizePlatformEntity, loadPlatformMemberships } from './platform-gateway';
import { commerceMoney, commerceText, orderDisplayLabels, orderDisplayState } from './platform-commerce-format';
import type { PlatformResourceResult } from './platform-types';

type Translate = (zh:string,en:string)=>string;
type Rows = string[][];
// No partial page may be used as the total. Abort if pages change during a read.
export async function collectOwnerPages(load:(page:number)=>Promise<PlatformResourceResult>,signal:AbortSignal){
  const rows:PlatformResourceResult['items']=[];
  const seen=new Set<string>();
  let total:number|undefined;
  for(let page=1;page<=100;page++){
    signal.throwIfAborted();
    const result=await load(page);
    signal.throwIfAborted();
    if(page===1)total=result.total;
    if(total===undefined&&(result.page!==undefined||result.pageSize!==undefined))throw Error('Missing collection total');
    if(result.nextCursor || result.total!==total || result.page!==undefined && result.page!==page
      || total!==undefined && (!Number.isSafeInteger(total)||total<0))throw Error('Inconsistent page');
    for(const item of result.items){
      if(seen.has(item.id))throw Error('Overlapping pages');
      seen.add(item.id);
      rows.push(item);
    }
    if(total===undefined||rows.length===total)return rows;
    if(!result.items.length||rows.length>total)throw Error('Incomplete collection');
  }
  throw Error('Page limit');
}

async function profileRows(request:OwnerDataRequest,t:Translate,signal:AbortSignal):Promise<Rows>{
  const p=await fetchAccountBasicProfile(signal);
  const regions=p.countryIso2 && p.regionCode && request.fields?.some(f=>f==='cityName'||f==='regionCode')
    ? await fetchAccountRegions(p.countryIso2,signal) : [];
  const region=regions.find(r=>r.code===p.regionCode);
  const gender={male:t('男','Male'),female:t('女','Female'),other:t('其他','Other'),nonbinary:t('非二元','Nonbinary'),undisclosed:t('未公开','Undisclosed')};
  const pairs={
    cityName:[t('城市','City'),p.cityName && profileCityLabel(region,p.cityName,p.countryIso2,t)],
    regionCode:[t('省或地区','Region'),region?profileRegionLabel(region,p.countryIso2,t):p.regionCode],
    countryIso2:[t('国家或地区','Country or region'),p.countryIso2&&countryName(p.countryIso2,t('zh','en')==='zh')],
    fullName:[t('姓名','Name'),p.fullName], gender:[t('性别','Gender'),p.gender&&gender[p.gender]],
    birthDate:[t('出生日期','Birth date'),p.birthDate],
  };
  return (request.fields??[]).map(f=>{
    if(!Object.hasOwn(pairs,f))throw Error('Unknown field');
    const [label,value]=pairs[f];
    return [label!,value||t('未填写','Not set')];
  });
}

export async function readOwnerRows(req:OwnerDataRequest,t:Translate,signal:AbortSignal,uid:number,organization?:string):Promise<Rows>{
  signal.throwIfAborted();
  const key=req.key;
  if(!Object.hasOwn(ownerDataViews,key))throw Error('Unknown data view');
  const finish=(rows:Rows)=>req.count?[[t('共','Total'),String(rows.length)]]:rows;
  const matches=(id:string)=>!req.events?.length||req.events.some(event=>event===id);
  if(isOrgKey(key))return teachingRows(key,organization,!!req.count,t,signal,uid);
  switch(key){
    case 'my-email-pref':{
      const {fetchEmailNotifyPref}=await import('./notifications-api');
      return [[await fetchEmailNotifyPref()?t('已开启','Enabled'):t('已关闭','Disabled')]];
    }
    case 'my-pets':{
      const [{getMyPets},{petLevel,currentCare},{THEMES,THEME_IDS}]=await Promise.all([
        import('./deskpet-api'),import('./deskpet-care'),import('./deskpet-themes')]);
      const now=Date.now();
      return finish((await getMyPets()).map(pet=>{
        const theme=THEME_IDS.find(id=>id===pet.id);
        const label=theme?THEMES[theme].label:undefined;
        const rank=petLevel(currentCare(pet.care,now).bond);
        return [label?t(label.zh,label.en):pet.id,t('等级','Level'),String(rank.level),t('经验','XP'),String(rank.xp)];
      }));
    }
    case 'my-meetings':
    case 'my-past-meetings':{
      const [{fetchMeetingPlans},{meetingAgenda,meetingClock},{toLocalIsoDate}]=await Promise.all([
        import('./meeting-api'),import('./meeting-agenda'),import('@cuberoot/shared/iso-date')]);
      const {entries}=meetingAgenda(await fetchMeetingPlans(),Date.now(),key==='my-past-meetings');
      return finish(entries.map(({plan,start,end})=>[toLocalIsoDate(new Date(start)),meetingClock(start)+'–'+meetingClock(end),plan.title]));
    }
    case 'my-imports':{
      const [{listImports},{readCalendarPrefs},{dayKeyIn,formatClock},{readDisplayTimeZoneChoice},{localZone}]=await Promise.all([
        import('./calendar-api'),import('./calendar-store'),import('./calendar-format'),import('./display-time-zone'),import('@cuberoot/shared/tz')]);
      const zone=readDisplayTimeZoneChoice()||localZone(),prefs=readCalendarPrefs();
      return finish((await listImports()).map(im=>[im.source||t('未命名文件','Unnamed file'),String(im.eventCount),t('条','events'),
        dayKeyIn(zone,im.createdAt),formatClock(im.createdAt,zone,prefs.hour24,t('zh','en')==='zh'),im.undone?t('已撤销','Undone'):'']));
    }
    case 'organizations':{
      const {listTeachingOrganizations}=await import('./teaching-saas-api');
      return finish((await listTeachingOrganizations()).map(o=>[o.name,o.role,o.status,o.timezone]));
    }
    case 'my-threads':
    case 'my-replies':{
      const {fetchForumMine}=await import('./forum-api');
      const kind=key==='my-threads'?'threads':'replies';
      return collectionRows(async page=>{
        const result=await fetchForumMine(kind,page,20,signal);
        if(result.kind!==kind)throw Error('Unexpected forum list');
        return {...result,items:result.threads,pageSize:result.size};
      },r=>r.personalPost.id,r=>[r.title,r.personalPost.status,t('回复数','Replies'),String(r.replyCount),
        t('浏览量','Views'),String(r.viewCount)],signal,uid,!!req.count,t);
    }
    case 'my-recons':{
      const {getReconFavorites}=await import('./recon-api');
      return finish((await getReconFavorites()).map(r=>[r.person??'',r.event,r.value??'',r.comp??'',r.date??'']));
    }
    case 'my-music':{
      const {listMyMusicTracks}=await import('./music-api');
      return finish((await listMyMusicTracks()).map(r=>[r.title,r.artist,r.album??'',r.status]));
    }
    case 'feedback-unread':
    case 'my-feedback':{
      const {fetchMyFeedback,fetchMyFeedbackUnread}=await import('./feedback-api');
      if(key==='feedback-unread')return [[t('未读反馈','Unread feedback'),String(await fetchMyFeedbackUnread())]];
      return finish((await fetchMyFeedback()).map(r=>[r.body,r.status,t('回复数','Replies'),String(r.replyCount),r.createdAt]));
    }
    case 'recent-notices':{
      const {fetchNotifications}=await import('./notifications-api');
      return (await fetchNotifications(30)).map(r=>[r.title,r.excerpt,r.createdAt,r.read?t('已读','Read'):t('未读','Unread')]);
    }
    case 'profile':return profileRows(req,t,signal);
    case 'shipping-addresses':{
      const {items}=await loadPlatformShippingAddresses(signal);
      const addresses=items.filter(i=>req.selection!=='default'||i.data?.isDefault===true);
      if(!req.count&&req.selection==='default'&&!addresses.length)return [[t('尚未设置默认收货地址','No default shipping address is set')]];
      return finish(addresses.map(({data})=>{
        if(!data?.city || !data.addressLine1)throw Error('Invalid address');
        // Never project recipient or telephone in response to an address query.
        if(req.cityOnly)return [String(data.city)];
        return [data.isDefault?t('默认','Default'):'',data.countryCode,data.region,data.city,data.addressLine1,data.addressLine2,data.postalCode]
          .filter(Boolean).map(String);
      }));
    }
    case 'friends':
    case 'incoming':
    case 'outgoing':
    case 'blocked':{
      const {fetchFriends}=await import('./friends-api');
      return finish((await fetchFriends(signal))[key].map(person=>[person.name]));
    }
    case 'unread':{
      const {fetchUnreadNotifications}=await import('./notifications-api');
      return [[t('未读','Unread'),String(await fetchUnreadNotifications())]];
    }
    case 'quiz':{
      const {fetchMyQuestions}=await import('./quiz-api');
      return finish((await fetchMyQuestions()).map(q=>[t(q.qZh||q.qEn,q.qEn||q.qZh),q.status]));
    }
    case 'drive':{
      const [{fetchDrive},{driveUsage,formatBytes}]=await Promise.all([import('./drive-api'),import('./format-bytes')]);
      const {allowed,quota}=await fetchDrive(null,false,false,false,signal);
      if(!allowed)return [[t('当前账号无权查看。','Access denied.')]];
      const {occupied,quotaPercent}=driveUsage(quota);
      return [[formatBytes(occupied),'/',formatBytes(quota.limitBytes),quotaPercent.toFixed(1)+'%'],
        [t('上传中预留','Reserved for uploads'),formatBytes(quota.reservedBytes)],
        [t('剩余','Available'),formatBytes(Math.max(0,quota.limitBytes-occupied))]];
    }
    case 'agenda':{
      const [{fetchEvents},{expandRange,readCalendarPrefs,readHidden},{dayStart,addDaysToKey,dayKeyIn,formatClock},
        {readDisplayTimeZoneChoice},{localZone},{ownerKey},{getAuthUser}]=await Promise.all([
          import('./calendar-api'),import('./calendar-store'),import('./calendar-format'),import('./display-time-zone'),
          import('@cuberoot/shared/tz'),import('@cuberoot/shared/account'),import('./auth-store')]);
      const user=getAuthUser();
      if(!user||user.uid!==uid)throw Error('Account changed');
      const zone=readDisplayTimeZoneChoice()||localZone();
      const {periods}=resolveAssistantTime(req.period??'',new Date(),zone);
      if(periods.length!==1||periods[0].unit==='year')throw Error('Missing calendar range');
      const from=dayStart(zone,periods[0].start),to=dayStart(zone,addDaysToKey(periods[0].end,1));
      const prefs=readCalendarPrefs();
      const {events}=await fetchEvents(from,to,signal);
      const instances=expandRange({events,from,to,hidden:readHidden(),meKey:ownerKey(uid,user.wcaId),showDeclined:prefs.showDeclined});
      const clock=(ms:number)=>formatClock(ms,zone,prefs.hour24,t('zh','en')==='zh');
      return finish(instances.map(({event,start,end})=>[dayKeyIn(zone,start),event.allDay?t('全天','All day'):
        clock(start)+'–'+(dayKeyIn(zone,start)===dayKeyIn(zone,end)?'':dayKeyIn(zone,end)+' ')+clock(end),event.title]));
    }
    case 'membership':{
      const {getMyMembership}=await import('./membership-api');
      const {membership:m,isMember}=await getMyMembership();
      const rows=[[t('会员权益','Member benefits'),(isMember??m?.active)?t('有效','Active'):t('未生效','Inactive')]];
      if(m)rows.push([t('到期时间','Expiry'),m.lifetime?t('永久','Lifetime'):m.expiresAt??'—']);
      return rows;
    }
    case 'account-memberships':return finish((await loadPlatformMemberships(signal)).map(m=>[
      t(m.planNameZh,m.planNameEn),m.isActive?t('有效','Active'):t('未生效','Inactive'),m.validUntil??'—']));
    case 'follows':{
      const {fetchFollows}=await import('./comp-follows');
      return finish((await fetchFollows()).map(id=>[id]));
    }
    case 'pb':{
      const {fetchMyPbs}=await import('./pb-api');
      const pb=await fetchMyPbs(signal);
      if(pb.profile.userId!==uid)throw Error('Wrong profile');
      return finish(pb.records.filter(r=>matches(r.eventId)).map(r=>[
        t(EVENT_DISPLAY_ZH[r.eventId]??r.eventId,EVENT_DISPLAY_EN[r.eventId]??r.eventId),
        pbRecordOptionLabel(r.recordType,r.setSize,t('单次','Single')),
        formatWcaResult(r.resultValue,r.eventId,r.recordType==='single'?'single':'average'),r.happenedOn,
        r.isCurrent?t('当前','Current'):t('历史','Previous')]));
    }
    case 'srs':{
      const [{loadSrsDashboard},{buildRows,progressTotals},{dayKey,streakDays}]=await Promise.all([
        import('./alg-srs-store'),import('./alg-progress-summary'),import('./alg-srs')]);
      signal.throwIfAborted();
      const now=Date.now();
      const {overview,daily,fromCloud}=await loadSrsDashboard(now,{readOnly:true});
      signal.throwIfAborted();
      const sets=buildRows({},overview,{},{});
      const totals=progressTotals(sets);
      return [
        ...(!fromCloud?[[t('仅本机记录，未合并云端。','Device records only. Cloud data unavailable.')]]:[]),
        [t('到期','Due'),String(totals.due),t('练过','Tracked'),String(totals.tracked)],
        [t('今日复习','Reviewed today'),String(daily[dayKey(now)]?.[0]??0),t('连续天数','Streak in days'),String(streakDays(daily,now))],
        [t('累计复习','Reviews'),String(totals.reviews),t('遗忘','Lapses'),String(totals.lapses)],
        [t('重新学习','Relearning'),String(totals.relearn),t('短期记忆','Young'),String(totals.young),t('长期记忆','Mature'),String(totals.mature)],
        ...[...sets.values()].flat().map(r=>[r.puzzle,r.name,t('到期','Due'),String(r.srs.due),t('练过','Tracked'),String(r.srs.tracked)]),
      ];
    }
    case 'marks':{
      const {fetchCloudOverview,scanLocalOverview,combineOverviews}=await import('./trainer-marks');
      const marks=combineOverviews(await fetchCloudOverview(),scanLocalOverview());
      return Object.entries(marks).map(([set,row])=>[set,t('学习中','Learning'),String(row.learning),t('已掌握','Mastered'),String(row.mastered)]);
    }
    case 'timer':{
      const [{localTimerSnapshot},{parseTimerDatabaseJson},{timerSessionSummary},{eventInfo,isTimerEventId,toWcaSpelling}]=await Promise.all([
        import('./local-timer-snapshot'),import('@cuberoot/shared/timer/persistence'),import('@cuberoot/shared/timer/stats'),import('@cuberoot/shared/timer/types')]);
      const blob=await localTimerSnapshot();
      if(!blob)return [];
      const db=parseTimerDatabaseJson(blob,{nowMs:0,sessionId:'default'});
      if(!db)throw Error('Invalid timer database');
      const rows:Rows=[];
      for(const session of db.sessions)for(const [id,solves] of Object.entries(db.dataBySession[session.id]??{})){
        if(!isTimerEventId(id)||!matches(toWcaSpelling(id))||!solves?.length)continue;
        const info=eventInfo(id),summary=timerSessionSummary(solves,id);
        rows.push([session.name,t(info.nameZh,info.nameEn),t('成功/总数','Solved/total'),summary.solved+'/'+summary.count,
          t('最佳','Best'),summary.best,...(id==='333mbld'?[]:['Ao5',summary.ao5,'Ao12',summary.ao12])]);
      }
      return rows;
    }
    case 'admin-invites':{
      const {countPlatformInvites}=await import('./platform-gateway');
      return [[t('共','Total'),String(await countPlatformInvites(signal))]];
    }
    default:{
      const items=await collectOwnerPages(page=>loadPlatformResource(key,{params:{},signal,page,pageSize:20}),signal);
      // Restricted lists expose counts only for access codes and audit streams.
      if(key==='admin-logs')return [[t('共','Total'),String(items.length)]];
      return finish(items.filter(i=>key!=='account-badges'||i.data?.awardedAt).map(item=>{
        const {title,data={}}=localizePlatformEntity(item,t('zh','en'));
        if(key==='orders'){
          const course=commerceText(data,'courseTitle',t);
          const state=orderDisplayState(item,course,Date.now());
          return [String(data.orderNumber??title),course,commerceMoney(data.totalAmountMinor,data.currency),
            orderDisplayLabels(t)[state??'']??t('等待确认','Awaiting confirmation')].filter(Boolean);
        }
        if(key==='account-notes')return [title,String(data.body??'')];
        if(key==='account-courses')return [title,t('已完成课时','Lessons completed'),String(data.completedLessons??'—')+'/'+String(data.totalLessons??'—')];
        return [title];
      }));
    }
  }
}
