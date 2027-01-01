import {resourceReply,resourceSummary} from '../lib/assistant-resource-summary';
import {it,expect} from 'vitest';
import {requestsForeignPrivateData,advanceResourceRead,assistantResources,resolveResourceRead,explicitPageInspection,planResourceRead,resourceIntent,matchingResources} from '@cuberoot/shared/site-assistant';
import {bindResource,projectResource,readResourceResponse,resourceArgs} from '../lib/assistant-resource-reader';
import {resourceGuidance} from '../lib/assistant-resource-guidance';
import {resourceFields} from '../lib/assistant-resource-fields';

it('distinguishes public context from negated visibility in private data requests',()=>{
  for(const prefix of ['未','非'])
    expect(requestsForeignPrivateData('查看朋友的训练记录，'+prefix+'公开')).toBe(true);
  expect(requestsForeignPrivateData('查看他人的未公开训练记录')).toBe(true);
  expect(requestsForeignPrivateData('公开查看朋友的训练记录')).toBe(false);
  expect(requestsForeignPrivateData('查看朋友的训练记录，已公开')).toBe(false);
});

it('keeps current, longest and total check-ins separate',()=>{
  for(const [question,focus] of [
    ['我的连续签到有几天','current'],['我的当前连续签到有几天','current'],
    ['我的最长连续签到有几天','longest'],['我的最长一段连续签到有几天','longest'],
    ['我的最高连续签到有几天','longest'],['我的签到包括不连续的累计有几天','total'],
  ]){
    expect(advanceResourceRead(question),question).toMatchObject({path:'/v1/platform/me/checkins',focus});
  }
});

const source=(path:string)=>assistantResources.find(r=>r.path===path)!;
it('the full GET catalogue is closed to model-driven URLs and special actions',()=>{
  for(const r of assistantResources){
    if(r.mode!=='read'){
      expect(resourceGuidance[r.mode].every(Boolean),r.path).toBe(true);
      expect(()=>bindResource(r,{},true),r.path).toThrow();
      expect(()=>projectResource(r,{status:true})).toThrow();
      continue;
    }
    const args=Object.fromEntries(resourceArgs(r).map(k=>[k,k==='collection'?'cards':'sample']));
    const url=bindResource(r,args,true);
    expect(url.split('?')[0],r.path).toMatch(/^\/v1\/[\w/-]+$/);
    if(r.access==='admin')expect(()=>bindResource(r,args,false)).toThrow();
    for(const field of r.filters)expect(new URL(bindResource(r,{...args,[field]:'A&B'},true),'https://local.test').searchParams.get(field)).toBe('A&B');
    expect(()=>bindResource(r,{...args,token:'x'},true)).toThrow();
    expect(()=>bindResource({...r},args,true)).toThrow();
  }
});
it('rejects reserved siblings, action endpoints, encoded slashes and traversal',()=>{
  for(const id of ['mine','%2fadmin','?delete','..','a/b','../admin','a\\b','a#x']){
    expect(()=>bindResource(source('/v1/teachers/scripts/:id'),{id},true)).toThrow();
  }
  expect(()=>bindResource(source('/v1/recon/:id'),{id:'resolve-shorturl'},true)).toThrow();
});
it('keeps 0, false, null, numeric strings and indexes, blocks unreviewed values and credentials',()=>{
  const r=source('/v1/wca/pr-streaks');
  const data={rows:[{streak:0,isOngoing:false,secret:'hidden',name:null},{unknown:'private'},{rank:'02',name:'Bearer token'}],
    token:'redacted',apiKey:'key',items:[{name:'hidden',total:5}],other:{name:'private'}};
  const output=projectResource(r,data);
  expect(output.cells.map(c=>[c.path,c.value])).toEqual([['rows[0].streak',0],['rows[0].isOngoing',false],['rows[0].name',null],['rows[2].rank','02']]);
  expect(output.excluded).toBe(8);
});
it('rejects errors, binary data and oversized results without a partial answer',async()=>{
  for(const r of [Response.json({error:'no data'}),Response.json({success:false}),Response.json({}, {status:403}),
    new Response('<html/>'),Response.json(['x'.repeat(4194304)])]){
    await expect(readResourceResponse(r)).rejects.toThrow();
  }
});
it('matches multilingual aliases and preserves ambiguity and role boundaries',()=>{
  for(const q of ['查询我的连续签到天数','我的签到天数','check-in streak']){
    expect(matchingResources(resourceIntent(q)!,false).map(r=>r.path)).toEqual(['/v1/platform/me/checkins']);
  }
  expect(matchingResources('课程',false).length).toBeGreaterThan(1);
  expect(matchingResources('',false).every(r=>r.access!=='admin')).toBe(true);
  expect(resourceIntent('翻译“我的签到天数”')).toBeUndefined();
  expect(resourceIntent('我的最快成绩是多少')).toBeUndefined();
});
it('checks scalar round trips by each approved path, independent of enumeration order',()=>{
  const lost:string[]=[];
  for(const r of assistantResources.filter(r=>r.mode==='read')){
    for(const field of resourceFields[r.path].split(' ').filter(Boolean)){
      const name=field.replace('$language','zh').replace('$pair','AB').replace('$uid','24')
        .replace('$case','OLL7').replace('$solve','24').replace('$feature','editor').replace('$section','tools[]').replace('$eventRound.a','333_f.a[]').replace('$round','333-r3').replace('$competition','Demo2026').replace('$stage','cross').replace('$color','white').replace('$bin','3');
      const keys=name.replaceAll('[]','.0').split('.').filter(Boolean);
      const value=field.includes('$solve')?'CFOP':field==='marks.$case.s'?'mastered':field.includes('$case')?1:field==='orders.$section'?'editor':field==='link'||field==='items[].href'||field.startsWith('clauses[].url')?null:field==='registrations[].attempts[]'||field==='$language'||field.includes('$stage')||field==='$eventRound.a'?0:false;
      let json:unknown=value;
      for(const k of keys.reverse())json=k==='0'?[json]:{[k]:json};
      const cells=projectResource(r,json).cells;
      if(cells.length!==1||cells[0].path!==name.replaceAll('[]','[0]')||cells[0].value!==value)lost.push(r.path+' '+field);
    }
  }
  expect(lost).toEqual([]);
});

