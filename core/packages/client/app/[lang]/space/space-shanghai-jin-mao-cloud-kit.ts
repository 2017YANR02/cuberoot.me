import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, front, length, localFace, panel, planPoint, wordmark,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import tower from './space-shanghai-jinmao-tiers.json';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Floor 87 above the existing setback slab. All room frames use metres
// above the common timber finish. The curtain follows the sloping metalwork.
export const tier = tower.tiers.find(t => t.bands.some(b => b.f === 87))!;
export const finish = .038;
export const base = tier.y[0] + finish;
export const height = tier.y[1] - base;
export const tau = Math.PI * 2;
export const tilt = -Math.PI / 120;
export const glazed = [0, 4, 5, 9, 13];
export const mezzanine = 3.006;

export function wing(i: number, radius = 0): Face {
  const a = tilt + i * tau / 4;
  const f = localFace(radius * Math.cos(a), radius * Math.sin(a), a - Math.PI / 2);
  return (x, h, z = 0) => f(x, base + h, z);
}

export function at(f: Face, x: number, z: number, a = 0, elevation = 0): Face {
  const c = Math.cos(a), s = Math.sin(a);
  return (u, h, d = 0) => f(x + u*c - d*s, elevation + h, z + u*s + d*c);
}

export function arc(r: number, n = 56): Plan {
  return Array.from({ length: n }, (_, i) => {
    const a = tilt + tau*i/n;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
}

export function outline(h: number, scale = 1): Plan {
  return tier.base.map((a, j) => {
    const [x,z] = between(a as Point, tier.top[j] as Point, (h + finish) / (height + finish));
    return [x * scale, z * scale];
  });
}

// u is measured in original fin bays and d is roomwards.
export function bay(i: number, h: number) {
  const j = (i + 1) % tier.base.length, cells = tier.cells[i % 14];
  const p = (k: number) => between(tier.base[k] as Point, tier.top[k] as Point, (h + finish) / (height + finish));
  const a = p(i), b = p(j), f = front(b, a), pitch = length(a,b) / cells;
  return { cells, point: (u: number, d = 0) => f((u - cells / 2) * pitch, base + h, d) };
}

type Section = [h: number, radius: number, depth?: number];
export function cloudKit(lots: Lot, material: MaterialFactory, font: Font, outer = false) {
  const site = block(outer ? 'Cloud 9 glazing' : 'Cloud 9 lounge', [218,1796], lots, material);
  const { g, finish: coat } = site;
  const glow = (name: string, color: number, metal: number, roughness: number, light: number) =>
    galleryLight(coat(name, color, metal, roughness, light));
  const m = {
    wood: exteriorFinish(coat('Mahogany',0x65372e,.091,.318,.268),'timber'),
    stone: exteriorFinish(coat('Dark marble',0x323135,.119,.228,.219),'marble'),
    cream: exteriorFinish(coat('Ivory',0xd4b494,.101,.363,.329),'marble'),
    felt: glow('Charcoal wool',0x363845,.056,.825,.171),
    trim: glow('Copper inlay',0xc59257,.498,.268,.295),
    chrome: coat('Polished steel',0xd4d6d3,.74,.176,.166),
    alloy: coat('Satin alloy',0x969da0,.592,.31,.195),
    gunmetal: coat('Oil rubbed bronze',0x413732,.428,.27,.15),
    leather: glow('Espresso leather',0x35242a,.088,.409,.163),
    brandy: glow('Sienna hide',0x97543b,.068,.484,.239),
    cloth: glow('Table linen',0xefe4ce,.036,.721,.363),
    glass: regentGlass(coat('Clear glazing',0x627880,.436,.159,.001)),
    rim: coat('Sea green edges',0x477c74,.228,.261,.17),
    crystal: coat('Stemware',0xb2c6c2,.522,.114,.181),
    shade: glow('Silk shade',0xf3cb94,.049,.59,.782),
    light: glow('Downlights',0xffda9c,.071,.331,1.37),
    amber: glow('Cove light',0xffb861,.166,.33,1.014),
    claret: coat('Cabernet',0x772c33,.181,.164,.218),
    gold: glow('Honey',0xc47b28,.194,.139,.343),
  };
  const batches = new Map<Material, Members>();
  function wire(mat: Material) {
    let batch = batches.get(mat);
    if (!batch) {
      batch = new Members(g,mat);
      batches.set(mat,batch);
    }
    return batch;
  }
  const box = (mat: Material, f: Face, p: Vec3, size: Vec3) => panel(g,f,size,p,mat);
  const beam = (mat: Material, a: Vec3, b: Vec3, w: number, n = 4, d = w) => wire(mat).strut(a,b,w,n,d);
  const slab = (mat: Material, shape: Plan, top: number, depth: number, hole?: Plan) =>
    g.extrude({ points: shape, holes: hole ? [hole] : [] }, base + top - depth, depth, mat);
  const pad = (mat: Material, f: Face, shape: Plan, top: number, depth: number) =>
    g.extrude({ points: shape.map(([x,z]) => planPoint(f,x,z)) }, f(0,top)[1] - depth, depth, mat);
  const label = (f: Face, text: string, p: Vec3, w: number, h: number, mat: Material) =>
    wordmark(g, f, font, text, p, w, h, mat, { depth:.012, weight:0, curveSegments:1 });
  const ring = (mat: Material, r: number, h: number, w: number, d = w) =>
    wire(mat).chain(arc(r).map(([x,z]) => [x, base+h, z]), w, 4, true, d);

  // Stack elliptical sections in one batch. Profile breaks preserve the
  // shoulders of bottles and rounded table edges at close range.
  function turn(mat: Material, f: Face, x: number, z: number, shape: Section[], n = 12, caps = 3) {
    const b = wire(mat), last = shape.length-1;
    const row = (a: number) => shape.map(([y,r,d]) => f(x+r*Math.cos(a),y,z+(d??r)*Math.sin(a)));
    let q = row(0);
    for (let i=1; i<=n; i++) {
      const p = row(tau*i/n);
      for (let j=0; j<last; j++)
        b.quad(q[j],q[j+1],p[j+1],p[j],(i-1)/n,shape[j][0],i/n,shape[j+1][0]);
      if (caps&1) b.triangle(f(x,shape[0][0],z),q[0],p[0]);
      if (caps&2) b.triangle(f(x,shape[last][0],z),p[last],q[last]);
      q = p;
    }
  }
  function spot(f: Face, x: number, z: number, h: number, r = .092) {
    turn(m.gunmetal,f,x,z,[[h-.019,r],[h+.003,r*.89]],8,1);
    turn(m.light,f,x,z,[[h-.026,r*.71],[h-.014,r*.72]],8,1);
  }
  const complete = () => {
    for (const mesh of batches.values()) mesh.flush();
    return site.group();
  };
  return { m, box, wire, beam, slab, pad, label, ring, turn, spot, complete };
}
export type Cloud = ReturnType<typeof cloudKit>;
