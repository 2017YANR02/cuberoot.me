import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { projector } from './space-bund-broadway-ledges';
import { frontZ, sides, storey, type House } from './space-bund-broadway-wall';

function vent(h: House, f: Face, u:number, d:number) {
  const {g,copper,bronze,steel}=h;
  const y=storey(3);
  panel(g,f,[2.065,.137,1.202],[u,y+.069,d],bronze);
  panel(g,f,[2.027,.713,1.147],[u,y+.484,d],copper);
  panel(g,f,[1.918,.579,.039],[u,y+.492,d+.581],bronze);
  for (let i=0;i<8;i++) panel(g,f,[1.913,.033,.063],[u,y+.248+i*.069,d+.594],steel);
  for (const x of sides) {
    g.add(new THREE.CylinderGeometry(.391,.386,.083,16),bronze,f(u+x*.47,y+.865,d));
    g.add(new THREE.CylinderGeometry(.087,.104,.071,10),steel,f(u+x*.47,y+.913,d));
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const p=u+x*.47;
      g.beam(f(p,y+.909,d),f(p+.35*Math.cos(a),y+.916,d+.35*Math.sin(a)),.045,copper);
    }
    for (const r of [.18,.285,.372]) {
      const hoop=new THREE.TorusGeometry(r,.008,4,12).rotateX(Math.PI/2);
      g.add(hoop,steel,f(u+x*.47,y+.962,d));
    }
  }
}

// The low parapet and fixtures are visible between the diagonal wings.
// Put the more speculative service equipment on the rear podium roof.
export function podiumRoof(h: House) {
  const {g,bronze,copper,ledge,steel}=h;
  const y=storey(3);
  for (const s of sides) {
    const f=localFace(0,s*frontZ,s===1?0:Math.PI);
    const side=localFace(s*35.58,0,-s*Math.PI/2);
    for (const [wall,w] of [[f,54.46],[side,14.64]] as const) {
      panel(g,wall,[w,.306,.223],[0,y+.149,-.143],h.brick);
      panel(g,wall,[w+.021,.06,.302],[0,y+.317,-.142],ledge);
      panel(g,wall,[w-.882,.055,.057],[0,y+.167,-.291],copper);
      for (let i=1;i<w/1.39;i++) panel(g,wall,[.015,.012,.284],[i*1.39-w/2,y+.351,-.143],bronze);
    }
    for (const dir of sides) {
      for (const x of [2.76,7.39,12.77,17.41,22.88]) {
        const u=dir*x;
        const out=x>20?-1.218:-3.262;
        panel(g,f,[.547,.08,.314],[u,y+.042,out],bronze);
        panel(g,f,[.396,.176,.196],[u,y+.141,out],copper);
        panel(g,f,[.347,.057,.103],[u,y+.222,out-.069],h.lamp);
        panel(g,f,[.348,.087,.037],[u,y+.165,out-.099],h.lamp);
        panel(g,f,[.038,.042,-out-.191],[u,y+.024,(out-.211)/2],bronze);
      }
    }
    for (const x of [-2.12,0,2.12]) {
      panel(g,side,[.542,.116,.193],[x,y+.066,-1.884],copper);
      panel(g,side,[.51,.059,.136],[x,y+.134,-1.884],h.lamp);
    }
    if (s===-1) {
      for (const u of [-14.672,-12.34,-6.186,-3.874,3.877,6.186,12.34,14.672]) vent(h,f,u,-4.779);
      for (const offset of [-4.166,-3.982]) {
        panel(g,f,[34.666,.105,.104],[0,y+.085,offset],steel);
      }
      for (let k=-16;k<=16;k++) panel(g,f,[.962,.035,.827],[k,y+.022,-2.139],h.pavers);
    }
    const upper=storey(18), shoulder=storey(17);
    const deck=localFace(16.625*s,0,-s*Math.PI/2);
    const apron=shoulder+.015;
    h.quads.add(h.pavers,deck(-8.52,apron,3.679),deck(8.52,apron,3.679),
      deck(8.52,apron,-3.679),deck(-8.52,apron,-3.679));
    for (const t of sides) {
      const cap=localFace(s*12.95,0,-s*Math.PI/2);
      projector(h,cap,t*4.72,upper,-1.161);
      panel(g,cap,[4.261,.036,.038],[t*6.62,upper+.042,-.934],bronze);
      // Return coping around the octagonal drum. A central scupper and
      // narrow downstand follow the outside edge of the roof.
      const z=t*5.824;
      panel(g,deck,[5.727,.214,.227],[z,shoulder+.109,3.574],h.brick);
      panel(g,deck,[5.786,.064,.272],[z,shoulder+.236,3.581],ledge);
      panel(g,deck,[5.524,.063,.074],[z,shoulder+.131,3.704],bronze);
      panel(g,deck,[5.389,.027,.17],[z,shoulder+.034,3.317],copper);
      for (let j=-3;j<=3;j++) panel(g,deck,[.017,.012,.16],[z+.072*j,shoulder+.052,3.317],bronze);
      for (let i=-2;i<=2;i++) panel(g,deck,[.022,.025,.253],[z+1.134*i,shoulder+.27,3.585],copper);
    }
    for (let i=-8;i<=8;i++) {
      g.box([1.31,.035,.942],[10.26*s,upper+.021,i*.966],h.pavers);
    }
    for (const t of sides) {
      g.box([.106,.058,16.968],[(10.254+t*1.776)*s,upper+.029,0],bronze);
      g.box([6.931,.061,.067],[16.463*s,storey(17)+.037,t*8.238],bronze);
    }
  }
}
