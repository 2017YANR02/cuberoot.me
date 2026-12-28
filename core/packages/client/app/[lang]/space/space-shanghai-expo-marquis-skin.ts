import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { localFace, wordmark } from './space-shanghai-block';
import {
  axis, beltTop, crown, depth, ends, level, north, pi, pitch, podium, riverFold,
  room, setback, south, throat, top, width, type Marquis,
} from './space-shanghai-expo-marquis-kit';

const steps = [0,3.86,7.65,12.79,17.87, ...Array.from({length:36},(_,i)=>level(i+5)),crown];

// Two different grids share each storey. The glazed faces tip out towards
// the light, then fold back over the slab. The short ends are mostly solid,
// with three slender punched window stacks. No proxy wall behind the room.
export function tower(k: Marquis) {
  const {g,m,font,quad} = k;
  const {box,rod} = k.frame();
  function surface(west: boolean, mat: Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3,
    u: number, v: number, row: number, rowEnd: number) {
    if (west) quad(mat,a,b,c,d,u,v,row,rowEnd);
    else quad(mat,b,a,d,c,v,u,row,rowEnd);
  }

  for (let i=0; i<steps.length-1; i++) {
    const y0 = steps[i], y1 = steps[i+1], cap = i===steps.length-2;
    const high = y0 >= podium;
    const glassTop = cap ? y1-.18 : y1-(high?3.75-beltTop:Math.min(1.18,(y1-y0)*.21));
    const rake = cap ? .12 : high ? setback : .45;
    const closed = y0 >= top;
    const ledge = (bottom: number, upper: number, a: number, b: number, spandrel: boolean) => {
      const north0 = north + a*.55, north1 = north + b*.55;
      const south0 = south(bottom) - a*.55, south1 = south(upper) - b*.55;
      const row = i + (bottom-y0)/(y1-y0), end = i+(upper-y0)/(y1-y0);
      const tint = spandrel ? m.metal : cap ? m.publicGlass : high ? m.panes : m.publicGlass;

      for (const west of [true,false]) {
        const x0 = west ? a : depth-a, x1 = west ? b : depth-b;
        const outer = west ? -1 : 1;
        function band(mat: Material, l0: number, l1: number, r0: number, r1: number, out = 0) {
          const offset = west ? 0 : 57;
          surface(west,mat,[x0+out*outer,bottom,l0],[x0+out*outer,bottom,r0],
            [x1+out*outer,upper,r1],[x1+out*outer,upper,l1],
            (l0-north)*4/pitch+offset,(r0-north)*4/pitch+offset,row,end);
        }
        if (closed) {
          if (west && y0===room.y && !spandrel) {
            const l = room.z - room.half, r = room.z + room.half;
            band(tint,north0,north1,l,l);
            band(m.clear,l,l,r,r);
            band(tint,r,r,south0,south1);
          } else band(tint,north0,north1,south0,south1);
        } else {
          const r0 = throat(bottom), r1 = throat(upper);
          if (west || high) {
            band(tint,north0,north1,axis-r0,axis-r1);
            band(m.metal,axis+r0,axis+r1,south0,south1);
          } else {
            // The porte-cochère is wider than the atrium at both levels.
            // Return its sloping end walls to the sloping glass jambs.
            const finish = spandrel ? m.limestone : m.plaster;
            band(finish,axis-10.91,axis-10.91,axis-r0,axis-r1);
            band(finish,axis+r0,axis+r1,axis+10.91,axis+10.91);
          }
          // The lobby curtain pulls in by the centre line. The ten
          // cable-supported lites on the river side bend with the sill.
          // Leave a full-width clear route beside the drum at grade.
          if (spandrel || bottom > 0) {
            const n = west ? 14 : 10;
            const pt = (j: number, hi: boolean, lift = 0): Vec3 => {
              const t = 2*j/n-1, y = hi ? upper : bottom;
              return [(hi?x1:x0)+(west?riverFold(t,y):0)+outer*lift,y,axis+t*(hi?r1:r0)];
            };
            for(let j=0;j<n;j++) {
              surface(west,spandrel?m.metal:m.clear,pt(j,false),pt(j+1,false),
                pt(j+1,true),pt(j,true),j,j+1,row,end);
              if (!spandrel) {
                if (west || !high) rod(m.mullion,pt(j,false,.014),pt(j,true,.014),.037,.057);
                if(west && bottom<13 && j>0) {
                  for(const hi of [false,true]) {
                    const [x,y,z]=pt(j,hi,.033);
                    box(m.chrome,[x,y+(hi?-.18:.18),z],[.077,.065,.175]);
                  }
                }
              } else {
                // A folded aluminium sill also has an inside face and
                // two thin returns. The cable fixings seat in the sill.
                const p=(upper:boolean)=>pt(j,upper,-.073);
                const q=(upper:boolean)=>pt(j+1,upper,-.073);
                surface(!west,m.fold,p(false),q(false),q(true),p(true),j,j+1,0,1);
                for(const hi of [true,false]) {
                  surface(hi?west:!west,m.mullion,pt(j,hi),pt(j+1,hi),q(hi),p(hi),j,j+1,0,1);
                }
                if (west && bottom < 19)
                  rod(m.fold,pt(j,false,.022),pt(j+1,false,.022),.051);
              }
            }
          }
        }
        if (spandrel || (!west && !high)) continue;
        const limit = closed ? north+width : axis-throat(bottom);
        for(let j=1;j<13;j++) {
          const z = north+j*pitch;
          if(z+.39>limit) continue;
          // Pair the deep jamb blades with warm perforated louvres,
          // interrupted at every floor by the continuous silver ledge.
          band(m.vent,z-.31,z-.31,z+.31,z+.31,.027);
          for (const side of ends)
            band(m.fold,z+side*.335-.032,z+side*.335-.032,z+side*.335+.032,z+side*.335+.032,.061);
          if(i<7 || j%3===0) {
            const l = z + .343;
            const x = west ? Math.min(x0,x1)-.018 : Math.max(x0,x1)+.018;
            surface(west,m.mullion,[x0,bottom,l],[x,bottom,l+.04],[x,upper,l+.04],
              [x1,upper,l],0,1,0,1);
          }
        }
      }

      for (const side of ends) {
        const z0 = side < 0 ? north0 : south0;
        const z1 = side < 0 ? north1 : south1;
        const strip = (mat: Material, start: number, stop: number, first = false, last = false, lift = 0) =>
          surface(side>0,mat,[first?a:start,bottom,z0+side*lift],[last?depth-a:stop,bottom,z0+side*lift],
            [last?depth-b:stop,upper,z1+side*lift],[first?b:start,upper,z1+side*lift],
            start/1.6,stop/1.6,row,end);
        if(!high) {
          strip(spandrel?m.fold:m.wash,0,side<0?4.77:3.68,true);
          if(side>0) {
            const back=80.19;
            surface(true,spandrel?m.fold:m.metal,[3.16,bottom,z0],[3.16,bottom,back],
              [3.16,upper,back],[3.16,upper,z1],0,1,0,1);
          }
          continue;
        }
        if(spandrel) {
          strip(m.fold,0,depth,true,true);
          continue;
        }
        let begin=0;
        for(const centre of [3.44,depth*.5,depth-3.44]) {
          strip(m.wash,begin,centre-.81,begin===0);
          strip(m.publicGlass,centre-.81,centre+.81);
          begin=centre+.81;
        }
        strip(m.wash,begin,depth,false,true);
        for(const x of [1.47,5.58,7.02,8.46,9.9,13.94,15.38,16.82,18.26,22.37])
          strip(m.fold,x-.013,x+.013,false,false,.016);
      }
    };
    ledge(y0,glassTop,rake,0,false);
    const nextRake = cap ? 0 : y1<podium ? .45 : y1===level(40) ? .12 : setback;
    ledge(glassTop,y1,0,nextRake,true);
  }
  // Three smaller folds along the promenade carry through the tiered
  // podium language, stopping well short of the curved curtain wall.
  for(const y of [1.36,5.26,9.78]) {
    const z=north+.41, end=axis-throat(y)-2.84;
    quad(m.metal,[.071,y,z],[.071,y,end],[-.456,y+.322,end],[-.456,y+.322,z]);
    quad(m.publicGlass,[-.456,y+.322,z],[-.456,y+.322,end],[.061,y+1.208,end],[.061,y+1.208,z],
      0,(end-z)/1.4,0,1);
    for(let j=0;j<29;j++) {
      const u=z+(end-z)*j/29;
      rod(m.fold,[-.462,y+.323,u],[.047,y+1.213,u],.038);
    }
  }
  // Inset the plant screen and heat rejection banks behind the crown.
  box(m.fold,[depth/2,crown-2.41,north+width/2],[depth-.19,.25,width-.19]);
  for(const x of [1.2,depth-1.2]) {
    box(m.metal,[x,crown-1.14,north+width/2],[.118,2.28,width-.48]);
    box(m.fold,[x<4?.583:depth-.583,crown-.073,north+width/2],[1.165,.141,width-.043]);
  }
  for(const z of [north+1.04,north+width-1.04]) {
    box(m.metal,[depth/2,crown-1.136,z],[depth-2.4,2.25,.13]);
    box(m.fold,[depth/2,crown-.067,z<north+3?north+.54:north+width-.54],[depth-2.276,.133,1.08]);
  }
  for(const z of [north+9.8,north+width-9.8]) {
    box(m.vent,[depth*.5,crown-1.505,z],[13.2,1.576,9.36]);
    for(const x of [7.9,11.92,15.94])for(const j of ends){
      k.frame().drum(m.fold,[x,crown-.607,z+j*2.09],1.65,.28,1.71,12);
      k.frame().drum(m.mullion,[x,crown-.464,z+j*2.09],1.42,.037,1.45,12);
    }
  }
  box(m.metal,[depth*.5,crown-1.417,north+width*.5],[8.7,1.82,12.1]);
  const label = 'JW MARRIOTT';
  if ([...label].every(ch=>font.data.glyphs[ch])) for (const west of [true,false]) {
    const face = localFace(west?0:depth,north+width*.5,west?pi/2:-pi/2);
    wordmark(g,face,font,label,[0,crown-1.98,.085],26.3,2.25,m.letters,
      {weight:0,curveSegments:3,depth:.149,spacing:.092});
  }
}
