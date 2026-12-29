import * as THREE from 'three';
import { both, charteredKit, type Chartered } from './space-bund-chartered-kit';
import { block, front } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Suicasmo's east elevation, 1 May 2025. Scale the two fluted panels
// against the 2.18 m outer shop windows in space-bund-chartered-shops.
// https://commons.wikimedia.org/wiki/File:Chartered_Bank_Building,_Shanghai_20250501.jpg
// The scroll depth and chamfers are estimates. The inner displays have
// individual voussoirs and do not share the end windows' carved lintel.
function lintel(c: Chartered, u: number) {
  const { front: f, m } = c;
  f.box(u,4.518,.096,3.178,.601,.196,m.granite);
  for (const s of both) {
    const at = (x: number) => u+s*x;
    // The moulding turns down at the ends and steps back at the bottom.
    for (const y of [4.294,4.718]) f.box(at(.924),y,.205,1.044,.052,.079,m.course);
    f.box(at(1.384),4.51,.207,.066,.405,.078,m.course);
    f.box(at(1.489),4.513,.199,.051,.436,.058,m.relief);
    f.box(at(1.447),4.333,.219,.078,.067,.067,m.course);

    // Recessed horizontal grooves left between raised tapered ribs.
    const curve = new THREE.TorusGeometry(.145,.021,5,14,Math.PI).rotateZ(-s*Math.PI/2);
    f.add(curve,m.relief,at(.411),4.506,.196);
    for (let i=-2; i<=2; i++) {
      const y = 4.506+i*.064;
      const a = .602-.021*Math.abs(i), b = .831+.011*i, end = 1.282+.012*i;
      for (const [left,right] of [[a,b],[b+.035,end]]) {
        f.prism([[at(left),y-.019],[at(right-.012),y-.019],[at(right),y+.018],
          [at(left+.014),y+.018]],.041,.216,m.course);
      }
    }
  }

  // Fold the face of the existing tapered key forward into a horizontal
  // roll. Its back is embedded in the original granite at d=.435 m.
  const profile = [[.412,4.003],[.447,4.003],[.451,4.105],[.48,4.312],
    [.523,4.585],[.529,4.737],[.51,4.823],[.478,4.882],[.412,4.882]];
  const shape = new THREE.Shape(profile.map(([d,y])=>new THREE.Vector2(-d,y)));
  const apron = new THREE.ExtrudeGeometry(shape,{ depth: 1, bevelEnabled: false });
  apron.rotateY(Math.PI/2);
  const p = apron.getAttribute('position');
  for (let i=0; i<p.count; i++) {
    const width = .56+.397*(p.getY(i)-3.95);
    p.setX(i,(p.getX(i)-.5)*width);
  }
  apron.computeVertexNormals();
  f.add(apron,m.course,u,0,0);
  f.add(new THREE.CylinderGeometry(.072,.072,.617,12).rotateZ(Math.PI/2),m.course,u,4.012,.431);
  for (const s of both) {
    for (const x of [.102,.268]) {
      const ring = new THREE.TorusGeometry(.071,.012,5,12).rotateY(Math.PI/2);
      f.add(ring,m.relief,u+s*x,4.012,.431);
    }
  }
}

export const eighteenFinish: ShanghaiSite = {
  key: 'charteredShopLintels',
  ways: [],
  requires: [1196704498],
  build(lots,material,font) {
    const site = block('Bund 18 shop lintels',[-1311.8,1445.75],lots,material);
    site.g.group.position.y = 0;
    const edge = site.outline(1196704498);
    const c = charteredKit(site,font);
    c.front = c.view(front(edge[3],edge[2]));
    for (const s of both) lintel(c,s*11.347);
    return site.group();
  },
};
