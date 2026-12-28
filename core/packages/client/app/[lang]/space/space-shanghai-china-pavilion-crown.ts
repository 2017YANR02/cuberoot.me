import { CylinderGeometry, DoubleSide, Mesh } from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { east, faces, pavilion, piers, rectangle, signs, wellCut, west, type Paint, type Pavilion } from './space-shanghai-china-pavilion-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Reading the southern and western elevations from the two street views.
// A pencil of struts above each column gives way to staggered cantilevers.
// Opposing faces continue the same members. Each successive frame projects
// two 2.7 m modules, with a slightly deeper final lip at the 138 m deck.
const southRafters = [
  [-36.45,-29.7,-22.95,-16.2,16.2,22.95,29.7,36.45],
  [-40.5,-27,-10.8,10.8,27,40.5],
  [-45.9,-37.8,-18.9,10.8,29.7,45.9],
  [-51.3,-29.7,-5.4,21.6,43.2,51.3],
  [-56.7,-40.5,-21.6,8.1,29.7,56.7],
  [-56.7,-43.2,-21.6,-4.05,18.9,40.5,59.4],
];
const westRafters = [
  [-28.35,-20.25,20.25,28.35],
  [-32.4,-24.3,-13.5,8.1,21.6,32.4],
  [-37.8,-28.35,-8.1,18.9,37.8],
  [-43.2,-25.65,-16.2,10.8,25.65,43.2],
  [-47.25,-35.1,-6.75,13.5,35.1,47.25],
  [-51.3,-41.85,-27,-13.5,5.4,20.25,41.85,51.3],
];
const braceAxes = [-32.4,-19.2,19.2,32.4];
const parapetPosts = [-35.1,-16.2,16.2,35.1];

// S, W, N, E vent grilles. The seal motifs are built in relief against
// a shaded cavity. No external typeface is needed for the four directions.
const seals = [
  [[1,10,11,10],[6,8,6,11],[1,1,1,8],[11,1,11,8],[1,8,11,8],[3,5,9,5],[3,3,9,3],[6,1,6,5],[4,5,4,7],[8,5,8,7],[9,1,11,1]],
  [[1,11,11,11],[4,5,4,11],[8,4,8,11],[1,1,11,1],[1,1,1,9],[11,1,11,9],[1,9,11,9],[2,5,4,5],[8,4,10,4],[2,3,5,3],[5,3,5,6]],
  [[5,1,5,11],[7,1,7,11],[1,8,5,8],[1,1,5,1],[1,1,1,4],[1,4,3,4],[7,7,11,7],[11,7,11,10],[7,1,11,1],[11,1,11,4],[9,4,11,4]],
  [[6,1,6,11],[1,10,11,10],[2,4,2,8],[10,4,10,8],[2,8,10,8],[2,6,10,6],[2,4,10,4],[1,1,1,3],[1,3,4,3],[8,3,11,3],[11,1,11,3]],
];
function grille(k: Pavilion, face: Face, side: number, u: number, y: number, out: number) {
  const {m,plane} = k;
  plane(face,u-1.173,u+1.173,y-1.173,y+1.173,out+.012,m.underside);
  const glyph = [[0,0,12,0],[12,0,12,12],[0,12,12,12],[0,0,0,12],...seals[side]];
  for (const [a,b,c,d] of glyph) {
    const s = .174;
    plane(face,u+(a-6)*s-.046,u+(c-6)*s+.046,y+(b-6)*s-.046,y+(d-6)*s+.046,out+.029,m.seal);
  }
}

function cornice(k: Pavilion, face: Face, r: number, y: number, paint: Paint, eave: boolean) {
  const {m,quad,plane} = k;
  const low = eave ? 66.3 : y+2.7, high = eave ? 66.3 : y+5.4;
  const top = y+2.7;
  plane(face,-r,r,y,top,r,paint);
  quad(m.underside,face(-r,y,r),face(-low,y,low),face(low,y,low),face(r,y,r));
  quad(paint,face(-r,top,r),face(r,top,r),face(high,top,high),face(-high,top,high));
  // The inner sloping spandrel closes the intervals between glass
  // ribbons at the three gallery edges.
  quad(m.underside,face(low,y,low),face(-low,y,low),face(-high,top,high),face(high,top,high));
  // Recessed drip at the bottom, a narrow folded seam along the top.
  plane(face,-r,r,y+.008,y+.092,r+.019,m.underside);
  plane(face,-r,r,top-.072,top-.009,r+.019,m.ruby);
}

