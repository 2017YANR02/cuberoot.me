import type { Vec3 } from './space-state';
import { mediaPortStone } from './space-shanghai-media-port-light';
import { facade } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { leaf,type Plants } from './space-xuhui-botany';
import { factoryGrade as grade } from './space-shanghai-gate-m-plan';
import { arcMid,arcHalf,arcFoot,archMid,crest,duneEnd,going,grassEnds,lawnToe,lawnPoint,
  quayAt,quayYaw,rampTop,rise,riversideTrees,seatEnd,terraceHeight,tiers } from './space-shanghai-gate-m-river-plan';

function point(a:number,d:number,y:number):Vec3{
  const [x,z]=quayAt(a,d);
  return [x,y,z];
}

// Arcplus, south riverfront. The step lights continue across the curved
// nosings. Interpolate the same stations over the two flanking grass slopes.
function steps(p:Plot) {
  const lo=arcMid-arcHalf,hi=arcMid+arcHalf;
  const n=32,span=(hi-lo)/n;
  for(let j=0;j<n;j++) {
    const a=lo+j*span,b=a+span,x=arcFoot(a),z=arcFoot(b);
    const A=(d:number,y:number)=>point(a,x+d,y),B=(d:number,y:number)=>point(b,z+d,y);
    for(let i=0;i<tiers;i++){
      const d=i*going,y=grade+i*rise,h=y+rise;
      p.quad('sand-pavers',A(d,y),A(d,h),B(d,h),B(d,y));
      p.quad('seats',A(d,h),A(d+going,h),B(d+going,h),B(d,h));
      p.quad('step-light',A(d-.014,h-.071),A(d-.014,h-.041),B(d-.014,h-.041),B(d-.014,h-.071));
      p.quad('zinc',A(d-.013,h-.039),A(d-.013,h),B(d-.013,h),B(d-.013,h-.039));
      p.quad('stone-key',A(d+.03,h+.002),A(d+.056,h+.002),B(d+.056,h+.002),B(d+.03,h+.002));
      if(j%4===0){
        p.quad('seam',A(d,h+.004),A(d+going,h+.004),point(a+.014,x+d+going,h+.004),point(a+.014,x+d,h+.004));
      }
    }
    p.quad('seats',A(going*tiers,crest),point(a,seatEnd,crest),point(b,seatEnd,crest),B(going*tiers,crest));
    // A continuous return on the arcade side has no second stair or lip.
    p.quad('seats',point(a,seatEnd,crest),point(a,duneEnd,grade),point(b,duneEnd,grade),point(b,seatEnd,crest));
  }
  for(const side of [-1,1]){
    const a=arcMid+side*arcHalf,d=arcFoot(a);
    function cheek(i:number,y:number){return point(a,d+i*going,y)}
    for(let i=0;i<tiers;i++){
      const y=grade+(i+1)*rise;
      const face:Vec3[]=[cheek(i,grade),cheek(i,y),cheek(i+1,y),cheek(i+1,grade)];
      if(side<0)face.reverse();
      p.quad('precast',face[0],face[1],face[2],face[3]);
    }
    const tri:Vec3[]=[cheek(tiers,grade),cheek(tiers,crest),point(a,seatEnd,crest)];
    if(side<0)tri.reverse();
    p.tri('precast',tri[0],tri[1],tri[2]);
  }
}

function garden(p:Plot,g:Plants) {
  for(const [lo,hi] of grassEnds){
    const pos=(u:number,v:number)=>{
      const a=lo+(hi-lo)*u,toe=lawnToe(u);
      const d=v<=.5?toe+2*v*(seatEnd-toe):seatEnd+2*(v-.5)*(duneEnd-seatEnd);
      return point(a,d,lawnPoint(a,u,d)+.011);
    };
    p.patch('verge',4,32,(u,v)=>pos(v,u),(u,v)=>[u*13,v*(hi-lo)]);
    let prev:Vec3|undefined;
    for(let i=0;i<=32;i++){
      const t=i/32,a=lo+(hi-lo)*t;
      const pt=point(a,lawnToe(t),grade+.049);
      if(prev)p.beam('precast',prev,pt,.131,4,.144);
      prev=pt;
    }
    for(let i=0;i<445;i++){
      const t=p.random(),a=lo+(hi-lo)*t;
      const d=lawnToe(t)+.14+(duneEnd-lawnToe(t)-.31)*(p.random()**2);
      const x=quayAt(a,d),y=lawnPoint(a,t,d);
      const h=(.11+p.random()*.26)*(.67+.4*rampTop(a));
      g.tuft(i%15===0?leaf.silver:i%8===0?leaf.panicle:leaf.blade,x[0],y,x[1],.42+p.random()*.41,h,2,.21);
    }
  }
  for(const [i,[a,d]] of riversideTrees.entries()){
    const [x,z]=quayAt(a,d),y=terraceHeight(a,d)!;
    const h=5.157+p.random()*2.83;
    g.tree(i%3===1?'lime':i%4===2?'camphor':'plane',x,y-.137,z,h,h*(.208+.138*p.random()),true);
    for(let j=0;j<11;j++){
      const u=a+1.04*Math.cos(j*2.4),v=d+.743*Math.sin(j*2.4);
      const [px,pz]=quayAt(u,v);
      g.tuft(j===7?leaf.panicle:leaf.privet,px,terraceHeight(u,v)??grade,pz,.578,.39+p.random()*.38,3);
    }
    if(i%2===1) {
      const [u,v]=quayAt(a,d-.774),h=terraceHeight(a,d-.774)??grade;
      p.pole('ink',u,v,h,h+.245,.172);
      p.pole('honey',u,v,h+.243,h+.277,.136);
    }
  }
}

