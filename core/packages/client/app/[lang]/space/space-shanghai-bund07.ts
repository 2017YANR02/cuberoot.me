import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bankKit, pi, row, signs, type Bank, type Frame } from './space-shanghai-bund07-kit';
import { bankingRoom } from './space-shanghai-bund07-room';
import { glazing } from './space-shanghai-bund07-door';
import { bankingCounter } from './space-shanghai-bund07-counter';
import { publicSeating } from './space-shanghai-bund07-furniture';

function orchid(k:Bank,f:Frame) {
  const {m}=k;
  f.turned(m.paper,0,0,0,[[.087,0],[.102,.014],[.107,.139],[.118,.19],[.109,.21],[.089,.209],[.082,.177]],14);
  f.drum(m.leaf,0,.192,0,.089,.012,.089,12);
  for(const i of row(5)){
    const leaf=f.at(0,0,0,2.4*i);
    leaf.add(i%2?m.leaf:m.tip,new THREE.SphereGeometry(1,7,4).scale(.137,.013,.047).rotateZ(.41+i*.023),.107,.249,0);
  }
  for(const s of signs) {
    const stem=f.at(.02*s,0,0,.34*s);
    stem.tube(m.leaf,[[0,.192,0],[.022*s,.447,0],[.063*s,.681,.004],[.142*s,.714,.006],[.273*s,.656,.002]],.005,14,4);
    for (const [x,y] of [[.07,.683],[.146,.713],[.219,.689]]) {
      const blossom=stem.at(x*s,y,.008,s*(1.061-x*2.7));
      for(const i of row(5)){
        const a=i*2*pi/5;
        blossom.add(m.orchid,new THREE.SphereGeometry(1,6,4).scale(.038,.023,.01).rotateZ(a),.029*Math.cos(a),.029*Math.sin(a),0);
      }
      blossom.oval(m.paper,0,0,.014,.019,.014,.012,6);
      blossom.oval(m.brass,0,.003,.027,.01,.008,.007,5);
    }
    stem.oval(m.orchid,.268*s,.659,.002,.017,.02,.012,6);
  }
}

function visitorStand(k:Bank) {
  const {m,room}=k;
  const f=room.at(-2.929,0,-4.711,.344);
  f.round(m.green,0,.04,0,.613,.078,.439,.067);
  f.box(m.bronze,0,.631,0,.117,1.122,.088);
  f.box(m.brass,0,.571,.045,.021,.977,.019);
  f.round(m.walnut,0,1.461,0,.814,.859,.112,.042);
  f.box(m.brass,0,1.465,.061,.762,.816,.016);
  f.box(m.navy,0,1.466,.072,.732,.786,.013);
  f.text(m.paper,'上海分行',0,1.688,.084,.46,.087);
  f.text(m.paper,'Shanghai Branch',0,1.563,.084,.594,.067);
  f.box(m.brass,0,1.451,.083,.562,.009,.007);
  f.text(m.paper,'Bangkok Bank',0,1.283,.085,.507,.072);
}

// This addition occupies only the ground-floor public hall. Great Northern
// Telegraph still owns the complete street facade, upper storeys and roof.
export function bund07Hall(lots:Lot,material:MaterialFactory,font:Font) {
  const k=bankKit(lots,material,font);
  glazing(k);
  bankingRoom(k);
  bankingCounter(k);
  publicSeating(k);
  visitorStand(k);
  orchid(k,k.room.at(3.346,1.037,-9.251,-.196));
  orchid(k,k.room.at(-3.292,1.037,-9.261,.358));
  return k.ready();
}
