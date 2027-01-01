import { zhangOffice } from './space-shanghai-banks31-laobaidu-zhang-office-plan';
import { localFace, panel, planPoint, type block, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const;
export const storey = 4.287, eaves = 8.907;

export function officeKit(site: ReturnType<typeof block>) {
  const { finish, g } = site;
  const { heading } = zhangOffice;
  const frame = localFace(0, 0, heading);
  const at = (x: number, z: number, a = 0) => localFace(...planPoint(frame, x, z), heading + a);
  const materials = {
    wall: new Members(g, exteriorFinish(finish('Red facing brick', 0x924936, .071, .813, .021), 'brick')),
    coping: new Members(g, finish('Oxide coping', 0x712e23, .099, .727, .017)),
    tile: new Members(g, exteriorFinish(finish('Red pantiles', 0xa64d36, .118, .667, .028), 'tile')),
    plaster: new Members(g, exteriorFinish(finish('Render', 0xd6bd99, .058, .772, .033), 'dash')),
    stone: new Members(g, finish('Buff dressings', 0xead9bc, .115, .681, .059)),
    wood: new Members(g, finish('Oak casing', 0x412920, .115, .617, .013)),
    lead: new Members(g, finish('Wrought iron', 0x3d3d39, .411, .478, .028)),
    pane: new Members(g, curtain(finish('Sash glazing', 0x384245, .145, .24, .009), 'entrance')),
    lamp: new Members(g, finish('Opal glass', 0xffd79d, .091, .483, 1.29)),
    // The ashlar facade shader projects an uplight over the entire plinth.
    // Keep this dressed stone matte. Only the opal lamps light the railings.
    paving: new Members(g, finish('Quay paving', 0x928b80, .063, .802, .029)),
  };
  function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [x, y + h / 2, z], m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, site, at, box, done };
}
export type OfficeKit = ReturnType<typeof officeKit>;

// Paired casements, with the slim upper fanlight in a common opening.
export function sash(k: OfficeKit, f: Face, x: number, y: number, w: number, h: number, panes: number,
  seed: number, trimmed = true) {
  const { wood, coping, plaster, stone, pane, box } = k;
  const l = x - w / 2, r = x + w / 2, t = y + h;
  box(coping, f, x, y - .083, .029, w + .246, h + .197, .127);
  sheet(wood, f, y - .061, t + .047, l - .076, r + .076, .112);
  sheet(pane, f, y, t, l, r, .127, seed, 0, seed + panes, 1);
  for (let i = 0; i <= panes; i++) {
    const u = l + w * i / panes;
    box(wood, f, u, y, .153, .079, h, .093);
    sheet(plaster, f, y, t, u - .014, u + .014, .205);
  }
  for (const [v, size] of [[y, .071], [y + h * .382, .045], [y + h * .747, .112], [t - .067, .067]])
    box(wood, f, x, v, .149, w + .062, size, .112);
  box(stone, f, x, y - .194, .132, w + .457, .176, .383);
  if (!trimmed) return;
  for (const s of both)
    box(plaster, f, x + s * (w / 2 + .159), y - .031, .05, .163, h + .113, .183);
  box(plaster, f, x, t + .066, .068, w + .546, .214, .219);
  box(stone, f, x, t + .015, .123, .266, .316, .194);
  for (const s of both) box(coping, f, x + s * w * .304, y - .328, .118, .186, .147, .268);
}
