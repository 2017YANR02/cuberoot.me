import * as THREE from 'three';
import {
  between, block, front, length, localFace, panel, planPoint, scaled, sides, wall,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// North petal, Junkang Financial Plaza. The five shells share one OSM id,
// so retain the northern ring in metres relative to (-3059, 8882).
// CCTN site plan, floors 1/3/9, section and elevations:
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://www.forcitis.com/case/office-hotel/201 (glazing and sunshades)
// https://m.fx361.com/news/2021/0415/20110165.html (storey heights)
const ninth: Plan = [
  [-13.8,12], [-17.5,.5], [-18.9,-3.9], [-18.9,-7], [-17.7,-9.2], [-15.8,-11],
  [-13.9,-12.1], [8.6,-17.5], [20.8,-.4], [22,4], [21.7,6.5], [21.3,9.6],
  [19.5,12.3], [4.1,20.3],
];
// The courtyard chord stays plumb. Only the two street elevations fan out.
// Section offsets between the two published plans are interpolated.
const third: Plan = [
  ninth[0], [-17.4,.8], [-17,-1.5], [-16,-3.8], [-14.3,-5.7], [-12,-6.8],
  [-9.8,-7.2], [4.45,-6.1], [15.1,3.1], [16.6,5.5], [17.15,8.35], [16.6,11.1],
  [14.2,15.05], ninth[13],
];
const shops: Plan = [ninth[0], [-19,-4.2], [-18,-10], [6.3,-16], [19,6], [18,13], ninth[13]];
const pitch = 4.5;
const storeys = [0, .07, .26, .52, .77, .94, 1, 1];
const centre: Point = [0, 3];

export const bankG04: ShanghaiSite = {
  key: 'bankG04',
  ways: [],
  requires: ['relation/14895239'],
  build(lots, material) {
    const { g, group, finish } = block('Junkang Financial Plaza north petal', [-3059,8882], lots, material);
    g.group.position.y = -.44;
    const glass = new Members(g, curtain(finish('Insulated glass', 0x476675, .32, .166, .001), 'laminate'));
    const clear = new Members(g, architecturalGlass(finish('Lobby and guards', 0xbad9e2, .16, .123, .001)));
    const tubes = new Members(g, finish('Round mullions', 0xa59b8d, .53, .28, .09));
    const champagne = finish('Perforated sunshades', 0xd6c5a9, .44, .31, .137);
    const trim = finish('Light aluminium', 0xd7d8ce, .36, .37, .129);
    const shadow = finish('Spandrel recess', 0x293f4b, .28, .34, .058);
    const glow = finish('Concealed lamps', 0xffdfae, .09, .29, .92);
    const oak = finish('Lobby lining', 0xb9875b, .08, .48, .36);
    const planting = finish('Roof beds', 0x677956, .026, .84, .054);
    const lining = new Members(g,oak), partitions = new Members(g,shadow);
    const strip = new Members(g,glow), blind = new Members(g,trim);

    // Selected straight bays are actually recessed, with the joint between
    // the wide pane and its vent still visible in front of the lit return.
    function office(f: Face, l: number, r: number, lo: number, hi: number, seed: number) {
      const back = -1.52-.34*Math.sin(seed);
      const a = f(l,lo,back), b = f(r,lo,back), c = f(r,hi,back), d = f(l,hi,back);
      lining.quad(a,b,c,d);
      partitions.quad(f(l,lo),a,d,f(l,hi));
      partitions.quad(b,f(r,lo),f(r,hi),c);
      partitions.quad(f(l,lo),f(r,lo),b,a);
      blind.quad(d,c,f(r,hi),f(l,hi));
      const fall = hi-.35-.28*Math.sin(seed*2.7);
      blind.quad(f(l,fall,-.12),f(r,fall,-.12),f(r,hi,-.12),f(l,hi,-.12));
      strip.quad(f(l+.15,hi-.31,back+.08),f(r-.15,hi-.31,back+.08),
        f(r-.15,hi-.19,back+.08),f(l+.15,hi-.19,back+.08));
      const h = lo+.54+.14*Math.sin(seed*.47);
      partitions.quad(f(l,lo,-.72),f(r,lo,-.72),f(r,h,-.72),f(l,h,-.72));
      blind.quad(f(l,h,-.72),f(r,h,-.72),f(r,h,back),f(l,h,back));
    }

    // Each pane has its own unit UV rectangle. Keep the office light groups
    // continuous across facets without stretching them round the corners.
    function elevation(a: Point, b: Point, lo: number, hi: number, row: number, column: number, shade = false) {
      const w = length(a,b), f = front(a,b);
      const bays = Math.max(1, Math.round(w / 3));
      const step = w / bays;
      const pane = (surface: Members, l: number, r: number, u: number) => {
        surface.quad(f(r,lo), f(r,hi), f(l,hi), f(l,lo), u, row, u+1, row+1);
        // Three visible facets of each pipe, back buried in the glazing.
        const rim = [f(r-.053,lo), f(r-.035,lo,.086), f(r+.035,lo,.086), f(r+.053,lo)];
        for (let k = 1; k < rim.length; k++) {
          const p = rim[k-1], q = rim[k];
          tubes.quad(p, q, [q[0],hi,q[2]], [p[0],hi,p[2]]);
        }
      };
      for (let i = 0; i < bays; i++) {
        const right = w/2 - step*i, split = right - step * 2.2/3;
        const seed = row*3.62 + column*.74;
        const recessed = shade && i>0 && i<bays-1 && Math.sin(seed)>.84;
        if (recessed) office(f,right-step,right,lo,hi,seed);
        const surface = recessed ? clear : glass;
        pane(surface,split,right,column++);
        pane(surface,right-step,split,column++);
        if (shade && i%2 === 0) {
          tubes.strut(f(split,lo+.12,.02),f(split,lo-.047,.43),.071,4,.123);
        }
      }
      return column;
    }

    function deck(ring: Plan, y: number) {
      const edge = scaled(ring, 1.048, centre);
      g.extrude({ points: edge }, y-.2, .2, champagne);
      wall(g, scaled(ring,1.049,centre), y-.156, y-.107, glow);
      wall(g, scaled(ring,1.005,centre), y, y+.48, shadow);
      g.extrude({ points: scaled(ring,1.039,centre) }, y+.47, .105, trim);
    }

    for (const [i,t] of storeys.entries()) {
      const ring = third.map((p,j) => between(p,ninth[j],t));
      const y = (i+2)*pitch;
      deck(ring,y);
      let col = 137;
      sides(ring, (a,b) => {
        col = elevation(a,b,y+.55,y+pitch-.18,i+2,col,true);
      });
    }

    // Retail wraps the north corner. The inward-facing chord instead has a
    // double-height entrance, a revolving door and a recessed lift lobby.
    g.extrude({ points: scaled(shops,1.034,centre) }, -.77, .85, shadow);
    g.extrude({ points: scaled(shops,1.021,centre) }, 8.53, .47, trim);
    g.extrude({ points: scaled(shops,1.009,centre) }, 9, .064, planting);
    sides(shops,(a,b,i,w) => {
      if (i === shops.length-1) return;
      const f = front(a,b);
      elevation(a,b,.08,4.24,0,27*i);
      elevation(a,b,4.65,8.56,1,27*i);
      panel(g,f,[w+.09,.43,.61],[0,4.44,.154],champagne);
      panel(g,f,[w,.068,.098],[0,4.265,.442],glow);
      panel(g,f,[w,.085,.123],[0,3.21,.04],shadow);
      panel(g,f,[w,.083,.123],[0,7.79,.04],shadow);
      // Two pairs of doors in the straight shopfront on the north path.
      if (i !== 2) return;
      for (const x of [-.17*w,.14*w]) {
        panel(g,f,[3.62,.265,1.86],[x,3.23,.82],trim);
        panel(g,f,[3.46,.06,.12],[x,3.093,1.56],glow);
        panel(g,f,[3.77,.72,2.09],[x,-.262,1.11],tubes.material);
        panel(g,f,[2.98,.22,.21],[x,2.926,.16],shadow);
        for (const dx of [-1.42,0,1.42]) {
          panel(g,f,[.102,2.828,.17],[x+dx,1.5,.162],trim);
        }
        for (const sign of [-1,1]) {
          const u = x+sign*.164;
          tubes.strut(f(u,.93,.35),f(u,1.87,.35),.054,6);
          for (const y of [1,1.8]) tubes.strut(f(u,y,.066),f(u,y,.35),.044);
          paneAt(f,x+Math.min(0,1.39*sign),x+Math.max(0,1.39*sign),.1,2.83,.14);
        }
      }
    });
    // The planted setback is a terrace, with a clear balustrade and
    // narrow coping outside the planted beds.
    const terrace = scaled(shops,1.005,centre).slice(1,-1);
    wall(g,terrace,9.03,10.14,clear.material,terrace,false);
    tubes.chain(terrace.map(([x,z]) => [x,10.14,z]),.091);
    for (let i = 1; i < terrace.length; i++) {
      const a = terrace[i-1], b = terrace[i], n = Math.ceil(length(a,b)/2.46);
      for (let j = 0; j < n; j++) {
        const [x,z] = between(a,b,j/n);
        tubes.strut([x,9.02,z],[x,10.14,z],.055);
      }
    }
    const lobby = front(ninth[13],ninth[0]);
    const half = length(ninth[13],ninth[0])/2;
    const opening = 1.75;
    function paneAt(f: Face, l: number, r: number, bottom: number, top: number, out = 0) {
      clear.quad(f(l,bottom,out), f(r,bottom,out), f(r,top,out), f(l,top,out));
    }
    paneAt(lobby,-half,-opening,.08,8.55);
    paneAt(lobby,opening,half,.08,8.55);
    paneAt(lobby,-opening,opening,3.3,8.55);
    panel(g,lobby,[20.4,8.48,.3],[0,4.3,-6.16],oak);
    panel(g,lobby,[19.8,.09,6.15],[0,.039,-3.07],trim);
    panel(g,lobby,[19.8,.13,6.15],[0,8.48,-3.07],champagne);
    for (let j = 0; j < 5; j++) {
      panel(g,lobby,[.19,6.96,.29],[(j-2)*.554,4.19,-5.94],trim);
      panel(g,lobby,[.122,.08,4.32],[(j-2)*3.52,8.402,-3.16],glow);
    }
    panel(g,lobby,[8.6,.22,2.84],[0,3.53,.24],champagne);
    panel(g,lobby,[8.48,.052,.116],[0,3.414,1.48],glow);
    panel(g,lobby,[9.8,.52,3.1],[0,-.202,1.5],trim);
    for (const sign of [-1,1]) {
      panel(g,lobby,[.203,8.49,6.24],[sign*half,4.29,-3.1],oak);
      panel(g,lobby,[.104,3.12,.07],[sign*3.82,1.72,-5.83],tubes.material);
      panel(g,lobby,[.48,5.32,.4],[sign*8.38,2.73,-5.84],champagne);
      tubes.strut(lobby(3.61*sign,3.59,1.5),lobby(3.61*sign,4.87,0),.058,6);
      for (let k = 0; k < 4; k++) {
        const x = sign*(opening+k*(half-opening)/4);
        tubes.strut(lobby(x,.08),lobby(x,8.54),.125,6);
      }
      tubes.strut(lobby(4.38*sign,.08,-1.83),lobby(4.38*sign,8.53,-1.83),.69,12);
      panel(g,lobby,[2.54,3.26,.19],[sign*3.82,1.71,-5.94],shadow);
      panel(g,lobby,[2.4,.098,.1],[sign*3.82,3.55,-5.92],glow);
      panel(g,lobby,[.15,6.9,.12],[sign*6.4,4.19,-5.92],glow);
      for (let i = -3; i < 3; i++) {
        const a = i*Math.PI/11, b = (i+1)*Math.PI/11;
        const at = (v: number,y: number) => lobby(sign*1.73*Math.cos(v),y,1.73*Math.sin(v));
        clear.quad(at(a,.08),at(b,.08),at(b,3.33),at(a,3.33));
      }
    }
    g.add(new THREE.CylinderGeometry(1.82,1.82,.15,22),trim,lobby(0,3.345));
    tubes.strut(lobby(0,.08),lobby(0,3.34),.138,8);
    for (let i = 0; i < 3; i++) {
      const a = i*Math.PI*2/3+.27;
      const leaf = (h: number) => lobby(1.68*Math.cos(a),h,1.68*Math.sin(a));
      clear.quad(lobby(0,.12),leaf(.12),leaf(3.25),lobby(0,3.25));
      tubes.strut(leaf(.12),leaf(3.25),.051);
    }

    // The east link meets the next petal at an angle. Fit the two ends
    // independently and bow the outer glazing inwards above the street.
    const receiver = front([23.5,36.7],[37.3,28.6]);
    function link(upper: boolean) {
      const start = upper ? front(ninth[12],ninth[13]) : front(shops[5],shops[6]);
      const u = upper ? 5.55 : 5.92;
      const a = planPoint(start,-u,-.53), b = planPoint(start,u,-.53);
      const c = planPoint(receiver,-u,-.84), d = planPoint(receiver,u,-.84);
      const arc: Plan = [b];
      if (upper) for (let j = 1; j < 5; j++) {
        const [x,z] = between(b,c,j/5), bend = Math.sin(Math.PI*j/5);
        arc.push([x-1.08*bend,z+.63*bend]);
      }
      arc.push(c);
      const outline: Plan = [a,...arc,d];
      const base = upper ? 31.5 : 0, roof = base+9;
      const middle = between(a,c,.5);
      g.extrude({points:outline},upper ? base-.53 : -.74,upper ? .62 : .83,shadow);
      g.extrude({points:scaled(outline,1.018,middle)},base+4.24,.37,champagne);
      g.extrude({points:scaled(outline,1.028,middle)},roof-.39,.39,trim);
      for (const [i,y] of [base,base+pitch].entries()) {
        let col = 267;
        for (let j = 1; j < arc.length; j++) {
          col = elevation(arc[j-1],arc[j],y+.075,y+4.25,i+base/pitch,col);
        }
        elevation(d,a,y+.075,y+4.25,i+base/pitch,301);
      }
      g.extrude({points:scaled(outline,.87,middle)},roof,.129,planting);
      for (const edge of [arc,[d,a]]) {
        wall(g,edge,roof,roof+1.06,clear.material,edge,false);
        tubes.chain(edge.map(([x,z]) => [x,roof+1.06,z]),.085);
        for (let i = 1; i < edge.length; i++) {
          const p = edge[i-1], q = edge[i];
          const n = Math.ceil(length(p,q)/2.67);
          for (let j = 0; j < n; j++) {
            const [x,z] = between(p,q,j/n);
            tubes.strut([x,roof,z],[x,roof+1.06,z],.064);
          }
        }
      }
    }
    link(false);
    link(true);

    // The perimeter frame is open above the guard. The core follows the
    // inward-facing wall, with two separate banks of fans on the north side.
    g.extrude({points:scaled(ninth,1.028,centre)},44.8,.6,trim);
    g.extrude({points:scaled(ninth,.998,centre)},45.4,.075,tubes.material);
    const rim = scaled(ninth,.986,centre);
    wall(g,rim,45.45,46.53,clear.material);
    g.extrude({points:scaled(ninth,1.012,centre),holes:[scaled(ninth,.965,centre)]},47.66,.24,trim);
    sides(rim,(a,b,_,w) => {
      const count = Math.ceil(w/5.45);
      for (let k = 0; k < count; k++) {
        const [x,z] = between(a,b,k/count);
        tubes.strut([x,45.42,z],[x,47.69,z],.23);
      }
    });
    const core = localFace(-1.8,4.9,Math.atan2(8.3,17.9));
    panel(g,core,[15.95,4.42,7.56],[0,47.595,0],trim);
    panel(g,core,[16.24,.135,7.8],[0,49.7825,0],champagne);
    panel(g,core,[1.73,2.37,.12],[0,46.65,3.81],shadow);
    panel(g,core,[1.6,2.29,.07],[0,46.628,3.91],tubes.material);
    panel(g,core,[1.94,.14,.86],[0,47.95,4.08],champagne);
    panel(g,core,[12.64,.118,2.67],[0,45.519,6.24],trim);
    for (let i = -4; i <= 4; i++) {
      panel(g,core,[.055,.033,2.67],[i*1.34,45.584,6.24],tubes.material);
    }
    for (const side of [-1,1]) {
      panel(g,core,[5.65,2.32,.11],[side*4.3,47.6,3.8],shadow);
      for (let j = 0; j < 7; j++) {
        panel(g,core,[5.69,.08,.18],[side*4.3,46.72+.295*j,3.9],tubes.material);
      }
    }
    // Twin branch lines feed the two fan banks. The exact equipment
    // layout and planted margins are estimated from the aerial photographs.
    for (const shift of [0,.39]) {
      const z = -8.06-shift, x = 10+shift;
      tubes.chain([core(-6,46.16,z),core(x,46.16,z),core(x,46.16,-4.19+shift),
        core(8.65+shift,46.16,-4.19+shift),core(8.65+shift,47.24,-4.19+shift),
        core(8.65+shift,47.24,-2.6+shift),core(7.81,47.24,-2.6+shift)],.215,8);
    }
    for (const x of [-6,-2,2,6,10]) {
      panel(g,core,[.218,.62,.85],[x,45.78,-8.27],shadow);
      tubes.strut(core(x,46.16,-8.45),core(x,46.16,x===10 ? -8.66 : -7.42),.16,6);
    }
    const garden: Plan = [[-13.1,-10.55],[7.66,-15.41],[11.29,-10.32],[5.87,-11.71],[-11,-7.72]];
    g.extrude({points:garden},45.455,.291,trim);
    g.extrude({points:scaled(garden,.938,[0,-11.52])},45.739,.113,planting);
    for (const [x,z] of [[-6,-6],[-2,-6],[2,-6],[6,-6],[6,-10],[10,-10]]) {
      panel(g,core,[3.34,1.45,3.14],[x,46.155,z],trim);
      g.add(new THREE.CylinderGeometry(1.28,1.31,.27,12),shadow,core(x,46.966,z));
      for (let j = -2; j <= 2; j++) {
        const dx = Math.sqrt(1.56-(j*.44)**2);
        tubes.strut(core(x-dx,47.112,z+j*.44),core(x+dx,47.112,z+j*.44),.076);
      }
    }
    for (const batch of [glass,clear,tubes,lining,partitions,strip,blind]) batch.flush();
    return group();
  },
};
