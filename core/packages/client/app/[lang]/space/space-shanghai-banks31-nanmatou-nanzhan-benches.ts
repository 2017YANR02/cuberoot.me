import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  deckSeats, deckY, gardenSeats, seatY, terraceSeatKey,
} from './space-shanghai-banks31-nanmatou-nanzhan-terrace-plan';
import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

export const terraceSeats:ShanghaiSite={
  key:terraceSeatKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const at=siteAxis(nanzhanAxis);
    const p=new Plot(material,font,...at(1.29,113.674),'Nanzhan cast iron benches').palette();
    p.surface('honey-oak','wood',0xce8d53,.022,.66,.049);
    p.surface('cedar','wood',0xb6753f,.018,.63,.043);
    function seat([u,v]:Point,turned:boolean) {
      const level=turned?deckY:seatY;
      const f=stations(p,[at(u,v),at(u+(turned?0:1),v+(turned?1:0))]);
      const pos=(a:number,b:number,h:number):Vec3=>{
        const [x,z]=f.point(a,b);
        return [x,level+h,z];
      };
      // Six separated seat boards. A wedge at the back leans the whole
      // five-board backrest, leaving light between the timber slats.
      for (let i=0;i<6;i++) f.box(i%3?'honey-oak':'cedar',0,-.169+.084*i,
        level+.442+.003*(i-2),1.924,.078,.041);
      for (let i=0;i<5;i++) {
        const y=.493+.092*i,d=-.167-(y-.493)*.302;
        const timber=i%2?'cedar':'honey-oak';
        const end=(w:number)=>[
          pos(w,d-.023,y),pos(w,d+.023,y),pos(w,d-.003,y+.081),pos(w,d-.049,y+.081),
        ];
        const a=end(-.963),b=end(.963);
        for (let k=0;k<4;k++) {
          const j=(k+1)%4;
          p.quad(timber,a[k],b[k],b[j],a[j]);
        }
        p.quad(timber,a[0],a[1],a[2],a[3]);
        p.quad(timber,b[3],b[2],b[1],b[0]);
      }
      const beam=(a:Vec3,b:Vec3,w:number)=>p.beam('ink',a,b,w,5);
      for (const x of [-.871,-.289,.289,.871]) {
        f.box('ink',x,.036,level+.387,.045,.523,.064);
        beam(pos(x,-.194,.373),pos(x,-.321,.942),.052);
        for (const h of [.525,.889]) f.box('zinc',x,-.149-.302*(h-.493),level+h,.018,.021,.019);
        if (Math.abs(x)<.36) continue;
        for (const sign of [-1,1]) {
          f.box('liner',x,.029+sign*.259,level+.027,.132,.129,.067);
          f.box('ink',x,.029+sign*.259,level+.069,.082,.082,.051);
        }
        // Curving side rails and an arched cast support, open below.
        for (let j=0;j<10;j++) {
          const leg=(i:number)=>pos(x,.029+.259*Math.cos(i*Math.PI/10),.059+.328*Math.sin(i*Math.PI/10));
          const arm=(i:number)=>pos(x,.023+.214*Math.cos(i*Math.PI/10),.461+.192*Math.sin(i*Math.PI/10));
          beam(leg(j),leg(j+1),.061);
          beam(arm(j),arm(j+1),.038);
        }
        beam(pos(x,-.017,.12),pos(x,-.021,.38),.041);
        f.box('ink',x,-.317,level+.935,.072,.087,.045);
      }
      f.box('ink',0,-.015,level+.131,1.774,.036,.038);
      f.box('liner',0,-.104,level+.351,1.773,.062,.043);
    }
    for (const q of gardenSeats) seat(q,false);
    for (const q of deckSeats) seat(q,true);
    return p.finish();
  },
};
