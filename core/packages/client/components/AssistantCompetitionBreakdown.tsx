'use client';

import { useEffect, useState } from 'react';
import type * as GeoJSON from 'geojson';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { countryName } from '@cuberoot/shared/country-name';
import { tr, useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { CompactSelect } from './CompactSelect';
import MoreToggle from './MoreToggle';
import { LoadingIndicator } from './LoadingIndicator';

type Outline={code:string;path:string};
let outlines:Promise<Outline[]>|undefined;
function loadOutlines() {
  // Match the base geography and corrections used by the competition globe.
  return outlines ??= Promise.all(['/countries-110m.geojson','/cn_disputed_patches.geojson'].map(async url=>{
    const response=await fetch(url);
    if(!response.ok) throw new Error('Map unavailable');
    const {features}:GeoJSON.FeatureCollection=await response.json();
    return features.flatMap(({geometry,properties})=>{
      const rings=geometry.type==='MultiPolygon' ? geometry.coordinates.flat() :
        geometry.type==='Polygon' ? geometry.coordinates : [];
      const path=rings.map(ring=>'M'+ring.map(([x,y])=>(x+180).toFixed(2)+','+(90-y).toFixed(2)).join(' ')+'Z').join('');
      return path ? [{code:String(properties?.ISO_A2),path}] : [];
    });
  })).then(parts=>parts.flat()).catch(error=>{outlines=undefined;throw error;});
}

function HostMap({counts}:{counts:Record<string,number>}) {
  const zh=useLang()==='zh';
  const [all,showAll]=useState(false);
  const [areas,setAreas]=useState<Outline[]>();
  useEffect(()=>{
    let active=true;
    void loadOutlines().then(rows=>{if(active)setAreas(rows);},()=>{if(active)setAreas([]);});
    return ()=>{active=false;};
  },[]);
  const hosts=Object.entries(counts).filter(([code,n])=>/^[A-Z]{2}$/.test(code) && Number.isSafeInteger(n) && n>0)
    .sort((a,b)=>b[1]-a[1]);
  if(!hosts.length) return null;
  const maximum=hosts[0][1];
  return <figure className="assistant-host-preview">
    {!!areas?.length && <figcaption>{tr({zh:'全部项目按举办地统计，颜色越深场数越多',en:'All events by host. Deeper shading means more competitions.'})}</figcaption>}
    {!areas ? <LoadingIndicator/> : areas.length>0 && <svg viewBox="0 0 360 155" aria-hidden="true">
      {areas.map(({code,path},index)=><path key={index} d={path} fillRule="evenodd"
        fill={counts[code] ? 'var(--accent)' : 'var(--muted-foreground)'}
        fillOpacity={counts[code] ? .35+.65*Math.sqrt(counts[code]/maximum) : .15}>
        {counts[code] && <title>{countryName(code,zh)+' '+counts[code]}</title>}
      </path>)}
    </svg>}
    <ol>{(all ? hosts : hosts.slice(0,6)).map(([code,n])=><li key={code}><span>{countryName(code,zh)}</span><strong>{n}</strong></li>)}</ol>
    {hosts.length>6 && <MoreToggle expanded={all} onToggle={()=>showAll(!all)}>
      {all ? tr({zh:'收起',en:'Show less'}) : tr({zh:`查看全部 ${hosts.length} 个举办地`,en:`Show all ${hosts.length} hosts`})}
    </MoreToggle>}
  </figure>;
}

export default function AssistantCompetitionBreakdown({byHost,byEvent,eventCoverage,total}:{
  byHost?:Record<string,number>; byEvent?:Record<string,number>;eventCoverage?:number;total:number;
}) {
  const [open,setOpen]=useState(false);
  const [selected,select]=useState('333');
  const zh=useLang()==='zh';
  const events=WCA_EVENT_ORDER.filter(id=>byEvent && byEvent[id]>0);
  const event=events.find(id=>id===selected) ?? events[0];
  const n=event && byEvent?.[event];
  if(!byHost && !event) return null;
  return <details className="assistant-breakdown" onToggle={e=>setOpen(e.currentTarget.open)}>
    <MoreToggle as="summary">{tr(byHost && event ? {zh:'项目与举办地分布',en:'Events and hosts'} :
      byHost ? {zh:'举办地分布',en:'Host breakdown'} : {zh:'按项目查看',en:'By event'})}</MoreToggle>
    {open && <>
      {!!n && <div className="assistant-count-query">
        <CompactSelect<string> showArrow keyboardListNavigation popupClassName="site-assistant-menu"
          ariaLabel={tr({zh:'比赛项目',en:'Competition event'})} value={event} label={eventDisplayName(event,zh)}
          items={events.map(value=>({value,label:eventDisplayName(value,zh)}))} onChange={select}/>
        <span aria-live="polite">{tr({zh:`有 ${n} 场设置此项目`,en:`Offered at ${n} competitions`})}</span>
      </div>}
      {!!eventCoverage && eventCoverage<total && <small>{tr({
        zh:`按有完整项目清单的 ${eventCoverage} 场统计，其余 ${total-eventCoverage} 场未列出完整项目，可能包含已取消的比赛。`,
        en:`Based on ${eventCoverage} complete event lists. The other ${total-eventCoverage} listings lack complete schedules and may include cancelled competitions.`,
      })}</small>}
      {byHost && <HostMap counts={byHost}/>}
    </>}
  </details>;
}
