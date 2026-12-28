import * as THREE from 'three';
import { sides, type Stonework } from './space-bund-hsbc-kit';

// The outer arches share a cutout in the old frontage. They are not
// interchangeable: the Fuzhou Road end has a raised sill, and only the
// north end by the Custom House reaches the pavement.
function arch(k:Stonework, x:number) {
  const {m,slab,box,rim,g}=k;
  const bottom=x>0 ? .151 : 1.243;
  slab(x,3.437,3.937,-.369,.147,3.112,m.granite);
  slab(x,3.714,3.838,-.348,.237,3.127,m.cornice);
  slab(x,3.887,3.984,-.328,.204,3.124,m.granite);
  rim(x,3.9,0,[[1.554,-.317],[1.557,.192],[1.476,.203],[1.476,-.358]],m.shadow,24,true);
  rim(x,3.9,0,[[1.502,.108],[1.507,.241],[1.479,.26],[1.454,.239]],m.cornice,24,true);
  g.add(new THREE.CircleGeometry(1.503,24,0,Math.PI),m.glass,[x,3.9,-.339]);
  for (let j=-3; j<=3; j++) {
    const u=j*.366, h=Math.sqrt(1.47**2-u*u);
    box(x+u,3.888+h/2,-.296,.031,h,.083,m.black);
  }
  box(x,4.266,-.287,2.869,.046,.073,m.black);
  for (const s of sides) {
    slab(x+s*1.317,bottom,3.541,-.36,.144,.492,m.granite);
    slab(x+s*1.205,bottom-.013,3.697,.121,.202,.173,m.cornice);
    slab(x+s*1.485,bottom-.008,3.896,.041,.221,.141,m.granite);
    slab(x+s*1.107,bottom+.009,3.532,-.329,-.14,.147,m.black);
  }
  for (let j=-6; j<=6; j++) box(x+j*.184,3.582,.164,.115,.115,.102,m.cornice);
}

function southWindow(k:Stonework) {
  const {m,slab,box,frame}=k;
  const x=-37.5;
  slab(x,-.501,1.227,-.319,.129,3.142,m.granite);
  slab(x,1.109,1.311,-.368,.476,3.55,m.cornice);
  slab(x,1.269,3.478,-.348,-.303,2.166,m.sheer);
  frame(x,2.374,-.221,2.164,2.277,.083,.196,m.black);
  for (const u of [-.776,-.126,0,.126,.776]) box(x+u,2.372,-.264,u ? .026 : .052,2.202,.097,m.black);
  for (const y of [1.455,2.697,2.773,3.318]) box(x,y,-.218,2.091,.041,.123,m.black);
}

function northDoor(k:Stonework) {
  const {m,slab,box,g,frame}=k;
  const x=37.5, threshold=.162, rise=(threshold+.44)/3;
  for (let j=0; j<3; j++) {
    const d=.672+.344*j, y=threshold-rise*j, w=3.009+.304*j;
    slab(x,y-rise-.009,y,-.364-.004*j,d,w,m.granite);
    slab(x,y-.058,y+.002,d-.056,d+.033,w+.051,m.riser);
  }
  slab(x,.155,3.516,-.37,-.34,2.244,m.dark);
  frame(x,1.841,-.156,2.154,3.331,.073,.13,m.gate);
  for (const s of sides) {
    const u=x+s*.495;
    slab(u,.169,3.43,-.313,-.227,.974,m.glass);
    frame(u,1.831,-.178,.967,3.234,.071,.104,m.bronze);
    slab(u,.193,.87,-.232,-.114,.91,m.gate);
    frame(u,.537,-.11,.73,.487,.043,.065,m.bronze);
    box(u,2.797,-.141,.946,.109,.079,m.gate);
    box(u,3.084,-.157,.038,.563,.052,m.bronze);
    const hand=x+s*.131;
    for (const y of [1.346,1.91]) box(hand,y,-.065,.062,.038,.226,m.bronze);
    g.add(new THREE.CylinderGeometry(.019,.019,.638,8),m.high,[hand,1.628,.056]);
  }
}

export function wingWindows(k:Stonework) {
  const {m,box,slab}=k;
  for (const s of sides) {
    arch(k,s*37.5);
    // Fit dark copper casements inside the old sills, keeping the
    // existing panes, recesses and meeting rails as the back layer.
    for (const u of [19,23.5,28,32.5]) {
      const x=u*s;
      k.frame(x,2.401,-.326,2.411,2.214,.067,.092,m.black);
      for (const d of [-.902,-.142,.142,.902]) {
        box(x+d,2.4,-.386,.034,2.213,.078,m.black);
        box(x+d,5.203,-.384,.038,.866,.082,m.black);
      }
      for (const y of [1.473,2.716,2.841,3.343]) box(x,y,-.349,2.419,.039,.061,m.black);
    }
    slab(s*26.718,3.756,4.157,.037,.226,18.102,m.course);
    slab(s*26.721,3.728,3.797,.038,.303,18.123,m.cornice);
    slab(s*26.72,4.136,4.213,.034,.312,18.099,m.cornice);
  }
  southWindow(k);
  northDoor(k);
}
