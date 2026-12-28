import * as THREE from 'three';
import { inlay } from './space-shanghai-bund12-inlay';
import { floor, series, sides, type Bay, type Kit, type Mat } from './space-shanghai-bund12-kit';
import { pitch } from './space-shanghai-bund12-court';

// A removable fit-out. Furniture follows the old public counter axis and
// the circulation between the stone piers. No private rooms are depicted.
function top(b:Bay,m:Mat,x:number,y:number,z:number,w:number,h:number,t:number,r:number) {
  const a=w/2,d=t/2;
  const shape=new THREE.Shape().moveTo(-a+r,-d).lineTo(a-r,-d)
    .quadraticCurveTo(a,-d,a,-d+r).lineTo(a,d-r).quadraticCurveTo(a,d,a-r,d)
    .lineTo(-a+r,d).quadraticCurveTo(-a,d,-a,d-r).lineTo(-a,-d+r)
    .quadraticCurveTo(-a,-d,-a+r,-d).closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:h,curveSegments:3,bevelEnabled:false});
  b.add(m,geo.rotateX(-Math.PI/2),x,y,z);
}

function blotter(k:Kit,b:Bay,u:number,y:number,z:number) {
  const {m}=k;
  b.box(m.calf,u,y+.006,z,.69,.012,.371);
  b.add(m.cream,new THREE.BoxGeometry(.211,.005,.273).rotateY(-.083),u-.119,y+.015,z);
  for(let j=0;j<3;j++)b.add(m.shadow,new THREE.PlaneGeometry(j===2?.087:.134,.005).rotateX(-Math.PI/2).rotateY(-.083),
    u-.108,y+.018,z-.081+j*.026);
  b.disc(m.bronze,u+.233,y+.026,z-.068,.049,.031,.043,8);
  b.beam(m.edge,[u+.234,y+.032,z-.068],[u+.294,y+.196,z-.037],.014);
}

function teller(k:Kit,b:Bay,x:number,letter:string) {
  const {m}=k;
  const w=pitch/2;
  // Low panels, a clear screen and a narrow pass-through above the marble.
  b.panel(m.deep,x,.775,.365,w-.236,.488);
  b.frame(m.ivory,x,.775,.358,w-.127,.593,.064,.068);
  b.frame(m.edge,x,.774,.371,w-.371,.429,.025,.029);
  b.panel(m.glass,x,1.961,-.126,w-.081,1.229);
  b.box(m.bronze,x,1.361,-.126,w-.059,.044,.077);
  b.box(m.edge,x,2.213,-.104,w-.056,.024,.033);
  b.box(m.deep,x,2.408,-.074,.364,.253,.045);
  const panel=inlay(k,(a,h,d)=>b.pos(x+a,2.417+h,-.049+d*.002));
  panel.label(m.cream,1,letter,0,0,.113,.144);
  panel.flush();
  for(const s of sides) {
    b.box(m.bronze,x+s*1.119,1.896,-.122,.034,1.351,.046);
    b.box(m.glass,x+s*1.411,1.622,.08,.031,.803,.48);
  }
  // A small desk screen, a keyboard and a writing set are deliberately
  // off-axis so looking through each window still reveals the whole nave.
  b.box(m.dark,x+.857,1.247,-.404,.291,.041,.186);
  b.box(m.dark,x+.857,1.383,-.398,.053,.292,.045);
  b.add(m.dark,new THREE.BoxGeometry(.479,.31,.043).rotateX(-.168),x+.857,1.557,-.392);
  b.add(m.ink,new THREE.PlaneGeometry(.449,.274).rotateY(Math.PI).rotateX(-.168),x+.857,1.552,-.415);
  b.box(m.dark,x+.364,1.236,-.47,.359,.028,.116);
  b.box(m.bronze,x,1.23,.014,.542,.017,.198);
  b.box(m.shadow,x,1.242,.014,.469,.008,.154);
  blotter(k,b,x-.694,1.222,.253);
  // A low chair tucked under the clerk's side of the writing shelf.
  b.disc(m.dark,x,.281,-1.012,.233,.052,.208,10);
  b.disc(m.bronze,x,.475,-1.012,.052,.342,.04,8);
  top(b,m.calf,x,.642,-1.012,.516,.094,.461,.092);
  b.box(m.dark,x,.804,-1.221,.089,.311,.047);
  b.add(m.calf,new THREE.BoxGeometry(.477,.31,.079).rotateX(-.106),x,1.01,-1.221);
}

