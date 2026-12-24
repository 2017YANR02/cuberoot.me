import * as THREE from 'three';
import { localFace, onFace, ribbon, type Face } from './space-shanghai-block';
import { at, both, each, face, north, south, type Studio } from './space-bund-red-hall-craft';

// Rich stone eaves over the red masonry and a low open parapet around
// the two roof terraces. Keep the unbroken central roof relief visible.
function eaves(yard:Studio,f:Face,w:number,parapet:boolean) {
  const {m,box}=yard;
  for(const [y,h,d,mat] of [
    [5.408,.157,.123,m.ochre],[5.522,.073,.181,m.light],
    [10.201,.249,.189,m.red],[10.37,.092,.211,m.carve],[10.457,.078,.246,m.light],
    [18.783,.097,.131,m.ochre],[18.871,.067,.192,m.light],[19.196,.596,.148,m.carve],
    [19.538,.105,.198,m.ochre],[19.653,.118,.286,m.light],[19.809,.202,.298,m.carve],
    [19.952,.084,.453,m.ochre],[20.062,.139,.596,m.light],[20.151,.044,.631,m.rib],
  ] as const) {
    box(f,0,y,(d-.273)/2,w+d*.54,h,d+.273,mat);
  }
  const n=Math.round(w/.317);
  for(const j of each(n)){
    const u=w*((j+.5)/n-.5);
    box(f,u,19.819,.349,.164,.164,.143,m.light);
    if(j%2===0) {
      box(f,u,19.194,.163,.221,.366,.071,m.ochre);
      box(f,u,19.197,.197,.146,.31,.042,m.light);
    }
  }
  if(!parapet)return;
  const sections=Math.round(w/3.131),d=w/sections;
  box(f,0,20.281,-.006,w,.209,.32,m.carve);
  box(f,0,20.774,-.006,w,.091,.278,m.light);
  for(let i=0;i<=sections;i++) {
    const x=(i-sections/2)*d;
    box(f,x,20.49,.021,.359,.66,.393,m.carve);
    box(f,x,20.843,.021,.437,.091,.469,m.light);
    if(i===sections)continue;
    const turns=Math.floor((d-.435)/.191);
    for(const j of each(turns)) {
      const u=x+.238+(j+.5)*(d-.476)/turns;
      box(f,u,20.558,-.009,.079,.371,.097,m.light);
      box(f,u,20.431,-.009,.123,.099,.141,m.carve);
    }
  }
}

