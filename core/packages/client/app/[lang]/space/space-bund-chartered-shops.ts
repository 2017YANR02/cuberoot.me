import * as THREE from 'three';
import { wordmark } from './space-shanghai-block';
import { both, series, type Bay, type Chartered } from './space-bund-chartered-kit';

// Carved iron valances beneath the displays and stone voussoirs above.
function displayFrame(c: Chartered, u: number, end: boolean) {
  const { front: f, m } = c;
  const w = end ? 2.18 : 2.43;
  const z = end ? .154 : .005;
  for (const sign of both) {
    f.box(u+sign*(w/2+.064),1.936,z-.245,.142,3.99,.578,m.granite);
    f.box(u+sign*(w/2-.021),1.938,-.236,.065,3.901,.143,m.black);
    f.disc(u+.92*sign,.27,-.089,.097,.05,m.iron);
    for (let i=0;i<3;i++) {
      const h = i-1;
      f.prism([[u+.054*sign,.269],[u+.28*sign,.307+.085*h],[u+.43*sign,.27+.075*h],
        [u+.317*sign,.236+.081*h]],-.161,.081,m.bronze);
    }
  }
  f.box(u,.167,-.198,w,.497,.184,m.iron);
  f.box(u,.353,-.221,w,.048,.311,m.bronze);
  f.box(u,.418,-.608,w+.037,.09,1.116,m.black);
  f.box(u,3.804,-.171,w,.127,.315,m.black);
  f.box(u,3.829,-.559,w-.24,.094,.576,m.light);
  f.box(u,0,-.044,w+.29,.157,.391,m.under);
  // This is a single glass sheet. Two transparent faces would double the
  // reflection and hide the light-filled room behind the display.
  f.add(new THREE.PlaneGeometry(w-.037,3.411),m.glass,u,2.107,-.253);
  if (end) {
    f.moulding(u,1.943,.16,w+.19,4.096,.211,m.course,.087);
    f.moulding(u,1.937,.114,w+.46,4.32,.14,m.granite,.143);
    f.prism([[u-.56,4.891],[u-.342,3.911],[u+.342,3.911],[u+.56,4.891]],.108,.269,m.under);
    f.prism([[u-.483,4.89],[u-.292,3.95],[u+.292,3.95],[u+.483,4.89]],.373,.062,m.granite);
  } else {
    for (let i=-2;i<=2;i++) {
      const lo = .49*i, hi = .626*i;
      f.prism([[u+lo-.237,3.916],[u+lo+.237,3.916],[u+hi+.304,4.898],[u+hi-.304,4.898]],
        -.156, .23-.017*Math.abs(i),i===0?m.course:m.granite);
    }
  }
}

function atelier(c: Chartered, u: number, outer: boolean) {
  const { g, font, front: f, m } = c;
  const w = outer ? 2.184 : 2.433;
  f.box(u,2.086,-1.166,w+.18,3.694,.102,m.reveal);
  for (const sign of both) {
    f.box(u+sign*(w*.5-.104),2.014,-.658,.179,3.43,.795,m.silk);
    for (const q of [-1,0,1]) f.box(u+sign*(w*.5-.097+.043*q),2.04,-.277,.024,3.371,.088,m.granite);
    f.box(u+sign*(w*.5-.216),2.044,-.647,.014,3.36,.043,m.light);
  }
  f.box(u,2.782,-.34,w-.262,.501,.122,m.black);
  wordmark(g,f.f,font,'VETIVER',[u,2.787,-.266],1.363,.198,m.light,{depth:.025,weight:0,curveSegments:2,spacing:.06});
  for (let i=-2;i<=2;i++) {
    const h = .28+.21*Math.cos(i*1.16+Number(outer));
    const x = u+.306*i;
    f.box(x,.453+h/2,-.732,.293,h,.434,m.course);
    f.add(new THREE.CylinderGeometry(.1,.114,.038,12),m.brass,x,.47+h,-.726);
    if (i%2===0) {
      // Linen jewellery forms and a fine collar at the shoulder.
      f.add(new THREE.CylinderGeometry(.135,.084,.186,8),m.under,x,.591+h,-.7);
      f.add(new THREE.CylinderGeometry(.056,.127,.127,8),m.relief,x,.747+h,-.7);
      f.line([x-.098,.744+h],[x,.663+h],-.612,.009,.012,m.brass);
      f.line([x,.663+h],[x+.098,.744+h],-.612,.009,.012,m.brass);
      f.disc(x,.651+h,-.598,.017,.015,m.light,6);
    } else {
      f.box(x,.523+h,-.693,.158,.083,.128,m.red);
      f.box(x,.561+h,-.761,.146,.011,.01,m.brass);
    }
  }
}

