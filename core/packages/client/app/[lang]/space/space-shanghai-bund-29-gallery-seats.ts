import * as THREE from 'three';
import { move, pair, seq } from './space-bund-indochine-kit';
import { type Face, type Point } from './space-shanghai-block';
import { groups, type Gallery } from './space-shanghai-bund-29-gallery-kit';
import { veins } from './space-shanghai-bund-29-gallery-marble';

// A rolled back swept up from behind the cushions, over the crest and
// down the outside. The upper panel itself dips into every covered button.
function roll(k:Gallery,f:Face,length:number,cells:number,arm=false) {
  const {m,place}=k;
  const path:Point[]=[
    [.308,.009],[.367,.04],[.421,.05],[.472,.054],[.519,.052],[.568,.044],
    [.617,.035],[.664,.029],[.707,.029],[.741,.026],[.782,-.004],[.807,-.052],
    [.814,-.106],[.793,-.167],[.747,-.198],[.682,-.202],[.385,-.195],[.258,-.182],
  ];
  const cols=cells*4,n=cols+1,xyz:number[]=[],uv:number[]=[],indices:number[]=[];
  const fold=(x:number)=>Math.exp(-96*(x-Math.round(x))**2);
  for(const [j,[y,z]] of path.entries()) {
    for(const i of seq(n)) {
      const t=i/cols,x=length*(t-.5);
      const u=i/4-.5,b=(j-3)/8;
      const reach=j<10?Math.min(1,i/2,(cols-i)/2):0;
      const a=fold(u-b),c=fold(u+b);
      const q=z+reach*(.019-.017*(a+c)-.027*a*c);
      const h=y-(arm?.013:0);
      xyz.push(x,h,q);
      uv.push(t,j/(path.length-1));
      if(i&&j) {
        const v=j*n+i;
        indices.push(v-n-1,v-n,v-1,v-1,v-n,v);
      }
      if(reach>0 && a*c>.99 && i>0 && i<cols) {
        place(f,new THREE.IcosahedronGeometry(.021).scale(1,1,.681),[x,h,q+.012],m.welt);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  place(f,geo,[0,0,0],m.leather);
  // Solid end pieces. The forward ends of the scroll arms have piping,
  // and turned tacks below the roll instead of flat black end plates.
  for(const s of pair) {
    const end=move(f,s*(length/2),0,-s*Math.PI/2);
    const p=path.map(([y,z]):Point=>[-s*z,y-(arm?.013:0)]);
    const shape=new THREE.Shape(p.map(v=>new THREE.Vector2(...v)));
    place(end,new THREE.ShapeGeometry(shape),[0,0,0],m.leather);
    if(arm) {
      k.thread(end,p.slice(6,16).map(([x,h])=>[x,h,.003]),.008,m.welt,10,4);
      for(const i of seq(4))place(end,new THREE.IcosahedronGeometry(.009),
        [s*.147,.346+i*.065,.006],m.gilt);
    }
  }
}

function chesterfield(k:Gallery,f:Face,seats:number) {
  const {m,box,cushion,profile}=k;
  const w=seats===1?1.052:2.157;
  const x=w/2-.197,depth=.943;
  box(f,0,.222,-.012,w-.048,.239,depth-.054,m.leather);
  box(f,0,.129,-.019,w-.09,.061,depth-.086,m.dark);
  roll(k,move(f,0,-.273),w,seats===1?5:10);
  for(const sign of pair) {
    roll(k,move(f,sign*x,.093,sign*Math.PI/2),.742,3,true);
    for(const s of pair) {
      profile(f,[[.05,0],[.063,.012],[.065,.034],[.043,.054],[.039,.082],[.051,.112]],
        [sign*(w/2-.121),0,s*.358-.014],m.dark,8);
    }
  }
  const spacing=2*x/seats;
  for(const i of seq(seats)) {
    const centre=(i+.5-seats/2)*spacing;
    cushion(f,centre,.394,.113,spacing-.02,.162,.713,.067,m.leather,-.043);
    k.thread(f,[[centre-spacing*.45,.407,.449],[centre-spacing*.25,.415,.468],
      [centre,.417,.471],[centre+spacing*.25,.415,.468],[centre+spacing*.45,.407,.449]],
      .006,m.welt,8,4);
  }
}

function lowTable(k:Gallery,f:Face,magazines:boolean) {
  const {m,box,place,profile}=k;
  for(const s of pair)for(const t of pair) {
    const x=s*.518,z=t*.318;
    profile(f,[[.043,0],[.053,.029],[.042,.055],[.039,.243],[.054,.29],[.054,.322]],
      [x,0,z],m.dark,8);
    box(f,x,.329,z,.108,.121,.099,m.timber);
  }
  box(f,0,.117,0,1.059,.036,.682,m.dark);
  box(f,0,.339,0,1.169,.079,.748,m.dark);
  box(f,0,.389,0,1.244,.04,.815,m.timber);
  box(f,0,.412,0,1.131,.023,.698,m.stone);
  veins(k,f,[0,.4235,0],1.131,.698,magazines?621:811,true);
  if(magazines) {
    for(const i of seq(3)) {
      const angle=[.018,-.081,.266][i];
      const stack=move(f,-.273+.011*i,.097,angle);
      box(stack,0,.436+i*.017,0,.215,.016,.304,m.white);
      box(stack,0,.444+i*.017,0,.219,.002,.308,i===2?m.green:m.violet);
      if(i===2)for(const j of seq(3))box(stack,-.031,.4795,-.093+.014*j,.096-j*.011,.002,.006,m.wall);
    }
  } else {
    place(f,new THREE.CylinderGeometry(.209,.19,.023,16),[0,.437,0],m.gilt);
    for(const s of pair) {
      profile(f,[[.031,0],[.039,.011],[.044,.078],[.041,.082],[.038,.081],[.036,.058]],
        [s*.092,.448,.005],m.white,10);
      place(f,new THREE.CircleGeometry(.036,10).rotateX(-Math.PI/2),[s*.092,.514,.005],m.timber);
      k.annulus(f,s*.145,.494,.005,.022,.005,m.white,1,8);
    }
  }
}

export function lounges(k:Gallery,f:Face) {
  // Keep an uninterrupted passage to the west doors on the north side.
  for(const [i,z] of groups.entries()) {
    const a=move(f,1.052,z);
    chesterfield(k,move(a,0,1.289,Math.PI),3);
    chesterfield(k,move(a,1.65,.007,Math.PI/2+.088),1);
    chesterfield(k,move(a,-1.659,-.089,-Math.PI/2+.059),1);
    chesterfield(k,move(a,.009,-1.303,i?.098:-.096),1);
    lowTable(k,a,i===0);
  }
}
