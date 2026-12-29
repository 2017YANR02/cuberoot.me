import { block, panel, planPoint, type Face, type Point } from './space-shanghai-block';
import { hotelStone } from './space-shanghai-hotel-materials';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { hotelDatum, hotelSite } from './space-shanghai-river-wing';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// River Wing only. The rectangular copper hip projects over the four
// recesses of the cruciform sky lounge. Keep the existing signs, straight
// balustrades and lamps. The small lights at the returns follow the night view
// https://dynamic-media-cdn.tripadvisor.com/media/photo-o/32/43/c4/28/caption.jpg?h=1100&s=1&w=1100
// Flashing widths, fixture spacing and brightness are visual estimates.
export const shangrilaDetail: ShanghaiSite = {
  key: 'riverWingRoofReturns', ways: [], requires: [281580982],
  build(lots, material) {
    const { g, finish, group } = block('Shangri-La River Wing roof returns', hotelDatum, lots, material);
    const copper = finish('folded copper', 0x744934, .145, .68, .076);
    const bronze = finish('weathered bronze', 0x53413b, .23, .54, .052);
    const rail = finish('parapet steel', 0x84756a, .43, .42, .079);
    const lamp = finish('recessed lights', 0xffce78, .16, .45, 1.11);

    // Match the slab edges, the hip at 100.02 m and the last post on
    // each face of riverWing(). All dimensions use the same hotel frame.
    const slabU = 15.53, slabV = 13.41, hipU = 23.96, hipV = 14.8;
    const endU = 25.73 + .106, endV = 18.45 + .106;
    const postU = 30.43 / 2, postV = 26.6 / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      // panel() applies hotelSite itself. Only beam endpoints need a transform here.
      const local = (u: number, y: number, v: number): Vec3 => [sx * u, y, sz * v];
      // Close the exposed underside between the stone backing and roof.
      // The upper fold overhangs the skirt and shades the recessed lamps.
      const corner = (out: number) => {
        const insideU = slabU - out, insideV = slabV - out;
        const points: Point[] = [
          [insideU, insideV], [endU + out / 2, insideV],
          [endU + out / 2, slabV + out], [hipU + out, slabV + out],
          [hipU + out, hipV + out], [slabU + out, hipV + out],
          [slabU + out, endV + out / 2], [insideU, endV + out / 2],
        ];
        return { points: points.map(([u, v]) => planPoint(hotelSite, sx * u, sz * v)) };
      };
      g.extrude(corner(.046), 99.045, .937, bronze);
      g.extrude(corner(.156), 99.967, .137, copper);

      // Each handrail dies into the sloping roof, not through to the
      // opposite side. Interpolate posts on the exposed deck only.
      for (const [u, v, du, dv, gaps] of [
        [endU, postV, hipU - endU, 0, 2],
        [postU, endV, 0, hipV - endV, 4],
      ]) {
        const run = Math.hypot(du, dv);
        const slope = (du ? hipU - 16.71 : hipV - 6.39) / (111.98 - 100.02);
        const t = 1 + (slope * (100.585 - 100.02) + .04) / run;
        g.beam(hotelSite(...local(u, 100.585, v)), hotelSite(...local(u + du * t, 100.585, v + dv * t)), .047, rail);
        for (let i = 1; i < gaps; i++) {
          panel(g, hotelSite, [.039, .54, .039], local(u + du * i / gaps, 100.3, v + dv * i / gaps), rail);
        }
      }

      for (const [u, v, du, dv, count] of [
        [hipU, slabV, endU - hipU, 0, 1],
        [slabU, hipV, hipU - slabU, 0, 3],
        [slabU, hipV, 0, endV - hipV, 2],
      ]) {
        for (let i = 0; i < count; i++) {
          const t = (i + .5) / count;
          const centre = (offset: number, y: number) =>
            local(u + du * t + (dv ? offset : 0), y, v + dv * t + (du ? offset : 0));
          panel(g, hotelSite, du ? [.48, .24, .114] : [.114, .24, .48], centre(.091, 99.78), rail);
          panel(g, hotelSite, du ? [.335, .12, .054] : [.054, .12, .335], centre(.166, 99.762), lamp);
        }
      }
    }
    return group();
  },
};

// Same four outward frames as riverWing(), including the mirrored ends.
function elevation(end: boolean, side: number): Face {
  return (u, y, d = 0) => end
    ? hotelSite(side * (25.73 + d), y, -side * u)
    : hotelSite(side * u, y, side * (18.45 + d));
}

