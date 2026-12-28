import { MeshStandardMaterial, type Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { bays, half, porch, relief, riverGateDepth, riverGateWidth, series, sideDepth, signs } from './space-bund-taiwan-bank-kit';
import { between, block, front, localFace, panel, planPoint, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// ECADI's 2025 photographs of the restored river and Jiujiang Road portals.
// https://m.thepaper.cn/baijiahao_31958952
// Keep the original door leaves, stair profiles and six coffer centres on
// each soffit. The smaller east frames limit the diameter of their carving.
const bank = 1196704496;

export const taiwan26: ShanghaiSite = {
  key: 'taiwan26', ways: [], requires: [bank],
  build(lots, material) {
    const { points } = lots.get('way/' + bank)!;
    const { g, outline, group, finish } = block('Bank of Taiwan portals', between(points[2], points[3], .5), lots, material);
    g.group.position.y = -.44;
    const [, sw, se, ne] = outline(bank), east = front(ne, se);
    const south = localFace(...planPoint(east, -half), Math.atan2(se[1] - sw[1], se[0] - sw[0]));
    const trim = heritageFinish(finish('carved marble', 0xe5d9c7, .079, .55, .078), 'granite');
    const cut = heritageFinish(finish('inner arris', 0x9f998f, .028, .85, .036), 'granite');

    function head(f: Face, main: boolean) {
      const w = main ? riverGateWidth : 2.273, z = main ? riverGateDepth : -1.833;
      const rim = main ? .165 : .221;
      for (const row of signs) for (const col of [-1, 0, 1]) {
        const x = col * w / 3, d = (z + .104) / 2 + row * (.3 - z) / 4;
        const ring = (r: number, y: number, lobes = 0) => series(21).map(i => {
          const angle = Math.PI * i / 10;
          const valley = i % 2 ? lobes : 0;
          return f(x + (r - valley) * Math.cos(angle), y + .58 * valley, d + (r - valley) * Math.sin(angle));
        });
        // A folded ten-petal relief wraps the existing recessed centre.
        const petals = ring(.108, 5.381, .021);
        ribbon(g, ring(.059, 5.39), petals, trim);
        ribbon(g, petals, ring(.127, 5.399, .024), trim);
        const inner = ring(rim - .023, 5.407), ridge = ring(rim - .012, 5.397);
        ribbon(g, ring(.134, 5.405), inner, trim);
        ribbon(g, inner, ridge, cut);
        ribbon(g, ridge, ring(rim, 5.426), trim);
      }

      // Return the fine stepped lip down the sides of the same lintel.
      const span = (main ? 3.508 : 3.308) / 2;
      const profile = [[6.474, .355], [6.453, .375], [6.434, .375], [6.421, .342],
        [6.388, .316], [6.373, .33], [6.355, .33], [6.343, .297], [6.322, .282], [6.313, .244]];
      const lines = profile.map(([y, d]) => {
        const x = span + d - .239;
        return [f(-x, y, .013), f(-x, y, d), f(x, y, d), f(x, y, .013)];
      });
      for (let i = 1; i < lines.length; i++) ribbon(g, lines[i - 1], lines[i], i === 5 ? cut : trim);
    }
    head(relief(east, 0, porch), true);
    const side = relief(south, bays[6], sideDepth);
    head(side, false);

    // Four ribbed stiles and paired casement catches in the short opening
    // above the side entrance. Follow the existing 3.326 m frame and bars.
    const iron = heritageFinish(finish('fanlight iron', 0x454442, .34, .47, .048), 'bronze');
    for (const s of signs) {
      for (const x of [.8315, 1.595]) {
        const f = relief(side, s * x, -.119);
        panel(g, f, [.127, .918, .065], [0, 7.12, -.0325], iron);
        for (const t of signs) panel(g, f, [.015, .91, .038], [t * .055, 7.12, .009], iron);
        const edge = (u: number) => series(43).map(i => f(u, 6.679 + .021 * i, i % 2 ? .022 : .004));
        ribbon(g, edge(-.049), edge(.049), iron);
      }
      panel(g, side, [.048, .058, .046], [s * .032, 7.061, -.205], iron);
      const arm = [side(s * .035, 7.063, -.198), side(s * .055, 7.052, -.145),
        side(s * .071, 6.963, -.126), side(s * .089, 6.939, -.134)];
      for (let i = 1; i < arm.length; i++) g.beam(arm[i - 1], arm[i], .019, iron, .022);
    }
    return group();
  },
};

const source = 'bund-heritage-20261226/taiwanBank/Bank of Taiwan Bund ';

// The photos show two continuous joints across all the risers and a narrow
// scored band just behind each leading edge. Use the local GLB position and
// the existing grain derivatives so the scores fade below pixel size.
// The two bearing vectors follow way/1196704496, edges 3–2 and 2–1.
const marble = /* glsl */ `
if (bhP.y>=0. && bhP.y<6.78 && bhPixel<.066) {
  bool side=bhP.z>12.;
  vec2 east=normalize(vec2(-3.2,-17.7));
  vec2 axis=side ? normalize(vec2(45.9,-13.7)) : east;
  vec2 p=side ? bhP.xz+east*${half.toFixed(4)}+axis*${(-bays[6]).toFixed(2)} : bhP.xz;
  float x=dot(p,axis), z=dot(p,vec2(-axis.y,axis.x)), y=bhP.y;
  // Match either a horizontal tread or one of its two exposed front planes.
  // In particular, the stair cheeks occupy the same height range.
  float rise=side ? .176 : .22;
  float i=max(0.,floor((y-.005)/rise));
  bool lower=side ? i<2. : i<5.;
  float tread=side ? (lower ? .137-i*.465 : -.793-(i-2.)*.24375) : .088-i*.419;
  float depth=tread-z;
  float halfWidth=side ? (lower ? 1.747 : 1.237) : (lower ? 1.573 : 1.339);
  float run=side ? (lower ? .465 : .244) : .42;
  bool horizontal=bhNormal.y>.97 && abs(y-(i+1.)*rise)<.004 && depth>-.038 && depth<run;
  bool vertical=abs(bhNormal.y)<.01 && min(abs(depth),abs(depth+.037))<.002;
  bool stair=y<1.77 && abs(x)<halfWidth && (horizontal || vertical);
  float portal=z+(side ? .93 : 2.73);
  bool jamb=abs(x)<1.96 && y>(side ? .332 : 1.235) && portal<.49 && portal>(side ? -1.89 : -.66);
  if (stair || jamb) {
    float px=max(.0003,bhPixel), fade=1.-smoothstep(.025,.066,px);
    float seam=1., edge=0., score=0.;
    if (stair) {
      float bottom=abs(y-i*rise), top=abs(y-(i+1.)*rise+.057);
      seam=abs(abs(x)-.54);
      if (vertical) edge=1.-smoothstep(.005,.015+px,min(bottom,top));
      if (horizontal && depth>-.004 && depth<.046 && px<.015) {
        float crossLine=abs(fract(x/.021+.5)-.5)*.021;
        float row=abs(depth-.021);
        float rule=min(row,abs(row-.019));
        float line=min(rule,max(crossLine,row-.019));
        score=(1.-smoothstep(.0006,.0022+px*.45,line))*(1.-smoothstep(.004,.015,px));
      }
    } else if (y>6.34) {
      seam=abs(abs(x)-.81);
    } else if (abs(x)>1.14 && y>1.77 && y<5.49) {
      seam=abs(fract((y-3.04)/.89+.5)-.5)*.89;
    }
    float joint=(1.-smoothstep(.001,.004+px*.54,seam))*min(1.,.007/px);
    vec2 uv=vec2(x+.52*z,y-.67*z);
    if (stair) uv.y+=.37*i+.42*sign(x)*step(.54,abs(x));
    float cloud=bhNoise(uv*vec2(1.27,2.44));
    float bed=dot(uv,vec2(.38,.68))+.43*cloud+.11*bhNoise(uv*6.3)+.04*bhNoise(uv*23.2);
    float vein=1.-smoothstep(.004,.035+px,abs(fract(bed)-.5));
    float shade=max(.19,1.+fade*(.11*(cloud-.5)-.16*vein-.38*joint-.57*edge-.52*score));
    diffuseColor.rgb*=shade;
    bhGlow*=shade;
  }
}
#include <roughnessmap_fragment>
`;

// Only the two original stone batches carry the steps. Apply after the
// heritage shader restores its material uniforms on both scene paths.
export function queueTaiwanFinish(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  const key = id === source + 'marble surrounds' ? 'bund-heritage-granite-v1'
    : id === source + 'carved stone' ? 'bund-heritage-trim-v1' : undefined;
  if (!key) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== id || m.userData.spaceShaderKey !== key) return;
  finishes.push(() => {
    const program = m.customProgramCacheKey();
    if (!program.endsWith('-bund-heritage-v1')) return;
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', marble);
    };
    m.customProgramCacheKey = () => program + '-taiwan-portals-v1';
  });
}
