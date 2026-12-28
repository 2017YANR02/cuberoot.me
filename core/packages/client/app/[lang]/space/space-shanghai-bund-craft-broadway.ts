import * as THREE from 'three';
import { broadwayHeading, broadwayCladding } from './space-bund-broadway-cladding';
import { backset, elbow, sides, storey, turretX } from './space-bund-broadway-wall';
import { block, localFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The city archive identifies a continuous motif on the stepped eaves.
// The round edging is described in The Paper. The folds and projection
// are estimates, fitting about three Taishan brick lengths to each repeat.
// https://ghzyj.sh.gov.cn/gzdt/20240517/cbd52398e2ba44379a76ba12e813e8dc.html
// https://m.thepaper.cn/newsDetail_forward_5439668
export const broadwayMansionsCraft: ShanghaiSite = {
  key: 'broadwayMansionsCraft',
  ways: [],
  requires: [488961017, 744512992],
  build(lots, material) {
    const { g, finish, group } = block('Broadway Mansions stepped friezes', [-1295.1, 787.9], lots, material);
    const clay = broadwayCladding(finish('moulded brick', 0xaf8d6e, .045, .79, .036));
    const ledge = broadwayCladding(finish('drip course', 0xbca17b, .08, .69, .073), 'stone');
    const xyz: number[] = [], uv: number[] = [];

    function frieze(face: Face, centre: number, y: number, width: number) {
      const count = Math.round(width / (.237 * 3)), pitch = width / count;
      panel(g, face, [width + .026, .071, .126], [centre, y + .031, .054], ledge);
      const emit = (plane: 'front' | 'soffit', ...vertices: Vec3[]) => {
        for (const p of vertices) {
          xyz.push(...face(...p));
          uv.push(p[0], plane === 'front' ? p[1] : p[2]);
        }
      };
      for (let i = 0; i < count; i++) {
        const x = centre - width / 2 + (i + .5) * pitch;
        const apex: Vec3 = [x, y, .018];
        const arc = (j: number): Vec3 => {
          const a = Math.PI * j / 8;
          return [x - pitch * .5 * Math.cos(a), y - Math.min(.303, pitch * .5) * Math.sin(a),
            j % 2 ? .089 : .039];
        };
        // The bottom return is visible from Waibaidu Bridge. The back seats
        // in the parapet and the top meets the projecting drip course.
        let a = arc(0);
        for (let j = 1; j <= 8; j++) {
          const b = arc(j), p: Vec3 = [a[0], a[1], -.006], q: Vec3 = [b[0], b[1], -.006];
          emit('front', apex, a, b);
          emit('soffit', a, p, q, a, q, b);
          a = b;
        }
      }
    }

    // Match the terminal faces in space-bund-broadway.ts. Leave the two
    // raised piers clear, turning onto the short sides of each landing.
    const mid = (turretX - elbow) / 2, half = mid * Math.SQRT2;
    for (const east of sides) for (const south of sides) {
      for (const n of [10, 12, 14, 16]) {
        const run = 6.93 - (n - 10) * .89;
        const tip = localFace(east * (elbow + run + mid), south * (backset + run - mid),
          Math.atan2(-east, south));
        const terrace = n === 16 && east === 1 && south === 1;
        const y = storey(n) + (terrace ? -.13 : .345);
        const length = (n === 16 ? run : 1.78) * Math.SQRT2;
        frieze(tip, 0, y, 1.014);
        for (const dir of sides) {
          const width = half - 2.4;
          frieze(tip, dir * (2.32 + width / 2), y, width);
          const side: Face = (u, h, out = 0) => tip(dir * (half + out), h, -length / 2 - dir * u);
          frieze(side, 0, y, length - .56);
        }
      }
      const shoulder = localFace(0, south * backset, south === 1 ? 0 : Math.PI);
      frieze(shoulder, east * 16.625, storey(17) + .345, 7.17);
      frieze(shoulder, east * 10.525, storey(18) + .345, 4.67);
    }
    for (const dir of sides) {
      frieze(localFace(dir * 12.95, 0, -dir * Math.PI / 2), 0, storey(18) + .345, 2 * backset - .18);
    }

    const relief = new THREE.BufferGeometry();
    relief.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    relief.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    relief.computeVertexNormals();
    g.add(relief, clay);
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-broadwayHeading);
    return result;
  },
};