function brackets(k: Pavilion) {
  const {g,m,quad} = k;
  faces.forEach((f,side) => {
    const registers = side%2 ? westRafters : southRafters;
    for (let i=0; i<=6; i++) {
      const y = 27.9+i*5.4, r = i===6 ? 69 : 36.45+i*5.4;
      const red = m.reds[Math.floor(i/2)];
      cornice(k,f,r,y,red,i===6);
      if (i===6) continue;

      // On the lower five flights the sloping panels recede between the
      // massive steel bands. The last row looks through open roof fins.
      const lo = y+2.7, hi = y+5.4, inner = lo+2.7;
      quad(m.glass, f(-inner,lo,inner), f(inner,lo,inner),
        f(inner+2.7,hi,inner+2.7), f(-inner-2.7,hi,inner+2.7));
      const end = i===5 ? 66.14 : r+4.05;
      for (const slot of registers[i]) {
        const u = side<2 ? slot : -slot;
        const start = inner-.18;
        panel(g, f, [2.7,2.694,end-start], [u,lo+1.35,(start+end)/2], m.reds[Math.floor((i+1)/2)]);
        grille(k,f,side,u,lo+1.35,end);
      }
      // A corner is sealed by a sloping cover flashing.
      g.beam(f(inner,lo,inner), f(inner+2.7,hi,inner+2.7), .214,m.steel);
    }

    // One mullion crosses each hidden spandrel instead of restarting it
    // at every band. The exposed repeat matches 1.35 m laminated panes.
    for (let j=-46; j<=46; j++) {
      const u = j*1.35, y = Math.max(30.6,Math.abs(u)-2.57);
      const edge = (x:number, h:number) => f(x,h,h+2.767);
      quad(m.steel,edge(u-.046,y),edge(u+.046,y),edge(u+.046,60.3),edge(u-.046,60.3));
    }
    // Sixteen inclined braces along the edges, four on the diagonals.
    for (const u of braceAxes) {
      g.beam(f(u,32.3,33.4),f(u,60.3,60.3),.8,m.steel,1.5);
    }
    g.beam(f(33.4,32.3,33.4),f(60.3,60.3,60.3),.8,m.steel,1.5);
  });
}

function cores(k: Pavilion) {
  const {g,m,plane,box} = k;
  for (const x of piers) for (const z of piers) {
    // The structural shafts pass through the open 9 m platform. Recesses
    // between the red ribs carry two full-height banks of silver vents.
    box(x-9.26,x+9.26,8.992,30.55,z-9.26,z+9.26,m.underside);
    for (let side=0; side<4; side++) {
      const f = localFace(x,z,side*Math.PI/2);
      for (const u of [-3.415,3.415]) {
        panel(g,f,[2.72,20.99,.09],[u,19.93,9.295],m.screen);
        for (const h of [9.57,14.7,19.83,24.96]) {
          plane(f,u-1.36,u+1.36,h,h+.058,9.349,m.steel);
        }
        panel(g,f,[2.34,.072,.14],[u,9.475,9.409],m.led);
      }
      for (const [a,b] of [[-9.34,-4.76],[-2.07,2.07],[4.76,9.34]]) {
        panel(g,f,[b-a,21.57,.246],[(a+b)/2,19.8,9.29],m.reds[0]);
        // Short pitch metal folds read as fine vertical lines close up.
        const count = Math.round((b-a)/.176);
        for (let j=1; j<count; j++) {
          const p = a+(b-a)*j/count;
          plane(f,p,p+.019,9.055,30.52,9.439,m.underside);
        }
      }
      panel(g,f,[18.6,.247,.166],[0,9.145,9.429],m.steel);
    }
  }
}

