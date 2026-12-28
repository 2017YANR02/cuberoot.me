import { MeshStandardMaterial, type Mesh } from 'three';

// The 2018 Tungsten Studio scheme grazes the three piers and string courses.
// https://www.tungsten-studio.com/projects/west-bund-%e5%a4%96%e6%bb%a9%e4%b9%8b%e5%85%89/
// Preserve the six moving lights and their distance blend. Apply the same
// falloff to both pieces of the brickwork around the opened dining window.
const eastWall = /* glsl */ `
if (phNight > 0. && phP.x < -37.7 && phH > 6. && phH < 27.8) {
  // Local coordinates of river in space-bund-palace-kit, oblique to Nanjing Road.
  vec2 delta = phP.xz + vec2(39.35, 2.845);
  float u = dot(delta,vec2(-.19494,.98082));
  float depth = dot(delta,vec2(-.98082,-.19494));
  // Fade around the first chamfer of the turret. Its next face and the
  // long Nanjing Road elevation keep their original lighting.
  float facade = smoothstep(-6.25,-6.,u) * (1.-smoothstep(5.84,7.91,u)) * smoothstep(-.34,-.06,depth)
    * smoothstep(.22,.74,-phN.x) * smoothstep(6.,6.35,phH) * (1.-smoothstep(27.23,27.8,phH));
  float pier = min(abs(u+5.53),min(abs(u+.516),abs(u-5.294)));
  float course = min(abs(phH-10.38),min(abs(phH-14.66),abs(phH-18.92)));
  float sill = 1.-smoothstep(.15,.84,course);
  float shaft = (1.-smoothstep(.37,1.28,pier))*smoothstep(8.,19.,phH);
  vec3 wash = vec3(.155,.108,.086) + vec3(.38,.31,.24)*max(sill,shaft);
  // Keep more of the original static wash when the light pool moves on.
  vec3 base = totalEmissiveRadiance * vec3(.18,.146,.108);
  outgoingLight = mix(outgoingLight,mix(base,outgoingLight,wash),facade*phNight);
}
`;

const root = 'bund-heritage-20261226/palaceHotel/';
const facing = 'Palace Hotel Peace South glazed white facing brick';
const suffix = '-palace-river-v1';

function applyPalaceFinish(m: MeshStandardMaterial) {
  const key = m.customProgramCacheKey();
  if (key.includes(suffix)) return;
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    if (!shader.uniforms.cityNight || !shader.uniforms.phNight || !shader.uniforms.phSurface) return;
    const marker = '#include <opaque_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(marker, eastWall + marker);
  };
  m.customProgramCacheKey = () => key + suffix;
}

export function queuePalaceFinish(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  if (id !== root + facing && id !== root + 'Opening | ' + facing) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceRuntimeShader ||
    m.userData.spaceMaterialId !== id || m.userData.spaceShaderKey !== 'bund-palace-ivory-v1') return;
  finishes.push(() => applyPalaceFinish(m));
}
