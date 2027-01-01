import { CylinderGeometry, IcosahedronGeometry, SphereGeometry, type Material } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { box } from './space-shanghai-huangpu-street-kit';
import { huabinAsphalt } from './space-shanghai-huabin-garden-paths';
import { huabinLongtengAvenue } from './space-shanghai-huabin-street-avenue-road';
import { huabinLongtengTail } from './space-shanghai-huabin-street-avenue-tail';
import { huabinLongtengVerge } from './space-shanghai-huabin-street-avenue-verge';
import { huabinEastBank } from './space-shanghai-huabin-street-bank';
import { huabinLongtengJunction } from './space-shanghai-huabin-street-junction';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { huabinLongruiAprons } from './space-shanghai-huabin-street-longrui-aprons';
import { huabinLongruiArcade } from './space-shanghai-huabin-street-longrui-arcade';
import { huabinLongruiCorner } from './space-shanghai-huabin-street-longrui-corner';
import { huabinLongruiStorefronts } from './space-shanghai-huabin-street-longrui-east';
import { huabinLongruiForecourt } from './space-shanghai-huabin-street-longrui-forecourt';
import { huabinLongruiMarket } from './space-shanghai-huabin-street-longrui-market';
import { huabinLongtengBend } from './space-shanghai-huabin-street-longteng';
import { huabinChunshenSpan } from './space-shanghai-huabin-street-span';
import { huabinLongtengTerraces } from './space-shanghai-huabin-street-terraces';
import { huabinLongtengPromenade } from './space-shanghai-huabin-street-shore';
import { huabinLongtengEsplanade, huabinLongtengGrove } from './space-shanghai-huabin-street-shore-garden';
import { huabinLongtengHawthorn } from './space-shanghai-huabin-street-shore-hawthorn';
import { huabinLongtengInlet } from './space-shanghai-huabin-street-shore-inlet';
import { huabinLongtengLodge } from './space-shanghai-huabin-street-shore-lodge';
import { huabinLongtengNorthLanding } from './space-shanghai-huabin-street-shore-north';
import { huabinLongtengXitai } from './space-shanghai-huabin-street-marina-road';
import { huabinLongtengQuay } from './space-shanghai-huabin-street-shore-quay';
import { huabinLongtengBasin } from './space-shanghai-huabin-street-shore-basin';
import { huabinLongtengCourtyard } from './space-shanghai-huabin-street-shore-courtyard';
import { huabinLongtengMarinaRoad } from './space-shanghai-huabin-street-zhang-south';
import { huabinZhangjiatangRoad } from './space-shanghai-huabin-street-zhang-road';
import { huabinZhangjiatangNorth } from './space-shanghai-huabin-street-zhang-north';
import { huabinZhangjiatangSouth } from './space-shanghai-huabin-street-zhang-bank';
import { huabinZhangjiatangArc } from './space-shanghai-huabin-street-zhang-arc';
import { huabinZhangjiatangPark } from './space-shanghai-huabin-street-zhang-park';
import { huabinTianyaoqiaoCrossing } from './space-shanghai-huabin-street-tian-crossing';
import { huabinTianyaoqiaoFront } from './space-shanghai-huabin-street-tian-front';
import { huabinLonghuaPromenade } from './space-shanghai-huabin-street-longhua';
import { huabinTianyaoqiaoPlaza } from './space-shanghai-huabin-street-tian-plaza';
import { huabinZhangjiatangWalk } from './space-shanghai-huabin-street-zhang-walk';
import { huabinLongtengReach } from './space-shanghai-huabin-street-shore-reach';
import { huabinLongtengPark } from './space-shanghai-huabin-street-shore-park';
import { huabinLongtengPump } from './space-shanghai-huabin-street-shore-pump';
import { huabinLongtengMarinaGrove, huabinLongtengRiparian } from './space-shanghai-huabin-street-shore-riparian';
import { huabinLongtengLodgeSquare } from './space-shanghai-huabin-street-shore-square';
import { huabinLongwuRoad } from './space-shanghai-huabin-street-longwu';
import { huabinLongwuTail } from './space-shanghai-huabin-street-longwu-tail';
import {
  gateDrop, huabinBusLevel, huabinBusStop, huabinCornerArc, huabinForecourts, huabinGateFront as apron,
  huabinGateStation as gate, huabinLampStations,
  huabinLane, huabinLaneProfile, huabinPlanter as pot, huabinPlanterStations, huabinRoadLevel as road,
  huabinShopRoof as shopRoof, huabinStreetBuildings as buildings, huabinStreetLevel as level,
  huabinStreetOrigin as origin, huabinStreetSlope as slope, huabinTreePit as pit, huabinTreeStations,
  huabinWalkGrades, huabinWalkSides,
  type HuabinStreetBuilding,
} from './space-shanghai-huabin-street-plan';
import { huabinStopFurniture } from './space-shanghai-huabin-street-stop';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import { huabinXitaiCorner, huabinXitaiQuay } from './space-shanghai-huabin-street-xitai';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

