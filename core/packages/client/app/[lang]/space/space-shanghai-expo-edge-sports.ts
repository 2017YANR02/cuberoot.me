import { localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sportsVenue } from './space-shanghai-oriental-sports-kit';
import { crownAngle, crownOrigin, deck, head } from './space-shanghai-oriental-sports-plan';

// The lake view of gates 8 to 13 shows a light metal edge at the foot
// of the dark glazing. https://www.sohu.com/a/785685694_121119581
// Estimate the folded section from the original 175 mm fascia in curtain().
export const expoEdgeSports: ShanghaiSite = {
  key: 'orientalSportsLakeSills',
  ways: [],
  requires: [447994705],
  build(lots, material, font) {
    const k = sportsVenue('Crown lake arcade sills', crownOrigin, crownAngle, lots, material, font);
    const base = k.surface('Dark sill returns', 0x404c54, .45, .44, .083);
    const cap = k.surface('Satin aluminium edges', 0xbac2c6, .57, .31, .167);
    // [projection, height] from the existing glass and apron. Leave the
    // underside and back open where the deck and glass close the section.
    const section: Point[] = [[.126,0],[.126,.132],[.145,.158],[.145,.173],[.026,.199],[0,.199]];
    const hasDoor = (axis: number) => axis >= 4 && axis <= 6;
    for (let i = 2; i < 7; i++) {
      const [x,,z] = head(i,1), [bx,,bz] = head(i+1,1);
      const face = localFace(x,z,Math.atan2(bz-z,bx-x));
      const width = Math.hypot(bx-x,bz-z);
      // Match curtainWalls' two 2.98 m end cells and three equal panes.
      // Gates 10, 11 and 12 each take the adjoining end cells on both sides.
      const cell = 2.98, span = (width - 2*cell) / 3;
      const cuts = [0,cell,cell+span,cell+2*span,width-cell,width];
      const point = (u: number, j: number) => face(u,deck+section[j][1],section[j][0]);
      for (let j = 0; j < 5; j++) {
        if ((j === 0 && hasDoor(i)) || (j === 4 && hasDoor(i+1))) continue;
        const l = cuts[j] + .105, r = cuts[j+1] - .105;
        const a = face(l,deck), b = face(r,deck);
        for (let n = 0; n+1 < section.length; n++) {
          const part = n === 0 ? base : cap;
          const p = point(l,n), q = point(r,n), s = point(r,n+1), t = point(l,n+1);
          k.quad(part,p,q,s,t);
          k.tri(base,a,p,t);
          k.tri(base,b,s,q);
        }
      }
    }
    return k.complete();
  },
};
