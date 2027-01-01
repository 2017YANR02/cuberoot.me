import { CylinderGeometry, ExtrudeGeometry, Shape, Vector2, type Material } from 'three';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, corners, localFace, onFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { shanghaiShape } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { huabinAsphalt } from './space-shanghai-huabin-garden-paths';
import { gateHouse } from './space-shanghai-huabin-gate-house';
import {
  huabinGateParts as parts, huabinGatePoint, huabinGateRamps, huabinGateSlabs, huabinKioskOutline,
} from './space-shanghai-huabin-gate-plan';
import { gateScript } from './space-shanghai-huabin-gate-script';
import { forecourtTree } from './space-shanghai-huabin-gate-trees';
import { huabinRoadLevel, huabinStreetSlope } from './space-shanghai-huabin-street-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Stationing along the south access lane, OSM way/499565654. The entrance
// faces the shops across that lane. A separate small kiosk faces Longwu Road.
// See design/space/references/huabin-gate.md for the two street views.
const anchor = huabinGatePoint(0, 0);

export const huabinGateSites: ShanghaiSite[] = [{
  key: 'huabinGate', ways: [], requires: [544164098],
  build(lots, material, font) {
    const { g, finish, group } = block('Huabin Jiayuan south gate', anchor, lots, material);
    // Use the same botanical atlas as the garden behind the gate. The
    // block already owns the world origin, so the plot stays in its frame.
    const plot = new Plot(material, font, 0, 0, 'Huabin forecourt');
    const plants = new Plants(plot);
    plot.surface('bark-ridge', 'bark', 0x685344, .01, .91, .022);
    plot.surface('binding', 'bark', 0xab9471, .012, .905, .041);
    const f = localFace(0, 0, huabinStreetSlope);
    const box = (m: Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m);
    const solid = (m: Material, part: typeof parts.house, y: number, h: number) =>
      box(m, part.x, y, part.z, part.w, h, part.d);
    // Let the lettering and lanterns light up at dusk. Keep the stone
    // backing free of the Pudong tower finishes' built-in facade uplights.
    const rose = plot.surface('Rose granite', 'concrete', 0x906e65, .074, .378, .102);
    const base = plot.surface('Dark granite', 'concrete', 0x584344, .12, .43, .043);
    const brick = exteriorFinish(finish('Brown brick', 0x81635a, .038, .81, .068), 'brick');
    const trim = plot.surface('Sandstone coping', 'concrete', 0xe4d8c1, .048, .72, .071);
    const glass = regentGlass(finish('Porch glazing', 0x687f86, .16, .217, .024));
    const lining = finish('Blue grey lining', 0x3d535b, .217, .234, .088);
    const frosted = finish('Pale transoms', 0xbac6be, .125, .319, .16);
    const iron = finish('Black painted iron', 0x292c2e, .35, .34, .038);
    const steel = plot.surface('Satin steel', 'steel', 0xc5d0d7, .364, .249, .086);
    const opal = finish('Warm lantern diffusers', 0xffe5b9, .09, .43, 1.53);
    const city = civicFinishes(finish);
    const paving = city('fine-grey-pavers');
    const road = plot.surface('asphalt', 'asphalt', ...huabinAsphalt);
    const gutter = plot.surface('gutter', 'concrete', 0xada79f, .035, .842, .054);
    const gold = new Members(g, finish('Raised gold script', 0xffd77e, .434, .257, .36));
    const bronze = new Members(g, finish('Bronze letter edges', 0x754621, .56, .38, .069));
    const greens = bedding(finish('Underplanting', 0x648146, .018, .87, .053));
    const bark = finish('Tree bark', 0x73604f, .018, .89, .055);

    const surface = { road, paving, concrete: gutter };
    for (const { left, right, back, front, thickness, top, finish } of huabinGateSlabs)
      box(surface[finish], (left + right) / 2, top - thickness / 2, (back + front) / 2,
        right - left, thickness, front - back);
    for (const { point, level } of huabinGateRamps) {
      // The broad end stands 266 mm above the lawn. Keep the underside
      // level below the soil rather than leaving a slot under the paving.
      const bottom = level(1) - .061;
      const slope: Face = (u, y, z = 0) => {
        const [x, d] = point(u, -z), top = level(-z);
        return f(x, top + y * (top - bottom), d);
      };
      panel(g, slope, [1, 1, 1], [.5, -.5, -.5], paving);
    }
    const { back: rear, front } = huabinGateSlabs[0];
    const run = front - rear, middle = (front + rear) / 2;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 16; j++) {
        const z = rear + run * (j + .5) / 16;
        box(trim, side * 3.674, .15, z, .146, .114, run / 16 - .009);
        box(gutter, side * 3.475, huabinRoadLevel - .012, z, .247, .033, run / 16 - .011);
      }
      box(base, side * 3.809, .201, middle, .067, .006, run);
      box(base, side * 3.589, huabinRoadLevel + .006, middle, .026, .008, run);
      // Short cast grates sit flush in the concrete gutter.
      for (const z of [5.4, -2.67]) {
        box(iron, side * 3.473, huabinRoadLevel + .005, z, .213, .008, .578);
        for (let j = 0; j < 9; j++)
          box(steel, side * 3.473, huabinRoadLevel + .01, z + (j - 4) * .061, .19, .007, .025);
      }
    }

    // The low, gently crowned stone wall on the right continues across
    // the full depth of the sign.
    const { inscription, fence, wing } = parts;
    const bevel = .012, centre = inscription.x, half = inscription.w / 2 - bevel;
    const sign: Face = (x, y, z = 0) => f(centre + x, y, z);
    const crown = (x: number) => inscription.height - bevel - .194 * (1 - Math.cos(Math.PI * x / half));
    const profile: Plan = [[-half, .306 + bevel], [half, .306 + bevel]];
    for (let i = 0; i <= 24; i++) {
      const x = half * (1 - i / 12);
      profile.push([x, crown(x)]);
    }
    // Three samples straddling either cosine inflection lie on one line.
    // Strip those points before the tessellator cuts the front and back.
    const body = new Shape(corners(profile).map(([x, y]) => new Vector2(x, y)));
    const depth = inscription.d - 2 * bevel;
    onFace(g, sign, new ExtrudeGeometry(body, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 })
      .translate(0, 0, inscription.z - depth / 2), rose);
    box(base, centre, .256, inscription.z + .002, inscription.w + .052, .115, inscription.d + .054);
    gateScript(sign, gold, bronze);
    gold.flush();
    bronze.flush();

    // The short opening at the end of the stone is filled with dark iron.
    // The neighbouring wall returns into a planted strip beside the tower.
    solid(rose, wing, 1.115, 1.83);
    box(base, wing.x, .256, wing.z, wing.w + .033, .118, wing.d + .042);
    solid(rose, parts.returnWall, 1.121, 1.842);
    for (let i = 0; i < 5; i++) {
      const x = fence.x + (i - 2) * .143;
      box(iron, x, 1.135, fence.z - .002, .033, 1.907, .033);
      onFace(g, f, new CylinderGeometry(.004, .041, .117, 5).translate(x, 2.14, fence.z - .002), iron);
    }
    for (const h of [.45, 1.79, 1.91]) solid(iron, fence, h, .038);
    // The stone bed is visible from the garden, behind the inscription.
    // Set the soil below the edge and return the coping at both ends.
    const { x: bx, z: bz, w: bw, d: bd } = parts.bed;
    solid(base, parts.bed, .237, .083);
    box(rose, bx, .351, bz, bw - .04, .157, bd - .04);
    box(bark, bx, .439, bz, bw - .19, .028, bd - .19);
    for (const side of [-1, 1]) {
      box(base, bx + side * (bw - .118) / 2, .449, bz, .118, .058, bd);
      const z = bz + side * (bd - .118) / 2;
      for (let i = 0; i < 5; i++) {
        const width = (bw - .236) / 5;
        box(base, bx + (i - 2) * width, .45, z, width - .006, .06, .118);
      }
    }
    for (let i = 0; i < 8; i++)
      plants.bush(...f(4.628 + i * .67, .468, -1.55 + .16 * Math.cos(i)), .738, .56, i % 4 === 1);
    plants.tree('camphor', ...f(5.134, .447, -1.4), 4.57, 1.51, false, true);
    plants.tree('plane', ...f(8.061, .443, -1.542), 5.07, 1.64, false, true);

    const ivory = regentFinish(finish('Illuminated reveals', 0xe4d9c6, .04, .713, .165), 'solid');
    gateHouse(g, f, { brick, base, trim, glass, lining, frosted, iron, steel, opal, greens, ivory });

    // Paired street lanterns and stone tree boxes seen from the shop lane.
    for (const { x, z, w } of parts.lamps) {
      const drum = (m: Material, y: number, h: number, a: number, b = a) =>
        onFace(g, f, new CylinderGeometry(a, b, h, 12).translate(x, y, z), m);
      drum(iron, .359, .322, .077, w / 2);
      drum(iron, 1.762, 2.53, .032, .048);
      drum(iron, 3.074, .213, .104, .046);
      drum(opal, 3.297, .24, .27, .103);
      drum(iron, 3.422, .063, .294, .271);
      for (let j = 0; j < 5; j++) {
        const a = 2 * Math.PI * j / 5;
        g.beam(f(x + .099 * Math.cos(a), 3.171, z + .099 * Math.sin(a)),
          f(x + .273 * Math.cos(a), 3.416, z + .273 * Math.sin(a)), .016, iron);
      }
    }
    for (const p of parts.trees) {
      const { x: tree, z: at } = p;
      box(base, tree, .221, at, 1.262, .052, 1.262);
      box(gutter, tree, .393, at, 1.29, .309, 1.29);
      solid(base, p, .548, .026);
      box(bark, tree, .562, at, 1.159, .015, 1.159);
      forecourtTree(plot, plants, f, tree, at);
    }

    // A semicircular glass face and matching overhanging roof distinguish
    // the small stainless steel kiosk beside Longwu Road.
    const { x: east, z: south, curve } = parts.kiosk;
    const [cx, cz] = planPoint(f, east + curve, south);
    function booth(m: Material, lo: number, hi: number, radius: number) {
      const points = huabinKioskOutline(radius).map(([x, z]) => planPoint(f, x, z));
      const shell = new ExtrudeGeometry(shanghaiShape({ points }), { depth: hi - lo, bevelEnabled: false });
      shell.rotateX(-Math.PI / 2);
      // Keep the caps flat while the steel and glass reflect continuously
      // around the semicircle, all the way round to the straight returns.
      const { position, normal } = shell.attributes;
      for (let i = 0; i < position.count; i++) {
        if (Math.abs(normal.getY(i)) > .5) continue;
        const dx = position.getX(i) - cx, dz = position.getZ(i) - cz;
        const r = Math.hypot(dx, dz);
        if (Math.abs(r - radius) < .0001) normal.setXYZ(i, dx / r, 0, dz / r);
      }
      g.add(shell, m, [0, lo, 0]);
    }
    booth(base, .255, .329, .761);
    booth(steel, .326, 1.182, .773);
    booth(steel, 1.182, 1.243, .807);
    booth(steel, 2.301, 2.507, .772);
    booth(iron, 2.507, 2.539, .932);
    booth(steel, 2.539, 2.722, .978);
    // The shade hides only the curved transom. Keep the rectangular
    // sliding panes on both sides clear, including their upper halves.
    const arc = (r: number, lo: number, hi: number, m = glass, inner = false) => onFace(g, f,
      new CylinderGeometry(r, r, hi - lo, 20, 1, true, inner ? Math.PI : 0, inner ? -Math.PI : Math.PI)
        .translate(east + curve, (lo + hi) / 2, south), m);
    arc(.707, 1.835, 2.301, frosted);
    arc(.697, 1.835, 2.301, frosted, true);
    arc(.751, 1.243, 2.302);
    arc(.778, .329, 1.182);
    const seams = new Members(g, base), rim = new Members(g, steel);
    function band(batch: Members, r: number, lo: number, hi: number) {
      const at = (theta: number, y: number) => f(east + curve + r * Math.cos(theta), y, south + r * Math.sin(theta));
      for (let i = -10; i < 10; i++) {
        const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
        batch.quad(at(a, lo), at(a, hi), at(b, hi), at(b, lo));
      }
    }
    band(seams, .782, .382, .397);
    band(seams, .782, 1.158, 1.174);
    band(rim, .722, 1.825, 1.855);
    band(rim, .696, 1.825, 1.855);
    band(seams, .777, 2.476, 2.495);
    const pane = new Members(g, glass);
    for (const side of [-1, 1]) {
      const sidePoint = (x: number, y: number) => f(east + side * x, y, south + side * .751);
      const left = side < 0 ? -curve : -1.177, right = side < 0 ? 1.177 : curve;
      pane.quad(sidePoint(right, 1.243), sidePoint(right, 2.301), sidePoint(left, 2.301), sidePoint(left, 1.243));
      box(steel, east + curve, .758, south + side * .774, .035, .854, .023);
      for (const post of [-1.174, -.365, .448])
        box(steel, east + post, 1.772, south + side * .748, .062, 1.076, .059);
      for (const y of [1.267, 2.275])
        box(iron, east - .365, y, south + side * .754, 1.62, .05, .027);
      box(steel, east + curve, 2.068, south + side * .709, .029, .474, .056);
    }
    box(lining, east - 1.143, 1.77, south, .058, 1.056, 1.488);
    box(steel, east - 1.102, 1.573, south + .036, .036, .454, 1.231);
    box(frosted, east + .372, 1.27, south, .708, .062, 1.336);
    const seat = new Shape();
    seat.moveTo(-.21, 1.243);
    seat.lineTo(-.24, 1.482);
    seat.quadraticCurveTo(-.285, 1.672, 0, 1.674);
    seat.quadraticCurveTo(.285, 1.672, .24, 1.482);
    seat.lineTo(.21, 1.243);
    onFace(g, (u, y, z = 0) => f(east - .373 + z, y, south - u - .098),
      new ExtrudeGeometry(seat, { depth: .079, bevelEnabled: false, curveSegments: 4 }), lining);
    // Fold the stainless cladding at the two junctions with the side
    // panels. The little rebates follow the curve to the tangent point.
    for (const side of [-1, 1]) {
      const joint = (r: number, y: number, angle: number) =>
        f(east + curve + r * Math.cos(angle), y, south + side * r * Math.sin(angle));
      const a = Math.PI * .35, b = a + side * .012;
      seams.quad(joint(.78, .34, a), joint(.78, 1.172, a),
        joint(.78, 1.172, b), joint(.78, .34, b));
    }
    seams.flush();
    rim.flush();
    pane.flush();
    for (const wall of parts.walls) {
      solid(rose, wall, .918, 1.462);
      box(base, wall.x, .247, wall.z, wall.w + .04, .127, wall.d + .041);
      box(base, wall.x, 1.612, wall.z, wall.w + .019, .028, wall.d + .029);
      box(trim, wall.x, 1.657, wall.z, wall.w + .026, .047, wall.d + .041);
    }
    box(trim, east - .234, 2.988, south, .368, .537, .841);
    box(steel, east - .039, 2.988, south - .12, .03, .484, .544);
    onFace(g, f, new CylinderGeometry(.214, .214, .028, 16).rotateZ(-Math.PI / 2)
      .translate(east - .014, 2.991, south - .12), iron);
    for (let i = -3; i <= 3; i++)
      box(steel, east + .002, 2.991 + .062 * i, south - .12, .011, .017, .466);
    for (let i = 0; i < 13; i++) {
      const x = bx + (i - 6) * .398;
      plants.tuft(leaf.blade, ...f(x, .45, bz - .621), .442, .255 + .073 * Math.cos(i), 3);
    }
    plants.flush();
    g.group.add(...plot.finish().children);
    return group();
  },
}];
