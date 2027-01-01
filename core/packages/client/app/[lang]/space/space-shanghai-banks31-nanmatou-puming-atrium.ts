import { hallFrame, type HallFrame } from './space-shanghai-banks31-nanmatou-puming-frames';
import {
  atriumRadius, canopyCentre, canopyKey, doorSteps, hallFloor, hallPiers, hallPoint,
  hallWay, lowerDoor,
} from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

const spring=10.671,c=canopyCentre,r=atriumRadius;
const front=-2.081,back=24.212;

// Offset roof ribs run uninterrupted from the eastern arch over the
// roof to the river elevation. Shorter cross ribs catch alternate panes.
function vault(p:Plot,f:HallFrame) {
  const {radiusPoint,arc,fan,spokes,box}=f;
  const n=20,m=12;
  const pos=(i:number,j:number,delta=0)=>radiusPoint(c,front+(back-front)*j/m,
    spring,r+delta,i*Math.PI/n);
  for (let i=0;i<n;i++) {
    p.beam('mullion',pos(i,0,.01),pos(i,m,.01),.087,5);
    for (let j=0;j<m;j++) {
      p.quad('bay-window',pos(i,j),pos(i+1,j),pos(i+1,j+1),pos(i,j+1));
      p.beam('mullion',pos(i,j,.024),pos(i+1,j,.024),j?.082:.163);
    }
    p.beam('mullion',pos(i,m,.024),pos(i+1,m,.024),.167);
  }
  for (const west of [false,true]) {
    const v=west?back:front,d=west?1:-1;
    const edge=(h:number)=>v+d*h;
    fan(west?'bay-window':'silk',c,edge(-.49),spring,r,west,n);
    arc('mullion',c,edge(-.36),spring,r-.164,.218,west,n);
    arc('mullion',c,edge(-.314),spring,1.787,.088,west,n);
    arc('mullion',c,edge(-.312),spring,2.931,.102,west,n);
    spokes('mullion',c,edge(-.281),spring,.009,4.039,.097,10);
    arc('mullion',c,edge(.063),spring,r-.831,.871,west,n);
    arc(west?'bay-window':'honey',c,edge(.074),spring,r-.748,.57,west,n);
    spokes('mullion',c,edge(.108),spring,r-.781,r-.099,.084,n);
    for (const x of hallPiers) {
      box('mullion',x,edge(-.686),5.111,.764,1.485,11.221);
      box(west?'bay-window':'honey',x,edge(.049),5.112,.579,.085,10.158);
      box('mullion',x,edge(-.633),spring+.051,.871,1.508,.248);
      box('mullion',x,edge(-.665),.154,.899,1.492,1.469);
      for (const s of [-1,1]) box('honey',x+.391*s,edge(-.583),5.817,.089,1.06,9.051);
    }
    const floor=west?hallFloor:3.304,h=spring-floor;
    box('bay-window',c,edge(-.624),floor+h/2,7.16,.217,h);
    for (let i=-3;i<=3;i++) box('mullion',c+i*1.099,edge(-.489),floor+h/2,.078,.138,h);
    for (const y of [3.578,6.716,9.453,spring]) box('mullion',c,edge(-.502),y,7.223,.137,.102);
    if (!west) for (const i of [-2,2]) box('silk',c+i*1.099,edge(-.497),6.821,1.015,.037,5.301);
  }
}

function threshold(p:Plot,f:HallFrame) {
  const {box,xyz}=f;
  const level=lowerDoor,foot=doorSteps[doorSteps.length-1].near;
  for (const [i,{near,far,y,half}] of doorSteps.entries()) {
    const h=y-hallFloor+.081;
    box('dressed',c,(near+far)/2,y-h/2,half*2,near-far,h);
    box('rose-joint',c,far,y-.087,2*half+.054,.035,.033);
    box('honey',c,far,y-.032,2*half-.048,.053,.026);
    if (i+1!==doorSteps.length) continue;
    // The stone approach changes to black and white at the threshold.
    const n=17,m=6,w=half*2/n,d=(near-far)/m;
    for (let a=0;a<n;a++) for (let b=0;b<m;b++) {
      const x=c-half+w*a,v=far+d*b,top=y+.018;
      p.quad((a+b)%2?'mullion':'chalk',xyz(x,v,top),xyz(x,v+d,top),
        xyz(x+w,v+d,top),xyz(x+w,v,top));
    }
  }
  for (let i=-2;i<=2;i++) {
    const x=c+i*1.339;
    box(i%2?'silk':'bay-window',x,foot-.013,level+1.625,1.328,.056,3.25);
    box('mullion',x-.668,foot-.086,level+1.625,.073,.168,3.25);
    box('zinc',x,foot-.123,level+2.634,1.338,.07,.072);
    if (Math.abs(i)===1) box('zinc',x-Math.sign(i)*.43,foot-.172,level+1.227,.058,.079,1.391);
  }
  const roof=3.372;
  box('mullion',c,-1.691,roof,8.863,3.149,.236);
  box('honey',c,-3.258,roof-.019,8.739,.064,.049);
  for (let i=-3;i<=3;i++) {
    box('bay-window',c+i*1.204,-1.753,roof+.13,1.107,2.868,.03);
    box('light',c+i*1.204,-1.712,roof-.12,.177,.171,.036);
  }
  for (const side of [-1,1]) {
    const brace=(h:number,v:number):Vec3=>xyz(c+side*3.831,v,h);
    p.beam('mullion',brace(6.69,-1.762),brace(roof+.068,-3.219),.068,5);
    p.beam('mullion',brace(5.173,-1.918),brace(roof+.071,-2.56),.057,5);
  }
}

export const weddingAtrium:ShanghaiSite={
  key:canopyKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...hallPoint(c,11.266),'Puming iron and glass atrium');
    const f=hallFrame(p);
    vault(p,f);
    threshold(p,f);
    return p.finish();
  },
};
