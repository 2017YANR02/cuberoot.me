import { MeshStandardMaterial, type Mesh } from 'three';
import { block, localFace, panel, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { followPudongDetail } from './space-shanghai-pudong-detail-visibility';
import { Members } from './space-shanghai-tower-members';

// Regent Pudong, Century Avenue. The stone court and glazed two-storey
// frontage follow Tripadvisor 2722669 (31/ff/f8/54) and Expedia 5135557
// (aa47569c). Estimate stone setbacks and metal returns from the bay widths.
export const regentEdge: ShanghaiSite = {
  key: 'regentEdge', ways: [], requires: [113520430, 956369929],
  build(lots, material) {
    const { g, outline, finish, group } = block('Regent Pudong podium edge', [601.025, 1897.025], lots, material);
    const pad = outline(956369929), a = pad[0], b = pad[pad.length - 1];
    const axis = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const podium = localFace((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, axis);
    const granite = finish('honed stone base', 0x726d64, .036, .61, .09);
    const bronze = finish('recessed bronze', 0x433d39, .332, .312, .081);
    const metal = finish('folded stainless steel', 0x88949b, .469, .282, .164);
    const edge = finish('satin rail', 0xd1d9dd, .36, .286, .077);

    // The court and the wing stop at -.064 and +.003 in the original
    // podium frame. Recess the foundation behind both slab edges, including
    // the east dining bay. Keep the 2 m footway and both service ends clear.
    function returns(inset: number): Plan {
      const wing = 35.36 - inset, side = 18.96 - inset, gate = 17.62 - inset;
      const near = 41.92 - inset, far = 46.79 + inset, rear = 49.65 - inset;
      return [[wing, 11.79 - inset], [side, 11.79 - inset], [side, near], [gate, near],
        [gate, far], [side, far], [side, rear], [-side, rear], [-side, far],
        [-gate, far], [-gate, near], [-side, near]];
    }
    function base(plan: Plan, bottom: number, top: number) {
      g.extrude({ points: plan.map(([x, z]) => planPoint(podium, x, z)) }, bottom, top - bottom, granite);
    }
    base([[-23.33, -18.89], [35.36, -19.72], ...returns(0), [-18.96, 3.87], [-22.91, 3.84]],
      -1.002 + .65, -.06);
    base([[-18.94, .024], [19.05, .024], [19.05, -2.908], [35.34, -2.908],
      ...returns(.02)], -.065, .008);

    // The gallery slab runs from 5.208 to 5.55. Dress only that strip;
    // leave both rows of clear glass and the central stone portal exposed.
    function fascia(x: number, z: number, turn: number, width: number, bays: number, left = 0, right = 0) {
      const [u, v] = planPoint(podium, x, z);
      const face = localFace(u, v, axis + turn);
      const span = width - left - right, centre = (left - right) / 2;
      panel(g, face, [span, .348, .106], [centre, 5.379, .05], bronze);
      const pitch = width / bays;
      for (let i = 0; i < bays; i++) {
        const lo = i * pitch + (i === 0 ? left : 0), hi = (i + 1) * pitch - (i === bays - 1 ? right : 0);
        panel(g, face, [hi - lo - .032, .24, .064], [(hi + lo - width) / 2, 5.38, .131], metal);
      }
      for (const h of [5.237, 5.522]) {
        panel(g, face, [span - .008, .036, .098], [centre, h, .137], edge);
      }
    }
    // Clip the terminal panels against the jade portal and the two
    // perpendicular returns without moving the joints off the mullions.
    fascia(-13.5295, 0, Math.PI, 10.981, 5, .559, .018);
    fascia(13.5295, 0, Math.PI, 10.981, 5, .19, .559);
    fascia(19.02, -1.4695, Math.PI / 2, 2.932, 2);
    fascia(27.2335, -2.939, Math.PI, 16.42, 7);
    fascia(35.447, 4.4605, -Math.PI / 2, 14.792, 6);
    fascia(27.2335, 11.86, 0, 16.42, 7, .215);
    for (const [x, z, s, t] of [[19.02, -2.939, -1, -1], [35.447, -2.939, 1, -1], [35.447, 11.86, 1, 1]]) {
      panel(g, podium, [.185, .336, .185], [x + s * .082, 5.379, z + t * .082], metal);
    }
    return group();
  },
};

// The 41F swimming hall separates the original hotel and the residences.
// The numbers below are UV rows in the exported glass, not floor numbers.
// https://www.hines.com/properties/21st-century-tower-shanghai
// https://www.ihg.com/regent/hotels/cn/zh/shanghai/shasd/hoteldetail/regent-residences-shanghai
// https://www.guandian.cn/article/20110627/110778.html
const glassRoot = 'riverfront-20261226/authored/pudong/regentPudong/Regent Shanghai Pudong ';
const roomLight = `
  // Leave the service floors, clear pool windows and office panes alone.
  if (cityNight > 0. && pdCell.y >= 25. && (pdCell.y < 35. || (pdCell.y >= 37. && pdCell.y < 49.))) {
    float home = step(37., pdCell.y);
    float address = clamp(pdCell.x, 0., 111.999);
    float faceIndex = floor(address / 28.);
    float u = mod(address, 28.);
    float endBay = step(22., u);
    float corner = 1. - step(6., u) + endBay;
    // Four panes match the modelled 37F room. Estimate two bays for a
    // living room and share the light round both returns of a corner.
    float span = mix(4. + home * 4., 6., corner);
    float room = (u - mix(6., endBay * 22., corner)) / span;
    float suite = mix(faceIndex * 4. + floor(room), 16. + mod(faceIndex + 3. * endBay, 4.), corner);
    vec2 key = vec2(suite + 19., floor(pdCell.y) + 8.);
    float occupied = smoothstep(.48, .78, pdNoise(key) - .12 * home);
    float intensity = mix(mix(.37, .25, home), occupied, pdResolution);
    float draw = pdNoise(key + vec2(9., 15.));
    float gap = .04 + draw * .32;
    float x = fract(room), y = fract(pdCell.y);
    float shade = smoothstep(gap - .018, gap + .018, abs(x - .5));
    float fold = cos(pdCell.x * 44. + 3. * draw) * (1. - smoothstep(.025, .083, pdPixel.x));
    float desk = 1. / (1. + 92. * pow(abs(x - .33), 2.) + 38. * pow(abs(y - .38), 2.));
    float light = mix(.48 + .43 * y + .64 * desk, .73 + .11 * fold, shade);
    vec3 tint = mix(vec3(1., .48, .23), vec3(1., .77, .48), pdNoise(key + vec2(17., 4.)));
    pdLight = pdCurtain * tint * (.005 + mix(.235, .144, home) * intensity * mix(.77, light, pdSharp));
  }
`;

// Install after restoring the two curtain materials. The existing shader
// adds city reflections after this point and still owns the daylight glass.
export function applyRegentPudongGlazing(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  const key = id === glassRoot + 'hotel glazing' ? 'pudong-glass-guestbay-v1'
    : id === glassRoot + 'flush corners' ? 'pudong-glass-laminate-v1' : undefined;
  if (!key) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== id ||
    m.userData.spaceShaderKey !== key || !mesh.geometry.hasAttribute('uv')) return;
  finishes.push(() => {
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      if (shader.uniforms.pdGrid) shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + roomLight);
    };
    m.customProgramCacheKey = () => 'pudong-regent-upper-glass-v1';
  });
}