// Horizontal folds cross the standing seams of the copper hip. Stop short
// of the corner ribs and split each lower fold around the louvred housing.
function roofFolds(metal: Members, face: Face, end: boolean) {
  const point = (dir: number, y: number, lift: number, inner: boolean) => {
    const t = (y - 100.02) / (111.98 - 100.02);
    const u = 23.96 - 7.25 * t, v = 14.8 - 8.41 * t;
    const half = inner ? (end ? 11.67 : 11.53) : (end ? v : u) - .11;
    return face(dir * half, y, (end ? u - 25.73 : v - 18.45) + lift);
  };
  for (let i = -12; i < 22; i++) {
    const y = 104.39 + .343 * i;
    const edge = (dir: number, inner = false) => [
      point(dir, y, -.026, inner), point(dir, y + .04, .078, inner), point(dir, y + .121, -.026, inner),
    ];
    const run = (a: Vec3[], b: Vec3[]) => {
      for (let j = 0; j < 2; j++) metal.quad(a[j], b[j], b[j + 1], a[j + 1]);
    };
    // On the long elevation the roof passes behind the 4.90 m deep
    // housing before it reaches the top of the frame.
    if (y < (end ? 104.19 : 101.98)) {
      run(edge(-1), edge(-1, true));
      run(edge(1, true), edge(1));
    } else run(edge(-1), edge(1));
  }
}