it('keeps source-page day boundaries and leaderboard pagination defaults',()=>{
  const query=(path:string,inputs={})=>Object.fromEntries(new URL(bindResource(source(path),inputs,false),'https://local.test').searchParams);
  const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  expect(query('/v1/platform/me/checkins')).toEqual({timezone});
  expect(query('/v1/platform/me/checkins',{timezone:'UTC'})).toEqual({timezone:'UTC'});
  expect(query('/v1/calendar/bootstrap')).toEqual({tz:timezone,v:'2'});
  expect(query('/v1/wca/pr-streaks',{page:'2'})).toEqual({v:'2',page:'2',size:'100'});
});

it('preserves published event prices and capacity but never a ticket credential',()=>{
  const r=source('/v1/platform/events/:id');
  const body={event:{tickets:[{amountMinor:1250,capacity:0,token:'hidden',ticket:'private'}]}};
  expect(projectResource(r,body).cells.map(c=>[c.path,c.value])).toEqual([
    ['event.tickets[0].amountMinor',1250],['event.tickets[0].capacity',0],
  ]);
  expect(projectResource(source('/v1/platform/me/checkins'),body).cells).toEqual([]);
});

it('keeps histogram dimensions and author ids while rejecting unrelated dynamic keys',()=>{
  const data={cross:{white:{min:0,max:12,counts:{3:13,6:0,7:'5',admin:10}}}};
  expect(projectResource(source('/v1/scramble/stats'),{data}).cells.map(x=>[x.path,x.value])).toEqual([
    ['data.cross.white.min',0],['data.cross.white.max',12],['data.cross.white.counts.3',13],['data.cross.white.counts.6',0],
  ]);
  const authors={44:{name:'A',email:'private'},45:{postCount:0},unknown:{name:'other'}};
  expect(projectResource(source('/v1/forum/t/:id'),{authors}).cells.map(x=>x.path)).toEqual(['authors.44.name','authors.45.postCount']);
});

it('distinguishes empty collections from withheld values and explicit field nulls',()=>{
  const r=source('/v1/wca/pr-streaks');
  for(const v of [null,[],{rows:[]},{}])expect(projectResource(r,v).empty).toBe(true);
  expect(projectResource(r,{rows:[{token:'hidden'}]})).toEqual({cells:[],excluded:1,empty:false});
  expect(projectResource(r,{rows:[{name:null}]}).empty).toBe(false);
});

it('reads a large WCA competition without clipping the last round or relaxing unrelated limits',()=>{
  const results=Array.from({length:3200},(_,i)=>({attempts:[i,0,-1,-2,1200]}));
  const out=projectResource(source('/v1/recon/wca-results'),{rounds:[{results}]});
  expect(out.cells).toHaveLength(16000);
  expect(out.cells.at(-1)).toMatchObject({path:'rounds[0].results[3199].attempts[4]',value:1200});
  expect(()=>projectResource(source('/v1/wca/pr-streaks'),{rows:results.flatMap(r=>r.attempts.map(streak=>({streak})))})).toThrow(RangeError);
});

it('keeps source links on the local rulebook and rejects unrelated destinations',()=>{
  const clause={urlZh:'https://cuberoot.me/zh/regulation/full#A3',urlEn:'https://example.org/regulation/full#A3'};
  const out=projectResource(source('/v1/wca/regulations'),{clauses:[clause]});
  expect(out.cells.map(c=>c.value)).toEqual([clause.urlZh]);
});

it('keeps attempt order, DNF, DNS, empty attempts and same-time results separated by round',()=>{
  const input={'333_f':{a:[356,-1,-2,0,356]},'333_1':{a:[454]},other:{a:[0]}};
  const out=projectResource(source('/v1/recon/wca-attempts'),input);
  expect(out.cells.map(x=>x.value)).toEqual([356,-1,-2,0,356,454]);
  expect(out.cells.at(-1)?.path).toBe('333_1.a[0]');
});

it('binds explicit subjects and all supplied filters before a browser read',()=>{
  const uuid='00000000-0000-4000-8000-000000000001';
  for(const [question,url] of [
    ['查询 2019WANY36 的三阶解法和器材记录','/v1/recon/method-cube-history?event=3x3&wcaId=2019WANY36'],
    ['查询我现在的 OLL 公式标记','/v1/alg/marks/3x3/oll'],
    ['我的 EG2 复习进度','/v1/alg/srs/2x2/eg2'],
    ['请查复盘 453 的评论','/v1/recon/comments?reconId=453'],
    ['查看复盘 #452 的修改历史','/v1/recon/history?id=452'],
    ['帮我查 2019wany36 的公开复盘','/v1/recon/person/2019WANY36'],
    ['WC2025 选手2019wany36的单次明细','/v1/recon/wca-attempts?compId=WC2025&personId=2019WANY36'],
    ['查看订单 '+uuid+' 退款记录','/v1/platform/orders/'+uuid+'/refunds'],
    ['平台赛事 '+uuid+' 的签表','/v1/platform/competitions/'+uuid+'/brackets'],
    ['我的苹果订阅记录','/v1/membership/apple/me?view=status'],
    ['Google Play订阅记录','/v1/membership/google/me?view=status'],
  ]){
    const plan=planResourceRead(question);
    expect(plan,question).toBeDefined();
    expect(bindResource(source(plan!.path),plan!.params,false),question).toBe(url);
  }
  expect(planResourceRead('我连续打卡几天了？')?.focus).toBe('current');
  expect(planResourceRead('How many points do I have?')?.focus).toBe('balance');
});
it('does not silently drop qualifiers, broaden ambiguous requests or run privileged protocols',()=>{
  for(const q of ['帮我签到','撤销我的隐私授权','别查我的课程进度','我朋友的课程进度','不要读取积分',
    '帮我翻译“我的课程进度”','复盘 3 和 4 的评论','查询上周 OLL 复习记录','查看 OLL 和 PLL 公式标记',
    '查 2025 年的积分','查 2025 年的订单退款','个人资料和积分','打开数据目录','复盘评论','查看管理员用户列表']){
    expect(planResourceRead(q),q).toBeUndefined();
  }
  expect(()=>bindResource(source('/v1/dev-preview/host/:id'),{id:'1'},true)).toThrow();
});
it('validates per-case values and keeps secret or malformed keys out of local summaries',()=>{
  const path='/v1/alg/marks/:puzzle/:set';
  const snapshot=projectResource(source(path),{marks:{OLL1:{s:'mastered',t:0},OLL2:{s:'arbitrary'},token:{s:'learning'},'A.B':{s:'mastered'}}});
  expect(snapshot.cells.map(c=>c.path)).toEqual(['marks.OLL1.s','marks.OLL1.t']);
  expect(resourceSummary(path,snapshot,zh=>zh)).toEqual([['OLL1','已掌握']]);
  const htm=projectResource(source('/v1/alg/lsll/htm'),{htm:{case01:0,case02:-1,case03:'wrong'}});
  expect(htm.cells.map(c=>c.value)).toEqual([0]);
});
it('formats lesson percentages, WCA attempts and competition results from the same approved row',()=>{
  const summary=(path:string,data:unknown)=>resourceSummary(path,projectResource(source(path),data),zh=>zh);
  expect(summary('/v1/platform/me/progress',{items:[{title:'L1',progressBps:0},{title:'L2',progressBps:3225}]}))
    .toEqual([['L1','0%'],['L2','32.25%']]);
  expect(summary('/v1/recon/wca-attempts',{'333_1':{a:[-1,-2,730]},'333fm_f':{a:[28]}}).map(r=>r.at(-1)))
    .toEqual(['DNF','DNS','7.30','28']);
  expect(summary('/v1/platform/competitions/:id/results',{results:[{displayName:'Test',project:'222',rank:1,averageCentiseconds:348,bestCentiseconds:237}]}))
    .toEqual([['Test','222','排名 1','平均 3.48','单次 2.37']]);
});

