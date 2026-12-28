import { TorusGeometry } from 'three';
import type { Face } from './space-shanghai-block';
import { at, lower, north, offset, park, piano, plan } from './space-shanghai-west-museum-plan';
import type { Studio } from './space-shanghai-west-museum-kit';
import { lowerRooms } from './space-shanghai-west-museum-lower';
import { bookshopAndCafes } from './space-shanghai-west-museum-bookshop';

// Display studies indicate kinds of work and room scale only. No borrowed
// images, reproductions, fixed exhibition dates or attributed objects.
function framed(k: Studio,f: Face,x:number,z:number,y:number,w:number,h:number,i:number) {
  const {box,m,sheet,quad}=k;
  box(i%3?m.walnut:m.ink,f,x-w/2,x+w/2,z,z+.103,y-h/2,y+h/2);
  const a=x-w*.46,b=x+w*.46,lo=y-h*.458,hi=y+h*.458,t=z+.115;
  sheet(m.print,f,a,b,t,lo,hi);
  const colors=[m.ink,m.ochre,m.rust,m.sea,m.blue];
  if (i%2){
    sheet(colors[i%5],f,a+.09,x+.079,t+.01,lo+.084,hi-.07);
    sheet(colors[(i+1)%5],f,x+.061,b-.09,t+.013,y,hi-.07);
    quad(colors[(i+3)%5],f(a+.11,lo+.11,t+.018),f(b-.13,lo+.11,t+.018),
      f(b-.12,y+h*.171,t+.018),f(a+.11,y-h*.09,t+.018));
  } else {
    for(let j=0;j<6;j++) {
      const u=a+(b-a)*(.08+.142*j);
      const v=y+.18*h*Math.cos(j*1.8+i);
      sheet(colors[(j+i)%5],f,u,u+w*.103,t+.01,v-.21*h,v+.21*h);
    }
  }
  box(m.print,f,b+.168,b+.396,z-.001,z+.026,y-.51,y-.366);
  for(let j=0;j<3;j++) sheet(m.shadow,f,b+.184,b+.369-j*.022,z+.028,y-.396-.026*j,y-.385-.026*j);
}

function bench(k: Studio,f: Face,x:number,v:number,y:number) {
  const {m,box}=k;
  for(const t of [-1,1]) box(m.ink,f,x+1.41*t-.082,x+1.41*t+.082,v-.248,v+.248,y-.008,y+.399);
  box(m.walnut,f,x-1.882,x+1.882,v-.323,v+.323,y+.384,y+.456);
  box(m.field,f,x-1.78,x+1.78,v-.316,v+.316,y+.453,y+.519);
}

function galleryOne(k: Studio) {
  const {box,g,m}=k;
  // Narrow service core as drawn behind the full-height north window.
  box(m.concrete,north,34.18,41.71,-10.04,9.991,lower,14.16);
  for(let i=0;i<2;i++) {
    const v=-7.44+4.23*i;
    box(m.shadow,north,34.108,34.19,v-1.11,v+1.11,piano,8.827);
    for(const t of [-1,1]) box(m.silver,north,34.072,34.112,v+t*.021,v+t*1.046,6.018,8.717);
  }
  box(m.white,north,9.24,28.66,-4.176,-3.802,piano,10.32);
  box(m.white,north,26.67,27.02,-11.56,-4.165,piano,10.298);
  for(let i=0;i<5;i++)framed(k,north,11.242+i*3.668,-3.814,7.978,2.364,1.737,i+1);
  const returnFace=offset(north,30.5,13.107,Math.PI);
  for(let j=0;j<4;j++)framed(k,returnFace,2.697+j*5.876,0,8.034,3.946,2.646,2+j);
  for(let j=0;j<4;j++)framed(k,north,9.73+j*4.74,-13.093,7.817,2.676,2.169,6+j);
  bench(k,north,24.61,6.19,piano);
  bench(k,north,15.41,-7.681,piano);
  bench(k,north,44.747,-.224,piano);
  // The suspended wire installation is fed from a self-supporting ceiling
  // grid. Keep the assembly off the path to the far viewing alcove.
  for(const v of [.742,3.796]){
    for(const u of [13.23,20.97])g.beam(north(u,10.826,v),north(u,14.166,v),.025,m.silver);
    box(m.silver,north,13.013,21.147,v-.095,v+.095,10.796,10.913);
    for(let i=0;i<41;i++){
      const u=13.134+.197*i;
      const h=6.531+.462*Math.sin(.15708*i)**2+.166*Math.cos(i*.538+v);
      g.beam(north(u,h,v),north(u,10.813,v),.024,i%7?m.silver:m.ochre,.034);
    }
  }
  for(const x of [13.15,21.06]) box(m.silver,north,x-.069,x+.06,.801,3.738,10.819,10.902);
  box(m.honed,north,12.54,21.56,.12,4.391,6.002,6.121);
  box(m.concrete,north,12.773,21.34,.351,4.212,6.113,6.157);
}

