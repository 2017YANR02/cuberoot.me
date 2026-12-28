import * as THREE from 'three';
import { railing, random, signs, type Terrace } from './space-shanghai-bund-service-terrace-kit';

// The ECADI photograph shows irregular parallel dashes through the
// clear overhang. Preserve the existing panes, crossbars and sparse marks.
// Centres on the host's one-eighth grid are reserved for those marks.
function frit({m,quad,eave,span}: Terrace) {
  const bay = span/17, y=eave-.0048;
  for (let i=0;i<17;i++) for(let j=0;j<9;j++) {
    const u=(j+.48)/9;
    if (Math.abs(u*8-Math.round(u*8))*bay/8<.017) continue;
    const x=(i+u)*bay;
    for(let n=0;n<14;n++) {
      const seed=(i*9+j)*14+n;
      const z=.297+n*.251+.131*(random(seed)-.5);
      const r=.026+.044*random(seed+1091);
      if (z-r<.193 || z+r>3.707 || [.527,1.12,2.935,3.512].some(k=>Math.abs(k-z)<r+.019)) continue;
      const l=x-.0033, h=x+.0033;
      quad(m.frit,[l,y,z-r],[h,y,z-r],[h,y,z+r],[l,y,z+r]);
    }
  }
}

function canopy(k: Terrace) {
  const {eave:y,span,box,rod,part,m}=k;
  const pitch=span/17;
  // Flashing, shadow gap and drip lip attached to the original fascia.
  box(m.washer,span/2,y-.074,.177,span-.032,.049,.052);
  box(m.steel,span/2,y-.096,.216,span-.062,.013,.071);
  box(m.coated,span/2,y-.118,3.786,span-.021,.021,.019);
  box(m.washer,span/2,y-.088,3.717,span-.025,.015,.018);
  for (let i=0;i<17;i++) {
    const x=i*pitch;
    for (const sign of signs) {
      if (!i && sign<0) continue;
      // Paired side plates straddle the existing beam heel.
      box(m.coated,x+.048*sign,y-.107,.397,.015,.141,.349);
      for (const d of [.288,.509]) {
        rod(m.steel,[x+.047*sign,y-.115,d],[x+.063*sign,y-.115,d],.033);
        rod(m.washer,[x+.062*sign,y-.115,d],[x+.068*sign,y-.115,d],.017);
      }
    }
    box(m.steel,x,y-.079,3.695,.066,.061,.053);
    box(m.washer,x,y-.105,3.662,.079,.026,.063);
    box(m.steel,x,y-.145,3.669,.035,.063,.016);
  }
  // Small light-coloured fittings under the canopy. Only the outer
  // housing and recessed underside can be inferred from the photograph.
  for (const i of [3,15]) {
    const x=i*pitch;
    box(m.steel,x,y-.199,.463,.057,.094,.069);
    box(m.casing,x,y-.237,.492,.094,.057,.142);
    const hood = new THREE.CylinderGeometry(.051,.039,.083,12);
    part(m.casing,hood.rotateX(-.298).translate(x,y-.291,.517));
    const recess = new THREE.CylinderGeometry(.032,.028,.012,12);
    part(m.washer,recess.rotateX(-.298).translate(x,y-.333,.531));
  }
  frit(k);
}

// Low metal retaining shoes and the two jaws visible at each dark upright.
// The clear protective barrier stays in the host, with its unbroken top rail.
function balustrade({box,rod,span,m}: Terrace) {
  const d=railing;
  for(let i=2;i<17;i+=2) {
    const x=i*span/17;
    box(m.coated,x,.084,d-.046,.073,.13,.064);
    for(const h of [.111,1.035]) {
      box(m.coated,x+.045,h,d-.037,.14,.044,.043);
      box(m.washer,x+.084,h,d-.011,.064,.049,.02);
      box(m.coated,x+.088,h,d+.011,.056,.044,.019);
      rod(m.steel,[x+.092,h,d-.064],[x+.092,h,d+.024],.019);
      rod(m.washer,[x+.092,h,d-.065],[x+.092,h,d-.061],.008);
    }
  }
  for (let i=0;i<17;i++) {
    const x=(i+.5)*span/17;
    box(m.washer,x,.068,d-.012,span/17-.018,.014,.021);
    box(m.steel,x,.062,d-.081,span/17-.028,.015,.012);
  }
}

function threshold({m,span,rod,box,part}: Terrace) {
  const windows=Math.round(span/1.129), pitch=span/windows;
  for(let i=0;i<windows;i++) {
    const x=(i+.5)*pitch;
    const wide=pitch-.061;
    box(m.washer,x,.062,.067,wide,.022,.054);
    box(m.coated,x,.034,.084,wide,.061,.064);
    box(m.steel,x,.011,.122,wide,.018,.039);
    if (i%5!==1) continue;
    box(m.coated,x,.009,.167,wide-.024,.019,.057);
    box(m.steel,x+.406,.099,.097,.106,.139,.044);
    box(m.washer,x+.412,.094,.122,.044,.08,.011);
    for (const sign of signs) box(m.washer,x+sign*(wide/2-.016),1.575,.054,.009,3.105,.039);
  }
  // A brushed rim around each existing recessed light. Keep the luminous
  // centre and its height unchanged.
  for(let i=0;i<8;i++) {
    const x=(i+.51)*span/8;
    const ring = new THREE.TorusGeometry(.043,.004,5,16).rotateX(Math.PI/2);
    part(m.steel,ring.translate(x,.009,.234));
    for(const sign of signs)
      rod(m.washer,[x+.04*sign,.009,.234],[x+.04*sign,.014,.234],.007);
  }
}

// The existing flags are on a raised bed. A shoe crossing an 11 mm
// joint must meet grout near the surface, not the zinc roof 63 mm down.
// Only bridge the slots. The walking surface remains the original stone.
function joints({m,span,box}: Terrace) {
  const run=span-.094, row=(railing-.071)/4;
  // Stop at the inner face of the existing stone upstand.
  const start=.12, stop=railing+.152-.263;
  for(let i=1;i<17;i++) box(m.groove,run*i/17,-.015,(start+stop)/2,.014,.024,stop-start);
  for(let j=0;j<4;j++) {
    const z=.113+j*row;
    box(m.groove,run/2,-.017,z+.2185,run-.015,.026,.013);
    if (j) box(m.groove,run/2,-.017,z+.0035,run-.015,.026,.011);
  }
}

export function glazing(k: Terrace) {
  canopy(k);
  balustrade(k);
  threshold(k);
  joints(k);
}
