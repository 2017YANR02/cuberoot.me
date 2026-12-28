import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { Sheet } from './space-xuhui-sheet';
import { facade } from './space-xuhui-elements';
import { polar, deg } from './space-xuhui-survey';
import { circle, innerThree, innerFour, pair } from './space-shanghai-west-tank-kit';
import {
  third, fourth, threeFloor, fourFloors, fourthWindows, terraceSoffit,
  threeDoor, fourDoor, threeFront, fourFront,
} from './space-shanghai-west-tank-plan';

type Drum = typeof third | typeof fourth;
type Cut = {
  center:number; width:number; bottom:number; top:number;
  profile:'north'|'south'|'capsule';
};

// The cylindrical gallery lining is set inboard of the old steel. Develop it
// by angle so the sill and soffit of every opening line up at both radii.
export function lining(p: Plot, d:Drum) {
  const small = d.n===3;
  const inner = small?innerThree:innerFour;
  const low = small?threeFloor:fourFloors[0];
  const high = small?third.eave+.213:terraceSoffit-.004;
  const north = small?threeDoor:fourDoor, south = small?threeFront:fourFront;
  const cuts:Cut[] = [
    {center:north.t, width:north.width, bottom:low, top:north.y+north.h, profile:'north'},
    {center:0, width:2*south.half*d.r, bottom:low, top:south.head, profile:'south'},
  ];
  if(!small)for(const [a,y,width,h] of fourthWindows) {
    const top=d.base+y+h/2;
    if(top<terraceSoffit)
      cuts.push({center:a*deg,width,bottom:top-h,top,profile:'capsule'});
  }
  const wall = new Sheet(p,'gesso');
  const stops = Array.from({length:145},(_,i)=>(i-72)*2.5*deg);
  for(const cut of cuts) {
    const h=cut.top-cut.bottom;
    for(const side of pair) {
      stops.push(cut.center + side*cut.width/(2*d.r));
      if(cut.profile==='capsule')
        for(let j=0;j<8;j++)
          stops.push(cut.center+side*(cut.width-h+h*Math.sin(j*Math.PI/16))/(2*d.r));
    }
  }
  const angles=stops.sort((a,b)=>a-b).filter((t,i)=>!i||t-stops[i-1]>.000025);
  const normal=(t:number):Vec3=>[-Math.sin(t),0,-Math.cos(t)];
  const opening=(cut:Cut,t:number) => {
    if(cut.profile!=='capsule')return [cut.bottom,cut.top];
    const rad=(cut.top-cut.bottom)/2;
    const dx=Math.max(0,Math.abs(t-cut.center)*d.r-cut.width/2+rad);
    const dy=rad-dx<.000001?0:Math.sqrt(rad*rad-dx*dx);
    return [cut.bottom+rad-dy,cut.bottom+rad+dy];
  };
  for(let i=1;i<angles.length;i++) {
    const a=angles[i-1], b=angles[i], mid=(a+b)/2;
    const active=cuts.filter(o=>Math.abs(mid-o.center)*d.r<o.width/2).sort((x,y)=>x.bottom-y.bottom);
    const surface=(r:number,ya:number,yb:number,ta:number,tb:number,glass=false)=>{
      if(Math.min(ta-ya,tb-yb)<-.00001)throw Error('Check TANK '+d.n+' apertures at '+mid);
      if(ta-ya<.00001 && tb-yb<.00001)return;
      const A=circle(r,a,ya), B=circle(r,a,ta), C=circle(r,b,tb), D=circle(r,b,yb);
      const k=glass?'museum glass':'gesso';
      if(ta-ya<.00001)p.tri(k,A,C,D);
      else if(tb-yb<.00001)p.tri(k,A,B,C);
      else if(glass)p.quad(k,A,B,C,D);
      else wall.quad(A,B,C,D,normal(a),normal(a),normal(b),normal(b),
        [r*a,ya],[r*a,ta],[r*b,tb],[r*b,yb]);
    };
    let startA=low, startB=low;
    for(const o of active) {
      const [a0,a1]=opening(o,a), [b0,b1]=opening(o,b);
      surface(inner,startA,startB,a0,b0);
      startA=a1; startB=b1;
      if(o.profile!=='capsule')continue;
      // Reveal, gasket and clear glazing end at the original exterior return.
      const outer=d.r-.155, reveal=d.r-.212;
      surface(outer,a0,b0,a1,b1,true);
      for(const top of [false,true]){
        const ha=top?a1:a0, hb=top?b1:b0;
        const strip=(k:string,r0:number,r1:number)=>{
          const u=top?r1:r0,v=top?r0:r1;
          p.quad(k,circle(u,a,ha),circle(v,a,ha),circle(v,b,hb),circle(u,b,hb));
        };
        strip('milk',inner,reveal);
        strip('track',reveal,outer);
        p.beam('nickel',circle(inner,a,ha),circle(inner,b,hb),.018,4,.023);
      }
    }
    surface(inner,startA,startB,high,high);
  }
  wall.flush();
  serviceDoor(p,d,inner);
  portal(p,d,inner);
}

