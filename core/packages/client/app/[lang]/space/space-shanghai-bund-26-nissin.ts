import { MeshStandardMaterial, type Mesh } from 'three';
import { aperture, at, hands, nissinKit, type Nissin } from './space-bund-nissin-kit';
import { block, front, length, offsetPoint, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 5, Suicasmo 2025-05-01, and the oblique view along Guangdong Road.
// https://commons.wikimedia.org/wiki/File:Nissin_Building_20250501.jpg
// https://www.meipian.cn/5217lfun
// The arched lights in the original export have steel glazing bars but
// no outer sash. Follow the actual polygon of the glass, all the way to
// the sill, so the mitres fit both the full and segmental arches.
function sash({ g, m }: Nissin, face: Face, width: number, low: number, high: number,
  rise: number, glass: number, gauge: number) {
  const { path } = aperture(width, low, high, rise);
  const loop = [path.at(-1)!, ...path, path[0]];
  const edge = (inset: number, depth: number) => {
    const wire = path.map((_, i) => {
      const [u, y] = offsetPoint(loop, i + 1, inset);
      return face(u, y, glass + depth);
    });
    return [...wire, wire[0]];
  };
  // The old muntins stand 43 mm off the glazing. Lap them behind the
  // bevel and bury the far edge in the reveal, leaving no coplanar cap.
  const heel = edge(gauge, -.005), lip = edge(gauge, .051);
  const bevel = edge(gauge - .014, .068);
  ribbon(g, heel, lip, m.iron);
  ribbon(g, lip, bevel, m.iron);
  ribbon(g, bevel, edge(-.005, .068), m.iron);
  if (rise !== width / 2) return;
  // Each radial joint in roundHead currently ends 204 mm into the
  // intrados. Continue from that exact edge to just under the sash.
  for (const hand of hands) for (let i = 1; i <= 5; i++) {
    const seam = (depth: number) => hands.map(side => {
      const angle = hand * i * Math.PI / 12 + side * .004;
      const r = hand * (rise - .004);
      return face(r * Math.cos(angle), high - rise + r * Math.sin(angle), depth);
    });
    ribbon(g, seam(glass + .062), seam(-.204), m.iron);
  }
}

function lower(k: Nissin, f: Face) {
  sash(k, f, 2.602, 2.407, 5.409, 1.301, -.311, .056);
}

function upper(k: Nissin, f: Face, gable: boolean) {
  sash(k, f, 3.656, 7.11, 9.422, 1.828, -.529, .081);
  if (gable) sash(k, f, 3.706, 24.176, 25.878, .578, -.34, .061);
}

// The two outside lights of the south fanlight have pale curtains.
// The source glass is opaque. Compress the folds into the space below
// the original 33 mm crossbars, like the pendant on Guangdong Road.
function curtains({ finish, g }: Nissin, face: Face) {
  const lining = finish('side curtains behind steelwork', 0xbfbdb1, .031, .78, .032);
  const arch = aperture(3.656, 7.11, 9.422, 1.828);
  for (const side of hands) {
    const edge = (head: boolean) => {
      const start = (side > 0 ? 1.183 : 1.237) + (head ? .069 : 0);
      return Array.from({ length: 26 }, (_, i) => {
        const t = i / 25, x = start + (1.811 - start) * t;
        const wave = Math.cos(t * 35.6 + side * .61 + .45 * Math.sin(t * 13));
        return face(side * x, head ? arch.y(x) - .013 : 7.134, -.513 + wave * .01);
      });
    };
    ribbon(g, edge(side > 0), edge(side < 0), lining);
  }
}

// Above the two bronze bank doors, the inset stone panels occupy about
// 83% of the arch width in the river photograph. Retain the existing
// 2.029 m centre blocks, extending only their sides and the lower step.
function apron({ box, m }: Nissin, face: Face) {
  for (const side of hands) {
    box(face, side * 1.266, 6.651, .05, .485, .754, .179, m.granite);
    box(face, side * 1.296, 7.031, .096, .45, .113, .264, m.pale);
  }
  box(face, 0, 6.407, .086, 3.067, .279, .219, m.granite);
}

const way = 178408821;
export const nissin26: ShanghaiSite = {
  key: 'nissin26', ways: [], requires: [way],
  build(lots, material, font) {
    const site = block('Nissin arched sashes and aprons', [-1209.25, 1882.75], lots, material);
    const k = nissinKit(site, font), p = site.outline(way);
    const river = front(p[7], p[6]), width = length(p[7], p[6]);
    const street = front(p[4], p[1]), span = length(p[4], p[1]);
    const bay = (span - 3 * 6.781) / 8;
    lower(k, front(p[6], p[4]));
    upper(k, street, false);
    for (const side of hands) {
      const door = at(river, side * (width - 6.598) / 2);
      upper(k, door, true);
      if (side < 0) curtains(k, door);
      apron(k, door);
      lower(k, at(river, side * (width - 2 * 6.598) / 4));
      upper(k, at(street, side * (span - 6.781) / 2), true);
      for (let i = 0; i < 4; i++) lower(k, at(street, side * (6.781 / 2 + (i + .5) * bay)));
    }
    return site.group();
  },
};

const lettering = 'bund-heritage-20261226/nissinBund/Nissin Building gilt bank lettering';

// The same gilt batch contains the timetable plaque, terrace handles
// and entrance canopy. Select just the raised faces below the stone lip.
// Keep the three-dimensional sides dark and the existing night exposure.
const goldFace = /* glsl */ `
#include <begin_vertex>
nissinGilt=0.;
vec3 riverNormal=normalize(vec3(16.7,0.,-11.3));
if (position.y>5.52 && position.y<5.97 && dot(normal,riverNormal)>.98) {
  vec3 eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
  // Trace the reflection to the front of the cornice, 321 mm off the
  // lettering. The rough brass sees less sky under the overhang.
  float height=position.y-.321*eye.y/max(.1,dot(eye,riverNormal));
  float shade=smoothstep(5.79,6.43,height);
  nissinGilt=mix(.286,.148,shade)*(1.-smoothstep(60.,104.,length(eye)));
}
`;

export function queueNissinFinish(mesh: Mesh, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== lettering) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== lettering ||
    m.userData.spaceShaderKey !== 'shanghai-illumination-uniform-v1') return;
  finishes.push(() => {
    const key = m.customProgramCacheKey(), suffix = '-nissin-gilt-v1';
    if (key.endsWith(suffix)) return;
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      if (!shader.uniforms.cityNight) return;
      const varying = 'varying float nissinGilt;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', goldFace);
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuse*nissinGilt*(1.-cityNight);');
    };
    m.customProgramCacheKey = () => key + suffix;
  });
}
