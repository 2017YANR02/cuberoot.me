import * as T from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { type Pool, axis, lo, hi, front, back, centre, surface, bed, south, north, end }
  from './space-shanghai-mandarin-pool-kit';

function ladder(k:Pool) {
  const {m}=k;
  for (const s of both) {
    const x=s*.276;
    k.tube(m.steel,[[x,.01,-.378],[x,.68,-.378],[x,.802,-.344],[x,.895,-.22],
      [x,.889,-.031],[x,.786,.116],[x,.62,.187],[x,.21,.219],[x,-.617,.219],
      [x,-.924,.219],[x,-1.025,.156],[x,-1.039,.002]],.024,23);
    k.disc(m.steel,x,.026,-.378,.071,.043,.071,.75,10);
  }
  for(let i=0;i<4;i++) {
    const y=-.13-.259*i;
    k.box(m.steel,0,y,.214,.54,.041,.133);
    k.box(m.dark,0,y+.022,.214,.476,.004,.108);
  }
}

// Start and turn walls share their precise wet lengths with the lip, drain
// and main water surface. No floor or walkable plane spans the opening.
function edge(k:Pool, width:number, long:boolean) {
  const {m,wall,box,add}=k;
  const w=width/2;
  wall(m.tile,-w,w,0,bed,0);
  wall(m.pale,-w,w,.005,-.204,-.144,true,1.5);
  wall(m.pale,-w,w,.005,bed+.115,bed+.139,true,1.5);
  box(m.shell,0,.002,-.107,width+(long?.428:0),.023,.214);
  box(m.pearl,0,-.016,.004,width-.014,.051,.012);
  for (let j=0;j<4;j++) box(m.mat,0,.014,-.069-.028*j,width,.003,.01);
  for(let j=1;j<Math.floor(width/.405);j++) {
    const x=-w+.405*j;
    box(m.deck,x,.014,-.107,.005,.004,.195);
  }
  const count=long?8:3;
  for(let j=0;j<count;j++) {
    const x=width*((j+.5)/count-.5);
    add(m.steel,new T.RingGeometry(.077,.112,12),x,-.43,.012);
    add(m.glow,new T.CircleGeometry(.078,12),x,-.43,.014);
    k.tone(1.44,()=>wall(m.pale,x-.25,x+.25,.006,-.609,-.244,true,.11));
  }
  if(long)for(const s of both)k.place(s*(w-1.25),0,0,0,()=>ladder(k));
}

function divider(k:Pool) {
  const {m}=k;
  const z=front+2.71;
  k.rod(m.steel,[lo-.1,-.032,z],[hi+.1,-.032,z],.011);
  const span=25/112;
  for (let i=0;i<112;i++){
    const x=lo+span*(i+.5);
    const zone=Math.floor(Math.min(i,111-i)/7);
    const mat=[m.orange,m.yellow,m.blue,m.pearl][zone%4];
    const g=new T.CylinderGeometry(.049,.049,span-.017,7).rotateZ(pi/2);
    k.add(mat,g,x,surface+.006+.003*Math.sin(x*2.11),z);
  }
  for(const s of both){
    const x=centre+s*12.5;
    k.box(m.steel,x+s*.032,.017,z,.082,.015,.101);
    k.ring(m.steel,x,.024,z,.033,.008,.033,true,9);
  }
}

export function basin(k:Pool) {
  const {m,plane,place,patch}=k;
  plane(m.deck,3.84,south,lo,north,0);
  plane(m.deck,lo,south,hi,front,0);
  plane(m.deck,lo,back,hi,north,0);
  plane(m.deck,hi,south,end,north,0);
  plane(m.tile,lo,front,hi,back,bed,true,.69);
  // The fine joints and the lamps are below the translucent shader layer.
  for(let i=1;i<39;i++) {
    const x=lo+i*25/39;
    plane(m.pale,x,front,x+.008,back,bed+.003,true,9);
  }
  for(let i=1;i<13;i++) {
    const z=front+i*8.1/13;
    plane(m.pale,lo,z,hi,z+.008,bed+.004,true,26);
  }
  patch(m.water,76,25,(u,v)=>{
    const x=lo+25*u,z=front+8.1*v;
    return [x,surface+.0029*Math.sin(4.17*x+1.32*z)+.0021*Math.sin(5.46*z-3.71*x),z];
  },true);
  for(const s of both) {
    place(centre,0,axis+s*4.05,s<0?0:pi,()=>edge(k,25,true));
    place(centre+12.5*s,0,axis,s*pi/2,()=>edge(k,8.1,false));
    // Ribbed mats to the end walks, clear of the slots and ladder plates.
    const a=s<0?4.006:31.56,b=s<0?5.84:33.111;
    plane(m.mat,a,south+.33,b,north-.42,.008,true,.58);
    for(let i=0;i<16;i++) {
      const x=a+(.5+i)*(b-a)/16;
      plane(m.deck,x,south+.334,x+.009,north-.426,.01,true,18);
    }
    for (let i=1;i<9;i++) {
      const z=south+.349+i*1.531;
      plane(m.dark,a,z,b,z+.012,.011,true,5);
    }
  }
  divider(k);
}