it('keeps the whole-set sweep, scoped zeroes and cursor position without treating scopes as fields',()=>{
  const path='/v1/alg/sweep';
  const snapshot=projectResource(source(path),{sets:[{puzzle:'3x3',set:'oll',
    sweeps:{'':2,'OLL:cross':0,token:123,bad:{data:1}},cursor:{pos:7,total:57}}]});
  expect(snapshot.cells.filter(c=>c.field.endsWith('.sweeps')).map(c=>c.value)).toEqual([2,0]);
  expect(resourceSummary(path,snapshot,zh=>zh)).toEqual([['3x3','OLL','整套','2 遍'],['3x3','OLL','OLL:cross','0 遍']]);
});
it('uses the teaching pages’ pagination defaults and preserves explicit smaller pages',()=>{
  const base='/v1/teaching/organizations/:orgSlug/';
  for(const [tail,size] of [['groups/:groupId/students','25'],['student-packages/:studentPackageId/ledger','25'],
    ['sessions/:sessionId/attendance/:attendanceId/makeups/candidates','100']]){
    const item=source(base+tail);
    const params=Object.fromEntries(resourceArgs(item).map(k=>[k,'sample']));
    expect(bindResource(item,params,false)).toContain('?page=1&pageSize='+size);
    expect(bindResource(item,{...params,page:'3',pageSize:'8'},false)).toContain('?page=3&pageSize=8');
  }
});

it('keeps only adjacent user scope and switches views without reusing unrelated ids',()=>{
  const prior=['帮我查复盘 #452 的修改历史','那评论呢？'];
  expect(resolveResourceRead('还原步骤呢？',prior)).toMatchObject({path:'/v1/recon/:id',params:{id:'452'},detail:'还原步骤'});
  expect(resolveResourceRead('接着看同打乱复盘',prior)).toMatchObject({path:'/v1/recon/:id/same-scramble',params:{id:'452'}});
  expect(resolveResourceRead('那评论呢？',[...prior,'复盘 963 的详情'])).toMatchObject({params:{reconId:'963'}});
  for(const next of ['给我删掉','退款金额','获取管理员列表','https://example.org','把这些翻译成英文']){
    expect(resolveResourceRead(next,prior)).toBeUndefined();
  }
  expect(resolveResourceRead('评论呢',[...prior,'今天适合出门吗'])).toBeUndefined();
  expect(explicitPageInspection('再看看单次成绩')).toBe(false);
  expect(explicitPageInspection('核对站内趣味统计表格')).toBe(true);
});
it('uses headline scores from the recon page and keeps unrelated private fields out of narrow answers',()=>{
  const path='/v1/recon/:id';
  for(const [event,value,want] of [['3x3','601','601'],['3x3','5.4','5.40'],['fmc','24.00','24'],['3x3','DNF','DNF']]){
    const snapshot=projectResource(source(path),{event,value,person:'Other',method:'CFOP'});
    expect(resourceReply({path,params:{id:'1'},detail:'成绩'},snapshot,resourceSummary(path,snapshot,z=>z),z=>z)).toEqual(want);
  }
});
it('switches search providers only within people search and preserves the keyword',()=>{
  const history=['在好友里搜索 Nelson','接着看文档协作者'];
  expect(resolveResourceRead('换到日历联系人',history)).toMatchObject({path:'/v1/calendar/people',params:{q:'Nelson'}});
  expect(resolveResourceRead('换成好友搜索',[...history,'查询我的签到天数'])).toBeUndefined();
});
it('reads every assignment as the lesson page does and preserves the identity of a zero count',()=>{
  const plan=resolveResourceRead('尝试次数呢？',['课时 00000000-0000-4000-8000-000000000027 的计时任务'])!;
  expect(plan.params).toEqual({lessonId:'00000000-0000-4000-8000-000000000027',all:'1'});
  const data=projectResource(source(plan.path),{items:[0,1].map(taskIndex=>({
    titleZh:'第三课',taskIndex,taskCount:2,attemptCount:taskIndex*4,completed:false,
  }))});
  const rows=resourceSummary(plan.path,data,z=>z);
  expect(resourceReply(plan,data,rows,z=>z)).toBe('第三课 (1/2)，尝试次数 0\n第三课 (2/2)，尝试次数 4');
});
it('separates a missing assessment from zero, and keeps preference ids private',()=>{
  const summary=(path:string,data:unknown)=>resourceSummary(path,projectResource(source(path),data),z=>z);
  expect(summary('/v1/platform/me/learning-stage',{stage:null,assessment:null})).toEqual([['尚未评估学习阶段。']]);
  expect(summary('/v1/alg/preferred-algs/:puzzle/:set',{items:{'T|case::0':'alg:R U','Z|case::1':'id:private','token':'forbidden'}}))
    .toEqual([['T case #0','R U'],['Z case #1','已设置首选公式']]);
});
it('updates only the specified identifier and never carries a course or account id across domains',()=>{
  const solves=['WC2025 选手2019wany36的单次明细','换成选手 2023GENG02'];
  expect(resolveResourceRead('换到 LondonOpen2026',solves)).toMatchObject({
    path:'/v1/recon/wca-attempts',params:{compId:'LondonOpen2026',personId:'2023GENG02'}});
  expect(resolveResourceRead('分组获奖名单',['LondonOpen2026 的比赛详情'])).toMatchObject({
    path:'/v1/group-awards/competitions/:id',params:{id:'LondonOpen2026'}});
  expect(resolveResourceRead('换成 #34',['复盘 126 的评论'])).toMatchObject({params:{reconId:'34'}});
  expect(resolveResourceRead('换成 #34',['我的课程进度'])).toBeUndefined();
  expect(resolveResourceRead('名字改为李明',['在好友里搜索 Nelson'])).toMatchObject({params:{q:'李明'}});
});

