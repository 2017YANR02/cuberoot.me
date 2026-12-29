import { LatheGeometry, MeshStandardMaterial, Vector2, type Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, onFace, ribbon, type Face } from './space-shanghai-block';
import { ATRIUM_COVE } from './space-shanghai-jinmao-light';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 149 Yuanmingyuan Road. The entrance photograph shows gold Chinese
// lettering, dark panelled doors and a row of suspended opal globes.
// https://sghexport.shobserver.com/html/baijiahao/2022/11/13/900553.html
const hami = 11636786;
const lettering = 'bund-heritage-20261226/hamiBund/Somekh Building lettering';
const plaster = 'bund-heritage-20261226/hamiBund/Somekh Building lit plaster';
const ceiling = 3.831;
const globes = [-.782, -1.995, -3.561, -5.173, -6.951].map((d, i) => ({ d, y: 3.343 - i * .013 }));

export function queueHamiFinish(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  if (id !== lettering && id !== plaster) return;
  const m = mesh.material;
  const soffit = id === plaster;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== id ||
    m.userData.spaceShaderKey !== (soffit ? ATRIUM_COVE : 'bund-heritage-bronze-v1')) return;
  finishes.push(() => {
    const key = m.customProgramCacheKey(), suffix = soffit ? '-hami-ceiling-v1' : '-hami-gilding-v1';
    if (key.endsWith(suffix)) return;
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      if (!shader.uniforms.cityNight) return;
      if (soffit) {
        if (!shader.uniforms.cityIllumination) return;
        // Two downward-facing triangles in the vestibule share their
        // material with the side shops. Project only onto that ceiling.
        const varying = 'varying vec3 hamiCeiling;\n';
        shader.uniforms.hamiPendants = { value: globes.map(({ d, y }) => new Vector2(d, ceiling - y)) };
        shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec2 east = normalize(vec2(23.3, -3.5));
          hamiCeiling.xy = vec2(dot(position.xz, vec2(east.y, -east.x)) - .01, dot(position.xz, east));
          hamiCeiling.z = step(abs(position.y - 4.041), .006) * step(.99, -normal.y)
            * step(abs(hamiCeiling.x), 1.74);
        `);
        // Cosine-weighted inverse-square falloff from the existing lamps.
        shader.fragmentShader = varying + 'uniform vec2 hamiPendants[5];\n' +
          shader.fragmentShader.replace('#include <emissivemap_fragment>', `
            #include <emissivemap_fragment>
            if (hamiCeiling.z > .99) {
              float light = 0.;
              for (int i = 0; i < 5; i++) {
                vec2 lamp = hamiPendants[i];
                vec2 offset = hamiCeiling.xy - vec2(0., lamp.x);
                float inv = inversesqrt(dot(offset, offset) + lamp.y * lamp.y);
                light += lamp.y * inv * inv * inv;
              }
              totalEmissiveRadiance += cityIllumination * mix(.865, 1., cityNight)
                * (vec3(.095, .066, .041) * light - .137 * diffuse);
            }
          `);
        return;
      }
      // Both SOMEKH inscriptions, the plaques, hinges and pendants
      // share this bronze batch with the four raised Chinese letters.
      const varying = 'varying float hamiGilt;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 streetNormal = normalize(vec3(23.3, 0., -3.5));
        hamiGilt = step(abs(position.y - 4.97), .16) * step(abs(position.z), .96)
          * step(.99, dot(normal, streetNormal));
      `);
      // Let the original patina and the live night exposure shade the leaf.
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.71, .39, .084), hamiGilt);
      `);
    };
    m.customProgramCacheKey = () => key + suffix;
  });
}

export const hami26: ShanghaiSite = {
  key: 'hami26', ways: [], requires: [hami],
  build(lots, material) {
    const { g, finish, outline, group } = block('Somekh entrance fittings', [-1476.45, 1051.35], lots, material);
    const [north, south] = outline(hami);
    // Keep the 20 mm party-wall offset of somekhKit and hamiExplore.
    const wall = front(north, between(south, north, .02 / length(north, south)));
    const datum = -.44 - g.group.position.y;
    const street: Face = (u, y, d) => wall(u, y + datum, d);
    const brass = heritageFinish(finish('turned brass', 0xb18246, .56, .34, .175), 'bronze');
    const enamel = heritageFinish(finish('black enamel', 0x434443, .26, .36, .115), 'bronze');
    const turn = (profile: [number, number][]) =>
      new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 12);

    // The five ceiling plates in hamiExplore have a 62 mm radius.
    // Leave their rims exposed and seat the collars on the existing globes.
    for (const { y, d } of globes) {
      g.add(turn([[.008, -.068], [.024, -.064], [.027, -.042], [.042, -.035], [.043, -.019]]),
        brass, street(0, ceiling, d));
      g.add(turn([[.09, .157], [.12, .166], [.12, .185], [.083, .203], [.075, .217]]),
        brass, street(0, y, d));
    }
    for (const s of [-1, 1]) {
      // Match the hinge angle of the two open leaves in hamiBund.
      const leaf: Face = (u, y, d = 0) => street(s * .904 + .583 * u + .81247 * s * d, y,
        .092 - .81247 * s * u + .583 * d);
      for (const y of [1.029, 1.834]) {
        const socket = turn([[.052, .037], [.052, .061], [.044, .07], [.034, .072], [.02, .087]]);
        onFace(g, leaf, socket.rotateX(Math.PI / 2).translate(-s * .307, y, 0), brass);
      }
      for (const [y, h] of [[.628, .686], [1.612, 1.024], [2.562, .482]]) {
        const edge = (r: number, d: number) => {
          // The hinge edge of each panel enters the original steel jamb.
          // Terminate the two rails at street depth -110 mm inside it.
          const end = s * (.092 + .11 + .583 * d) / .81247;
          const dy = s * (h / 2 + r - .322);
          return [leaf(end, y - dy, d), leaf(-s * r, y - dy, d),
            leaf(-s * r, y + dy, d), leaf(end, y + dy, d)];
        };
        const bead = edge(.327, .081);
        ribbon(g, edge(.337, .046), bead, enamel);
        ribbon(g, bead, edge(.309, .054), enamel);
      }
    }
    return group();
  },
};