function counter(k:Kit,sign:number) {
  const {m}=k,b=k.at(1.5*pitch*sign,-31.324);
  const length=pitch*2;
  top(b,m.deep,0,floor,0,length-.18,.179,.667,.189);
  top(b,m.ash,0,.431,-.027,length-.07,.747,.778,.207);
  top(b,m.bronze,0,1.101,-.037,length+.023,.054,.911,.228);
  top(b,m.ivory,0,1.149,-.045,length+.078,.073,1.048,.256);
  b.box(m.bronze,0,2.599,-.126,length+.026,.086,.133);
  b.box(m.edge,0,2.657,-.126,length+.041,.044,.158);
  for(let i=-2;i<=2;i++) {
    const x=pitch*.5*i;
    b.box(m.bronze,x,1.893,-.141,.089,1.347,.111);
    b.box(m.edge,x,1.892,-.074,.038,1.346,.028);
  }
  for(const i of series(4))teller(k,b,(i-1.5)*pitch*.5,String.fromCharCode(65+i+(sign>0?4:0)));
}

function writingDesk(k:Kit,x:number,z:number) {
  const {m}=k,b=k.at(x,z,Math.PI);
  top(b,m.oak,0,1.129,0,4.303,.084,1.203,.24);
  top(b,m.edge,0,1.209,0,4.314,.028,1.212,.245);
  top(b,m.wood,0,1.233,0,4.276,.059,1.171,.235);
  for(const s of sides) {
    const u=s*1.691;
    b.box(m.deep,u,floor+.081,0,.386,.162,1.049);
    b.box(m.oak,u,.763,0,.217,.723,.812);
    b.box(m.edge,u,1.099,0,.304,.067,.874);
    b.frame(m.edge,u,.731,.408,.154,.514,.012,.019);
    blotter(k,b,s*.976,1.292,.152);
  }
  b.box(m.oak,0,.998,-.34,3.315,.293,.101);
  b.box(m.bronze,0,1.318,-.319,1.04,.064,.214);
  for(const j of [-1,0,1])b.add(m.cream,new THREE.BoxGeometry(.286,.228,.028).rotateX(-.171),
    j*.331,1.429,-.297);
}

function settee(k:Kit,x:number,z:number,angle:number) {
  const {m}=k,b=k.at(x,z,angle);
  top(b,m.oak,0,.429,0,2.698,.094,.724,.11);
  for(const s of sides) {
    for(const sign of sides) {
      b.disc(m.bronze,s*1.203,.342,sign*.279,.034,.174,.052,8);
    }
    b.box(m.oak,s*1.26,.676,-.019,.103,.437,.609);
    top(b,m.calf,s*1.252,.881,-.037,.174,.07,.69,.068);
  }
  for(const j of [-1,0,1]) {
    const u=j*.795;
    top(b,m.calf,u,.521,.038,.785,.166,.631,.086);
    b.add(m.calf,new THREE.BoxGeometry(.784,.574,.12).rotateX(-.16),u,.839,-.271);
    b.add(m.oak,new THREE.BoxGeometry(.79,.632,.061).rotateX(-.16),u,.826,-.356);
    for(const s of sides)b.add(m.edge,new THREE.CircleGeometry(.012,7).rotateX(-.16),
      u+s*.196,.947,-.222);
  }
}

export function furnishings(k:Kit) {
  for(const sign of sides) {
    counter(k,sign);
    writingDesk(k,2*pitch*sign,-24.232);
    settee(k,pitch*sign,-24.324,Math.PI);
    settee(k,pitch*2*sign,-17.727,Math.PI);
    settee(k,pitch*2*sign,-15.423,0);
  }
}