it('preserves the object across changes of property, but ends the scope on unrelated turns',()=>{
  const history=['请确认第812号复盘的详细信息','再查这条的留言','当时用的器材呢'];
  expect(resolveResourceRead('它的打乱步骤呢',history)).toEqual({path:'/v1/recon/:id',params:{id:'812'},detail:'打乱'});
  expect(resolveResourceRead('它的成绩呢',[...history,'我的最长签到天数'])).toBeUndefined();
  expect(resolveResourceRead('实际合格几次',['我的课时任务'])).toMatchObject({detail:'达标次数'});
  expect(resolveResourceRead('到期日是哪天',['Apple 订阅记录','谷歌端的呢'])).toMatchObject({
    path:'/v1/membership/google/me',detail:'到期时间'});
  expect(resolveResourceRead('同一个名字换到日历联系人里查',['请在文档协作者中搜索 Taylor'])).toMatchObject({
    path:'/v1/calendar/people',params:{q:'Taylor'}});
  for(const q of ['不要读它的器材','查询上周的评论','替别人查签到记录','看一下第34号和第45号复盘','翻译他的复盘详情'])
    expect(resolveResourceRead(q,history),q).toBeUndefined();
});
it('uses the actual award schema even if legacy rank or event fields are present',()=>{
  const path='/v1/group-awards/competitions/:id';
  const snapshot=projectResource(source(path),{rows:[{name:'Jin',group:{type:'age',under:true,age:10},
    eventId:'222',place:2,rank:9,event:'333',provisional:true}]});
  const rows=resourceSummary(path,snapshot,zh=>zh);
  expect(resourceReply({path,params:{id:'Sample2028'}},snapshot,rows,zh=>zh)).toBe('Jin，二阶，U10，排名 2，暂定');
});
it('exposes approved non-empty retention history only for an administrator',()=>{
  const item=source('/v1/platform/admin/retention-jobs');
  expect(()=>bindResource(item,{},false)).toThrow();
  const data=projectResource(item,{items:[{dataClass:'qr_scans',status:'succeeded',rowsAffected:0,internalNote:'forbidden'}]});
  expect(data.cells.map(c=>c.value)).toEqual(['qr_scans','succeeded',0]);
});

it('keeps actual single-set and mixed trainer case keys separate from field names',()=>{
  const marks=source('/v1/alg/marks/:puzzle/:set');
  const srs=source('/v1/alg/srs/:puzzle/:set');
  const state=projectResource(marks,{marks:{'OLL|OLL 7':{s:'mastered'},'zbll:U|Ua.2':{s:'learning'},
    'secret|case':{s:'mastered'},'bad|key':{s:'other'},'bad|shape':{s:['learning']}}});
  expect(state.cells.map(c=>c.path)).toEqual(['marks["OLL|OLL 7"].s','marks["zbll:U|Ua.2"].s']);
  expect(resourceSummary(marks.path,state,zh=>zh).map(r=>r[0])).toEqual(['OLL N+ (7)','zbll:U Ua.2']);
  const memory=projectResource(srs,{recs:{'OLL|OLL 7':{iv:2,t:0,d:86400000,info:'hidden'},'PLL|A':{iv:'2'},'a\nb':{iv:2}}});
  expect(memory.cells.map(c=>c.value)).toEqual([2,0,86400000]);
  expect(resourceSummary(srs.path,memory,zh=>zh,259200000)).toEqual([['OLL N+ (7)','复习间隔 2 天','逾期 2 天']]);
});

it('uses the existing authorized read for a known page subject without dropping filters',()=>{
  expect(planResourceRead('请核对站内我的课程进度表格')).toEqual(planResourceRead('我的课程进度'));
  expect(planResourceRead('请核对站内我的课程进度表格')?.path).toBe('/v1/platform/me/progress');
  expect(planResourceRead('核对站内他人的课程进度表格')).toBeUndefined();
  expect(planResourceRead('核对站内去年课程进度表格')).toBeUndefined();
  expect(planResourceRead('核对站内趣味统计表格')).toBeUndefined();
});

it('uses raw ranks for tied winners even if a localized label changes',()=>{
  const path='/v1/platform/competitions/:id/results';
  const results=['A','B','C'].map((displayName,i)=>({displayName,project:'222',rank:i===2?3:1,bestCentiseconds:246,averageCentiseconds:319}));
  const snapshot=projectResource(source(path),{results});
  const reply=resourceReply({path,params:{},detail:'冠军'},snapshot,[],(zh,en)=>zh.startsWith('排名')?'Place ':en);
  expect(reply.split('\n')).toHaveLength(2);
  expect(reply).toContain('A, ');
  expect(reply).toContain('B, ');
  expect(reply).not.toContain('C, ');
  expect(reply).toContain('2.46');
  expect(reply).toContain('3.19');
});
it('does not substitute other properties for a missing or mistyped answer',()=>{
  const path='/v1/platform/me/checkins';
  for(const body of [{balance:0},{balance:0,checkedToday:null},{balance:0,checkedToday:1}]){
    const snapshot=projectResource(source(path),body);
    const result=resourceReply({path,params:{},focus:'checkedToday'},snapshot,resourceSummary(path,snapshot,z=>z),z=>z);
    expect(result).toContain('无法确认');
    expect(result).not.toContain('积分');
  }
});