// The cross bracing is deliberately kept clear of the escalator opening.
function soffit(k: Pavilion) {
  const {g,box,m} = k;
  g.extrude({points:rectangle(-33.25,33.25,-33.25,33.25),holes:[wellCut]},30.56,1.935,m.ribs);
  for (const s of signs) {
    for (const offset of [17.55,22.95,28.35]) {
      const p = s*offset;
      box(-16.6,16.6,27.88,30.575,p-1.35,p+1.35,m.reds[1]);
      box(p-1.35,p+1.35,27.88,30.575,-16.6,16.6,m.reds[1]);
    }
    for (const j of [0,1,2,3,4]) {
      const p = 9.45+j*5.4;
      const span = j<2 ? 16.15 : 15.1;
      box(-span,span,30.464,30.574,s*p-.112,s*p+.112,m.steel);
      if (j>0) box(s*p-.112,s*p+.112,30.467,30.576,-8,8,m.steel);
      for (const u of [-13.5,-8.1,-2.7,2.7,8.1,13.5]) {
        g.box([.23,.059,.205],[u,30.443,s*p],m.lamp);
        if (j>0 && Math.abs(u)<8) g.box([.205,.059,.235],[s*p,30.441,u],m.lamp);
      }
    }
  }
}

function upperRoof(k: Pavilion) {
  const {m,plane,g,box,quad} = k;
  // The pavilion at 60 m is set back behind a planted terrace. A square
  // lantern continues the daylight shaft above Gallery 1.
  for (const f of faces) {
    if (f===west) {
      plane(f,-48.6,-44.55,60.3,67.26,48.6,m.glass);
      plane(f,-40.5,48.6,60.3,67.26,48.6,m.glass);
      plane(f,-44.55,-40.5,63.47,67.26,48.6,m.glass);
      panel(g,f,[4.16,.213,.46],[-42.525,63.49,48.61],m.steel);
    } else plane(f,-48.6,48.6,60.3,67.26,48.6,m.glass);
    for (let j=-35; j<=35; j++) {
      if (f===west && (j===-32 || j===-31)) continue;
      const u = j*1.35;
      // Ends of the mullions are let into the floor and cornice.
      const a=u-.061,b=u+.061;
      plane(f,a,b,60.28,67.25,48.86,m.steel);
      plane(f,b,a,60.28,67.25,48.53,m.steel);
      for (const s of signs) {
        const p=s>0?b:a, z=s>0?48.86:48.53, t=s>0?48.53:48.86;
        quad(m.steel,f(p,60.28,z),f(p,60.28,t),f(p,67.25,t),f(p,67.25,z));
      }
    }
    panel(g,f,[97.22,2.7,1.32],[0,68.55,48.08],m.reds[3]);
    panel(g,f,[97.04,.12,.21],[0,67.26,48.84],m.led);
    for (let j=-2; j<=2; j++) {
      const p = j*21.68;
      panel(g,f,[19.53,.74,2.9],[p,60.665,54.45],m.flags);
      panel(g,f,[18.97,.84,2.43],[p,61.401,54.45],m.leaves);
    }
    panel(g,f,[122.9,1.22,.079],[0,60.9,61.43],m.glass);
    panel(g,f,[122.94,.108,.148],[0,61.54,61.43],m.silver);
    // Open sunscreen between the perimeter fascia and the deck.
    for (let j=-46; j<=46; j++) {
      const p = j*1.35;
      const a=p-.1385,b=p+.1385;
      quad(m.steel,f(a,60.554,61.52),f(a,60.554,66.38),f(b,60.554,66.38),f(b,60.554,61.52));
      quad(m.steel,f(b,60.094,61.52),f(b,60.094,66.38),f(a,60.094,66.38),f(a,60.094,61.52));
      for (const s of signs) {
        const u=s>0?b:a,z=s>0?66.38:61.52,t=s>0?61.52:66.38;
        quad(m.steel,f(u,60.094,z),f(u,60.094,t),f(u,60.554,t),f(u,60.554,z));
      }
    }
    for (const p of parapetPosts) {
      panel(g,f,[2.7,2.21,4.91],[p,61.399,63.96],m.reds[3]);
    }
    plane(f,-15.91,15.91,58.95,69.22,15.91,m.walls);
    plane(f,15.78,-15.78,58.95,69.22,15.78,m.walls);
  }
  g.extrude({points:rectangle(-47.84,47.84,-47.84,47.84),holes:[rectangle(-15.77,15.77,-15.77,15.77)]},67.03,1.99,m.ribs);
  box(-15.86,15.86,69.014,69.178,-15.86,15.86,m.glass);
  for (const s of signs) {
    box(-15.68,15.68,69.17,69.35,s*15.5-.12,s*15.5+.12,m.steel);
    g.beam([-15.3,69.28,s*15.3],[15.3,69.28,-s*15.3],.12,m.steel);
    for (const offset of [16.2,35.1]) {
      const p = s*offset;
      box(p-1.35,p+1.35,69.011,69.894,-36.45,36.45,m.reds[2]);
      for (const [a,b] of [[-33.75,-17.55],[-14.85,14.85],[17.55,33.75]]) {
        box(a,b,69.008,69.895,p-1.35,p+1.35,m.reds[2]);
      }
    }
    // Two opposing rows of photovoltaic panels. Separate rows leave
    // narrow maintenance lanes, visible from the aerial camera.
    for (let j=0;j<24;j++) {
      const p = -44.62+j*3.88;
      g.box([3.73,.139,9.83],[p,69.138,41.97*s],m.shade);
      if (Math.abs(p)<36) g.box([9.83,.139,3.73],[41.97*s,69.138,p],m.shade);
    }
    for (let j=0; j<7; j++) {
      const p = s*(37.24+j*1.53);
      g.box([92.91,.048,.076],[0,69.219,p],m.steel);
      g.box([.076,.048,70.45],[p,69.219,0],m.steel);
    }
    for (const x of piers) {
      g.add(new CylinderGeometry(1.06,1.12,.55,8),m.silver,[x,69.292,s*25.8]);
    }
  }
}

