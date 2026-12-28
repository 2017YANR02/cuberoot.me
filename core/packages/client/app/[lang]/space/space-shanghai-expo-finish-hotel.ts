import { offsetPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, closed, garden, oval, pair, shangriLaSite, tools } from './space-shanghai-qiantan-shangrila-kit';

// Kohler's Shanghai Qiantan project, pp. 42–43, east end of the 7F garden.
// The rolled returns and reveal widths are scaled to the existing glass doors.
export const expoFinishHotel: ShanghaiSite = {
  key: 'expoFinishHotel',
  ways: [],
  requires: [1546451606, 1546451607],
  build(lots, material, font) {
    const site = shangriLaSite(lots, material, font, {
      suffix: 'Qyard oval entrance', anchor: [-2092,11139], glazing: 20.09,
    });
    const { m } = site;
    const { plate, box, rod } = tools(site, at(site.f, 0, garden, 0));
    // The opening left by skyGarden() is between vertices 5 and 8. The
    // original posts stop at 3.42 m, below the roof soffit at 3.879 m.
    const rim = oval(119.4,17.12,4.08,3.35,24);
    const ring = [rim[23], ...closed(rim)];
    const head: Plan = [rim[5],rim[6],rim[7],rim[8],[117.25,20.013],
      [117.25,19.94],[119.97,19.94],[120.49,20.19]];
    plate(m.pearl,head,3.886,.469);
    box(m.metal,[118.616,3.396,20.125],[2.664,.073,.129]);
    // Close the asymmetric gaps between the faceted ellipse and straight
    // glazing. Neither jamb projects into the two glazed leaves.
    const east: Plan = [[119.94,20.094],[119.94,20.193],[120.018,20.332],
      [120.194,20.404],rim[5],[120.51,20.248],[119.981,20.079]];
    const west: Plan = [[117.294,20.006],[117.294,20.156],[117.18,20.196],
      [117.032,20.135],[116.908,19.991],[116.836,19.676],rim[8]];
    for (const cheek of [east,west]) plate(m.pearl,cheek,3.43,3.433);

    // Fold each horizontal joint around the end of the wall, returning
    // the dark foot trim and the panel reveals to the door frame.
    for (const side of pair) {
      const edge: Plan = side > 0 ? [...rim.slice(0,5), ...east.slice(0,5).reverse()]
        : [...west.slice(1,6), ...rim.slice(9,13)];
      const strip = (depth: number): Plan => [
        ...edge.map((_,i)=>offsetPoint(edge,i,-depth)),
        ...edge.map((_,i)=>offsetPoint(edge,i,.013)).reverse(),
      ];
      plate(m.metal,strip(.027),.081,.084);
      const seam = strip(.014);
      for (let i = 1; i <= 6; i++) plate(m.shadow,seam,.079+i*.5575,.018);
      const x = 118.62 + side*.117;
      rod(m.metal,[x,.813,20.248],[x,1.535,20.248],.029,true);
      for (const h of [.866,1.482]) rod(m.metal,[x,h,20.088],[x,h,20.249],.025,true);
    }
    const headStrip = (d: number) => [5,6,7,8].map(i=>offsetPoint(ring,i+1,d));
    plate(m.shadow,[...headStrip(-.014),...headStrip(.011).reverse()],3.424,.018);
    return site.batch();
  },
};
