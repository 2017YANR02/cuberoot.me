import * as THREE from 'three';
import { type Studio, both, ceiling, downlight, pi, switchPlate, trim } from './space-shanghai-shimao-river-home-kit';

// White slab doors and a pair of silver ovens, opposite the dark counter
// in the long working kitchen. The last two metres are a separate laundry.
function fittedRun(k: Studio) {
  const { m, disc, tube } = k;
  trim(k, m.wenge, -.009, .067, .316, 4.598, .134, .489);
  trim(k, m.linen, -1.644, 1.296, .312, 1.341, 2.425, .601);
  for (const [y,h] of [[.678,1.104],[1.86,1.244]]) {
    trim(k, m.satin, -1.972,y,.622,.672,h,.044);
    trim(k, m.silver, -1.746,y,.663,.179,.024,.036);
  }
  trim(k, m.satin, -1.299,.352,.626,.618,.438,.044);
  trim(k, m.satin, -1.299,2.162,.626,.618,.642,.044);
  for (const [y,h] of [[.913,.649],[1.549,.558]]) {
    trim(k,m.silver,-1.3,y,.622,.615,h,.052);
    trim(k,m.piano,-1.3,y-.041,.655,.516,h-.148,.022);
    trim(k,m.silver,-1.3,y+h*.5-.126,.71,.55,.033,.045);
    for (const s of both) {
      trim(k,m.silver,-1.3+s*.239,y+h*.5-.126,.678,.023,.034,.057);
      k.add(m.wenge,new THREE.CylinderGeometry(.031,.031,.018,10).rotateX(pi/2),-1.3+s*.192,y+h*.5-.061,.657);
    }
    trim(k,m.piano,-1.299,y+h*.5-.059,.656,.139,.046,.017);
    trim(k,m.ochre,-1.299,y+h*.5-.057,.667,.037,.01,.006);
  }
  trim(k, m.wenge,.664,.482,.322,3.236,.739,.597);
  trim(k, m.shale,.664,1.27,.038,3.236,.749,.062);
  trim(k, m.linen,.664,2.092,.207,3.236,.791,.388);
  for (let i = 0; i < 6; i++) {
    const x = -.681 + .538*i;
    trim(k, m.satin,x,.48,.629,.532,.729,.043);
    trim(k, m.silver,x,.761,.671,.211,.021,.036);
    trim(k, m.satin,x,2.082,.409,.532,.799,.04);
    trim(k, m.silver,x,1.755,.447,.194,.023,.035);
  }
  // Both bowls are cut through the countertop and lined with stainless steel.
  const bowls = [-.421, .037];
  k.slab(m.shale,[[-.96,.013],[2.282,.013],[2.282,.681],[-.96,.681]],.851,.06,
    bowls.map(x=>[[x-.192,.192],[x+.192,.192],[x+.192,.6],[x-.192,.6]]));
  for (const x of bowls) {
    trim(k, m.silver,x,.842,.396,.412,.022,.44);
    for (const s of both) {
      trim(k, m.silver,x+s*.192,.883,.396,.019,.073,.411);
      trim(k, m.silver,x,.883,.396+s*.202,.379,.073,.017);
    }
    disc(m.wenge,x,.856,.387,.04,.011,.04,1,8);
  }
  tube(m.silver,[[-.192,.916,.124],[-.192,1.232,.124],[-.192,1.293,.218],
    [-.192,1.276,.363],[-.192,1.218,.384]],.018,13);
  disc(m.silver,-.192,.962,.124,.033,.115,.033,1,9);
  trim(k,m.silver,-.128,.998,.124,.122,.019,.019);
  trim(k,m.shale,1.421,.93,.397,1.026,.041,.516);
  for (const x of [1.151,1.685]) {
    disc(m.piano,x,.968,.348,.117,.041,.117,1,16);
    k.ring(m.silver,x,.986,.348,.092,.007,.092,false,12);
    for (let n = 0; n < 4; n++) k.place(x,0,.348,n*pi/2, () =>
      trim(k,m.wenge,.107,1.006,0,.119,.033,.023));
    disc(m.silver,x,.972,.597,.032,.042,.032,1,8);
  }
  trim(k,m.silver,1.428,1.647,.295,1.066,.081,.523);
  trim(k,m.piano,1.428,1.645,.561,1.007,.052,.016);
  trim(k,m.wick,1.426,1.599,.366,.723,.014,.045);
  trim(k,m.wick,-.235,1.682,.317,1.263,.017,.026);
  for (const s of both) {
    const x=.591+s*.081;
    disc(m.aqua,x,1.008,.164,.063,.197,.057,1,11);
    disc(m.oak,x,1.112,.164,.066,.029,.066,1,11);
  }
  trim(k, m.plaster,-.018,2.576,.306,4.62,.189,.619);
}

