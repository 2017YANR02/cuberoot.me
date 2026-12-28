'use client';
import {readerIdentity} from '@/lib/assistant-reader-identity';
import { useEffect, useState } from 'react';
import {platformCollections,type OwnerDataRequest} from '@cuberoot/shared/site-assistant';
import { useAuthUser } from '@/lib/auth-store';
import { ACCOUNT_LOCATION_CHANGED } from '@/lib/account-locations';
import { isOrgKey } from '@/lib/assistant-collections';
import { readOwnerRows } from '@/lib/assistant-owner-data';
import { PlatformPermissionError } from '@/lib/platform-gateway';
import { useT } from '@/hooks/useT';
import AppLink from './AppLink';

// Render outside the quotable/exportable message. Reopening a private view
// revalidates access, including after tab suspension and account changes.
export default function AssistantOwnerView({request,latest}:{request:OwnerDataRequest;latest:boolean}){
  const t=useT();
  const user=useAuthUser();
  const [organizations,setOrganizations]=useState<{slug:string;name:string}[]>([]);
  const [selected,select]=useState('');
  const org=isOrgKey(request.key);
  const sensitive=org||request.key==='organizations'||request.key.startsWith('my-')||request.key==='recent-notices'||Object.hasOwn(platformCollections,request.key)||
    ['shipping-addresses','timer','marks','srs','account-notes','friends','incoming','outgoing','blocked','quiz','agenda'].includes(request.key)||!!request.fields?.some(f=>f==='birthDate'||f==='fullName'||f==='gender');
  const [expanded,setExpanded]=useState(!sensitive&&latest);
  const [owner]=useState(()=>readerIdentity(user));
  const [revision,setRevision]=useState(0);
  const [data,setData]=useState<string[][]|string>();
  useEffect(()=>{
    if(!expanded||!user?.uid||readerIdentity(user)!==owner)return;
    const userId=user.uid;
    let current:AbortController|undefined;
    function refresh(){
      current?.abort();
      setData(undefined);
      setOrganizations([]);
      if(document.hidden||!owner||readerIdentity()!==owner)return;
      const controller=current=new AbortController();
      const uid=userId;
      const load=async()=>{
        if(org&&!selected){
          const {listTeachingOrganizations}=await import('@/lib/teaching-saas-api');
          const options=await listTeachingOrganizations();
          if(controller.signal.aborted||readerIdentity()!==owner)return [];
          setOrganizations(options.map(({slug,name})=>({slug,name})));
          return [];
        }
        return readOwnerRows(request,t,controller.signal,uid,selected);
      };
      load().then(rows=>{
        if(!controller.signal.aborted&&readerIdentity()===owner)setData(rows);
      }).catch(error=>{
        if(controller.signal.aborted||readerIdentity()!==owner)return;
        setData(error instanceof PlatformPermissionError||[401,403].includes(error?.status)
          ?t('当前账号无权查看。','Access denied.')
          :t('暂时无法读取，请重试。','Could not read the data. Please retry.'));
      });
    }
    refresh();
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener(ACCOUNT_LOCATION_CHANGED,refresh);
    window.addEventListener('competition-follows-changed',refresh);
    return ()=>{
      current?.abort();
      document.removeEventListener('visibilitychange',refresh);
      window.removeEventListener(ACCOUNT_LOCATION_CHANGED,refresh);
      window.removeEventListener('competition-follows-changed',refresh);
    };
  },[owner,user,expanded,request,t,revision,org,selected]);
  if(!owner||readerIdentity(user)!==owner)return null;
  return <div className="site-assistant-owner" data-private="true">
    {!expanded?<button type="button" onClick={()=>setExpanded(true)}>{t('仅在本机查看最新数据','View current data privately')}</button>:<>
      {!data||typeof data==='string'?<p role="status">{data??t('正在读取…','Loading…')}</p>:
        org&&!selected&&organizations.length?<fieldset><legend>{t('请选择教学机构','Choose your organization')}</legend>
          {organizations.map(o=><button key={o.slug} type="button" onClick={()=>{setData(undefined);select(o.slug);}}>{o.name}</button>)}
        </fieldset>:data.length===0?<p>{t('没有匹配的记录。','No matching records.')}</p>:
        data.map((row,i)=><p key={i} style={{overflowWrap:'anywhere'}}>{request.key==='follows'&&/^[a-z0-9_-]+$/i.test(row[0]??'')
          ?<AppLink href={'/wca/comp/'+row[0]}>{row[0]}</AppLink>:row.join(' ')}</p>)}
      {org&&selected&&<button type="button" onClick={()=>{setData(undefined);select('');}}>{t('切换机构','Switch organization')}</button>}
      <button type="button" onClick={()=>{setData(undefined);setRevision(n=>n+1);}}>{t('刷新','Refresh')}</button>
      <button type="button" onClick={()=>{setData(undefined);setOrganizations([]);select('');setExpanded(false);}}>{t('隐藏','Hide')}</button>
    </>}
  </div>;
}
