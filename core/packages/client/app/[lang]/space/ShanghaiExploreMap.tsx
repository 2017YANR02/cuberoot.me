import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Crosshair, Minus, Plus } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import type { Navigation, SpaceScene } from './space-scene';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { bridgeRoadSegments, type BridgeRoadSegment } from './space-shanghai-bridge-roam';
import { promenadeExit } from './space-shanghai-dongchang-lanes';
import { isShanghaiWalkway } from './space-shanghai-streets';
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
    let tx=Infinity,tz=Infinity,level=Infinity,stamp=-Infinity;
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
      const floor=mode==='walk' ? location.y-1.65 : mode==='drone' ? Infinity : location.y;
      if (Math.max(Math.abs(x-tx),Math.abs(z-tz))*scale>106 || Math.abs(floor-level)>2) {
        level=floor;
        tx=x;tz=z;
        palette=Object.fromEntries(['background','foreground','signal-success','signal-info','signal-warning','accent'].map(name=>[name,color(name)]));
        map.fillStyle=palette.background;map.fillRect(0,0,512,512);
        map.save();
        map.globalAlpha=.055;map.fillStyle=palette.foreground;map.fillRect(0,0,512,512);
        map.translate(256,256);map.scale(scale,scale);map.translate(-x,-z);
        const shapes=paths(terrain,x,z,512/scale,mode!=='drone',floor);
        for (const [key,token,opacity] of [['green','signal-success',.25],['building','foreground',.14],['water','signal-info',.46]] as const) {
          if (mode==='drone' && key==='building') continue;
          map.globalAlpha=opacity;map.fillStyle=palette[token];map.fill(shapes[key],'evenodd');
          if (key==='building') map.fill(shapes.structures);
        }
        map.lineJoin='round';map.lineCap='round';
        // Widths are in the 256 px dial, independent of world zoom. Keep
        // the street visible over the outline of an overhead crossing.
        const stroke=(path:Path2D,ink:string,width:number,alpha:number,dash=false)=>{
          map.strokeStyle=palette[ink];map.globalAlpha=alpha;map.lineWidth=width/scale;
          map.setLineDash(dash ? [4/scale,5/scale] : []);map.stroke(path);
        };
        const driving=mode==='car'||mode==='motorcycle';
        // Clip the accent to dry land: shared polygon edges are not quays.
        const shore=new Path2D(shapes.water);
        shore.rect(x-256/scale,z-256/scale,512/scale,512/scale);
        map.save();map.clip(shore,'evenodd');stroke(shapes.water,'signal-info',4.5,.94);map.restore();
        stroke(shapes.overhead,'foreground',7.6,.96);
        stroke(shapes.overhead,'signal-warning',7.6,.72);
        stroke(shapes.overhead,'background',3.2,.85);
        stroke(shapes.paths,'foreground',2.6,driving ? .53 : .78,true);
        stroke(shapes.cycles,'foreground',3.3,.74);
        stroke(shapes.cycles,'signal-success',3.3,.84);
        stroke(shapes.roads,'background',6.4,.85);
        stroke(shapes.main,'background',8.8,.9);
        stroke(shapes.roads,'foreground',4,.79);
        stroke(shapes.main,'foreground',6.4,.94);
        stroke(shapes.bridges,'background',9,.95);
        stroke(shapes.bridges,'foreground',6.2,.95);
        stroke(shapes.bridges,'signal-warning',6.2,.78);
        stroke(shapes.spans,'background',6.2,.9);
        stroke(shapes.spans,'foreground',4.1,.95,true);
        stroke(shapes.spans,'signal-warning',4.1,.78,true);
        stroke(shapes.cycleSpans,'foreground',7,.95);
        stroke(shapes.cycleSpans,'signal-warning',7,.78);
        stroke(shapes.cycleSpans,'background',3,.86);
        map.restore();
      }
      ctx.clearRect(0,0,el.width,el.height);
      ctx.save();ctx.translate(128,128);
      ctx.drawImage(tile,Math.round((tx-x)*scale-256),Math.round((tz-z)*scale-256));
      const {foreground,background,accent}=palette;
      ctx.lineJoin='round';ctx.textAlign='center';ctx.font='700 23px system-ui';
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
      // The cone follows the camera. The arrow keeps the vehicle's heading while looking back.
      const {viewYaw,halfFov}=location;
      ctx.fillStyle=palette['signal-info'];
      ctx.save();ctx.rotate(-viewYaw);ctx.globalAlpha=.19;
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,68,-Math.PI/2-halfFov,-Math.PI/2+halfFov);
      ctx.closePath();ctx.fill();
      ctx.globalAlpha=.9;ctx.strokeStyle=palette['signal-info'];ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,68,-Math.PI/2-halfFov,-Math.PI/2+halfFov);ctx.stroke();ctx.restore();
      ctx.rotate(-yaw);ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(14,13);
      ctx.lineTo(0,8);ctx.lineTo(-14,13);ctx.closePath();
      ctx.lineWidth=6;ctx.strokeStyle=background;ctx.stroke();ctx.fill();ctx.restore();
    };
    const refresh=()=>{stamp=-Infinity;tx=Infinity;paint(performance.now());};
    const scheme=matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change',refresh);
    const theme=new MutationObserver(refresh);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','data-palette','data-palette-scheme']});
    refresh();app.mapFrame=paint;
    return ()=>{
      scheme.removeEventListener('change',refresh);
      theme.disconnect();if (app.mapFrame===paint) app.mapFrame=undefined;
    };
  },[scene,mode,pin]);
  const label=tr({zh:'打开上海地图',en:'Open Shanghai map'});
  return <button type="button" className="space-mini-map" aria-keyshortcuts="G" aria-label={label} title={label+' (G)'}
    data-space-panel="map" onClick={open}>
    <canvas ref={canvas} width={256} height={256}/>
    <span ref={distance} hidden aria-live="polite" aria-atomic="true" />
  </button>;
}

