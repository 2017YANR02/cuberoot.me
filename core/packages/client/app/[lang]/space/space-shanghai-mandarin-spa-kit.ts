import * as T from 'three';
import type { Vec3 } from './space-state';
import type { block } from './space-shanghai-block';
import { studio, both, pi } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';

export const floor = .18;
export function spaStudio(site: ReturnType<typeof block>) {
  const k = studio(site);
  const coat = (role: Parameters<typeof regentFinish>[1], name: string, color: number,
    light = .37, rough = .49, metal = 0) => regentFinish(site.finish(name, color, metal, rough, light), role);
  const m = {
    plaster: k.m.plaster, glass: k.m.glass, glow: k.m.glow, wick: k.m.wick,
    linen: k.m.linen, pearl: k.m.satin, nickel: k.m.silver, bronze: k.m.bronze,
    dark: k.m.piano, frost: k.m.frost,
    oak: coat('walnut', 'Pale oak', 0xb9916e, .36, .54),
    walnut: coat('walnut', 'Oiled walnut', 0x85452b, .38, .38),
    smoke: coat('walnut', 'Smoked joinery', 0x452719, .35, .39),
    stone: coat('calacatta', 'Sandstone', 0xcead8d, .39, .42),
    grey: coat('calacatta', 'Grey marble', 0xa39b94, .36, .3),
    vein: coat('rose', 'Brown marble', 0x78563f, .4, .38),
    gilt: coat('metal', 'Polished copper', 0xc78751, .44, .22, .69),
    runner: coat('linen', 'Silk damask', 0xc69e63, .4, .56),
    cloth: coat('velvet', 'Cocoa damask', 0x65363a, .35, .73),
    motif: coat('cloth', 'Brocade motifs', 0xb5756a, .34, .65),
    mosaic: coat('mosaic', 'Spa mosaic', 0xceb184, .38, .31),
    water: coat('solid', 'Water under glass', 0xb8cbba, .45, .22, .17),
    leaf: coat('solid', 'Bamboo shade', 0x446138, .44, .69),
    bud: coat('solid', 'Bamboo light', 0x919943, .43, .64),
    stoneware: coat('solid', 'Blue river stone', 0x435057, .38, .46),
  };
  m.leaf.side = T.DoubleSide;
  m.bud.side = T.DoubleSide;
  // Large planes carry contact shading. A small shelf or a screen rail needs
  // only the two triangles per face, even if it runs across an entire bay.
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number,
    edge = 0, tilt = 0, roll = 0) {
    if (edge > 0 || tilt || roll) return k.box(mat, x, y, z, w, h, d, edge, tilt, roll);
    const pitch = Math.max(w, h, d) > 6 ? .84 : .64;
    const grid = (a: number, b: number, c: number) => Math.max(b, c) < .29 ? 1 : Math.ceil(a / pitch);
    k.add(mat, new T.BoxGeometry(w, h, d, grid(w,h,d), grid(h,w,d), grid(d,h,w)), x, y, z);
  }
  function patch(mat: T.Material, nx: number, ny: number, at: (u:number, v:number) => Vec3, flip = false) {
    const p: number[] = [], indices: number[] = [], uv: number[] = [];
    for (let j = 0; j <= ny; ++j) for (let i = 0; i <= nx; ++i) {
      p.push(...at(i/nx, j/ny));
      uv.push(i/nx, j/ny);
      if (i === nx || j === ny) continue;
      const a = j*(nx+1)+i, b = a+nx+1;
      if (flip) indices.push(a,b,a+1, a+1,b,b+1);
      else indices.push(a,a+1,b, a+1,b+1,b);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    k.add(mat,geo);
  }
  function plane(mat: T.Material, x0: number, z0: number, x1: number, z1: number, y: number, up = true, pitch = .42) {
    patch(mat, Math.ceil((x1-x0)/pitch), Math.ceil((z1-z0)/pitch),
      (u,v) => [x0+(x1-x0)*u,y,z0+(z1-z0)*v], up);
  }
  function spot(x: number, y: number, z: number, r = .061) {
    k.add(m.bronze,new T.RingGeometry(.635*r,r,10).rotateX(pi/2),x,y-.009,z);
    k.add(m.glow,new T.CircleGeometry(.64*r,10).rotateX(pi/2),x,y-.007,z);
  }
  function candle(x: number, y: number, z: number, r = .041) {
    const h = 2.52*r;
    k.add(m.gilt,new T.CylinderGeometry(.94*r,r,.16*h,9,1,true),x,y+.08*h,z);
    k.add(m.glow,new T.CylinderGeometry(r,.94*r,.802*h,9,1,true),x,y+.56*h,z);
    k.add(m.bronze,new T.RingGeometry(.592*r,r,9).rotateX(-pi/2),x,y+.961*h,z);
    k.add(m.wick,new T.CircleGeometry(.612*r,9).rotateX(-pi/2),x,y+.956*h,z);
  }
  // Local X runs across the door. Positive Z is the face seen by a guest.
  function frame(w: number, h: number, high: number, shut = false) {
    for (const s of both) {
      box(m.smoke,s*(w/2+.044),h/2,0,.088,h,.215);
      box(m.gilt,s*(w/2+.017),h/2,.11,.012,h,.012);
      if (shut) {
        box(m.walnut,s*w/4,h/2,0,w/2-.008,h-.01,.105);
        box(m.gilt,s*.076,1.08,.101,.025,.54,.036);
        for (const y of [.836,1.32]) box(m.bronze,s*.076,y,.069,.02,.022,.057);
      }
    }
    box(m.smoke,0,h+.045,0,w+.18,.09,.214);
    box(m.gilt,0,h+.025,.112,w,.014,.014);
    if (high>h+.1) box(m.walnut,0,(high+h+.09)/2,0,w+.174,high-h-.09,.14);
  }
  return { ...k, m, box, patch, plane, spot, candle, frame };
}
export type Spa = ReturnType<typeof spaStudio>;

// Narrow open-backed wood seats with a rolled bolster at either end.
export function seat(k: Spa, w: number, cushions = false) {
  const { m, box } = k;
  box(m.smoke,0,.19,0,w-.05,.13,.622,.03);
  box(m.linen,0,.321,0,w-.058,.139,.609,.063);
  for (const s of both) {
    const x = s*(w*.5-.083);
    k.patch(m.walnut,8,3,(u,v) => [x+s*(.052*Math.sin(u*pi)+.044*u),.17+.32*u,(v-.5)*.65],s>0);
    box(m.walnut,x,.176,0,.074,.352,.603,.022);
    const bolster = new T.CylinderGeometry(.108,.108,.59,14).rotateX(pi/2);
    k.add(m.runner,bolster,x-s*.087,.49,0);
    for (const end of both) k.ring(m.linen,x-s*.087,.49,.284*end,.104,.006,.104,true,14);
    if (cushions) {
      k.place(.292*s,0,-.174,s*.12,() => {
        k.box(s<0?m.motif:m.runner,0,.591,0,.421,.434,.171,.077,-.151,.092*s);
        k.box(m.linen,s*.334,.555,-.035,.32,.352,.16,.069,-.35,-.24*s);
      });
    }
  }
}
