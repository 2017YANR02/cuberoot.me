import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { hallFloor as F, teaFloor as T, salonAxis as A, riverDoors } from './space-shanghai-shangri-lobby-plan';
import { pi, sides, wave, type Kit } from './space-shanghai-shangri-lobby-kit';

// Fit the existing hood lights and fixed glass from hotelEntrances.portals.
// The brass profiles are estimates. Match the hood's 24 sides and the
// glazing's 16 chords per half turn so the beads stay seated on the glass.
function portalTrim({ m, skin }: Kit, centre: number) {
  const axis = 22.52 - riverDoors.u + .45;
  const arc = (radius: number, y: number, n: number, start = 0, sweep = pi) =>
    wave(n,t => {
      const a = start + sweep*t;
      return [centre + radius*Math.cos(a),y,axis + radius*Math.sin(a)];
    });
  const lip = (profile: Plan) => skin(m.gold,profile.map(([r,y]) => arc(r,y,12)));
  lip([[1.248,3.253],[1.265,3.239],[1.286,3.247],[1.286,3.264],[1.266,3.269]]);
  skin(m.glow,[arc(1.281,3.263,12),arc(1.281,3.309,12)]);
  lip([[1.264,3.303],[1.296,3.309],[1.326,3.327],[1.326,3.355],[1.288,3.368]]);
  lip([[1.288,3.516],[1.329,3.529],[1.329,3.551],[1.288,3.565]]);

  // Only the two side quadrants survive when the centre door folds open.
  const bead = (start: number, n: number) => {
    const edge = (r: number, y: number) => arc(r,y,n,start,n*pi/16);
    for (const [h,s] of [[.378,1],[3.253,-1]]) {
      const section = [edge(1.233,h),edge(1.233,h+s*.058),
        edge(1.215,h+s*.077),edge(1.189,h+s*.077),edge(1.189,h)];
      skin(m.bronze,s > 0 ? section : section.reverse());
    }
  };
  if (centre === 0) {
    bead(0,4);
    bead(3*pi/4,4);
  } else bead(0,16);
}

export function arrival(k: Kit) {
  const { box, m, pane, place, skin, slab } = k;
  const { u, v, half, transom } = riverDoors;
  // The existing forecourt is 231 mm below its apron. One low pavement
  // lip and a sloped threshold keep the arrival accessible from the drive.
  const ramp = [[24.285,.289], [25.72,.072]];
  skin(m.jade, ramp.map(([x,y]) => wave(1,t => [x,y,v+1.9-3.8*t])));
  for (const s of sides) {
    box(m.jade,24.49,.044,v + 6.67*s,.4,.201,9.54);
    const z = v+1.9*s;
    place(0,0,z,s < 0 ? pi : 0,() => {
      const shape = new THREE.Shape();
      shape.moveTo(s*24.285,-.04);
      shape.lineTo(s*25.72,-.04);
      shape.lineTo(s*25.72,.072);
      shape.lineTo(s*24.285,.289);
      k.add(m.jade,new THREE.ShapeGeometry(shape));
    });
    for (const r of [1.72,1.82]) k.line(m.gold,[24.29,.292,v+s*r],[25.71,.077,v+s*r],.013);
    for (const offset of [4.6,8.7]) {
      const z = v + s*offset;
      box(m.shale,20.89,.316,z,2.93,.018,2.67);
      for (const d of sides) box(m.bronze,20.89,.328,z+d*1.17,2.91,.01,.032);
    }
  }
  place(u,0,v,-pi/2,() => {
    const leaf = (a: number,b: number,lo: number,hi: number) =>
      pane((a+b)/2,(lo+hi)/2,0,b-a,hi-lo);
    leaf(v-65.97,-half,.26,5.49);
    leaf(half,v-28.14,.26,5.49);
    leaf(-half,half,transom,5.49);
    box(m.bronze,0,transom+.042,0,2.21,.108,.21);
    for (const centre of [-4.6,0,4.6]) portalTrim(k,centre);
    for (const s of sides) {
      const x = s*half;
      // Folded breakout panels abut the two surviving quadrant posts.
      place(x,0,.695,pi/2,() => pane(0,1.81,0,1.349,2.836));
      for (const h of [.442,1.175,3.194]) box(m.bronze,x,h,.693,.066,.071,1.35);
      for (const d of [.027,.745]) box(m.gold,x,1.827,d,.056,2.841,.066);
      box(m.gold,x-.054*s,1.283,.611,.033,.71,.037);
      for (const h of [1.02,1.55]) box(m.gold,x-.024*s,h,.611,.074,.02,.023);
      box(m.bronze,4.6*s,1.933,-.089,.066,3.24,.092);
      for (const x0 of [4.45,4.75]) box(m.gold,x0*s,1.352,-.217,.041,.795,.053);
      for (const h of [1.01,1.645]) box(m.gold,4.6*s,h,-.161,.339,.029,.146);
      for (const h of [.964,1.07,3.664]) {
        const w = (s < 0 ? 65.97-v : v-28.14) - half;
        box(m.bronze,(w*.5+half)*s,h,-.023,w,.034,.051);
      }
    }
  });
  slab(m.shale,[[17.87,v-2.21],[21.65,v-2.21],[21.65,v+2.21],[17.87,v+2.21]],F,.019);
  for (let i = 0; i <= 27; i++) box(m.bronze,17.94+.135*i,F+.022,v,.02,.009,4.26);
  for (const s of sides) box(m.gold,19.76,F+.026,v+s*2.15,3.77,.011,.023);
}

