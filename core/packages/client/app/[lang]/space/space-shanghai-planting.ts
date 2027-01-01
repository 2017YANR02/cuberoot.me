import * as THREE from 'three';
import { longShoreSeedId } from './space-shanghai-long-shore-survey';
import { westGroveSeedId } from './space-shanghai-west-grove-seeds';
import { shanghaiShape, type ShanghaiPolygon, type CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const LEAF_KEY = 'pudong-branches-v1';

// Seed the complete ordered park list before removing the sites that have
// their own trees. Otherwise trees across Shanghai change scale or rotate.
export function parkSeeds(polygons: ShanghaiPolygon[], limit: number) {
  const seeds: { id: string; index: number; position: Vec3 }[] = [];
  for (const p of polygons) {
    if (seeds.length >= limit) break;
    if (p.kind !== 'green') continue;
    const geometry = new THREE.ShapeGeometry(shanghaiShape(p));
    const vertices = geometry.attributes.position, index = geometry.index!;
    const at = (i: number) => new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i));
    for (let i = 0; i < index.count && seeds.length < limit; i += 3) {
      const a = at(i), b = at(i+1), c = at(i+2);
      if (b.clone().sub(a).cross(c.clone().sub(a)).length() < 50) continue;
      const center = a.add(b).add(c).multiplyScalar(1/3);
      // The southern Houtan strip has individually placed tree crowns.
      // Leave the rest of the same park polygon and its seed order intact.
      const id = p.id==='relation/18069663' && center.x < -3410 && -center.y >= 8150
        ? 'relation/18069663:houtan'
        : westGroveSeedId(longShoreSeedId(p.id, center.x, -center.y), center.x, -center.y);
      seeds.push({id, index:seeds.length, position:[center.x,3,-center.y]});
    }
    geometry.dispose();
  }
  return seeds;
}

function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The Blender scene already packs tree_small_02. The lightweight scene has
// no external texture bundle. Give its cards a single shared cutout instead.
export function branchTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 512;
  const ctx = canvas.getContext('2d')!, random = randomSource(16497);
  const branch = (x: number, y: number, dx: number, dy: number, width: number) => {
    ctx.strokeStyle = '#584f32'; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x+dx, y+dy); ctx.stroke();
  };
  branch(128, 512, -4, -485, 4);
  for (let i = 0; i < 31; i++) {
    const y = 461 - i * 13.15, x = 124 + y / 128;
    const dx = (i % 2 ? -1 : 1) * (61 + random() * 40) * Math.min(1, y / 122);
    const dy = -Math.min(y - 18, 54 + random() * 43);
    branch(x,y,dx,dy,1.95);
    for (let k = 0; k < 13; k++) {
      const t = (k + 1) / 13;
      const a = Math.atan2(dy,dx) + (k % 2 ? .88 : -.88) + random() * .29;
      const length = 17 + random() * 18;
      ctx.fillStyle = ['#4b762d','#578739','#769746','#395e2a','#6c8c3b'][Math.floor(random()*5)];
      ctx.beginPath();
      ctx.ellipse(x + t * dx + .48 * length * Math.cos(a), y + t * dy + .48 * length * Math.sin(a),
        .57 * length, .21 * length, a, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.repeat.x = 1 / .445;
  texture.anisotropy = 4;
  return texture;
}

export function plantMaterial(m: THREE.Material) {
  m.userData.spaceShaderKey = LEAF_KEY;
  m.side = THREE.DoubleSide; m.alphaTest = .43;
  m.alphaToCoverage = true;
  return m;
}

/**
 * Add a sparse understory beneath surveyed crown rows.
 *
 * The large Pudong river parks are represented by measured crowns and paths,
 * while their low planting was previously left as bare ground. Keep this
 * layer deliberately small and deterministic so it adds depth without
 * swallowing a walking line. The role cycle gives each park a restrained
 * spring, summer and autumn mix using the existing civic finish palette.
 */
export function crownUnderstory(
  g: CityGeometry,
  crowns: readonly (readonly [number, number, number, number, number, number, number, number, number, number?])[],
  surface: (role: string) => THREE.Material,
  salt = 0,
) {
  const roles = ['low-shrub', 'boxwood', 'golden-boxwood', 'pink-begonia', 'orange-begonia'];
  crowns.forEach((row, index) => {
    // One bed for every third crown leaves clear gaps between the planting
    // islands and avoids creating a continuous hedge along the promenade.
    if ((index + salt) % 3 !== 1) return;
    const [x, y, z, clear, height, rx, rz, yaw] = row;
    const radial = Math.max(.36, Math.min(.78, Math.min(rx, rz) * .22));
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const side = ((index + salt) & 1) ? 1 : -1;
    const px = x + c * radial * .58 - s * radial * side;
    const pz = z + s * radial * .58 + c * radial * side;
    const size = Math.max(.24, Math.min(.52, radial * (.58 + (index % 4) * .07)));
    const geo = new THREE.IcosahedronGeometry(size, 1);
    geo.scale(1.15, .46 + (index % 3) * .07, .9);
    geo.rotateY(yaw + index * .37);
    const role = roles[(index + salt + Math.round(height + clear)) % roles.length];
    g.add(geo, surface(role), [px, y + .12, pz]);
  });
}

// The embedded tree atlas was photographed in shade. Recover a little
// light through the blades on the reverse side of the double-sided cards.
// Scope the response to the Pudong trees, preserving all older plantings.
export function packedFoliage(m: THREE.Material) {
  // The convention centre and museum park both use a light base
  // under leaf cutouts. Sample the leaf colour for night lighting too.
  const mappedWash = /\/authored\/pudong\/(?:northGrove|mamPark)\//.test(m.userData.spaceMaterialId ?? '');
  m.alphaToCoverage = true;
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    const off = { value: 0 };
    shader.uniforms.branchWash = mappedWash ? shader.uniforms.cityIllumination : off;
    if (mappedWash) shader.uniforms.cityIllumination = off;
    shader.fragmentShader = 'uniform float branchWash;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 branchBase=diffuseColor.rgb;
      diffuseColor.rgb=clamp(branchBase*vec3(5.15,5.32,3.15),0.,.56);
    `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.29-.27*cityNight+branchWash*cityNight);
    `);
  };
  m.customProgramCacheKey = () => LEAF_KEY;
}

