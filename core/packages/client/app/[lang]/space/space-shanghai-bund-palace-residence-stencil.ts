import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';

// The first two studios on the long sight line have condensed numerals
// painted from skirting to ceiling. The counter in the 8 is almost a slot.
// Construct those curves in section. Smaller signs keep the city sign font.
function emblem(value:string):THREE.Shape {
  const s=new THREE.Shape();
  if(value==='3') {
    s.moveTo(.012,.716);
    s.lineTo(.012,.821);
    s.bezierCurveTo(.012,.96,.078,1,.188,1);
    s.bezierCurveTo(.302,1,.371,.963,.371,.809);
    s.lineTo(.371,.662);
    s.bezierCurveTo(.371,.565,.346,.536,.273,.504);
    s.bezierCurveTo(.351,.479,.381,.438,.381,.348);
    s.lineTo(.381,.203);
    s.bezierCurveTo(.381,.063,.325,0,.188,0);
    s.bezierCurveTo(.055,0,0,.054,0,.198);
    s.lineTo(0,.307);s.lineTo(.138,.307);
    s.lineTo(.138,.188);
    s.bezierCurveTo(.138,.088,.243,.088,.243,.187);
    s.lineTo(.243,.367);
    s.quadraticCurveTo(.243,.446,.159,.446);
    s.lineTo(.115,.446);s.lineTo(.115,.563);s.lineTo(.161,.563);
    s.quadraticCurveTo(.236,.563,.236,.648);
    s.lineTo(.236,.814);
    s.bezierCurveTo(.236,.918,.144,.918,.144,.813);
    s.lineTo(.144,.716);
    s.closePath();
  }else{
    const eight=value==='8';
    s.moveTo(.191,1);
    s.bezierCurveTo(.314,1,.378,.939,.378,.817);
    if(eight) {
      s.lineTo(.378,.679);
      s.bezierCurveTo(.378,.574,.345,.536,.281,.504);
      s.bezierCurveTo(.353,.48,.389,.428,.389,.334);
    }
    s.lineTo(.389,.194);
    s.bezierCurveTo(.389,.055,.321,0,.191,0);
    s.bezierCurveTo(.068,0,0,.056,0,.183);
    if(eight) {
      s.lineTo(0,.336);
      s.bezierCurveTo(0,.421,.029,.469,.102,.504);
      s.bezierCurveTo(.048,.529,.009,.574,.009,.673);
    }else{
      s.lineTo(0,.284);s.lineTo(.138,.284);s.lineTo(.138,.187);
      s.bezierCurveTo(.138,.1,.246,.1,.246,.19);
      s.lineTo(.246,.389);
      s.bezierCurveTo(.169,.328,.009,.363,.009,.503);
    }
    s.lineTo(.009,.818);
    s.bezierCurveTo(.009,.933,.068,1,.191,1);
    s.closePath();
    for(const [a,b] of eight?[[.189,.375],[.639,.814]]:[[.549,.813]]) {
      const hole=new THREE.Path();
      hole.moveTo(.14,a);
      hole.bezierCurveTo(.14,a-.092,.247,a-.092,.247,a);
      hole.lineTo(.247,b);
      hole.bezierCurveTo(.247,b+.092,.14,b+.092,.14,b);
      hole.closePath();
      s.holes.push(hole);
    }
  }
  return s;
}

export function numerals(label:string,font:Font) {
  if(label==='38'||label==='39'||label==='33'){
    const a=emblem('3'),b=emblem(label[1]);
    const shift=(curve:THREE.Path)=>curve.getPoints(5).map(p=>p.add(new THREE.Vector2(.415,0)));
    const second=new THREE.Shape(shift(b));
    second.holes=b.holes.map(h=>new THREE.Path(shift(h)));
    return new THREE.ShapeGeometry([a,second],5);
  }
  return new THREE.ShapeGeometry(font.generateShapes(label,1),4);
}