function serviceDoor(p:Plot,d:Drum,inner:number) {
  const {t,y,h,width}=d.n===3?threeDoor:fourDoor;
  const floor=d.n===3?threeFloor:fourFloors[0];
  const head=y+h, height=head-floor;
  const u=inner*Math.sin(width/(2*d.r));
  const r=d.r*Math.cos(width/(2*d.r)), depth=r-inner*Math.cos(width/(2*d.r));
  const f=facade(p,...polar(0,0,r,t),-t);
  const {box,beam,at}=f;
  box('resin',0,floor-.056,-depth/2,u*2+.032,.112,depth+.33);
  box('nickel',0,floor+.005,.101,u*2,.01,.118);
  box('milk',0,head+.001,-depth/2,width+.06,.076,depth+.03);
  for (const s of pair) {
    const x=s*u;
    box('milk',x,(head+floor)/2,-depth/2,.095,height+.003,depth+.05);
    box('track',x-s*.035,(head+floor)/2,-depth-.023,.034,height,.036);
    box('joint',x-s*.049,(head+floor)/2,-.12,.019,height,.031);
  }
  // One open metal leaf held just outside the seal. Hardware on both sides
  // of the leaf stays out of the clear width and the upper stair landing.
  const w=2*u-.135, hinge=-u+.063;
  const [x,,z]=at(hinge,floor,.077);
  const leaf=facade(p,x,z,-t+Math.PI*.536);
  leaf.box('track',w/2,floor+height/2,0,w,height-.082,.065);
  for(const s of pair) {
    leaf.box('milk',w/2,floor+height/2,.036*s,w-.043,height-.128,.014);
    leaf.box('nickel',w/2,floor+.179,.045*s,w-.081,.244,.009);
    leaf.box('nickel',w-.107,floor+1.043,s*.05,.076,.26,.022);
    leaf.beam('nickel',[w-.107,floor+1.082,s*.05],[w-.107,floor+1.082,s*.127],.031,7);
    leaf.beam('nickel',[w-.107,floor+1.082,s*.127],[w-.283,floor+1.082,s*.127],.028,7);
  }
  for(const offset of [.257,1.067,height-.239]) {
    f.pole('nickel',hinge,.078,floor+offset-.072,floor+offset+.072,.047,8);
    for(const s of pair) box('nickel',hinge-.031,floor+offset+s*.063,.044,.121,.024,.072);
  }
  leaf.box('nickel',.291,head-.183,.047,.377,.123,.089);
  const arm=leaf.at(.313,head-.111,.118);
  p.beam('nickel',arm,at(hinge+.134,head-.064,-.146),.024,4,.044);
  // Small illuminated exit pictogram above the inside of the service door.
  box('carbon',0,head+.237,-depth-.056,.496,.206,.095);
  box('exit',0,head+.237,-depth-.108,.466,.172,.011);
  for(const s of pair)beam('ink',[-.114,head+.236,-depth-.118],
    [-.057,head+.236+s*.046,-depth-.118],.016);
  box('ink',-.034,head+.236,-depth-.118,.158,.016,.012);
  for(const s of pair)box('ink',.114+s*.047,head+.23,-depth-.118,.016,.112,.012);
  box('ink',.114,head+.286,-depth-.118,.108,.015,.012);
}

