import * as THREE from 'three';
import { between, block, front, length, onFace, panel, ribbon, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { telegraphFinish } from './space-bund-telegraph-finish';
import { heritageFinish } from './space-bund-heritage-finish';

export const signs = [-1, 1];
export const pitch = 2.762;
export const centreHalf = pitch * 2.5;
export const pavilion = 7.78;
export const recess = -.28;
export const terrace = 20.47;
export const offset = (face: Face, x: number, z = 0): Face => (u, y, out = 0) => face(x + u, y, z + out);
export const trace = (n: number, point: (t: number) => Point) => Array.from({length: n+1}, (_, i) => point(i/n));
export const oval = (x: number, y: number, a: number, b: number, n = 16) =>
  trace(n, t => [x + a * Math.cos(2 * Math.PI * t), y + b * Math.sin(2 * Math.PI * t)]);

// The eastern wall is the long edge from the SE to the NE corner. In facade
// coordinates x runs to the viewer's right (north), positive z faces the river.
export function telegraphKit(lots: Lot, material: MaterialFactory) {
  const points = lots.get('way/178408810')!.points;
  const way = points[3], end = points[4];
  const anchor = between(way, end, .5);
  const {g, finish, outline, group} = block('Great Northern Telegraph', anchor, lots, material);
  const plan = outline(178408810);
  const half = length(way, end)/2;
  const east = front(plan[4], plan[3]);
  // The surveyed ring includes a nearly collinear vertex in the back wall.
  const depth = (length(plan[0],plan[4])+length(plan[2],plan[3]))/2;
  const west: Face = (u,y,z=0) => east(-u,y,-depth-z);
  const flank = (sign: number): Face => (u,y,z=0) => east(sign*(half+z),y,-sign*u);
  const wing = (half + centreHalf)/2;
  const m = {
    wall: telegraphFinish(finish('washed stone',0xd0c7b8,.03,.85,.045),'granite'),
    base: telegraphFinish(finish('plinth blocks',0x93877a,.04,.82,.059),'granite'),
    ashlar: telegraphFinish(finish('rusticated ashlar',0xc9c0b1,.022,.86,.047),'ashlar'),
    trim: telegraphFinish(finish('carved mouldings',0xe3d9c7,.03,.79,.065),'trim'),
    shaft: telegraphFinish(finish('Ionic stone',0xdcd1be,.024,.78,.068),'column'),
    aged: telegraphFinish(finish('weathered edges',0xaa9c89,.05,.79,.04),'granite'),
    shade: finish('masonry rebates',0x63594f,.03,.88,.075),
    iron: finish('black aluminium and ironwork',0x282629,.34,.43,.029),
    guard: telegraphFinish(finish('wrought balcony guards',0x3d3531,.31,.46,.137),'guard'),
    zinc: heritageFinish(finish('flashing and pipes',0x69645f,.45,.55,.061),'bronze'),
    brass: telegraphFinish(finish('gilt metal',0xffce6e,.67,.268,.28),'gilt'),
    bronze: heritageFinish(finish('cast bronze',0x91582e,.57,.38,.14),'bronze'),
    glass: heritageFinish(finish('sky glass',0x465d67,.27,.23,.031),'window'),
    blind: telegraphFinish(finish('linen shades',0xadb9b3,.065,.43,.087),'linen'),
    banking: telegraphFinish(finish('banking windows',0x899695,.095,.34,.184),'lobby'),
    blue: telegraphFinish(finish('cool office lights',0x7397a1,.16,.34,.051),'office'),
    roof: telegraphFinish(finish('black zinc domes',0x33363a,.38,.54,.113),'zinc'),
    tin: telegraphFinish(finish('mansard panels',0x728ea3,.26,.51,.057),'mansard'),
    deck: heritageFinish(finish('terrace boards',0x725242,.025,.77,.052),'deck'),
    lamp: finish('concealed lights',0xffcc83,.055,.46,1.95),
    enamel: finish('vermilion enamel',0xac2921,.27,.41,.43),
    tail: finish('blue green enamel',0x479796,.35,.33,.61),
    hedge: telegraphFinish(finish('clipped privet',0x547039,.018,.95,.032),'hedge'),
    leaves: telegraphFinish(finish('privet tips',0x708741,.011,.89,.057),'hedge'),
  };
  m.iron.side = THREE.DoubleSide;
  const box = (face: Face,x: number,y: number,z: number,w: number,h: number,d: number,mat: THREE.Material) =>
    panel(g,face,[w,h,d],[x,y,z],mat);
  const plane = (face: Face,x: number,y: number,z: number,w: number,h: number,mat: THREE.Material) =>
    onFace(g,face,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  // The four visible faces of a dentil. Its back and cap are buried in
  // the neighbouring stone courses along the walls and drum.
  const dentil=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const end=(v:number)=>[f(x-w/2,v,z-d/2),f(x-w/2,v,z+d/2),f(x+w/2,v,z+d/2),f(x+w/2,v,z-d/2)];
    const bottom=end(y-h/2);
    ribbon(g,end(y+h/2),bottom,m.trim);
    ribbon(g,[bottom[1],bottom[2]],[bottom[0],bottom[3]],m.trim);
  };
  const relief = (face: Face,pts: Point[],z: number,d: number,mat: THREE.Material) => {
    const shape = new THREE.Shape(pts.map(([x,y]) => new THREE.Vector2(x,y)));
    const geom = d ? new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}) : new THREE.ShapeGeometry(shape);
    onFace(g,face,geom.translate(0,0,z),mat);
  };
  const turning = (face: Face,x: number,y: number,z: number,profile: Point[],mat: THREE.Material,n=10) => {
    const shape = profile.map(([radius,height]) => new THREE.Vector2(radius,height));
    g.add(new THREE.LatheGeometry(shape,n),mat,face(x,y,z));
  };
  // The curved fillets in the cast grilles are narrow strips, unlike the
  // deep supporting bars. Keep their actual open spaces for the glazing.
  const strip = (face: Face,pts: Point[],z: number,width: number,mat: THREE.Material) => {
    const edge = (s:number) => pts.map(([x,y],i) => {
      const [a,b] = pts[Math.max(i-1,0)], [c,d] = pts[Math.min(i+1,pts.length-1)];
      const k = s*.5*width/Math.hypot(c-a,d-b);
      return face(x+(d-b)*k,y-(c-a)*k,z);
    });
    ribbon(g,edge(-1),edge(1),mat);
  };
  return {g,finish,group,east,west,flank,half,depth,wing,m,box,plane,dentil,relief,turning,strip};
}
export type Telegraph = ReturnType<typeof telegraphKit>;