function patisserie(c: Chartered, u: number, end: boolean) {
  const { g, font, front: f, m } = c;
  // The windows face into the black-and-red pastry shop. Leave clear space
  // behind the illuminated shelves to see the counter and tiled floor.
  for (const s of both) f.box(u+s*(end?.996:1.10),2.086,-.725,.074,3.404,.885,m.iron);
  const label = end ? 'LE JARDIN' : 'JOEL ROBUCHON';
  f.box(u,3.212,-.421,1.961,.327,.086,m.black);
  wordmark(g,f.f,font,label,[u,3.211,-.366],end?1.241:1.61,.131,m.red,{depth:.019,weight:0,curveSegments:2,spacing:.11});
  f.box(u,.625,-.781,1.875,.361,.731,m.black);
  f.box(u,.842,-.79,1.896,.051,.813,m.red);
  for (const j of series(5)) {
    const x = u+(j-2)*.371;
    const y = .866+((j+(end?1:0))%2)*.108;
    if(y>.9) f.add(new THREE.CylinderGeometry(.068,.089,.108,8),m.bronze,x,.92,-.761);
    f.add(new THREE.CylinderGeometry(.153,.124,.029,12),m.relief,x,y+.016,-.761);
    f.add(new THREE.CylinderGeometry(.112,.118,.078,12),j%2===0?m.red:m.granite,x,y+.07,-.761);
    f.add(new THREE.CylinderGeometry(.107,.109,.023,12),m.course,x,y+.114,-.761);
    for (const s of both) f.add(new THREE.IcosahedronGeometry(.026,0),m.red,x+.04*s,y+.141,-.71);
  }
  for (let i=-1;i<=1;i++) {
    const x=u+i*.526, y=2.491+.274*i;
    f.box(x,(3.743+y)/2,-.783,.012,3.743-y,.012,m.black);
    f.add(new THREE.CylinderGeometry(.038,.173,.173,10),m.brass,x,y,-.783);
    f.add(new THREE.SphereGeometry(.092,8,5),m.light,x,y-.064,-.783);
  }
}

export function charteredShops(c: Chartered) {
  const { m, front: f } = c;
  const openings: Bay[] = [[0,3.5,-.78,5.045]];
  for (const s of both) for (const u of [5.086,11.347]) {
    const end = u>9;
    openings.push([s*u,end?2.2:2.45,-.091,3.927]);
    displayFrame(c,s*u,end);
    if (s>0) atelier(c,s*u,end); else patisserie(c,s*u,end);
  }
  // Wide horizontal courses run continuously up to the recessed keystones.
  f.course(-14.998,14.998,-.709,5.281,-.151,.891,openings,m.under);
  f.course(-14.998,14.998,-.694,.078,.109,.352,openings,m.under);
  for (let i=0;i<9;i++) {
    const lo=.086+i*.539;
    f.course(-14.998,14.998,lo,lo+.51,.037,.225,openings,m.granite);
  }
  for (const s of both) {
    f.box(s*8.804,4.898,.084,12.355,.158,.48,m.course);
    f.box(s*8.804,5.017,.066,12.355,.086,.384,m.under);
    f.box(s*8.881,5.178,.029,12.534,.246,.643,m.course);
    f.box(s*8.881,5.283,.063,12.56,.068,.707,m.relief);
  }
}
