'use client';

import { useEffect, useState } from 'react';
import { FUN_STATS, funStatsPath, type FunBoard } from '@cuberoot/shared/site-assistant';
import { apiUrl } from '@/lib/api-base';
import { useT } from '@/hooks/useT';
import { useFlagData } from '@/hooks/useFlagData';
import { FunStatTable, type ApiResp } from './wca-stats/FunStatTable';
import '../app/[lang]/wca/fun-stats/fun_stats.css';

export default function AssistantFunBoard({board}:{board:FunBoard}) {
  const t=useT();
  useFlagData('names');
  const stat=FUN_STATS.find(item=>item.id===board.id);
  const [revision,refresh]=useState(0);
  const [state,setState]=useState<{path:string;result?:ApiResp}>();
  const path=stat&&funStatsPath(stat,{...board,size:100,selEvents:new Set(),availableEvents:new Set()});
  useEffect(()=>{
    if(!path)return;
    const controller=new AbortController();
    fetch(apiUrl(path),{signal:controller.signal}).then(async response=>{
      if(!response.ok)throw Error('Unavailable');
      const result=await response.json();
      if(result.error||!Array.isArray(result.rows)||result.rows.some((r:unknown)=>!r||typeof r!=='object'))throw Error('Invalid board');
      if(!controller.signal.aborted)setState({path,result});
    }).catch(()=>{if(!controller.signal.aborted)setState({path});});
    return ()=>controller.abort();
  },[path,revision]);
  if(!stat||!path)return null;
  if(!state||state.path!==path)return <p role="status">{t('正在读取最新榜单…','Loading current standings…')}</p>;
  const data=state.result;
  if(!data)return <button type="button" onClick={()=>{setState(undefined);refresh(i=>i+1);}}>{t('榜单读取失败，点击重试','Unable to load standings. Retry')}</button>;
  const rows=(data.rows??[]).slice(0,board.limit??10);
  return <div style={{minWidth:0,overflowX:'auto'}}>
    <p>{[stat.needsYear&&data.year,t('本页显示','Showing'),rows.length,t('条','rows'),
      data.total!==undefined&&t('共','of'),data.total].filter(x=>x!==false&&x!=null).join(' ')}</p>
    <FunStatTable stat={stat} rows={rows} resp={data} isZh={t('zh','en')==='zh'}
      kind={board.typeAvg?'average':'single'} event={board.event} sort={board.sort}/>
  </div>;
}
