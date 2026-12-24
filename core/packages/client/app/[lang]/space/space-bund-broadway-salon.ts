import * as THREE from 'three';
import { localFace, panel } from './space-shanghai-block';
import { cladding, frontZ, sides, type House } from './space-bund-broadway-wall';

export function riverWindows(h: House) {
  const {g,wood,ivory,brass,lamp,bronze,linen}=h;
  const velvet=h.finish('golden drapery',0xad7436,.038,.74,.466);
  let serial=24;
  for (const side of sides) {
    for (const [x,width] of [[8.42,5.83],[15.68,5.74],[22.856,5.988]]) {
      const f=localFace(x*side,frontZ,0);
      const half=width/2;
      panel(g,f,[width+.122,.136,3.614],[0,.529,-1.955],wood);
      panel(g,f,[width+.122,.141,3.614],[0,3.522,-1.955],ivory);
      panel(g,f,[width+.133,2.914,.168],[0,2.035,-3.714],wood);
      panel(g,f,[width-.147,1.964,.144],[0,2.248,-3.592],h.lacquer);
      for (let i=-2;i<=2;i++) {
        const v=i*1.073;
        panel(g,f,[.901,1.417,.077],[v,2.223,-3.499],bronze);
        panel(g,f,[.818,1.342,.052],[v,2.223,-3.443],wood);
        panel(g,f,[.791,.089,.079],[v,2.877,-3.379],brass);
        if (i%2) {
          panel(g,f,[.163,.551,.08],[v,2.277,-3.377],bronze);
          panel(g,f,[.106,.442,.093],[v,2.277,-3.317],lamp);
        } else {
          panel(g,f,[.742,.559,.076],[v,2.317,-3.376],brass);
          cladding(h,f,ivory,v-.344,v+.344,2.064,2.571,-3.332);
          h.quads.add(h.print,f(v-.294,2.134,-3.326),f(v+.294,2.134,-3.326),
            f(v+.294,2.501,-3.326),f(v-.294,2.501,-3.326),serial++ + .001,.001,.998,.998);
        }
      }
      for (const s of sides) {
        panel(g,f,[.116,2.933,3.603],[s*(half+.044),2.034,-1.933],h.wood);
        const width=s===side?.882:.684;
        // Tied curtains stand clear of both the glazing and the tables.
        const point=(i:number,j:number) => {
          const [y,gather]=[[.611,.734],[1.517,.253],[1.657,.272],[3.47,1]][j];
          const u=half-.048-i/20*width*gather;
          return f(s*u,y,-.412-.071*Math.cos(i*1.885)-.044*gather);
        };
        for (let i=0;i<20;i++) for (let j=0;j<3;j++) {
          const a=s>0?i+1:i, b=s>0?i:i+1;
          h.quads.add(j===1?brass:velvet,point(a,j),point(b,j),point(b,j+1),point(a,j+1));
        }
        // Offset the lamps so both remain in view beside the bronze posts
        // when looking in from the pavement at eye height.
        const u=s*1.603;
        const round=(rt:number,rb:number,ht:number,y:number,m:THREE.Material,z=-1.792) =>
          g.add(new THREE.CylinderGeometry(rt,rb,ht,12),m,f(u,y,z));
        round(.173,.315,.061,.648,bronze);
        round(.043,.039,.68,.991,brass);
        round(.467,.457,.061,1.347,ivory);
        round(.116,.149,.044,1.407,brass);
        round(.013,.014,.276,1.546,brass);
        round(.118,.188,.199,1.759,lamp);
        for (const d of sides) {
          const v=u+.291*d;
          g.add(new THREE.CylinderGeometry(.108,.089,.019,10),ivory,f(v,1.387,-1.841));
          g.add(new THREE.CylinderGeometry(.064,.044,.084,10),ivory,f(v,1.438,-1.841));
          g.add(new THREE.CircleGeometry(.054,10).rotateX(-Math.PI/2),wood,f(v,1.481,-1.841));
          panel(g,f,[.122,.015,.164],[v,1.386,-1.638],linen);
        }
        for (const d of sides) {
          const v=u+.661*d;
          panel(g,f,[.515,.138,.523],[v,1.028,-1.823],linen);
          panel(g,f,[.107,.527,.457],[v+.212*d,1.296,-1.806],wood);
          for (const foot of sides) panel(g,f,[.049,.356,.389],[v+.21*foot,.781,-1.826],bronze);
        }
        for (const z of [-1.377,-2.327]) round(.091,.091,.048,3.441,lamp,z);
      }
      panel(g,f,[width-.31,.093,.124],[0,3.327,-3.454],lamp);
      panel(g,f,[width,.177,.171],[0,3.441,-.347],h.reveal);
    }
  }
}
