import { block, corners, front, length, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { box } from './space-shanghai-huangpu-street-kit';
import {
  zhangArcFloors, zhangArcKey, zhangArcPitch, zhangArcRoof, zhangArcs, zhangArcTop,
} from './space-shanghai-huabin-street-zhang-arc-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

function inset(ring:Plan,d:number) {
  const path=[ring[ring.length-1],...ring,ring[0]];
  return ring.map((_,i)=>offsetPoint(path,i+1,d));
}

export const huabinZhangjiatangArc:ShanghaiSite={
  key:zhangArcKey,ways:zhangArcs.map(r=>r.way),
  build(lots,material) {
    const anchor:Point=[-4516,11307];
    const {g,finish,group}=block('Zhangjiatang north riverfront',anchor,lots,material);
    const stone=new Members(g,finish('Grey panels',0xb3aea7,.078,.686,.024));
    const edge=new Members(g,finish('Silvery slab ends',0xd0ccc2,.179,.526,.031));
    const red=new Members(g,finish('Red brown stone',0x72413a,.113,.618,.017));
    const metal=new Members(g,finish('Deep bronze',0x393936,.353,.417,.026));
    const grey=new Members(g,finish('Shaded reveals',0x777572,.109,.731,.019));
    const glass=new Members(g,curtain(finish('Living room bays',0x69818c,.294,.228,.002),'apartment'));
    const lobby=new Members(g,curtain(finish('Ground glazing',0x40545d,.271,.222,.002),'entrance'));
    const deck=zhangArcRoof,top=zhangArcTop;
    const lift=([x,z]:Point,y:number):Vec3=>[x,y,z];
    const wall=(m:Members,a:Point,b:Point,lo:number,hi:number)=>
      m.quad(lift(a,lo),lift(a,hi),lift(b,hi),lift(b,lo),0,0,length(a,b),hi-lo);
    for(const [tower,t] of zhangArcs.entries()){
      const relative=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
      const ring=t.ring.map(relative),n=ring.length;
      const trim=inset(ring,.045),inner=inset(ring,.386),light=inset(ring,.28);
      const roof=inset(ring,1.786);
      for(let i=0;i<n;i++){
        const j=(i+1)%n,q=Math.min(i,n-1-i),back=q<=3,curve=q>3&&q<11;
        const a=ring[i],b=ring[j],r=inner[i],s=inner[j];
        const f=front(r,s),span=length(r,s),w=span*.5;
        const cap=(low:number,high:number,crown=false)=>{
          const u=crown?light[i]:r,v=crown?light[j]:s;
          // The rounded bands share mitres. Both soffit and upper sill
          // are visible from the bridge and the park on the far side.
          grey.quad(lift(a,low),lift(b,low),lift(v,low),lift(u,low));
          stone.quad(lift(a,high),lift(u,high),lift(v,high),lift(b,high));
          if(crown){
            wall(edge,a,b,low,high);
            wall(grey,v,u,low,high);
          }else{
            wall(stone,a,b,low,high-.073);
            wall(edge,a,b,high-.073,high);
          }
        };
        wall(grey,a,b,-.27,.028);
        cap(.028,.322);
        const post=q===1||q===4||q===11||q===14;
        if(post)box(q===4?stone:red,f,w-.137,deck*.5,.183,.318,deck-.218,.431);
        if(q===0||q===3){
          // A narrow louvred service bay and dark return on the inland elevation.
          box(stone,f,-w+.194,deck*.5,.119,.385,deck-.304,.347);
          sheet(metal,f,.31,deck-.17,-w+.376,-w+.961,.053);
        }
        let bays=back?3:Math.max(1,Math.round(span/1.463));
        if(curve)bays=2;
        const head=back?.614:.363;
        for(let k=0;k<zhangArcFloors;k++){
          const y=.214+k*zhangArcPitch,lo=y+.108,ceiling=y+zhangArcPitch;
          const ledge=ceiling-head,hi=ceiling+.108;
          const side=k===0?lobby:glass;
          const slot=i*4+37*tower;
          sheet(side,f,lo,ledge,-w,w,0,slot,k,slot+bays,k+1);
          sheet(metal,f,ledge-.089,ledge,-w,w,.012);
          const rail=back?lo+.918:lo+.603;
          sheet(metal,f,rail,rail+.057,-w,w,.036);
          for(let m=0;m<bays;m++){
            const x=w-span*m/bays;
            sheet(metal,f,lo,ledge,x-.063,x,.025);
          }
          if(q===0||q===3){
            for(let h=0;h<5;h++)sheet(grey,f,lo+.206+h*.54,lo+.296+h*.54,-w+.39,-w+.927,.079);
          }
          cap(ledge,hi);
        }
        // Both towers have an open rounded roof beam, framing a
        // smaller services enclosure. The outline stays clear of glass.
        cap(top-.297,top,true);
        if(i%2===0||post)box(edge,f,w-.088,(deck+top-.189)/2,.213,.181,top-deck-.317,.239);
        wall(grey,trim[i],trim[j],deck+.108,deck+.344);
        wall(stone,inner[j],inner[i],deck+.108,deck+.344);
        stone.quad(lift(trim[i],deck+.344),lift(r,deck+.344),lift(s,deck+.344),lift(trim[j],deck+.344));
      }
      g.extrude({points:corners(inner)},deck-.137,.252,grey.material);
      const penthouse=(u:number,v:number,w:number,d:number,h:number)=>{
        const f=(x:number,y:number,z=0):Vec3=>lift(relative(t.at(x+u,z+v)),y);
        box(stone,f,0,deck+.101+h/2,0,w,h,d);
        box(edge,f,0,deck+.15+h,0,w+.211,.119,d+.211);
        for(const sign of [-1,1])for(let i=0;i<4;i++)
          box(metal,f,0,deck+.416+i*.259,sign*(d/2+.019),w*.76,.163,.059);
      };
      penthouse(0,-1.9,13.36,6.77,1.831);
      for(const sign of [-1,1])penthouse(sign*10.78,-1.79,6.24,4.81,1.442);
      for(let i=0;i<n;i++)if(i===2||i===n-3){
        const f=front(roof[i],roof[i+1]);
        box(grey,f,0,deck+.493,0,2.316,.793,1.253);
        for(let j=0;j<3;j++)box(metal,f,0,deck+.328+j*.191,.641,2.134,.118,.047);
      }
    }
    for(const m of [stone,edge,red,grey,metal,glass,lobby])m.flush();
    return group();
  },
};