function parkGalleries(k: Studio) {
  const {m,box,g,column}=k;
  box(m.white,park,24.54,24.976,-7.426,12.033,-.064,5.668);
  box(m.concrete,park,32.064,37.238,-3.173,6.852,piano,14.156);
  const face=offset(park,30,11.854,Math.PI);
  for(const y of [0,piano]){
    for(let i=0;i<4;i++) {
      framed(k,face,8.121+5.598*i,0,y+1.886,2.944,2.276,9-i);
      framed(k,park,4.116+5.619*i,-7.324,y+1.902,3.151,2.597,i+3);
    }
    bench(k,park,6.743,5.751,y);
    bench(k,park,20.711,5.748,y);
  }
  for (let n=0;n<4;n++) {
    const u=3.142+5.802*n;
    box(m.edge,park,u-.074,u+.074,-6.81,11.442,5.371,5.596);
    for(let i=0;i<5;i++) {
      const pt=at(park,u,-6.149+4.195*i);
      column(m.shadow,pt,5.128,5.437,.129,.104,7);
      column(m.light,pt,5.099,5.14,.108,.109,7);
    }
  }
  // Gallery 0 uses a low movable wall, separate from the stair enclosure.
  box(m.white,park,11.187,11.579,-1.16,7.17,0,3.82);
  const galleryZero=offset(park,11.199,-1.16,Math.PI/2);
  for(let j=0;j<2;j++)framed(k,galleryZero,2.127+4.032*j,.001,1.88,2.638,2.388,4+j);
  box(m.white,park,13.75,21.618,.037,3.533,piano,6.314);
  for(let i=0;i<4;i++) {
    const r=.925+i*.202;
    const shape=new TorusGeometry(r,.158+i*.008,6,22).rotateX(.155*Math.sin(i*5)).rotateY(-.635+.531*i);
    g.add(shape,[m.silver,m.blue,m.ochre,m.rust][i],park(15.064+1.596*i,6.438+r,1.723));
  }
  const inset=offset(park,32.077,-3.162,Math.PI/2);
  framed(k,inset,4.963,0,8.37,6.124,3.109,11);
}

function digital(k: Studio) {
  const {box,m,sheet}=k;
  box(m.field,plan,19.892,34.721,-5.621,-5.176,piano,11.852);
  box(m.field,plan,34.343,34.712,-5.212,5.44,piano,11.791);
  box(m.ink,plan,21.064,33.646,-5.213,-5.019,6.532,11.05);
  // Modular projection wall with a static matrix, no active video or lights.
  for(let i=0;i<31;i++)for(let j=0;j<10;j++){
    const x=21.293+.393*i,y=6.713+.417*j;
    const s=Math.sin(i*.3125)*Math.cos(j*.291+i*.221)+Math.sin(j*.575);
    const mat=s>.96?m.sky:s>.52?m.ice:s>-.01?m.blue:s>-.696?m.shadow:m.rust;
    sheet(mat,plan,x,x+.366,-5.013,y,y+.389);
  }
  for(const x of [22.1,27.3,32.51]){
    box(m.ink,plan,x-1.621,x+1.621,1.138,2.242,piano,6.793);
    box(m.white,plan,x-1.68,x+1.68,1.039,2.345,6.784,6.876);
    for(let j=0;j<4;j++){
      const u=x-1.143+j*.75;
      box(m.field,plan,u-.312,u+.312,1.25,2.109,6.873,6.928);
      box(j%2?m.sea:m.print,plan,u-.265,u+.265,1.33,2.04,6.926,6.937);
      for(let r=0;r<5;r++)sheet(m.blue,plan,u-.213+r*.085,u-.179+r*.085,2.112,6.9,6.922);
    }
    const a=x-1.67,b=x+1.67,z=1.052,v=2.329,h=7.231;
    sheet(m.glazing,plan,a,b,z,6.877,h);
    sheet(m.glazing,plan,a,b,v,6.877,h);
    for(const u of [a,b]) k.quad(m.glazing,[u,6.877,z],[u,6.877,v],[u,h,v],[u,h,z]);
    k.quad(m.glazing,[a,h,v],[b,h,v],[b,h,z],[a,h,z]);
  }
  const rear=offset(plan,38.145,16.79,Math.PI);
  for(let i=0;i<4;i++)framed(k,rear,2.659+5.306*i,0,8.141,3.147,2.738,i+1);
  bench(k,plan,27.369,6.266,piano);
  bench(k,plan,27.369,12.357,piano);
}

export function rooms(k: Studio) {
  galleryOne(k);
  parkGalleries(k);
  digital(k);
  lowerRooms(k);
  bookshopAndCafes(k);
}
