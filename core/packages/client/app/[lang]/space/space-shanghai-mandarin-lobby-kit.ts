import * as THREE from 'three';
import { charteredHallFinish, type HallSurface } from './space-bund-chartered-hall-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { localFace, type Face, type Plan, type Point, type block } from './space-shanghai-block';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Paint = THREE.Material;
export const floorY = .28;
export const tau = Math.PI * 2;
export const sides = [-1, 1] as const;

export function lobbyStudio(site: ReturnType<typeof block>, base: Plan) {
  const { g, finish } = site;
  const coat = (role: Parameters<typeof regentFinish>[1], name: string, color: number,
    light = .45, rough = .58, metal = .03) => regentFinish(finish(name, color, metal, rough, light), role);
  const stone = (role: HallSurface, name: string, color: number, rough: number, metal = .04) =>
    charteredHallFinish(finish(name, color, metal, rough, .064), role);
  const m = {
    vision: regentGlass(finish('low iron glass', 0xc2dad6, .16, .12, .001)),
    court: architecturalGlass(finish('courtyard glazing', 0x91aeb6, .33, .19, .001)),
    chalk: coat('solid', 'plaster soffits', 0xf1eadf, .61, .77),
    limestone: coat('solid', 'honed limestone', 0xbeb1a1, .48, .53),
    ivory: stone('marble', 'ivory marble', 0xfff4e7, .26),
    pewter: stone('marble', 'polished greige marble', 0x807974, .16, .16),
    slate: coat('soot', 'river stone', 0x393739, .31, .27),
    ebon: coat('solid', 'lacquered ash', 0x282122, .27, .32),
    bronze: coat('metal', 'patinated bronze', 0x775239, .43, .32, .5),
    brass: coat('metal', 'champagne brass', 0xe6b778, .55, .225, .57),
    nickel: coat('metal', 'satin nickel', 0xa6a3a0, .48, .34, .52),
    crystal: coat('crystal', 'faceted crystal', 0xcad8d9, .53, .18, .45),
    amber: coat('shade', 'silk lampshades', 0xffcc88, .81, .42),
    glow: coat('wick', 'porcelain light', 0xffe0b3, 1.13, .31),
    oak: coat('oak', 'teak floor', 0x926045, .48, .44),
    rosewood: coat('walnut', 'rosewood', 0x6a3b2a, .41, .37),
    burl: coat('walnut', 'burr veneer', 0xb27044, .48, .41),
    rug: coat('rings', 'wool carpet', 0xa58d73, .47, .92),
    linen: coat('cloth', 'oatmeal linen', 0xe2c7a6, .49, .85),
    indigo: coat('velvet', 'petrol velvet', 0x336266, .49, .85),
    russet: coat('velvet', 'tangerine velvet', 0xd67039, .54, .82),
    ruby: coat('solid', 'peonies', 0xbd3145, .54, .72),
    green: coat('solid', 'camellia foliage', 0x406046, .37),
    fern: stone('mosaic', 'olive tesserae', 0x839835, .27, .19),
    ochre: stone('smalti', 'gilded tesserae', 0xf0a522, .23, .24),
    citrine: stone('mosaic', 'citron tesserae', 0xffee95, .25, .18),
    umber: coat('solid', 'terracotta tesserae', 0xbb4922, .66, .24, .17),
    mint: coat('solid', 'celadon tesserae', 0x96c4aa, .71, .27, .14),
  };

  const batches = new Map<Paint, Members>();
  function batch(mat: Paint) {
    let b = batches.get(mat);
    if (!b) { b = new Members(g, mat); batches.set(mat, b); }
    return b;
  }

  // Look into the hotel from the south vestibule. Station increases towards
  // the far end of the gallery, positive cross lies on the court side.
  const [ox, oz] = base[48];
  const axis = Math.atan2(base[41][1] - oz, base[41][0] - ox);
  const path = localFace(ox, oz, axis);
  const c = Math.cos(axis), s = Math.sin(axis);
  const plan = ([x, z]: Point): Point => [(x-ox)*c + (z-oz)*s, (x-ox)*s - (z-oz)*c];
  const point = (cross: number, y: number, station: number) => path(cross, y + floorY, -station);

  // Keep every fixture in an orthonormal local frame, +Z towards its user.
  // Only the merged materials are added to the authoring group.
  function at(face: Face) {
    const origin = face(0, floorY), next = face(1, floorY);
    const yaw = Math.atan2(next[2]-origin[2], next[0]-origin[0]);
    const p = (x: number, y: number, z = 0) => face(x, y + floorY, z);
    function offset(x: number, z: number, turn = 0) {
      const [a,, b] = p(x, 0, z);
      return at(localFace(a, b, yaw + turn));
    }
    function add(mat: Paint, geo: THREE.BufferGeometry, x: number, y: number, z: number) {
      g.add(geo.rotateY(-yaw), mat, p(x, y, z));
    }
    function box(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
      add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
    }
    function disc(mat: Paint, x: number, y: number, z: number, radius: number, height: number,
      top = radius, count = 12, aspect = 1) {
      const geo = new THREE.CylinderGeometry(top, radius, height, count);
      if (aspect !== 1) geo.scale(1, 1, aspect);
      add(mat, geo, x, y, z);
    }
    // A single turned body has no interior caps between adjoining profiles.
    function turned(mat: Paint, profile: Point[], segments = 12, ratio = 1) {
      const shape = profile.map(([r,h])=>new THREE.Vector2(r,h));
      add(mat, new THREE.LatheGeometry(shape,segments).scale(1,1,ratio), 0,0,0);
      for (const side of sides) {
        const [r,h] = profile[side===1 ? profile.length-1 : 0];
        const cap = new THREE.CircleGeometry(r,segments).rotateX(-side*Math.PI/2).rotateY(Math.PI/2);
        add(mat,cap.scale(1,1,ratio),0,h,0);
      }
    }
    function rod(mat: Paint, a: Vec3, b: Vec3, w: number, n = 4, depth = w) {
      batch(mat).strut(p(...a), p(...b), w, n, depth);
    }
    function pane(mat: Paint, x0: number, x1: number, y0: number, y1: number, z: number) {
      batch(mat).quad(p(x0, y0, z), p(x1, y0, z), p(x1, y1, z), p(x0, y1, z));
    }
    return { p, add, offset, box, disc, turned, rod, pane };
  }
  const frame = (cross: number, station: number, turn = 0) => {
    const [x,, z] = point(cross, 0, station);
    return at(localFace(x, z, axis + turn));
  };

  // Regent interior finishes read ambient occlusion and lamp return from UV.
  // Author small pools of light in metre coordinates, avoiding a runtime
  // lamp for every crystal, display case and table lamp in this 54 m hall.
  const lights: Vec3[] = [];
  const lamp = (p: Vec3) => lights.push(p);
  const contacts: { x:number; z:number; dx:number; dz:number; a:number; b:number }[] = [];
  function contact(f: ReturnType<typeof frame>, w: number, d: number) {
    const [x,,z] = f.p(0,0), edge = f.p(1,0);
    contacts.push({ x,z,dx:edge[0]-x,dz:edge[2]-z,a:w/2,b:d/2 });
  }
  function finishGroup() {
    for (const b of batches.values()) b.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, Paint>[]) {
      if (mesh.material === m.vision || mesh.material === m.court) continue;
      const { position, normal, uv } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        const facing = normal.getY(i);
        const [u, d] = plan([x, z]);
        const low = Math.max(0, 1 - Math.abs(y-floorY) / .54);
        const gallery = d > 4 && d < 35 && u > 0 && u < 9;
        const pool = gallery ? Math.max(0, 1 - .042*(u-4.57)**2 - .094*((d+.38)%5.45-2.725)**2) : 0;
        let bounce = .014 + .132 * pool + .058 * Math.max(0, -facing);
        let ambient = .939 - .273*low*(1-Math.abs(facing)) - .19*Math.max(0, -facing);
        if (low>.8 && facing>.9) {
          let shadow = 0;
          for (const q of contacts) {
            const dx = x-q.x, dz = z-q.z;
            const a = Math.max(0,Math.abs(dx*q.dx+dz*q.dz)-q.a);
            const b = Math.max(0,Math.abs(dz*q.dx-dx*q.dz)-q.b);
            shadow = Math.max(shadow, 1 / (1 + (a*a+b*b)*11.2));
          }
          ambient *= 1-.65*shadow;
          bounce *= 1-.58*shadow;
        }
        for (const source of lights) {
          const dx = source[0]-x, dz = source[2]-z;
          if (Math.abs(dx) > 2 || Math.abs(dz) > 2) continue;
          const dy = source[1]-y, r2 = dx*dx+dy*dy+dz*dz;
          if (r2 > 4) continue;
          const dot = dx*normal.getX(i) + dy*facing + dz*normal.getZ(i);
          if (dot > 0) bounce += .108*dot*(1-r2*.25)/(.099+r2);
        }
        // The tesserae have their own individually authored glints.
        if (uv.getY(i) < 0 && uv.getX(i) > 0 && uv.getX(i) <= 1 && uv.getY(i) >= -.5) {
          uv.setY(i, -uv.getY(i));
        } else uv.setXY(i, ambient, Math.min(.58, bounce));
      }
    }
    return group;
  }
  return { g, m, batch, point, frame, at, plan, lamp, contact, finishGroup };
}

export type Lobby = ReturnType<typeof lobbyStudio>;
export type Fixture = ReturnType<Lobby['frame']>;
