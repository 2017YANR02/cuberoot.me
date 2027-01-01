import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bundAngle,bundOrigin,courtAt,courts,financeA,jiangbinWay } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { boxSeats,lights,roundSeats,square,squareKey,streetArt } from './space-shanghai-banks31-jiangnan-haiwaitan-square-plan';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Running dark courses turn in from Dapu Road before meeting the two
// round courts. The OSM walk stays at its original height and width.
// https://www.lvdihai-waitan.cn/images/0loupantu/g1.jpg
// https://news.winshang.com/member/FCK/2018/6/28/20186289483690866x.jpg
function paving(k:Landscape,path:Plan) {
  const {granite,strip,pad}=k;
  const pale=k.paint('Cream inlays',0xd3cdbc,.099,.699,.108,'promenade');
  pad(k.paving,square,-.091);
  strip(granite,[...square,square[0]],.557,-.055,-.326);
  for(const s of signs) {
    for(const [off,w] of [[2.377,.177],[5.123,.34],[5.738,.122]]) {
      const entry=path.slice(1,-1);
      strip(granite,entry,w,-.061,s*off);
    }
  }
  // The Dapu entrance widens towards the tennis court. The stripes
  // stop at its perimeter, leaving the northern public walk continuous.
  const east:Plan=[[14.113,-156.612],[45.11,-176.8],[91.13,-195.241]];
  for(let j=-2;j<=4;j++) {
    const run= j<3 ? east : [[43.49,-176.087],east[2]] as Plan;
    const d=2.364*j+.288;
    strip(granite,run,.248,-.046,d);
    strip(pale,run,.178,-.042,d+.267);
  }
  for(const [n,c] of courts.entries()) {
    const ring=(r:number)=>Array.from({length:81},(_,i)=>courtAt(c,i*Math.PI/40,r));
    const a=c.r-1.803;
    k.fill(pale,ring(a).slice(0,-1),-.036);
    const f=localFace(c.x,c.z,n?-.497:-.34);
    for(const r of [a-1.321,a-.372,a+.267,a+2.32])
      strip(granite,ring(r),.184,-.016);
    const half=n?6:9;
    for(let i=-half;i<=half;i++) {
      const v=i*(a-.662)/half;
      const w=Math.sqrt((a-.487)**2-v*v);
      strip(granite,[planPoint(f,-w,v),planPoint(f,w,v)],i%3===0?.411:.251,-.019);
    }
  }
  const arrivals:Plan=[[132.53,24.061],[83.821,24.023],[66.733,16.514],[53.768,-7.031]];
  for(const d of [-3.213,-1.723,1.945,3.214])strip(granite,arrivals,.229,-.039,d);
  for(const u of [-124.627,-120.284,-114.267,-108.339]) {
    const v=-142.24+(u+134)*2.188;
    strip(granite,[[u,-145.25],[u+17.548,Math.min(-68.311,v+14.658)]],.362,-.045);
  }
}

function trees(k:Landscape) {
  const {box,granite,bark,steel,light,tree,post}=k;
  for(const [i,{x,z,w,d,angle}] of boxSeats.entries()) {
    const f=localFace(x,z,angle);
    box(granite,0,.129,0,w,.579,d,f);
    box(steel,0,.338,0,w+.121,.127,d+.119,f);
    box(granite,0,.462,0,w-.591,.309,d-.614,f);
    box(bark,0,.627,0,w-1.247,.078,d-1.227,f);
    for(const s of signs) {
      for(const t of [0,.179,.358])
        box(bark,0,.521,s*(d/2-t),w+.067,.162,.153,f);
      box(light,0,.246,s*(d/2+.039),w-.411,.087,.041,f);
      for(let j=0;j<5;j++)box(steel,(j-2)*.175,.701,s*.597,.091,.081,.423,f);
    }
    tree([x,z],i<5?6.561:i<9?4.38:5.727,.623);
  }
  for(const {x,z,w} of roundSeats) {
    post(granite,x,z,footing,.396,w*.453,w/2,24);
    post(k.paving,x,z,.379,.579,w*.544,w*.539,24);
    post(bark,x,z,.563,.593,w*.368,w*.368,24);
    tree([x,z],6.473,.578);
  }
}

function furniture(k:Landscape) {
  const black=k.paint('Polished charcoal',0x38393b,.432,.241,.031);
  const {box,steel,light,granite}=k;
  for(const {x,z,h} of lights) {
    box(granite,x,.127,z,.386,.528,.386);
    box(steel,x,(h-.083)/2,z,.172,h+.158,.167);
    box(steel,x,h,z,.479,.253,.473);
    box(light,x,h-.134,z,.419,.109,.439);
    for(const s of signs) {
      box(steel,x+s*.176,h-.209,z,.037,.383,.431);
      box(steel,x+s*.132,h-1.724,z,.041,2.854,.177);
    }
  }
  // Two low dark forms sit on separate plinths at the northeast
  // entrance. The long sides are faceted, with a saw cut in the top.
  for(const [i,{x,z,w,d,angle}] of streetArt.entries()) {
    const f=localFace(x,z,angle);
    box(granite,0,.037,0,w+.116,.241,d+.082,f);
    box(black,0,.237,0,w-.084,.197,d-.322,f);
    const section:Point[]=[[-.462,.298],[-.438,.698],[-.202,1.432],[.069,.723],
      [.331,i?1.274:.941],[.462,.599],[.435,.294]];
    const at=(j:number,s:number)=>f(section[j][0]*w,section[j][1],s*(d*.449-section[j][1]*.207));
    for(let j=0;j<section.length;j++) {
      const next=(j+1)%section.length;
      black.quad(at(j,-1),at(j,1),at(next,1),at(next,-1));
      for(const s of signs) {
        const mid=f(0,.391,s*(d*.449-.391*.207));
        const a=at(j,s),b=at(next,s);
        if(s<0)black.triangle(a,b,mid);
        else black.triangle(b,a,mid);
      }
    }
  }
}

export const binfenSquare:ShanghaiSite={
  key:squareKey,ways:[],requires:[financeA,jiangbinWay],
  build(lots,material,_font,roads) {
    const k=landscape('Huangpu Binfen square',bundOrigin,bundAngle,lots,material,roads,true);
    const line=roads.find(p=>p.id===350260799);
    if(!line||line.points.length<7)throw Error('Recheck the public path between the Binfen courts');
    paving(k,line.points.map(k.project));
    trees(k);
    furniture(k);
    return k.build();
  },
};
