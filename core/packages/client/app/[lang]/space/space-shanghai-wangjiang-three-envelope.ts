import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { type Point, length } from './space-shanghai-block';
import type { Soffit } from './space-shanghai-wangjiang-three-roof';
import { deck, lerp, paving, pi, type Station } from './space-shanghai-wangjiang-three-kit';
import { back, eastWall, front, lounge, services, slant } from './space-shanghai-wangjiang-three-platform';

type Part = (a:Point,b:Point,foot:number,thick:number,tile:boolean,lintel?:number)=>void;

// Raking cladding and narrow shadow gaps. Include the mirror image of
// each profile on the inside so an open door reveals a built jamb.
export function partition(k:Station,h:Soffit):Part {
  const {m,at,beam,patch}=k;
  return (a,b,foot,thick,tile,lintel)=>{
    const d=length(a,b), n=Math.max(1,Math.round(d/.143));
    const y=(u:number)=>h(lerp(a[0],b[0],u),lerp(a[1],b[1],u));
    const base=lintel??foot, start=tile&&!lintel?foot+1.206:base;
    at(a[0],0,a[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
      function band(x:number,w:number,z:number,bottom:number,l:number,r:number,mat:THREE.Material) {
        const p:Vec3=[x,bottom,z], q:Vec3=[x+w,bottom,z], t:Vec3=[x+w,r,z], u:Vec3=[x,l,z];
        if(z>0)patch(mat,p,q,t,u);else patch(mat,q,p,u,t);
      }
      for (const sign of [-1,1]){
        const z=thick*.5*sign;
        if (tile&&!lintel){
          band(0,d,z,foot,foot+1.2,foot+1.2,m.porcelain);
          beam(m.metal,[0,start,z],[d,start,z],.017,.006);
          for(const joint of [.4,.8])
            beam(m.zinc,[0,foot+joint,z],[d,foot+joint,z],.006,.004);
        }
        for(let i=0;i<n;i++) {
          const lo=y(i/n)+.253,hi=y((i+1)/n)+.253;
          const x=d*i/n;
          band(x,d/n,z-.014*sign,start,lo,hi,m.walnut);
          band(x+.002,d/n-.004,z,start,lo,hi,i%9===2?m.fir:i%19===3?m.shade:m.board);
        }
      }
      for (const x of [0,d]){
        const r=x?1:-1, v=y(x/d)+.251;
        patch(m.shade,[x,base,r*thick/2],[x,base,-r*thick/2],[x,v,-r*thick/2],[x,v,r*thick/2]);
      }
      if(lintel)patch(m.board,[0,base,-thick/2],[d,base,-thick/2],[d,base,thick/2],[0,base,thick/2]);
      else beam(m.walnut,[.003,base+.063,0],[d-.003,base+.063,0],thick+.014,.062);
    });
  };
}

function loungeGlazing(k:Station,h:Soffit){
  const {at,box,m,patch,beam,rod}=k;
  function curtain(a:Point,b:Point,n:number,door?:[number,number]) {
    const w=length(a,b);
    const y=(s:number)=>h(lerp(a[0],b[0],s/w),lerp(a[1],b[1],s/w));
    const marks=Array.from({length:n+1},(_,i)=>i*w/n)
      .filter(s=>!door||s<door[0]-.19||s>door[1]+.19);
    if(door)marks.push(...door);
    marks.sort((a,b)=>a-b);
    at(a[0],0,a[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
      for(let i=0;i<marks.length;i++){
        const s=marks[i],top=y(s);
        // The corner posts are shared, so only add the starting one here.
        if(i+1<marks.length){
          box(m.zinc,s,(deck+top)/2,0,.055,top-deck,.106);
          box(m.iron,s,(deck+top)/2,.052,.017,top-deck-.01,.012);
          if(!i)box(m.zinc,s,(deck+top)/2,-.016,.102,top-deck-.001,.121);
        }
        if(i===0)continue;
        const u=marks[i-1],v=s;
        const open=door&&u===door[0]&&v===door[1];
        const sill=open?deck+2.166:deck+.065;
        if(!open){
          box(m.zinc,(u+v)/2,deck+.033,0,v-u-.051,.066,.114);
          // Narrow safety stripe on the full-height glazed panels.
          box(m.lip,(u+v)/2,deck+.869,-.004,v-u-.053,.038,.01);
        }else{
          box(m.zinc,(u+v)/2,sill-.033,0,v-u+.003,.066,.103);
          box(m.metal,(u+v)/2,deck+.004,0,v-u-.052,.008,.091);
        }
        const l=y(u), r=top;
        patch(m.pane,[u+.022,sill,0],[v-.022,sill,0],[v-.022,r-.065,0],[u+.022,l-.065,0]);
        beam(m.zinc,[u,l,0],[v,r,0],.12,.067);
        beam(m.fir,[u,l+.252,0],[v,r+.252,0],.171,.256);
        beam(m.amber,[u+.027,l+.019,-.089],[v-.027,r+.019,-.089],.017,.017);
      }
    });
  }
  curtain([lounge,front],[0,front],6);
  curtain([lounge,back],[lounge,front],8);
  curtain([0,front],[0,-.47],2,[.481,1.81]);
  const enter=(x:number,z:number,theta:number,width:number)=>{
    // A single inward-open leaf. The handle is inside the stop, leaving
    // a full passage without a transparent collision plane over the door.
    at(x,deck,z,theta,()=>{
      patch(m.pane,[.028,.054,0],[width-.028,.054,0],[width-.028,2.071,0],[.028,2.071,0]);
      for(const y of [.028,2.096])box(m.zinc,width/2,y,0,width,.056,.044);
      for(const u of [.021,width-.021])box(m.zinc,u,1.062,0,.042,2.01,.044);
      for(const side of [-1,1]) {
        rod(m.metal,[width-.112,.765,side*.071],[width-.112,1.329,side*.071],.026);
        for(const y of [.811,1.284])rod(m.metal,[width-.112,y,side*.071],[width-.112,y,side*.019],.021);
      }
      for(const y of [.15,1.889])box(m.iron,.022,y,0,.044,.097,.053);
    });
  };
  enter(-.019,front+.506,pi-.049,1.264);
  enter(-1.982,back-.021,-pi/2+.022,.984);
  // Information roundel on the upper corner light.
  at(lounge+.493,deck+3.386,front-.015,pi,()=>{
    k.add(m.chalk,new THREE.TorusGeometry(.173,.009,5,24));
    box(m.chalk,0,-.022,0,.032,.142,.014);
    rod(m.chalk,[0,.093,0],[0,.093,.013],.046,10);
  });
}

