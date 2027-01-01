import { DoubleSide } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { backstop } from './space-shanghai-banks31-nanmatou-dongjiang-panels';
import {
  fieldKey, fieldLevel, netCorners, rangeField, yardSigns,
} from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Face, Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

const y=fieldLevel;
const frame='green-net-post';
const mesh='green-mesh';

export const dongjiangField:ShanghaiSite={
  key:fieldKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(73,-125),'Dongjiang lattice masts').palette();
    const {point,box,slab}=stations(p,nanzhanAxis);
    const xyz=(u:number,v:number,h:number):Vec3=>{
      const [x,z]=point(u,v);
      return [x,h,z];
    };
    p.paint(frame,0x30534c,.291,.622,.014);
    p.paint(mesh,0x385047,.172,.683,.008).side=DoubleSide;
    p.paint('red-type',0xad3624,.118,.544,.109);
    slab('turf',rangeField,y);
    // A low mowing stripe, shorter oval greens and sparse resting balls.
    // Leave both flanks of the fairway tapering into the tall nets.
    for (let j=0;j<14;j++) {
      const v=-34.166-13.726*j,a=(Math.abs(v)-32)*.123;
      box('lawn',74.232,v,y+.008,143.621-2*a,5.476,.027);
    }
    for (const [i,[u,v,label]] of yardSigns.entries()) {
      const [x,z]=point(u,v);
      const green:Plan=Array.from({length:21},(_,j)=>{
        const a=j*2*Math.PI/21,d=5.431+.754*Math.sin(i+3*a);
        return point(u+1.367*d*Math.cos(a),v+d*Math.sin(a));
      });
      p.slab('verge',green,y+.003,y+.049);
      p.band('rust',x,z,2.437,y+.094,.179,.089,24);
      for (const d of [-1,1]) box(frame,u+d*.718,v,y+.216,.061,.086,.479);
      box('chalk',u,v,y+.574,1.872,.097,.647);
      const f:Face=(a,b,c=0)=>p.point(...xyz(u+a,v+c,b));
      printSign(p.g,f,font,label,[0,y+.577,.06],label.length*.356,.431,p.finishMaterial('red-type'));
    }
    for (let i=0;i<604;i++) {
      const v=-32.367-p.random()**1.722*114;
      const u=19.756+p.random()*104.739;
      const h=y+.071,d=.026+p.random()*.028;
      p.tri('chalk',xyz(u-d,v+d,h-.022),xyz(u,v,h+d),xyz(u+d,v+d,h-.022));
      p.tri('chalk',xyz(u+d,v+d,h-.022),xyz(u,v,h+d),xyz(u,v-d,h-.022));
    }

    // Trussed posts, in three chords around an open triangular shaft.
    // The two long edges rise toward the far yardage boards. No roof net.
    function mast([u,v]:Point,height:number,lit:boolean) {
      const chord=(i:number,h:number)=>{
        const radius=.431-.157*h/height,t=i*2*Math.PI/3;
        return xyz(u+radius*Math.cos(t),v+radius*Math.sin(t),y+h);
      };
      box('precast',u,v,y+.104,.896,.896,.51);
      for (let j=0;j<3;j++) {
        p.taper(frame,chord(j,.107),chord(j,height+.31),.157,.108,5);
        for (let i=0;i<15;i++) {
          const k=j+i%2;
          p.beam(frame,chord(k,i*height/15),chord(2*j+1-k,(i+1)*height/15),.046,3);
        }
      }
      if (lit) {
        const y0=y+height-.916;
        box(frame,u,v,y0,1.994,.718,.52);
        box('honey',u,v+.372,y0,1.786,.065,.363);
      }
    }

    function net(a:Point,b:Point,h0:number,h1:number,ad:number) {
      const [u,v]=a,du=b[0]-u,dv=b[1]-v,d=Math.hypot(du,dv);
      const path=(t:number,h:number)=>xyz(u+du*t,v+dv*t,h);
      const lift=(t:number)=>y+h0+(h1-h0)*t-3.65*t*(1-t);
      const slots=Math.round(d/1.384);
      const da=.021/d;
      for (let j=1;j<slots;j++) {
        const t=j/slots;
        p.quad(mesh,path(t-da,y),path(t+da,y),path(t+da,lift(t)),path(t-da,lift(t)));
      }
      // The net remains transparent even when viewed through both spans.
      // Follow the sag of the head rope on each supporting horizontal.
      for (let i=0;i<4;i++) {
        const s=i/4,t=(i+1)/4;
        p.beam(frame,path(s,lift(s)),path(t,lift(t)),.106);
        for (let j=1;j<16;j++) {
          const h=y+(lift(s)-y)*j/16,k=y+(lift(t)-y)*j/16;
          p.quad(mesh,path(s,h-.017),path(s,h+.017),path(t,k+.017),path(t,k-.017));
        }
      }
      const A=point(u,v),B=point(...b);
      p.stick(frame,A,B,y+.318,.782,.146);
      p.stick(frame,A,B,y+1.56,.154,.136);
      if (ad>=0) backstop(p,A,B,y,ad);
    }

    p.paint('screen-green',0x50746a,.167,.597,.067);
    const heights=[18.267,22.568,33.844,34.437,34.137,33.687,21.243];
    let panel=0;
    for (let k=1;k<netCorners.length;k++) {
      const a=netCorners[k-1],b=netCorners[k],du=b[0]-a[0],dv=b[1]-a[1];
      const n=Math.round(Math.hypot(du,dv)/19.374);
      let last=a,top=heights[k-1];
      if (k===1) mast(last,top,false);
      for (let i=1;i<=n;i++) {
        const f=i/n,h=heights[k-1]*(1-f)+heights[k]*f;
        const q:Point=[a[0]+du*f,a[1]+dv*f];
        net(last,q,top,h,k>=3&&k<=5||k===6&&i<=4?panel++:-1);
        mast(q,h,k>=3&&k<=5&&i%2===0);
        last=q;top=h;
      }
    }
    return p.finish();
  },
};
