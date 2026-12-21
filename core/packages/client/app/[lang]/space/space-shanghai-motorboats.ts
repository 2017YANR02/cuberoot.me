import * as THREE from 'three';
import type { CivicWorks } from './space-shanghai-civic';
import { localFace, panel, planPoint, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import { lift, member, railing, spanDeck } from './space-shanghai-walkway';

// No live vessel positions. Keep the mix of open and flybridge craft within
// the nine published berths. The four empty slips reveal the finger piers.
const pier=localFace(-.525,25.25,42.124*Math.PI/180);
const halfPitch=40/9;
const berths=[
  {slot:1,length:15.927,beam:4.551,bridge:true,paint:'white'},
  {slot:2,length:11.423,beam:3.621,bridge:false,paint:'navy'},
  {slot:4,length:14.617,beam:4.387,bridge:true,paint:'champagne'},
  {slot:6,length:12.824,beam:3.962,bridge:false,paint:'white'},
  {slot:8,length:16.362,beam:4.689,bridge:true,paint:'navy'},
];
const offsets=[
  [0,.753],[.029,.899],[.107,.977],[.308,1],[.542,.982],[.705,.909],[.777,.817],
  [.842,.675],[.901,.503],[.951,.31],[.986,.123],[1,.013],
];

export function mooredYachts({g,surface,finish}:CivicWorks) {
  const steel=surface('brushed-metal'),white=surface('warm-white-enamel'),navy=surface('dark-navy-metal');
  const champagne=finish('champagne hull',0xb89d7c,.467,.259,.135);
  const glass=finish('windscreen',0x183347,.612,.133,.143),rope=surface('teak-trim'),leather=surface('cream-stone');
  const teak=surface('teak-deck'),black=surface('black-rubber'),lit=surface('warm-linear');
  const deck=finish('step light',0x7dd5ee,.28,.177,1.437);
  for(const {slot,length,beam,bridge,paint} of berths) {
    const u=(slot-5)*halfPitch*2;
    const hull=paint==='navy'?navy:paint==='white'?white:champagne;
    const h=bridge?1.693:1.312;
    // The transom has a short swimming platform. Positive station is
    // towards open water. The XZ frame is right-handed throughout.
    const f:Face=(s,y,d=0)=>pier(u-d,y+.15,6.877+s);
    const side=(s:number,d:number,y:number,w:number,bow:number)=>offsets.map(([t,k])=>{
      const v=THREE.MathUtils.smoothstep(t,.68,1.01);
      return f(s+length*t-bow*v,y+v*.297*Math.max(0,y-.124),w*beam*.5*k*d);
    });
    const line=(s:number,y:number,w:number,bow:number)=>{
      const left=side(s,-1,y,w,bow),right=side(s,1,y,w,bow);
      return [...left,...right.reverse(),left[0]];
    };
    const keel=line(.443,-.863,.676,2.322),chine=line(.155,.127,.898,1.698);
    const bottom=line(.135,.232,.923,1.493),port=line(.046,h*.731,.988,.361);
    const sheer=line(0,h,1,0);
    ribbon(g,keel,chine,black); ribbon(g,chine,bottom,white);
    ribbon(g,bottom,port,hull); ribbon(g,port,sheer,white);
    ribbon(g,sheer,sheer.map(p=>lift(p,.085)),steel);
    const railEdge=(d:number)=>side(0,d,h,1,0).map(v=>lift(v,.083));
    const a=railEdge(-1),b=railEdge(1);
    ribbon(g,a,b,white);
    railing(g,steel,[...a.slice(2),...b.slice(2).reverse()],bridge?.737:.549,1.433);
    panel(g,f,[1.428,.184,beam*.872],[-.299,.508,0],white);
    panel(g,f,[1.316,.065,beam*.845],[-.338,.625,0],teak);
    for(const d of [-1,1]) {
      const crop=(y:number,w:number)=>side(.076,d,y,w,.663).slice(2,6);
      const A=crop(h*.492,.986), B=crop(h*.684,1.001);
      ribbon(g,d>0?B:A,d>0?A:B,glass);
      for(let i=0;i<3;i++) {
        const s=.278+i*.122;const z=d*beam*.5;
        const base=f(s*length,h*.723,z+d*.062);
        member(g,rope,f(s*length,h+.619,z),base,.018);
        g.add(new THREE.CapsuleGeometry(.129,.455,3,8),white,base);
      }
      for(const t of [.145,.683]) {
        const v=6.877+t*length;
        const p=pier(u-d*(halfPitch-.295),1.081,v+(t>.5?1.24:-1.612));
        const q=f(t*length,h+.13,d*beam*(t>.5?.438:.464));
        const sag=new THREE.Vector3(...p).lerp(new THREE.Vector3(...q),.46).toArray();
        sag[1]-=.163;
        member(g,rope,q,sag,.039);member(g,rope,sag,p,.039);
        member(g,steel,p,lift(p,.169),.126);
      }
      const l=side(.013,d,h-.149,1.004,.124);
      for(let i=1;i<9;i++)member(g,lit,l[i-1],l[i],.041,.031);
      for(let j=0;j<4;j++) {
        const s=j*.294-.362;
        panel(g,f,[.314,.095,.711],[s,.694+j*(h-.671)/3,d*beam*.307],teak);
        panel(g,f,[.196,.038,.411],[s-.112,.639+j*(h-.671)/3,d*beam*.307],deck);
      }
    }
    const deckhouse=(aft:number,front:number,w:number,dx:number):Plan=>{
      const bow=front*length-dx,mid=bow-.543;
      return ([[aft,-.775],[aft+.251,-1],[mid,-.931],[bow,-.684],[bow+.241,0],[bow,.684],
        [mid,.931],[aft+.251,1],[aft,.775]] as const).map(([s,d])=>planPoint(f,s,d*beam*w));
    };
    const x=length*(bridge?.187:.292),hi=h+(bridge?2.26:1.624);
    const sill=deckhouse(x,.731,.385,0),top=deckhouse(x+.091,.731,.318,bridge?1.748:2.043);
    g.extrude({points:sill},h,.562,white);
    wall(g,sill,h+.558,hi,glass,top);
    const awning=deckhouse(x-1.617,.731,.368,bridge?1.47:1.88);
    g.extrude({points:awning},hi-.054,.214,white);
    for(let j=0;j<sill.length;j++){
      const start=sill[j],end=top[j];
      member(g,j%2?steel:white,[start[0],h+.482,start[1]],[end[0],hi+.082,end[1]],.091);
    }
    for(const d of [-1,1]){
      const offset=d*beam;
      member(g,white,f(x-1.331,h+.054,offset*.341),f(x-.691,hi,offset*.327),.139);
      member(g,steel,f(x+length*.151,h+.496,offset*.385),f(x+length*.193,hi,offset*.328),.095);
      panel(g,f,[1.913,.153,.843],[length*.809,h+.254,d*.477],leather);
    }
    panel(g,f,[1.146,.541,beam*.568],[1.237,h+.333,0],leather);
    panel(g,f,[.336,.492,beam*.575],[.684,h+.764,0],leather);
    const arch=length*.402;
    if(bridge){
      const v=hi+.165;
      panel(g,f,[4.309,.376,beam*.592],[arch-.691,v+.139,0],white);
      for(const d of [-1,1]) {
        const a=[f(arch-1.873,v+.307,d*beam*.271),f(arch+1.449,v+.307,d*beam*.253)];
        const b=[f(arch-1.818,v+.781,d*beam*.269),f(arch+1.024,v+.967,d*beam*.249)];
        ribbon(g,d<0?a:b,d<0?b:a,glass);
        member(g,white,f(arch-1.809,v+.299,d*1.027),f(arch-.958,v+2.029,d*.861),.185);
        panel(g,f,[.716,.63,.688],[arch+.147,v+.639,d*.679],leather);
      }
      const shade=(d:number)=>[f(arch-1.98,v+2.107,1.321*d),f(arch-.429,v+2.184,1.421*d),f(arch+1.233,v+2.069,1.29*d)];
      spanDeck(g,white,shade(-1),shade(1),.13);
    } else {
      panel(g,f,[2.218,.083,1.566],[arch+.56,hi+.177,0],glass);
    }
    const y=hi+(bridge?2.303:.165);
    g.add(new THREE.CylinderGeometry(.367,.431,.29,14),white,f(arch-.466,y+.143));
    g.add(new THREE.SphereGeometry(.269,11,7),white,f(arch-.409,y+.403));
    member(g,steel,f(arch-1.056,y),f(arch-1.147,y+1.215),.044);
  }
}
