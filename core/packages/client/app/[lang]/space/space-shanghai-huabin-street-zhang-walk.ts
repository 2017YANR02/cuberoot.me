import { localFace } from './space-shanghai-block';
import { spanSides } from './space-shanghai-huabin-street-span-plan';
import {
  zhangLength, zhangMasts, zhangWalkDeck, zhangWalkKey, zhangWalkOrigin, zhangWalkPiers, zhangWalkRow, zhangWalkRows,
} from './space-shanghai-huabin-street-zhang-walk-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

type Row=ReturnType<typeof zhangWalkRow>;
function frame(r:Row) {
  const f=localFace(...r.point(0),r.angle);
  return (d:number,h:number,w:number)=>f(d,r.y+h,w);
}
function deck(p:Plot) {
  for(const {finish,face} of zhangWalkDeck)p.tri(finish,...face);
  for(let i=1;i<zhangWalkRows.length;i++){
    const a=zhangWalkRows[i-1],b=zhangWalkRows[i];
    const span=a.t>=0&&b.t<=zhangLength;
    const face=(k:string,u:number,h:number,v:number,l:number)=>{
      p.quad(k,a.at(u,h),b.at(u,h),b.at(v,l),a.at(v,l));
    };
    if(span){
      face('soffit',.766,-1.046,-.766,-1.046);
      face('island',-.626,.124,.626,.124);
    }
    for(const side of spanSides) {
      const band=(k:string,d:number,h:number,v:number,l:number)=>{
        if(side>0)face(k,d,h,v,l);
        else face(k,-v,l,-d,h);
      };
      band('shell',4,.09,4,-.169);
      band('rim',3.825,.09,4,.09);
      band('edge',3.825,0,3.825,.09);
      if(span) {
        band('soffit',4,-.169,1.066,-.32);
        band('shell',1.066,-.32,.766,-1.046);
        band('rim',.626,.124,.626,-.01);
      } else {
        const wall=(r:Row)=>r.at(3.915*side,-.806-r.y);
        const [u,v]=side>0?[a,b]:[b,a];
        p.quad('abutment',u.at(side*4,-.169),v.at(side*4,-.169),wall(v),wall(u));
      }
      // Full-height sheets of structural glass, seated in a continuous
      // metal shoe. Only the sheet ends and the top rail have a trim.
      const d=side*3.908;
      p.quad('glass',a.at(d,.09),a.at(d,1.211),b.at(d,1.211),b.at(d,.09));
      p.beam('rim',a.at(d,1.212),b.at(d,1.212),.062,6);
      p.beam('edge',a.at(d,.09),a.at(d,1.203),.014);
      p.beam('recess',a.at(d-side*.025,1.188),b.at(d-side*.025,1.188),.018);
    }
    if(!span)continue;
    // The overhang tapers to the edge. Each web meets the inclined
    // sides of the hollow box, with a narrow return along its bottom.
    const f=frame(zhangWalkRow((a.t+b.t)*.5));
    for(const side of spanSides){
      const rib=(s:number):Vec3[]=>[
        f(side*.922,-.271,s),f(side*3.977,-.153,s),f(side*3.97,-.201,s),f(side*.818,-.853,s),
      ];
      const L=rib(-side*.048),R=rib(side*.048);
      p.quad('shell',L[0],L[1],L[2],L[3]);
      p.quad('shell',R[3],R[2],R[1],R[0]);
      p.quad('soffit',L[3],L[2],R[2],R[3]);
    }
  }
  for(const t of [0,zhangLength]){
    const r=zhangWalkRow(t),f=frame(r);
    p.beam('joint',f(-3.827,.008,0),f(3.827,.008,0),.093,4,.017);
    const [x,z]=r.point(0),height=r.y+.479;
    p.box('abutment',x,height/2-.803,z,7.96,height,.46,r.angle);
    p.box('soffit',x,r.y-.69,z,2.07,.704,.82,r.angle);
  }
  for(const r of zhangWalkPiers){
    const [x,z]=r.point(0);
    const height=r.y-.461;
    p.box('abutment',x,height/2-.81,z,1.943,height,1.368,r.angle);
    p.box('abutment',x,r.y-1.286,z,2.185,.307,1.647,r.angle);
    p.box('joint',x,r.y-1.1,z,1.422,.144,1.054,r.angle);
  }
}

