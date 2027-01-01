import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import {
  juxinBeds, juxinFence, juxinGateKey, juxinLawnY, juxinLodge, juxinPavingY,
  juxinPocket, juxinRamps, juxinSign, juxinTrees, juxinVerge, pingfuAxis,
} from './space-shanghai-huabin-juxin-plan';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const anchor:Point=[-5247,12683];
const local=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
const road:Face=(u,y,d=0)=>{
  const [x,z]=local(pingfuAxis(u,-d));
  return [x,y,z];
};
type Site=ReturnType<typeof block>;
type Canopy=ReturnType<typeof neighboringTrees>;
function palette({g,finish}:Site) {
  const paint=(name:string,c:number,metal=.088,rough=.69)=>new Members(g,finish(name,c,metal,rough,.031));
  return {
    stone:paint('Granite copings',0xb8b6ad),chalk:paint('Office park lettering',0xeeeadd,.196,.399),
    brick:new Members(g,exteriorFinish(finish('Road brick pillars',0x754e45,.051,.781,.047),'brick')),
    iron:paint('Painted steel',0x303735,.34,.418),zinc:paint('Folding gate',0x99a7ab,.504,.311),
    yellow:paint('Security booth panels',0xcdad37,.264,.463),
    glass:new Members(g,curtain(finish('Gatehouse glass',0x4e7582,.386,.242,.001),'entrance')),
    slate:paint('Sign base',0x353d4b),black:paint('Polished plinth',0x1d222c,.307,.274),
    blue:paint('Blue crest',0x3d6389),shrubs:paint('Privet undergrowth',0x354730,.013,.94),
  };
}
type Palette=ReturnType<typeof palette>;

function lodge(m:Palette) {
  const {front:d,start:l,end:r,depth}=juxinLodge;
  const x=(l+r)*.5,w=r-l;
  box(road,m.slate,x,.284,-d-depth/2,w,.694,depth);
  box(road,m.yellow,x,2.021,-d-depth/2,w,2.78,depth);
  box(road,m.black,x,3.366,-d-depth/2,w-.195,.133,depth-.161);
  sheet(m.glass,road,1.054,2.635,l+.38,r-.55,-d+.094,0,0,2,1);
  box(road,m.black,x,1.023,-d+.078,w-.697,.073,.192);
  box(road,m.slate,x-.085,1.848,-d+.126,.057,1.598,.089);
  const side:Face=(u,y,v=0)=>road(r+v,y,-d-u);
  sheet(m.glass,side,1.037,2.593,.372,depth-.331,.064,1,0,4,1);
  for(const u of [.377,1.522,2.748,depth-.331])box(side,m.black,u,1.834,.079,.057,1.626,.094);
  box(side,m.black,depth/2,1.002,.075,depth-.577,.101,.199);
  // Retraction pocket beside the sentry box. Keep the drive open.
  const z=-juxinPocket.front-juxinPocket.depth/2;
  for(let i=0;i<9;i++){
    const u=juxinPocket.start+.042+i*.168;
    box(road,m.zinc,u,.806,z,.036,1.337,.469);
    if(i>0)for(const dir of [1,-1])
      m.zinc.strut(road(u-.168,.791+dir*.516,z+.247),road(u,.791-dir*.516,z+.247),.033);
  }
  box(road,m.iron,r-.181,.781,z,.267,1.516,.617);
  box(road,m.zinc,r-.18,.654,z+.308,.228,1.032,.038);
}

function nameStone(site:Site,m:Palette,font:Font) {
  const {start:l,end:r,front:d,depth}=juxinSign;
  const x=(l+r)/2,w=r-l;
  box(road,m.black,x,.282,-d-depth/2,w,.658,depth);
  box(road,m.slate,x,1.277,-d-depth/2,w,1.452,depth);
  box(road,m.black,x,2.009,-d-depth/2,w+.04,.047,depth+.047);
  for(const k of [1,2,3])
    sheet(m.black,road,.573,1.995,l+k*w/4-.013,l+k*w/4+.013,-d+.031);
  const letters=(t:string,u:number,y:number,length:number,h:number)=>
    printSign(site.g,road,font,t,[l+u,y,-d+.082],length,h,m.chalk.material);
  letters(signs.juxinCaohejing,1.246,1.629,1.389,.371);
  letters('CAOHEJING',1.246,1.314,1.51,.153);
  letters('HI-TECH PARK',2.148,1.033,2.145,.196);
  letters(signs.juxinPark,4.795,1.444,2.351,.642);
  letters('JUXIN PARK',7.038,1.278,1.667,.192);
  const ring:Vec3[]=[];
  for(let i=0;i<16;i++)
    ring.push(road(l+2.749+.422*Math.cos(i*Math.PI/8),1.549+.302*Math.sin(i*Math.PI/8),-d+.075));
  m.blue.chain(ring,.078,4,true);
}