// Index cheap bounds once. Creating one giant Path2D for all of Shanghai
// blocked the first journey even when the mini-map covered only one street.
// Keep paths in world metres, including entire crossed rings and road joints.
type Layer = 'building'|'structures'|'green'|'water'|'roads'|'bridges';
type Ring = [number,number][];
type Street = {role:'roads'|'main'|'paths'|'cycles'|'bridges'|'spans'|'cycleSpans';
  parts?:BridgeRoadSegment[];exit?:ReturnType<typeof promenadeExit>};
const cache=new WeakMap<ShanghaiTerrain,ReturnType<typeof indexSurvey>>();
function indexSurvey(terrain:ShanghaiTerrain) {
  const shapes:{layer:Layer;points:Ring;holes?:Ring[];street?:Street;x0:number;z0:number;x1:number;z1:number}[]=[];
  const add=(layer:Layer,points:Ring,holes?:Ring[],street?:Street)=>{
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const [x,z] of points) {
      x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);
    }
    shapes.push({layer,points,holes,street,x0,z0,x1,z1});
  };
  const extra=new Map(terrain.additionalBuildings.map(p=>[p.id,p]));
  for (const p of terrain.polygons) {
    extra.delete(p.id);
    add(p.kind,p.points,p.holes);
  }
  // Overlapping walls and columns use nonzero winding, separate from OSM
  // footprints and their even-odd courtyard holes.
  for (const part of extra.values()) add('structures',part.points);
  terrain.forEachRoad((road,heights)=>{
    const bike=road.kind==='cycleway',foot=isShanghaiWalkway(road);
    const role=road.bridge ? bike ? 'cycleSpans' : foot ? 'spans' : 'bridges'
      : bike ? 'cycles' : foot ? 'paths' : road.width>=9 ? 'main' : 'roads';
    // Dongchang has separate walking and cycling decks, ramp and stairs.
    // Match the player's surveyed geometry without changing the expanded map.
    const parts=road.bridge ? bridgeRoadSegments([road],heights?[heights]:[]) : undefined;
    add(road.bridge?'bridges':'roads',road.points,undefined,{role,parts,exit:bike?promenadeExit(road):undefined});
  });
  return shapes;
}
function paths(terrain:ShanghaiTerrain,x:number,z:number,span:number,buildings:boolean,floor?:number) {
  let shapes=cache.get(terrain);
  if (!shapes) { shapes=indexSurvey(terrain);cache.set(terrain,shapes); }
  const result={building:new Path2D(),structures:new Path2D(),green:new Path2D(),
    water:new Path2D(),roads:new Path2D(),bridges:new Path2D(),main:new Path2D(),paths:new Path2D(),
    cycles:new Path2D(),spans:new Path2D(),cycleSpans:new Path2D(),overhead:new Path2D()};
  const trace=(path:Path2D,points:Ring,closed:boolean)=>{
    if (!points.length) return;
    path.moveTo(points[0][0],points[0][1]);
    for (let i=1;i<points.length;i++) path.lineTo(points[i][0],points[i][1]);
    if (closed) path.closePath();
  };
  // Include round stroke caps even if the road centre falls just outside.
  const radius=span*.52+5;
  for (const shape of shapes) {
    if (shape.x0>x+radius || shape.x1<x-radius || shape.z0>z+radius || shape.z1<z-radius) continue;
    const {layer,points,holes,street}=shape;
    if (street&&floor!==undefined) {
      const {parts,role,exit}=street;
      if (parts?.length) {
        let last:BridgeRoadSegment|undefined,previous:Path2D|undefined;
        for (const part of parts) {
          const line=Math.min(part.from,part.to)>floor+2.4 ? result.overhead :
            part.access==='walk'||part.access==='steps' ? result.spans : result[role];
          if (!last||previous!==line||last.b[0]!==part.a[0]||last.b[1]!==part.a[1]) line.moveTo(...part.a);
          line.lineTo(...part.b);last=part;previous=line;
        }
      } else {
        trace(result[role],exit?[exit.end,...points.slice(exit.i+1)]:points,false);
      }
      continue;
    }
    if (!buildings && (layer==='building' || layer==='structures')) continue;
    trace(result[layer],points,layer!=='roads' && layer!=='bridges');
    if (holes) for (const hole of holes) trace(result[layer],hole,true);
  }
  return result;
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
  const shapes=useMemo(()=>origin && paths(origin.terrain,view.x,view.z,view.span,view.span<=5400),[origin,view]);
  useEffect(()=>{
    const el=canvas.current, ctx=el?.getContext('2d');
    if (!origin || !shapes || !el || !ctx) return;
    const tokens=getComputedStyle(el);
    const color=(key:string)=>tokens.getPropertyValue('--'+key).trim();
    const scale=W/view.span;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.lineJoin='round';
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
    ctx.textAlign='center';ctx.font='600 12px system-ui';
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
          if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229 ||
              e.metaKey || e.ctrlKey || e.altKey) return;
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
