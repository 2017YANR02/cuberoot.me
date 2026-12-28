import type { Mesh } from 'three';
import { block } from './space-shanghai-block';
import { ground, sides } from './space-shanghai-expo-exhibition-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The Expo-era north plaza photographs (gates9, gates11) show a low,
// backless seat around the west end A-frame, with the Expo Axis beyond.
// Estimate the slat pitch and height from the seated visitors. Keep this
// one photographed corner independent of the temporary queuing barriers.
export const expoFinishSports: ShanghaiSite = {
  key: 'expoExhibitionPorticoSeat',
  ways: [],
  requires: [301743511],
  build(lots, material) {
    const site = block('Expo Exhibition Hall north portico seating',[-1296,7669.75],lots,material);
    const [nw,ne,se,sw] = site.outline(301743511);
    const yaw = Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]);
    const slats = site.finish('Dark seat boards',0x51443c,.055,.59,.083);
    const frame = site.finish('Graphite support rails',0x343a3c,.43,.43,.072);
    const brackets = site.finish('Satin steel saddles',0x939998,.57,.36,.113);
    const legs = new Members(site.g,frame);

    // Match entranceEaves. Both splayed columns keep their original sleeves
    // inside the open centre. Leave the drain on z = -109.84 accessible.
    const x = -144*.997, z = -106.2;
    for (const side of sides) {
      for (const across of [true,false]) {
        const offset = across ? 2.61 : 2.255;
        const half = across ? 2.54 : 2.302;
        const point = (u: number, v: number, h: number): Vec3 => {
          const r = side*(offset+v);
          return [x+(across ? u : r),ground+h,z+(across ? r : u)];
        };
        const size = (length: number, depth: number, height: number): Vec3 =>
          across ? [length,height,depth] : [depth,height,length];
        // From the paving up, the two continuous rails support transverse
        // saddles. Every board spans all four saddles, including the centre pair.
        const legTop = .312, railTop = legTop+.051, seatBase = railTop+.043;
        for (const v of [-.174,.174]) {
          site.g.box(size(half*2-.12,.059,railTop-legTop),point(0,v,(railTop+legTop)/2),frame);
        }
        for (const u of [-.84,-.32,.32,.84]) {
          const along = half*u;
          site.g.box(size(.094,.505,seatBase-railTop),point(along,0,(seatBase+railTop)/2),brackets);
          for (const v of [-.174,.174]) {
            legs.strut(point(along,v,0),point(along,v,legTop),.059);
          }
        }
        for (let i=0; i<6; i++) {
          site.g.box(size(half*2,.083,.054),point(0,(i-2.5)*.096,seatBase+.027),slats);
        }
      }
    }
    legs.flush();
    const group = site.group();
    for (const mesh of group.children as Mesh[]) mesh.geometry.rotateY(-yaw);
    return group;
  },
};
