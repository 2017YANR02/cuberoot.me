import * as THREE from 'three';
import type { CourtFrame } from './space-shanghai-bund-shuyin-kit';
import { sides } from './space-shanghai-bund-shuyin-timber';

export function table(f:CourtFrame,floor:number,w:number,d:number) {
  const {m,box,beam}=f;
  box(m.wood,0,floor+.804,0,w,.064,d);
  box(m.frame,0,floor+.739,0,w-.076,.075,d-.061);
  for(const side of sides) {
    box(m.strip,0,floor+.639,side*(d/2-.094),w-.174,.143,.042);
    const x=side*(w/2-.125);
    for(const dir of sides) {
      const z=dir*(d/2-.101);
      box(m.frame,x,floor+.367,z,.078,.744,.082);
      beam(m.strip,[x-side*.172,floor+.661,z],[x,floor+.425,z],.047);
    }
    box(m.strip,x,floor+.225,0,.054,.055,d-.196);
  }
}

export function armchair(f:CourtFrame,lo:number,upholstered=false) {
  const {m,box,beam,add}=f;
  box(m.strip,0,lo+.443,0,.634,.074,.585);
  box(upholstered?m.red:m.wood,0,lo+.491,0,.577,.055,.53);
  const back=new THREE.BoxGeometry(upholstered?.61:.206,.568,.055).rotateX(-.131);
  add(upholstered?m.red:m.strip,back,0,lo+.768,-.286);
  box(m.frame,0,lo+1.048,-.333,.687,.087,.077);
  for(const dir of sides) {
    const x=dir*.273;
    beam(m.frame,[x,lo,-.192],[x,lo+1.042,-.323],.052);
    box(m.frame,x,lo+.34,.193,.051,.689,.051);
    box(m.wood,x,lo+.694,-.025,.078,.065,.628);
    box(m.strip,x,lo+.171,-.011,.036,.046,.436);
    if(!upholstered) {
      beam(m.strip,[x,lo+.64,-.032],[x,lo+.51,.08],.043);
      box(m.frame,x*.65,lo+.748,-.282,.025,.48,.023);
    }
  }
  box(m.frame,0,lo+.156,.188,.538,.054,.04);
}

// Thread-bound fascicles in two layers of cloth boards. Mix empty shelves
// and grouped folios, with narrow ivory slips identifying each closed case.
export function books(f:CourtFrame,lo:number,w:number) {
  const {m,box}=f;
  box(m.frame,0,lo+1.145,-.22,w,2.27,.061);
  box(m.strip,0,lo+.203,0,w,.396,.468);
  box(m.wood,0,lo+2.31,0,w+.13,.088,.556);
  for(const dir of [-1,0,1]) box(m.frame,dir*(w-.076)/2,lo+1.32,0,.072,1.906,.495);
  for(let j=0;j<4;j++) {
    const y=lo+.424+.458*j;
    box(m.wood,0,y,0,w-.058,.059,.507);
    for(let i=0;i<4;i++) {
      const tag=(i+3*j+Math.round(w*17))%7;
      if(!tag) continue;
      const x=(i-1.5)*(w-.17)/4+.018*Math.sin(j*4.278+i);
      const height=.113+tag*.027;
      const size=w*.167-.01*(tag%3);
      box(tag===3?m.strip:m.blue,x,y+.029+height*.5,.037,size,height,.374);
      box(m.paper,x,y+.03+height*.5,.224,size-.033,height-.036,.014);
      box(m.blue,x-size*.34,y+.034+height*.5,.235,.031,height-.019,.014);
      if(tag>2)box(m.frame,x,y+.026+height*.52,.233,size-.039,.012,.005);
    }
  }
}

