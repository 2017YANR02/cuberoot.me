import { avenueTree } from './space-shanghai-avenue';
import { expoKit, grade, lobby, sides, type Expo } from './space-shanghai-expo-center-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

const soil = .687;

// Gate 2, 1500 Shibo Avenue. The aerial locates the planting at the two
// ends of the landing. The east oblique shows the pots and sloping cheek.
// https://d1.awsstatic.com/whitepapers/summit2025-0610.pdf#page=4
// https://pwb.kcg.gov.tw/WEB/FileDownLoad/FileUpload/20150727114653642552.pdf#page=21
export const expoStreetCenter: ShanghaiSite = {
  key: 'expoCenterSouthSteps',
  ways: [],
  requires: [301872135],
  build(lots, material, font) {
    const kit = expoKit(lots, material, font);
    const leaves = plantMaterial(material(0xe2edcf, 0, .84, .019));
    leaves.name = 'Shanghai Expo Center gate foliage';
    const bark = material(0x544131, 0, .86, .048);
    bark.name = 'Shanghai Expo Center gate trunks';
    for (const side of sides) {
      stairCheek(kit, 22.5 + side * 29.328);
      // Estimate three pots per end, about a metre across, and roughly
      // door-height crowns. Stay outside the inner four handrail lines.
      for (let i = 0; i < 3; i++) {
        const x = 22.5 + side * (23.84 + 1.78 * i), z = 41.23;
        planter(kit, x, z);
        const seed = 1500 + side * (i + 1);
        avenueTree(kit.g, [x, lobby + soil, z, .678, 1.71 + .098 * Math.cos(seed),
          .772, .701, i * .73 * side, 1, seed], bark, leaves);
      }
    }
    const group = kit.group();
    group.name = 'Shanghai Expo Center Gate 2 landing';
    return group;
  },
};

// Turn the foot, tapered body, rolled lip and recessed soil together.
// Leave the underside open where the foot rests on the existing granite.
function planter({ m }: Expo, x: number, z: number) {
  const profile = [[.322, 0], [.322, .063], [.376, .089], [.474, .69],
    [.496, .704], [.496, .753], [.432, .753], [.432, soil]];
  function ring(i: number): Vec3[] {
    const a = i * Math.PI / 6;
    return profile.map(([r, h]) => [x + r * Math.cos(a), lobby + h, z + r * Math.sin(a)]);
  }
  let a = ring(0);
  for (let i = 1; i <= 12; i++) {
    const b = ring(i);
    for (let j = 1; j < a.length; j++) {
      m.metal.quad(a[j - 1], a[j], b[j], b[j - 1]);
    }
    m.recess.triangle([x, lobby + soil, z], b[b.length - 1], a[a.length - 1]);
    a = b;
  }
}

// Cap the outer 36 cm of the ten existing treads. End just beyond the
// last nosing, leaving the crosswalk and both outer rails clear.
function stairCheek({ m: { stone } }: Expo, x: number) {
  const section = (y: number, z: number): Vec3[] => [
    [x - .18, grade, z], [x - .18, y + .09, z], [x - .154, y + .116, z],
    [x + .154, y + .116, z], [x + .18, y + .09, z], [x + .18, grade, z],
  ];
  const a = section(lobby, 43.47), b = section(grade, 48.363);
  for (let i = 1; i < a.length; i++) stone.quad(a[i - 1], b[i - 1], b[i], a[i]);
  stone.quad(a[0], a[1], a[4], a[5]);
  stone.quad(a[1], a[2], a[3], a[4]);
  stone.quad(b[5], b[4], b[1], b[0]);
  stone.quad(b[4], b[3], b[2], b[1]);
}
