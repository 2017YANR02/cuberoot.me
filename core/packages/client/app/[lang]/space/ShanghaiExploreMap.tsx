import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Crosshair, Minus, Plus } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import type { Navigation, SpaceScene } from './space-scene';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { regentEntrance } from './space-bund-regent-ground';

const labels = [
  [-1114,849,'丽晶酒店','Regent'],[-1268,900,'外白渡桥','Waibaidu'],[-1291,1390,'外滩','The Bund'],
  [-365,1280,'东方明珠','Oriental Pearl'],[218,1796,'金茂大厦','Jin Mao'],[206,1982,'上海中心','Shanghai Tower'],
  [-3837,9637,'油罐艺术中心','Tank Shanghai'],[174,5106,'南浦大桥','Nanpu Bridge'],[-2160,6928,'卢浦大桥','Lupu Bridge'],
] as const;
type Viewport = {x:number;z:number;span:number};
export type MapPinLocation={x:number;z:number};
const W=360,H=273;

export function ShanghaiMiniMap({scene,mode,pin,open}:{
  scene:RefObject<SpaceScene|null>;mode:Navigation;pin?:MapPinLocation;open:()=>void;
}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const distance=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const el=canvas.current,app=scene.current,ctx=el?.getContext('2d');
    if (!el || !ctx || !app) return;
    // Rasterise an overscanned neighbourhood only on crossing its margin.
    // The player marker follows rendered frames, without a timer or React updates.
    const tile=document.createElement('canvas');tile.width=tile.height=512;
    const map=tile.getContext('2d');
    if (!map) return;
    let tx=Infinity,tz=Infinity,stamp=-Infinity;
    const scale=mode==='walk' ? 1.95 : mode==='drone' ? .21 : mode==='ship' ? .36 : .94;
    const tokens=getComputedStyle(el);
    const color=(key:string)=>tokens.getPropertyValue('--'+key).trim();
    let palette:Record<string,string>={};
    const paint=(time:number)=>{
      if (time-stamp<65) return;
      const location=app.mapOrigin();
      if (!location) return;
      const {x,z,yaw,terrain}=location;
      stamp=time;
      if (Math.max(Math.abs(x-tx),Math.abs(z-tz))*scale>106) {
        tx=x;tz=z;
        palette=Object.fromEntries(['background','foreground','signal-success','signal-info','accent'].map(name=>[name,color(name)]));
        map.fillStyle=palette.background;map.fillRect(0,0,512,512);
        map.save();map.translate(256,256);map.scale(scale,scale);map.translate(-x,-z);
        const shapes=paths(terrain);
        for (const [key,token,opacity] of [['green','signal-success',.32],['building','foreground',.16],['water','signal-info',.52]] as const) {
          if (mode==='drone' && key==='building') continue;
          map.globalAlpha=opacity;map.fillStyle=palette[token];map.fill(shapes[key],'evenodd');
          if (key==='building') map.fill(shapes.structures);
        }
        map.lineJoin='round';map.lineCap='round';
        for (const [path,width] of [[shapes.roads,4],[shapes.bridges,7]] as const) {
          map.globalAlpha=.36;map.strokeStyle=palette.foreground;map.lineWidth=width/scale;map.stroke(path);
          map.globalAlpha=1;map.strokeStyle=palette.background;map.lineWidth=(width-2)/scale;map.stroke(path);
        }
        map.restore();
      }
      ctx.clearRect(0,0,el.width,el.height);
      ctx.save();ctx.translate(128,128);
      ctx.drawImage(tile,Math.round((tx-x)*scale-256),Math.round((tz-z)*scale-256));
      const {foreground,background,accent}=palette;
      ctx.lineJoin='round';ctx.textAlign='center';ctx.font='700 22px system-ui';
      ctx.lineWidth=6;ctx.strokeStyle=background;ctx.fillStyle=foreground;
      ctx.strokeText('N',0,-93);ctx.fillText('N',0,-93);
      const parked=terrain.parked?.center;
      if (parked) {
        const a=(parked.x-x)*scale,b=(parked.z-z)*scale;
        if (Math.hypot(a,b)>26 && Math.hypot(a,b)<116) {
          ctx.fillStyle=foreground;ctx.beginPath();ctx.arc(a,b,15,0,2*Math.PI);ctx.fill();
          ctx.fillStyle=background;ctx.fillText('P',a,b+8);
        }
      }
      const target=pin ?? (mode==='walk' && location.height<4 ? regentEntrance(x,z) : undefined);
      if (distance.current) distance.current.hidden=!target;
      if (target) {
        const dx=target.x-x,dz=target.z-z,d=Math.hypot(dx,dz);
        const f=Math.min(scale,103/Math.max(1,d)),a=dx*f,b=dz*f;
        const metres=d>=1000 ? (d/1000).toFixed(1)+' km' : Math.round(d)+' m';
        if (distance.current) distance.current.textContent=!pin ? tr({zh:'丽晶入口',en:'Regent entry'})+' '+metres :
          d<6 ? tr({zh:'已到达',en:'Arrived'}) : metres;
        ctx.save();
        ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.setLineDash([6,6]);
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(a,b);ctx.stroke();ctx.restore();
        ctx.fillStyle=accent;ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(a,b,10,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
      ctx.rotate(-yaw);
      ctx.fillStyle=palette['signal-info'];ctx.globalAlpha=.19;
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,68,-2.13,-1.01);ctx.closePath();ctx.fill();
      ctx.globalAlpha=1;ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(14,13);
      ctx.lineTo(0,8);ctx.lineTo(-14,13);ctx.closePath();
      ctx.lineWidth=5;ctx.strokeStyle=background;ctx.stroke();ctx.fill();ctx.restore();
    };
    const refresh=()=>{stamp=-Infinity;tx=Infinity;paint(performance.now());};
    const theme=new MutationObserver(refresh);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','data-palette','data-palette-scheme']});
    refresh();app.mapFrame=paint;
    return ()=>{theme.disconnect();if (app.mapFrame===paint) app.mapFrame=undefined;};
  },[scene,mode,pin]);
  const label=tr({zh:'打开上海地图',en:'Open Shanghai map'});
  return <button type="button" className="space-mini-map" aria-keyshortcuts="G" aria-label={label} title={label+' (G)'}
    data-space-panel="map" onClick={open}>
    <canvas ref={canvas} width={256} height={256}/>
    <span ref={distance} hidden aria-live="polite" aria-atomic="true" />
  </button>;
}