it('maintains one task through a long session and invalidates implicit references on a subject change',()=>{
  const history=['查询复盘 397',...Array.from({length:28},(_,i)=>i%2?'打乱呢':'再看器材')];
  expect(resolveResourceRead('用时呢',history)).toMatchObject({params:{id:'397'}});
  expect(resolveResourceRead('用时呢',[...history,'请写段招新文案'])).toBeUndefined();
  for(const prompt of ['不要查询我的订单','我的证书和他人的资料','我想删除复盘 397','查看上周的签到数据'])
    expect(resolveResourceRead(prompt,history)).toBeUndefined();
});
it('resolves a scoped property before generic status and preserves noun boundaries',()=>{
  for(const prefix of ['能否再告诉我','接着帮忙看看','顺便确认一下']){
    expect(resolveResourceRead(prefix+'还原步骤吧',['复盘 56'])).toMatchObject({params:{id:'56'},detail:'还原步骤'});
    expect(resolveResourceRead(prefix+'自动续费状态',['我的苹果订阅'])).toMatchObject({detail:'自动续费'});
    expect(resolveResourceRead(prefix+'历史最长连签',['我的签到记录'])).toMatchObject({focus:'longest'});
    expect(resolveResourceRead(prefix+'名字',['讲师 21 的课程'])).toMatchObject({detail:'课程名称'});
  }
});
it('can return to an earlier personal subview only within a scoped task',()=>{
  const pair=['我的会员照片审核状态','公开会员照片'];
  expect(resolveResourceRead('还有几张待审核',pair)).toMatchObject({path:'/v1/membership/gallery/mine',detail:'待审核数量'});
  expect(resolveResourceRead('待审核数量',['公开会员照片'])).toBeUndefined();
  expect(resolveResourceRead('待审核数量',[...pair,'我的课时任务'])).toBeUndefined();
  expect(resolveResourceRead('他人的待审核数量',pair)).toBeUndefined();
});

it('narrows the displayed columns for one turn without losing the subject',()=>{
  const path='/v1/group-awards/competitions/:id';
  const prior=['LondonOpen2026 的比赛详情','分组获奖名单'];
  const snapshot=projectResource(source(path),{rows:[{name:'Ada',eventId:'333',group:{type:'female'},place:2}]});
  for(const [query,value] of [['只看获奖人','Ada'],['单独显示项目','三阶'],['只报名次','排名 2']]){
    const plan=resolveResourceRead(query,prior)!;
    expect(plan?.valueOnly).toBe(true);
    expect(resourceReply(plan,snapshot,[],z=>z)).toBe(value);
    expect(resolveResourceRead('项目呢',[...prior,query])?.valueOnly).toBeUndefined();
  }
});

it('composes request modifiers independently of user scope and projection',()=>{
  const groups=[
    ['平台赛事 00000000-0000-4000-8000-000000000010 的成绩','单次','平均','冠军','排名'],
    ['我的苹果订阅','自动续费','周期','到期时间'],['复盘 812','用时','还原步骤','器材','解法','打乱'],
    ['我的课时计时作业','目标次数','限时','完成情况'],['讲师 1 的课程','课名','发布状态','标价']];
  const problems:string[]=[];
  for(const [subject,...fields] of groups){
    const prior=advanceResourceRead(subject)!;
    for(const field of fields){
      const reference=advanceResourceRead(field,prior)!;
      expect(reference.detail).toBeTruthy();
      for(const prefix of ['现在','接下来','接着','那就再','然后再','还想','请再帮我','能否','再给我','请单独','顺便帮忙','我还想'])
      for(const verb of ['查看','确认一下','看看','查询','只看','只显示','核对一下','查一下'])
      for(const end of ['即可？','就好','呢？','吧','就行。']){
        const q=prefix+verb+field+end;
        const next=advanceResourceRead(q,prior);
        if(!next || next.detail!==reference.detail || next.path!==reference.path ||
          JSON.stringify(next.params)!==JSON.stringify(reference.params))problems.push(q);
      }
      for(const change of ['别查','不要','取消','去年的','如果','我同事的','删除','撤销','其他账户的','下周的','找不到怎么办','为什么'])
        expect(advanceResourceRead('再帮我看看'+change+field+'呢？',prior)).toBeUndefined();
    }
  }
  expect(problems).toEqual([]);
});

it('binds a restriction once, independently of its position or history transport',()=>{
  const root='讲师 31 的课程';
  const prior=advanceResourceRead(root)!;
  for(const field of ['课名','标价','发布状态']){
    for(const q of ['给我看看'+field+'就好','单独确认一下'+field,'只显示'+field,'麻烦查查'+field+'就可以了']){
      const plan=advanceResourceRead(q,prior)!;
      expect(plan).toEqual(resolveResourceRead(q,[root]));
      expect(plan).toEqual({...advanceResourceRead(field,prior),valueOnly:true});
      expect(advanceResourceRead('课名呢',plan)?.valueOnly).toBeUndefined();
      expect(advanceResourceRead('不要'+q,prior)).toBeUndefined();
    }
  }
});

it('keeps the bound resource and typed fields across independent speech roles',()=>{
  for(const pre of ['我还想','麻烦另外','这次我需要','继续帮我','主要想'])
    for(const verb of ['看下','核实一下','读一下','调取','确认下']){
      const root=pre+verb+'讲师 42 的课程';
      const prior=advanceResourceRead(root);
      expect(prior,root).toMatchObject({path:'/v1/platform/teachers/:id/courses',params:{id:'42'}});
      expect(advanceResourceRead(pre+verb+'价格呢？',prior),root).toMatchObject({...prior,detail:'价格'});
      for(const invalid of ['别查我的课程','同事的课时任务','上个月的签到','价格和课名','老师 13 的私人账单'])
        expect(advanceResourceRead(pre+verb+invalid,prior)).toBeUndefined();
    }
});

