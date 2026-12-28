import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { office as y, pi, roomTop as top, signs, tau, type Kit } from './space-shanghai-new-shanghai-kit';
import { planter } from './space-shanghai-new-shanghai-planting';
import { teaRoom } from './space-shanghai-new-shanghai-tea';

const wall = localFace(0,0,0);
const front = localFace(0,0,pi);

// Reconstruct the furnished rooms in the 3907 photographs. Unit boundaries
// are estimated. Partitions align with the estimated 1.5 m curtain module.
export function highOffice(k: Kit) {
  const { m, box, fill, label } = k;
  fill(m.felt,-10.474,y-.191,7.384,10.474,y,18.447);
  fill(m.white,-10.473,top,7.38,10.473,top+.416,18.427);
  fill(m.white,-10.483,y,7.384,10.483,top+.015,7.598);
  box(m.dark,0,y+.048,7.616,20.841,.096,.042);
  for (const s of signs) {
    box(m.white,s*10.331,y+1.364,12.987,.304,2.731,10.838);
    box(m.dark,s*10.172,y+.047,12.98,.035,.094,10.83);
  }
  box(m.white,0,y+.104,18.344,20.473,.208,.202);
  box(m.stone,0,y+.232,18.339,20.468,.058,.217);
  box(m.alloy,0,y+.284,18.389,20.82,.068,.096);
  box(m.dark,0,top-.062,18.384,20.885,.16,.139);
  for (let j=-6;j<=6;j++) {
    box(m.alloy,j*1.5,y+1.437,18.362,.083,2.531,.163);
  }
  for (const x of [-4.5,1.5]) {
    box(m.white,x,y+1.36,15.576,.132,2.727,5.541);
    box(m.alloy,x,y+.049,15.461,.166,.099,5.329);
    box(m.white,x,top-.108,18.176,.462,.237,.491);
  }
  // The blinds in the two private rooms hang at different heights. The
  // central two bays are fully raised for the three-tower sightline.
  for(const [x,w,drop] of [[-8.985,2.317,.474],[-6.007,2.88,.265],[-3.037,2.816,.213],
    [2.947,2.67,.301],[6.01,2.841,.553],[8.941,2.324,.23]]) {
    box(m.white,x,top-drop/2,18.221,w,drop,.044);
    box(m.alloy,x,top-drop,18.204,w+.014,.031,.053);
  }
  // Broad passage behind the glass partitions, with two through doorways.
  for (const [a,b] of [[-10.237,-6.092],[-4.835,-.364],[.931,1.523]]) {
    sheet(m.clear,front,y+.058,top-.105,-b,-a,-12.791);
    for(const h of [y+.046,top-.052]) box(m.ink,(a+b)/2,h,12.791,b-a,.102,.093);
    const n = Math.ceil((b-a)/1.27);
    for(let j=0;j<=n;j++) box(m.dark,a+j*(b-a)/n,y+1.354,12.791,.042,2.714,.076);
    box(m.white,(a+b)/2,y+1.025,12.791,b-a,.041,.019);
  }
  for(const x of [-5.456,.278]) {
    box(m.dark,x,top-.257,12.791,1.24,.51,.084);
    box(m.chrome,x-.623,y+1.085,12.877,.034,.488,.058);
    for(const s of signs) box(m.chrome,x-.623,y+1.085+s*.19,12.835,.026,.026,.094);
  }
  for(const [x,z,w,d] of [[-7.375,15.568,5.035,4.709],[-1.5,15.568,5.273,4.692],[5.89,15.396,7.731,5.032],
    [0,10.202,19.575,4.326]]) {
    for(const s of signs) {
      box(m.cove,x+s*w/2,top-.038,z,.049,.075,d);
      box(m.cove,x,top-.038,z+s*d/2,w+.041,.074,.049);
      box(m.white,x+.153*s+w*s/2,top-.056,z,.243,.106,d+.331);
      for(let j=-1;j<=1;j++) {
        const u=x+w*.241*j;
        box(m.dark,u,top-.018,z+s*d*.296,.179,.043,.19);
        box(m.lamp,u,top-.049,z+s*d*.296,.128,.024,.133);
      }
    }
  }
  // Lift landing, wood credenza and a sequence of framed river panels.
  box(m.walnut,-1.5,y+1.329,7.656,3.492,2.674,.151);
  box(m.ink,-1.5,y+1.204,7.758,1.894,2.423,.062);
  for (const s of signs) {
    box(m.alloy,-1.5+s*.445,y+1.173,7.811,.866,2.358,.091);
  }
  label(m.brass,wall,'39',[-.241,y+1.689,7.74],.361,.263,.017);
  box(m.felt,5.98,y+.441,8.012,7.934,.883,.735);
  box(m.white,5.98,y+.883,8.013,8.033,.056,.784);
  for(let i=0;i<8;i++) {
    box(m.walnut,2.491+i*.998,y+.448,8.397,.973,.79,.026);
    box(m.chrome,2.491+i*.998,y+.743,8.435,.209,.019,.062);
  }
  for(const u of [-8.146,-5.53,3.141,5.571]) {
    box(m.maple,u,y+1.719,7.657,1.466,1.164,.082);
    box(m.white,u,y+1.719,7.719,1.407,1.111,.057);
    for(let j=0;j<11;j++) {
      const h=.191+.158*Math.cos(j*1.032+u)+.036*j;
      box(m.navy,u-.54+j*.105,y+1.314+h/2,7.758,.108,h,.021);
      box(m.maple,u-.54+j*.105,y+1.314+h*.22,7.778,.099,h*.453,.022);
    }
    k.ring(m.red,u+.302,y+2.014,7.765,.118,.117,20,'z');
  }
  planter(k,-9.475,y,8.339,1.972);
  planter(k,9.163,y+.914,8.037,1.039);
  k.ring(m.dark,8.016,y+1.898,7.649,.411,.033,36,'z');
  m.dark.strut([8.016,y+1.898,7.652],[8.297,y+2.046,7.652],.021);
  m.dark.strut([8.016,y+1.898,7.654],[7.851,y+2.032,7.654],.033);
  executiveDesk(k);
  workstations(k);
  teaRoom(k);
}