// Both map scales share the shipped survey. Release all paths with the city.
const cache=new WeakMap<ShanghaiTerrain,ReturnType<typeof buildPaths>>();
function paths(terrain:ShanghaiTerrain) {
  let result=cache.get(terrain);
  if (!result) { result=buildPaths(terrain);cache.set(terrain,result); }
  return result;
}
function buildPaths(terrain:ShanghaiTerrain) {
  const building=new Path2D(), green=new Path2D(), water=new Path2D(), roads=new Path2D(), bridges=new Path2D();
  const structures=new Path2D(), extra=new Map(terrain.additionalBuildings.map(p=>[p.id,p]));
  const trace=(path:Path2D,points:[number,number][])=>{
    path.moveTo(...points[0]);
    for (let i=1;i<points.length;i++) path.lineTo(...points[i]);
  };
  for (const polygon of terrain.polygons) {
    extra.delete(polygon.id);
    const path={building,green,water}[polygon.kind];
    trace(path,polygon.points); path.closePath();
    for (const hole of polygon.holes ?? []) {trace(path,hole);path.closePath();}
  }
  // Solid walls and columns overlap at joints. Fill them with nonzero winding
  // so those joints stay solid while OSM courtyards retain their even-odd holes.
  for (const part of extra.values()) {trace(structures,part.points);structures.closePath();}
  terrain.forEachRoad(road=>trace(road.bridge ? bridges : roads,road.points));
  return {building,structures,green,water,roads,bridges};
}

