import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, localFace, planPoint, wordmark, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { regentGlass } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { plantMaterial } from './space-shanghai-planting';
import { regentFinish } from './space-bund-regent-interiors-finish';

// +Z faces Lujiazui Ring Road. +X follows it from Yincheng Middle Road
// towards the plant court. The three parts of relation/12981307 share
// one ID, so the last polygon in a Lot map cannot give the tower plan.
export const ground = .21;
export const heading = Math.atan2(1, .65);
export const floor = (n: number) => ground + 11.96 + (n - 3) * 3.88;
export const meeting = floor(44);
export const signs = [-1, 1] as const;
export const halfTurn = Math.PI;
export const quarter = halfTurn / 2;
export type Paint = THREE.Material;

export function studio(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Hang Seng Bank Tower', [374.1, 1245.75], lots, material);
  const granite = (role: string, tint: number, glow: number) =>
    exteriorFinish(finish(role, tint, .09, .55, glow), 'cladding');
  const inside = (name: string, color: number, light: number, role: Parameters<typeof regentFinish>[1] = 'solid',
    roughness = .56, metal = .07) => regentFinish(finish(name, color, metal, roughness, light), role);
  const m = {
    stone: granite('pale rose precast granite', 0xe0cdc0, .087),
    crown: granite('light washed gables', 0xe5d2c3, .496),
    reveal: finish('granite reveals', 0xa8958a, .12, .6, .048),
    coping: finish('pale stone caps', 0xede1d1, .125, .447, .166),
    blue: curtain(finish('recessed office lights', 0x465d6a, .396, .212, .001), 'crease'),
    spine: curtain(finish('blue grey glazed spines', 0x536a7b, .483, .168, .001), 'laminate'),
    shop: curtain(finish('retail windows', 0x62777b, .342, .216, .001), 'entrance'),
    glass: regentGlass(finish('low iron doors and room glass', 0xa7c2c4, .23, .142, .001)),
    grille: exteriorFinish(finish('plant screens', 0x666763, .352, .541, .085), 'louvre'),
    slab: finish('weathered roof slabs', 0x928b81, .11, .792, .045),
    frame: finish('charcoal anodised aluminium', 0x313b41, .508, .352, .102),
    metal: finish('brushed steel', 0xc2c4c1, .521, .293, .24),
    ink: finish('enamel lettering', 0x19191e, .251, .344, .119),
    red: finish('vermilion medallions', 0xc62632, .153, .297, 1.21),
    white: finish('ivory sign enamel', 0xfff6e3, .152, .38, 1.08),
    light: inside('linear opal lights', 0xffecd2, 1.42, 'wick'),
    line: finish('champagne edge light', 0xffce87, .133, .39, 1.98),
    marble: inside('polished marble', 0xe2dcd2, .653, 'calacatta', .269),
    plaster: inside('warm white lacquer', 0xf5f2ea, .686),
    clay: inside('honed columns', 0xe0cec1, .571),
    limestone: inside('honed limestone', 0xcac5ba, .528, 'solid', .335, .136),
    oak: inside('quarter cut oak', 0x986442, .516, 'walnut', .426),
    wool: inside('charcoal wool carpet', 0x504f54, .413, 'cloth', .89),
    fabric: inside('lagoon upholstery', 0x7daec6, .558, 'cloth', .772),
    green: inside('jade green lacquer', 0x226554, .45, 'solid', .442),
    foliage: plantMaterial(finish('broadleaf canopy', 0xffffff, 0, .753, .046)),
    paving: exteriorFinish(finish('plaza terrazzo', 0xcbc5bc, .119, .567, .13), 'promenade'),
    inlay: finish('verde inlays', 0x566466, .213, .383, .239),
  };
  const batches = new Map<Paint, Members>();
  function batch(mat: Paint) {
    let b = batches.get(mat);
    if (!b) { b = new Members(g, mat); batches.set(mat, b); }
    return b;
  }
  const point = localFace(0, 0, heading);
  const plan = (xz: Plan): Plan => xz.map(([x,z]) => planPoint(point,x,z));
  function slab(mat: Paint, xz: Plan, y: number, h: number, holes: Plan[] = []) {
    g.extrude({ points: plan(xz), holes: holes.map(plan) }, y, h, mat);
  }

  function at(f: Face) {
    const a = f(0,0), b = f(1,0);
    const yaw = Math.atan2(b[2]-a[2], b[0]-a[0]);
    function sub(x: number, z: number, angle = 0) {
      const [u,,v] = f(x,0,z);
      return at(localFace(u, v, yaw+angle));
    }
    function add(mat: Paint, geometry: THREE.BufferGeometry, x: number, y: number, z: number) {
      g.add(geometry.rotateY(-yaw), mat, f(x,y,z));
    }
    function box(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
      add(mat, new THREE.BoxGeometry(w,h,d), x,y,z);
    }
    function drum(mat: Paint, x: number, y: number, z: number, radius: number, height: number, top = radius, edges = 12) {
      add(mat, new THREE.CylinderGeometry(top, radius, height, edges), x,y,z);
    }
    function bar(mat: Paint, a: Vec3, b: Vec3, width: number, edges = 4, depth = width) {
      batch(mat).strut(f(...a), f(...b), width, edges, depth);
    }
    function quad(mat: Paint, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      batch(mat).quad(f(...a),f(...b),f(...c),f(...d));
    }
    function face(mat: Paint, l: number, r: number, low: number, high: number, z: number,
      u = 0, v = 0, across = 1, rows = 1) {
      batch(mat).quad(f(r,low,z),f(r,high,z),f(l,high,z),f(l,low,z),u+across,v,u,v+rows);
    }
    function cushion(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number, r: number, tilt = 0) {
      const outline = new THREE.Shape();
      const a=w*.5, b=d*.5;
      outline.moveTo(-a+r,-b); outline.lineTo(a-r,-b);
      outline.quadraticCurveTo(a,-b,a,-b+r); outline.lineTo(a,b-r);
      outline.quadraticCurveTo(a,b,a-r,b); outline.lineTo(-a+r,b);
      outline.quadraticCurveTo(-a,b,-a,b-r); outline.lineTo(-a,-b+r);
      outline.quadraticCurveTo(-a,-b,-a+r,-b);
      const geom = new THREE.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:2})
        .translate(0,0,-h/2).rotateX(-quarter+tilt);
      add(mat,geom,x,y,z);
    }
    function title(mat: Paint, text: string, x: number, y: number, z: number, w: number, h: number, depth = .04) {
      wordmark(g, f, font, text, [x,y,z], w,h, mat, { depth, weight: 0, curveSegments: 1, spacing: .047 });
    }
    // The red roundel on the gable and on the freestanding entrance pylon
    // has an open white gate, central tower and paired ladder openings.
    function badge(x: number, y: number, z: number, r: number) {
      const d = r*.062;
      add(m.red,new THREE.CylinderGeometry(r,r,d,32).rotateX(quarter),x,y,z);
      add(m.white,new THREE.RingGeometry(.898*r,.93*r,32),x,y,z+d*.55);
      const stick = (a: number, b: number, c: number, e: number, w: number) =>
        bar(m.white,[x+a*r,y+b*r,z+d*.63],[x+c*r,y+e*r,z+d*.63],d*.59,4,r*w);
      for (const s of signs) {
        stick(s*.448,-.52,s*.32,.38,.078);
        stick(s*.22,-.22,s*.245,.374,.069);
        stick(s*.344,.365,s*.165,.365,.081);
        for (const h of [-.161,.006,.184]) stick(s*.229,h,s*(.35-.1*h),h,.052);
        stick(s*.081,-.29,s*.081,.544,.084);
        stick(s*.096,-.255,s*.322,-.436,.068);
      }
      stick(-.15,.491,.15,.491,.089);
      stick(0,-.444,0,.71,.065);
    }
    return { f, sub, add, box, drum, bar, quad, face, title, badge, cushion };
  }
  const root = at(point);
  // A single cap would interpolate the shadows from its outer corners.
  // Subdivide the upper surface only. All the tiles share one draw call.
  function floorFinish(mat: Paint, outline: Plan, bottom: number, y: number,
    strips: [number,number,number,number][], pitch: number) {
    wall(g,plan(outline),bottom,y,mat);
    // Reuse the exact edge coordinates across the stepped plan. A new
    // grid for each strip would leave T junctions in the carpet.
    const bounds=[...new Set(strips.flatMap(([l,r])=>[l,r]))].sort((a,b)=>a-b);
    const nodes=[bounds[0]];
    for(let i=1;i<bounds.length;i++) {
      const a=bounds[i-1],b=bounds[i],n=Math.ceil((b-a)/pitch);
      for(let j=1;j<n;j++)nodes.push(a+(b-a)*j/n);
      nodes.push(b);
    }
    for (const [l,r,near,far] of strips) {
      root.quad(mat,[l,bottom,near],[r,bottom,near],[r,bottom,far],[l,bottom,far]);
      const nz = Math.ceil((far-near)/pitch);
      for (let i=1;i<nodes.length;i++) {
        const a=nodes[i-1], b=nodes[i];
        if(a<l || b>r) continue;
        for (let j=0;j<nz;j++) {
          const c=near+(far-near)*j/nz, d=near+(far-near)*(j+1)/nz;
          root.quad(mat,[a,y,d],[b,y,d],[b,y,c],[a,y,c]);
        }
      }
    }
  }
  // Regent lighting stores occlusion and warm bounce in UV. Set them only
  // on interior finishes. Office glazing keeps its own floor/bay UVs.
  const contacts: [number,number,number,number,number][] = [];
  function shadow(x: number, z: number, w: number, d: number, y: number) {
    contacts.push([x,z,w*.5,d*.5,y]);
  }
  function done() {
    for (const part of batches.values()) part.flush();
    const result = group();
    const c = Math.cos(heading), s = Math.sin(heading);
    for (const child of result.children as THREE.Mesh<THREE.BufferGeometry,Paint>[]) {
      if (child.material === m.light || child.material === m.line) child.castShadow = false;
      if (child.material === m.glass || !child.material.userData.spaceShaderKey?.startsWith('bund-regent-')) continue;
      const {position,normal,uv} = child.geometry.attributes;
      for(let i=0;i<position.count;i++){
        const a = position.getX(i), b = position.getZ(i), x = c*a+s*b, z = c*b-s*a;
        const h = position.getY(i), base = h > 110 ? meeting : ground;
        const ny = normal.getY(i), y = h-base;
        const wash = Math.max(0,1-y/.65);
        let ambient = .96 - .23*wash*(1-Math.abs(ny)) - .105*Math.max(0,-ny);
        let bounce = .037 + (h>110 ? .127 : .042)*Math.max(0,-ny);
        if(h>110 && y>.066) bounce+=.057*(1-.73*Math.max(0,ny));
        if (ny>.85 && Math.abs(y)<.075) {
          let shade = 0;
          for (const [u,v,w,d,t] of contacts) {
            if (Math.abs(t-base)>.1) continue;
            const a = Math.max(0,Math.abs(x-u)-w), b = Math.max(0,Math.abs(z-v)-d);
            shade = Math.max(shade, 1/(1+10*(a*a+b*b)));
          }
          const daylight = h>110 ? Math.max(-x,z)-16 : z-24;
          ambient *= 1-.57*shade;
          bounce = (.044+.092*Math.max(0,Math.min(1,daylight/5)))*(1-.94*shade);
        }
        uv.setXY(i,ambient,bounce);
      }
    }
    return result;
  }
  return { g,m,root,at,plan,slab,batch,shadow,floorFinish,done };
}

export type Studio = ReturnType<typeof studio>;
export type Frame = Studio['root'];
