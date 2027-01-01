import type { BufferGeometry, MeshStandardMaterial } from 'three';
import { mapBankWalls } from './space-shanghai-bank-walls';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Plan = ShanghaiPolygon & { use?: string };

// Only ordinary OSM shells use this UV layout. Their old U is either zero
// (Footprints) or world X (the Blender export, at most +2465 m). Reserve
// 1024 m per finish, well beyond the width of the largest local footprint.
const firstBand = 8;
const bandWidth = 1024;

// Index once while loading the city. The seed from Footprints.add is not
// unique, so also check grade, height and a measured vertex of the ring.
export function districtRoofMapper(polygons: readonly Plan[],
  finishWalls?: (geometry: BufferGeometry, plan: Plan, start: number, end: number) => boolean) {
  const plans: Plan[][] = [];
  for (const p of polygons) {
    if (p.kind !== 'building' || !p.id) continue;
    let seed = 0;
    for (const c of p.id) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
    (plans[seed] ??= []).push(p);
  }
  return (geometry: BufferGeometry) => {
    const data = geometry.getAttribute('buildingData');
    if (!data) return;
    const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), n = geometry.getAttribute('normal');
    if (!pos || !uv || !n) return;
    let moved = false, streetFinish = false;
    for (let start = 0, end; start < data.count; start = end) {
      const seed = data.getX(start), height = data.getY(start), base = data.getZ(start);
      end = start + 1;
      while (end < data.count && data.getX(end) === seed && data.getY(end) === height && data.getZ(end) === base) end++;
      const x = pos.getX(start), z = pos.getZ(start);
      const atStart = ([a, b]: [number, number]) => Math.abs(x-a) < .03 && Math.abs(z-b) < .03;
      const plan = plans[seed]?.find(p => Math.abs(p.height! - .65 - base - height) < .03
        && Math.abs(p.minHeight! - .65 - base) < .03
        && (p.points.some(atStart) || p.holes?.some(h => h.some(atStart))));
      if (!plan) continue;
      if (Math.abs(base+.65)<.01) {
        if (finishWalls?.(geometry,plan,start,end)) {
          moved = true;
          streetFinish = true;
        } else if (mapBankWalls(geometry,plan,start,end,plans[seed])) {
          moved = true;
        }
      }

      // The longest mapped edge gives the frame. Reject curves and irregular
      // plans without a dominant pair of axes rather than guessing a heading.
      const ring = plan.points;
      let dx = 0, dz = 0, longest = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i+1) % ring.length];
        const u = b[0]-a[0], v = b[1]-a[1], d = u*u + v*v;
        if (d > longest) { dx = u; dz = v; longest = d; }
      }
      if (longest < 4) continue;
      const scale = 1 / Math.sqrt(longest);
      dx *= scale; dz *= scale;
      let left = Infinity, right = -Infinity, front = Infinity, back = -Infinity;
      let length = 0, aligned = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i+1) % ring.length];
        const u = a[0]*dx + a[1]*dz, v = a[1]*dx - a[0]*dz;
        left = Math.min(left,u); right = Math.max(right,u);
        front = Math.min(front,v); back = Math.max(back,v);
        const du = Math.abs(b[0]*dx + b[1]*dz - u), dv = Math.abs(b[1]*dx - b[0]*dz - v);
        length += du+dv;
        if (Math.min(du,dv) < .13*Math.max(du,dv)) aligned += du+dv;
      }
      if (aligned < .68*length || right-left >= bandWidth) continue;
      const use = plan.use;
      const finish = use === 'industrial' || use === 'warehouse' || use === 'hangar' ? 2
        : use === 'apartments' || use === 'house' || use === 'residential' ? 1
        : use === 'yes' ? 3 : 0;
      const originU = (left+right)/2, originV = (front+back)/2;
      for (let i = start; i < end; i++) {
        if (n.getY(i) < .995) continue;
        const u = pos.getX(i)*dx + pos.getZ(i)*dz - originU;
        const v = pos.getZ(i)*dx - pos.getX(i)*dz - originV;
        uv.setXY(i, (firstBand+finish)*bandWidth + u, v);
      }
    }
    // A streamed GLB can have drawn its preview before the material pass.
    if (moved) {
      pos.needsUpdate = true;
      if (geometry.boundingBox) geometry.computeBoundingBox();
      if (geometry.boundingSphere) geometry.computeBoundingSphere();
    }
    uv.needsUpdate = true;
    return streetFinish;
  };
}

