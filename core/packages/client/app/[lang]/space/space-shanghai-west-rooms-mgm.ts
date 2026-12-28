import { CylinderGeometry, LatheGeometry, Vector2, type BufferGeometry, type Material } from 'three';
import { studio } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { block, localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { westMgmFrame } from './space-shanghai-west-mgm-frame';

// Forbes Travel Guide, arrival lobby. A single cord suspends a tilted
// dark metal shade with a recessed white diffuser above the bronze desk.
// https://secure.s.forbestravelguide.com/img/properties/mgm-shanghai-west-bund/extra-large/mgm-shanghai-west-bund-arrival-lobby.jpg
// Estimate a 1.53 m span and 12 degree tilt from the desk height. Sit it
// over the left station of the existing desk, clear of the crystal rails.
export const westRoomsMgm: ShanghaiSite = {
  key: 'westMgmConciergePendant', ways: [], requires: [792384131],
  build(lots, material) {
    const frame = westMgmFrame('arrival');
    const site = block('MGM West Bund concierge pendant', frame.origin, lots, material);
    site.g.group.position.y = frame.y;
    const k = studio(site), { m } = k;
    const center = localFace(0, 0, frame.angle)(-1.18, 2.242, 6.096);
    k.place(...center, frame.angle, () => {
      const tilt = -.212;
      const angled = (g: BufferGeometry) => g.scale(1, 1, .61).rotateZ(tilt);
      const shell = (finish: Material, profile: Point[]) => {
        const points = profile.map(([r,h]) => new Vector2(r,h));
        k.add(finish, angled(new LatheGeometry(points, 48)));
      };
      shell(m.smoke, [[.764,.002],[.759,.018],[.732,.067],[.692,.121],[.633,.186],
        [.571,.239],[.481,.296],[.392,.333],[.282,.362],[.157,.384],[.058,.391],[.015,.392]]);
      // Reverse the interior profile to face down towards the counter.
      shell(m.silver, [[.432,.128],[.504,.121],[.592,.104],[.712,.051],[.751,.015],[.755,.002]]);
      shell(m.piano, [[.752,.009],[.754,-.001],[.758,-.006],[.764,-.004],[.764,.008]]);
      k.add(m.glow, angled(new CylinderGeometry(.445,.444,.021,48).translate(0,.127,0)));
      k.add(m.smoke, new CylinderGeometry(.024,.041,.052,16).translate(0,.411,0).rotateZ(tilt));

      // The attachment tilts with the shell but the cord hangs vertically.
      const x = -.427 * Math.sin(tilt), ceiling = 6.327 - center[1];
      k.rod(m.piano, [x, .427 * Math.cos(tilt), 0], [x, ceiling-.051, 0], .013);
      k.disc(m.piano, x, ceiling-.062, 0, .034, .032);
      k.disc(m.smoke, x, ceiling-.024, 0, .101, .062, .101, .89, 16);
    });
    const group = site.group();
    bakeInterior(group, k.sources);
    return group;
  },
};
