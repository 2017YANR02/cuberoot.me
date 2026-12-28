'use client';

import {Copy} from '@app-foundation/icons/lucide';
import AppLink from './AppLink';
import {CopySuccessIcon} from './CopySuccessIcon';
import {useCopy} from '@/hooks/useCopy';
import {useEffect,useMemo,useRef,useState} from 'react';
import {assistantResources,type ResourcePlan,type AssistantResource} from '@cuberoot/shared/site-assistant';
import {useT} from '@/hooks/useT';
import {authHeaders} from '@/lib/admin-api';
import {apiUrl} from '@/lib/api-base';
import {getAuthUser,getRolePreview,hasAdminAccess} from '@/lib/auth-store';
import {sessionFetch} from '@/lib/session-fetch';
import {readerIdentity} from '@/lib/assistant-reader-identity';
import {bindResource,projectResource,readResourceResponse,resourceArgs,type Snapshot} from '@/lib/assistant-resource-reader';
import {resourceReply,resourceSummary} from '@/lib/assistant-resource-summary';

const resourceRequired:Record<string, string[]>={
  '/v1/wca/rank-for':['event','centis'],
  '/v1/wca/comp/:id/trip':['origin'],
  '/v1/quiz/questions':['level'],
  '/v1/contests':['view'],
  '/v1/alg/lsll/htm':['keys'],
  '/v1/nemesizer/person':['wcaId'],
  '/v1/nemesizer/nemeses':['wcaId'],
  '/v1/nemesizer/h2h':['p1','p2'],
  '/v1/recon/cubing-attempts':['event','round','personId'],
  '/v1/recon/wca-attempts':['compId','personId'],
  '/v1/recon/search-solvers':['q'],
  '/v1/recon/method-cube-history':['wcaId','event'],
  '/v1/recon/wca-results':['compId','wcaEvent'],
  '/v1/wca/translations':['q'],
  '/v1/teaching/organizations/:orgSlug/groups/:groupId/session-roster':['startsAt'],
  '/v1/teaching/organizations/:orgSlug/session-roster':['startsAt'],
  '/v1/workspace/contract-preview':['id','version'],
  '/v1/workspace/detail':['id'],
  '/v1/workspace/hub-search':['q'],
  '/v1/workspace/work-calendar':['from','to'],
};
// Retain a fresh read only for the mounted turn and the session that sent it.
// A history render, quote or account switch must never reissue a private GET.
export function LocalResourceReply({plan,sentBy}:{plan:ResourcePlan;sentBy:string|null}){
  const t=useT();
  const [owner]=useState(sentBy);
  const resource=assistantResources.find(r=>r.path===plan.path);
  if(!owner||!resource||resource.mode!=='read'||resource.access==='proof'||(resource.access==='admin'&&(!hasAdminAccess(getAuthUser())||plan.projection?.kind!=='column'))||readerIdentity()!==owner||typeof window==='undefined'||window.self!==window.top)
    return <p>{t('请使用原账号重新查询这条记录。','Ask again from the original account to refresh this record.')}</p>;
  return <ResourceRead resource={resource} initial={plan} owner={owner}/>;
}