function utility(k: Studio) {
  const { m, place, add, disc } = k;
  trim(k, m.plaster,9.216,2.478,16.727,2.37,.396,.113);
  for(const y of [.021,2.27]) trim(k, m.wenge,9.214,y,16.734,2.37,.037,.087);
  for(const x of [8.063,9.105,10.352]) trim(k, m.wenge,x,1.14,16.737,.046,2.253,.068);
  k.pane(9.728,1.146,16.738,1.205,2.205);
  trim(k,m.silver,9.188,1.122,16.695,.018,.307,.047);
  place(9.871,0,18.807,pi,()=>{
    for (const base of [.018,.899]) {
      trim(k,m.satin,0,base+.43,.363,.72,.858,.686);
      trim(k,m.silver,0,base+.762,.718,.695,.121,.028);
      trim(k,m.piano,.156,base+.766,.736,.226,.057,.012);
      add(m.silver,new THREE.CylinderGeometry(.256,.256,.071,24).rotateX(pi/2),0,base+.399,.721);
      add(m.piano,new THREE.CylinderGeometry(.211,.211,.036,24).rotateX(pi/2),0,base+.399,.769);
      add(m.silver,new THREE.CylinderGeometry(.033,.033,.032,12).rotateX(pi/2),-.198,base+.767,.74);
    }
    trim(k,m.oak,.957,.053,.336,1.018,.097,.549);
    trim(k,m.plaster,.957,.457,.338,1.081,.751,.601);
    trim(k,m.shell,.957,.847,.344,1.109,.049,.653);
    for (const y of [1.323,1.812,2.28]) {
      trim(k,m.oak,.957,y,.251,1.143,.027,.459);
      for (const s of both) {
        trim(k,m.silver,.957+s*.421,y-.062,.082,.017,.118,.169);
        disc(s>0?m.linen:m.aqua,.953+s*.216,y+.119,.239,.091,.212,.092,.94,12);
      }
    }
  });
  downlight(k,8.896,17.635);
}

export function kitchen(k: Studio) {
  const { m, place }=k;
  place(10.411,0,14.166,pi/2,() => fittedRun(k));
  place(8.055,0,14.928,-pi/2,() => {
    trim(k,m.walnut,0,1.278,.182,2.794,2.543,.316);
    for (let i=0;i<5;i++) {
      const x=(i-2)*.555;
      for(const [y,h] of [[.508,.886],[2.051,.924]]) trim(k,m.plaster,x,y,.355,.547,h,.044);
    }
    trim(k,m.shale,0,.977,.232,2.836,.044,.419);
    trim(k,m.wick,0,1.576,.256,2.49,.017,.026);
    for (const x of [-.966,-.736,-.494]) {
      k.disc(m.silk,x,1.093,.374,.077,.191,.077,1,10);
      k.disc(m.oak,x,1.189,.374,.078,.012,.078,1,10);
    }
    switchPlate(k,.983,1.28,.346);
  });
  for (const z of [12.81,15.617]) {
    trim(k,m.silver,9.134,ceiling-.028,z,.524,.052,.397);
    trim(k,m.glow,9.134,ceiling-.062,z,.478,.02,.355);
  }
  utility(k);
}
