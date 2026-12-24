import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { both, each, face, terrace, type Mat, type Studio } from './space-bund-red-hall-craft';
import { court } from './space-bund-red-hall-grounds';

export function garden(yard:Studio) {
  const {m,g,box,rod,drum}=yard;
  // Seeded, so a new export keeps the same pruning and blossom positions.
  let seed=106;
  const pick=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

  function clump(x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,round=false) {
    const leaf=new THREE.IcosahedronGeometry(.5,round?1:0);
    const p=leaf.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      const bulge=1+.057*Math.sin(17*a+3*b+13*c+seed*.07);
      p.setXYZ(i,a*w*bulge,b*h*bulge,c*d*bulge);
    }
    leaf.computeVertexNormals();
    leaf.rotateY((pick()-.5)*.35);
    g.add(leaf,mat,[x,y,z]);
  }

  function planter(x:number,y:number,z:number,w:number,d:number,h:number,edge:Mat) {
    box(face,x,y+h*.499,z,w,h,d,edge);
    box(face,x,y+h-.029,z,w+.052,.107,d+.042,m.greyEdge);
    box(face,x,y+h+.032,z,w-.192,.033,d-.192,m.hedge);
    return y+h;
  }

  function hedge(x:number,y:number,z:number,w:number,d:number,h:number,light:boolean) {
    const n=Math.ceil(Math.max(w,d)/.693);
    box(face,x,y+h*.353,z,w-.117,h*.781,d-.111,light?m.buds:m.hedge);
    for(const i of each(n)) {
      const t=(i+.5)/n-.5,a=.81+pick()*.31;
      clump(x+(w>d?w*t:0),y+h*.659,z+(d>=w?d*t:0),
        w>d?1.057:w,h*.654*a,d>=w?1.041:d,light?m.buds:pick()>.875?m.silver:m.hedge);
    }
  }

  function urn(x:number,y:number,z:number,r:number) {
    const base=y+.549;
    drum(face,x,y+.271,z,r*.644,.548,m.gutter,r,10);
    drum(face,x,base-.042,z,r*1.071,.067,m.ochre,r*1.071,10);
    drum(face,x,base,z,r*.89,.039,m.trim,r*.89,10);
    drum(face,x,base+.193,z,.045,.443,m.bark,.033,7);
    clump(x,base+r*1.34,z,r*2.399,r*1.968,r*2.345,m.hedge,true);
    for(const i of each(7)){
      const t=2.4*i;
      clump(x+r*.697*Math.sin(t),base+r*(.81+.856*pick()),z+r*.713*Math.cos(t),
        r*.978,r*.747,r*.968,i%3?m.hedge:m.silver);
    }
  }

  function lamp(x:number,y:number,z:number) {
    box(face,x,y+.251,z,.102,.524,.117,m.gutter);
    box(face,x,y+.062,z,.201,.139,.217,m.rail);
    box(face,x,y+.571,z,.181,.156,.191,m.gold);
    for(const s of both)box(face,x+.069*s,y+.572,z,.051,.177,.196,m.rail);
    box(face,x,y+.691,z,.243,.113,.249,m.gutter);
  }

  function bench(x:number,y:number,z:number,angle:number) {
    const f=localFace(x,z,angle);
    for(const s of both){
      const u=s*.901;
      box(f,u,y+.212,0,.132,.426,.479,m.rail);
      box(f,u,y+.031,0,.358,.066,.581,m.gutter);
      rod(f,[u,y+.391,-.215],[u,y+.861,-.326],.081,m.gutter);
      box(f,u,y+.78,-.24,.177,.078,.068,m.brass);
    }
    for(const j of each(6))box(f,0,y+.439,-.263+.104*j,2.253,.069,.09,m.oak);
    for(const j of each(3))box(f,0,y+.596+j*.118,-.207-j*.029,2.236,.104,.062,m.oak);
  }

  // Two long perennial borders stop at the central flight of steps.
  for(const s of both) {
    const y=planter(12.222*s,terrace,12.884,12.903,1.351,.148,m.trim);
    hedge(12.211*s,y,12.676,12.644,.729,.226,false);
    hedge(10.141*s,y,13.229,8.378,.439,.211,true);
    for(const i of each(5)){
      const x=s*(6.476+i*2.762);
      clump(x,y+.307,12.718,1.539,.815,1.083,m.hedge,true);
      clump(x+s*.548,y+.256,12.773,.836,.556,.819,m.silver);
      box(face,x,y+.042,13.363,.363,.094,.143,m.gutter);
      box(face,x,y+.091,13.356,.269,.031,.093,m.gold);
    }
    for(const j of each(28)) {
      const x=s*(6.046+j*.451+pick()*.139),z=13.164+pick()*.067;
      const h=.241+pick()*.088;
      clump(x,y+h*.639,z,.484,h*.842,.369,j<18?m.buds:m.silver);
      if(j%3===0)for(let i=0;i<6;i++){
        clump(x+(pick()-.5)*.292,y+h+pick()*.063,z+(pick()-.5)*.241,.079,.068,.081,m.bloom);
      }
    }
  }

  // A clipped, striped bed and three light crowns mark the western edge
  // of the forecourt. Leave the middle clear from the quay to the doors.
  const bed=planter(-22.683,terrace,31.536,12.514,5.911,.44,m.trim);
  for(const j of each(9))hedge(-28.031+j*1.327,bed,31.557,1.298,5.634,.563,j%2===0);
  for(const [x,h,r] of [[-27.054,5.681,1.47],[-22.841,5.757,1.652],[-18.419,6.759,1.816]]) {
    tree(g,[x,bed,30.469],h,r,m.bark,m.leaf);
    box(face,x,bed+.255,30.527,.908,.568,.968,m.hedge);
    box(face,x,bed+.542,30.444,.617,.033,.659,m.rail);
  }
  const corner=planter(-39.197,terrace,31.63,4.354,5.793,.423,m.trim);
  hedge(-39.199,corner,31.634,4.044,4.988,.588,false);
  for(const s of both)hedge(-39.207+s*.986,corner+.528,31.788,1.967,4.512,.278,true);
  bench(-39.236,terrace,27.722,Math.PI);
  bench(-23.606,terrace,27.911,Math.PI);
  for(const x of [-37.16,-29.199,-16.006])lamp(x,terrace,28.715);
  // Small pockets frame the sunken garden while keeping its road and
  // the foot of the gentle west ramp walkable.
  // Low beds guard the two short drops beside the access stair without
  // narrowing the landing or the through route along the quay.
  for(const [x,w] of [[-49.559,.768],[-57.959,2.248]]) {
    const y=planter(x,-.524,25.166,w,1.807,.991,m.trim);
    hedge(x,y,25.176,w-.203,1.559,.349,false);
    lamp(x,y+.171,24.679);
  }
  const shrubs=planter(-42.416,.302,30.281,1.164,8.496,.165,m.trim);
  hedge(-42.472,shrubs,30.273,.887,8.137,.442,false);
  hedge(-42.662,.431,20.699,.975,9.685,.741,false);
  hedge(-43.768,.416,21.846,1.185,6.977,.697,true);
  hedge(-45.116,.421,22.867,1.389,4.987,.713,false);
  hedge(-46.539,.417,23.987,1.467,2.949,.529,true);
  hedge(-47.983,.417,24.687,1.518,1.77,.528,false);
  for(const [x,z,r] of [[-43.065,17.83,.768],[-44.167,21.133,1.22],[-46.311,23.991,1.551]]) {
    clump(x,.961,z,r,.946*r,r,m.silver,true);
  }
  const low=planter(-20.35,court,-.066,2.208,21.747,.192,m.trim);
  hedge(-20.179,low,-.061,1.637,21.361,.416,false);
  hedge(-21.178,low,-.055,.456,21.376,.229,true);
  for(const z of [-10.036,-3.33,3.41,10.006]) {
    const x=-21.287;
    drum(face,x,1.413,z,.053,3.697,m.gutter,.041,7);
    for(const j of each(3)) {
      const y=2.549+j*.333;
      box(face,x+.166,y,z,.337,.063,.076,m.gutter);
      box(face,x+.286,y+.019,z,.17,.119,.229,m.rail);
      box(face,x+.376,y+.037,z,.034,.086,.17,m.gold);
    }
  }
  for(const [z,d] of [[-30.243,15.442],[-2.667,22.445]]) {
    const y=planter(-32.611,court,z,3.688,d,.291,m.trim);
    hedge(-32.516,y,z,3.266,d-.346,.487,false);
    for(const s of both){
      const center=z+s*d*.297;
      tree(g,[-32.826,y,center],6.862+pick()*1.689,1.998,m.bark,m.leaf);
      lamp(-30.421,court,center);
    }
    bench(-30.041,court,z,-Math.PI/2);
  }
  for(const [x,z] of [[-22.766,-35.21],[-22.756,-28.11],[-14.201,-21.703],[-.187,-21.909],
    [-6.532,-12.947],[6.526,-12.984]])urn(x,court,z,.448);
  for(const s of both) {
    urn(-.301+s*7.101,1.173,-39.739,.363);
    const x=-.302+s*14.286;
    const y=planter(x,court,-40.461,8.763,1.99,.419,m.trim);
    hedge(x,y,-40.392,8.479,1.666,.52,false);
    for(const j of [-1,0,1])clump(x+2.604*j,y+.702,-40.486,1.382,1.297,1.416,m.silver,true);
    lamp(x+s*4.871,court,-40.83);
  }
  for(const x of [-19.503,-12.318,-9.832,9.212,11.686,18.917]) {
    drum(face,x,court+.361,-46.406,.087,.702,m.gutter,.067,9);
    drum(face,x,court+.681,-46.406,.085,.057,m.brass,.086,9);
    drum(face,x,court+.731,-46.406,.083,.042,m.rail,.061,9);
  }
}