function ResourceRead({resource,owner,initial}:{resource:AssistantResource;owner:string;initial:ResourcePlan}){
  const t=useT();
  const request=useRef<AbortController|null>(null);
  const params=initial.params;
  const [result,set]=useState<Snapshot|string>();
  const start=useRef<(()=>Promise<void>)|undefined>(undefined);
  const {copy,copied}=useCopy();
  const [hidden,hideReply]=useState(false);
  const clear=()=>{
    start.current=undefined;
    request.current?.abort();
    request.current=null;set(undefined);
  };
  useEffect(()=>{
    const hide=()=>{clear();hideReply(true);};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',hide);
    const timer=window.setInterval(()=>{if(readerIdentity()!==owner)hide();},1000);
    return ()=>{
      request.current?.abort();
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',hide);
      window.clearInterval(timer);
    };
  },[owner]);
  const keys=resourceArgs(resource);
  const required=new Set([...keys,...(resourceRequired[resource.path]??[])]);
  const read=async()=>{
    clear();
    if(document.hidden||readerIdentity()!==owner){hideReply(true);return;}
    if(resource.path==='/v1/recon/cubing-attempts'&&!params.compId?.trim()&&!params.slug?.trim()){
      set(t('请填写比赛 ID 或赛事网址中的比赛简称。','Enter a competition ID or the slug from its URL.'));return;
    }
    if(resource.path.endsWith('/teacher-assignments')&&!!params.groupId?.trim()===!!params.studentId?.trim()){
      set(t('请只填班级或学员其中一项。','Enter either the group or student identifier.'));return;
    }
    if(getRolePreview()){set(t('请切回本人账号后读取。','Switch back to your own account to read.'));return;}
    let path:string;
    try{path=bindResource(resource,params,hasAdminAccess(getAuthUser()));}
    catch{set(t('请检查标识和筛选条件。','Check the identifiers and filters.'));return;}
    const current=request.current=new AbortController();
    const signal=AbortSignal.any([current.signal,AbortSignal.timeout(15000)]);
    const valid=()=>!current.signal.aborted&&!document.hidden&&readerIdentity()===owner;
    try{
      const headers=authHeaders(false);
      if(resource.access!=='public'&&!headers.Authorization)throw Error('No session');
      const response=await sessionFetch(apiUrl(path),{headers,cache:'no-store',method:'GET',signal,redirect:'error'});
      if(!valid())return;
      if(response.status===401||response.status===403){
        set(t('当前账号无权读取或登录已过期。','Access denied or session expired.'));return;
      }
      if(response.status===404){
        set(t('当前条件下未找到可见记录，请核对标识或访问权限。','No visible record found. Check the identifier and access.'));return;
      }
      if(response.status===502||response.status===503){
        set(t('数据源暂时不可用，请稍后重试。','Data source temporarily unavailable. Try again later.'));return;
      }
      const data=await readResourceResponse(response);
      if(valid())set(projectResource(resource,data));
    }catch(error){
      if(valid())set(error instanceof RangeError?t('结果过大，请缩小范围。','Too much data. Narrow your filters.'):
        t('未取得数据，请检查条件或打开原页核实。','No data received. Verify filters or check the source page.'));
    }finally{
      if(request.current===current)request.current=null;
    }
  };
  // A deferred one-shot also avoids duplicate reads in React Strict Mode.
  const [initialRead]=useState(()=>[...required].some(k=>!params[k]?.trim())?undefined:read);
  useEffect(()=>{
    start.current=initialRead;
    const id=window.setTimeout(()=>{const run=start.current;start.current=undefined;void run?.();},0);
    return ()=>window.clearTimeout(id);
  },[initialRead]);
  const snapshot=typeof result==='object'?result:undefined;
  const summary=useMemo(()=>snapshot&&!initial.projection&&!initial.detail&&!initial.focus&&resource.path!=='/v1/platform/competitions/:id/results'?resourceSummary(resource.path,snapshot,t):[],[snapshot,resource.path,initial,t]);
  const text=!initialRead?t('请补充查询所需的信息。','Please specify what to look up.'):
    hidden?t('请重新查询以查看最新记录。','Ask again to refresh this record.'):
      typeof result==='string'?result:snapshot?resourceReply(initial,snapshot,summary,t):
      t('正在查询…','Checking…');
  return <>
    <p data-private="true" aria-busy={!!initialRead&&!result&&!hidden} style={{whiteSpace:'pre-wrap'}}>{text}
      {!hidden&&snapshot&&summary.length>0&&resource.path==='/v1/membership/gallery'&&<>
        {' '}<AppLink href="/gallery" prefetch={false} className="site-assistant-inline-link">{t('查看公开照片','View public photos')}</AppLink>
      </>}
    </p>
    {snapshot&&!hidden&&<div className="site-assistant-response-actions assistant-answer-toolbar">
      <button type="button" className="site-assistant-action" aria-label={copied?t('已复制','Copied'):t('复制','Copy')}
        onClick={()=>{if(readerIdentity()===owner&&!document.hidden)void copy(text);}}>
        {copied?<CopySuccessIcon size={18}/>:<Copy size={18}/>}
      </button>
    </div>}
  </>;
}
