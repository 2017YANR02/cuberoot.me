import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, seq, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';
import { banquette } from './space-shanghai-bund-chartered-hakkasan-seats';
import { flowers, goblet, votive } from './space-shanghai-bund-chartered-hakkasan-service';
import { lobbyCeiling } from './space-shanghai-bund-chartered-hakkasan-lighting';

function nameplate(k:Room,font:Font) {
  const wall=k.frame(-8.165,7.37,pi/2);
  wall.box(0,1.785,0,3.046,3.556,.143,k.m.lacquer);
  wall.box(0,1.94,.072,2.629,.758,.052,k.m.blue);
  for(const s of both) {
    wall.box(0,1.939+s*.313,.101,2.573,.035,.044,k.m.gold);
    wall.box(s*1.435,1.851,.099,.06,3.347,.093,k.m.bronze);
    wall.box(s*1.261,1.938,.109,.034,.627,.057,k.m.gold);
  }
  const label='HAKKASAN';
  for(const letter of label)if(!font.data.glyphs[letter])throw Error('Check Bund 18 lettering '+letter);
  const face=new THREE.ShapeGeometry(font.generateShapes(label,1),2);
  face.computeBoundingBox();
  const size=face.boundingBox!.getSize(new THREE.Vector3());
  face.center().scale(1.861/size.x,.206/size.y,1);
  const v=face.attributes.position,ids=face.index!.array,keep:number[]=[];
  for(let i=0;i<ids.length;i+=3) {
    const a=ids[i],b=ids[i+1],c=ids[i+2];
    const area=(v.getX(b)-v.getX(a))*(v.getY(c)-v.getY(a))-(v.getX(c)-v.getX(a))*(v.getY(b)-v.getY(a));
    if(Math.abs(area)>.0000003)keep.push(a,b,c);
  }
  face.setIndex(keep);
  wall.add(face,0,1.939,.121,k.m.amberGlow);
}

function liftBank(k:Room) {
  // Aligned beneath the two lifts already used on the upper landing.
  const {m,frame}=k;
  const f=frame(-13.54,7.415,-pi/2);
  for(const s of both) {
    const u=1.043*s;
    f.box(u,1.261,.068,1.824,2.52,.151,m.lacquer);
    for(const t of both) {
      f.box(u+.374*t,1.119,.151,.732,2.231,.061,m.bronze);
      f.box(u+.711*t,1.127,.193,.035,2.246,.051,m.gold);
      f.box(u+.037*t,1.139,.188,.013,2.219,.018,m.steel);
    }
    f.box(u,2.363,.156,.385,.141,.072,m.blue);
    f.box(u,2.362,.199,.061,.024,.021,m.lamp);
  }
  f.box(0,1.123,.089,.143,.44,.074,m.bronze);
  for(const s of both)f.box(0,1.119+s*.082,.138,.061,.048,.043,m.china);
}

function desk(k:Room) {
  const {frame,m}=k;
  const f=frame(-9.328,7.338,pi/2);
  f.box(0,.062,0,1.798,.122,.602,m.lacquer);
  f.box(0,.549,0,1.885,.86,.677,m.blue);
  f.box(0,.983,0,1.966,.079,.738,m.stone);
  for(const i of seq(15))f.box((i-7)*.121,.529,.345,.056,.826,.066,i%3?m.lacquer:m.bronze);
  for(const h of [.139,.927])f.box(0,h,.369,1.894,.044,.046,m.gold);
  f.box(.144,1.039,0,.505,.031,.374,m.plum);
  for(const s of both)f.box(.144+s*.12,1.057,0,.221,.012,.322,m.napkin);
  flowers(k,f.at(-.649,1.023,.034));
  votive(k,f.at(.657,1.023,.074));
  // Facing the lift is the short sofa and paired oval cocktail tables.
  banquette(k,frame(-11.495,8.961,pi),2,1.881,m.cream);
  for(const s of both) {
    const x=-11.494+s*.477,z=8.027;
    k.cone([x,.022,z],.174,.046,m.bronze,.161,9);
    k.cone([x,.281,z],.046,.504,m.lacquer,.036,8,true);
    k.add(new THREE.CylinderGeometry(.318,.29,.037,13).scale(1.27,1,.866),[x,.527,z],m.stone);
    goblet(k,[x+.097,.546,z-.058],true);
    votive(k,[x-.182,.546,z+.027]);
  }
}

export function reception(k:Room,font:Font) {
  nameplate(k,font);
  liftBank(k);
  desk(k);
  lobbyCeiling(k);
}
