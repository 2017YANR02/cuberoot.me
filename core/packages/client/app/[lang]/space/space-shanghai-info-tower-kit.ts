import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const ground = .21, gallery = 5.61, exhibit = 11.19, lintel = 35.21;
export const south = localFace(0, 0, 0), north = localFace(0, 0, pi);
export const west = localFace(0, 0, pi / 2), east = localFace(0, 0, -pi / 2);
export const frontZ = 16.66, backZ = -17.22, axis = -2.5;
export const sphereX = 4.5, sphereZ = -.35, sphereY = 23.21, sphereR = 16;
export const lowerFlightX = 11.55, landingZ = -8.36, entryZ = 2.6;

// All clearances, including the cut in the spherical cladding, use
// one orthogonal frame along the north edge of the 211 m tower.
export function infoKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Information Tower', [679, 1766], lots, material);
  const { g, finish } = site;
  const [nw, ne] = site.outline(525374009);
  const bearing = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
  const local = (way: number): Plan => site.outline(way).map(([x,z]) => [
    x * Math.cos(bearing) + z * Math.sin(bearing), z * Math.cos(bearing) - x * Math.sin(bearing),
  ]);
  const paint = (name: string, rgb: number, metal: number, rough: number, light: number) =>
    new Members(g, finish(name, rgb, metal, rough, light));
  const m = {
    panel: new Members(g, exteriorFinish(finish('Aluminium cassettes', 0xd6d9db, .21, .42, .081), 'aluminium')),
    spine: paint('Silver fins', 0xedeff0, .33, .35, .152),
    frame: paint('Anodised edges', 0xa3adb5, .53, .37, .128),
    steel: paint('Stainless rails', 0xb6b7b4, .68, .258, .211),
    seam: paint('Open joints', 0x343f49, .33, .394, .077),
    vents: new Members(g, exteriorFinish(finish('Air intake', 0x667180, .254, .437, .074), 'louvre')),
    blue: new Members(g, curtain(finish('Sky glass', 0x476c86, .37, .173, .001), 'laminate')),
    strip: new Members(g, curtain(finish('Ribbon windows', 0x243947, .284, .213, .001), 'crease')),
    cable: new Members(g, architecturalGlass(finish('Cable wall', 0x87b5b8, .234, .146, .001))),
    clear: new Members(g, regentGlass(finish('Door leaves and guards', 0xa6dae5, .22, .142, .001))),
    stone: new Members(g, exteriorFinish(finish('Forecourt', 0xaaa8a6, .067, .67, .057), 'promenade')),
    floor: new Members(g, exteriorFinish(finish('Pale marble', 0xc4c1b7, .14, .196, .194), 'marble')),
    ink: paint('Basalt inlay', 0x222329, .192, .292, .103),
    white: paint('Gallery lining', 0xf1f0eb, .076, .54, .397),
    shell: paint('Satin sphere', 0xc7cfd4, .249, .46, .545),
    inlay: paint('Mesh reveals', 0x65717b, .19, .42, .171),
    violet: paint('Telecom blue', 0x203985, .203, .225, 1.03),
    cyan: paint('Projection', 0x57c9ee, .096, .247, 1.09),
    teal: paint('Teal enamel', 0x238073, .132, .349, .37),
    yellow: paint('Sulfur enamel', 0xeaca31, .113, .424, .421),
    red: paint('Red enamel', 0xc52a39, .164, .426, .281),
    wood: new Members(g, exteriorFinish(finish('Coffee bar', 0x976442, .067, .491, .214), 'timber')),
    green: new Members(g, bedding(finish('Evergreen', 0x4f793d, .031, .793, .113))),
    lamp: paint('Opal', 0xd6f1ff, .067, .38, 1.83),
    glow: new Members(g, outlineLight(finish('Ice blue lamps', 0x94cdff, .038, .458, 1.611))),
    warm: paint('Downlights', 0xffd598, .046, .407, 2.05),
    beacon: paint('Obstruction lamps', 0xfe3727, .042, .31, 3.46),
  };
  for (const k of [m.spine, m.frame, m.shell, m.inlay, m.green, m.seam, m.steel, m.violet]) {
    k.material.side = THREE.DoubleSide;
  }

  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w,h,d], [x,y,z], mat.material);
  }
  function rect(mat: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w,h,depth], [u,y,d], mat.material);
  }
  function slab(mat: Members, points: Plan, y: number, h: number) {
    g.extrude({ points }, y, h, mat.material);
  }
  function drum(mat: Members, x: number, y: number, z: number, r: number, h: number, n = 12, base = r) {
    g.add(new THREE.CylinderGeometry(r, base, h, n), mat.material, [x,y,z]);
  }
  function oval(mat: Members, x: number, y: number, z: number, rx: number, ry: number, rz: number, n = 9) {
    g.add(new THREE.SphereGeometry(1, n, Math.max(4, Math.ceil(n * .52))).scale(rx,ry,rz), mat.material, [x,y,z]);
  }
  function chair(mat: Members, x: number, y: number, z: number, side: number, r: number) {
    drum(m.seam,x,y+.041,z,r*.884,.079,10);
    drum(m.steel,x,y+.237,z,.044,.422,8);
    oval(m.teal,x,y+.472,z,r*1.041,.076,r,9);
    const point = (i:number,top:number,outer:number): Vec3 => {
      const a = (i-3)*.345, d = r*(.88+.144*outer+.123*top);
      return [x+side*d*Math.cos(a),y+.428+top*(.496+.061*Math.cos(a)),z+d*Math.sin(a)];
    };
    for (let i=0; i<6; i++) {
      const j = side>0 ? i : 6-i, l = j+side;
      for (const s of [0,1]) {
        const a=s ? j : l, b=s ? l : j;
        mat.quad(point(a,0,s),point(a,1,s),point(b,1,s),point(b,0,s));
      }
      mat.quad(point(j,1,0),point(l,1,0),point(l,1,1),point(j,1,1));
      mat.quad(point(j,0,1),point(l,0,1),point(l,0,0),point(j,0,0));
    }
    for (const s of signs) {
      const j = 3+s*side*3, o = s>0 ? 1 : 0;
      mat.quad(point(j,0,1-o),point(j,0,o),point(j,1,o),point(j,1,1-o));
    }
  }
  function window(mat: Members, f: Face, left: number, right: number, lo: number, hi: number,
    depth: number, bays = 1, rows = 1, col = 0, row = 0) {
    mat.quad(f(right,lo,depth), f(right,hi,depth), f(left,hi,depth), f(left,lo,depth),
      col, row, col + bays, row + rows);
  }
  function mark(mat: Members, f: Face, text: string, u: number, y: number, depth: number, w: number, h: number) {
    // Fine applied vinyl legends do not require the backs, bevels and
    // side faces of the larger cast-metal signs. Keep the curved fascia.
    if (h<=.5) {
      const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),2);
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!, extent = bounds.getSize(new THREE.Vector3());
      const p = geo.getAttribute('position'), index = geo.getIndex()!;
      const uv = (i:number): [number,number] => [
        (p.getX(index.getX(i))-bounds.min.x)/extent.x,
        (p.getY(index.getX(i))-bounds.min.y)/extent.y,
      ];
      for (let i=0; i<index.count; i+=3) {
        const [a,b]=uv(i), [c,d]=uv(i+1), [e,j]=uv(i+2);
        if (Math.abs((c-a)*(j-b)-(e-a)*(d-b))*w*h < .00000025) continue;
        mat.triangle(f(u+w*(a-.5),y+h*(b-.5),depth),f(u+w*(c-.5),y+h*(d-.5),depth),
          f(u+w*(e-.5),y+h*(j-.5),depth),a,b,c,d,e,j);
      }
      geo.dispose();
      return;
    }
    wordmark(g, f, font, text, [u,y,depth], w, h, mat.material,
      { depth: Math.min(.15, h * .095), weight: 0, spacing: .055, curveSegments: 2 });
  }
  function rail(path: Vec3[], height = 1.07) {
    const at = ([x,y,z]: Vec3, up: number): Vec3 => [x,y+up,z];
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i];
      m.clear.quad(at(a,.085), at(a,height), at(b,height), at(b,.085));
      m.steel.strut(at(a,.07), at(b,.07), .096, 4, .145);
      m.steel.strut(at(a,height), at(b,height), .063, 6);
      const n = Math.ceil(Math.hypot(a[0]-b[0], a[2]-b[2]) / 1.84);
      for (let j = 0; j < n; j++) {
        const p: Vec3 = [a[0]+(b[0]-a[0])*j/n, a[1]+(b[1]-a[1])*j/n, a[2]+(b[2]-a[2])*j/n];
        m.frame.strut(p,at(p,height),.036);
      }
    }
    const last = path[path.length-1];
    m.frame.strut(last, at(last,height), .036);
  }
  function group() {
    for (const batch of Object.values(m)) batch.flush();
    const result = site.group();
    for (const part of result.children as THREE.Mesh[]) {
      part.geometry.rotateY(-bearing);
      if (part.material === m.cable.material) part.renderOrder = 1;
    }
    return result;
  }
  return { g, m, local, box, rect, slab, drum, oval, chair, window, mark, rail, group };
}

export type Kit = ReturnType<typeof infoKit>;