// Rounded upper shoulders and welded pipe blind beside the main public door.
// The outer skin and grass remain intact above the lintel.
function portal(p:Plot,d:Drum,inner:number) {
  const {half,y,head}=d.n===3?threeFront:fourFront;
  const w=inner*Math.sin(half), top=head-.062;
  const a=inner*Math.cos(half), b=d.r*Math.cos(half);
  const spring=top-.37;
  // Match the chord count on both the circular gallery and the ramp landing.
  const slab=inner+(d.n===3?.036:.028);
  p.lathe('resin',0,0,[[d.r,y-.138],[d.r,y],[slab,y]],d.n===3?8:6,-half,half);
  p.box('track',0,y+.004,b-.081,w*2-.1,.008,.118);
  for(const s of pair){
    const outer=d.r*Math.sin(half);
    const jamb=(radius:number,h:number):Vec3=>circle(radius,s*half,h);
    const u=jamb(inner,y),v=jamb(d.r,y),q=jamb(d.r,head),r=jamb(inner,head);
    if(s===1)p.quad('milk',u,v,q,r);else p.quad('milk',r,q,v,u);
    p.box('track',s*(w-.034),(spring+y)/2,(a+b)/2,.071,spring-y,b-a+.04);
    for(let j=0;j<9;j++) {
      const curve=(i:number,z:number):Vec3=>{
        const t=i*Math.PI/18;
        return [s*(w-.429+.37*Math.cos(t)),spring+.37*Math.sin(t),z];
      };
      const u0=curve(j,a),u1=curve(j+1,a),v0=curve(j,b),v1=curve(j+1,b);
      if(s===1)p.quad('track',u0,v0,v1,u1);else p.quad('track',u1,v1,v0,u0);
      for(const [pt,end,rad,z] of [[u0,u1,w,a],[v0,v1,outer,b]] as const){
        const cap:Vec3=[s*rad,head,z];
        if((z===b)===(s===1))p.tri('milk',cap,end,pt);else p.tri('milk',cap,pt,end);
      }
    }
    for(const z of [a,b]) {
      const end=z===a?w:outer;
      const side:Vec3=[s*end,head,z];
      const u0:Vec3=[s*(w-.059),spring,z],v0:Vec3=[s*end,spring,z];
      const u1:Vec3=[s*(w-.429),top,z],v1:Vec3=[s*(w-.429),head,z];
      if((z===b)===(s===1)){
        p.tri('milk',side,u0,v0);p.tri('milk',side,v1,u1);
      }else{
        p.tri('milk',side,v0,u0);p.tri('milk',side,u1,v1);
      }
      p.box('milk',s*(end+w-.059)/2,(spring+y)/2,z,end-w+.059,spring-y,.033);
    }
  }
  p.box('milk',0,head-.028,(a+b)/2,2*w-.845,.06,b-a+.064);
  // The underlying rectangular cut follows the chord of each steel strip.
  p.box('milk',0,head+.021,d.r-.171,d.r*2*Math.sin(half)+.067,.065,.34);
  const t=half+.048;
  const [px,pz]=polar(0,0,d.r,t);
  const f=facade(p,px,pz,-t);
  for(const [offset,r,k] of [[.029,.52,'milk'],[.06,.379,'track'],[.072,.35,'milk']] as const) {
    const at=(i:number)=>f.at(r*Math.sin(i*Math.PI/20),y+.582+r*Math.cos(i*Math.PI/20),offset);
    const centre=f.at(0,y+.582,offset);
    for(let i=0;i<40;i++){
      p.tri(k,centre,at(i+1),at(i));
      p.beam('nickel',at(i),at(i+1),.014,4,.024);
    }
  }
}
