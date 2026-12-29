import { DoubleSide } from 'three';
import { block, panel, wordmark } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { axis, band, faceAt, polar, TAU } from './space-shanghai-pearl-base-kit';
import { Members } from './space-shanghai-tower-members';

// The stair approach has a metal and glass canopy and large red tower name.
// https://www.shanghai-tickets.com/oriental-pearl-tower/timings-opening-hours/
// https://www.trip.com/moments/detail/shanghai-2-119634172/
// Fit the apron to the model's south stair pair. The sector, projection,
// roof pitch and lettering dimensions are estimates on its 5 degree grid.
export const pearlEdge: ShanghaiSite = {
  key: 'pearlEdge',
  ways: [],
  build(lots, material, font) {
    const { g, finish, group } = block('Oriental Pearl south stair canopy', [-365,1280], lots, material);
    const steel = finish('Pale aluminium ribs', 0xb8c2c5, .52, .33, .14);
    const dark = finish('Anodised recesses', 0x35444c, .46, .42, .075);
    const glass = finish('Blue canopy glazing', 0x7599aa, .23, .24, .15);
    glass.transparent = true;
    glass.opacity = .52;
    glass.depthWrite = false;
    glass.side = DoubleSide;
    const opal = finish('Diffused cornice', 0xffe4bd, .12, .42, 1.19);
    const red = finish('Red channel letters', 0xce2826, .19, .34, 1.57);
    const centre = axis + TAU/3, pitch = TAU/72;
    const a = centre - 6*pitch, b = centre + 6*pitch;
    const rim = new Members(g, steel), panes = new Members(g, glass);
    const cove = new Members(g, dark), light = new Members(g, opal);
    // The glass starts inside the outer 31.13 m trim. A separate lower
    // chord transfers the cantilever to the structural ring at 28.45 m.
    const roof = (t: number, u: number) => polar(t,31.04+3.24*u,10.28-.689*u);
    for (let i=-6; i<=6; i++) {
      const t = centre + i*pitch;
      g.beam(roof(t,0),roof(t,1),.174,steel,.19);
      g.beam(polar(t,28.45,8.15),polar(t,34.27,9.174),.166,steel,.178);
      g.beam(polar(t,31.037,8.603),polar(t,31.037,10.2),.145,dark);
      g.beam(polar(t,31.037,8.603),polar(t,32.66,9.93),.095,steel);
      g.beam(polar(t,32.66,9.93),polar(t,34.255,9.174),.095,steel);
      if (i === 6) continue;
      const next = t + pitch;
      panes.quad(roof(t,0),roof(next,0),roof(next,1),roof(t,1));
      g.beam(roof(t,.5),roof(next,.5),.084,dark);
      const ends = [polar(t,34.219,9.171),polar(next,34.219,9.171)] as const;
      g.beam(ends[0],ends[1],.194,dark,.242);
    }
    band(rim, [[34.09,9.073],[34.411,9.073],[34.411,9.195],[34.345,9.195]], 12,a,b);
    band(cove, [[34.345,9.195],[34.345,9.535]], 12,a,b);
    band(rim, [[34.345,9.535],[34.445,9.535],[34.445,9.67],[34.138,9.67],[34.138,9.073]], 12,a,b);
    band(light, [[34.335,9.27],[34.378,9.27],[34.378,9.339],[34.335,9.339]], 12,a,b);
    for (const t of [a,b]) panel(g,faceAt(t,34.285),[.08,.615,.346],[0,9.371,0],steel);
    for (const part of [rim,cove,light,panes]) part.flush();

    // Each bay has its own folded backing, fixed to the leading rail.
    [...'东方明珠塔'].forEach((letter, i) => {
      const t = centre + (2-i)*pitch;
      const f = faceAt(t,34.35);
      panel(g,f,[2.962,2.356,.254],[0,10.585,-.019],dark);
      panel(g,f,[2.978,.084,.295],[0,11.764,-.016],steel);
      g.beam(polar(t,32.66,9.936),polar(t,34.234,11.49),.132,steel);
      wordmark(g,f,font,letter,[0,10.647,.101],2.245,1.91,red,
        { depth: .134, weight: 0, curveSegments: 2 });
    });
    return group();
  },
};
