import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  lawnBands, lawnBase, lawnField, lawnGrade, lawnHead, lawnKey, lawnPath, lawnRamp, lawnRim, lawnRow,
  lawnTop, slopeLevel,
} from './space-shanghai-banks31-nanmatou-nanpu-lawn-plan';
import { pavementBottom, shiboCourtWay } from './space-shanghai-banks31-nanmatou-plan';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function at([x,z]: Point,y: number): Vec3 { return [x,y,z]; }

// There is a broad grass tread between stone risers and a double number
// of steps through the three paved aisles. Emit the open vertical faces
// only once, including the half risers where the surfaces differ.
function amphitheatre(p: Plot) {
  const wall = (a: Point,b: Point,h: number,base: number) =>
    p.quad('precast',at(a,base),at(a,h),at(b,h),at(b,base));
  const top = (k: string,a: Point,b: Point,c: Point,d: Point,y: number) =>
    p.quad(k,at(a,y),at(d,y),at(c,y),at(b,y));

  for (const [first,end,count] of lawnBands) {
    const grass = count===8;
    for (let j=0; j<count; j++) {
      const t = j/count, q = (j+1)/count;
      const y = slopeLevel(8*q), lo = j ? slopeLevel(8*t) : pavementBottom;
      for (let i=first; i<end; i++) {
        const a = lawnRow(i,t), b = lawnRow(i+1,t);
        const d = lawnRow(i,q), c = lawnRow(i+1,q);
        wall(a,b,y,lo);
        if (grass) {
          const u = lawnRow(i,t+.017), v = lawnRow(i+1,t+.017);
          top('precast',a,b,v,u,y);
          top('turf',u,v,c,d,y);
          if (i===first) wall(lawnRow(i,t+.0625),a,y,slopeLevel(j+.5));
          if (i===end-1) wall(b,lawnRow(i+1,t+.0625),y,slopeLevel(j+.5));
          const pieces = Math.ceil(length(a,b)/1.471);
          for (let n=1; n<pieces; n++) {
            const r = n/pieces, s = between(a,b,r);
            p.beam('seam',at(s,j?lo+.014:lawnGrade),at(s,y+.009),.019);
            p.beam('seam',at(s,y+.006),at(between(u,v,r),y+.006),.016);
          }
        } else {
          top('flags',a,b,c,d,y);
          p.beam('shell',at(a,y+.005),at(b,y+.005),.093,4,.034);
          if (i===0) wall(d,a,y,pavementBottom);
          if (i===8) wall(b,c,y,pavementBottom);
        }
      }
    }
  }
  for (let i=0; i<lawnRim.length-1; i++) {
    const a = lawnHead[i], b = lawnHead[i+1], c = lawnRim[i+1], d = lawnRim[i];
    top('flags',a,b,c,d,lawnTop);
    wall(c,d,lawnTop,pavementBottom);
  }
  wall(lawnHead[9],lawnRim[9],lawnTop,pavementBottom);
  // Two level end lines, one planar inclined landing. The inner edge
  // starts flush with the park and meets the last step at the upper end.
  const [a,b,c,d] = lawnRamp;
  p.quad('flags',at(a,lawnGrade),at(d,lawnGrade),at(c,lawnTop),at(b,lawnTop));
  p.quad('precast',at(a,pavementBottom),at(a,lawnGrade),at(b,lawnTop),at(b,pavementBottom));
  p.quad('precast',at(c,pavementBottom),at(c,lawnTop),at(d,lawnGrade),at(d,pavementBottom));
  wall(d,a,lawnGrade,pavementBottom);
  for (let i=1; i<18; i++) {
    const t=i/18, y=lawnGrade+(lawnTop-lawnGrade)*t+.008;
    p.beam('seam',at(between(a,b,t),y),at(between(d,c,t),y),.024);
  }
}