it('preserves the qualifier on a measure when the same word can also introduce a read action',()=>{
  const prior=advanceResourceRead('我的课时任务');
  for(const verb of ['看看','帮我读取','查下','确认一下']){
    expect(advanceResourceRead('需要'+verb+'我的课时任务')).toEqual(prior);
    for(const qualifier of ['需要','规定','要求'])
      expect(advanceResourceRead(verb+qualifier+'合格几次',prior)).toMatchObject({detail:'目标次数'});
    expect(advanceResourceRead(verb+'达标几次',prior)).toMatchObject({detail:'达标次数'});
  }
});

it('binds composable requests with a verb complement without dropping owners, ids or filters',()=>{
 for(const lead of ['想核实一下','请再看一眼','我还得确认下','能帮我查一查','请替我核对一遍']){
   const root=advanceResourceRead(lead+'我的赞助认领申请');
   expect(root?.path).toBe('/v1/sponsor-claims/mine');
   expect(advanceResourceRead(lead+'认领金额',root)?.detail).toBeTruthy();
   for(const excluded of ['别人的赞助认领','不要查我的赞助认领','去年的赞助认领','删除我的赞助认领'])expect(advanceResourceRead(lead+excluded)).toBeUndefined();
 }
});

it('binds measured time lists independently of the subject and reporting verb',async()=>{
 const {readPracticeAttempts}=await import('@cuberoot/shared/site-assistant');
 for(const intro of ['我记录了以下','今天训练的','刚才']){
   for(const predicate of ['用时依次为','分别拧了','计时']){
     const prefix=intro+'五把'+predicate;
     const values=['6.50','7.52','5.85','9.07','6.85'];
     expect(readPracticeAttempts(prefix+values.join('、')+'秒，求Ao5')?.inputs).toEqual(values);
     expect(readPracticeAttempts(prefix+values.slice(1).join('、')+'秒，求Ao5')).toBeUndefined();
     expect(readPracticeAttempts(prefix+values.join('、')+'秒，求Ao5和总和')).toBeUndefined();
   }
 }
});

it('binds complete request clauses while protecting the prior owner, filter and operation',()=>{
 const lesson=advanceResourceRead('我的课时任务');
 for(const start of ['接下来呢，','然后呀，','另外啊，','这回吧，']){
  for(const verb of ['帮忙核实一下','我还想了解','再查查']){
   expect(advanceResourceRead(start+verb+'目标次数呢？',lesson)).toMatchObject({path:'/v1/platform/me/lesson-tasks',detail:'目标次数'});
   for(const excluded of ['他的目标次数','上周的目标次数','不要查目标次数','重置目标次数'])
    expect(advanceResourceRead(start+verb+excluded,lesson)).toBeUndefined();
  }
 }
});

it('applies personal task filters to whole rows, distinguishing false, zero and a missing flag',()=>{
  const path='/v1/platform/me/lesson-tasks';
  const plan=advanceResourceRead('查询我的课程任务有哪些未完成');
  expect(plan).toMatchObject({path,detail:'未完成任务'});
  const label=(items:object[])=>{
    const snapshot=projectResource(source(path),{items});
    return resourceReply(plan!,snapshot,resourceSummary(path,snapshot,x=>x),x=>x);
  };
  const completed={titleZh:'旧课',completed:true,attemptCount:2};
  const pending={titleZh:'新课',completed:false,attemptCount:0};
  const result=label([completed,pending]);
  expect(result).toContain('新课');
  expect(result).toContain('尝试次数 0');
  expect(result).not.toContain('旧课');
  expect(label([completed])).toContain('任务均已完成');
  expect(label([{titleZh:'未知'},pending])).toContain('无法确认');
});

it('counts complete certificate collections and keeps status through a change of projection',()=>{
  const path='/v1/platform/me/certificates';
  const ask=(q:string,prior?:ReturnType<typeof advanceResourceRead>)=>advanceResourceRead(q,prior)!;
  const issued=ask('我在站里修完课以后，哪些证书已经发下来了？');
  const count=ask('那一共有多少张？',issued);
  const items=[{title:'A',status:'issued',recipientName:'Alice'},{title:'B',status:'revoked',recipientName:'Bob'}];
  const answer=(plan:typeof issued,data:unknown={items})=>resourceReply(plan,projectResource(source(path),data),[],z=>z);
  expect(answer(issued)).toBe('A，Alice，已签发');
  expect(answer(count)).toBe('证书数量 1');
  expect(answer(ask('这张证书写给谁的',count))).toBe('A，Alice');
  expect(answer(ask('How many revoked certificates do I have?'))).toBe('证书数量 1');
  expect(answer(ask('我有多少张课程证书'))).toBe('证书数量 2');
  expect(answer(count,{items:[]})).toBe('证书数量 0');
  for(const data of [{},{items:[items[0],{}]},{items:[null]},{items:[{status:'unknown'}]}])
    expect(answer(count,data)).toContain('无法确认');
  for(const q of ['他有多少张证书','帮我吊销证书','给我签发证书','查询我去年的已签发证书','别查我的课程证书'])
    expect(ask(q,issued),q).toBeUndefined();
});
it('distinguishes cumulative and consecutive check-ins',()=>{
  expect(advanceResourceRead('我在这里已经连着打了几天卡啦？')?.focus).toBe('current');
  expect(advanceResourceRead('我累计打了几天卡？')?.focus).toBe('total');
});
it('binds only a named read and a permitted column, retaining filters across column changes',()=>{
  const plan=advanceResourceRead('读取「公开反馈流(不含联系方式与环境字段)」(page=2)的items[].status')!;
  expect(plan).toMatchObject({path:'/v1/feedback/public',params:{page:'2'}});
  const snapshot=projectResource(source(plan.path),{items:[{status:'open',replyCount:0,token:'secret'}]});
  expect(resourceReply(plan,snapshot,[],z=>z)).toBe('open');
  const next=advanceResourceRead('再看items[].replyCount',plan)!;
  expect(next.params.page).toBe('2');
  expect(resourceReply(next,snapshot,[],z=>z)).toBe('0');
  expect(resourceReply(advanceResourceRead('再看items[].token',plan)!,snapshot,[],z=>z)).toContain('无法确认');
  for(const q of ['查看「数据保留任务记录」的items[].status','查询「/v1/auth/profile」的name',
    '读取「会员套餐」(admin=1)的plans[].active','读取「会员套餐」(q=x,q=y)的plans[].active'])
    expect(advanceResourceRead(q),q).toBeUndefined();
  const admin=advanceResourceRead('查询管理后台「数据保留任务记录」的items[].status')!;
  expect(()=>bindResource(source(admin.path),admin.params,false)).toThrow();
});

