import { MeshStandardMaterial, Vector4, type Mesh } from 'three';
import { between, block, counterclockwise, front, length, panel, planPoint, wall, type Face } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Servcorp describes the double glazing and separate revolving entrance.
// Valspar documents the extruded Citibank White Silver curtain-wall trim.
// https://www.servcorp.com.cn/zh/locations/shanghai/citigroup-tower/
// https://myaccount.valsparcoilextrusion.com/opencms/export/sites/coilextrusion/galleries/pdfs/resources/Valspar_Global_Projects_Book.pdf#page=53
export const citiEdge: ShanghaiSite = {
  key: 'citiEdge', ways: [], requires: [164970991, 446935273],
  build(lots, material) {
    const { g, outline, finish, group } = block('Citigroup recessed lobby glazing', [-307.95, 1958], lots, material);
    const base = counterclockwise(outline(164970991));
    const entry = front(base[1], base[2]);
    const door: Face = (x, y, d = 0) => entry(x - 11.5, y, -6.2 + .38 + d);
    const silver = finish('Pearl silver extrusion', 0xe0e4e2, .52, .28, .113);
    const edge = finish('Anodised return', 0x83979d, .49, .34, .073);
    const seal = finish('Recessed pressure seals', 0x233438, .19, .57, .015);
    const glass = architecturalGlass(finish('Outer lights', 0x9fced4, .15, .16, .001));

    // Retain the existing inner sheet at -380 mm. The outer light is
    // captured in dark rebates behind the silver snap caps. Profiles and
    // intermediate pane divisions are estimated within the original bays.
    function light(a: number, b: number, low: number, high: number) {
      const w = b - a, h = high - low, x = (a + b) / 2, y = (low + high) / 2;
      const span = [planPoint(door, b - .014, -.104), planPoint(door, a + .014, -.104)];
      wall(g, span, low + .013, high - .013, glass, span, false);
      for (const s of [-1, 1]) {
        const u = x + s * (w / 2 - .016);
        panel(g, door, [.043, h, .078], [u, y, -.093], seal);
        panel(g, door, [.024, h - .006, .052], [u + s * .008, y, -.035], silver);
        const v = y + s * (h / 2 - .016);
        panel(g, door, [w - .066, .041, .074], [x, v, -.096], seal);
        panel(g, door, [w - .036, .024, .059], [x, v + s * .008, -.039], silver);
      }
    }

    // Fixed sidelights at the drum and beyond the paired swing doors.
    // Only the fanlight crosses a swing bay, above its existing closer.
    for (const side of [-1, 1]) {
      for (const [left, right] of [[2.14, 3.29], [3.29, 5.69], [5.69, 6.72]]) {
        const a = (side < 0 ? -right : left) + .054, b = (side < 0 ? -left : right) - .054;
        const swing = left === 3.29;
        if (!swing) {
          light(a, b, .514, 3.413);
          panel(g, door, [b - a, .112, .084], [(a + b) / 2, .448, -.047], silver);
          panel(g, door, [b - a, .085, .075], [(a + b) / 2, 3.478, -.048], edge);
        }
        light(a, b, swing ? 3.625 : 3.548, 4.176);
        panel(g, door, [b - a, .066, .285], [(a + b) / 2, 4.179, -.144], edge);
      }

      // Extend the glazed return to the last full original mullion either
      // side of the portal. Split the wider bays without duplicating posts.
      const width = length(base[1], base[2]) / 2 + 11.6;
      const count = Math.round(width / 4.92), pitch = width / count;
      let start = 6.72 + .054;
      for (let i = 0; i < count; i++) {
        const j = side < 0 ? i : count - 1 - i;
        const axis = side * (23.1 - (j + .5) * pitch);
        if (axis <= start) continue;
        const end = axis - .164, mid = (start + end) / 2;
        const x = side * mid;
        panel(g, door, [end - start, .154, .365], [x, .444, -.204], edge);
        panel(g, door, [end - start, .078, .057], [x, .47, -.016], silver);
        panel(g, door, [end - start, .13, .316], [x, 3.48, -.195], edge);
        panel(g, door, [end - start, .067, .065], [x, 3.48, -.009], silver);
        panel(g, door, [end - start, .097, .359], [x, 4.159, -.206], edge);
        for (const [bottom, top] of [[.519, 3.418], [3.542, 4.116]]) {
          const h = top - bottom, y = (bottom + top) / 2;
          panel(g, door, [.086, h + .007, .346], [x, y, -.215], edge);
          panel(g, door, [.056, h, .07], [x, y, -.012], silver);
          light(x - (end - start) / 2, x - .042, bottom, top);
          light(x + .042, x + (end - start) / 2, bottom, top);
        }
        start = axis + .164;
      }
    }
    return group();
  },
};

