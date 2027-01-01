import { DodecahedronGeometry, DoubleSide, type Mesh } from 'three';
import { between, block, length, type Plan, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import {
  conservatoryGrade, flowerCentre, flowerEast as east, flowerHexagon as hex, flowerLink as link,
  flowerOrigin, flowerPassage as arm, flowerPaving, flowerPool, flowerPorch as porch, flowerRockery,
  flowerWest as west, flowerYaw,
} from './space-shanghai-huabin-conservatory-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Four Seasons Flower Conservatory. The 2022 park guide shows two high
// lanterns, a lower transverse ridge, and a covered walk to a six-sided
// pavilion. See design/space/references/huabin-conservatory.md.
const footprint: Plan = [
  west[0], west[1], link[1], east[0], east[1], arm[0], arm[1], arm[2],
  ...hex.slice(1), hex[0], arm[3], arm[4], arm[5], east[2],
  porch[1], porch[2], porch[3], porch[0], east[3], link[2], link[3], west[2], west[3],
];
const up = ([x,z]: Point, y: number): Vec3 => [x,y,z];
const floor = .134, eaves = 5.09;
export const huabinSecondConservatory: ShanghaiSite = {
  key: 'huabinConservatoryII', ways: [1295947930],
  build(lots, material, font) {
    const {g, finish, group} = block('Shanghai Botanical Garden Conservatory II', flowerOrigin, lots, material);
    const city = civicFinishes(finish);
    const pale = new Members(g, finish('White roof', 0xdadcd8, .22, .522, .083));
    const frame = new Members(g, finish('Aluminium', 0xb7c3c4, .44, .356, .086));
    const bar = new Members(g, finish('Steel ribs', 0x6c7d82, .37, .458, .06));
    const coal = new Members(g, finish('Dark flashing', 0x343e43, .27, .49, .032));
    const glass = new Members(g, architecturalGlass(finish('Clear panes', 0x92b4b4, .165, .211, .023)));
    const roof = new Members(g, curtain(finish('Roof glazing', 0x687f89, .28, .237), 'pleat'));
    // Both undersides are visible from eye level through the side glass.
    pale.material.side = roof.material.side = DoubleSide;
    const lamp = finish('Porch light', 0xffebc7, .124, .42, 1.32);
    const paving = city('pale-pavers'), stone = city('light-concrete');
    g.extrude({points: footprint}, -.16, floor + .16, stone);
    g.extrude({points: flowerPaving}, -.154, conservatoryGrade + .154, paving);

    function elevation(a: Point, b: Point, h: number, count = Math.round(length(a,b)/1.133)) {
      const at = (t: number, y: number) => up(between(a,b,t),y);
      glass.quad(at(0,floor), at(0,h), at(1,h), at(1,floor));
      bar.strut(at(0,floor), at(1,floor), .123);
      coal.strut(at(0,h), at(1,h), .192, 4, .226);
      for (const y of [.963, 2.81]) frame.strut(at(0,y), at(1,y), .072);
      for (let i=0; i<count; i++) {
        const fluted = i%3===0;
        (fluted ? frame : bar).strut(at(i/count,floor), at(i/count,h), fluted ? .124 : .078);
      }
    }
    // The clear gable between the main spaces interrupts both long
    // facades. Keep it open under the roof, as in the public guide plan.
    elevation(west[0],west[1],eaves);
    elevation(link[3],west[2],eaves);
    elevation(west[2],west[3],eaves,11);
    elevation(west[3],west[0],eaves);
    elevation(link[0],link[1],3.89,14);
    elevation(link[2],link[3],3.89,14);
    elevation(east[0],east[1],eaves);
    elevation(east[1],arm[0],eaves);
    elevation(arm[5],east[2],eaves);
    elevation(east[2],porch[1],eaves,4);
    elevation(porch[0],east[3],eaves,4);
    elevation(east[3],link[2],eaves);
    elevation(link[1],east[0],eaves);
    for (const p of [west[1],link[2]]) frame.strut(up(p,3.89),up(p,eaves),.124);
    frame.strut(up(arm[0],3.857),up(arm[0],eaves),.124);
    frame.strut(up(arm[3],3.857),up(arm[3],4.19),.124);
    frame.strut(up(porch[1],3.04),up(porch[1],eaves),.124);

    // Sweep a trapezoidal roof between two rectangles. For each raised
    // lantern the innermost rectangle becomes a ridge, with a triangular
    // hip on the north and south ends.
    function hip(lower: Plan, upper: Plan, y: number, top: number, opaque = false) {
      const skin = opaque ? pale : roof;
      lower.forEach((a,i) => {
        const j = (i+1)%4, b = lower[j], p = upper[i], q = upper[j];
        const start = up(a,y), end = up(b,y), u = up(p,top), v = up(q,top);
        const n = Math.round(length(a,b)/1.06);
        if (length(p,q)<.001) skin.triangle(start,u,end,0,0,n/2,2,n,0);
        else skin.quad(start,u,v,end,0,0,n,2);
        frame.strut(start,u,.154);
        if (length(p,q)>.001 && (i===1 || length(upper[0],upper[1])>.001))
          coal.strut(u,v,.135,4,.167);
        if (opaque) return;
        const put = (k: number) => bar.strut(up(between(a,b,k/n),y),up(between(p,q,k/n),top),.074);
        for (let k=1; k<n; k++) put(k);
        if (top-y>1.8) bar.strut(up(between(a,p,.48),y+(top-y)*.48),up(between(b,q,.48),y+(top-y)*.48),.071);
      });
    }
    function lantern(plan: Plan, w: number, inset: number, y: number, h: number, white: boolean) {
      const x=(plan[0][0]+plan[1][0])/2, a=plan[0][1]+inset, b=plan[2][1]-inset;
      const base: Plan = [[x-w,a],[x+w,a],[x+w,b],[x-w,b]];
      const north: Point = [x,a+w*.75], south: Point = [x,b-w*.75];
      hip(plan,base,eaves,y,white);
      for (let i=0;i<4;i++) {
        const p=base[i], q=base[(i+1)%4];
        pale.quad(up(p,y),up(p,y+.49),up(q,y+.49),up(q,y));
        coal.strut(up(p,y+.49),up(q,y+.49),.18,4,.201);
      }
      hip(base,[north,north,south,south],y+.49,h);
    }
    lantern(west,2.435,3.12,6.19,8.24,true);
    lantern(east,2.126,3.39,7.04,9.12,false);

    // Two parallel roof vents facing each other above the central range.
    for (const side of [-1,1]) {
      const point = (x: number, d: number, y: number): Vec3 => [x,y,-9.6+side*d];
      const ends = (x: number) => [
        point(x,5.75,3.89), point(x,1.22,5.73), point(x,0,6.2),
      ];
      const lo = ends(link[0][0]), hi = ends(link[1][0]);
      const [a,b] = side<0 ? [lo,hi] : [hi,lo];
      roof.quad(a[0],a[1],b[1],b[0],0,0,14,3);
      for (const x of [link[0][0],link[1][0]]) {
        const [p,q,r] = ends(x);
        const join = point(x,5.75-(eaves-3.89)*4.53/(5.73-3.89),eaves);
        glass.triangle(p,point(x,5.75,eaves),join);
        glass.quad(join,q,r,point(x,0,eaves));
        coal.strut(point(x,5.75,eaves),point(x,0,eaves),.157);
      }
      for (let i=0; i<=14; i++) {
        const x = between(link[0],link[1],i/14)[0];
        const [a,b,c] = ends(x);
        frame.strut(a,b,.089);
        bar.strut(b,point(x,1.22,6.14),.061);
        frame.strut(c,point(x,1.22,6.14),.068);
      }
      const edge = (d: number, y: number): [Vec3,Vec3] => [point(link[0][0],d,y),point(link[1][0],d,y)];
      bar.chain(edge(1.22,5.73),.139);
      frame.chain(edge(1.22,6.14),.116);
      glass.quad(lo[2], ...edge(1.22,6.14), hi[2]);
      if (side===1) coal.strut(lo[2],hi[2],.113);
    }
    // Narrow glazed gallery across the stream. Each section shares its
    // end frame with the following one, including at the thirty-degree bend.
    const cross = (i: number, t: number) => up(between(arm[i],arm[5-i],t), 4.12-.526*Math.abs(t-.5));
    for (const [i,y] of [[0,eaves],[2,4.19]]) {
      for (const t of [0,.5]) {
        const a=cross(i,t), b=cross(i,t+.5);
        glass.quad(a,[a[0],y,a[2]],[b[0],y,b[2]],b);
      }
      bar.strut(up(arm[i],y),up(arm[5-i],y),.158);
    }
    for (let i=0; i<2; i++) {
      const a=arm[i], b=arm[i+1], n=Math.round(length(a,b)/1.24);
      elevation(a,b,3.857,n);
      elevation(arm[4-i],arm[5-i],3.857,n);
      for (const t of [0,.5]) {
        glass.quad(cross(i,t),cross(i,t+.5),cross(i+1,t+.5),cross(i+1,t));
        if (!t) frame.strut(cross(i,.5),cross(i+1,.5),.09);
      }
      for (let k=0;k<n;k++) {
        const row = (t: number) => up(between(between(a,b,k/n),between(arm[5-i],arm[4-i],k/n),t),
          4.12-.526*Math.abs(t-.5));
        frame.chain([row(0),row(.5),row(1)],.089);
      }
    }
    for (let i=1; i<6; i++) elevation(hex[i],hex[(i+1)%6],4.19,6);
    elevation(hex[0],arm[3],4.19,2);
    elevation(arm[2],hex[1],4.19,2);
    const vent = hex.map(p=>between(flowerCentre,p,.105));
    for (let i=0; i<6; i++) {
      const j=(i+1)%6, a=up(hex[i],4.19), b=up(hex[j],4.19);
      const u=up(vent[i],5.49), v=up(vent[j],5.49);
      pale.quad(a,u,v,b);
      frame.strut(a,u,.069);
      frame.strut(up(between(hex[i],hex[j],.5),4.19), up(between(vent[i],vent[j],.5),5.49),.039);
      bar.quad(u,up(vent[i],5.92),up(vent[j],5.92),v);
      pale.triangle(up(vent[i],5.92),up(flowerCentre,6.28),up(vent[j],5.92));
    }

    // Glazed vestibule. A recessed second pair of doors gives parallax
    // through the outer panes without extending the public route indoors.
    for (let i=1;i<4;i++) elevation(porch[i],porch[(i+1)%4],3.04,i===2 ? 4 : 2);
    glass.quad([-1.94,3.04,0],[-1.94,eaves,0],[1.94,eaves,0],[1.94,3.04,0]);
    coal.strut([-1.94,eaves,0],[1.94,eaves,0],.188);
    g.box([4.3,.154,2.23],[0,3.17,1.062],frame.material);
    g.box([2.94,.073,.201],[0,3.044,1.977],lamp);
    for (const side of [-1,1]) {
      g.box([.158,3.05,.174],[side*1.93,1.573,1.838],frame.material);
      g.box([.046,.757,.086],[side*.119,1.243,1.888],coal.material);
      bar.strut([side*.98,3.04,0],[side*.98,eaves,0],.085);
      g.box([.162,.061,1.39],[side*1.558,2.911,.837],lamp);
      glass.quad([0,floor,-.718],[0,3.04,-.718],[1.94*side,3.04,-.718],[1.94*side,floor,-.718]);
      for (const u of [.072,.985,1.915])
        g.box([.067,2.96,.113],[u*side,1.604,-.731],bar.material);
    }
    for (const y of [.964,2.76,3.04]) g.box([3.871,.079,.081],[0,y,-.713],frame.material);

    // Low plantings seen through the south glass. The central exhibit,
    // palm rows and rock garden are placed from the public visitor map.
    const plot = new Plot(material,font,0,0,'Four seasons garden');
    const plants = new Plants(plot);
    const grit = plot.surface('Crushed stone','concrete',0x756756,.027,.876,.08);
    const rockFace = plot.surface('Limestone','concrete',0x968d7b,.026,.832,.036);
    g.extrude({points:flowerRockery},-.139,.18,grit);
    g.box([9.12,.227,16.59],[-26.81,.244,-5.55],grit);
    g.box([9.56,.236,1.7],[0,.242,-17.58],grit);
    for (let i=0;i<6;i++) {
      const x = (i-2.5)*1.49;
      plants.tuft(leaf.privet,x,floor,-17.6,1.77,2.56+plot.random()*.9,6);
    }
    for (const side of [-1,1]) {
      for (const z of [-4.61,-13.82]) {
        g.box([3.74,.258,6.81],[side*3.65,.256,z],grit);
        for (let i=0;i<4;i++) {
          plants.tuft(leaf.spiraea,side*4.8,.361,z-2.43+1.66*i,1.73,1.18,5);
          plants.tuft(leaf.blade,side*2.11,.371,z-2.41+1.62*i,1.45,.76,4);
        }
      }
      g.box([10.91,.319,3.93],[-13.82,.287,-9.6+side*2.96],grit);
      for (let j=0;j<5;j++) {
        const x=side*(3.23+.27*plot.random()), z=-2.76-j*3.386;
        const h=2.654+plot.random();
        coal.strut([x,floor,z],[x+.153,h,z],.17,6);
        for (let k=0;k<8;k++) {
          const t=k*Math.PI/4;
          plants.spray(leaf.lime,'tree',x+.15,h-.27,z,1.62,1.28,t,1.205,.288);
        }
        plants.tuft(leaf.privet,x,.347,z,2.91,1.811,6);
        plants.tuft(leaf.pink,x*.76,.356,z+.982,2.162,1.17,5);
      }
      for (const x of [-30.3,-27.06,-23.58]) for (const z of [-1.77,-8.63]) {
        plants.bush(x,floor,z+side*2.55,1.48,2.59+plot.random(),x<-29);
        plants.tuft(leaf.spiraea,x,floor,z+side*1.264,2.75,1.258,6);
      }
      for (let i=0;i<5;i++) {
        const x=-18.9+i*2.52;
        plants.bush(x,.41,-9.6+3.2*side,1.32,1.76);
        plants.tuft(leaf.pink,x,.418,-9.6+3.56*side,1.46,1.84,5);
        plants.tuft(leaf.purple,x+1.13,.419,-9.6+3.56*side,1.29,1.69,4);
        const a=i*1.319;
        plants.bush(flowerCentre[0]+side*3.5*Math.cos(a),floor,flowerCentre[1]+3.4*Math.sin(a),1.53,1.93);
      }
      plants.bush(side*2.89,-.094,1.25,.696,1.22);
      plants.tuft(leaf.privet,side*3.61,-.091,1.3,1.89,1.173,5);
    }
    const rock = (x: number,z: number,r: number) =>
      g.add(new DodecahedronGeometry(r).scale(1,.846,1.21).rotateY(6.28*plot.random()),rockFace,[x,r*.33-.102,z]);
    for (let i=0;i<22;i++) {
      const x=-19.25+plot.random()*10.94, z=-1.72+plot.random()*3.61;
      rock(x,z,.383+.431*plot.random());
      plants.tuft(leaf.blade,x+.371,.021,z,.99,.83+.934*plot.random(),6,.418);
      plants.tuft(leaf.spiraea,x-.642,.033,z,1.374,.746,5);
    }
    g.extrude({points:flowerPool},-.127,.095,city('garden-water'));
    flowerPool.forEach((p,i) => {
      const q=flowerPool[(i+1)%flowerPool.length];
      const n=Math.ceil(length(p,q)/.986);
      for (let j=0; j<n; j++) {
        const [x,z]=between(p,q,j/n);
        if (z<-.9 && z>-4.52) continue;
        rock(x,z,.323+.318*plot.random());
        plants.tuft(leaf.blade,x,-.085,z-.254,.861,.952,4);
      }
    });
    plants.flush();
    g.group.add(...plot.finish().children);
    for (const batch of [pale,frame,bar,coal,glass,roof]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(flowerYaw);
    return result;
  },
};