// A rounded transition between four steep skirts and the flat cap. The
// run of the ribs narrows toward the crest on each face, including the
// two pairs of short diagonals behind the frontal oculi.
function mansard(yard:Studio) {
  const {m,g,box,drum,rod,ring,bead}=yard;
  const centre = 3.814, halfWidth=5.387, halfDepth=7.83;
  // Close the base under the folded metal where it meets the flat roof.
  box(face,0,20.166,centre,2*halfWidth-.014,.193,2*halfDepth-.015,m.copper);
  const rows=15;
  const bend=each(rows+1).map(i=>{
    const a=i/rows*Math.PI/2;
    return [1.837*(1-Math.cos(a)),20.17+2.346*Math.sin(a)];
  });
  for(const s of both) {
    const front=localFace(0,centre,s>0?0:Math.PI);
    const side=localFace(0,centre,-Math.PI/2*s);
    for(const [f,w,d] of [[front,halfWidth,halfDepth],[side,halfDepth,halfWidth]] as const) {
      const point=(a:number,i:number,r=0)=>{
        const [delta,y]=bend[i];
        const h=i*Math.PI/(rows*2);
        return f(a*(w-delta),y+r*Math.sin(h),d-delta+r*Math.cos(h));
      };
      ribbon(g,bend.map((_,i)=>point(-1,i)),bend.map((_,i)=>point(1,i)),m.copper);
      const n=Math.round(w*2/.445);
      for(const j of each(n)) {
        const spine=bend.map((_,i)=>new THREE.Vector3(...point(j*2/n-1,i,.008)));
        const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine),16,j===0?.051:.019,5,false);
        g.add(tube,m.rib);
      }
      box(f,0,20.389,d+.021,2*w,.197,.223,m.rib);
      box(f,0,20.249,d+.013,2*w+.079,.123,.376,m.copper);
    }
    // Raised central plaque and oval dormers. Each surround has a metal
    // inner frame and a rounded outer architrave.
    const f=localFace(0,centre+s*halfDepth,s>0?0:Math.PI);
    box(f,0,20.519,.003,5.362,.547,.801,m.carve);
    box(f,0,21.217,.041,3.391,1.261,1.232,m.carve);
    box(f,0,21.291,.681,2.457,.838,.169,m.light);
    box(f,0,21.3,.781,2.312,.718,.084,m.carve);
    box(f,0,21.898,.037,3.664,.161,1.463,m.light);
    box(f,0,22.008,.047,3.558,.078,1.299,m.rib);
    for(const t of both){
      const x=t*3.217;
      box(f,x,20.407,.111,2.611,.257,.388,m.carve);
      box(f,x,21.312,-.169,1.122,1.483,.811,m.rib);
      onFace(g,f,new THREE.CylinderGeometry(.507,.507,.768,24).rotateX(Math.PI/2)
        .scale(1,1.244,1).translate(x,21.126,.149),m.copper);
      onFace(g,f,new THREE.CircleGeometry(.367,24).scale(1,1.213,1).translate(x,21.126,.547),m.window[0]);
      ring(f,x,21.126,.555,.421,.085,m.light,23,1.239);
      ring(f,x,21.126,.583,.351,.036,m.rib,21,1.212);
      box(f,x,21.126,.57,.031,.873,.038,m.rail);
      box(f,x,21.126,.572,.681,.031,.038,m.rail);
      for(const j of each(5)) {
        const u=t*(1.851+j*.157);
        box(f,u,20.805,.256,.068,.493,.134,m.light);
        box(f,u,.095*Math.cos(j*.421)+21.051,.268,.096,.089,.176,m.carve);
      }
      const u=t*1.443;
      box(f,u,21.292,.601,.283,1.114,.268,m.carve);
      box(f,u,21.784,.627,.387,.123,.331,m.ochre);
      box(f,t*4.846,20.733,.061,.666,1.078,.768,m.carve);
      box(f,t*4.846,21.311,.061,.771,.097,.894,m.light);
      bead(f,t*4.846,21.447,.077,.321,.259,.321,m.carve);
      rod(f,[t*.217,21.411,.874],[t*.907,21.288,.856],.046,m.light);
      rod(f,[t*.217,21.187,.874],[t*.907,21.288,.856],.046,m.light);
      // Turned finials and the pierced transom at the double crest.
      const fin=t*.816;
      drum(f,fin,22.984,.189,.038,1.919,m.rib,.031,8);
      drum(f,fin,24.24,.189,.031,.612,m.copper,.007,8);
      box(f,fin,22.071,.194,.154,.153,.163,m.copper);
      for(const y of [22.312,23.188,23.633,23.896]) {
        drum(f,fin,y,.189,.069,.069,m.rib,.067,8);
        drum(f,fin,y+.061,.189,.041,.031,m.brass,.052,8);
      }
      bead(f,fin,23.743,.189,.152,.144,.152,m.copper,6);
      rod(f,[fin,22.674,.188],[t*.411,22.279,.193],.027,m.rib);
    }
    ring(f,0,21.294,.854,.221,.054,m.light);
    bead(f,0,21.294,.867,.334,.337,.115,m.carve);
    for(const y of [22.267,22.943,23.184])box(f,0,y,.189,1.656,.033,.048,m.rib);
    for(const j of each(7)){
      const x=(j-3)*.219;
      ring(f,x,23.063,.191,.088,.015,m.rib,10);
      box(f,x,23.067,.183,.019,.241,.021,m.copper);
    }
  }
  const w=(halfWidth-1.837)*2,d=(halfDepth-1.837)*2;
  box(face,0,22.464,centre,w+.013,.107,d+.014,m.copper);
  for(const i of each(16))box(face,(i-7.5)*w/16,22.537,centre,.035,.042,d+.011,m.rib);
  box(face,0,22.624,centre,.134,.174,d+.168,m.copper);
}

export function redRoof(yard:Studio) {
  const {m,box}=yard;
  // The flat decks stop behind the proud centre bay.
  box(face,0,19.922,-.171,37.811,.415,23.212,m.trim);
  box(face,0,19.914,11.537,10.654,.478,.881,m.carve);
  eaves(yard,north,37.801,true);
  for(const s of both) {
    eaves(yard,localFace(s*18.9,0,-s*Math.PI/2),23.603,true);
    eaves(yard,at(south,s*15.143,-.164),7.527,false);
    const w=at(south,s*8.223,-.624);
    eaves(yard,w,5.999,true);
    box(w,0,19.789,.147,6.162,.144,.438,m.carve);
    // The stepped end bays carry a raised parapet behind the curved hood.
    box(south,s*15.115,20.351,-.384,7.56,.429,.233,m.carve);
    box(south,s*15.115,20.591,-.412,7.591,.081,.301,m.light);
    for(const j of each(6)) {
      const x=s*(6.462+j*2.22);
      box(face,x,20.142,-.078,.025,.026,21.981,m.ochre);
    }
    // Two screened vents, kept below the principal cornice silhouette.
    for(const i of each(2)) {
      const x=s*(8.08+i*3.016);
      box(face,x,20.411,-7.625,2.091,.597,1.656,m.ochre);
      box(face,x,20.762,-7.625,2.258,.111,1.799,m.rib);
      for(const k of each(5))box(face,x,20.271+k*.082,-6.794,1.972,.049,.075,m.gutter);
    }
  }
  const mid=at(south,0,.014);
  // Gallery level is open, so the central stringcourses start at the eave.
  box(mid,0,19.451,-.199,10.732,.691,.554,m.carve);
  for(const [y,w,h,d,mat] of [
    [19.104,10.721,.096,.116,m.light],[19.247,10.849,.059,.147,m.ochre],
    [19.713,10.922,.132,.184,m.light],[19.893,11.069,.162,.247,m.carve],
    [20.036,11.344,.126,.427,m.light],[20.166,11.296,.073,.433,m.rib],
  ] as const)box(mid,0,y,d*.5,w,h,d,mat);
  for(const i of each(31))box(mid,(i-15)*.339,19.817,.247,.174,.156,.111,m.ochre);
  mansard(yard);
}