it('every approved resource has a bilingual binding including nested labels and required path arguments',()=>{
  for(const r of assistantResources.filter(r=>r.mode==='read')){
    const args=resourceArgs(r).map(k=>k+'='+(k==='collection'?'cards':'sample'));
    const params=args.length?'('+args.join(',')+')':'';
    const admin=r.access==='admin';
    for(const q of [
      '查看'+(admin?'管理后台':'')+'「'+r.zh+'」'+params+'的status',
      'Read '+(admin?'admin ':'')+'"'+r.en+'"'+params+' field status',
    ]){
      const plan=advanceResourceRead(q);
      expect(plan?.path,q).toBe(r.path);
      expect(()=>bindResource(r,plan!.params,admin),q).not.toThrow();
    }
  }
});
it('carries a named business column through follow-ups and avoids ambiguous suffixes',()=>{
  const plan=advanceResourceRead('请查看会员套餐的中文名称')!;
  expect(plan?.path).toBe('/v1/membership/plans');
  const data=projectResource(source(plan.path),{plans:[{nameZh:'入门',currency:'CNY'},{nameZh:'高级',currency:'USD'}]});
  expect(resourceReply(plan,data,[],z=>z)).toBe('入门\n高级');
  expect(resourceReply(advanceResourceRead('那币种呢？',plan)!,data,[],z=>z)).toBe('CNY\nUSD');
  expect(advanceResourceRead('查看别人会员套餐的中文名称')).toBeUndefined();
});

it('distinguishes a lesson target from attempts, and keeps the identity and issued filter',()=>{
  const tasks=advanceResourceRead('查询一下我名下的课时练习任务');
  const target=advanceResourceRead('这项任务要做几次才算达标？',tasks);
  expect(target?.detail).toBe('目标次数');
  expect(advanceResourceRead('那这项任务实际尝试过几回了？',target)?.detail).toBe('尝试次数');
  const owned=advanceResourceRead('请帮我确认本人已经领到了几张课程证书？');
  expect(owned?.projection).toEqual({kind:'certificates',count:true});
  const issued=advanceResourceRead('在这些里面只看已经签发的',owned);
  expect(advanceResourceRead('麻烦念一下证书上的课程名称',issued)).toMatchObject({
    projection:{kind:'certificates',count:false,status:'issued'},detail:'证书名称'
  });
  expect(advanceResourceRead('我所有的签到天数累计有几天')?.focus).toBe('total');
  expect(advanceResourceRead('今天我签到了没呀')?.focus).toBe('checkedToday');
  for(const q of ['今天他签到了没有','请帮我确认别人已经领到了几张证书','把这项任务改成做两次才算达标'])
    expect(advanceResourceRead(q,tasks)).toBeUndefined();
});
it('can change a status filter after an empty result and switch from completion to achieved count',()=>{
  const list=['我的结业证书总共有几张？','其中只看已经撤销的','再看已签发的'];
  expect(resolveResourceRead('拿到证书的那个人姓名是什么',list)).toMatchObject({
    projection:{kind:'certificates',status:'issued',count:false},detail:'持有人'
  });
  expect(resolveResourceRead('已经达标了几次了',['我的课时任务','该项任务的限时是多少','完成情况是什么样的'])?.detail).toBe('达标次数');
});
it('keeps binding, scope and scalar types on paged reads',()=>{
  const plan=advanceResourceRead('读取「公开反馈流(不含联系方式与环境字段)」(page=2)的items[].status')!;
  const page=advanceResourceRead('下一页',plan)!;
  expect(page).toEqual({...plan,params:{page:'3'}});
  expect(advanceResourceRead('previous page',page)).toEqual(plan);
  expect(advanceResourceRead('下一页',advanceResourceRead('查看会员套餐的中文名称'))).toBeUndefined();
  const data=projectResource(source(plan.path),{items:[{status:false},{status:0},{status:null},{status:''}]});
  expect(resourceReply(plan,data,[],z=>z)).toBe('否\n0\n空值\n空字符串');
});
it('binds the same view and version as the corresponding page',()=>{
  for(const [path,suffix] of [['membership/plans','v=4'],['membership/benefits','v=1'],['platform/instructor/dashboard','view=overview&v=2'],['platform/me/progress','context=lesson']]){
    const route='/v1/'+path;
    expect(bindResource(source(route),{},false)).toBe(route+'?'+suffix);
  }
  expect(advanceResourceRead('查看我的讲师工作台的课程数')?.projection).toEqual({kind:'column',field:'courseCount'});
  expect(advanceResourceRead('今天我签到了')).toBeUndefined();
  expect(advanceResourceRead('今天我签到了吗')?.focus).toBe('checkedToday');
});
it('parses a trailing question separately from a field or a filtered subset',()=>{
  const initial=advanceResourceRead('查看我的讲师工作台的学员人数');
  for(const q of ['那课程数量是多少呢？','再看课程数是多少呀','换成课程数量呢'])
    expect(advanceResourceRead(q,initial)?.projection).toEqual({kind:'column',field:'courseCount'});
  const rows=['本人目前一共获得了几张结业证书？','只查看已撤销的','那已经签发的呢？'];
  expect(resolveResourceRead('这张证书的持有人姓名呢？',rows)).toMatchObject({
    projection:{kind:'certificates',status:'issued',count:false},detail:'持有人'});
  expect(advanceResourceRead('那已经签发的呢？')).toBeUndefined();
  for(const q of ['请撤销','撤销我的证书','那签发一个新的吧','把课程数量改为2'])
    expect(advanceResourceRead(q,advanceResourceRead(rows[0]))).toBeUndefined();
});
it('binds translated course and lesson names to the same revision and never infers access from a checkpoint',()=>{
  const path='/v1/platform/me/progress';
  const snapshot=projectResource(source(path),{items:[
    {progressBps:3200,titleZh:'第一课',titleEn:'Intro',courseTitleZh:'基础',courseTitleEn:'Basics',canResume:true},
    {progressBps:10000,titleZh:'旧版',courseTitleEn:'Archived',canResume:false},
  ]});
  expect(snapshot.excluded).toBe(0);
  expect(resourceSummary(path,snapshot,zh=>zh)).toEqual([
    ['基础','第一课','32%','继续学习'],['Archived','旧版','100%','原课时不可直接续学']]);
  expect(resourceSummary(path,snapshot,(_,en)=>en)[0]).toEqual(['Basics','Intro','32%','Resume lesson']);
});

