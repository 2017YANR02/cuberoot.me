import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { panel, wordmark, type Face } from './space-shanghai-block';
import { signature } from './space-bund-broadway-script';
import labels from './space-shanghai-inscriptions.json';
import { sides, type House } from './space-bund-broadway-wall';

function scroll(h: House, f: Face, x: number, y: number, z: number, radius: number, dir: number) {
  const points=Array.from({length:13},(_,i)=>{
    const t=i/12, r=radius*(.12+.92*t), a=8.75*t-2.22;
    return new THREE.Vector3(...f(x+Math.cos(a)*dir*r,y+Math.sin(a)*r,z));
  });
  const curve=new THREE.CatmullRomCurve3(points);
  h.g.add(new THREE.TubeGeometry(curve,18,radius<.1?.017:.028,5,false),h.frame);
}

export function marquee(h: House, f: Face, font: Font) {
  const {g,bronze,brass,frame,steel,lamp,stone}=h;
  const gilt=h.finish('gilt characters',0xffcf62,.44,.26,1.19);
  const box=(w:number,b:number,d:number,x:number,y:number,z:number,m:THREE.Material) =>
    panel(g,f,[w,b,d],[x,y,z],m);
  // Five pairs of opal soffit panels form the underside of the cantilever.
  box(9.14,.226,2.694,0,4.119,1.336,bronze);
  box(9.032,.058,2.527,0,4.008,1.317,frame);
  for (let i=-2;i<=2;i++) {
    for (const depth of [.637,1.99]) {
      box(1.367,.058,.892,i*1.701,3.966,depth,bronze);
      box(1.225,.044,.757,i*1.701,3.929,depth,lamp);
      for (const d of sides) {
        box(1.278,.038,.031,i*1.701,3.914,depth+d*.387,frame);
        box(.036,.038,.747,i*1.701+d*.624,3.914,depth,frame);
      }
    }
    if (i<2) {
      const x=(i+.5)*1.701;
      g.add(new THREE.CylinderGeometry(.122,.122,.056,12),steel,f(x,3.963,1.309));
      g.add(new THREE.CylinderGeometry(.093,.093,.055,12),lamp,f(x,3.942,1.309));
    }
  }
  box(9.091,.737,2.657,0,4.584,1.333,bronze);
  box(9.186,.096,2.735,0,4.163,1.359,steel);
  box(9.076,.071,2.735,0,4.256,1.353,frame);
  box(9.063,.076,2.717,0,4.962,1.344,frame);
  box(6.258,.727,.073,0,4.6,2.685,bronze);
  for (const b of [4.316,4.883]) box(6.246,.014,.026,0,b,2.726,frame);
  for (const s of sides) {
    box(1.417,.737,.085,s*3.83,4.595,2.69,h.lacquer);
    for (let i=0;i<6;i++) {
      const x=s*(3.383+.164*i);
      box(.104,.423,.094,x,4.717,2.771,frame);
      g.beam(f(x-s*.073,4.853,2.787),f(x,4.942,2.787),.045,steel);
      g.beam(f(x+s*.073,4.853,2.787),f(x,4.942,2.787),.045,steel);
      scroll(h,f,x,4.402,2.808,.065,s);
    }
    for (const d of sides) {
      const x=s*(3.793+d*.532);
      scroll(h,f,x,4.453,2.793,.173,s*d);
      g.beam(f(x+s*d*.131,4.519,2.789),f(x+s*d*.161,4.965,2.789),.05,frame);
    }
    box(.14,.472,1.996,s*4.485,4.531,1.377,frame);
    for (let i=0;i<9;i++) box(.112,.529,.04,s*4.565,4.537,.47+.221*i,bronze);
    for (const u of [1.038,3.137]) {
      box(.064,.964,.104,s*u,5.392,2.399,bronze);
      g.beam(f(s*u,5.012,1.65),f(s*u,5.664,2.369),.049,bronze);
      g.add(new THREE.CylinderGeometry(.155,.129,.089,10),frame,f(s*u,5.04,2.369));
    }
  }
  box(7.042,.077,.141,0,5.644,2.422,bronze);
  wordmark(g,f,font,labels.broadway,[0,4.597,2.743],4.077,.382,steel,
    {depth:.052,slant:.061,weight:.003,spacing:.049});
  signature(h,f,labels.broadwayName,gilt);

  // Three relief panels at the top of the blank central pier.
  for (const [x,w] of [[-3.894,2.38],[0,5.085],[3.894,2.38]]) {
    box(w,1.321,.167,x,11.685,.069,stone);
    for (let i=0;i<3;i++) box(w,.037,.057,x,11.399+i*.332,.167,h.frame);
    box(.259,.61,.133,x,11.355,.221,stone);
    box(.349,.104,.255,x,11.609,.201,h.ivory);
    for (const d of sides) {
      const p=x+d*.308;
      g.add(new THREE.CylinderGeometry(.183,.183,.091,12).rotateX(Math.PI/2),stone,f(p,11.297,.244));
      g.add(new THREE.CylinderGeometry(.126,.126,.098,12).rotateX(Math.PI/2),h.ivory,f(p,11.301,.271));
      box(.366,.146,.082,x+d*.54,11.211,.203,h.ivory);
    }
  }
  for (const d of sides) {
    box(.617,1.116,.066,d*4.428,2.882,.142,bronze);
    box(.293,1.306,.099,d*4.428,2.895,.197,lamp);
    for (const k of sides) {
      box(.398,.071,.178,d*4.428,2.895+k*.659,.197,frame);
      box(.029,1.301,.136,d*4.428+k*.156,2.895,.198,bronze);
      box(.036,.058,.045,d*4.428+k*.131,2.895+k*.598,.258,brass);
    }
    if (d===1) continue;
    box(.763,.514,.033,d*3.567,1.96,.107,brass);
    box(.711,.463,.034,d*3.567,1.96,.14,stone);
    for (let j=0;j<4;j++) box(j? .446 : .613,.024,.02,d*3.567,2.063-.075*j,.165,frame);
  }
  // A cast plaque and the short parking marker sit to the west of the drum.
  box(.579,.374,.053,-4.762,1.961,.113,brass);
  box(.531,.338,.052,-4.762,1.961,.148,h.lacquer);
  for (const dir of sides) for (const v of sides) {
    g.add(new THREE.IcosahedronGeometry(.014,0),brass,f(-4.762+dir*.228,1.962+v*.137,.177));
  }
  for (let i=0;i<3;i++) box(i===0?.319:.234,.021,.026,-4.762,2.031-i*.064,.183,brass);
  box(.415,.124,.363,-3.044,.648,.489,brass);
  box(.343,1.369,.098,-3.044,1.314,.506,brass);
  box(.304,1.297,.034,-3.044,1.315,.561,h.wood);
  wordmark(g,f,font,'P',[-3.044,1.761,.585],.171,.172,stone,{depth:.014,weight:0});
  for (const y of [.892,1.176,1.542]) box(.252,.016,.029,-3.044,y,.585,brass);
  for (const y of [1.268,1.319,1.383]) box(.144,.014,.026,-3.044,y,.591,stone);
}
