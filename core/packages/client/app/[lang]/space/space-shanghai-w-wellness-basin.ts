import * as THREE from 'three';
import { type Plan } from './space-shanghai-block';
import { both, poolY, rect, rounded, type Wellness } from './space-shanghai-w-wellness-kit';

const mid=26.455,centre=71.341,surface=poolY-.048;
const seatX=26.376,seatZ=77.22;
export const holes=[rect(mid-12.53,centre-4.03,mid+12.53,centre+4.03),
  rect(seatX-2.048,seatZ-1.291,seatX+2.048,seatZ+1.291)];

// An actual graded basin, 25 m by 8 m between the finished side walls.
// The large yellow inscription rests on the mosaic bed, below the water.
function lining(k:Wellness) {
  const {m,bar,add,panel}=k;
  const y=surface-1.30,slope=.2/25;
  bar(m.pool,mid,y-.042,centre,25.041,.084,8.038,0,-Math.atan(slope));
  for(const s of both){
    bar(m.pool,mid+12.515*s,.781,centre,.03,1.491,8);
    bar(m.pool,mid,.781,centre+s*4.015,25.06,1.491,.03);
    for(const [d,w,h,t] of [[.061,.117,.012,0],[.154,.062,.007,1],[.231,.074,.012,0]]) {
      const mat=t?m.carbon:m.tile;
      bar(mat,mid,poolY+h*.5,centre+s*(4+d),25+.028+d*2+w,h,w);
      bar(mat,mid+s*(12.5+d),poolY+h*.5,centre, w,h,8+d*2-w);
    }
    for(let i=0;i<7;i++) {
      const x=mid+(i-3)*3.726;
      const z=centre+3.987*s;
      add(m.silver,new THREE.CylinderGeometry(.119,.119,.036,12).rotateX(Math.PI*.5),x,1.089,z);
      add(m.blue,new THREE.CircleGeometry(.081,12).rotateY(s<0?0:Math.PI),x,1.089,z-s*.024);
    }
  }
  const glyphs:Plan[]=[
    [[-8,2.411],[-6.9,2.411],[-6.147,-.725],[-5.339,2.411],[-4.398,2.411],
      [-3.586,-.725],[-2.848,2.411],[-1.705,2.411],[-2.992,-2.411],[-4.067,-2.411],
      [-4.865,.496],[-5.651,-2.411],[-6.739,-2.411]],
    [[-1.144,-2.411],[-1.144,2.411],[2.737,2.411],[2.737,1.455],[-.047,1.455],
      [-.047,.452],[2.479,.452],[2.479,-.482],[-.047,-.482],[-.047,-1.45],[2.801,-1.45],[2.801,-2.411]],
    [[3.265,2.411],[7.968,2.411],[7.968,1.451],[6.145,1.451],
      [6.145,-2.411],[5.083,-2.411],[5.083,1.451],[3.265,1.451]],
  ];
  for(const glyph of glyphs){
    const path=new THREE.Shape(glyph.map(([x,z])=>new THREE.Vector2(-x,-z)));
    const mosaic=new THREE.ShapeGeometry(path).rotateX(-Math.PI/2).rotateZ(-Math.atan(slope));
    add(m.lemon,mosaic,mid,y+.009,centre);
  }
  panel(m.water,mid,surface,centre,25.004,8.004,true);
}

function ladders(k:Wellness){
  const {m,place,bar,tube,coin}=k;
  for(const [x,z,heading] of [[mid-12.5,73.416,Math.PI/2],[mid+12.5,73.416,-Math.PI/2],
    [mid-4.805,centre+4,0],[mid+4.805,centre+4,0]]) {
    place(x,poolY,z,heading,()=>{
      for(const s of both){
        const w=.321*s;
        coin(m.silver,w,.042,.369,.082,.056,10);
        tube(m.silver,[[w,.016,.369],[w,.622,.369],[w,.721,.251],[w,.681,-.061],
          [w,.412,-.169],[w,-.854,-.169],[w,-.931,-.111],[w,-.931,.01]],.025,15);
      }
      for(let i=0;i<4;i++){
        bar(m.silver,0,-.161-i*.242,-.167,.651,.035,.089);
        bar(m.carbon,0,-.139-i*.242,-.165,.512,.009,.056);
      }
    });
  }
}

function whirlpool(k:Wellness){
  const {m,place,slab,bar,panel,coin,tube,add}=k;
  place(seatX,poolY,seatZ,0,()=>{
    slab(m.carbon,rounded(4.41,2.921,.179),-.094,.452,[rounded(3.926,2.422,.193)]);
    slab(m.tile,rounded(4.453,2.965,.204),.357,.064,[rounded(3.887,2.383,.177)]);
    slab(m.pool,rounded(4.094,2.572,.217),-.785,.705,[rounded(3.951,2.474,.193)]);
    slab(m.pool,rounded(4.071,2.479,.213),-.933,.159);
    for(const s of both) {
      bar(m.pool,0,-.426,.976*s,3.86,.697,.433);
      bar(m.tile,0,-.071,.976*s,3.841,.053,.449);
      for(let i=0;i<7;i++){
        const x=(i-3)*.521;
        add(m.silver,new THREE.CylinderGeometry(.062,.062,.042,8).rotateX(Math.PI*.5),x,.151,1.207*s);
        add(m.piano,new THREE.CircleGeometry(.029,8).rotateY(s<0?0:Math.PI),x,.151,1.18*s);
      }
      const x=s*2.14;
      tube(m.silver,[[x,.036,1.885],[x,.681,1.885],[x,.957,1.379],[x,1.07,.862],
        [x,1.029,.443],[x,.427,.172]],.028,12);
      coin(m.silver,x,.017,1.885,.074,.033,10);
      bar(m.tile,s*1.563,.089,1.619,1.06,.179,.342);
    }
    const water=new THREE.ShapeGeometry(new THREE.Shape(rounded(3.902,2.401,.175)
      .map(([x,z])=>new THREE.Vector2(x,-z))));
    add(m.water,water.rotateX(-Math.PI/2),0,.314,0);
    panel(m.blue,0,-.768,0,2.338,.074,true);
  });
  for(const [x,d] of [[18.767,1.83],[26.376,2.624],[33.946,1.83]]) {
    const z=centre+3.297;
    place(x,poolY,z,0,()=>{
      slab(m.pool,rounded(d-.09,1.124,.139),-1.193,1.222);
      slab(m.tile,rounded(d,1.214,.191),.029,.234);
      if(d>2) {
        for(let row=0;row<3;row++)for(let i=0;i<3-row;i++){
          const u=(i-1+row*.5)*.265,h=.396+row*.229;
          add(m.towel,new THREE.CylinderGeometry(.134,.134,.486,12).rotateX(Math.PI*.5),u,h,.021);
          for(const r of [.077,.107])add(m.pool,new THREE.TorusGeometry(r,.006,4,10),u,h,-.225);
        }
      }
    });
  }
}

export function basin(k:Wellness) {
  lining(k);
  ladders(k);
  whirlpool(k);
}