export function tea(f:CourtFrame,y:number) {
  const {m,cylinder,box,add}=f;
  box(m.frame,0,y+.018,0,.594,.035,.336);
  const base=y+.036;
  cylinder(m.jade,0,0,base,base+.101,.074,.09,12);
  cylinder(m.jade,0,0,base+.097,base+.15,.092,.055,12);
  cylinder(m.metal,0,0,base+.151,base+.177,.021,.014,8);
  add(m.jade,new THREE.CylinderGeometry(.018,.036,.113,8).rotateZ(-.965),.106,base+.104,0);
  add(m.jade,new THREE.TorusGeometry(.059,.012,4,10,Math.PI).rotateZ(Math.PI/2),-.069,base+.082,0);
  for(const s of sides) {
    cylinder(m.paper,.221*s,.072,base,base+.062,.032,.049,10);
    cylinder(m.frame,.221*s,.072,base+.062,base+.064,.038,.038,10);
  }
}

export function readingDesk(f:CourtFrame,level:number) {
  const {m,add,cylinder,box,beam}=f;
  table(f,level,2.548,.957);
  const y=level+.836;
  box(m.paper,0,y+.005,-.04,1.053,.009,.606);
  for(const side of sides) {
    const x=side*.517;
    add(m.paper,new THREE.CylinderGeometry(.043,.043,.608,10).rotateX(Math.PI/2),x,y+.044,-.04);
    for(const edge of sides)
      add(m.strip,new THREE.CylinderGeometry(.028,.028,.051,8).rotateX(Math.PI/2),x,y+.044,-.04+edge*.318);
  }
  // Fine horizontal washes on the opened sheet, not reproduced text.
  for(let j=0;j<5;j++) {
    const z=-.204+.073*j;
    box(m.brickFace,.12*Math.sin(j*3.2),y+.01,z,.425+.123*Math.cos(j*1.4),.0015,.012);
  }
  box(m.ink,-.826,y+.042,.163,.295,.084,.181);
  cylinder(m.dark,-.85,.167,y+.08,y+.093,.053,.058,10);
  cylinder(m.jade,-.843,-.173,y,y+.157,.075,.071);
  cylinder(m.ink,-.843,-.173,y+.157,y+.161,.056,.056);
  for(let j=0;j<4;j++) {
    const x=-.807-.027*j, z=-.24+.05*j;
    beam(m.wood,[-.843,y+.087,-.173],[x,y+.37,z],.013);
    beam(m.ink,[x,y+.37,z],[x+(x+.843)*.17,y+.415,z+(z+.173)*.17],.026);
  }
  for(let i=0;i<3;i++) {
    const pile=f.sub(.862,-.08,.066*(i-1));
    pile.box(m.blue,0,y+.024+i*.048,0,.302,.048,.36);
    pile.box(m.paper,0,y+.024+i*.048,.178,.277,.031,.012);
    if(i===2)pile.box(m.paper,.092,y+.145,0,.039,.003,.261);
  }
  cylinder(m.red,.759,.264,y,y+.109,.031,.024,6);
}

export function hangingScroll(f:CourtFrame,level:number) {
  const {box,m,beam}=f;
  const y=level+1.996;
  box(m.strip,0,y,0,1.305,2.066,.054);
  box(m.paper,0,y,.029,1.122,1.788,.021);
  for(const s of sides) {
    box(m.wood,0,y+s*1.02,.018,1.424,.052,.074);
    box(m.metal,s*.73,y-1.02,.018,.053,.071,.071);
  }
  const mount=f.sub(0,.04);
  mount.elevation(m.brickFace,[[-.54,y-.32],[-.531,y+.04],[-.279,y+.358],[-.141,y+.193],
    [.15,y+.565],[.304,y+.178],[.461,y+.233],[.517,y-.265]],.002,.007);
  mount.elevation(m.dark,[[-.53,y-.42],[-.53,y-.131],[-.302,y+.174],[-.19,y-.18],
    [.072,y+.065],[.279,y-.32],[.492,y-.072],[.53,y-.423]],.011,.007);
  beam(m.ink,[-.26,y-.6,.064],[.292,y-.6,.064],.018);
  for(const j of [0,1,2])box(m.brickFace,.165-j*.126,y-.68-j*.05,.047,.355,.009,.011);
  box(m.red,.417,y-.733,.047,.056,.065,.014);
}
