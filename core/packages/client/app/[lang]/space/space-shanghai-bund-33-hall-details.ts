import * as THREE from 'three';
import { type Atelier, both, pi } from './space-shanghai-bund-33-hall-kit';
import { shade } from './space-shanghai-bund-33-hall-fittings';

// Embossed gilt foliage laid into leather. The historic material is
// documented. These small raised palmettes are an original interpretation.
export function cordoba(k:Atelier) {
  const {m,place,trim,add,bar}=k;
  const leaf=new THREE.Shape([[0,0],[-.059,.064],[-.068,.151],[-.017,.217],[0,.274],
    [.017,.217],[.068,.151],[.059,.064]].map(([x,y])=>new THREE.Vector2(x,y)));
  function panel() {
    bar(m.lacquer,0,0,-.044,1.533,2.689,.058);
    trim(m.maple,0,0,0,1.552,2.773,.073,.083);
    trim(m.gold,0,0,.041,1.465,2.678,.023,.034);
    trim(m.gold,0,0,.015,1.325,2.51,.017,.071);
    for(const s of both) {
      for(const t of both) {
        const a=-s*t*pi/4+(t<0?pi:0);
        add(m.gold,new THREE.ShapeGeometry(leaf).rotateZ(a),-.578*s,-1.161*t,-.012);
      }
      // Two vertical half rosettes and a raised central rib.
      bar(m.gold,0,s*.522,-.01,.013,.783,.017);
      for(let i=-2;i<=2;i++){
        const a=i*.549+(s<0?pi:0);
        add(m.gold,new THREE.ShapeGeometry(leaf).rotateZ(a),0,s*.167,-.01+i*.0007);
      }
      k.mark(m.gold,0,s*.973,-.013,.041,.102,.032);
    }
    k.mark(m.gold,0,0,-.013,.082,.126,.035);
  }
  for(const z of [3.977,8.949])place(-11.039,2.391,z,-pi/2,panel);
  for(const x of [-10.069,-8.154,-6.244])place(x,2.392,2.773,0,panel);
}

// A small reading console fits beneath the stair picture. No conjectural
// book titles or lettering are required for the paper and binding details.
export function consoleTable(k:Atelier) {
  const {m,place,bar}=k;
  place(1.195,0,-6.29,0,()=>{
    for(const t of both)for(const s of both){
      bar(m.walnut,s*.789,.422,.162*t,.057,.846,.061);
      bar(m.gold,s*.789,.061,.162*t,.062,.121,.066);
    }
    bar(m.walnut,0,.234,0,1.624,.049,.386);
    bar(m.walnut,0,.819,0,1.768,.157,.447);
    bar(m.maple,0,.906,0,1.839,.059,.482);
    for(const s of both) {
      bar(m.maple,s*.411,.815,.232,.789,.115,.034);
      bar(m.gold,s*.411,.815,.26,.173,.024,.027);
    }
    for(let i=0;i<3;i++) {
      const w=.308-i*.018;
      const colour=[m.aqua,m.lacquer,m.wenge][i];
      place(-.466,.936+i*.052,.038,-.078+.1*i,()=>{
        bar(m.silk,0,.026,0,w,.042,.183);
        for(const s of both)bar(colour,0,.026+.023*s,0,w+.017,.006,.198);
        bar(colour,0,.026,.097,w+.016,.051,.009);
        for(const s of both)bar(m.gold,s*w*.37,.026,.103,.007,.038,.004);
      });
    }
    shade(k,.535,.936,-.021);
  });
}

export function service(k:Atelier) {
  const {m,turn,disc,ring,mark,tube}=k;
  for(let i=0;i<4;i++) {
    const u=.215*i-.322;
    disc(m.silk,u,1.179,0,.081,.014,.081,1,9);
    turn(m.silk,u,1.185,0,[[.037,0],[.053,.057],[.062,.073],[.053,.071]],1,8);
    ring(m.silk,u+.066,1.227,0,.019,.005,.023,true,8);
    disc(m.walnut,u,1.249,0,.052,.007,.052,1,8);
  }
  const x=-.801,y=1.172;
  turn(m.silk,x,y,0,[[.071,.003],[.112,.046],[.119,.104],[.073,.159],[.054,.176],[.019,.186]],1,11);
  disc(m.gold,x,y+.165,0,.077,.012,.077,1,10);
  mark(m.gold,x,y+.196,0,.026,.028,.026);
  ring(m.silk,x-.125,y+.107,0,.061,.012,.067,true,9);
  tube(m.silk,[[x+.082,y+.068,0],[x+.146,y+.099,0],[x+.169,y+.15,0],[x+.205,y+.171,0]],.019,5);
}

// The upstairs function room is arranged for a small dinner. Movable
// place settings are representative of the published use of this space.
export function setting(k:Atelier,x:number,z:number,yaw:number) {
  const {place,m,bar,add}=k;
  place(x,.843,z,yaw,()=>{
    bar(m.linen,0,.003,0,.635,.007,.416);
    add(m.silk,new THREE.CircleGeometry(.161,16).rotateX(-pi/2),0,.011,0);
    add(m.gold,new THREE.RingGeometry(.146,.154,16).rotateX(-pi/2),0,.012,0);
    bar(m.aqua,0,.023,0,.114,.023,.199);
    bar(m.gold,0,.036,.037,.12,.008,.024);
    for(const s of both)bar(m.crystal,s*.209,.013,.016,.014,.009,.214);
    const u=.26;
    add(m.crystal,new THREE.CircleGeometry(.036,8).rotateX(-pi/2),u,.012,-.142);
    bar(m.crystal,u,.053,-.142,.007,.088,.007);
    add(m.crystal,new THREE.CylinderGeometry(.037,.011,.077,8,1,true),u,.124,-.142);
  });
}