// The river side has long dark panels between light-capped brick piers.
// Space the posts continuously at the bends. One shared post per corner.
function fence(m:Palette,plants:Canopy['plants'],line:Plan,street=false) {
  for(let i=1;i<line.length;i++){
    const a=local(line[i-1]),b=local(line[i]),w=length(a,b);
    const f=front(a,b),l=-w/2;
    const count=Math.max(1,Math.round(w/(street?4.726:4.213)));
    const post=street?.462:.354;
    const h=street?2.091:1.949;
    box(f,m.stone,0,.196,0,w,.462,.319);
    for(const y of [.487,h-.308,h-.143])box(f,m.iron,0,y,0,w,.061,.078);
    for(let j=0;j<=count;j++) {
      const u=l+j*w/count;
      if(j||i===1){
        box(f,m.stone,u,.258,0,post+.063,.562,post+.079);
        box(f,m.brick,u,h*.5+.206,0,post,h-.413,post);
        box(f,m.stone,u,h+.021,0,post+.116,.094,post+.116);
        box(f,m.stone,u,h+.121,0,post+.017,.112,post+.017);
      }
      if(!j)continue;
      const q=w/count-post,bars=Math.round(q/.178);
      for(let k=0;k<bars;k++){
        const v=u-post/2-q*(k+.5)/bars;
        sheet(m.iron,f,.354,h-.031,v-.017,v+.017,.014);
        m.iron.quad(f(v-.017,.354,-.014),f(v-.017,h-.031,-.014),
          f(v+.017,h-.031,-.014),f(v+.017,.354,-.014));
      }
    }
    const n=Math.max(1,Math.ceil(w/1.763));
    box(f,m.shrubs,0,.619,-.461,w-.163,1.024,.491);
    for(let j=0;j<n;j++) {
      const [x,,z]=f(l+(j+.546)*w/n,0,-.632);
      plants.bush(x,.052,z,.911+(i+j)%5*.063,1.195+(i*j+2*j)%7*.074);
    }
  }
}

function grounds(site:Site,canopy:Canopy) {
  const city=civicFinishes(site.finish);
  site.g.extrude({points:juxinVerge.map(local)},-.376,juxinPavingY+.376,city('warm-grey-asphalt'));
  for(const bed of juxinBeds)
    site.g.extrude({points:bed.map(local)},-.27,juxinLawnY+.27,city('park-grass'));
  const joint=new Members(site.g,city('warm-grey-paving'));
  const at=([x,y,z]:Vec3):Vec3=>[x-anchor[0],y+.65,z-anchor[1]];
  for(const [a,b,c] of juxinRamps)joint.triangle(at(a),at(b),at(c));
  joint.flush();
  juxinTrees.forEach((p,i)=>{
    const [x,z]=local(p),street=i>=12&&i<=18;
    const h=(street?7.318:6.737)+2.983*Math.sin(i*1.423)**2;
    const r=(street?1.814:2.059)+Math.sin(2.405*i)**2*(street?.541:1.209);
    canopy.tree([x,juxinLawnY,z],h,r,5,'bank');
    if(!street)canopy.plants.bush(x,juxinLawnY,z,1.186+.225*Math.sin(i),.798+.229*Math.cos(3*i),i%5===3);
  });
}

export const juxinGateSite:ShanghaiSite={
  key:juxinGateKey,ways:[],
  build(lots,material,font) {
    const site=block('Juxin Pingfu Road',anchor,lots,material);
    const canopy=neighboringTrees(material,font,'Juxin riverside trees');
    const m=palette(site);
    grounds(site,canopy);
    fence(m,canopy.plants,juxinFence.slice().reverse());
    for(const [a,b] of [[4.171,39.252],[juxinSign.end+.22,76.381]])
      fence(m,canopy.plants,[pingfuAxis(b,10.545),pingfuAxis(a,10.545)],true);
    lodge(m);
    nameStone(site,m,font);
    for(const surface of Object.values(m))surface.flush();
    return site.group().add(...canopy.finish());
  },
};