export function crown(k: Pavilion) {
  cores(k);
  soffit(k);
  brackets(k);
  upperRoof(k);
}

// The original lighting illuminates the reveals from within, leaving the
// rafter ends dark. The beam axes and glazing are already in the baked shell.
// https://commons.wikimedia.org/wiki/File:Expo_2010_China_Pavilion_at_Night.jpg
// https://commons.wikimedia.org/wiki/File:Expo_2010_China_Pavilion_(Nighttime)_4.jpg
// https://www.cernet.edu.cn/rd/special_topic/expo2010/201006/t20100603_481755.shtml
function galleryCoves(k: Pavilion, f: Face, slots: number[], row: number, opal: Paint, returnLight: Paint) {
  // The first, fourth and sixth glazing ribbons run into a 770 mm slab.
  // Place the high edge on the slab soffit or the head of the sloping glass.
  const low = 30.6 + row * 5.4;
  const h = low + 2.7 - (row === 0 || row === 3 || row === 5 ? .77 : 0);
  const depth = row === 0 ? 1.76 : 2.53;
  const limit = Math.min(low+1.14,h+2.7-depth-1.35);
  // The visible section turns into the room, clear of the glazing plane.
  // Depths and colour changes on the folded reflector are estimates.
  function bay(a: number, b: number) {
    if (b-a < .64) return;
    const at = (drop: number, inset: number) => (u: number) => f(u,h-drop,h+2.7-inset);
    const seat=at(0,0), nose=at(.102,.242), fold=at(.417,.801);
    const back=at(.915,depth), hem=at(.819,depth+.044);
    const strip = (mat: Paint, front: typeof seat, rear: typeof seat) =>
      k.quad(mat,front(a),rear(a),rear(b),front(b));
    strip(k.m.steel,seat,nose);
    strip(opal,nose,fold);
    strip(returnLight,fold,back);
    strip(k.m.steel,back,hem);
  }
  // Stop at the real 2.7 m rafters and the inclined steel braces. Keep
  // the corner mitres and the view below the reflector completely open.
  const cuts = slots.map(u => [u-1.384,u+1.384]);
  // CityGeometry.beam rotates a world-aligned 800 x 1500 mm section.
  // On the east and west returns the long dimension spans the opening.
  const clear = (f===west || f===east ? 1.5 : .8)/2 + .04;
  for (const u of braceAxes) cuts.push([u-clear,u+clear]);
  let start = -limit;
  for (const [a,b] of cuts.sort(([x],[y]) => x-y)) {
    bay(start,Math.min(limit,a));
    start = Math.max(start,b);
  }
  bay(start,limit);
}

