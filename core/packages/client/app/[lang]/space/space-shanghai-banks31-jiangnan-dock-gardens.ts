import { front, length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { dockAngle, dockGroundKey, dockLips, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';
import { dockShore, walkSlope, walkToe, walkWidth } from './space-shanghai-banks31-jiangnan-quay-plan';

function dryDock(k: Landscape) {
  const { fill, box, strip, steel, light, granite, paving, bark } = k;
  // The lit exhibition tray occupies only the centre of the long third
  // dock. Leave its stone and visitor stairs exposed above the old bed.
  fill(granite, [[-71.9, 12], [-37.76, 12], [-35.73, 167], [-69.44, 167]], -.016);
  fill(paving, [[-68.9, 14], [-40.8, 14], [-38.84, 164.7], [-66.3, 164.7]], .014);
  for (const {s,path} of dockLips) {
    strip(steel, path, .568, .044, -s * 1.096);
    const f = front(path[0], path[1]);
    box(granite, 0, .261, 0, 156.12, .697, .94, f);
    box(paving, 0, .643, 0, 156.18, .148, 1.107, f);
    for(const y of [1.032,1.429])
      steel.strut(f(-78.02,y),f(78.02,y),.069,6);
    for(let j=0;j<=64;j++) {
      const u=156.07*(j/64-.5);
      steel.strut(f(u,.679),f(u,1.468),.067);
    }
    for (let j = 0; j < 24; j++) {
      const u = -75.991 + j * 6.532;
      box(steel, u, .749, -.223*s, .399, .135, .244, f);
      box(light, u, .811, -.27*s, .266, .087, .171, f);
      box(bark, u - 1.31, .43, -.483 * s, .312, .581, .137, f);
    }
  }
  // The north end is covered by the new below-grade arena. Keep the
  // exposed haulage tracks and spaced sleepers only on the river apron.
  for (const z of [121.23, 130.5, 139.75, 148.68, 157.37])
    box(bark, -54.04 + .011 * z, .067, z, 22.16, .112, .524);
  for (const x of [-62, -45])
    box(steel, x, .126, 140.5, .189, .138, 45.72);
  for (const s of signs) {
    const x=-54.93+.012*167+10.322*s;
    box(granite, x, .187, 167, 12.079, .45, .783);
    box(steel, x, .468, 167, 12.075, .138, .506);
  }
}

// Local x follows the beam of Yuanwang, z runs from bow to river. The
// second dock's dark bed and the museum's central tray have their own
// hosts. Here the paving stops below them; the river itself is unchanged.
export const dockGardens: ShanghaiSite = {
  key: dockGroundKey, ways: [], requires: [441878350, 441878356, 1459898017],
  build(lots, material, _font, roads) {
    // Using direct upper twigs keeps the complete
    // near-field garden inside its 32,000 triangle budget.
    const k = landscape('Jiangnan Shipyard Dock Gardens', dockOrigin, dockAngle, lots, material, roads, true);
    const { fill, strip, paving, granite, lawn, track, bark, steel, box, alley, tree, shrubs, lamp, bench } = k;
    // The eastern canopy, read against the deck and the white visitor
    // walk, fixes both banks of each dock on the 2025 aerial photographs.
    const west = dockShore.map(k.project);
    const east = ([[-1333.7, 6457.3], [-1319.3, 6475.5], [-1292.9, 6468.7], [-1289.4, 6465.5],
      [-1250.5, 6459.7], [-1235.1, 6471.9], [-1148.3, 6448.4]] as Plan).map(k.project);
    k.quay(west, walkWidth);
    k.slope(granite,k.parallel(west,walkWidth),.194,walkSlope,walkToe);
    k.quay(east, 5.21);
    // Continue the same paving to the two western stairs. The separate
    // high-level walk now carries the paired rows of membrane roofs.
    k.pad(paving, [[-344.17, 41.48], [-223.72, -53.6], [-134, -44], [-51, -55], [89, -47], [166, -42.75],
      [200.01, 208], ...east.slice().reverse(), ...west.slice(1).reverse(), [-242.37, 166.23],
      [-342.07, 166.37]], -.047);
    // Finish the dock mouth at the exact notch in the existing water polygon.
    const end = front(west[west.length - 1], east[0]);
    box(granite, 0, -.412, .323, length(west[west.length - 1], east[0]), 1.45, .699, end);
    box(steel, 0, .344, .323, 27.24, .157, .748, end);

    // Raised strip along the east wall and the paired western rows in
    // the 2025 side view. Leave the west visitor sightline to the bow open.
    for (const s of signs) {
      strip(granite, [[s * 21.1, 2.6], [s * 21.1, 190.31]], 9.348, -.015);
      strip(bark, [[s * 17.36, 3], [s * 17.36, 189.7]], .33, .014);
      if(s>0) {
        strip(lawn, [[s * 19.76, 9], [s * 19.76, 48]], 4.36, .048);
        alley([s * 20.13, 8], [s * 20.13, 48.5], 5, 6.67);
      }
      strip(lawn, [[s * 20.22, 87.9], [s * 20.22, 167.6]], 4.84, .046);
      alley([s * 19.97, 88], [s * 19.97, 167.8], 9, 7.74);
      shrubs([s * 20.3, 89], [s * 20.3, 166.9], 1.97);
      for (const z of [14, 36.32, 83.64, 102.14, 120.61, 139.17, 158.42, 178.63])
        if(s>0||z>80)lamp([s * 24.64, z]);
      for (const z of [31.31, 92.52, 109.75, 144.64, 161.86])
        if(s>0||z>80) {
          const x=s>0?23.47:-22.62;
          bench([x, z - 1.62], [x, z + 1.62]);
        }
    }
    strip(track, [[-29.05, 85.72], [-28.89, 166.79], [-41.71, 184.47], [-99.34, 185.87]], 3.14, .001);
    strip(granite, [[-29.82, 85.12], [-29.56, 166.74], [-41.66, 184.08], [-99.39, 185.41]], 7.89, -.023);
    strip(lawn, [[-33.14, 89.4], [-31.94, 153.69]], 3.29, .057);
    alley([-33.18, 92.36], [-32.14, 155.91], 8, 6.33);
    dryDock(k);

    // A red running lane beside the surveyed cycle route, with a pale
    // separator. Keep every junction and ramp mouth clear of trees.
    const running: Plan = [[-223.1, 167.08], [-132.7, 162.9], [-104.7, 141.3],
      [-92.9, 116.7], [-92.8, 90.6], [-92.28, 8.113]];
    // In the two overhead views the red lane is consistently riverward
    // of the grey cycle route, with planters between the two. Offsets
    // follow the centreline from the river towards the Expo stairs.
    // https://mt1.google.com/vt/lyrs=s&x=439067&y=214284&z=19
    strip(track, running, 3.94, -.008, -7.034);
    strip(granite, running, 7.115, -.027, -6.762);
    strip(paving, running, .148, .017, -5.313);
    fill(lawn, [[-79.964, 3.11], [-75.92, 5.81], [-72.66, 158.48], [-92.71, 155.39],
      [-87.128, 143.54], [-80.19, 118.52]], .041);
    for (let i=0;i<15;i++) {
      const x=-88.791-.019*i,z=14.453+6.898*i;
      box(granite,x,.133,z,1.425,.408,1.563);
      box(lawn,x,.319,z,1.123,.083,1.285);
      tree([x,z],4.417,.317);
    }
    shrubs([-77.01, 53.68], [-76.2, 154.64], 2.45);
    for (let z = 17; z < 134; z += 18) lamp([-81.725, z], 4.31);

    // The higher event apron covers the old lines in front of the
    // south and east entrances to the arena.
    const field: Plan = [[-215.8, 10], [-116.7, 8], [-114.58, 122.73], [-143, 146.3], [-214.5, 144.32]];
    fill(granite, field, -.022);
    for (let j = 0; j < 3; j++) {
      const x = -199.5 + 31.8 * j;
      for (const s of signs)
        strip(bark, [[x + 11.37 * s, 12.76], [x + 11.37 * s, 126.3]], .321, .012);
      for (let z = 26; z <= 128; z += 23.5)
        strip(paving, [[x - 15.76, z], [x + 15.76, z]], .589, .019);
    }
    fill(lawn, [[-217.61, 152.1], [-150.07, 151.5], [-133.03, 148.77], [-141.4, 156.73],
      [-218.1, 160.26]], .051);
    alley([-217.1, 156.46], [-143.52, 154.58], 10, 7.88);
    // The service court is at 30..77. Frame both entrances with trees
    // while keeping each roof and the whole court free of trunks.
    strip(lawn, [[-110.38, 13.57], [-110.38, 28.16]], 5.63, .049);
    alley([-110.38, 14.14], [-110.38, 27.37], 2, 6.19, 1.12);
    strip(lawn, [[-108.429, 115.74], [-119.818, 115.74]], 4.793, .049);
    alley([-108.429, 115.74], [-119.818, 115.74], 2, 5.773, .627);
    fill(lawn, [[-231.53, -143.67], [-169.76, -124.65], [-117.48, -116.51],
      [-112.09, -37.04], [-175.35, -28.44], [-221.58, -40.63]], -.026);
    for (const z of [-104, -87, -68, -53])
      alley([-213.57, z - 4.71], [-125.15, z], 10, 7.69, 6.5);
    strip(granite, [[-214.42, -69.86], [-176.85, -93.81], [-124.48, -98.85]], 4.31, -.003);
    // South of the terminal's back row. Keep the bus reserve and the
    // cross-aisle open, and stay clear of the deck canopy behind it.
    fill(lawn, [[-100.08, -42.2], [-61.6, -53.37], [17, -56.28], [27.63, -51.73],
      [-73.82, -36.38], [-97.48, -32.77]], .026);
    alley([-91, -38.78], [18.35, -54.87], 12, 6.94);
    shrubs([-79, -38.79], [15.24, -51.81]);
    fill(lawn, [[48.63, -102.71], [155.76, -95.98], [158.68, -33.69], [55.11, -32.96]], -.018);
    for (const z of [-92, -54]) alley([55, z], [152, z + 4.6], 13, 8.367);
    strip(granite, [[73.05, -101.6], [88.53, -66.23], [155.94, -35.96]], 5.95, .001);
    strip(track, [[72.61, -101.6], [88.055, -65.71], [155.89, -35.38]], 2.146, .028);

    // The northern strip now contains the 4 courts on way 1467986576.
    // Keep the planted return between the stage and the next river landing.
    fill(lawn, [[28.86, 131.5], [46.77, 131.5], [47.08, 175.62], [36.83, 183.16], [28.59, 177.35]], .041);
    shrubs([32.85, 139.47], [34.73, 177.69], 3.22);
    alley([39.83, 135.91], [43.11, 177.43], 6, 8.929);
    fill(lawn, [[23.41, 191.54], [46.32, 190.61], [59.67, 181.31], [96.31, 180.88],
      [99.01, 199.63], [33.09, 200.6]], .038);
    alley([32.28, 195.02], [96.16, 192.22], 9, 6.066);
    // No. 68 Soccer Park occupies the former forecourt. Its end fence
    // faces a short planted strip just inland of cycleway 1307691769.
    fill(lawn, [[124.86, 166.31], [171.42, 166.14], [165.15, 169.33], [145.7, 173.321],
      [126.11, 169.71]], .038);
    alley([127, 167.98], [164.251, 167.87], 5, 7.47);
    fill(lawn, [[118.31, 188.44], [151.58, 189.44], [183.1, 171.87], [194.78, 177.63],
      [192.34, 206.03], [115.18, 212.2]], .047);
    alley([123.36, 199.29], [187.08, 190.97], 8, 6.946);
    fill(lawn, [[-130.86, 193.43], [-103.8, 177.83], [-98.24, 190.01], [-31.98, 192.66],
      [-33.01, 202.83], [-128.9, 210.72]], .043);
    alley([-124.35, 202.71], [-37.94, 198.31], 11, 7.18);
    for (const [x, z] of [[18.4, 182], [48.37, 156.05], [96.13, 184.2], [-107.4, 186.41]]) tree([x, z]);
    for (let x = -125; x <= -33; x += 19.43) lamp([x, 189.44], 5.663);
    for (let x = 30; x < 90; x += 14.97) bench([x, 188.94], [x + 4.83, 188.94]);
    return k.build();
  },
};
