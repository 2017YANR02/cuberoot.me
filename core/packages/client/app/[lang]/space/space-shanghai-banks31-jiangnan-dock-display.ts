import * as THREE from 'three';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { museumBed, museumWalls } from './space-shanghai-banks31-jiangnan-dock-plan';
import { signs, type Yard } from './space-shanghai-banks31-jiangnan-kit';

type Exhibit = Record<'base'|'coping'|'steel'|'rail'|'light'|'coal'|'red', Members>;

// A low replica of the recessed bed. Reproduce the two rows of lighting
// separately: small white fittings at the rail and amber grazing light
// on the wall below it. The wash belongs on the vertical surface only.
// https://www.shobserver.com/sgh/detail?id=4020682
export function exhibitionTray(k: Yard, m: Exhibit) {
  const {paint,box,foundation}=k, {base,coping,steel,rail,light}=m;
  const {x,z,w,d,top,entry,ramp,floor,wall}=museumBed;
  const glow=paint('Amber reveal',0xffad5e,.094,.523,1.724);
  const wash=paint('Lit concrete',0xc8a181,.069,.722,.514,'promenade');
  const foot=paint('Damp stone',0x96806c,.129,.474,.168,'promenade');
  foundation(base,x,top,z,w,d);
  for (const b of museumWalls) {
    box(coping,b.x,(b.h+top-.077)/2,b.z,b.w-.091,b.h-top-.077,b.d);
    box(base,b.x,b.h-.057,b.z,b.w,.149,b.d+.021);
  }
  for (const s of signs) {
    const rim=x+s*wall;
    const inner=(offset:number)=>rim-s*offset;
    box(wash,inner(.346),.724,z,.037,.653,d-.713);
    box(foot,inner(.378),.49,z,.039,.253,d-.705);
    box(foot,inner(.531),.358,z,.327,.031,d-.711);
    box(glow,inner(.371),1.052,z,.048,.063,d-.718);
    box(steel,inner(.375),1.118,z,.107,.084,d-.717);
    for (let i=0;i<21;i++) {
      const v=z+d*((i+.5)/21-.5);
      // A sloping bezel and a narrow seam between the cast panels.
      box(steel,inner(.378),1.282,v,.233,.147,.379);
      box(light,inner(.488),1.292,v,.054,.097,.261);
      if (i>0) box(coping,inner(.365),.68,v-d/42,.032,.641,.041);
    }
    for(let i=0;i<8;i++) {
      const v=z+d*((i+.5)/8-.5);
      const u=x+8.973*s;
      box(steel,u,top-.021,v,.396,.061,.412);
      box(rail,u,top+.017,v,.358,.021,.364);
      box(light,u,top+.026,v,.236,.013,.228);
    }
    for (const y of [1.566,1.97])
      rail.strut([rim,y,z-d/2],[rim,y,z+d/2],.064,6);
    for(let i=0;i<=39;i++) {
      const v=z+d*(i/39-.5);
      rail.strut([rim,1.238,v],[rim,1.997,v],.068);
      if(i%5===0)box(steel,rim,1.318,v,.179,.124,.221);
    }
    // Both approaches follow the paving function all the way down
    // to the preserved sleepers. The clear width is 6.26 metres.
    const start=z+s*d/2;
    const at=(u:number,t:number,y=0):Vec3=>[x+s*u,top+(floor-top)*t+y,start+s*t*ramp];
    base.quad(at(-entry,0),at(-entry,1),at(entry,1),at(entry,0));
    for(const t of signs) {
      const edge=t*entry;
      const a=at(edge,0),b=at(edge,1);
      const c:Vec3=[a[0],floor-.037,a[2]];
      if(t>0)coping.triangle(a,b,c);
      else coping.triangle(a,c,b);
      steel.strut(at(edge,0,.019),at(edge,1,.019),.087,4,.062);
      box(steel,x+t*(entry+.291),.748,start-s*.19,.247,.194,.289);
      box(light,x+t*(entry+.291),.754,start-s*.041,.176,.091,.044);
    }
    for(let j=0;j<5;j++) {
      const t=.043+j*.23;
      coping.strut(at(-entry+.105,t,.007),at(entry-.105,t,.007),.069,4,.014);
    }
  }
}

// Exposed shapes visible from the museum entrance. The two static
// bronze silhouettes sit behind the red circular guards and crossbar.
// https://wenhui.whb.cn/u/cms/www/202304/231733511eb6.jpg
export function stern(k:Yard,m:Exhibit) {
  const {g,paint,box}=k, {red,coal,steel,rail}=m;
  const bronze=paint('Display bronze',0x8b5c36,.397,.587,.456);
  const centre=.193;
  const vertical=new THREE.Shape();
  vertical.moveTo(.084,.971);
  vertical.lineTo(.084,6.421);
  vertical.quadraticCurveTo(.493,7.069,1.702,7.122);
  vertical.lineTo(5.844,6.18);
  vertical.lineTo(5.463,3.576);
  vertical.lineTo(3.424,1.739);
  vertical.lineTo(2.008,.954);
  vertical.closePath();
  const profile=new THREE.ExtrudeGeometry(vertical,{depth:.434,bevelEnabled:false,curveSegments:5});
  g.add(profile.rotateY(-Math.PI/2),red.material,[centre+.217,0,0]);
  box(coal,centre,6.676,1.491,.468,.894,2.725);
  box(steel,centre,1.016,1.142,.563,.154,1.928);
  box(steel,centre,.671,1.218,.795,.619,1.262);
  const blade=new THREE.Shape();
  blade.moveTo(-.153,.079);
  blade.quadraticCurveTo(-.627,.617,-.222,.989);
  blade.bezierCurveTo(.172,1.356,.826,.883,.493,.49);
  blade.lineTo(.076,.064);
  blade.closePath();
  for(const s of signs) {
    const x=centre+s*1.629;
    for(let j=0;j<3;j++) {
      const leaf=new THREE.ExtrudeGeometry(blade,{depth:.136,bevelEnabled:false,curveSegments:5});
      g.add(leaf.rotateZ(j*Math.PI*2/3+.32*s),bronze.material,[x,4.059,3.227]);
    }
    g.add(new THREE.SphereGeometry(.331,10,6),bronze.material,[x,4.059,3.302]);
    g.add(new THREE.TorusGeometry(1.363,.081,6,28),red.material,[x,4.059,3.068]);
    g.add(new THREE.TorusGeometry(1.362,.061,6,28),red.material,[x,4.059,3.684]);
    g.add(new THREE.CylinderGeometry(1.365,1.365,.619,28,1,true).rotateX(Math.PI/2),
      red.material,[x,4.059,3.376]);
    // The lip wraps around both faces of each dark recess.
    const band=new THREE.CylinderGeometry(1.339,1.339,.636,28,1,true).rotateX(Math.PI/2);
    band.index!.array.reverse();
    band.computeVertexNormals();
    g.add(band,coal.material,[x,4.059,3.376]);
    red.strut([x,4.059,3.56],[centre+s*.724,4.381,12.42],.377,9);
    red.strut([centre+s*.151,4.166,2.307],[centre+s*4.006,4.166,2.593],.991,4,.262);
    red.strut([centre+s*3.871,4.166,2.811],[centre+s*.211,4.166,4.449],.649,4,.247);
    rail.strut([centre+s*.209,4.168,1.815],[centre+s*4.012,4.168,2.103],.091,6);
    for(const h of [1.721,2.228,5.674])box(steel,centre+s*.234,h,.293,.051,.116,.328);
  }
}