function truss(p:Plot) {
  const anchors=[0,...zhangMasts,zhangLength];
  const tiers=[[7.98,1.619,3],[4.92,1.021,2],[3.37,.722,1]];
  for(const [i,t] of zhangMasts.entries()){
    const row=zhangWalkRow(t),f=frame(row);
    const [h,lean,count]=tiers[Math.min(i,5-i)];
    const at=(y:number,u=0,v=0)=>f(u-lean*y/h,y,v);
    // Broad faces, chamfered corners and taper towards the cable forks.
    const cross=(y:number)=>{
      const w=.227-.123*y/h,d=w*1.117;
      return [[-w,-d*.76],[-w*.72,-d],[w*.72,-d],[w,-d*.76],[w,d*.76],[w*.72,d],[-w*.72,d],[-w,d*.76]]
        .map(([u,v])=>at(y,u,v));
    };
    const start=cross(.136),end=cross(h);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      p.quad('shell',start[i],end[i],end[j],start[j]);
      if(i>0&&i<7)p.tri('rim',end[0],end[j],end[i]);
    }
    const [x,z]=row.point(0);
    p.box('rim',x,row.y+.173,z,.756,.105,.852,row.angle);
    for(const s of spanSides){
      const adj=anchors[i+1+s];
      for(let n=0;n<count;n++){
        const y=h-.388-n*.285;
        const foot=zhangWalkRow(adj-s*(.463+.411*n));
        for(const side of spanSides){
          const a=at(y,.096*side,s*.111);
          const b=foot.at(.179*side,.213);
          const along=(t:number):Vec3=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
          p.beam('wire',a,b,.039,6);
          p.beam('rim',a,along(.041),.108,7);
          p.beam('rim',along(.936),b,.117,7);
          p.beam('joint',along(.931),along(.941),.122,7);
        }
        const [u,v]=foot.point(0);
        p.box('rim',u,foot.y+.183,v,.537,.123,.306,foot.angle);
      }
    }
  }
}

// The outer spans have headroom below the first high pair of cables.
// Seat boards follow the longitudinal grade of the central separator.
function seats(p:Plot,t:number) {
  for(const side of spanSides){
    for(const d of [-1.34,0,1.34]){
      const r=zhangWalkRow(t+d),[x,z]=r.point(side*.381);
      p.box('joint',x,r.y+.277,z,.476,.309,.112,r.angle);
    }
    for(let i=0;i<5;i++){
      const pt=(q:number)=>zhangWalkRow(t+q).at(side*(.168+i*.105),.438);
      p.beam('timber',pt(-1.545),pt(1.545),.095,4,.052);
    }
  }
}

export const huabinZhangjiatangWalk:ShanghaiSite={
  key:zhangWalkKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...zhangWalkOrigin,'Zhangjiatang pedestrian bridge');
    p.surface('shell','enamel',0xe2e5e3,.233,.493,.027);
    p.surface('rim','aluminium',0xc3c9ca,.491,.361,.024);
    p.surface('wire','aluminium',0x696c6a,.563,.38,.017);
    p.surface('soffit','enamel',0xb5c0c1,.213,.576,.014);
    p.surface('abutment','concrete',0xa7a6a0,.034,.861,.011);
    p.surface('run','asphalt',0xc38473,.019,.906,.027);
    p.surface('path','pavers',0xc9c2b4,.028,.831,.026);
    p.surface('island','concrete',0x9b9c97,.054,.812,.021);
    p.surface('glass','clear',0xa3babc,.184,.212,.012,true);
    p.surface('timber','wood',0xa07858,.077,.711,.019);
    p.paint('edge',0x7c9a9b,.331,.463,.013);
    p.paint('joint',0x4f585c,.396,.519,.011);
    p.paint('recess',0xffdea2,.242,.373,.478);
    deck(p);
    truss(p);
    seats(p,6.82);
    seats(p,zhangLength-6.82);
    return p.finish();
  },
};
