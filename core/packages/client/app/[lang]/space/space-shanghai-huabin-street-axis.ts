import { civicFinishes } from './space-shanghai-civic-materials';
import {
  laneGuide, longwuPoint, longwuSeparators, longwuSignals, southboundBarriers, walkPosts,
} from './space-shanghai-huabin-street-longwu-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// Southbound approach to Longrui Road. Reproduce the lane symbols on
// the projecting blue plate, omitting the indistinct destination text.
function directionBoard(p: Plot) {
  const [x,z] = laneGuide;
  const angle = Math.PI-Math.atan2(59.7,156.6), c = Math.cos(angle), s = Math.sin(angle);
  const at = (u: number,y: number,d=0): Vec3 => [x+c*u-s*d,y,z+s*u+c*d];
  p.beam('steel',at(0,-.5),at(0,6.38),.235,8);
  p.beam('steel',at(0,-.5),at(0,-.116),.292,8);
  for (const h of [4.983,5.644,6.104]) p.beam('steel',at(0,h),at(-4.26,h),.08,6);
  p.box('steel',...at(-2.55,5.554,.094),3.94,1.822,.108,angle);
  const rect = (a: number,b: number,y: number,h: number,key='white',d=.167) =>
    p.quad(key,at(b,y,d),at(b,h,d),at(a,h,d),at(a,y,d));
  rect(-4.48,-.62,4.683,6.425,'guide',.156);
  rect(-4.48,-.62,5.982,6.009);
  for (let i=0;i<4;i++) {
    const u = -3.99+.951*i;
    rect(u-.05,u+.05,4.92,5.614);
    p.tri('white',at(u-.205,5.614,.167),at(u+.205,5.614,.167),at(u,5.872,.167));
    if (i===3) {
      rect(u+.05,u+.228,5.273,5.369);
      p.tri('white',at(u+.228,5.146,.167),at(u+.413,5.321,.167),at(u+.228,5.496,.167));
    } else for (let j=0;j<3;j++) rect(u+.46,u+.482,4.936+j*.328,5.144+j*.328);
  }
}

// The traffic controller does not supply phases to this crossing. Use
// the same unpowered coloured glass as the other civic signal heads.
export function crossingSignals(p: Plot, signals = longwuSignals) {
  const surface = civicFinishes((key,...args) => p.paint(key,...args));
  const lenses = ['lens-red','lens-amber','lens-green'];
  for (const key of ['charcoal',...lenses]) surface(key);
  for (const {base:[x,z],end:[a,b]} of signals) {
    const angle = Math.atan2(z-b,x-a), c = Math.cos(angle), s = Math.sin(angle);
    const at = (u: number,y: number,d=0): Vec3 => [a+c*u-s*d,y,b+s*u+c*d];
    p.beam('steel',[x,-.66,z],[x,6.042,z],.205,8);
    p.box('steel',x,-.365,z,.341,.577,.341,angle);
    p.beam('steel',at(0,5.706),[x,5.706,z],.163,7);
    p.beam('steel',at(7.42,5.706),[x,5.993,z],.076,6);
    for (const u of [.483,4.12]) {
      p.box('charcoal',...at(u,5.686,.202),.451,1.238,.26,angle);
      lenses.forEach((key,i) => {
        const h = 6.071-i*.385;
        const rim = (j: number,r: number,d: number) =>
          at(u+r*Math.cos(j*Math.PI/5),h+r*Math.sin(j*Math.PI/5),d);
        for (let j=0;j<10;j++) {
          p.tri(key,at(u,h,.34),rim(j,.143,.34),rim(j+1,.143,.34));
          if (j<5) p.quad('charcoal',rim(j,.174,.329),rim(j+1,.174,.329),rim(j+1,.174,.493),rim(j,.174,.493));
        }
      });
    }
  }
}

export function longwuAxis(p: Plot) {
  p.paint('guide',0x245493,.092,.633,.145);
  directionBoard(p);
  crossingSignals(p);
  for (const [x,z] of walkPosts) {
    p.beam('stripe',[x,-.519,z],[x,.221,z],.114,7);
    for (const y of [-.024,.107]) p.beam('white',[x,y,z],[x,y+.06,z],.12,7);
    p.box('steel',x,.233,z,.109,.031,.109);
  }
  const { inner, outer } = longwuSeparators;
  for (const section of southboundBarriers) {
    const blocks = section.map((z,i) => {
      const at = (d: number,y: number): Vec3 => [longwuPoint(-1,z,d)[0],y,z];
      const top = !i || i === section.length-1 ? -.269 : -.128;
      return [at(inner,-.609),at(inner+.115,top),at(outer-.115,top),at(outer,-.609)];
    });
    const a = blocks[0], b = blocks[blocks.length-1];
    p.quad('curb',a[3],a[2],a[1],a[0]);
    p.quad('curb',b[0],b[1],b[2],b[3]);
    for (let i=1;i<blocks.length;i++) for (let j=0;j<3;j++)
      p.quad('curb',blocks[i][j],blocks[i-1][j],blocks[i-1][j+1],blocks[i][j+1]);
  }
}
