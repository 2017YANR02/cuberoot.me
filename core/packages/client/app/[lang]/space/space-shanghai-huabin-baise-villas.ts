import { block, front, localFace, sides, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import {
  hotelCottages, parkingAnchor, parkingEntry, parkingLot, serviceAnnex, villaAnchor, villaGround,
  villaService, villaWays, type Cabin, type VillaKey,
} from './space-shanghai-huabin-baise-villas-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site=ReturnType<typeof block>;
function materials(site:Site) {
  const {g,finish}=site;
  const part=(role:string,color:number,metal=.05,rough=.7)=>
    new Members(g,finish(role,color,metal,rough,.033));
  return {
    siding:part('Cream siding',0xe7e1ce), shadow:part('Siding joints',0xbfbcae),
    terracotta:new Members(g,exteriorFinish(finish('Worn red tile',0x914536,.024,.74,.029),'tile')),
    slate:part('Slate hipped roof',0x575553), white:part('White frames',0xf2eee2),
    bronze:part('Wood door',0x8d694b),stone:part('Stone steps',0xaaa89a),
    lamp:new Members(g,finish('Garden lights',0xf0d4a2,.14,.52,1.43)),zinc:part('Metal trim',0x737771,.27,.48),
    foundation:part('Brick base',0xb28656),
    windows:new Members(g,curtain(finish('Garden windows',0x647476,.35,.29,.001),'apartment')),
  };
}
type Finishes=ReturnType<typeof materials>;

function hip(face:Face,width:number,depth:number,eaves:number,top:number,tile:Members) {
  const f=width>depth?face:shift(face,0,0,Math.PI/2);
  const w=Math.max(width,depth)/2,d=Math.min(width,depth)/2,r=w-d*.78;
  const a=f(-w,eaves,d),b=f(w,eaves,d),c=f(w,eaves,-d),h=f(-w,eaves,-d);
  const start=f(-r,top),end=f(r,top);
  tile.quad(a,b,end,start,0,0,2*w,d);
  tile.quad(c,h,start,end,0,0,2*w,d);
  tile.triangle(b,c,end,0,0,2*d,0,d,d);
  tile.triangle(h,a,start,0,0,2*d,0,d,d);
  tile.strut(start,end,.13);
}

function cottage(frame:Face,m:Finishes,row:Cabin,plants:ReturnType<typeof neighboringTrees>['plants']) {
  const {width:w,depth:d,door,id}=row;
  const material=row.ash?m.slate:m.terracotta;
  box(frame,m.siding,0,2.95,0,w,6.57,d);
  box(frame,m.white,0,6.228,0,w+.73,.265,d+.73);
  hip(frame,w+.85,d+.85,6.36,row.height,material);
  for(let side=0;side<4;side++) {
    const face=shift(shift(frame,0,0,-side*Math.PI/2),0,side%2?w/2:d/2);
    const size=side%2?d:w,n=Math.max(2,Math.round(size/3.19)),pitch=size/n;
    sheet(m.foundation,face,.02,.64,-size/2,size/2,.047);
    for(let i=0;i<18;i++) {
      const y=.71+.302*i;
      sheet(m.shadow,face,y,y+.027,-size/2,size/2,.056);
    }
    for(let j=0;j<n;j++) {
      const x=pitch*(j+.5-n/2),r=pitch*.29,k=id%143+side*33+j*3;
      // Three narrow gaps at the curving access road have no planting
      // bed. Keep low shrubs clear of the porches and approach walks.
      const opening=(id===646209 || id===1267862853) && j===0 || id===1267862854 && j===3;
      if(side===door && j!==Math.floor(n/2) && !opening) {
        const [a,,b]=face(x,0,1.21);
        plants.bush(a,.033,b,.88,.89+((j+id)%5)*.148,j%3===1);
      }
      for(let floor=0;floor<2;floor++) {
        const y=floor*2.98;
        if(side===door && j===Math.floor(n/2) && floor===0) {
          box(face,m.bronze,x,1.35,.098,1.4,2.59,.26);
          sheet(m.windows,face,1.1,2.43,x-.525,x+.525,.255,k,0,k+2,1);
          box(face,m.stone,x,.076,.58,2.22,.196,1.41);
          box(face,m.white,x,2.71,.69,2.54,.151,1.61);
          hip(shift(face,x,.69),2.62,1.65,2.794,3.27,material);
          for(const sign of [-1,1])box(face,m.white,x+sign*1.022,1.406,1.26,.17,2.52,.17);
          box(face,m.zinc,x+.49,1.11,.287,.054,.341,.094);
          box(face,m.lamp,x,2.601,.88,.361,.078,.347);
          for(const sign of [-1,1])box(face,m.zinc,x+sign*.947,2.441,.79,.111,.127,1.32);
          continue;
        }
        sheet(m.white,face,y+.705,y+2.827,x-r,x+r,.106);
        sheet(m.windows,face,y+.79,y+2.74,x-r+.09,x+r-.09,.181,k,floor,k+3,floor+1);
        for(const fy of [1.25,1.75,2.25])sheet(m.white,face,y+fy,y+fy+.044,x-r+.061,x+r-.061,.229);
        sheet(m.white,face,y+.77,y+2.746,x-.035,x+.035,.243);
      }
    }
    box(face,m.white,size*.5,3.11,.033,.193,6.19,.192);
  }
}

function villas(key:VillaKey):ShanghaiSite {
  return {key,ways:villaWays[key],build(lots,material,font) {
    const site=block(key,villaAnchor,lots,material),m=materials(site),city=civicFinishes(site.finish);
    const planting=neighboringTrees(material,font,key+' garden');
    const local=([x,z]:Point):Point=>[x-villaAnchor[0],z-villaAnchor[1]];
    for(const row of hotelCottages[key]) {
      cottage(localFace(...local([row.x,row.z]),row.angle),m,row,planting.plants);
      site.g.extrude({points:row.approach.map(local)},-.22,.304,city('fine-granite'));
    }
    const {trees,lawns}=villaGround[key];
    for(const lawn of lawns)
      site.g.extrude({points:lawn.map(local)},-.32,.364,city('park-grass'));
    trees.forEach(([x,z],i)=>{
      const [u,v]=local([x,z]);
      planting.tree([u,.05,v],7.64+.34*(i*7%11),3.12+.19*(i*5%7),5);
      planting.plants.bush(u,.051,v,1.46,.83+(i%3)*.16);
    });
    for(const p of Object.values(m))p.flush();
    return site.group().add(...planting.finish());
  }};
}

function hall(m:Finishes,site:Site) {
  const points=site.outline(villaService);
  site.g.extrude({points},-.4,11.99,m.siding.material);
  site.g.extrude({points},11.55,.29,m.slate.material);
  sides(points,(a,b,i,w)=>{
    const f=front(a,b),n=Math.round(w/3.07),step=w/n;
    for(let j=0;j<n;j++)for(let k=0;k<3;k++) {
      const y=k*3.64+.18,x=step*(j+.5-n/2),column=23*i+3*j;
      sheet(m.windows,f,y+.91,y+2.98,x-step*.36,x+step*.36,.135,column,k,column+3,k+1);
    }
    for(const y of [3.58,7.21,10.85,11.82])box(f,m.white,0,y,.138,w+.48,.29,.41);
  });
  for(const row of serviceAnnex) {
    const f=localFace(row.x-parkingAnchor[0],row.z-parkingAnchor[1],row.angle);
    const h=row.height;
    box(f,m.shadow,0,h/2-.16,0,row.width,h+.32,row.depth);
    box(f,m.zinc,0,h-.09,0,row.width+.34,.21,row.depth+.34);
    for(const s of [-1,1]) {
      const a=shift(f,0,s*row.depth/2,s===1?0:Math.PI);
      sheet(m.windows,a,.95,h-.68,-row.width*.396,row.width*.396,.15,1,0,8,h>6?2:1);
    }
  }
}

const service:ShanghaiSite={
  key:'huabinBaiseCourt',ways:villaWays.huabinBaiseCourt,
  build(lots,material,font) {
    const site=block('Baise hotel court',parkingAnchor,lots,material),m=materials(site),city=civicFinishes(site.finish);
    const local=([x,z]:Point):Point=>[x-parkingAnchor[0],z-parkingAnchor[1]];
    hall(m,site);
    site.g.extrude({points:parkingLot.map(local)},-.27,.323,city('warm-grey-asphalt'));
    site.g.extrude({points:parkingEntry.map(local)},-.255,.314,city('warm-grey-asphalt'));
    const f=localFace(...local([-5424.2,11861.7]),-.177);
    for(const side of [-1,1]) {
      for(let j=-5;j<=5;j++)if(side<0 || j!==-3 && j!==-2)
        box(f,m.white,side*10.9,.067,j*2.61,5.19,.032,.085);
      if(side<0)box(f,m.white,side*13.47,.068,0,.09,.033,26.14);
      else {
        box(f,m.white,13.47,.068,-11.74,.09,.033,2.61);
        box(f,m.white,13.47,.068,5.22,.09,.033,15.66);
      }
    }
    const {trees,lawns}=villaGround.huabinBaiseCourt;
    const planting=neighboringTrees(material,font,'Hotel north service yard');
    for(const lawn of lawns)site.g.extrude({points:lawn.map(local)},-.27,.314,city('park-grass'));
    for(const tree of trees) {
      const [x,z]=local(tree);
      planting.tree([x,.046,z],8.92,3.96,5);
    }
    for(const p of Object.values(m))p.flush();
    return site.group().add(...planting.finish());
  },
};
export const villaSites=[villas('huabinBaiseVillasNorth'),villas('huabinBaiseVillasSouth'),service];