// Curved blue kiosk at the head of the waterfront fan. Its roof is a
// single rolled sheet with an offset soffit and a luminous reveal.
function pavilion(p:Plot) {
  const [x,z]=quayAt(archMid,28.89),f=facade(p,x,z,quayYaw);
  const {box,pole,at}=f;
  const e=crest;
  const profile=(a:number)=>{
    const x=(a-.5)*15.62;
    const y=.243+3.985*Math.pow(Math.cos(Math.PI*(a-.5)),3);
    return [x,y];
  };
  for(const [mt,y] of [['ultramarine',.0],['silk',-.153]] as const) {
    p.patch(mt,2,48,(u,v)=>{
      const [a,b]=profile(y===0?v:1-v);
      return at(a,e+b+y,(u-.5)*3.82);
    },(u,v)=>[u*3.82,v*15.62]);
  }
  for(const side of [-1,1]){
    const t=1.91*side;
    let last:Vec3|undefined;
    for(let j=0;j<=48;j++){
      const [a,b]=profile(j/48);
      const pt=at(a,e+b-.073,t);
      if(last){
        p.beam('ultramarine',last,pt,.175,4,.145);
        p.beam('canopy-line',[last[0],last[1]-.055,last[2]], [pt[0],pt[1]-.055,pt[2]],.188,4,.023);
      }
      last=pt;
    }
    box('liner',side*6.42,e+.053,0,2.777,.103,3.745);
    box('teak',side*6.77,e+.375,0,1.864,.54,1.231);
    box('silk',side*6.77,e+.647,0,1.923,.078,1.272);
    for(const v of [-1.54,1.54])pole('steel',side*2.329,v,e,e+2.931,.07);
    box('liner',side*2.68,e+.45,0,.43,.897,2.336);
    box('silk',side*2.68,e+.926,0,.554,.071,2.445);
  }
  for(const v of [-1,1]) {
    box('liner',0,e+.073,v*1.146,5.252,.146,.489);
    box('chalk',0,e+.52,v*1.146,5.35,.81,.508);
    box('brass',0,e+.838,v*1.406,5.255,.029,.021);
    box('honey',0,e+.233,v*1.404,5.297,.123,.017);
    box('silk',0,e+.963,v*1.146,5.458,.095,.649);
    box('step-light',0,e+.906,v*1.44,5.312,.037,.038);
  }
  box('steel',-.55,e+1.281,-1.13,1.11,.54,.479);
  box('ink',-.55,e+1.284,-1.383,.965,.373,.061);
  box('ultramarine',1.55,e+1.326,-1.142,.766,.641,.412);
  box('honey',1.55,e+1.409,-1.357,.627,.319,.022);
  for(let j=0;j<5;j++){
    pole('silver',.244+j*.182,-1.174,e+1.01,e+1.19,.124);
    pole('chalk',.244+j*.182,-1.174,e+1.179,e+1.24,.128);
  }
  for(const d of [-.81,.81]){
    box('liner',0,e+3.437,d,2.24,.087,.213);
    box('light',0,e+3.388,d,2.098,.041,.177);
  }
}

export function quayTerrace(p:Plot,g:Plants) {
  mediaPortStone(p.paint('seats',0xd0ceca,.074,.741,.026));
  p.paint('stone-key',0x817f78,.118,.669,.031);
  p.paint('step-light',0xffcd89,.126,.32,1.587);
  p.paint('silk',0xd2ccc1,.23,.416,.203);
  p.paint('canopy-line',0xeaf5ff,.126,.38,1.712);
  p.paint('ultramarine',0x475ca2,.243,.419,.069);
  steps(p);
  garden(p,g);
  pavilion(p);
}
