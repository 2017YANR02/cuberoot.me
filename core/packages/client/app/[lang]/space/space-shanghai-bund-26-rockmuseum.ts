import { MeshStandardMaterial, type Mesh } from 'three';
import { pair, rect, rockMuseumKit, street, type Kit } from './space-bund-rock-museum-kit';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Royal Asiatic Society, 20 Huqiu Road. The conservation account identifies
// shou-pattern ironwork in the three arched openings. Fit a restrained
// rectilinear interpretation to the pitch of the surviving six pickets.
// https://sghexport.shobserver.com/html/baijiahao/2024/12/22/1483049.html
// https://www.thepaper.cn/newsDetail_forward_18167453
function fret({ box, line, cut, m }: Kit, leaf: Face, x: number) {
  const frame: Face = (u,y,z) => leaf(x+u,1.326+y,z);
  const bar = (w: number, y: number, u = 0) =>
    box(frame,u,y,.019,w,.024,.026,m.zinc);
  // The two centre webs are set back a little at the crossing joints.
  bar(.49,.289);
  bar(.314,.211);
  box(frame,0,.266,.011,.024,.146,.029,m.zinc);
  line(frame,[[-.257,.142],[.247,.142],[.247,.076]],.006,.024,.026,m.zinc);
  bar(.298,.073);
  bar(.306,.002);
  box(frame,0,.037,.011,.024,.087,.029,m.zinc);
  bar(.516,-.066);
  // Two original bars form the sides of the small return at the foot.
  cut(frame,rect(-.16,-.291,-.036,-.127),.006,.026,m.zinc,
    [rect(-.135,-.266,-.061,-.152)]);
  bar(.22,-.142,.143);
  line(frame,[[.147,-.069],[.147,-.301],[.068,-.301]],.001,.025,.026,m.zinc);
  line(frame,[[.024,-.191],[.078,-.232]],.006,.024,.026,m.zinc);
}

export const rockMuseum26: ShanghaiSite = {
  key: 'rockMuseum26', ways: [], requires: [446934758],
  build(lots, material, font) {
    const k = rockMuseumKit(lots,material,font);
    for (const x of [-2.095,0,2.095]) for (const s of pair) {
      // Both centre leaves are folded into the reveals. Rotate each whole
      // motif with its gate about the original hinge, without mirroring it.
      const folded = x===0;
      const leaf = folded ? localFace(s*.686,-.876,s*Math.PI/2) : localFace(x,-.155,0);
      fret(k,leaf,s*.35);
      for (const y of [.822,2.14]) {
        k.box(leaf,s*.645,y,.019,.132,.045,.022,k.m.zinc);
        k.box(leaf,s*.604,y,.027,.026,.065,.017,k.m.black);
        if (folded) k.box(street,s*.736,y,-.165,.042,.095,.067,k.m.black);
      }
    }
    const group = k.complete();
    const host = group.name;
    group.name = host + ' Huqiu gates';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};

// The historic base is chiselled render. Transform the original GLB's
// metre coordinates back through the surveyed, slightly skew street edge.
// Treat only the west plinth and its returns, leaving the side wings alone.
const render = /* glsl */ `
{
  vec2 p = bhP.xz - vec2(-15.75,1.88);
  float u = dot(p,vec2(.12101496,1.00845804));
  float y = bhP.y-.21;
  float z = dot(p,vec2(-.99931084,.06552858));
  if (abs(u)<6.199 && y>.539 && y<4.143 && z> -1.289 && z<.003) {
    float x = abs(u);
    float bay = min(x,abs(x-2.095));
    float arch = length(vec2(bay,max(0.,y-2.695)));
    vec2 oct = abs(vec2(x-4.538,y-2.383));
    float windowEdge = max(max(oct.x,oct.y),dot(oct,vec2(.70710678)))-.43238;
    float cut = min(arch-.758,windowEdge);
    float px = max(.0001,bhPixel);
    float shade = 1.;
    if (abs(z)<.002 && px<.064) {
      // Short broken tool marks in the aggregate, filtered before the
      // channel spacing falls below two pixels. No tiled normal map.
      vec2 uv = vec2(u,y);
      float mottling = bhNoise(uv*vec2(5.91,7.43));
      float taper = 1.-smoothstep(.018,.064,px);
      float rim = 1.-smoothstep(.004,.078+px,abs(cut));
      float ledge = max(0.,1.-smoothstep(.021,.51,4.142-y))*(1.-smoothstep(3.36,3.86,x));
      shade += taper*(.088*(mottling-.5)-.132*rim-.21*ledge);
      if (px<.0046) {
        float score = bhNoise(vec2((u+.106*y)*109.,y*34.)+mottling)-.5;
        score *= 1.-smoothstep(.0013,.0046,px);
        shade += score*.235;
        bhSlope += score*vec2(.205,.023);
      }
    } else if (arch<.749 && z<-.02) {
      float depth = smoothstep(.02,1.23,-z);
      shade -= depth*.34;
      if (x<.755) {
        // The pendant already in the centre arch also lights the soffit.
        vec3 d = vec3(u,y-2.763,z+1.037);
        float wash = bhNight/(.76+dot(d,d)*2.25);
        bhGlow += diffuseColor.rgb*vec3(.76,.425,.162)*wash;
      }
    }
    diffuseColor.rgb *= shade;
    bhGlow *= shade;
  }
}
#include <roughnessmap_fragment>
`;

const plinth = 'bund-heritage-20261226/rockMuseum/Rockbund Art Museum limestone plinth';

export function queueRockMuseumFinish(mesh: Mesh, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== plinth) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== plinth ||
    m.userData.spaceShaderKey !== 'bund-heritage-ashlar-v1') return;
  finishes.push(() => {
    const program = m.customProgramCacheKey();
    if (!program.endsWith('-bund-heritage-v1')) return;
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', render);
    };
    m.customProgramCacheKey = () => program + '-huqiu-plinth-v1';
  });
}
