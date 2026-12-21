import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { between, front, length, panel, ribbon, type Plan, type Point } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { shanghaiStreetMaterial } from './space-shanghai-streets';
import { member } from './space-shanghai-walkway';

const dx = 5.0388, dz = -13.0216;
const circle = (r: number,t: number): Point => [dx+r*Math.cos(t),dz+r*Math.sin(t)];
const up = ([x,z]: Point, y: number): Vec3 => [x,y,z];
const arc = (r: number, y: number) => Array.from({length:161},(_,i) => up(circle(r,i*Math.PI/80),y));

// Delineation is reconstructed from the aerial photograph. Keep traffic
// tracks and the elevations of the original graph unchanged. A continuous
// apron covers only the joints between the individual carriageway strips.
export function roundabout({g,finish,surface}: CivicWorks) {
  const bed = shanghaiStreetMaterial((...args) => finish('roundabout asphalt',...args),false,true);
  bed.userData.spaceShaderKey = 'pudong-bund-street-false-true';
  const white = finish('lane paint',0xe5e6de,.03,.83,.162);
  const amber = finish('island paint',0xefcb59,.06,.69,.149);
  const curb = surface('concrete');
  const y = .026;
  // These kerb returns are local to the five pairs of approach lanes.
  // Carriageway ends coincide with the map strips and avoid the planted
  // median at the eastern end of the roundabout.
  const junction: Plan = [
    [45.1,-26.8],[61.8,-21.8],[74.3,-18.27],[71.5,-7.63],[62,-10.11],[56.4,-6.15],
    [53.33,.06],[54.5,6.8],[59.1,11.6],[69.8,14.34],[66.8,25.16],[50.7,20.8],
    [39.1,19.25],[33,19.72],[26,23.72],[21.35,31.8],[19.9,39.46],[19.55,53.11],
    [.16,53.11],[-.71,40.4],[-2.34,35.1],[-4.8,31.5],[-10.1,29.43],[-15.92,29.31],
    [-27.2,30.7],[-44.21,35.85],[-57.3,41.57],[-64.2,26.06],[-48.8,18.61],
    [-40.14,11.59],[-36.84,4.83],[-36.32,-2.97],[-39.21,-11.52],[-45.31,-19.8],
    [-60.87,-30.58],[-53.4,-47.77],[-40,-38.8],[-31.3,-36.55],[-25.75,-36.87],
    [-21.46,-39.33],[-15.87,-45.3],[-9.08,-50.61],[.05,-54.8],[8.61,-57.08],
    [17.16,-62.4],[24.42,-75.69],[45.38,-69.57],[37.42,-51.55],[36.31,-40.66],[38.9,-32.11],
  ];
  const shape = new THREE.Shape(junction.map(([x,z]) => new THREE.Vector2(x,-z)));
  shape.holes.push(new THREE.Path(arc(24.15,0).slice(0,-1).map(([x,,z])=>new THREE.Vector2(x,-z))));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI/2).translate(0,y,0);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i=0; i<pos.count; i++) uv.setXY(i,pos.getX(i)/32,pos.getZ(i)/27);
  g.add(geo,bed);
  ribbon(g,arc(24.72,y+.013),arc(24.57,y+.013),amber);
  ribbon(g,arc(24.42,.134),arc(24.42,.018),curb);
  ribbon(g,arc(24.42,.134),arc(24.05,.134),curb);
  const mark = (a: Point, b: Point, w: number) => {
    if (length(a,b)<.003) return;
    panel(g,front(a,b),[length(a,b)+.01,.012,w],[0,.046,0],white);
  };
  for (const [r,n] of [[27.76,29],[31,33],[34.24,37]]) {
    for (let j=0; j<n; j++) {
      const t = j*Math.PI*2/n;
      mark(circle(r,t),circle(r,t+2.32/r),.156);
    }
  }
  // At each splitter the same endpoints control the asphalt, paint and
  // diagonal hatching. The innermost pair is tangent to the outer lane.
  const splitter = (a: Point,b: Point,c: Point,d: Point, count: number, chevron: boolean) => {
    const run = (u: number) => between(a,b,u);
    const cross = (u: number) => between(d,c,u);
    for (const [l,r] of [[a,b],[b,c],[c,d],[d,a]]) mark(l,r,.174);
    for (let i=0; i<count; i++) {
      const t = (i+.5)/count;
      const l = run(t), r = cross(t);
      if (chevron) {
        const crest = between(between(l,r,.5),between(b,c,.5),.19);
        mark(l,crest,.315);
        mark(crest,r,.315);
      } else {
        mark(l,cross(Math.min(1,t+.153)),.298);
      }
    }
  };
  splitter([41,-5.81],[52.83,-4.23],[47.7,13.3],[36.3,9.91],10,false);
  splitter([-21.8,13.86],[-46.9,16.78],[-37.03,9.3],[-30.4,1.7],11,false);
  splitter([-32.83,-14.31],[-43.14,-28.68],[-38.84,-31.05],[-31.04,-23.77],7,true);
  splitter([16.35,23.31],[29.46,20.11],[23.1,24.12],[14.92,25.64],10,true);
  splitter([3.79,24.95],[7.13,37.12],[10.72,29.45],[10.51,24.53],6,false);
  splitter([-11.11,22.48],[-24.56,20.31],[-15.77,24.02],[-2.04,31.07],8,true);
  splitter([42.3,-21.91],[47.76,-21.12],[39.44,-33.01],[38.8,-30.44],5,true);
  // Planted noses under the splayed supports. Their curved leading edges
  // face the junction and leave the lift lobbies and stair toes clear.
  const green = surface('park-grass'), hedge = surface('boxwood'), granite = surface('grey-granite');
  const island = (points: Plan) => {
    const c: Point = [0,0];
    for (const [x,z] of points) { c[0]+=x/points.length; c[1]+=z/points.length; }
    const ring = new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)),true)
      .getPoints(32).slice(0,-1).map<Point>(v=>[v.x,v.z]);
    g.extrude({points:ring},-.319,.46,granite);
    g.extrude({points:ring.map(p=>between(c,p,.949))},.112,.067,green);
    g.extrude({points:ring.map(p=>between(c,p,.78))},.143,.562,hedge);
  };
  island([[56.1,4.74],[58,-.31],[64,-4.98],[72,-3.52],[101,6.2],[99,23.85],[63.6,12.72]]);
  island([[21.22,44],[24,35],[32,32.5],[39,38],[29,54],[21,51]]);
  island([[-7.83,32.68],[-16,31.27],[-30,33.45],[-21.6,41.58],[-9.3,46.4]]);
  island([[-39.7,-15.8],[-46,-8.5],[-52.2,-10.8],[-55,-18.2],[-49,-23.6]]);
  island([[4.16,-56.44],[-6.7,-55.2],[-14.2,-58.8],[-15.9,-62.1],[-3.45,-58.26]]);
  // Directional marks on the two opposed carriageways connecting each spur.
  for (const [a,b,width] of [
    [[60.21,17.1],[33.96,12.8],11], [[69.36,-13.78],[42.15,-21.47],11],
    [[13.7,48.05],[15.05,34],11.5], [[5.91,48.23],[4.13,34.4],11.5],
    [[-57.4,27.4],[-38.76,18.52],8], [[-51.24,34.56],[-33,26.67],8],
    [[-53.1,-32.66],[-40.6,-23.14],11.5], [[-49.9,-38.1],[-36.7,-30.2],11.5],
    [[26.7,-66.4],[18.3,-51.7],11.5], [[38.4,-67.1],[31.2,-51.04],11.5],
  ] as [Point,Point,number][]) {
    const count = Math.max(2,Math.round(length(a,b)/6.15));
    for (let k=0; k<count; k++) {
      const f = front(a,b);
      for (const offset of width > 9 ? [-width/6,width/6] : [0]) {
        panel(g,f,[2.68,.012,.145],[length(a,b)*((k+.5)/count-.5),.047,offset],white);
      }
    }
  }
  // Short alternating posts follow the island kerb. Keep them off the
  // carriageway even at the shallowest point of the elliptic plant bed.
  for (let i=0; i<22; i++) {
    const a = i*Math.PI/11, base = circle(23.72,a);
    member(g,curb,up(base,.204),up(base,.49),.08);
    member(g,surface('warm-linear'),up(base,.472),up(base,.567),.13);
  }
}
