import { type OwnerDataRequest, organizationViews } from '@cuberoot/shared/site-assistant';
import { PlatformPermissionError } from './platform-gateway';
import { getAuthUser } from './auth-store';

type Translate = (zh:string, en:string)=>string;
type Page<T>={items:T[];total:number;page:number;pageSize:number};
type OrgKey=keyof typeof organizationViews;
export const isOrgKey=(key:OwnerDataRequest['key']):key is OrgKey=>Object.hasOwn(organizationViews,key);

// Recheck the actor on each page. Never merge pages from two sessions.
// A truncated page cannot stand in for an aggregate.
export async function collectionRows<T>(load:(page:number)=>Promise<Page<T>>,id:(row:T)=>number|string,
  project:(row:T)=>string[],signal:AbortSignal,uid:number,count:boolean,t:Translate){
  const rows:string[][]=[];
  const seen=new Set<string|number>();
  let total:number|undefined, size:number|undefined;
  for(let page=1;page<=100;page++){
    signal.throwIfAborted();
    if(getAuthUser()?.uid!==uid)throw new PlatformPermissionError(403);
    const result=await load(page);
    signal.throwIfAborted();
    if(getAuthUser()?.uid!==uid)throw new PlatformPermissionError(403);
    total??=result.total;
    size??=result.pageSize;
    if(!Number.isSafeInteger(total)||total<0||result.total!==total||!Number.isSafeInteger(size)||size<1||
        result.pageSize!==size||result.page!==page||result.items.length!==Math.min(size,total-rows.length))throw Error('Inconsistent collection');
    if(count)return [[t('共','Total'),String(total)]];
    for(const item of result.items){
      const key=id(item);
      if(key==null||seen.has(key))throw Error('Overlapping collection');
      seen.add(key);
      rows.push(project(item));
    }
    if(total===rows.length)return rows;
  }
  throw Error('Narrow the collection');
}

export async function teachingRows(key:OrgKey,slug:string|undefined,count:boolean,t:Translate,signal:AbortSignal,uid:number){
  const api=await import('./teaching-saas-api');
  // The slug comes from a current, server-issued membership list. It is
  // never inferred from a prompt, a stored turn or another account.
  const options=await api.listTeachingOrganizations();
  signal.throwIfAborted();
  if(getAuthUser()?.uid!==uid)throw new PlatformPermissionError(403);
  const org=options.find(o=>o.slug===slug);
  if(!org||!/^[a-zA-Z0-9_-]+$/.test(org.slug))throw new PlatformPermissionError(403);
  const fetchRows=<T>(getPage:(slug:string,page:number,size:number)=>Promise<Page<T>>,id:(r:T)=>string|number,map:(r:T)=>string[])=>
    collectionRows(page=>getPage(org.slug,page,25),id,map,signal,uid,count,t);
  switch(key){
    case 'org-operations':{
      const {range,sessions,attendance,packages,training,creditConsumption,teacherLoad}=await api.getTeachingOperationsOverview(org.slug);
      return [
        [org.name,range.fromDate,'–',range.throughDate,range.timezone],
        [t('课次','Sessions'),String(sessions.total),t('待上课','Scheduled'),String(sessions.scheduled),
          t('进行中','In progress'),String(sessions.inProgress),t('已完成','Completed'),String(sessions.completed),
          t('已取消','Cancelled'),String(sessions.cancelled)],
        [t('考勤','Attendance'),String(attendance.total),t('应到','Expected'),String(attendance.expected),
          t('出席','Present'),String(attendance.present),t('迟到','Late'),String(attendance.late),
          t('缺勤','Absent'),String(attendance.absent),t('请假','Excused'),String(attendance.excused)],
        [t('有效课包','Active packages'),String(packages.active),t('余额不足','Low balance'),String(packages.lowBalance),
          t('即将到期','Expiring soon'),String(packages.expiringSoon)],
        [t('训练任务','Assignments'),String(training.assignments),t('学员目标','Targets'),String(training.studentTargets),
          t('已有提交','With evidence'),String(training.targetsWithEvidence)],
        ...creditConsumption.map(c=>[t('课消','Consumption'),c.creditType,c.amount,c.creditUnit]),
        ...teacherLoad.map(r=>[r.displayName,t('已完成课次','Completed sessions'),r.completedSessionCount+'/'+r.sessionCount]),
      ];
    }
    case 'org-dashboard':{
      const d=await api.getTeachingOrganizationDashboard(org.slug,signal);
      if(d.organization.id!==org.id)throw Error('Organization mismatch');
      const show=(n:number|null)=>n===null?t('不可见','Unavailable'):String(n);
      return [[org.name,d.today,t('成员','Members'),show(d.memberCount),t('学员','Students'),show(d.studentCount),
        t('班级','Classes'),show(d.groupCount),t('今日已完成课次','Sessions completed today'),show(d.completedCount)+'/'+show(d.sessionCount)],
        ...d.sessions.map(r=>[r.title,r.startsAt,r.endsAt,r.status]),
        ...(d.pendingLeaves?[[t('待处理请假','Pending leave'),String(d.pendingLeaves.count),d.pendingLeaves.title]]:[]),
        ...(d.pendingReviews?[[t('待批改','Pending reviews'),String(d.pendingReviews.count),d.pendingReviews.title]]:[]),
        ...(d.draftReports?[[t('周报草稿','Draft reports'),String(d.draftReports.count)]]:[])];
    }
    case 'org-reports':return fetchRows(api.listTeachingWeeklyReports,r=>r.id,r=>{
      if(r.organizationId!==org.id)throw Error('Organization mismatch');
      return [r.studentDisplayNameSnapshot,r.weekStart,r.weekEnd,r.status,r.teacherSummary,r.nextWeekPlan];
    });
    case 'org-audit':return fetchRows(api.listTeachingAuditEvents,r=>r.id,r=>[r.createdAt,r.actorDisplayName,r.action,r.outcome]);
    case 'org-summary':{
      const data=await api.getTeachingOrganizationSummary(org.slug);
      if(data.organization.id!==org.id)throw Error('Organization mismatch');
      const show=(n:number|null)=>n===null?t('不可见','Unavailable'):String(n);
      return [[org.name,t('成员','Members'),show(data.memberCount),t('学员','Students'),show(data.studentCount)]];
    }
    case 'org-students':return fetchRows(api.listTeachingStudents,r=>r.id,r=>[r.displayName,r.status,...r.groups.map(g=>g.groupName)]);
    case 'org-members':return fetchRows(api.listTeachingMembers,r=>r.userId,r=>[r.displayName,r.role,r.status]);
    case 'org-groups':return fetchRows(api.listTeachingGroups,r=>r.id,r=>[r.name,r.status,...r.leads.filter(l=>l.current).map(l=>l.displayName)]);
    case 'org-campuses':return fetchRows(api.listTeachingCampuses,r=>r.id,r=>[r.name,r.status,r.timezone??'']);
    case 'org-sessions':return fetchRows(api.listTeachingSessions,r=>r.id,r=>[r.title,r.groupName??'',r.startsAt,r.endsAt,r.status]);
    case 'org-packages':return fetchRows(api.listTeachingPackageProducts,r=>r.id,r=>[r.name,r.status,String(r.totalCredits),r.creditUnit]);
    case 'org-templates':return fetchRows(api.listTeachingTrainingTemplates,r=>r.id,r=>[r.name,r.description,r.status]);
    case 'org-assignments':return fetchRows(api.listTeachingTrainingAssignments,r=>r.id,r=>[r.title,r.status,r.instructions]);
  }
}
