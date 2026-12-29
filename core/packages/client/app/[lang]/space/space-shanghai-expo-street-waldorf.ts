import { between, length, ribbon, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { both, door, frame, grade, pi, run, waldorfSite, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';
import type { Vec3 } from './space-state';

// CCD's entrance photograph and description (ccd.com.hk/cn/projectsInfo-2666.html)
// identify carved magnolias on the stone wings of the Linyao Road portico.
// The sprays and depth of the carving are estimates against the existing joints.
function magnolia(k: Waldorf, side: number) {
  const { g, m } = k;
  const front = frame(k.north, door, grade, 16.2, pi);
  // Follow the eleven actual chords in gardenGate(), including their inset
  // from an ideal ellipse. Arc station runs from the inner lamp to the hedge.
  const edge = run(11, t => [3.44+3.73*(1-Math.cos(t*pi/2)), 3.35+3.62*Math.sin(t*pi/2)]);
  const stations = [0];
  for (let i = 1; i < edge.length; i++) stations.push(stations[i-1] + length(edge[i-1], edge[i]));
  const surface = (s: number, y: number, depth: number): Vec3 => {
    let i = 1;
    while (stations[i] < s) i++;
    const t = (s-stations[i-1]) / (stations[i]-stations[i-1]);
    const [x,z] = between(edge[i-1], edge[i], t);
    const angle = (i-1+t)*pi/22;
    return front(side*(x-depth*Math.cos(angle)), y, z+depth*Math.sin(angle));
  };

  // The edges of each shallow ridge sink into the masonry. A narrow bevel
  // on one flank picks up the light differently from the broad stone face.
  function carve(a: Point, control: Point, b: Point, width: number, height: number, stem = false) {
    const left: Vec3[] = [], crown: Vec3[] = [], lip: Vec3[] = [], right: Vec3[] = [];
    const steps = stem ? 12 : 6;
    for (let j = 0; j <= steps; j++) {
      const t = stem && j > 0 && j < steps ? .008 + .984*(j-1)/(steps-2) : j/steps;
      const p = between(a,control,t), q = between(control,b,t);
      const [s,y] = between(p,q,t), span = length(p,q);
      const bulge = Math.sin(t*pi);
      const radius = width * (stem ? 1-.69*t : .012+(.61+.72*t)*bulge**.61);
      const lift = j === 0 || j === steps ? 0 : height * (stem ? .96-.26*t : bulge**.66);
      const pt = (u: number, d: number) => surface(s-u*radius*(q[1]-p[1])/span, y+u*radius*(q[0]-p[0])/span, d);
      left.push(pt(1,-.009));
      crown.push(pt(.12,lift-.003));
      lip.push(pt(-.73,lift*.69-.004));
      right.push(pt(-1,-.009));
    }
    const skin = (p: Vec3[], q: Vec3[], mat: typeof m.ivory) =>
      side > 0 ? ribbon(g,p,q,mat) : ribbon(g,q,p,mat);
    skin(left,crown,stem ? m.sill : m.ivory);
    skin(crown,lip,m.ivory);
    skin(lip,right,m.sill);
    return (t: number) => between(between(a,control,t),between(control,b,t),t);
  }

  function flower(base: Point, lean: number, size: number, bud = false) {
    const p = (x: number, y: number): Point => [
      base[0] + size*(x*Math.cos(lean)+y*Math.sin(lean)),
      base[1] + size*(y*Math.cos(lean)-x*Math.sin(lean)),
    ];
    if (!bud) {
      carve(base,p(-.39,.08),p(-.69,.51),size*.128,.053);
      carve(base,p(.38,.12),p(.61,.59),size*.137,.051);
    }
    carve(base,p(-.23,.39),p(-.22,.86),size*.174,.058);
    carve(base,p(.25,.34),p(.27,.82),size*.16,.06);
    carve(base,p(.04,.42),p(-.07,.71),size*.146,.074);
  }

  const main = carve([5.34,.38],[3.51,1.68],[1.17,2.08],.066,.043,true);
  const outer = carve(main(.25),[4.51,1.79],[3.79,2.69],.049,.035,true);
  const high = carve(outer(.61),[4.62,2.21],[4.83,2.69],.031,.029,true);
  const inner = carve(main(.57),[2.53,2.15],[2.42,2.93],.04,.034,true);
  const low = carve(main(.62),[2.35,1.44],[1.9,1.12],.029,.028,true);
  flower(main(.993),-.46,.73);
  flower(inner(.99),-.21,.81);
  flower(outer(.99),-.4,.95);
  flower(high(.99),.49,.57,true);
  flower(low(.99),-.84,.55,true);
  carve(outer(.37),[4.88,1.57],[5.29,2.08],.112,.041);
  carve(main(.44),[3.61,1.8],[3.25,2.14],.12,.043);
  carve(inner(.44),[2.4,2.54],[2.07,2.47],.094,.045);
  carve(main(.82),[1.57,1.59],[1.09,1.67],.105,.041);
}

export const expoStreetWaldorf: ShanghaiSite = {
  key: 'expoStreetWaldorf',
  ways: [],
  requires: [1064509399],
  build(lots, material, font) {
    const site = waldorfSite(lots, material, font);
    site.g.group.name += ' Linyao Road magnolias';
    site.m.ivory.name = site.g.group.name + ' Raised petals';
    site.m.sill.name = site.g.group.name + ' Bevels and branches';
    for (const side of both) magnolia(site, side);
    return site.group();
  },
};