function floor(k: Kit, arc: Plan) {
  const { box, m, add, oval, border, slab, skin } = k;
  // Small floor cells preserve the shading at the feet of the piers.
  add(m.shell,new THREE.PlaneGeometry(23.862,42.24,34,56).rotateX(-pi/2),10.508,F,44.77);
  box(m.jade,10.508,F-.027,44.77,23.862,.048,42.24);
  for (const x of [.8,15.83]) box(m.jade,x,F+.002,41.9,.54,.007,35.91);
  for (const z of [29.13,52.69]) box(m.jade,10.536,F+.008,z,23.76,.012,.52);
  for (const z of [29.47,52.35]) box(m.shale,10.536,F+.011,z,23.76,.009,.05);
  border(m.shale,8.33,F+.01,A,13.85,21.22,.112,.017);
  border(m.gold,8.33,F+.012,A,13.58,20.96,.033,.017);
  for (const s of sides) {
    const x = 8.33, y = F+.021;
    for (const t of sides) {
      const u = x+s*6.889, v = A+t*10.568;
      const start = Math.atan2(-t,-s)-pi*.25;
      add(m.shale,new THREE.RingGeometry(2.68,2.79,16,1,-start-pi/2,pi/2).rotateX(-pi/2),u,y,v);
    }
  }
  for (const [r,width] of [[4.83,.087],[4.64,.042],[4.16,.32],[3.43,.066],[1.73,.115]]) {
    oval(width > .1 ? m.jade : m.shale,8.33,F+.01,A,r,r,width,64);
  }
  for (let i=0; i<16; ++i) k.place(8.33,F+.012,A,i*pi/8,()=>{
    k.field(i%2 ? m.jade : m.shale,[[.32,0],[2.22,-.158],[3.35,0],[2.22,.158]],0);
    k.field(m.gold,[[2.43,0],[2.79,-.053],[3.05,0],[2.79,.053]],.003);
  });
  // The lower entrance and the carpeted tea platform share a load-bearing
  // slab. The three curved risers are actual treads, individually walkable.
  const platform: Plan = [...arc,[-1.388,arc[6][1]],[-1.388,arc[0][1]]];
  slab(m.jade,platform,.265,T-.278);
  const wool = Array.from({length:24},(_,i) => arc.slice(1).flatMap(([x,z],j) =>
    wave(6,t => {
      const u = arc[j][0]+t*(x-arc[j][0]);
      return [-1.398+(u+1.405)*i/23,T,arc[j][1]+t*(z-arc[j][1])];
    }).slice(j ? 1 : 0)));
  skin(m.river,wool);
  skin(m.river,[wool[0].map(([x,,z])=>[x,T-.017,z]),wool[0]]);
  for (const s of sides) {
    for (const [u,d] of [[-9.35,5.67],[-7.12,4.86],[-5.97,3.98]]) {
      oval(m.grey,u,T+.004,A+s*6.66,d,d*.68,.061);
    }
    box(m.jade,-1.546,T-.006,A+s*8.422,.392,.034,10.55);
  }
  const xAt = (i: number,t: number) => -.214-.41*i+.5*(1-t*t);
  for (let j=0; j<3; ++j) {
    const profile = (i: number,dx: number): Plan => wave(22,t =>
      [xAt(i,2*t-1)+dx,0,A+(2*t-1)*3.21]).map(([x,,z]): Point => [x,z]);
    const bottom = F+.15*j, top = bottom+.15;
    const plan: Plan = [...profile(j,0),[-1.398,A+3.21],[-1.398,A-3.21]];
    slab(m.jade,plan,bottom-.003,.149);
    k.field(m.shell,plan,top);
    k.field(m.gold,[...profile(j,-.018),...profile(j,-.066).reverse()],top+.003);
    k.field(m.shale,[...profile(j,-.08),...profile(j,-.10).reverse()],top+.004);
  }
  for (const s of sides) {
    const z=A+3.147*s;
    const rail = (t:number): [number,number,number] => [-.193-t*1.35,1.397+t*.429,z];
    for (const t of [0,.5,1]) {
      const [x,y] = rail(t);
      box(m.bronze,x,y-.554,z,.067,1.112,.063);
      box(m.gold,x,y-.201,z,.106,.087,.097);
    }
    k.line(m.bronze,rail(0),rail(1),.108,.085);
    k.line(m.gold,[-.195,1.43,z],[-1.54,1.859,z],.079,.072);
    for (const s0 of [-1,-.5,0,.5,1]) {
      const [x,y] = rail(.5+s0*.44);
      k.tube(m.gold,[[-.846,.682,z],[-.846-.18*s0,1.143,z],[x,y-.044,z]],.017,4);
    }
  }
}

