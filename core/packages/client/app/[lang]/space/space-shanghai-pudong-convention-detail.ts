import { MeshStandardMaterial, type Mesh } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const signId = 'lujiazui-20261219/authored/pudong/conference/Shanghai International Convention Center porcelain lettering';
const treated = new WeakSet<MeshStandardMaterial>();
const rad = Math.PI / 180;

// The same batch contains lobby lamps below 8.35 m and lettering above
// 36.84 m. Tint only the latter's daylight finish. The city still drives
// the lamps and the original emissive faces through dusk and at night.
export function applyConventionSign(mesh: Mesh, night: { value: number }, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== signId) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== signId ||
    m.userData.spaceShaderKey !== 'shanghai-illumination-uniform-v1' ||
    !(m.userData.spaceIllumination > 0) || treated.has(m)) return;
  treated.add(m);
  finishes.push(() => {
    const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      shader.uniforms.cityNight = night;
      const varying = 'varying float siccLetter;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        siccLetter = step(25.,position.y);`);
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float daylight = siccLetter * (1. - smoothstep(0.,1.,cityNight));
        diffuseColor.rgb *= mix(vec3(1.),vec3(.083,.097,.139),daylight);`);
    };
    m.customProgramCacheKey = () => key + '-sicc-letters-v1';
    m.needsUpdate = true;
  });
}

// The original glassEarth meridians are 4.5 degrees apart. A single
// zigzag meets them at alternating latitude rows. Cut each mitre in its
// meridian plane, tucked under the existing 47/52 mm glazing bars.
function braces(frame: Members, [x,y,z]: Vec3, r: number, low: number, high: number) {
  const span = 4.5 * Math.cos((low + high) * rad / 2);
  const half = .043 * Math.hypot(high - low, span) / (span * r);
  const cut = (i: number) => {
    const az = (13 + i * 4.5) * rad, lat = (i % 2 ? low : high) * rad;
    const pt = (offset: number, depth: number): Vec3 => {
      const h = (r + depth) * Math.cos(lat + offset);
      return [x + h * Math.cos(az), y + (r + depth) * Math.sin(lat + offset), z + h * Math.sin(az)];
    };
    return [pt(-half,-.004),pt(-half,.042),pt(half,.042),pt(half,-.004)];
  };
  let a = cut(0);
  for (let i = 1; i <= 80; i++) {
    const b = cut(i);
    for (let j = 0; j < 3; j++) frame.quad(a[j],a[j+1],b[j+1],b[j]);
    a = b;
  }
}

// The smaller crown has a 57 mm gap between the last glass course
// and the underside of its vent. Return a flashing under the cap.
function westFlashing(frame: Members) {
  const y = 27.5 + 19 * Math.sin(86.25 * rad);
  const edge = (i: number, r: number, h: number): Vec3 => {
    const a = i * 9 * rad;
    return [-44.3592 + r * Math.cos(a), y + h, 47.545 + r * Math.sin(a)];
  };
  for (let i = 0; i < 40; i++) {
    frame.quad(edge(i,1.13,-.028),edge(i+1,1.13,-.028),edge(i+1,1.32,.001),edge(i,1.32,.001));
  }
}

// DvTor8303, 17 April 2026, river elevation seen from the Bund (CC0).
// https://commons.wikimedia.org/wiki/File:Shanghai_International_Convention_Center_20260417.jpg
// The centres and glazing courses follow the baked convention plan.
// Section widths, finish and recess depths are estimates from this view.
export const conventionFacadeDetail: ShanghaiSite = {
  key: 'conventionFacadeDetail',
  ways: [],
  requires: [40778072,164972685,164972678],
  build(lots, material) {
    const { g, finish, group } = block('Convention Center river elevation', [-650,1330], lots, material);
    const frame = new Members(g, finish('Weathered aluminium',0x869298,.49,.38,.055));
    const dark = new Members(g, finish('Recessed metal',0x35414a,.52,.44,.018));
    braces(frame,[29.2016,26,-52.7751],25,52,56);
    braces(frame,[-44.3592,27.5,47.545],19,41.25,45);
    westFlashing(dark);
    frame.flush();
    dark.flush();
    const detail = group();
    for (const mesh of detail.children) mesh.castShadow = false;
    return detail;
  },
};
