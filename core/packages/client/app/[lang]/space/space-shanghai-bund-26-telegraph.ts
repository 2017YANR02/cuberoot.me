import { DoubleSide, MeshStandardMaterial, type Material, type Mesh } from 'three';
import { telegraphFinish } from './space-bund-telegraph-finish';
import { offset, recess, signs } from './space-bund-telegraph-kit';
import { between, block, front, panel, ribbon, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Fold the iron strips along their centres. Keeping the gaps open matters
// from both the pavement and the occupied banking hall behind the sashes.
function scroll(g: CityGeometry, face: Face, metal: Material, path: Point[], width: number) {
  const edge = (side: number) => path.map(([x, y], i) => {
    const [a, b] = path[Math.max(0, i - 1)], [c, d] = path[Math.min(path.length - 1, i + 1)];
    const r = side * width * .5 / Math.hypot(c - a, d - b);
    return face(x + (d - b) * r, y - (c - a) * r, side ? 0 : width * .34);
  });
  const ridge = edge(0);
  ribbon(g, edge(-1), ridge, metal);
  ribbon(g, ridge, edge(1), metal);
}

// The pavement photo shows two distinct guard heights. Fit them to the
// coping and four hall openings already in the Great Northern Telegraph GLB.
// https://aos-comment.amap.com/B00155GHVB/comment/0704E774_9E68_4F78_9388_EA5B4FA64A49_L0_001_2000_150_1762408195129_55215302.jpg
function planter(g: CityGeometry, f: Face, metal: Material) {
  const width = 4.54, pitch = width / 24;
  for (const y of [.68, .957]) panel(g, f, [width, .019, .025], [0, y, 0], metal);
  for (let i = -12; i <= 12; i += 6) {
    panel(g, f, [.023, .342, .032], [i * pitch, .792, -.006], metal);
  }
  // Narrow waists crossing above a rounded foot, in front of the privet.
  for (let i = -12; i < 12; i++) for (const s of signs) {
    const petal = offset(f, (i + .5) * pitch, s * .003);
    scroll(g, petal, metal, [[s * .093, .95], [s * .027, .857], [-s * .052, .772],
      [-s * .056, .726], [-s * .038, .699], [0, .686]], .014);
  }
}

function sill(g: CityGeometry, f: Face, metal: Material) {
  const pitch = .598;
  panel(g, f, [1.86, .06, .073], [0, 1.665, 0], metal);
  panel(g, f, [1.806, .026, .03], [0, 1.179, 0], metal);
  for (const side of signs) {
    const x = side * .901;
    panel(g, f, [.03, .489, .034], [x, 1.417, 0], metal);
    for (const y of [1.19, 1.665]) panel(g, f, [.033, .034, .148], [x, y, -.078], metal);
  }
  // Three large paired leaves with small scrolls under the handrail.
  for (let i = -1; i <= 1; i++) {
    const centre = offset(f, i * pitch);
    panel(g, centre, [.017, .46, .022], [0, 1.41, -.009], metal);
    for (const s of signs) {
      const lobe = offset(centre, 0, .005 * s);
      scroll(g, lobe, metal, [[0, 1.183], [s * .107, 1.238], [s * .168, 1.347],
        [s * .184, 1.456], [s * .155, 1.556], [s * .086, 1.613], [0, 1.632]], .019);
      scroll(g, lobe, metal, [[s * .006, 1.632], [s * .085, 1.551], [s * .093, 1.488],
        [s * .061, 1.451], [s * .027, 1.455], [0, 1.497]], .016);
      scroll(g, lobe, metal, [[s * .106, 1.634], [s * .184, 1.566], [s * .239, 1.549],
        [s * .283, 1.567], [s * .288, 1.609], [s * .267, 1.635]], .014);
    }
  }
}

export const telegraph26: ShanghaiSite = {
  key: 'telegraph26', ways: [], requires: [178408810],
  build(lots, material) {
    const points = lots.get('way/178408810')!.points;
    const site = block('Bund 7 entrance ironwork', between(points[3], points[4], .5), lots, material);
    const plan = site.outline(178408810), east = front(plan[4], plan[3]);
    const iron = telegraphFinish(site.finish('blackened guards', 0x554943, .31, .52, .11), 'guard');
    iron.side = DoubleSide;
    for (const s of signs) {
      planter(site.g, offset(east, s * 4.227, .621), iron);
      for (const x of [2.629, 5.258]) sill(site.g, offset(east, s * x, recess + .109), iron);
    }
    return site.group();
  },
};

const hallGlass = 'riverfront-20261226/authored/bund/bund07Hall/Bund 7 banking hall clear glass';
const sashesQueued = new WeakSet<MeshStandardMaterial>();

// The fixed sashes and fanlight share one transparent batch with the open
// doors, teller screens and desk fittings. Select only the two fixed planes.
const sashes = /* glsl */ `
#include <begin_vertex>
vec2 tgPlan=mat2(-.4127746,.9108332,-.9108332,-.4127746)*position.xz;
bool streetPane=abs(tgPlan.y+.618)<.01 && abs(tgPlan.x)>1.7 && abs(tgPlan.x)<6.18;
bool fanlight=abs(tgPlan.y+.759)<.01 && abs(tgPlan.x)<1.1 && position.y>3.1;
tgSash=streetPane||fanlight?vec2(tgPlan.x,position.y):vec2(0.);
`;

// Look up the stone reveals in front of the panes, using the same
// reflection ray as regentGlass. The light band below the transom appears
// in the street photograph. Let the lit interior show through after dusk.
const streetGlass = /* glsl */ `
float tgView=dot(paneN,paneEye);
if (tgSash.y>1.2 && tgView>0.) {
  bool curved=abs(tgSash.x)<1.1;
  vec2 ray=vec2(dot(paneRay.xz,vec2(-.4127746,-.9108332)),paneRay.y);
  vec2 hit=tgSash+ray*((curved?.479:.338)/max(tgView,.035));
  float edge=abs(hit.x-2.629*round(tgSash.x/2.629));
  float stone=max(smoothstep(.854,.903,edge-(curved?.208:0.)),smoothstep(4.337,4.396,hit.y));
  float veil=curved?0.:smoothstep(2.892,2.949,tgSash.y)*(1.-smoothstep(3.288,3.371,tgSash.y));
  float sky=smoothstep(.002,.514,paneRay.y);
  vec3 tone=mix(vec3(.018,.026,.028),vec3(.089,.13,.15),sky);
  tone=mix(tone,vec3(.377,.421,.414),veil);
  tone=mix(tone,vec3(.125,.106,.088),.79*stone);
  float street=smoothstep(.015,.09,tgView);
  float reflectance=(curved?.867:.716)+.117*paneFresnel+.084*veil;
  diffuseColor.a=mix(diffuseColor.a,max(diffuseColor.a,mix(reflectance,curved?.63:.192,cityNight)),street);
  vec3 afterDark=mix(outgoingLight,vec3(.022,.033,.044),curved?.729:0.);
  outgoingLight=mix(outgoingLight,mix(tone,afterDark,cityNight),street*(.826+.092*veil));
}
#include <opaque_fragment>
`;

export function queueTelegraphFinish(mesh: Mesh, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== hallGlass) return;
  const source = mesh.material;
  if (!(source instanceof MeshStandardMaterial) || sashesQueued.has(source) || source.userData.spaceMaterialId !== hallGlass ||
    source.userData.spaceShaderKey !== 'bund-regent-clear-v1' || source.userData.spaceRuntimeShader) return;
  const glass = source.clone();
  sashesQueued.add(glass);
  mesh.material = glass;
  finishes.push(() => {
    const key = glass.customProgramCacheKey();
    if (key !== 'bund-regent-clear-v1') return;
    const compile = glass.onBeforeCompile;
    glass.onBeforeCompile = (shader, renderer) => {
      compile.call(glass, shader, renderer);
      const varying = 'varying vec2 tgSash;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', sashes);
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <opaque_fragment>', streetGlass);
    };
    glass.customProgramCacheKey = () => key + '-telegraph-sashes-v1';
  });
}