// See design/space/references/huabin-street.md. The shopfronts run along
// the lane shared with Huaqin. The long edge on Longwu Road is planted.
const lane = localFace(0, 0, slope);
const face = (u: number, v: number, angle = 0) => localFace(...planPoint(lane, u, v), slope + angle);

export const huabinStreetSites: ShanghaiSite[] = [{
  key: 'huabinStreet', ways: [], requires: [544164098],
  build(lots, material, font) {
    const { g, finish, group } = block('Huabin central street and Longwu Road stop', origin, lots, material);
    const city = civicFinishes(finish);
    const batches: Members[] = [];
    function batch(m: Material) {
      const b = new Members(g, m);
      batches.push(b);
      return b;
    }
    const brick = batch(exteriorFinish(finish('Umber tile', 0x825e53, .04, .8, .062), 'brick'));
    const buff = batch(exteriorFinish(finish('Sand tile', 0xd2b699, .045, .77, .061), 'brick'));
    const roof = batch(city('grey-zinc')), stone = batch(city('light-stone'));
    const planting = new Plot(material, font, 0, 0, 'Huabin street trees');
    const pavement = batch(city('fine-grey-pavers'));
    const asphalt = batch(planting.surface('asphalt', 'asphalt', ...huabinAsphalt));
    const iron = batch(city('cast-iron')), silver = batch(city('aluminium-edge'));
    const doors = batch(curtain(finish('Shop windows', 0x708d91, .24, .236, .001), 'entrance'));
    const retail = batch(curtain(finish('Shop displays', 0x70858a, .31, .211, .001), 'gallery'));
    const glass = batch(curtain(finish('Upper windows', 0x496470, .39, .22, .001), 'room'));
    // The lightbox faces brighten with cityNight. Painted markings and
    // the planter slats stay a separate, minimally lit surface.
    const white = batch(finish('Opal signs', 0xf3f1e9, .09, .41, 1.14));
    const red = batch(finish('Scarlet', 0xd73529, .08, .52, .81));
    const green = batch(finish('Jade', 0x00835b, .095, .43, .68));
    const blue = batch(finish('Cobalt', 0x15419a, .1, .4, .38));
    const gold = batch(finish('Amber', 0xffbf2c, .11, .5, .92));
    const paint = batch(finish('Road paint', 0xe6ac36, .03, .85, .075));
    const enamel = batch(city('red-canvas')), wood = batch(city('dark-teak'));
    const paper = batch(city('teak-trim')), shutters = batch(city('vent-louvre'));
    const lamp = batch(city('warm-led'));

    // The fascia projects over the glazed transoms. Each shop has a
    // separate threshold, paired doors and fixed panes on both sides.
    let address = 0;
    type Storefront = 'door' | 'window' | 'display' | 'display-window' | 'shutter';
    function shop(f: Face, x: number, w: number, fascia?: Members, type: Storefront = fascia ? 'display' : 'door') {
      const a = x - w / 2 + .11, b = x + w / 2 - .11;
      const count = w > 6.7 ? 6 : 4, pitch = (b - a) / count;
      if (fascia) {
        box(fascia, f, x, 3.544, .185, w - .043, .935, .416);
        box(iron, f, x, 4.026, .168, w - .018, .059, .501);
        if (type !== 'shutter') box(lamp, f, x, 3.062, .298, w - .53, .035, .057);
      }
      if (type === 'shutter') {
        box(shutters, f, x, 1.636, .098, w - .42, 2.853, .142);
        box(iron, f, x, .257, .163, w - .41, .101, .066);
        return;
      }
      // The shared gallery shader takes metres per pane, the entrance
      // shader one UV cell per panel. Keep the light off the steelwork.
      if (type === 'display' || type === 'display-window')
        sheet(retail, f, level + .05, 3.06, a, b, .039, address * 1.49, 10.299, (address + count) * 1.49, 15.435);
      else sheet(doors, f, level + .05, 3.06, a, b, .039, address, 0, address + count, 1);
      address += count;
      for (let i = 0; i <= count; i++)
        box(iron, f, a + pitch * i, 1.65, .071, .065, 2.84, .12);
      for (const y of [.275, 2.53, 3.045])
        box(silver, f, x, y, .092, b - a + .03, .068, .093);
      if (type === 'door' || type === 'display') {
        for (const sign of [-1, 1]) {
          const u = x + sign * .131;
          box(silver, f, u, 1.31, .203, .032, .72, .044);
          for (const y of [1.02, 1.6]) box(iron, f, u, y, .119, .041, .041, .167);
        }
        box(stone, f, x, level + .027, .295, 2 * pitch + .14, .058, .598);
      }
    }

    const lettering = (f: Face, text: string, x: number, y: number, d: number, size: number, ink: Members) =>
      paintedLetters(g, font, f, text, x, y, d, size, ink);
    function sign(f: Face, x: number, w: number, family: boolean, corner = false) {
      // Continue the stripes around the return. Only the street-facing
      // lightbox occupies the corner, so the two caps cannot overlap.
      const overhang = corner ? .48 : 0;
      box(family ? white : gold, f, x + overhang / 2, 3.556, .24, w + overhang, 1.04, .48);
      box(family ? green : blue, f, x + overhang / 2, family ? 3.923 : 3.983, .244,
        w + overhang, family ? .307 : .181, .488);
      box(blue, f, x + overhang / 2, 3.115, .244, w + overhang, family ? .102 : .165, .488);
      box(lamp, f, x, 3.018, .35, w - .32, .041, .069);
      printSign(g, f, font, family ? '全家FamilyMart' : 'Lianhua',
        [x + (family ? 0 : 2.36), 3.504, .492], family ? 4.42 : 3.35, .432, blue.material);
      if (family) return;
      for (const y of [3.214, 3.88])
        box(white, f, x + overhang / 2, y, .482, w + overhang, .03, .016);
      lettering(f, '联华', x - 2.14, 3.536, .492, .498, blue);
      box(white, f, x, 3.541, .487, .703, .664, .028);
      printSign(g, f, font, 'LH', [x, 3.542, .51], .535, .543, blue.material);
    }
    function windowBands(f: Face, x: number, w: number, count: number, family: boolean) {
      const pitch = (w - .22) / count;
      for (let i = 0; i < count; i++) {
        const a = x + (i - count / 2) * pitch + .04;
        box(family ? green : blue, f, a + pitch / 2 - .04, 1.384, .089, pitch - .08, .149, .016);
        box(family ? blue : gold, f, a + pitch / 2 - .04, 1.368, .104, pitch - .14, .073, .015);
      }
    }

    // 2013-10-03, facing the north side. The low roof wraps around
    // the east end of 544164102, underneath the first residential sill.
    function podium([left, right, front, back]: HuabinStreetBuilding) {
      const mid = (left + right) / 2, v = (back + front) / 2, depth = front - back;
      box(brick, lane, mid, 1.87, v, right - left, 4.16, depth);
      box(roof, lane, mid, 3.976, v, right - left - .11, .06, depth - .14);
      if (front === apron) box(brick, lane, mid, shopRoof - .09, apron - .05, right - left, .18, .167);
      for (const u of [left + .09, right - .09])
        box(brick, lane, u, 4.035, v - .12, .159, .17, depth - .24);
    }
    podium(buildings.east);
    podium(buildings.eastReturn);
    const north = face(0, apron);
    shop(north, -51.2, 7.6, undefined, 'display');
    sign(north, -51.18, 7.56, true);
    windowBands(north, -51.2, 7.6, 6, true);
    const foot = face(-55, -12, Math.PI / 2);
    shop(foot, 0, 8, undefined, 'display-window');
    windowBands(foot, 0, 8, 6, true);
    box(green, foot, 3.73, 3.927, .11, .74, .302, .26);
    box(white, foot, 3.73, 3.48, .11, .74, .586, .26);
    box(blue, foot, 3.73, 3.116, .11, .74, .103, .26);
    const fronts = [undefined, green, enamel, paper, white, white, white];
    fronts.forEach((m, i) => shop(north, -44.6 + i * 5.6, 5.6, m));
    for (const x of [-16.6, -11]) {
      box(green, north, x, 3.696, .408, 5.55, .396, .041);
      box(red, north, x, 3.302, .408, 5.55, .116, .041);
    }
    // The glazed notice bays on the 2013 real estate office. Keep all
    // listings blank, including the narrow illuminated ticker below it.
    const office = -22.2;
    lettering(north, '汇成置换', office, 3.649, .414, .514, green);
    box(iron, north, office, 3.145, .413, 5.55, .231, .057);
    box(red, north, office, 3.159, .448, 5.28, .044, .018);
    for (const side of [-1, 1]) {
      const pane = office + side * 2.02;
      for (let i = -1; i <= 1; i++) {
        const u = pane + i * .369;
        box(iron, north, u, 1.793, .059, .359, 1.125, .022);
        for (let j = 0; j < 4; j++) box(paper, north, u, 1.393 + j * .269, .078, .32, .235, .021);
      }
      box(stone, north, pane, .766, .066, 1.13, .793, .028);
      box(green, north, pane, .456, .088, 1.13, .104, .024);
    }
    shop(north, -5.15, 6.1, undefined, 'display');
    shop(north, .95, 6.1, undefined, 'display-window');
    // Venetian blinds at the southeast corner, framed in bright metal.
    box(shutters, north, .95, 1.407, .059, 5.86, 2.181, .028);
    for (let j = -2; j <= 2; j++)
      box(silver, north, .95 + j * 1.47, 1.628, .11, .094, 2.783, .087);
    for (const x of [-5.15, .95]) windowBands(north, x, 6.1, 4, false);
    sign(north, -2.1, 12.2, false, true);
    const end = face(4, apron, -Math.PI / 2);
    for (const x of [3.04, 9.12, 15.2]) shop(end, x, 6.08, undefined, x < 12.14 ? 'display-window' : 'window');
    for (const x of [3.04, 9.12]) windowBands(end, x, 6.08, 4, false);
    sign(end, 6.07, 12.14, false);

    // The red-brown three-storey corner and lower buff section recur on
    // both sides of the street. Keep the cross street and alley mouths open.
    function upper(f: Face, width: number, cols: number, floors: number) {
      const pitch = width / cols, w = Math.min(3.72, pitch * (floors === 3 ? .73 : .82));
      for (let row = 1; row < floors; row++) {
        const y = 4.61 + (row - 1) * 3.47, h = row === 2 ? 2.67 : 2.04;
        for (let i = 0; i < cols; i++) {
          const x = (i + .5) * pitch - width / 2;
          const key = address++;
          box(iron, f, x, y + h / 2, .023, w + .156, h + .174, .082);
          sheet(glass, f, y, y + h, x - w / 2, x + w / 2, .07, key, row, key + 1, row + 1);
          for (const j of [-1, 1]) box(iron, f, x + j * w / 4, y + h / 2, .09, .056, h, .061);
          box(iron, f, x, y + h - .4, .092, w, .063, .07);
          box(roof, f, x, y - .077, .098, w + .25, .087, .193);
        }
      }
    }
    function terrace([left, right, v, back, floors]: HuabinStreetBuilding,
      bays: number, returns: 'left' | 'right' | 'both', paints: Members[] = []) {
      const w = right - left, pitch = w / bays, depth = Math.abs(back - v);
      const f = face((left + right) / 2, v, v < 0 ? 0 : Math.PI);
      const m = floors === 3 ? brick : buff, top = floors === 3 ? 11.29 : 7.65;
      box(m, f, 0, top / 2 - .21, -depth / 2, w, top + .16, depth);
      box(roof, f, 0, top - .102, -depth / 2, w - .22, .078, depth - .22);
      for (const sign of [-1, 1]) {
        box(m, f, 0, top + .091, -depth / 2 + sign * (depth / 2 - .094), w, .46, .191);
        box(m, f, sign * (w / 2 - .095), top + .087, -depth / 2, .19, .455, depth - .396);
      }
      for (let i = 0; i < bays; i++) {
        const x = -w / 2 + pitch * (i + .5);
        const shutter = v < 0 && floors === 2 && i === 3;
        shop(f, x, pitch, paints[i], shutter ? 'shutter' : undefined);
        if (floors === 2 && i) box(brick, f, x - pitch / 2, 3.74, .131, .39, 7.19, .284);
      }
      upper(f, w, bays, floors);
      upper(face((left + right) / 2, back, v < 0 ? Math.PI : 0), w, bays, floors);
      for (const s of [-1, 1]) {
        if (returns !== 'both' && returns !== (s < 0 ? 'left' : 'right')) continue;
        const side = face(s < 0 ? left : right, v + Math.sign(v) * depth / 2, -s * Math.PI / 2);
        upper(side, depth, Math.max(3, Math.round(depth / 4)), floors);
        if (v === apron && right === buildings.northCorner[1] && s > 0) {
          // A narrow window interrupts the brick wall by the gatehouse.
          // The pale tile course returns around the corner.
          const x = -depth/2 + 3.52;
          box(buff, side, 0, 3.39, .047, depth, .242, .117);
          box(buff, f, w/2 - pitch, 3.39, .049, 2*pitch, .242, .118);
          box(iron, side, x, 1.787, .024, 1.65, 1.14, .084);
          sheet(glass, side, 1.266, 2.315, x-.767, x+.767, .068, 0, 1, 1, 2);
          box(shutters, side, x, 2.152, .083, 1.54, .334, .026);
          box(iron, side, x, 1.793, .094, .068, 1.107, .048);
          box(stone, side, x, 1.203, .087, 1.79, .079, .19);
          box(roof, side, 0, .33, .027, depth, .264, .071);
        } else shop(side, 0, depth * .65, undefined, 'window');
        silver.strut(side(-s * Math.sign(v) * (depth / 2 - .33), .24, .162),
          side(-s * Math.sign(v) * (depth / 2 - .33), top, .162), .135, 7);
      }
    }
    terrace(buildings.northCorner, 5, 'right', [red, brick, iron]);
    terrace(buildings.northShops, 7, 'left', [brick, iron, red, brick, red, iron, red]);
    lettering(north, '黄山菜饭', -112.04, 3.595, .412, .494, white);
    // Red safety stripes across the restaurant doors. The small notices
    // are intentionally blank, as in the glazed notice cases farther east.
    for (const u of [-112.04,-106.82]) {
      for (const dx of [-1.875,-.625,.625,1.875])
        box(enamel, north, u+dx, 1.391, .075, 1.16, .084, .023);
      box(paper, north, u+1.8, 1.845, .061, .323, .435, .028);
      box(roof, north, u+1.8, 2.066, .077, .349, .029, .033);
    }
    // A separate long low roof under 1302204167 at the canal end.
    podium(buildings.west);
    for (let i = 0; i < 11; i++) shop(north, -217 + (i + .5) * 62 / 11, 62 / 11);
    // Huaqin side. The three-storey ends flank the lower tiled middle.
    terrace(buildings.southEast, 3, 'right');
    terrace(buildings.southShops, 6, 'both');
    terrace(buildings.southCorner, 3, 'left');
    terrace(buildings.southWest, 6, 'both', [iron, brick, red, white, iron, brick]);
    terrace(buildings.southRow, 7, 'both', [white, green, brick, iron, red, brick, white]);

    // Kerbs are interrupted at both facing entrances. The inside edge of
    // the northern crosswalk meets the gate team's landing exactly.
    const hedge = city('boxwood');
    const { plants, tree } = streetTrees(planting);
    const { start, walkEnd, end: roadEnd, half, crossing, west, east, skew } = huabinLane;
    box(asphalt, lane, (start + roadEnd) / 2, road - .1, 0, roadEnd - start, .2, 2 * half);
    const tip = (u: number, v: number) => lane(u, huabinLaneProfile(u,v), v);
    asphalt.quad(tip(roadEnd,-half), tip(roadEnd,half), tip(east+half*skew,half), tip(east-half*skew,-half));
    asphalt.quad(tip(west,-half), tip(west,half), tip(start,half), tip(start,-half));
    for (const [a,b,v,w] of huabinForecourts)
      box(pavement, lane, (a+b)/2, level - .15, (v+w)/2, b-a, .3, w-v);
    for (let u = -229; u < 6; u += 6)
      if (Math.abs(u - gate) > 6) box(paint, lane, u, road + .004, 0, 2.65, .007, .114);
    const arc = (side: number, inset = 0) => huabinCornerArc(inset).map(([u,v]) => planPoint(lane,gate + side*u,v));
    const atGate = (side: number, inset = 0): Point => planPoint(lane,gate + side*(crossing + inset),apron);
    g.extrude({points:[...arc(-1), atGate(-1), atGate(1), ...arc(1).reverse()]}, road-.192,.192,asphalt.material);
    for (const strip of [huabinWalkGrades,huabinWalkSides]) for (const [a,b,c] of strip)
      pavement.triangle(lane(...a),lane(...b),lane(...c));
    for (const side of [-1,1]) {
      const u = side < 0 ? start : walkEnd;
      for (const s of [-1,1]) {
        const p = (x: number, v: number) => planPoint(lane,gate+side*x,s*v);
        const edge = s < 0 ? -apron : huabinLane.south;
        const corner = s < 0 ? arc(side).slice(0,gateDrop.first+1) : [p(crossing,half),p(crossing,gateDrop.start)];
        g.extrude({points:[...corner,p(gateDrop.reach,gateDrop.start),p(gateDrop.reach,edge),
          planPoint(lane,u,s*edge),planPoint(lane,u,s*half)]},level-.301,.301,pavement.material);
      }
      g.extrude({points:[...arc(side).slice(0,gateDrop.first+1), ...arc(side,.16).slice(0,gateDrop.first+1).reverse()]},
        level-.097,.102,stone.material);
    }
    for (const s of [-1, 1]) {
      const f = face(gate, s * half, s > 0 ? 0 : Math.PI);
      const edge = s < 0 ? -apron : huabinLane.south;
      const walkStart = huabinForecourts[s < 0 ? 0 : 1][1];
      box(stone, lane, (walkStart+walkEnd)/2, .155, s*(edge-.082), walkEnd-walkStart, .12, .146);
      if (s > 0) box(asphalt, f, 0, road - .098, (edge - half) / 2, 2 * crossing, .196, edge - half);
      const gap = s < 0 ? crossing + huabinLane.radius : crossing;
      for (const [a, b] of [[start, gate - gap], [gate + gap, walkEnd]]) {
        const u = (a + b) / 2;
        box(stone, lane, u, level - .048, s * (half - .004), b - a, .103, .157);
        box(paint, lane, u, road + .005, s * (half - .15), b - a, .009, .083);
      }
      // Trees in square raised stone wells and the pair of lanterns
      // hanging from the crossbars in the October 2019 street photograph.
      for (const u of huabinTreeStations) {
        const v = s * pit.v, seed = Math.abs(13 * u + 7 * s);
        box(stone, lane, u, level + pit.height/2, v, pit.width, pit.height, pit.depth);
        box(iron, lane, u, .548, v, 1.47, .027, 1.46);
        const h = 3.45 + .71 * Math.sin(seed);
        tree(lane(u, .528, v), h + 2.36, h * .62);
        if (u < -139 || u > -39) continue;
        iron.strut(lane(u - .92, 3.56, v), lane(u + .92, 3.56, v), .036);
        for (const d of [-.75, .75]) {
          iron.strut(lane(u + d, 3.54, v), lane(u + d, 3.18, v), .019);
          g.add(new SphereGeometry(.294, 10, 6).scale(1, .773, 1), red.material, lane(u + d, 3.093, v));
          box(gold, lane, u + d, 2.87, v, .105, .092, .105);
          box(red, lane, u + d, 2.746, v, .066, .18, .066);
        }
      }
      for (const u of huabinLampStations) {
        const v = s * 4.99;
        iron.strut(lane(u, level, v), lane(u, 3.638, v), .105, 8);
        iron.strut(lane(u, .204, v), lane(u, .543, v), .195, 8);
        g.add(new CylinderGeometry(.216, .116, .383, 8), lamp.material, lane(u, 3.829, v));
        g.add(new CylinderGeometry(.108, .279, .111, 8), iron.material, lane(u, 4.067, v));
      }
      // Paired rows of timber flower boxes stand in the road, leaving
      // the middle open for two-way traffic. Break the rows at the gates.
      for (const {i,u} of huabinPlanterStations) {
        const v = s * pot.v;
        box(wood, lane, u, .514, v, pot.width, .291, pot.depth);
        for (const y of [.467, .571]) box(silver, lane, u, y, v, 1.534, .016, .42);
        for (const d of [-.601, .601]) {
          box(iron, lane, u + d, .266, v, .052, .28, .078);
          box(stone, lane, u + d, .146, v, .113, .062, .412);
        }
        for (const d of [-1, 0, 1]) {
          const size = .2 + .042 * Math.sin(u + d + s);
          const shrub = new IcosahedronGeometry(size, 0).rotateY(u * d).scale(1.86, .93, 1.21);
          g.add(shrub, hedge, lane(u + d * .483, .72, v + .046 * Math.sin(i + d)));
          if ((i + s + d) % 4 === 0)
            g.add(new IcosahedronGeometry(.064, 0), city('pink-begonia'), lane(u + d * .48, .706 + size, v));
        }
      }
    }

    // OSM 9875812502, northbound Longwu Road at Longrui Road. Two short
    // open shelters with a fire hydrant in the gap, photographed in 2020.
    const bus = huabinBusStop;
    const stop = localFace(bus.x - origin[0], bus.z - origin[1], bus.angle);
    const flatStart = bus.start + bus.northRun, flatEnd = bus.end - bus.southRun;
    box(pavement, stop, (flatStart+flatEnd)/2, level-.175, (bus.front+bus.back)/2,
      flatEnd-flatStart, .35, bus.front-bus.back);
    // Lower the actual slab ends where the marked crossings meet the
    // platform. The black and yellow curb stops before each return.
    for (const [a,b] of [[bus.start,flatStart],[flatEnd,bus.end]]) {
      const top = (u: number, v: number) => stop(u,huabinBusLevel(u),v);
      pavement.quad(top(a,bus.back),top(a,bus.front),top(b,bus.front),top(b,bus.back));
      for (const [x,z,v] of [[a,b,bus.front],[b,a,bus.back]])
        pavement.quad(top(x,v),stop(x,-.15,v),stop(z,-.15,v),top(z,v));
    }
    for (let i = 2; i < Math.round((flatEnd-bus.start)/1.2); i++)
      box(i % 2 ? paint : iron, stop, bus.start + (i + .5) * 1.2, .115, bus.front, 1.197, .18, .16);
    // The grass and clipped planting sit behind the shelter, below the
    // school's west fence. The break at the southern path stays clear.
    const turf = batch(city('park-grass')), shrubs = batch(hedge);
    box(turf, stop, (bus.grassStart + bus.end) / 2, bus.turf - .125,
      (bus.back + bus.verge) / 2, bus.end - bus.grassStart, .25, bus.back - bus.verge);
    for (const [a, b] of [[-40, -24], [-22, 11], [16, 32], [35, 45]]) {
      box(shrubs, stop, (a + b) / 2, .606, -14.2, b - a, .915, 1.24);
      for (let u = a + .6; u < b; u += 1.23) {
        const top = new IcosahedronGeometry(.684, 0).scale(1.46, .496, 1.06);
        g.add(top, hedge, stop(u, .87 + .05 * Math.cos(u), -14.21));
      }
    }
    for (const [u, v] of bus.trees) {
      const h = 4.21 + .84 * Math.sin(u);
      tree(stop(u, bus.turf, v), h + 2.12, h * .71);
    }
    for (const u of bus.posts) {
      const d = bus.postEdge;
      silver.strut(stop(u, level-.04, d), stop(u, 7.55, d), .143, 8);
      silver.strut(stop(u, level-.02, d), stop(u, level+.238, d), .237, 8);
      silver.strut(stop(u, 6.39, d), stop(u, 7.57, d + 1.95), .08, 7);
      silver.strut(stop(u, 7.61, d), stop(u, 7.06, d - 1.26), .066, 7);
      for (const [y, z] of [[7.56, 2.09], [7.065, -1.47]]) {
        box(roof, stop, u, y, d + z, .294, .139, .676);
        box(lamp, stop, u, y - .081, d + z, .222, .033, .51);
      }
    }
    const sky = batch(finish('Bus display', 0x77adc9, .19, .45, .432));
    huabinStopFurniture(g,font,stop,{iron,silver,roof,lamp,blue,white,green,sky});
    enamel.strut(stop(0, .191, bus.hydrant), stop(0, .977, bus.hydrant), .193, 8);
    enamel.strut(stop(-.19, .732, bus.hydrant), stop(.19, .732, bus.hydrant), .142, 8);
    g.add(new CylinderGeometry(.087, .135, .09, 8), enamel.material, stop(0, 1.004, bus.hydrant));
    for (const b of batches) b.flush();
    plants.flush();
    return group().add(...planting.finish().children);
  },
}, huabinLongwuRoad, huabinXitaiCorner, huabinEastBank, huabinXitaiQuay, huabinChunshenSpan,
huabinLongtengBend, huabinLongtengTerraces, huabinLongtengAvenue, huabinLongtengJunction, huabinLongwuTail,
huabinLongruiArcade, huabinLongruiCorner, huabinLongruiForecourt,
huabinLongruiMarket, huabinLongruiStorefronts, huabinLongruiAprons, huabinLongtengTail, huabinLongtengVerge,
huabinLongtengPromenade, huabinLongtengEsplanade, huabinLongtengGrove, huabinLongtengPark,
huabinLongtengPump, huabinLongtengHawthorn, huabinLongtengRiparian, huabinLongtengMarinaGrove,
huabinLongtengLodge, huabinLongtengLodgeSquare, huabinLongtengInlet, huabinLongtengNorthLanding,
huabinLongtengReach, huabinLongtengQuay, huabinLongtengXitai, huabinLongtengBasin, huabinLongtengCourtyard,
huabinLongtengMarinaRoad, huabinZhangjiatangWalk, huabinZhangjiatangRoad, huabinZhangjiatangNorth,
huabinZhangjiatangSouth, huabinZhangjiatangArc, huabinZhangjiatangPark,
huabinTianyaoqiaoCrossing, huabinTianyaoqiaoPlaza, huabinTianyaoqiaoFront, huabinLonghuaPromenade];
