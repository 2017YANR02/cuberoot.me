import * as THREE from 'three';
import { deck, pi, type Station } from './space-shanghai-wangjiang-three-kit';
import { library } from './space-shanghai-wangjiang-three-library';

function salon(k:Station) {
  const {m,box,at,disc,add,patch}=k;
  // Small interview set against the boarding of the service recess.
  // Both the lounge and the river remain visible through the open door.
  at(-.82,deck,1.535,pi/2,()=>{
    for(const d of [-1,1]){
      at(d*.755,0,.025,d*.092,()=>{
        const w=1.372;
        for(const x of [-.552,.552])for(const z of [-.307,.316]){
          disc(m.walnut,x,.071,z,.034,.142,7,.044);
          disc(m.zinc,x,.023,z,.035,.039,7);
        }
        box(m.teal,0,.235,0,w,.224,.809,.063);
        box(m.grey,0,.313,.025,w+.022,.185,.834,.059);
        for(const side of [-1,1]){
          box(m.grey,side*.319,.431,.09,.626,.132,.636,.047);
          box(m.grey,side*.328,.688,-.264,.646,.581,.177,.068,-.102);
          box(m.grey,side*.661,.489,.022,.105,.385,.779,.044);
        }
        box(d<0?m.teal:m.gold,d*.387,.69,-.049,.361,.344,.123,.053,-.26);
      });
    }
    box(m.chalk,0,.445,1.152,1.469,.062,.593,.024);
    box(m.wood,0,.409,1.152,1.375,.024,.549);
    for(const x of [-.664,.664])for(const z of [.932,1.37])
      box(m.chalk,x,.20,z,.049,.402,.049);
    // Plain porcelain service, no labels or copied programme graphic.
    for(const x of [-.431,.431]){
      disc(m.chalk,x,.485,1.129,.087,.018,16);
      disc(m.chalk,x,.548,1.129,.037,.109,16,.046);
      disc(m.walnut,x,.604,1.129,.041,.004,16);
      add(m.chalk,new THREE.TorusGeometry(.029,.006,5,11),x+.046,.548,1.129);
    }
    box(m.navy,.072,.491,1.128,.259,.03,.339);
    box(m.paper,.072,.511,1.128,.245,.011,.333);
    box(m.red,.162,.518,1.128,.016,.004,.331);
  });
  // A small landscape in a light frame and ventilation grille visible
  // behind the interview chairs. The insert is an abstract colour study.
  at(-.278,deck+1.459,1.403,pi/2,()=>{
    box(m.ply,0,0,0,1.431,.908,.056);
    box(m.chalk,0,0,.033,1.373,.854,.014);
    box(m.grey,0,0,.042,1.232,.702,.009);
    patch(m.teal,[-.616,-.132,.048],[-.011,-.202,.048],[.321,.044,.048],[-.616,.146,.048]);
    patch(m.paper,[-.616,-.351,.049],[.616,-.351,.049],[.616,.236,.049],[.251,.112,.049]);
    patch(m.green,[-.616,-.295,.05],[-.455,.351,.05],[-.616,.351,.05]);
    patch(m.shade,[.451,-.283,.051],[.602,.341,.051],[.395,.351,.051]);
    box(m.gold,.422,.047,.054,.036,.588,.005);
  });
  box(m.chalk,-.338,2.412,1.98,.136,.178,3.592);
  for(let i=0;i<4;i++)box(m.zinc,-.412,2.369+i*.029,1.98,.016,.011,3.469);
}

function reading(k:Station) {
  const {m,box,rod,at,disc,add}=k;
  const chair=(x:number,z:number,a:number)=>at(x,deck,z,a,()=>{
    box(m.ply,0,.44,.012,.385,.047,.381,.019);
    for(const s of [-1,1]){
      rod(m.zinc,[s*.163,.011,.184],[s*.163,.435,.157],.024);
      rod(m.zinc,[s*.174,.012,-.157],[s*.178,.729,-.222],.025);
      rod(m.zinc,[s*.161,.429,.149],[s*.161,.629,.163],.022);
      rod(m.zinc,[s*.161,.629,.163],[s*.178,.64,-.216],.023);
    }
    const back=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.177,.715,-.217),new THREE.Vector3(-.143,.789,-.243),
      new THREE.Vector3(.143,.789,-.243),new THREE.Vector3(.177,.715,-.217)
    ]);
    add(m.zinc,new THREE.TubeGeometry(back,9,.014,6));
    box(m.ply,0,.697,-.225,.354,.082,.026,.01,-.099);
  });
  for(const [x,z] of [[-4.932,-2.264],[-3.621,-2.264],[-4.932,.508],[-3.621,.508]]){
    at(x,deck,z,0,()=>{
      box(m.ply,0,.737,0,1.167,.047,.728,.015);
      for(const s of [-1,1]){
        for(const t of [-1,1])box(m.zinc,s*.505,.357,t*.291,.038,.713,.038);
        box(m.zinc,s*.505,.089,0,.033,.032,.611);
      }
      box(m.zinc,0,.691,0,1.028,.051,.037);
      if(x<-4){
        at(.094,0,.033,.166,()=>{
          box(z<0?m.red:m.navy,0,.771,0,.302,.018,.222);
          for(const d of [-1,1])box(m.paper,d*.072,.786,0,.139,.016,.218);
        });
      }
      if(z>0&&x>-4){
        disc(m.chalk,.196,.813,.132,.034,.104);
        disc(m.teal,.196,.865,.132,.026,.005);
      }
    });
    for(const s of [-1,1])chair(x,z+s*.619,s<0?0:pi);
  }
}

export function loungeInterior(k:Station){
  library(k);
  salon(k);
  reading(k);
}