export function ShanghaiExploreMap({scene,mode,go,pin,mark}:{
  scene:RefObject<SpaceScene|null>;mode:Navigation;go:(x:number,z:number)=>void;
  pin?:MapPinLocation;mark:(p?:MapPinLocation)=>void;
}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const [origin,setOrigin]=useState<ReturnType<SpaceScene['mapOrigin']>>();
  const [view,setView]=useState<Viewport>({x:0,z:0,span:2600});
  const drag=useRef<{id:number;px:number;py:number;view:Viewport}|null>(null);
  useEffect(()=>{
    const location=scene.current?.mapOrigin();
    if (location) {
      setOrigin(location);
      setView({x:location.x,z:location.z,span:2600});
    }
  },[scene]);
  const shapes=useMemo(()=>origin && paths(origin.terrain),[origin]);
  useEffect(()=>{
    const el=canvas.current, ctx=el?.getContext('2d');
    if (!origin || !shapes || !el || !ctx) return;
    const tokens=getComputedStyle(el);
    const color=(key:string)=>tokens.getPropertyValue('--'+key).trim();
    const scale=W/view.span;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.fillStyle=color('background'); ctx.fillRect(0,0,W,H);
    ctx.save();
    ctx.translate(W/2,H/2);ctx.scale(scale,scale);ctx.translate(-view.x,-view.z);
    for (const [key,token,opacity] of [['building','foreground',.13],['green','signal-success',.34],['water','signal-info',.52]] as const) {
      if (key==='building' && view.span>5400) continue;
      ctx.fillStyle=color(token);ctx.globalAlpha=opacity;
      ctx.fill(shapes[key],'evenodd');
      if (key==='building') ctx.fill(shapes.structures);
    }
    ctx.strokeStyle=color('foreground');
    ctx.globalAlpha=.26;ctx.lineWidth=Math.max(2,.68/scale);ctx.stroke(shapes.roads);
    ctx.globalAlpha=.58;ctx.lineWidth=Math.max(4,1.32/scale);ctx.stroke(shapes.bridges);
    ctx.restore();
    const x=(u:number)=>W/2+(u-view.x)*scale, z=(v:number)=>H/2+(v-view.z)*scale;
    ctx.textAlign='center'; ctx.lineJoin='round';ctx.font='600 12px system-ui';
    const used:[number,number][]=[];
    for(const [u,v,zh,en] of labels) {
      const a=x(u), b=z(v);
      if (a<20 || a>W-20 || b<20 || b>H-8 || used.some(([cx,cy])=>Math.abs(cx-a)<88 && Math.abs(cy-b)<22)) continue;
      used.push([a,b]);
      const label=tr({zh,en});
      ctx.lineWidth=3;ctx.strokeStyle=color('background');ctx.strokeText(label,a,b-9);
      ctx.fillStyle=color('foreground');ctx.fillText(label,a,b-9);
    }
    ctx.beginPath();ctx.arc(x(origin.x),z(origin.z),5,0,2*Math.PI);
    ctx.fillStyle=color('signal-info');ctx.fill();ctx.strokeStyle=color('background');ctx.lineWidth=2;ctx.stroke();
    if (pin) {
      ctx.beginPath();ctx.arc(x(pin.x),z(pin.z),6,0,2*Math.PI);
      ctx.fillStyle=color('accent');ctx.fill();ctx.stroke();
    }
    ctx.font='600 11px system-ui';ctx.fillStyle=color('foreground');ctx.fillText('N',W-16,19);
    const metres=10**Math.floor(Math.log10(110/scale));
    ctx.strokeStyle=color('foreground');ctx.beginPath();ctx.moveTo(13,H-12);ctx.lineTo(13+metres*scale,H-12);ctx.stroke();
    ctx.textAlign='left';ctx.fillText(metres>=1000 ? metres/1000+' km' : metres+' m',13,H-18);
  },[view,origin,shapes,pin]);
  const zoom=(amount:number)=>setView(v=>({...v,span:Math.max(80,Math.min(20800,v.span*amount))}));
  const hint=tr({zh:'点地图或拖动选点，方向键可微调。',en:'Tap or drag the map. Use arrow keys to fine-tune.'});
  const action=mode==='motorcycle' ? tr({zh:'从这里骑摩托车',en:'Ride a motorcycle here'}) : mode==='bike' ? tr({zh:'从这里骑车',en:'Bike here'}) : mode==='car' ? tr({zh:'从这里开车',en:'Drive here'}) :
    mode==='ship' ? tr({zh:'在附近水域登船',en:'Board on nearby water'}) : mode==='drone' ? tr({zh:'飞到这里',en:'Fly here'}) : tr({zh:'从这里步行',en:'Walk here'});
  return <>
    <div className="space-map-surface">
      <canvas ref={canvas} width={W*2} height={H*2} tabIndex={0} aria-label={hint}
        onKeyDown={e=>{
          const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
          const dz=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
          if (dx || dz) {e.preventDefault();setView(v=>({...v,x:v.x+dx*v.span/48,z:v.z+dz*v.span/48}));}
          if (e.key==='+' || e.key==='=') zoom(.5);
          if (e.key==='-') zoom(2);
          if (e.key==='Enter') go(view.x,view.z);
        }}
        onPointerDown={e=>{
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current={id:e.pointerId,px:e.clientX,py:e.clientY,view};
        }}
        onPointerMove={e=>{
          const d=drag.current;
          if (!d || d.id!==e.pointerId) return;
          const scale=d.view.span/e.currentTarget.getBoundingClientRect().width;
          setView({...d.view,x:d.view.x-(e.clientX-d.px)*scale,z:d.view.z-(e.clientY-d.py)*scale});
        }}
        onPointerUp={e=>{
          const d=drag.current;
          if (!d || d.id!==e.pointerId) return;
          if (Math.hypot(e.clientX-d.px,e.clientY-d.py)<5) {
            const rect=e.currentTarget.getBoundingClientRect(), scale=d.view.span/rect.width;
            setView({...d.view,x:d.view.x+(e.clientX-rect.left-rect.width/2)*scale,
              z:d.view.z+(e.clientY-rect.top-rect.height/2)*scale});
          }
          drag.current=null;
        }} onLostPointerCapture={()=>{drag.current=null;}}/>
      <Crosshair aria-hidden="true" size={24}/>
    </div>
    <p className="space-note">{hint} {mode!=='drone' && mode!=='ship' && !origin?.terrain.passThrough &&
      tr({zh:'落点会避开楼体和水面。',en:'Landing avoids buildings and water.'})}</p>
    <div className="space-row">
      <button type="button" className="space-icon" aria-label={tr({zh:'缩小地图',en:'Zoom out map'})} disabled={view.span>=20800} onClick={()=>zoom(2)}><Minus size={18}/></button>
      <button type="button" className="space-icon" aria-label={tr({zh:'放大地图',en:'Zoom in map'})} disabled={view.span<=80} onClick={()=>zoom(.5)}><Plus size={18}/></button>
      <button type="button" className="space-icon" aria-label={tr({zh:'我的位置',en:'My position'})}
        onClick={()=>origin && setView({...view,x:origin.x,z:origin.z})}><Crosshair size={18}/></button>
      <button type="button" className="btn-primary space-map-go" disabled={!origin} onClick={()=>go(view.x,view.z)}>{action}</button>
    </div>
    {mode!=='orbit' && <div className="space-row">
      <button type="button" className="space-control" disabled={!origin} onClick={()=>mark({x:view.x,z:view.z})}>
        <Crosshair size={17}/>{tr({zh:'标记目的地',en:'Set waypoint'})}
      </button>
      {pin && <button type="button" className="space-control" onClick={()=>mark()}>{tr({zh:'移除标记',en:'Remove waypoint'})}</button>}
      <span className="space-note">{tr({zh:'小地图显示方向和直线距离。',en:'The minimap shows bearing and straight-line distance.'})}</span>
    </div>}
  </>;
}
