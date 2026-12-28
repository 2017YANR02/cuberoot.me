import { IcosahedronGeometry } from 'three';
import { localFace } from './space-shanghai-block';
import { both, pi, type Westin } from './space-shanghai-bund-westin-kit';
import type { Vec3 } from './space-state';

// Crystal Garden occupies the top gallery under the second glass roof.
// The central aisle continues through both openings to the atrium walk.
const floor=15.012;

function table(k:Westin,x:number,z:number,offset:number) {
  const {m,disc}=k;
  const top=floor+.761;
  const hem=(i:number,edge:boolean):Vec3=>{
    const a=i*pi/12, pleat=i%2===0?.096:0;
    const r=edge?1.048:.962+pleat;
    return [x+r*Math.cos(a),edge?top:floor+.065+pleat*.347,z+r*Math.sin(a)];
  };
  for(let i=0;i<24;i++) m.cloth.quad(hem(i,false),hem(i,true),hem(i+1,true),hem(i+1,false));
  disc(m.ivory,x,top,z,1.048,24);
  disc(m.glass,x,top+.026,z,.506,16);
  disc(m.gold,x,top+.028,z,.079,8);

  for(let j=0;j<6;j++) {
    const a=j*pi/3+offset, f=localFace(x,z,a);
    const p=(w:number,h:number,d:number)=>f(w,floor+h,d);
    // Timber uprights flare above the lighter, upholstered seat.
    for(const s of both) {
      m.walnut.strut(p(.221*s,0,1.623),p(.268*s,1.041,1.708),.067,3);
      m.walnut.strut(p(.215*s,0,1.18),p(.213*s,.45,1.194),.065,3);
    }
    m.cloth.quad(p(-.247,.442,1.162),p(-.247,.442,1.657),p(.247,.442,1.657),p(.247,.442,1.162));
    m.cloth.quad(p(-.247,.374,1.162),p(-.247,.442,1.162),p(.247,.442,1.162),p(.247,.374,1.162));
    m.walnut.quad(p(-.264,.423,1.666),p(.264,.423,1.666),p(.282,1.037,1.716),p(-.282,1.037,1.716));
    m.cloth.quad(p(-.233,.449,1.65),p(.233,.449,1.65),p(.266,1.044,1.702),p(-.266,1.044,1.702));
    m.bronze.strut(p(-.273,1.036,1.707),p(.273,1.036,1.707),.046,3);

    disc(m.linen,...p(0,.784,.797),.161,9,-.012);
    const stem=p(-.184,.858,.653);
    m.steel.strut(p(-.184,.759,.653),stem,.012,3);
    const rim=(i:number)=>p(-.184+.046*Math.cos(i*pi/3),.946,.653+.046*Math.sin(i*pi/3));
    for(let i=0;i<6;i++) m.glass.triangle(stem,rim(i),rim(i+1));
    m.linen.triangle(p(-.104,.791,.701),p(.089,.791,.719),p(.061,.858,.856));
  }
}

function painting(k:Westin,x:number,z:number) {
  const {m,box}=k;
  box(m.walnut,x,15.111,z,3.612,.207,.536);
  for(const d of both) box(m.ash,x+d*1.64,16.245,z,.127,2.362,.167);
  for(let i=0;i<21;i++) {
    const h=15.264+i*.105;
    m.ash.quad([x-1.624,h,z-.053],[x+1.624,h,z-.053],[x+1.624,h+.082,z+.057],[x-1.624,h+.082,z+.057]);
  }
  box(m.walnut,x,16.413,z,1.182,1.542,.217);
  box(m.ivory,x,16.413,z,1.031,1.383,.245);
  for(const d of both) {
    const p=(u:number,y:number,depth:number):Vec3=>[x+u*d,y,z+d*depth];
    // Each of the paired screens has its own small mountain landscape.
    const phase=1.23*x+.338*z+d;
    for(let i=0;i<3;i++) {
      const hill=(j:number,high:boolean)=>{
        const y=16.579-.257*i+.188*Math.sin(j*.749+phase+i)+.093*Math.cos(j*1.523-i+phase);
        return p(-.458+.916*j/12,high?y:15.793,.128+i*.006);
      };
      const pigment=[m.cloth,m.steel,m.blue][i];
      for(let j=0;j<12;j++) pigment.quad(hill(j,false),hill(j+1,false),hill(j+1,true),hill(j,true));
    }
    const cx=.244*Math.sin(phase);
    const sun=(i:number)=>p(cx+.083*Math.cos(i*pi/6),16.871+.083*Math.sin(i*pi/6),.137);
    for(let i=0;i<12;i++) m.velvet.triangle(p(cx,16.871,.137),sun(i),sun(i+1));
  }
}

function ficus(k:Westin,x:number,z:number) {
  const {m,drum,g}=k;
  drum(m.trim,x,15.402,z,.471,.781,.282,9);
  for(let i=0;i<4;i++) {
    const a=i*2.38+z,u=x+Math.cos(a)*.491,v=z+Math.sin(a)*.492,h=17.567+.478*Math.cos(i*5.225);
    m.walnut.strut([x,15.733,z],[u,h,v],.082,3);
    g.add(new IcosahedronGeometry(1).scale(.788,.672,.751),i%3?m.leaf.material:m.shoot.material,[u,h,v]);
  }
}

export function crystalGarden(k:Westin) {
  const {m,box}=k;
  box(m.marble,22,15.001,0,15.243,.022,26.072);
  for(let i=-5;i<=5;i++) {
    const z=i*2.381;
    m.cloth.quad([14.41,15.016,z],[14.41,15.016,z+.057],[29.56,15.016,z+.057],[29.56,15.016,z]);
  }
  for(let i=-3;i<=3;i++) {
    const x=22+i*2.354;
    m.cloth.quad([x,15.018,-12.958],[x,15.018,12.958],[x+.053,15.018,12.958],[x+.053,15.018,-12.958]);
  }
  box(m.walnut,29.787,16.547,0,.237,3.108,26.38);
  box(m.ivory,29.789,19.371,0,.241,2.574,26.4);
  for(const s of both) {
    const side=s*13.124;
    box(m.ivory,22,19.314,side,15.64,2.68,.202);
    for(const d of both) {
      const x=22+d*4.543;
      box(m.walnut,x,16.493,side,6.54,2.99,.231);
      box(m.gold,22+d*1.299,16.486,side,.124,2.965,.292);
      box(m.lamp,x,17.99,side-.118*s,6.434,.104,.078);
      ficus(k,22+d*6.016,s*11.155);
      ficus(k,22+d*6.263,s*3.681);
    }
    for(const z of [-7.911,0,7.911]) table(k,22+3.372*s,z,.249*z+.04*s);
    for(const d of both) painting(k,22+s*3.341,d*3.954);
  }
  for(let i=0;i<9;i++) box(m.ash,29.613,16.496,(i-4)*3.102,.131,3.016,.138);
  for(const v of [-7.045,0,7.045]) {
    m.steel.strut([14.93,20.344,v],[29.046,20.344,v],.045);
    for(let i=0;i<5;i++) box(m.white,16.32+i*2.84,20.28,v,.16,.146,.141);
  }
}