function pier(k: Kit, x: number,z: number,r: number,lo: number,hi: number) {
  const { box, m } = k;
  k.foot(x,z,1.1*r,1.1*r,.64);
  box(m.jade,x,(lo+hi)/2,z,r,hi-lo,r);
  for (const [h,s,d,mat] of [
    [lo+.083,1.23,.168,m.shale],[lo+.413,1.117,.5,m.shell],[lo+.686,1.13,.057,m.gold],
    [hi-.627,1.17,.234,m.walnut],[hi-.484,1.26,.082,m.gold],[hi-.219,1.43,.44,m.shell],
    [hi-.061,1.52,.109,m.gold],
  ] as const) box(mat,x,h,z,s*r,d,s*r);
  for (let i=0;i<4;i++) k.place(x,0,z,pi*i/2,()=>{
    for (const j of [-1,1]) box(m.gold,j*r*.463,(lo+hi)/2,r*.503,.023,hi-lo-1.321,.024);
    const corners = wave(10,(t,j) => [r*(t-.5)*1.33,hi-(j%2?.392:.116),r*.721]);
    k.triangle(m.jade,corners,[0,1,2,2,3,4,4,5,6,6,7,8,8,9,10]);
    box(m.shell,0,hi-.693,r*.568,r*.83,.053,.094);
  });
}

function gallery(k: Kit, edge: Plan) {
  const { m, box, line, span } = k;
  const coping = edge.slice(1,-1);
  coping.slice(1).forEach((q,i) => {
    const p = coping[i];
    span(p,q,w=>{
      box(m.plaster,0,5.783,0,w+.022,.672,.239);
      box(m.gold,0,6.108,0,w+.021,.073,.258);
      box(m.jade,0,5.606,0,w+.018,.078,.302);
      box(m.plaster,0,5.397,0,w+.018,.133,.407);
      k.pane(0,6.635,0,w,1.005);
      box(m.bronze,0,7.18,0,w+.017,.098,.081);
      box(m.gold,0,7.233,0,w+.017,.026,.088);
      const n = Math.ceil(w/1.62);
      for (let j=0; j<n; ++j) {
        const x = (j/n-.5)*w, d = w/n;
        box(m.bronze,x,6.66,0,.046,1.093,.046);
        if (w<2) {
          for (const sign of sides) line(m.bronze,[x+.05,6.626+sign*.431,0],
            [x+d-.05,6.626-sign*.431,0],.032);
        }
      }
    });
  });
  for (const s of sides) {
    const arc: Plan = Array.from({length:13},(_,i)=>{
      const u=i/6-1;
      return [5.56+4.25*u,A+s*(10.25-1.61*(1-u*u))];
    });
    k.field(m.plaster,[...arc,[9.81,A+s*10.394],[1.31,A+s*10.394]],5.463,false);
  }
  // The second-storey foyer is visible above Reception. Its side returns
  // and doors terminate the sightline before the unbuilt meeting rooms.
  for (const s of sides) {
    const z = A+s*14;
    box(m.shell,10.35,8.26,z,23.72,4.385,.224);
    for (const x of [2.2,8.4,14.6,19.7]) {
      box(m.walnut,x,7.53,z-.17*s,2.3,2.84,.145);
      for (const t of sides) {
        box(m.gold,x+t*.108,7.22,z-.282*s,.038,.54,.096);
        box(m.bronze,x+t*1.149,7.537,z-.22*s,.077,2.93,.14);
      }
      box(m.gold,x,8.979,z-.22*s,2.41,.097,.124);
      box(m.glow,x,9.193,z-.157*s,2.46,.061,.122);
    }
    for (const x of [-.99,12.876]) {
      box(m.jade,x,8.198,z-.41*s,.826,4.22,.624);
      box(m.walnut,x,9.705,z-.41*s,.89,.204,.665);
    }
  }
  box(m.jade,20.721,8.292,A,.34,4.428,28.03);
  for (let i=0;i<9;i++) {
    const z=28.66+2.966*i;
    box(m.walnut,20.49,7.887,z,.16,3.48,2.667);
    box(m.glow,20.392,8.12,z,.057,2.884,.061);
    box(m.gold,20.347,9.697,z,.12,.061,2.84);
  }
}