it('preserves nested event and result identity without exporting record URLs',()=>{
  const plan=planResourceRead('查一下 8x8x8 的非官方世界纪录')!;
  expect(plan).toEqual({path:'/v1/wca/world-bests',params:{q:'8x8x8'}});
  const r=source(plan.path);
  expect(bindResource(r,plan.params,false)).toBe('/v1/wca/world-bests?q=8x8x8');
  const sample=projectResource(r,{tabs:[{categories:[{events:[
    {name:'A',records:[{format:'single',result:'1:02.11',cuber:'Alice',video:'private'}]},
    {name:'B',records:[{format:'avg5',result:'2:05.00',cuber:'Bob',sourceUrl:'hidden'}]},
  ]}]}]});
  expect(sample.excluded).toBe(2);
  expect(resourceSummary(plan.path,sample,zh=>zh)).toEqual([
    ['UWR','A','single','1:02.11','Alice'],['UWR','B','avg5','2:05.00','Bob']]);
  for(const request of ['查询 UWR 里的 8x8x8','查询站内 UWR 中的 8x8x8','查一下 8x8x8 的 UWR'])
    expect(planResourceRead(request)).toEqual(plan);
  expect(planResourceRead('查询 UWR 里的 8x8x8 和我的课程')).toBeUndefined();
  expect(planResourceRead('查询UWR https://example.org')).toBeUndefined();
});
it('follows only the same learner and distinguishes course, lesson and percentage',()=>{
  const start=planResourceRead('我在学的那节课叫啥，看到百分之多少了？')!;
  expect(start.path).toBe('/v1/platform/me/progress');
  const data=projectResource(source(start.path),{items:[{courseTitleZh:'课程甲',titleZh:'第一课',progressBps:0}]});
  for(const [q,result] of [['目前课程的名字','课程甲'],['这节课的课时名称是什么？','第一课'],['进度是多少？','0%']]){
    const plan=advanceResourceRead(q,start)!;
    expect(plan.path).toBe(start.path);
    expect(resourceReply(plan,data,[],zh=>zh)).toBe(result);
  }
  expect(advanceResourceRead('其他人的课程名称',start)).toBeUndefined();
  expect(planResourceRead('查询王老师的讲师后台有效学员数')).toBeUndefined();
  expect(planResourceRead('能帮我查一下讲师后台的有效学员数吗？')?.projection).toEqual({kind:'column',field:'studentCount'});
});

it('resolves list and existence questions without silently dropping a user or filter',()=>{
  for(const [question,path] of [
    ['我的平台报名记录目前有哪些？','/v1/platform/competitions/me/entries'],
    ['我当前的课时任务列表有记录吗？','/v1/platform/me/lesson-tasks'],
    ['目前我的课时任务列表有内容吗？','/v1/platform/me/lesson-tasks'],
    ['打开我的讲师工作台查看学员数量','/v1/platform/instructor/dashboard'],
    ['查一查UWR中的mini-guildford-challenge','/v1/wca/world-bests'],
    ['找一下UWR中的3x3-oh-3bld','/v1/wca/world-bests'],
  ])expect(advanceResourceRead(question)?.path,question).toBe(path);
  for(const question of ['查看其他人的课时任务列表有内容吗','不要查我的平台报名记录','我的平台报名记录去年有哪些','打开他的讲师工作台查看学员数量'])
    expect(advanceResourceRead(question),question).toBeUndefined();
});

it('allows only reviewed display identifiers, with per-path shape validation',()=>{
  const path='/v1/membership/members';
  const read=(field:string,value:string)=>{
    const data=projectResource(source(path),{members:[{wcaId:value,id:value}]});
    return resourceReply({path,params:{},projection:{kind:'column',field}},data,[],zh=>zh);
  };
  expect(read('members[].wcaId','2019WANY36')).toBe('2019WANY36');
  expect(read('members[].wcaId','opaque')).toContain('无法确认');
  expect(read('members[].id','2019WANY36')).toContain('无法确认');
});

it('keeps complete long event slugs in explicit UWR searches',()=>{
  const id='large-cube-single-attempt-with-one-hand-and-feet';
  for(const ask of ['请查 UWR ','我想查站内 UWR 的 ','帮忙搜索 UWR：','查查本站 UWR 里的 '])
    expect(planResourceRead(ask+id)).toEqual({path:'/v1/wca/world-bests',params:{q:id}});
  expect(planResourceRead('我想查站内 UWR 的 '+id+' 同时查询我的成绩')).toBeUndefined();
});

it('keeps public frame counts separate from personal notes, sharing and attachment routes',()=>{
  const personal=source('/v1/timing-reviews/:person');
  expect(personal.access).toBe('login');
  expect(()=>bindResource(personal,{person:'mine'},false)).toThrow();
  expect(bindResource(source('/v1/timing-reviews/mine'),{},false)).toBe('/v1/timing-reviews/mine');
  const counts=source('/v1/timing-reports/:person/attempts');
  expect(counts.access).toBe('public');
  const result=projectResource(counts,[{attempt:1,seconds:0,notes:'private',files:[{id:'secret'}],
    screenshots:{id:'private'},publication:{reporter:'private'}}]);
  expect(result.cells.map(c=>c.value)).toEqual([1,0]);
  for(const path of ['/v1/timing-photos/inbox','/v1/timing-reviews/shares/photos',
    '/v1/timing-photos/media/:grant/:file/:part','/_internal/verify-walk','/_internal/verify-automation']){
    expect(()=>projectResource(source(path),{count:1})).toThrow();
  }
});