function chair({m,drum,box}: Kit, x: number,z: number,s: number,tall = false) {
  drum(m.dark,x,y+.267,z,.042,.378,.052,8);
  for(let j=0;j<5;j++) {
    const a=j*tau/5, u=x+.311*Math.cos(a), v=z+.311*Math.sin(a);
    m.dark.strut([x,y+.136,z],[u,y+.061,v],.05);
    box(m.ink,u,y+.031,v,.061,.063,.063);
  }
  box(m.ink,x,y+.469,z,.537,.109,.531);
  box(m.dark,x+s*.258,y+.739,z,.085,.512,.511);
  box(m.ink,x+s*.212,y+.774,z,.031,.395,.455);
  if(tall) box(m.ink,x+s*.288,y+1.101,z,.122,.261,.425);
  for(const edge of signs) {
    m.dark.strut([x,y+.442,z+edge*.26],[x+s*.147,y+.633,z+edge*.312],.039);
    box(m.ink,x+s*.028,y+.661,z+edge*.311,.348,.047,.078);
  }
}

function screen({m,box}:Kit,x:number,z:number,dir:number,h:number) {
  box(m.alloy,x,h+.017,z,.238,.033,.34);
  box(m.alloy,x,h+.191,z,.06,.378,.067);
  box(m.alloy,x+.04*dir,h+.368,z,.042,.381,.64);
  box(m.navy,x+.069*dir,h+.367,z,.016,.337,.606);
  box(m.ink,x+.329*dir,h+.019,z,.156,.031,.447);
  box(m.dark,x+.327*dir,h+.022,z-.314*dir,.084,.039,.057);
  box(m.lamp,x+.078*dir,h+.208,z+.26,.004,.009,.021);
}

function executiveDesk(k: Kit) {
  const { m,g,box,fill }=k;
  const x=-7.999, z=15.679;
  // The white slab under the leather writing surface has clipped ends.
  const rounded = new THREE.Shape();
  const a = 1.237, b=.572, r=.155;
  rounded.moveTo(-b+r,-a);
  rounded.lineTo(b-r,-a); rounded.quadraticCurveTo(b,-a,b,-a+r);
  rounded.lineTo(b,a-r); rounded.quadraticCurveTo(b,a,b-r,a);
  rounded.lineTo(-b+r,a); rounded.quadraticCurveTo(-b,a,-b,a-r);
  rounded.lineTo(-b,-a+r); rounded.quadraticCurveTo(-b,-a,-b+r,-a);
  for (const layer of [0,1]) {
    const geom = new THREE.ExtrudeGeometry(rounded,{depth:layer ? .012:.083,bevelEnabled:false,curveSegments:4});
    geom.scale(layer ? .916:1,layer ? .961:1,1).rotateX(-pi/2);
    g.add(geom,layer ? m.felt.material : m.white.material,[x,y+.718+.083*layer,z]);
  }
  for(const s of signs) {
    box(m.maple,x,y+.357,z+s*.986,.956,.718,.136);
    box(m.dark,x,y+.024,z+s*.986,1.021,.049,.152);
  }
  box(m.walnut,x+.404,y+.461,z,.083,.518,1.842);
  chair(k,x-.989,z,-1,true);
  for(const s of signs) chair(k,x+1.113,z+s*.517,1);
  screen(k,x+.062,z+.491,-1,y+.816);
  planter(k,x+.151,y+.816,z+.989,.664);
  // Recessed cabinets, black vertical separators and alternating binders.
  fill(m.walnut,-10.229,y+.039,13.102,-10.136,y+2.526,17.975);
  for(let j=0;j<=5;j++) {
    const h=y+.067+j*.481;
    box(m.maple,-9.941,h,15.539,.515,.049,4.911);
    if(j===5) continue;
    for(let i=0;i<4;i++) {
      const v=13.133+i*1.188+(j%2)*.199;
      box(i%2 ? m.ink:m.maple,-9.945,h+.244,v,.429,.443,.055);
      if((i+j)%3===0) {
        for(let b=0;b<4;b++) {
          box(b%2 ? m.navy:m.walnut,-9.899,h+.19,v+.11+b*.085,.284,.321+b*.012,.072);
          box(m.white,-9.753,h+.204,v+.11+b*.085,.013,.103,.049);
        }
      } else if(i===2) planter(k,-9.875,h+.03,v+.488,.539);
      else if((j+i)%4===1) box(m.walnut,-9.852,h+.21,v+.577,.361,.346,1.062);
    }
  }
}

function workstations(k: Kit) {
  const {m,box} = k;
  for (const x of [3.792,8.115]) {
    const z=15.435;
    box(m.white,x,y+.749,z,1.557,.067,2.811);
    box(m.felt,x,y+.917,z,.045,.313,2.787);
    for (const s of signs) {
      for (const t of signs) {
        box(m.alloy,x+s*.688,y+.359,z+t*1.28,.077,.714,.079);
        screen(k,x+s*.267,z+t*.688,s,y+.784);
        chair(k,x+1.153*s,z+.728*t,s);
      }
      box(m.white,x+s*.419,y+.277,z-.127,.513,.554,.432);
      for (let i=0;i<3;i++) box(m.alloy,x+s*.681,y+.126+i*.159,z-.127,.027,.026,.123);
    }
    planter(k,x,y+1.074,z,.423);
  }
}
