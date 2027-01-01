import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { dockAngle, dockOrigin, padelAxis, padelEnd, padelEntry, padelGround, padelKey,
  padelNets, padelSide } from './space-shanghai-banks31-jiangnan-dock-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// OSM way 1467986576 is a sports pitch, absent from the building layer.
// Four sets of warm boxes on a blue surface can be seen next to the ship.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439069
// https://www.padelfip.com/wp-content/uploads/2024/11/FIP-Rules-of-Padel.pdf#page=5
function enclosure(k:Landscape,z:number,glass:Members,net:Members,white:Members) {
  const {box,steel,light}=k;
  const point=(u:number,y:number,v:number):Vec3=>[padelAxis+u,y,z+v];
  const w=padelSide,d=padelEnd;
  const base=-.018;
  for(const s of signs) {
    const back=(u:number,y:number)=>point(u,y,d*s);
    for(let j=0;j<6;j++) {
      const x=-w+2*w*j/5;
      steel.strut(back(x,base),back(x,4.043),.101);
      if(j===0)continue;
      const a=x-2*w/5;
      glass.quad(back(a,base),back(x,base),back(x,3.013),back(a,3.013));
      net.quad(back(a,3.014),back(x,3.014),back(x,4.012),back(a,4.012),0,0,2.024,1);
    }
    for(const y of [.053,3.016,4.008])steel.strut(back(-w,y),back(w,y),.086);
    const side=(v:number,y:number)=>point(w*s,y,v);
    for(const t of signs) {
      // A pair of short end returns, with wire panels along the rest
      // of the side. Both entries either side of the net are open.
      const set=[padelEntry,3.941,6.058,8.058,d];
      for(let j=1;j<set.length;j++) {
        const a=set[j-1]*t,b=set[j]*t;
        steel.strut(side(a,base),side(a,3.054),.095);
        const h=j===4?3.018:j===3?2.016:0;
        if(h)glass.quad(side(a,base),side(b,base),side(b,h),side(a,h));
        const top=j>=3?4.018:3.011;
        net.quad(side(a,h),side(b,h),side(b,top),side(a,top),0,h,set[j]-set[j-1],top);
        steel.strut(side(a,top),side(b,top),.083);
        if(j>=3) {
          steel.strut(side(a,3.054),side(a,4.038),.079);
          steel.strut(side(a,h),side(b,h),.079);
        }
      }
      steel.strut(side(padelEntry*t,.062),side(d*t,.062),.077);
      steel.strut(side(set[2]*t,3.011),side(set[3]*t,3.011),.077);
      // Two inward-facing LED luminaires on each outer side.
      const u=padelAxis+s*(w+.138),v=z+t*6.083;
      box(steel,u,3.38,v,.119,6.886,.131);
      box(steel,u-.386*s,6.813,v,.878,.079,.107);
      box(steel,u-.758*s,6.697,v,.587,.174,.819);
      for(const j of signs)box(light,u-.758*s,6.584,v+.199*j,.426,.066,.279);
    }
    steel.strut(side(-padelEntry,3.017),side(padelEntry,3.017),.085);
    box(white,padelAxis+s*w,.951,z,.123,.057,.148);
    steel.strut(point(w*s,base,0),point(w*s,.964,0),.107,6);
  }
  const tape=(i:number)=>point(w*i/6,.879+.041*(i/6)**2,0);
  const bottom=(i:number)=>point(w*i/6,.016,0);
  for(let i=-6;i<6;i++) {
    net.quad(bottom(i),bottom(i+1),tape(i+1),tape(i),0,0,w/6,.901);
    white.strut(tape(i),tape(i+1),.051,4,.063);
  }
}

export const padelCourts:ShanghaiSite={
  key:padelKey, ways:[], requires:[441878350,1518592750],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Dock Padel',dockOrigin,dockAngle,lots,material,roads);
    const {paint,box,strip,granite,paving}=k;
    const blue=paint('Blue surfacing',0x526996,.048,.814,.106,'tarmac');
    const rose=paint('Terracotta service boxes',0xb67578,.037,.768,.106,'tarmac');
    const white=paint('Court paint',0xe0e3dd,.068,.731,.231);
    const net=paint('Black net',0x43464b,.193,.638,.064);
    const glass=paint('Clear panels',0x99b5b4,.343,.193,.114);
    wireNet(net.material);
    architecturalGlass(glass.material);
    k.pad(blue,padelGround,-.021);
    for(const z of padelNets) {
      for(const s of signs) {
        const y=z+6.95*s;
        for(const t of signs)box(rose,padelAxis+t*2.493,-.019,z+3.521*s,4.942,.033,6.801);
        strip(white,[[padelAxis-5,y],[padelAxis+5,y]],.05,.013);
        strip(white,[[padelAxis+s*5,z-10],[padelAxis+s*5,z+10]],.051,.012);
        strip(white,[[padelAxis-5,z+10*s],[padelAxis+5,z+10*s]],.048,.011);
      }
      strip(white,[[padelAxis,z-7.139],[padelAxis,z+7.139]],.052,.017);
      enclosure(k,z,glass,net,white);
      for(const s of signs) {
        const x=padelAxis+6.885*s;
        strip(paving,[[x,z-1.738],[x,z+1.738]],3.321,-.004);
        for(const t of signs) {
          const v=z+t*5.331;
          box(granite,x,.188,v,.482,.413,2.818);
          box(k.bark,x,.423,v,.531,.087,2.867);
        }
      }
    }
    for(const x of [29.641,47.586])strip(granite,[[x,30.771],[x,125.576]],.196,.007);
    strip(paving,[[26.214,26.577],[51.494,26.217]],.194,-.005);
    return k.build();
  },
};
