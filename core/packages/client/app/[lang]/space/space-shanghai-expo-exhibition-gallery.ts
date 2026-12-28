import type { Vec3 } from './space-state';
import { bridge, ground, sides, type Pavilion } from './space-shanghai-expo-exhibition-kit';

// The two bridges cross the daylit spine at an angle. Their splay,
// positions of the escalators and the narrow western walk follow
// the venue's floor plan, with balustrade dimensions from photographs.
// https://www.dlg-expo.com/upload/dlg.pdf#page=4
export function gallery(kit: Pavilion) {
  const { m, box, post } = kit;
  const corners = new Set<string>();
  const guard = (x: number, z: number, u: number, v: number) => {
    const a = (h: number): Vec3 => [x,bridge+h,z];
    const b = (h: number): Vec3 => [u,bridge+h,v];
    m.glass.quad(a(.061),a(1.071),b(1.071),b(.061));
    m.steel.strut(a(.059),b(.059),.121);
    m.steel.strut(a(1.103),b(1.103),.072,6);
    const count = Math.ceil(Math.hypot(x-u,z-v)/3.8);
    for (let i=0;i<=count;i++) {
      const a=x+(u-x)*i/count, b=z+(v-z)*i/count;
      const id = a.toFixed(3)+','+b.toFixed(3);
      if (!corners.has(id)) post(m.steel,a,b,bridge+.04,bridge+1.107,.042);
      corners.add(id);
    }
  };
  const deck = (l: number, r: number, a: number, b: number) =>
    box(m.ice,l,r,Math.min(a,b),Math.max(a,b),bridge-1.03,bridge);
  deck(21.9,36,-38.4,38.4);
  guard(21.9,-20.2,21.9,20.2);
  for (const s of sides) {
    // Deck thickness and slight changes of width are explicit here,
    // so that the floor beneath each moving stair stays visible.
    deck(0,36,61.2*s,88.6*s);
    deck(26.1,36,38.4*s,61.2*s);
    guard(0,61.2*s,21.9,61.2*s);
    guard(21.9,61.2*s,21.9,25.2*s);
    guard(26.1,38.4*s,26.1,61.2*s);
    guard(21.9,61.2*s,26.1,61.2*s);

    const edge = (x: number, z: number, underside = false): Vec3 => [x,bridge-(underside?.821:0),s*z];
    const a = edge(0,24), b = edge(0,29), c = edge(21.9,25.2), d = edge(21.9,20.2);
    const a1 = edge(0,24,true), b1 = edge(0,29,true), c1 = edge(21.9,25.2,true), d1 = edge(21.9,20.2,true);
    if (s>0) {
      m.terrazzo.quad(a,b,c,d);
      m.ice.quad(a1,d1,c1,b1);
    } else {
      m.terrazzo.quad(a,d,c,b);
      m.ice.quad(a1,b1,c1,d1);
    }
    m.ice.quad(a,a1,d1,d);
    m.ice.quad(c,c1,b1,b);
    m.steel.strut(a1,d1,.108);
    m.steel.strut(b1,c1,.108);
    m.lamp.strut(edge(0,26.5,true),edge(21.9,22.7,true),.127);
    guard(0,24*s,21.9,20.2*s);
    guard(0,29*s,21.9,25.2*s);

    // The upper lobby overlooks the escalators from both ends.
    for (const x of [4.16,27.62]) {
      for (const z of [63.1,81.2]) {
        post(m.ice,x,s*z,ground,bridge-1.025,.82);
        post(m.steel,x,s*z,ground,ground+.173,.841);
      }
    }
    for (const z of [9.2,30,48.5]) {
      const x = z===9.2 ? 27.76 : z<38 ? 23 : 27.28;
      post(m.ice,x,s*z,ground,bridge-1.026,.764);
      post(m.steel,x,s*z,ground,ground+.192,.802);
    }
    escalators(kit,s);
  }
}

function escalators({ m, floor, post }: Pavilion, s: number) {
  // The static exhibit uses walkable treads, with a 187.5 mm rise.
  // Stagger risers 2 mm into each tread to absorb the map rotation
  // and the single-precision 7.7 km world coordinate at the threshold.
  const steps = 64, run = .35, rise = (bridge-ground)/steps;
  const start = 38.4+steps*run;
  const path = (x: number, i: number, h: number): Vec3 => [x,ground+i*rise+h,s*(start-i*run)];
  for (const x of [23.08,24.92]) {
    const l = x-.732, r = x+.732;
    for (let i=0; i<steps; i++) {
      const a = path(l,i,0), b = path(r,i,0);
      const high = a[1]+rise;
      const z = a[2]-s*run;
      floor(m.graphite,l,r,Math.min(a[2],z)-.002,Math.max(a[2],z)+.002,high);
      m.dark.quad(a,b,path(r,i,rise),path(l,i,rise));
      if (i%4===0 || i===steps-1) m.gilt.quad(path(l,i,rise+.003),path(r,i,rise+.003),
        path(r,i+.103,rise+.003-.103*rise),path(l,i+.103,rise+.003-.103*rise));
    }
    floor(m.soffit,l,r,Math.min(s*start,s*(start+1.07)),Math.max(s*start,s*(start+1.07)),ground+.009);
    m.gilt.strut(path(l,steps,.021),path(r,steps,.021),.048);
    for (const edge of [l,r])
      m.steel.strut(path(edge,0,.091),path(edge,steps,.091),.105);
  }
  // Continuous silver-white skirts, transparent guards and rounded
  // belt returns are separate from both usable lanes.
  for (const x of [22.19,24,25.81]) {
    const p = (i: number, h: number) => path(x,i,h);
    const outer = x===24 ? m.graphite : m.ice;
    outer.quad(p(0,0),p(steps,.061),p(steps,-1.014),p(5.41,-1.014));
    outer.strut(p(0,.119),p(steps,.119),.25,4,.238);
    m.glass.quad(p(0,.19),p(steps,.19),p(steps,1.117),p(0,1.117));
    m.dark.strut(p(0,1.12),p(steps,1.12),.124);
    for (const end of sides) {
      const i = end>0 ? steps : 0, h = ground + i*rise;
      const z = p(i,0)[2];
      const at = (distance: number, dy: number): Vec3 => [x,h+dy,z-s*end*distance];
      m.glass.quad(at(0,.069),at(0,1.119),at(.795,1.119),at(.795,.069));
      outer.strut(at(0,.12),at(.845,.12),.25,4,.239);
      m.dark.chain([at(0,1.12),at(.73,1.12),at(.917,1.061),at(1.023,.933),
        at(1.054,.79),at(1.02,.636),at(.902,.516),at(.794,.471),at(.705,.168)],.124);
      post(outer,x,z-s*end*.77,h+.072,h+.61,.211);
      post(m.jade,x,z-s*end*.77,h+.39,h+.451,.221);
    }
  }
  m.ice.quad(path(22.19,5.41,-1.014),path(25.81,5.41,-1.014),
    path(25.81,steps,-1.014),path(22.19,steps,-1.014));
}