// Seamless weathering in world metres, shared with the outer skyline.
// Fade before a pixel covers half a patch, including at grazing angles.
const weathering = /* glsl */ `
  vec2 patchUV = mat2(.8,.6,-.6,.8) * roofMetres / 8.2 + phase;
  vec2 patchID = floor(patchUV);
  vec2 t = smoothstep(vec2(0.), vec2(1.), fract(patchUV));
  vec4 taps = fract((dot(patchID, vec2(137.,281.)) + vec4(0.,137.,281.,418.)) / 1024.);
  taps = fract(taps * (taps + 17.17) * 31.73);
  vec2 row = mix(taps.xz, taps.yw, t.x);
  float weather = (mix(row.x, row.y, t.y) - .5)
      * (1. - smoothstep(1.5, 4., max(roofPixel.x, roofPixel.y)));
`;

// Insert after the standard metalness chunk, only on ordinary OSM shells.
// Derivatives precede the branch. Walls and raised soffits retain the
// original facade material, including the existing night response.
export const districtRoof = /* glsl */ `
{
  vec2 roofMetres = cityPosition.xz;
  vec2 roofPixel = fwidth(roofMetres);
  vec2 uvPixel = fwidth(cityUV);
  if (cityNormal.y > .995 && abs(cityPosition.y - cityBuilding.z - cityBuilding.y) < .1) {
    vec2 phase = variant.xy;
    ${weathering}
    float band = floor(cityUV.x / ${bandWidth}. + .5);
    float finish = band - ${firstBand}.;
    float clay = (1. - step(24., cityBuilding.y)) *
        (finish == 1. ? step(.68, variant.x) : finish == 3. ? step(.87, variant.x) : 0.);
    float sheet = finish == 2. ? 1. : 0.;
    vec3 cement = mix(vec3(.18,.184,.175), vec3(.365,.38,.384), variant.z);
    vec3 tile = mix(vec3(.184,.099,.073), vec3(.34,.179,.124), variant.z);
    vec3 roofBase = mix(cement, tile, clay);
    roofBase = mix(roofBase, vec3(.172,.247,.287), sheet);
    float joint = 0.;
    if (finish >= 0. && finish <= 3.) {
      // Concrete joints, clay courses or coated sheet seams in the measured
      // building frame. Integrate fine bands instead of point sampling.
      vec2 period = mix(vec2(4.2,3.6), vec2(.24,.32), clay);
      period = mix(period, vec2(.52,5.4), sheet);
      vec2 repeatUV = (cityUV - vec2(band * ${bandWidth}., 0.)) / period;
      vec2 span = uvPixel / period;
      vec2 width = mix(vec2(.011), vec2(.065,.105), clay) + vec2(.045,0.) * sheet;
      joint = max(gridCoverage(repeatUV.x, width.x, span.x),
                  gridCoverage(repeatUV.y, width.y, span.y));
    }
    diffuseColor.rgb = roofBase * (1. + .29 * weather - .30 * joint);
    roughnessFactor = .85 - .21 * sheet - .08 * clay + .09 * weather;
    metalnessFactor = .025 + .14 * sheet;
  }
}
`;

// The outer skyline has six separate cap batches with zero UV and no
// building IDs. Respect the original roof swatches and omit oriented seams.
export function bindDistrictRoof(material: MeshStandardMaterial) {
  if (material.userData.spaceShaderKey !== 'shanghai-distance-roof') return;
  material.onBeforeCompile = shader => {
    const varying = 'varying vec2 roofMetres;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nroofMetres = (modelMatrix * vec4(position, 1.)).xz;');
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
      #include <metalnessmap_fragment>
      {
        vec2 phase = diffuseColor.rb;
        vec2 roofPixel = fwidth(roofMetres);
        ${weathering}
        diffuseColor.rgb *= 1. + .29 * weather;
        roughnessFactor = clamp(roughnessFactor + .09 * weather, .5, 1.);
      }
    `);
  };
  material.customProgramCacheKey = () => 'shanghai-distance-roof';
}