// The original curtain wall in waterfront.citigroup leaves .24 m at each
// end of its twelve fin bays. Each bay contains two panes.
const bays = 12;
const panePitch = (width: number) => (width - .48) / (2 * bays);
const screenId = 'lujiazui-20261219/authored/pudong/citigroup/Citigroup Tower southwest screen';

// The exported southwest sheet has its own glass material. Set its room
// grid after restoration, leaving the metre UVs used by the media art intact.
export function applyCitiGlazing(mesh: Mesh, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== screenId) return;
  const m = mesh.material, uv = mesh.geometry.getAttribute('uv');
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== screenId ||
    m.userData.spaceShaderKey !== 'pudong-glass-citi-v1' || !uv) return;
  let left = Infinity, right = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i);
    left = Math.min(left, x);
    right = Math.max(right, x);
  }
  const width = panePitch(right - left);
  if (!(width > 0)) return;
  finishes.push(() => {
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      const grid = shader.uniforms.pdGrid;
      if (grid?.value instanceof Vector4) grid.value = grid.value.clone().setX(width);
    };
  });
}

// In the west view the silver blades are on the face below the Citi sign.
// There are 24 lights across the glazed field but only 12 wide fin bays.
// https://www.citigroup.com/global/about-us/global-presence/china
// https://www.caomeiheqiezi.com/pudongxinqu/huaqijituandasha.html
// https://www.joywayled.cn/news/374.html
// Blade depths, tilt and spacing are estimates within the exported fins.
export const citiFacadeDetail: ShanghaiSite = {
  key: 'citiFacadeDetail', ways: [], requires: [446935273],
  build(lots, material) {
    const { g, outline, finish, group } = block('Citigroup river facade', [-307.95, 1958], lots, material);
    const ring = counterclockwise(outline(446935273));
    const silver = new Members(g, finish('white silver extrusions', 0xc5d1d7, .48, .29, .068));
    const dark = new Members(g, finish('anodised returns', 0x354951, .39, .39, .038));
    const sill = 18.4, height = 139.6, pitch = height / 34;
    const southwest = front(ring[2], ring[3]);
    const pane = panePitch(length(ring[2], ring[3])), half = bays * pane;

    // Roll each exposed edge back to the glazing. The existing slab ends
    // interrupt the vertical profile and cover both horizontal ends.
    const upright = (f: Face, u: number, width: number, out: number, cap: Members) => {
      const a = u - width / 2, b = u + width / 2;
      const strip = (m: Members, x0: number, d0: number, x1: number, d1: number) =>
        m.quad(f(x0, sill, d0), f(x1, sill, d1), f(x1, sill + height, d1), f(x0, sill + height, d0));
      strip(dark, a, -.018, a, out);
      strip(cap, a, out, b, out);
      strip(dark, b, out, b, -.018);
    };
    for (let j = 0; j < bays; j++)
      upright(southwest, (2 * j + 1) * pane - half, .071, .163, silver);

    // The baked vertical fins stop just short of each slab. Continue
    // their narrow fixing channels through those gaps, behind the caps.
    for (let j = 0; j <= bays; j++)
      panel(g, southwest, [.118, height, .17], [2 * j * pane - half, sill + height / 2, .429], silver.material);

    // A narrow opaque return at the south end. Stay clear of the 43.2 m
    // media rectangle, the last fin and both levels of the crown grille.
    const edge = 43.2 / 2 + .22, end = half - .11;
    upright(southwest, (edge + end) / 2, end - edge, .081, dark);

    // Three folded sunshades hang from the main fins in each bay. Span
    // through their solid sections rather than repeat caps at every fin.
    const blade = (m: Members, y0: number, d0: number, y1: number, d1: number) =>
      m.quad(southwest(-half, y0, d0), southwest(half, y0, d0),
        southwest(half, y1, d1), southwest(-half, y1, d1));
    for (let floor = 1; floor <= 34; floor++) {
      for (let j = 0; j < 3; j++) {
        const y = sill + floor * pitch - .57 - j * .72;
        blade(dark, y + .042, .372, y - .039, .851);
        blade(silver, y - .039, .851, y + .022, .879);
        blade(silver, y + .022, .879, y + .097, .372);
        blade(dark, y + .097, .372, y + .042, .372);
      }
    }

    // At Aurora Plaza the glass stops before an open maintenance recess.
    // The shared blue office glass uses 1.51 m panes centred on each face.
    // Keep its grid and the exposed slabs in the cut untouched.
    const cut = between(ring[0], ring[3], .215);
    const northwest = front(ring[3], cut), span = length(ring[3], cut);
    const spacing = 1.51, last = Math.floor((span / 2 - .1) / spacing);
    for (let j = -last; j <= last; j++)
      upright(northwest, j * spacing, .069, .177, dark);
    silver.flush();
    dark.flush();
    return group();
  },
};