// Only the exposed edges of the existing three-plane aluminium profiles.
// Keep the four central bays, continuous dark corners and both clear rooms
// in the original regentPudong frame. Return depths follow the GLB faces.
export const regentPudongFacadeDetail: ShanghaiSite = {
  key: 'regentPudongFacadeDetail', ways: [], requires: [113520430, 956369929],
  build(lots, material, _font, _roads, _map, source) {
    const { g, outline, finish, group } = block('Regent Pudong upper reveals', [601.025, 1897.025], lots, material);
    const [ne, nw, sw, se] = outline(113520430);
    const axis = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
    const tower = localFace(0, 0, axis);
    const silver = new Members(g, finish('satin folds', 0xd1d9dd, .36, .286, .077));
    const bronze = new Members(g, finish('bronze folds', 0x433d39, .332, .312, .081));
    const rx = 21.5, rz = 21.3;
    for (const [side, x, z, turn, half] of [
      ['west', -rx, 0, Math.PI / 2, rz], ['east', rx, 0, -Math.PI / 2, rz],
      ['north', 0, -rz, Math.PI, rx], ['south', 0, rz, 0, rx],
    ] as const) {
      const face = localFace(...planPoint(tower, x, z), axis + turn);
      const unit = half / 14;
      for (let row = 0; row < 24; row++) {
        const y = row < 10 ? 109.8 + row * 3.72 : row === 10 ? 147 : row === 11 ? 151.2
          : 156.01 + (row - 12) * (200.21 - 156.01) / 12;
        // At 37F the west bedroom occupies four panes. FLARE turns round
        // the northwest corner and ends at the seventh north mullion.
        const bedroom = side === 'west' && row === 7;
        const poolWest = side === 'west' && row === 11;
        const poolNorth = side === 'north' && row === 11;
        function fold(m: Members, a: number, b: number, h: number, start: number, end: number) {
          m.quad(face(a, y + h, start), face(a, y + h, end), face(b, y + h, end), face(b, y + h, start));
        }
        function centre(left: number, right: number) {
          // Seat the returns inside the 233 mm bronze posts. A narrower
          // mullion leaves the last folded end visible beside the pool.
          const a = left * unit + .11, b = right * unit - (right === 7 ? 0 : .11);
          const back = row === 10 ? -.11 : 0;
          fold(silver, a, b, .018, .032, back);
          fold(bronze, a, b, .147, .109, .032);
          fold(bronze, a, b, .199, .032, .109);
          fold(silver, a, b, .598, .147, .032);
          fold(silver, a, b, .678, back, .147);
          if (right === 7) {
            const cap = (m: Members, lo: number, hi: number, inner: number, outer: number) =>
              m.quad(face(b, y + lo, inner), face(b, y + hi, inner), face(b, y + hi, outer), face(b, y + lo, outer));
            cap(bronze, .147, .199, .032, .109);
            cap(silver, .598, .678, .032, .147);
          }
        }
        if (bedroom) {
          centre(-8, -4);
          centre(0, 8);
        } else centre(poolWest ? 4 : -8, poolNorth ? 7 : 8);
        for (const sign of [-1, 1]) {
          if ((sign < 0 && poolWest) || (sign > 0 && poolNorth)) continue;
          const a = sign < 0 ? -half : 8 * unit + .11;
          const b = sign < 0 ? -8 * unit - .11 : half;
          fold(bronze, a, b, 0, .064, 0);
          fold(bronze, a, b, .092, 0, .064);
        }
      }
    }
    silver.flush();
    bronze.flush();
    const result = group();
    if (source === 'blender') followPudongDetail(result.children, glassRoot + 'aluminium blades', 1268, 1698);
    return result;
  },
};