// Build a tapering scaffold with discrete branch clusters. Normals follow
// the crown, avoiding a checkerboard of backlit rectangular cards.
export function tree(g: CityGeometry, at: Vec3, h: number, radius: number, bark: THREE.Material, leaves: THREE.Material) {
  const [x,y,z] = at;
  const random = randomSource(Math.round(x*109 + z*283 + 912));
  const fork = new THREE.Vector3(x, y+h*.33, z);
  g.add(new THREE.CylinderGeometry(.012*h,.023*h,.48*h,8), bark, [x,y+h*.24,z]);
  const pos: number[] = [], normals: number[] = [], uv: number[] = [];
  for (let j = 0; j < 9; j++) {
    const angle = j * 2.4 + random() * .3, d = radius * (.72 - .068 * j);
    const end = new THREE.Vector3(x + Math.cos(angle) * d, y + h * (.46 + .045*j), z + Math.sin(angle) * d);
    const elbow = fork.clone().lerp(end,.56);
    elbow.y += h * .065;
    g.beam(fork.toArray(), elbow.toArray(), h * .018, bark, h * .018, true);
    g.beam(elbow.toArray(), end.toArray(), h * .01, bark);
    for (let k = 0; k < 15; k++) {
      const t = k * 2.4 + j, rise = (k + random()) / 15;
      const direction = new THREE.Vector3(Math.cos(t), rise * 1.98 - .75, Math.sin(t)).normalize();
      const centre = end.clone().addScaledVector(direction, radius * (.21 + random()*.32));
      const axis = direction.clone().add(new THREE.Vector3(0,.33,0)).normalize();
      const cross = new THREE.Vector3(-Math.sin(t), (random()-.5)*.7, Math.cos(t)).normalize();
      const half = (.39 + random() * .17) * radius;
      const normal = centre.clone().sub(new THREE.Vector3(x,y+.52*h,z)).normalize();
      for (const [i,l] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]) {
        const p = centre.clone().addScaledVector(axis,half*l).addScaledVector(cross,.448*half*i);
        pos.push(p.x,p.y,p.z);
        normals.push(normal.x,normal.y,normal.z);
        uv.push(i < 0 ? .002 : .445, l < 0 ? .995 : .005);
      }
    }
  }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  crown.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.add(crown, leaves);
}