// The raised shades stop above the sightline. Shape the returning fabric
// around a straight bottom rail, with a slight sag between the lift cords.
function shade({ box, m, skin }: Kit, x: number, width: number) {
  box(m.grey,x,9.507,-.264,width,1.493,.063);
  box(m.gold,x,8.773,-.302,width,.051,.039);
  const fold = (height: number, depth: number) => wave(8,t => {
    const bow = 4*t*(1-t);
    return [x+width*.494*(2*t-1),8.793+height-.056*bow*Math.min(1,height/.22),
      -depth-.026*bow];
  });
  const rows = [fold(0,.294)];
  for (let i=0; i<4; ++i) {
    const h = i*.24;
    rows.push(fold(h+.027,.38),fold(h+.088,.401),fold(h+.24,i===3 ? .267 : .299));
  }
  skin(m.linen,rows);
}

function envelope(k: Kit, arc: Plan,reveal: Plan) {
  const { m, box, span } = k;
  for (let i = 1; i < arc.length; i++) {
    const p=arc[i-1], q=arc[i];
    span(p,q,w=>{
      // One sheet per existing opening. The two bands of external glazing
      // bars, window sills and vertical stone posts remain in hotelPodium.
      k.pane(0,2.886,0,w,5.268);
      k.pane(0,8.32,0,w,4.42);
      box(m.jade,0,5.791,-.384,w+.082,.657,.266);
      box(m.gold,0,5.48,-.532,w+.101,.048,.07);
      box(m.walnut,0,T+.053,-.111,w+.051,.113,.277);
      for (const s of sides) shade(k,s*w/4,w*.47);
      for (const x of [-w/2,0]) box(m.bronze,x,5.424,-.069,.107,9.536,.153);
      // Only the centre mullion is exposed between the drum's stone piers.
      k.skin(m.gold,[[.043,-.141],[.029,-.167],[-.029,-.167],[-.043,-.141]]
        .map(([x,z]) => wave(1,t => [x,T+.09+t*(5.47-T-.09),z])));
    });
    span(reveal[i-1],reveal[i],w=>{
      box(m.plaster,0,9.991,-.333,w+.19,.58,.76);
      box(m.glow,0,9.718,-.57,w+.166,.039,.14);
    });
  }
  for (const i of [0,6]) {
    const [x,z]=arc[i], s=i===0?-1:1;
    box(m.jade,(x-1.435)/2,5.533,z-s*.035,-x-1.37,9.826,.18);
    box(m.walnut,(x-1.435)/2,1.03,z-s*.181,-x-1.37,.56,.194);
    box(m.jade,-1.563,7.933,z-s*1.883,.229,5.034,3.662);
    box(m.shell,-1.552,9.901,z-s*1.883,.36,.511,3.771);
    box(m.gold,-1.552,9.624,z-s*1.883,.382,.044,3.783);
  }
  // Side walls stay within the recessed arrival footprint. The separate
  // River Wing plinth ends at V=18.41, behind the reception back wall.
  for (const [a,b] of [[23.527,arc[0][1]], [arc[6][1],65.814]]) {
    box(m.jade,-1.398,2.881,(a+b)/2,.222,5.216,b-a);
    box(m.walnut,-1.248,.487,(a+b)/2,.108,.413,b-a);
  }
  box(m.jade,22.277,2.88,25.901,.218,5.248,4.61);
  box(m.shell,10.485,2.916,23.661,23.912,5.19,.195);
  box(m.shell,10.469,2.921,65.707,23.896,5.212,.192);
  box(m.shale,10.53,.516,65.544,23.77,.407,.119);
}

// Square marble uprights frame the split-level tea terrace. The first
// western pair aligns with the mullions flanking the piano bay.
export function architecture(k: Kit, plan: {arc: Plan; edge: Plan; reveal: Plan}) {
  const { arc, edge, reveal } = plan;
  floor(k,arc);
  envelope(k,arc,reveal);
  for (const s of sides) {
    pier(k,-13.53,A+s*6.45,.946,T,9.853);
    pier(k,-2.39,A+s*6.45,1.045,T,9.853);
    pier(k,10.72,A+s*8.031,1.103,F,9.853);
  }
  gallery(k,edge);
  arrival(k);
}