function eaveRecesses(k: Pavilion, f: Face, rafters: number[], lamp: Paint) {
  const solid = [...rafters,...parapetPosts];
  for (let j=-5; j<5; j++) {
    // Centre each shallow housing in an opening of the original 1.35 m
    // sunscreen. Shift by complete openings around the last rafter ends.
    const u = [0,1,-1,2,-2,3,-3].map(i => (j+.5)*12.15 + i*1.35)
      .find(x => solid.every(r => Math.abs(r-x)>1.95));
    if (u===undefined) continue;
    const edge = (w: number, d: number, h: number) =>
      [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z]) => f(u+w*x,h,65.42+d*z));
    const outer=edge(.5365,.412,60.254), inner=edge(.318,.267,60.157);
    for (let i=0; i<4; i++) {
      const next=(i+1)%4;
      k.quad(k.m.steel,outer[i],outer[next],inner[next],inner[i]);
    }
    // The roof camera sees the back of each fitting, never a second beam.
    k.quad(k.m.steel,outer[3],outer[2],outer[1],outer[0]);
    k.quad(lamp,inner[0],inner[1],inner[2],inner[3]);
  }
}

function pierReveals(k: Pavilion, bounce: Paint, warm: Paint) {
  // The photographs show warm light along the two slots on the outer
  // faces of each core. Turn the light up from the existing foot channel.
  // Keep the vent blade field open between the paired narrow returns.
  for (const x of piers) for (const z of piers) {
    for (const side of [x>0 ? 3 : 1, z>0 ? 0 : 2]) {
      const f=localFace(x,z,side*Math.PI/2);
      for (const bank of [-3.415,3.415]) for (const sign of signs) {
        // The baked cladding already supplies three 46 mm silver stiles
        // at offsets -1.31, 0 and +1.31. Meet their inside corners only.
        for (const [u,dir] of [[.023,1],[1.287,-1]]) {
          const edge = (offset: number, depth: number) => (y: number) =>
            f(bank+sign*(u+dir*offset),y,depth);
          const seat=edge(0,9.405),turn=edge(.072,9.465),lip=edge(.238,9.361);
          const low=9.54,high=27.79;
          k.quad(bounce,seat(low),seat(high),turn(high),turn(low));
          k.quad(warm,turn(low),turn(high),lip(high),lip(low));
        }
      }
    }
  }
}

export const chinaPavilionCrownDetails: ShanghaiSite = {
  key: 'chinaPavilionCrownDetails',
  ways: [],
  requires: [206382288],
  build(lots, material) {
    const k=pavilion(lots,material);
    const opal=material(0xcab58c,.048,.41,2.24);
    const returnLight=material(0xb8a283,.063,.45,1.96);
    const lamp=material(0xffefcf,.064,.27,1.67);
    opal.name='China Pavilion gallery cove diffusers';
    returnLight.name='China Pavilion reflected light shelves';
    lamp.name='China Pavilion eave and pier lighting';
    k.m.steel.name='China Pavilion recessed housings';
    for (const m of [opal,returnLight,lamp,k.m.steel]) m.side=DoubleSide;
    pierReveals(k,returnLight,lamp);
    faces.forEach((f,side) => {
      const registers=side%2 ? westRafters : southRafters;
      registers.forEach((slots,row) => {
        const rafters=side<2 ? slots : slots.map(u => -u);
        galleryCoves(k,f,rafters,row,opal,returnLight);
        if (row===5) eaveRecesses(k,f,rafters,lamp);
      });
    });
    k.g.group.name='China Art Museum inner crown lighting';
    const group=k.build();
    // The roof, columns and closed housings already shade the reflectors.
    for (const child of group.children) {
      if (child instanceof Mesh && child.material!==k.m.steel) child.castShadow=false;
    }
    return group;
  },
};
