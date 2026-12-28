import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { CityGeometry } from './space-shanghai-geometry';
import type { block, Plan, Point } from './space-shanghai-block';
import { nanjingFinish } from './space-bund-nanjing-finish';
import { magnoliaRelief } from './space-bund-nanjing-magnolia';
import labels from './space-shanghai-inscriptions.json';

type Mat = THREE.Material;

// Photo of the 2020 lid in the Huangpu district's opening report,
// thepaper.cn/newsDetail_forward_9095213. Model the raised lines and
// badges on one casting in the XY plane, then seat it in the paving.
export function magnoliaCastings(kit: ReturnType<typeof block>, font: Font, sites: Point[], stone: Mat, joint: Mat) {
  const { g, finish } = kit;
  const casting = new CityGeometry();
  const bronze = nanjingFinish(finish('oxidised bronze lids',0x8d7e75,.43,.54,.084),'metal');
  const edge = nanjingFinish(finish('polished relief',0xc2b5a8,.46,.39,.106),'metal');
  const ink = nanjingFinish(finish('recessed lettering',0x403a39,.26,.69,.058),'metal');
  const steps = 64;
  const arc = (r: number, a: number): Point => [r*Math.cos(a),r*Math.sin(a)];
  const face = (p: Plan, m: Mat, h: number) => {
    const shape = new THREE.Shape(p.map(q => new THREE.Vector2(...q)));
    casting.add(new THREE.ShapeGeometry(shape), m, [0,0,h]);
  };
  const ring = (r: number, s: number, h: number, m: Mat, lift = 0) => {
    const geo = new THREE.RingGeometry(r,s,steps);
    const p = geo.getAttribute('position');
    for (let i=0; i<=steps; i++) p.setZ(i,lift);
    geo.computeVertexNormals();
    casting.add(geo,m,[0,0,h]);
  };
  // The exposed seat, bevels and lid occupy the hole in the stone, so
  // the dark rim cannot flicker against an uncut slab when seen from above.
  const paving = new THREE.Shape([[-.6,-.6],[.6,-.6],[.6,.6],[-.6,.6]].map(([x,y])=>new THREE.Vector2(x,y)));
  paving.holes.push(new THREE.Path(Array.from({length:steps},(_,i) =>
    new THREE.Vector2(...arc(.421,2*Math.PI*i/steps)))));
  const surround = new THREE.ShapeGeometry(paving);
  const uv = surround.getAttribute('uv');
  for (let i=0; i<uv.count; i++) uv.setXY(i,.5+uv.getX(i)/1.2,.5+uv.getY(i)/1.2);
  casting.add(surround,stone);
  ring(.414,.421,0,joint,-.004);
  ring(.404,.414,-.004,bronze,.004);
  ring(.396,.404,0,ink,-.003);
  ring(.391,.396,-.003,edge,.003);
  ring(.385,.391,0,bronze,-.004);
  ring(.334,.385,-.004,bronze);
  ring(.330,.334,-.004,edge,.003);
  ring(.325,.330,-.001,ink,-.003);
  casting.add(new THREE.CircleGeometry(.325,steps),bronze,[0,0,-.004]);

  function stroke(points: Plan, width: number, y: number, m: Mat) {
    const strip: Plan = [];
    for (const side of [1,-1]) {
      const p = points.map(([u,v],i): Point => {
        const a = points[Math.max(i-1,0)], b = points[Math.min(points.length-1,i+1)];
        const dx = b[0]-a[0], dy = b[1]-a[1], k = side*width*.5/Math.hypot(dx,dy);
        return [u-dy*k,v+dx*k];
      });
      strip.push(...(side===1 ? p : p.reverse()));
    }
    face(strip,m,y);
  }
  casting.add(magnoliaRelief(),edge);
  for (const side of [-1,1]) {
    const x = side*.298, y = side*.031;
    casting.add(new THREE.CircleGeometry(.017,16),ink,[x,y,.001]);
    face([[x-.026,y-.007],[x-.014,y-.007],[x-.014,y+.007],[x-.026,y+.007]],ink,.0005);
    face([[x+.026,y-.007],[x+.014,y-.007],[x+.014,y+.007],[x+.026,y+.007]],ink,.0005);
  }

  // Set each letter on its own tangent instead of shearing the entire
  // inscription across a curved band, especially the dot after “Rd”.
  function legend(label: string, width: number, height: number, y: number, rise: number, banner: boolean) {
    const curve = (x: number) => y - 4*rise*x*x/(width*width);
    if (banner) {
      const band = (d: number): Plan => Array.from({length:17},(_,i) => {
        const x = (i/16-.5)*(width+.034);
        return [x,curve(x)+d*height*.79];
      });
      const a = band(1), b = band(-1);
      face([...a,...b.slice().reverse()], edge, .001);
      for (const line of [a,b]) stroke(line,.003,.002,ink);
      for (const s of [-1,1]) {
        const x = s*(width+.034)*.5, h = curve(x);
        face([[x,h+.01],[x+s*.035,h+.002],[x+s*.021,h-.012],[x+s*.03,h-.034],
          [x,h-.025]],edge,.0006);
      }
    }
    const characters = [...label];
    const advance = characters.map(c=>font.data.glyphs[c].ha/font.data.resolution+.032);
    const factor = width/advance.reduce((a,b)=>a+b,0);
    const size = new THREE.Box2().setFromPoints(font.generateShapes(label,1).flatMap(s=>s.getPoints(4)));
    let start = -width*.5;
    characters.forEach((c,i) => {
      const step = advance[i]*factor, x = start + .5*step;
      start += step;
      if (c===' ') return;
      // Short Bézier joins in the original lettering can collapse when
      // reduced to a 27 mm inscription. Simplify them at final scale before
      // triangulation, rather than removing faces after casting the piece.
      const outline = (path: THREE.Path) => {
        const p = path.getPoints(2).map(q => new THREE.Vector2((q.x-.5*advance[i])*factor,
          (q.y-.5*(size.min.y+size.max.y))*height/(size.max.y-size.min.y)));
        for (let j=p.length-1; j>=0 && p.length>3; j--) {
          const a=p[(j+p.length-1)%p.length], b=p[j], d=p[(j+1)%p.length];
          const area = Math.abs((a.x-b.x)*(d.y-b.y)-(a.y-b.y)*(d.x-b.x));
          if (a.distanceTo(b)<.00032 || area<=.00011*a.distanceTo(d)) p.splice(j,1);
        }
        return p;
      };
      const shapes = font.generateShapes(c,1).map(s => {
        const shape = new THREE.Shape(outline(s));
        shape.holes = s.holes.map(h=>new THREE.Path(outline(h)));
        return shape;
      });
      const geom = new THREE.ShapeGeometry(shapes);
      geom.rotateZ(Math.atan(-8*rise*x/(width*width)));
      casting.add(geom,banner ? ink : edge,[x,curve(x),banner ? .0035 : .0018]);
    });
  }
  legend(labels.bundPedestrianStreet,.202,.027,.334,.017,true);
  legend(labels.bundNanjingCover,.355,.046,-.178,.038,true);
  legend('2020',.253,.043,-.358,-.022,false);
  for (const mesh of casting.finish().children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
    for (const [u,v] of sites) g.add(mesh.geometry.clone().rotateX(-Math.PI/2),mesh.material,[u,0,v]);
    mesh.geometry.dispose();
  }
}