function stationPlaque(k:Station,font:Font) {
  const {m,box,rod,at,add}=k;
  function text(value:string,x:number,y:number,width:number,height:number){
    const pitch=width/value.length;
    for(const [i,ch] of [...value].entries()){
      if(!font.data.glyphs[ch])throw new Error('Missing No. 3 station glyph '+ch);
      const geo=new THREE.ShapeGeometry(font.generateShapes(ch,1),3);
      geo.computeBoundingBox();
      const bb=geo.boundingBox!,size=bb.getSize(new THREE.Vector3());
      const s=Math.min(height/size.y,pitch*.911/size.x);
      geo.translate(-(bb.max.x+bb.min.x)/2,-(bb.max.y+bb.min.y)/2,0);
      add(m.chalk,geo.scale(s,s,1),x+pitch*(i-.5*(value.length-1)),y,.021);
    }
  }
  const x=3.34;
  at(x,deck+1.669,slant(x)-.107,pi+Math.atan2(-1.2,eastWall-services),()=>{
    box(m.navy,-.329,0,0,.66,.343,.036);
    box(m.chalk,.331,0,0,.657,.341,.035);
    text('3号',-.326,.066,.249,.097);
    text('望江驿',-.326,-.071,.462,.11);
    for(const [u,mat] of [[.125,m.navy],[.25,m.red]] as const){
      rod(mat,[u,.079,.018],[u,.079,.03],.043,12);
      box(mat,u,.014,.024,.047,.074,.01);
      for(const d of [-1,1]){
        rod(mat,[u,.046,.024],[u+d*.04,-.02,.024],.016);
        rod(mat,[u+d*.011,-.016,.024],[u+d*.016,-.085,.024],.019);
      }
    }
    for(const d of [-1,1])rod(m.navy,[.581,0,.025],[.526,d*.056,.025],.018);
    box(m.navy,.468,0,.024,.203,.018,.013);
  });
}

export function envelope(k:Station,h:Soffit,font:Font) {
  const {m,box,beam}=k, wall=partition(k,h);
  loungeGlazing(k,h);
  wall([lounge,back],[-2.018,back],deck,.123,false);
  wall([-.947,back],[-.19,back],deck,.123,false);
  wall([-2.018,back],[-.947,back],deck,.125,false,deck+2.077);
  for(const x of [-2.016,-.946])box(m.zinc,x,deck+1.036,back,.041,2.072,.132);
  box(m.zinc,-1.481,deck+2.061,back,1.07,.035,.133);
  box(m.metal,-1.481,deck+.004,back,1.038,.008,.124);
  wall([-.194,-.47],[-.194,5.11],deck,.134,false);
  wall([-.194,-.47],[.846,-.47],deck,.127,false);
  wall([-.194,5.11],[.846,5.11],paving,.141,false);
  wall([.846,-.47],[.846,5.11],paving,.129,false,paving+2.022);
  box(m.iron,-.191,.194,4.68,.14,.27,.84);
  // The service wing's slightly oblique north frontage is a characteristic
  // feature of the published floor plan, distinct from the rectangular roof.
  wall([services,front],[eastWall,slant(eastWall)],paving,.182,true);
  wall([services,5.11],[eastWall,5.11],paving,.177,true);
  wall([services,front],[services,-.491],paving,.178,true);
  wall([services,1.674],[services,5.11],paving,.178,true);
  wall([services,-.491],[services,1.674],paving,.18,true,paving+2.218);
  // Extend vertical weatherboarding across the tiled face outside.
  function weather(a:Point,b:Point){
    const width=length(a,b),n=Math.round(width/.145);
    k.at(a[0],0,a[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
      for(let i=0;i<n;i++)
        box(i%9===2?m.fir:m.board,width*(i+.5)/n,paving+.621,-.097,width/n-.004,1.193,.021);
    });
  }
  weather([services,front],[eastWall,slant(eastWall)]);
  weather([eastWall,5.11],[services,5.11]);
  // High ventilation lights look into the garden rather than into a cubicle.
  box(m.porcelain,eastWall,paving+.601,.045,.179,1.202,10.13);
  box(m.metal,eastWall,paving+1.203,.045,.188,.006,10.12);
  wall([eastWall,slant(eastWall)],[eastWall,5.11],paving,.171,false,paving+1.206);
  for (let i=0;i<10;i++){
    const a=lerp(slant(eastWall),5.11,i/10), b=lerp(slant(eastWall),5.11,(i+1)/10);
    box(m.iron,eastWall+.094,2.853,(a+b)/2,.023,.329,b-a-.041);
    for(let j=0;j<5;j++)
      box(m.zinc,eastWall+.121,2.731+j*.061,(a+b)/2,.05,.019,b-a-.044);
  }
  beam(m.zinc,[eastWall+.126,2.699,-5.02],[eastWall+.126,2.699,5.11],.071,.037);
  stationPlaque(k,font);
}
