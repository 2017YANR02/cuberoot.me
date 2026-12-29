import * as THREE from 'three';
import { both, charteredKit, type Chartered, type Elevation } from './space-bund-chartered-kit';
import { block, front, length, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Suicasmo, 1 May 2025. The drip edge steps forward over the three central
// bays. Estimate its projection and slab joints from the 30 m frontage.
// https://commons.wikimedia.org/wiki/File:Chartered_Bank_Building,_Shanghai_20250501.jpg
// Keep the existing dentils below, and the terrace guard behind the cap.
function fascia(c: Chartered, face: Elevation, lo: number, hi: number, count: number,
  proud = 0, mitre = 0, turn = 0) {
  const { m } = c;
  const section = (profile: Point[], material: THREE.Material, joint = .007) => {
    const shape = new THREE.Shape(profile.map(([d,y])=>new THREE.Vector2(d,y)));
    const step = (hi-lo)/count;
    for (let j=0; j<count; j++) {
      const a = lo+j*step+joint, b = a+step-2*joint;
      const geo = new THREE.ExtrudeGeometry(shape,{ depth:b-a, bevelEnabled:false });
      geo.rotateY(-Math.PI/2).translate(b,0,0);
      const p = geo.attributes.position;
      // At the two outside corners the cut follows the plot bisector.
      // Recess the overlapping edges by slightly different amounts to
      // keep their end faces distinct within the open stone joint.
      if (mitre) {
        for (let i=0; i<p.count; i++) {
          const x = p.getX(i);
          if (Math.abs(x-(mitre>0 ? hi : lo))<.01) p.setX(i,x+mitre*p.getZ(i));
        }
        geo.computeVertexNormals();
      }
      face.add(geo,material,0,0,0);
    }
  };
  const d = .676+proud;
  section([[.187,22.917],[d-.123,22.917],[d-.034,22.967],[d-.034,23.027],
    [d,23.043],[d,23.198],[.19,23.198]],m.granite);
  section([[.202,23.19],[d+.029,23.19],[d+.029,23.224],[d-.024,23.249],
    [d-.024,23.484+turn],[d+.024,23.531+turn],[.202,23.531+turn]],m.course,.009);
  section([[d-.047,23.205],[d+.047,23.205],[d+.047,23.234],
    [d-.047,23.244]],m.under,.005);
  section([[.187,23.512+turn],[d+.071,23.512+turn],[d+.071,23.561+turn],
    [.187,23.592+turn]],m.roof,.004);
}

export const eighteenEdge: ShanghaiSite = {
  key: 'charteredAtticCornice',
  ways: [],
  requires: [1196704498],
  build(lots,material,font) {
    const b = block('Bund 18 attic cornice',[-1311.8,1445.75],lots,material);
    b.g.group.position.y = 0;
    const edge = b.outline(1196704498);
    const c = charteredKit(b,font);
    const east = c.view(front(edge[3],edge[2]));
    const w = length(edge[3],edge[2])/2;
    const centre = 9.127;
    fascia(c,east,-centre,centre,12,.161,0,.038);
    for (const s of both) {
      const [a,b] = s>0 ? [edge[4],edge[3]] : [edge[2],edge[1]];
      const side = c.view(front(a,b));
      const half = length(a,b)/2;
      const offset = side.f(0,0,1), origin = side.f(0,0);
      const normal = east.f(0,0,1), base = east.f(0,0);
      const cos = (offset[0]-origin[0])*(normal[0]-base[0])+
        (offset[2]-origin[2])*(normal[2]-base[2]);
      const slope = s*Math.sqrt((1-cos)/(1+cos));
      fascia(c,east,s>0 ? centre : -w,s>0 ? w : -centre,4,0,slope);
      fascia(c,side,s>0 ? -half : half-1.51,s>0 ? -half+1.51 : half,1,0,-slope);
    }
    return b.group();
  },
};
