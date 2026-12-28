import { IcosahedronGeometry } from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Westin } from './space-shanghai-bund-westin-kit';

// Folded fan blades, alternating the age, droop and direction of each leaf.
// The toothed collars left by cut fronds continue down the full-size trunks.
export function palm(k: Westin, x: number, z: number, height: number, radius: number, base = 0) {
  const { m, drum } = k;
  const r = Math.min(.228,.031*height), top = height+base;
  drum(m.walnut,x,base+height/2,z,r*.82,height,r,9,true);
  const phase=1.71*x-.737*z;
  if (height>3) {
    const levels=Math.ceil(height/.482);
    for (let i=0;i<levels;i++) {
      for (let j=0;j<5;j++) {
        const a=j*pi*.4+i*.57+phase, ring=r*(1-.18*i/levels);
        const p=(offset: number, h: number, scale: number): Vec3 =>
          [x+ring*scale*Math.cos(a+offset),base+(i+h)*height/levels,z+ring*scale*Math.sin(a+offset)];
        const t=(i+j)%4?m.walnut:m.bronze;
        const tip=p(.103,1.04,1.244), left=p(-.64,.24,.967), right=p(.64,.24,.967);
        if (i<7) {
          const crest=p(.053,.203,1.134);
          t.triangle(left,tip,crest);
          t.triangle(crest,tip,right);
        } else t.triangle(left,tip,right);
      }
    }
    drum(m.bronze,x,base+.034,z,.414,.072,.42,12);
    for (const s of both) k.disc(m.lamp,x+.52*s,base+.013,z,.078,8,.023);
  }
  const n=height>3?26:12;
  for(let i=0;i<n;i++) {
    const a = phase+i*2.39996;
    const reach=radius*(.62+.38*Math.sin(i*1.61+phase)**2);
    const lift=radius*(.283+.45*Math.cos(i*.657+phase));
    const p=(d: number, u: number, up: number): Vec3 =>
      [x+d*reach*Math.cos(a)-u*radius*Math.sin(a),top+d*lift+up*radius,
        z+d*reach*Math.sin(a)+u*radius*Math.cos(a)];
    const leaf=i%4?m.leaf:m.shoot;
    for (const s of both) {
      const side=.116*s;
      leaf.triangle(p(0,0,-.047),p(.52,0,.207),p(.52,side,.102));
      leaf.triangle(p(.52,0,.207),p(.52,side,.102),p(1,side*.243,-.171));
      leaf.triangle(p(.52,0,.207),p(.617,side*.834,.084),p(.899,side*.946,-.21));
    }
  }
}

export function courtGarden(k: Westin) {
  const { m, box, drum }=k;
  for (const s of both) {
    for (const z of [2.65,5.64,8.27,11.46,14.23]) {
      drum(m.black,-26.483,.322,s*z,.335,.643,.23);
      drum(m.bronze,-26.483,.58,s*z,.359,.092,.359,12,true);
      palm(k,-26.48,s*z,.43,.875,.6);
    }
    for (const z of [3.42,10.62]) {
      drum(m.black,-36.84,.118,s*z,.277,.243);
      drum(m.steel,-36.84,.518,s*z,.103,.741,.157);
      drum(m.white,-36.84,.879,s*z,.098,.113);
    }
    box(m.trim,-41.21,.148,s*13.34,5.1,.376,8.68);
    box(m.leaf,-41.21,.372,s*13.34,4.963,.166,8.509);
    for(let j=0;j<8;j++) {
      const x=-42.92+(j%3)*1.021, z=s*(11.23+j*.741);
      k.g.add(new IcosahedronGeometry(1).scale(.91,.81,.95), (j%3?m.leaf:m.shoot).material, [x,.85,z]);
    }
    for(let j=0;j<11;j++) {
      const x=-39.15-.32*Math.sin(j*1.91), z=s*(10.33+j*.672);
      k.g.add(new IcosahedronGeometry(1).scale(.357,.281,.346), (j%3?m.velvet:m.shoot).material, [x,.59,z]);
    }
  }
  // Shallow granite basin in the forecourt, west of the service lane.
  box(m.black,-41.03,.214,0,4.68,.469,7.38);
  box(m.water,-41.03,.441,0,4.275,.096,6.989);
  for (const d of both) {
    box(m.bronze,-41.03+d*2.239,.494,0,.196,.174,7.366);
    box(m.bronze,-41.03,.494,d*3.59,4.281,.174,.176);
  }
  for (let j=0;j<7;j++) {
    for (let i=0;i<3;i++) {
      const x=-41.03+(i-1)*1.06,z=(j-3)*.848;
      const h=.583+.48*Math.cos(1.84*j+i)**2+.34*(1-Math.abs(j-3)/3);
      k.disc(m.white,x,.511,z,.083,7,.024);
      drum(m.glass,x,.486+h/2,z,.057,h,.119,7,true);
      k.g.add(new IcosahedronGeometry(1).scale(.149,.163,.151),m.glass.material,[x,.46+h,z]);
    }
  }
}
