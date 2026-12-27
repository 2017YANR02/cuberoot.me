'use client';
import {useEffect,useState} from 'react';
import {readPodium,type PodiumRequest} from '@/lib/assistant-podium';
import {tr} from '@/i18n/tr';
import AssistantResultsTable from './AssistantResultsTable';
import AppLink from './AppLink';

export default function AssistantPodium({request,lang}:{request:PodiumRequest;lang:'zh'|'en'}){
  const [value,setValue]=useState<Awaited<ReturnType<typeof readPodium>>|null>();
  const {id,event,title,limit}=request;
  useEffect(()=>{
    const ctrl=new AbortController();
    setValue(undefined);
    // React can discard a mount before its first paint. Don't start credentialed reads for it.
    queueMicrotask(()=>{
      if(ctrl.signal.aborted)return;
      void readPodium({id,event,title,limit},lang,ctrl.signal).then(data=>{
        if(!ctrl.signal.aborted)setValue(data);
      }).catch(()=>{if(!ctrl.signal.aborted)setValue(null);});
    });
    return ()=>ctrl.abort();
  },[id,event,title,limit,lang]);
  return <div data-podium="" aria-busy={value===undefined}>
    {value===undefined ? <p role="status">{tr({zh:'正在核对决赛成绩…',en:'Checking final results…'})}</p> :
      value?.table ? <>
        {value.stale && <p>{tr({zh:'当前显示上次成功读取的成绩，可能已有更新。',en:'Showing the last available snapshot. Results may have changed.'})}</p>}
        {value.live && <p>{tr({zh:'以下为赛事现场成绩，正式发布时可能调整。',en:'Live results may change before official publication.'})}</p>}
        <AssistantResultsTable table={value.table} lang={lang}/>
        {!!value.pending && <p>{tr({zh:'部分项目尚无可核实的决赛结果。',en:'Some events do not yet have verified final results.'})}</p>}
      </> : <p>{value===null ? tr({zh:'暂时无法读取赛事页，请打开原页核对。',en:'Could not read the competition page. Check it directly.'}) :
        value.absent ? tr({zh:'赛事页未列出该项目。',en:'This event is not listed.'}) :
        tr({zh:'该项目暂时没有可核实的决赛名次。',en:'No verified final placing is available yet.'})}
        {' '}<AppLink href={'/wca/comp/'+id} className="site-assistant-inline-link">{title}</AppLink></p>}
  </div>;
}
