import { ShapeGeometry } from 'three';
import {
  between, counterclockwise, offsetPoint, wall,
  type block, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { shanghaiShape } from './space-shanghai-geometry';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Ground plan and lighting designer's aerial for the north row.
// https://www.credaward.com/wp-content/uploads/2022/01/03-Crystal-Plaza-ground-floor-plan-3000x2122.jpg
// https://www.credaward.com/wp-content/uploads/application_project/101275/Quan_Jing_1-3000x1999.jpg
// The pale paving, diagonal inlays, planted wedges and T2 canopy group
// are visible. Extents, grading, curb profile and tree count are estimates.
type Court = Pick<ReturnType<typeof block>, 'g' | 'finish'>;
type Tower = { number: 1 | 2 | 3; anchor: Point; canopy: [number, number, number] };

// Survey coordinates in metres along Yaoti Road and perpendicular to it.
// Leave the entire 0..16 m strip free for Jiangyao Road, including where
// the underlying transport map has no separate service-road centreline.
const axis = [.9508351205164959, .3096975518023686] as const;
const origin: Point = [-2519.7, 10904.8];
const paving = -.25; // 98.5 mm above the visible plaza, in building space.
const buried = -.39;
const at = ([x,z]: Point, y: number): Vec3 => [x,y,z];

export function crystalForecourt({g,finish}: Court, tower: Tower, plan: Plan,
  face: Face, setback: number, grade: number) {
  const {number, anchor, canopy: [width,,shift]} = tower;
  const stone = new Members(g, exteriorFinish(finish('Forecourt pavers',0xb6b5ae,.045,.73,.057),'terrace'));
  const band = new Members(g, finish('Forecourt edging',0xe1ded1,.075,.64,.092));

  // Bridge the visible 0.5585 m plinth at the pair of doors. Keep the
  // suspended canopy unobstructed. The side returns fall away in two
  // planes instead of ending in retaining walls that cross the footway.
  const half = width*.356, outer = width*.5+1.28;
  const landing = .32, toe = number===1 ? 5.2 : number===2 ? 6.45 : 6.18;
  const point = (u: number, d: number, y: number) => face(shift+u,y,setback+d);
  const rows = [[0,grade],[landing,grade],[toe,paving],[toe+.22,paving]];
  const columns = [-outer,-half,half,outer];
  for (let r=1; r<rows.length; r++) {
    const [d0,y0] = rows[r-1], [d1,y1] = rows[r];
    for (let k=1; k<columns.length; k++) {
      const a = columns[k-1], b = columns[k];
      const p = (u: number,d: number,y: number) => point(u,d,Math.abs(u)>half ? paving : y);
      const m = r===3 ? band : stone;
      m.quad(p(a,d0,y0),p(a,d1,y1),p(b,d1,y1),p(b,d0,y0),a,d0,b,d1);
    }
  }
  const end = toe+.22;
  band.quad(point(-outer,end,buried),point(outer,end,buried),
    point(outer,end,paving),point(-outer,end,paving));
  for (const u of [-outer,outer]) {
    const a = u<0 ? 0 : end, b = end-a;
    band.quad(point(u,a,buried),point(u,b,buried),point(u,b,paving),point(u,a,paving));
  }

  // The T1 drive turnaround is uncertain. Stop at the apron there.
  if (number!==1) {
    const plant = new Members(g,bedding(finish('Forecourt beds',0x55753e,.012,.93,.034)));
    const [c,s] = axis;
    const local = ([u,v]: Point): Point => [origin[0]-anchor[0]+u*c-v*s,origin[1]-anchor[1]+u*s+v*c];
    const toPlan = (points: Plan) => points.map(local);
    const cap = (ring: Plan, holes: Plan[], y: number, material: Members['material']) => {
      const geo = new ShapeGeometry(shanghaiShape({points:ring,holes})).rotateX(-Math.PI/2);
      const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
      for (let k=0;k<pos.count;k++) {
        const x = pos.getX(k), z = pos.getZ(k);
        uv.setXY(k,x*c+z*s,z*c-x*s);
      }
      g.add(geo,material,[0,y,0]);
    };
    // Mitre the pale border around each planted opening. Sink the outer
    // side into the plaza. No green or stone surface lies over a paver.
    const bed = (border: Plan) => {
      const ring = counterclockwise(border), n = ring.length;
      const loop = [ring[n-1],...ring,ring[0]];
      const inner = ring.map((_,i) => offsetPoint(loop,i+1,.125));
      const lip = paving+.073;
      wall(g,ring,buried,lip,band.material);
      const centre: Point = [0,0];
      for (const [x,z] of inner) { centre[0]+=x/n; centre[1]+=z/n; }
      const crown = inner.map(p => between(p,centre,.21));
      for (let i=0;i<n;i++) {
        const j = (i+1)%n;
        band.quad(at(ring[i],lip),at(inner[i],lip),at(inner[j],lip),at(ring[j],lip));
        plant.quad(at(inner[i],lip),at(crown[i],lip+.118),at(crown[j],lip+.118),at(inner[j],lip));
        plant.triangle(at(crown[i],lip+.118),at(centre,lip+.177),at(crown[j],lip+.118));
      }
    };
    // Cut the inlays into the ground plane to avoid flashing at a distance.
    const strip = ([x,z]: Point, [u,v]: Point) => {
      const k = .082/Math.hypot(u-x,v-z), dx = k*(z-v), dz = k*(u-x);
      return toPlan([[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]]);
    };
    const isT2 = number===2;
    const beds = isT2 ? [
      toPlan([[-6,20],[-4,17],[-3,28],[-5,24]]),
    ] : [
      toPlan([[19,19],[23,22],[22,26],[19,28]]),
      toPlan([[29,12],[34,12],[33,17],[29,15]]),
    ];
    const inlays = isT2 ? [
      strip([-21.5,15.38],[-8.05,23.63]),
      strip([-13.01,20.28],[-6.8,13.46]),
    ] : [];
    // The small dark triangle on the north walk cannot be identified
    // as planting. Leave it flush, with only a change of paving tone.
    const shade = isT2 ? [toPlan([[-22,12],[-15,12],[-20,14.5]])] : [];
    const [nw,ne,se,sw] = plan;
    // Snap both inner edges to the saved tower corners. The remaining
    // boundaries stay clear of the canopies, car access and crossing.
    const corner: Plan = isT2
      ? [between(nw,ne,.697),...toPlan([[-27.2,10.6],[-7.6,10.6],[-3.51,15.87],[-2.16,31.85]]),
        between(ne,se,.126),ne]
      : [between(nw,sw,.143),...toPlan([[17.88,32.52],[17.88,16.73],[24.24,10.68],[39.14,10.68]]),
        between(nw,ne,.305),nw];
    cap(corner,[...beds,...inlays,...shade],paving,stone.material);
    wall(g,corner.slice(0,-1),buried,paving,band.material,undefined,false);
    for (const cut of inlays) cap(cut,[],paving,band.material);
    if (shade.length) {
      const grey = exteriorFinish(finish('Forecourt inlay',0x737875,.043,.74,.052),'terrace');
      cap(shade[0],[],paving,grey);
    }
    for (const ring of beds) bed(ring);
    if (isT2) {
      bed(toPlan([[-48,14],[-33,14],[-30,19],[-37,23],[-48,21]]));
      const bark = finish('Forecourt bark',0x675342,.03,.94,.023);
      const leaves = plantMaterial(finish('Forecourt crowns',0xb0cb8e,.01,.92,.025));
      for (const [u,v,h,r] of [[-44,18,6.16,1.95],[-38,19,6.83,2.12],[-34,16.5,5.78,1.71]]) {
        tree(g,at(local([u,v]),paving),h,r,bark,leaves);
      }
    }
    plant.flush();
  }
  stone.flush();
  band.flush();
}