function handrails(p: Plot) {
  function rail(a: Point,b: Point,from: number,to: number,fine: boolean,shared = false) {
    const n = Math.ceil(length(a,b)/1.96), steps = n*(fine?9:1);
    const high = fine ? 1.078 : .867;
    // On the grass side use the open lower rail from the photographs.
    for (const h of [high,.161])
      p.beam('shell',at(a,from+h),at(b,to+h),h>.8?.078:.054);
    for (let i=shared?1:0; i<=steps; i++) {
      const t=i/steps, u=between(a,b,t), y=from+(to-from)*t;
      const post=!fine||i%9===0;
      p.beam('shell',at(u,y+(post?-.049:.152)),at(u,y+high),post?.074:.029);
    }
  }
  for (const i of [0,1,4,5,8,9]) {
    const j = i===0||i===4||i===8 ? i+1 : i-1;
    const point = (t: number)=>between(lawnRow(i,t),lawnRow(j,t),.041);
    rail(point(.021),point(.997),slopeLevel(.5),lawnTop,i!==1&&i!==8);
  }
  for (let i=0; i<lawnRim.length-1; i++) {
    const a = between(lawnRim[i],lawnHead[i],.033);
    const b = between(lawnRim[i+1],lawnHead[i+1],.033);
    // The previous corner, including the return ramp, already owns its post.
    rail(a,b,lawnTop,lawnTop,true,true);
  }
  rail(lawnHead[9],lawnRim[9],lawnTop,lawnTop,true);
  const [a,b,c,d] = lawnRamp;
  for (const s of [.038,.967]) rail(between(a,d,s),between(b,c,s),lawnGrade,lawnTop,true);
}

export const nanpuLawnSite: ShanghaiSite = {
  key:lawnKey, ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,386,5297,'Nanpu central lawn');
    const plants = park(p);
    p.slab('turf',lawnField,pavementBottom,lawnBase);
    p.slab('flags',lawnPath,pavementBottom,lawnGrade);
    amphitheatre(p);
    handrails(p);

    // The two straight runs of separated pavers are visible from the deck.
    // Their ends are on the park paths; the rest of the lawn is open.
    for (const path of [
      [[371.716,5240.093],[387.371,5254.436],[414.342,5267.395]],
      [[346.963,5284.306],[365.933,5285.975],[392.322,5291.306]],
      [[414.673,5249.355],[414.387,5267.176]],
      [[319.67,5337.374],[335.741,5352.548]],
    ] as Plan[]) {
      for (let i=1; i<path.length; i++) {
        const a = path[i-1], b = path[i];
        const {box} = stations(p,[a,b]);
        const count = Math.round(length(a,b)/.62), pitch = length(a,b)/count;
        for (let j=0; j<count; j++)
          box('flags',pitch*(j+.5),0,-.65,pitch-.043,2.46,.083);
      }
    }

    // White guard rails, dark single-arm lanterns and small tree clusters.
    // Keep the view from the two upper landings open across the centre.
    for (const [x,z,angle] of [[339.74,5322.773,1.119],[365.87,5306.328,.992],
      [387.715,5291.58,.957],[403.314,5277.756,.631],[422.348,5266.268,1.838],
      [344.737,5331.671,-1.477]]) {
      const h = 4.58, c=Math.cos(angle), s=Math.sin(angle);
      p.taper('ink',[x,-.686,z],[x,h,z],.141,.074,6);
      p.taper('ink',[x,-.688,z],[x,.093,z],.201,.167,6);
      p.beam('ink',[x,h-.201,z],[x+c*.908,h+.072,z+s*.908],.082,6);
      p.box('ink',x+c*1.114,h+.096,z+s*1.114,.796,.131,.326,angle);
      p.box('honey',x+c*1.114,h+.018,z+s*1.114,.627,.049,.281,angle);
    }
    function cluster(a: Point,b: Point,n: number,height: number,r: number) {
      for (let i=0; i<n; i++) {
        const [x,z] = between(a,b,(i+.29+p.random()*.42)/n);
        const h = height+p.random()*2.678;
        avenue(p,plants,[x,z],-.661,h,r+p.random()*.798,6);
        for (let j=0; j<(n>1?9:3); j++) {
          const t = j*2.3983, d = 1.26+p.random()*1.284;
          plants.tuft(j%3?leaf.privet:leaf.silver,x+d*Math.cos(t),-.692,z+d*Math.sin(t),
            1.427+.429*p.random(),.438+.548*p.random(),5,.129);
        }
      }
    }
    cluster([326.08,5338.17],[357.37,5318.133],5,7.041,2.281);
    cluster([339.38,5344.817],[360.887,5331.441],4,8.017,2.296);
    cluster([340.64,5309.813],[349.951,5295.18],3,8.53,2.327);
    cluster([363.829,5268.723],[374.523,5247.545],4,8.991,2.516);
    cluster([382.341,5240.975],[408.55,5252.094],5,8.683,2.955);
    cluster([381.027,5247.803],[407.251,5259.05],4,8.771,2.951);
    cluster([420.411,5255.024],[430.225,5263.102],3,7.591,2.45);
    cluster([374.984,5296.041],[379.812,5294.494],1,8.121,2.735);
    plants.flush();
    return p.finish();
  },
};