// Six sloping awnings and six shielded lamps on Fucheng Road. Both end
// windows stay clear. The 2025 hotel view also shows the newer roof sign
// already in the Blender tile. Use the older pictures for the stonework.
// https://www.shangri-la.com/shanghai/pudongshangrila/
// https://www.siadr.com/projectdetails/5d9f3360e4d1cc023747fd7e/
// https://m.winshang.com/news723606.html
// https://commons.wikimedia.org/wiki/File:Shangri-La_Pudong.JPG
// Dimensions are scaled from the two existing bay pitches. Section depths,
// light output and cantilever reach are estimates.
export const shangrilaFacadeDetail: ShanghaiSite = {
  key: 'shangrilaFacadeDetail', ways: [], requires: shangrilaDetail.requires,
  build(lots, material) {
    const { g, finish, group } = block('Shangri-La River Wing frontage', hotelDatum, lots, material);
    const stone = hotelStone(finish('honed stone returns', 0xb99883, .044, .73, .123));
    const shadow = finish('patinated bronze', 0x5e463b, .42, .45, .105);
    const sheet = finish('folded copper edges', 0xa47759, .39, .46, .414);
    const canvas = finish('taupe canvas', 0x806455, .015, .91, .044);
    const opal = finish('warm lenses', 0xffd892, .07, .32, 1.56);
    const frame = new Members(g, shadow), folds = new Members(g, sheet);
    const west = elevation(true, -1);
    // The three broad pools in the night photograph fall on solid piers
    // between the six lights. Limit the wash to the new stone at the base.
    const cutStone = stone.onBeforeCompile;
    stone.onBeforeCompile = (shader, renderer) => {
      cutStone.call(stone, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (hwPos.y < 18.) {
          float rwU = dot(hwPos.xz, vec2(.447759, .894153));
          float rwH = max(0., hwPos.y - 13.);
          float rwAxis = min(abs(rwU), abs(abs(rwU) - 9.16));
          float rwPool = exp(-rwAxis*rwAxis / (2.6 + .9*rwH)) * exp(-.125*rwH);
          totalEmissiveRadiance += cityNight * vec3(1., .462, .123) * (.032 + .463*rwPool);
        }`);
    };
    stone.customProgramCacheKey = () => 'pudong-river-wing-stone-wash-v1';
    // The old stone string projects .362 m at y = 7.69. Keep the underside
    // of the inclined arm above it even at the lower edge of its section.
    const reach = 2.029, hem = 6.441, slope = .829;
    const cloth = (d: number) => hem + (reach - d) * slope;

    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * 4.28;
      // Wall roller, sloping cloth and the short vertical hem. The returning
      // arms land on the existing lintel, above the ground-floor glazing.
      panel(g, west, [3.68, .187, .265], [u, cloth(.071), .071], shadow);
      panel(g, (x, y, d = 0) => west(u + x, cloth(d) + y, d),
        [3.62, .089, 1.96], [0, 0, reach - .98], canvas);
      panel(g, west, [3.636, .232, .075], [u, hem - .103, reach - .014], canvas);
      for (const dir of [-1, 1]) {
        const x = u + dir * 1.586, tip = west(x, hem - .071, reach - .023);
        // The pressed channel closes against the cloth. Bury its two
        // lips and terminate both ends in the roller and front hem.
        const section = (d: number) => [
          west(x - .048, cloth(d) - .036, d), west(x - .014, cloth(d) - .094, d),
          west(x + .014, cloth(d) - .094, d), west(x + .048, cloth(d) - .036, d),
        ];
        const a = section(.109), b = section(reach - .023);
        for (let j = 0; j < 3; j++) frame.quad(a[j], a[j + 1], b[j + 1], b[j]);
        frame.strut(west(x, 6.147, .544), tip, .072);
      }
      panel(g, west, [3.08, .096, .188], [u, 4.883, .229], shadow);

      // Lamp centres interpolate between the head of the middle window
      // and the pool sill. Recess each angled lens under its own visor.
      const c = Math.cos(.48), s = Math.sin(.48);
      const lamp: Face = (x, y, d = 0) => west(u + x, 12.34 + c * y - s * d, .35 + s * y + c * d);
      panel(g, west, [.824, .682, .215], [u, 12.394, .048], sheet);
      panel(g, west, [1.155, .189, .826], [u, 12.636, .353], shadow);
      panel(g, lamp, [.756, .495, .651], [0, 0, 0], shadow);
      panel(g, lamp, [.577, .332, .099], [0, 0, .355], opal);
    }

    // Keep the pool glazing and the six original centre mullions behind
    // independent cut-stone reveals. This row has a wider bay pitch.
    const pitch = 4.58, width = 3.265, opening = 2.552;
    for (let i = 0; i <= 6; i++) {
      const u = (i - 3) * pitch;
      const half = (pitch - width) / 2;
      const l = i === 0 ? -.21 : -half, r = i === 6 ? .21 : half;
      panel(g, west, [r - l, 4.29, .345], [u + (l + r) / 2, 15.267, .542], stone);
      if (i === 6) break;
      const x = u + pitch / 2;
      for (const dir of [-1, 1]) {
        panel(g, west, [(width - opening) / 2, 4.351, .498],
          [x + dir * (width + opening) / 4, 15.262, .616], stone);
      }
      panel(g, west, [opening, .877, .498], [x, 13.525, .616], stone);
      panel(g, west, [opening, 1.57, .498], [x, 16.653, .616], stone);
      panel(g, west, [opening + .108, .088, .528], [x, 13.958, .651], shadow);
      panel(g, west, [opening, .087, .191], [x, 15.485, .489], shadow);
    }
    panel(g, west, [28.58, .218, .45], [0, 13.014, .737], shadow);
    panel(g, west, [28.63, .113, .39], [0, 12.885, .585], sheet);

    // The paired projectors sit on the raised corner ledges. Aim back at
    // the outer strip of stone, keeping the narrow window beside them clear.
    for (const dir of [-1, 1]) for (const offset of [16.97, 17.71]) {
      const x = dir * offset;
      panel(g, west, [.267, .23, .154], [x, 18.229, .078], shadow);
      const aim: Face = (u, y, d = 0) => west(x + u, 18.42 + .8 * y + .6 * d, .146 - .6 * y + .8 * d);
      panel(g, aim, [.368, .278, .264], [0, 0, 0], sheet);
      panel(g, aim, [.293, .067, .192], [0, .151, 0], opal);
    }

    for (const end of [true, false]) for (const side of [-1, 1]) {
      const face = elevation(end, side);
      const span = end ? 26.25 : 30.32, bays = end ? 6 : 5;
      const length = span + 1.44;
      panel(g, face, [length, .156, .41], [0, 88.243, .71], shadow);
      panel(g, face, [length - .089, .09, .286], [0, 88.131, .655], sheet);
      panel(g, face, [length, .129, .333], [0, 99.621, .836], shadow);
      panel(g, face, [length - .104, .084, .189], [0, 99.528, .796], opal);
      for (let i = 0; i <= bays; i++) {
        const u = span * (i / bays - .5);
        panel(g, face, [1.077, .492, .322], [u, 99.018, .338], stone);
        panel(g, face, [1.118, .094, .273], [u, 98.787, .414], sheet);
      }
      // Tie the original seven floodlights to the roof slab below the rail.
      const sign = end ? 23.38 : 23.1;
      for (let i = -3; i <= 3; i++) {
        const u = i * sign / 7;
        panel(g, face, [.409, .063, .377], [u, 100.056, -.086], shadow);
        panel(g, face, [.131, .113, .124], [u, 100.111, -.092], sheet);
      }
      roofFolds(folds, face, end);
    }
    frame.flush();
    folds.flush();
    const result = group();
    for (const mesh of result.children) mesh.castShadow = mesh.name === canvas.name || mesh.name === stone.name;
    return result;
  },
};
