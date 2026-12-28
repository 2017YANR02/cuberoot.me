import * as T from 'three';
import type { Vec3 } from './space-state';
import { both, oval, pi } from './space-bund-regent-interiors-kit';
import { bookmatch } from './space-shanghai-mandarin-pool-architecture';
import { type Pool, axis, surface, south, north, high } from './space-shanghai-mandarin-pool-kit';

const a=axis-2.01,b=axis+2.01;
function handrail(k:Pool,x:number,z:number,fall:number) {
  const {m}=k;
  k.tube(m.steel,[[x,.004,z],[x,.58,z],[x-.01,.759,z],[x-.156,.836,z],
    [x-.357,.791,z],[x-.65,.64,z],[x-1.064,.451,z],[x-1.15,.31,z],[x-1.15,fall,z]],.026,19);
  k.disc(m.steel,x,.023,z,.069,.033,.069,.68,9);
  k.disc(m.steel,x-1.15,fall+.026,z,.069,.035,.069,.79,9);
}

function children(k:Pool) {
  const {m,wall,plane,place,box}=k;
  const l=.416,r=3.425,n=6.781,f=10.243,y=-.605;
  plane(m.deck,0,south,l,a,0);
  plane(m.deck,r,south,3.84,a,0);
  plane(m.deck,l,south,r,n,0);
  plane(m.deck,l,f,r,a,0);
  plane(m.tile,l,n,r,f,y,true,.31);
  plane(m.water,l,n,r,f,surface,true,.4);
  for(const s of both) {
    const z=s<0?n:f;
    wall(m.tile,l,r,z,y,0,s<0,.32);
    box(m.shell,(r+l)/2,.002,z+s*.086,r-l,.022,.172);
    const x=s<0?l:r;
    place(x,0,(n+f)/2,s*pi/2,()=>wall(m.tile,(n-f)/2,(f-n)/2,0,y,0,true,.32));
    box(m.shell,x+s*.086,.002,(f+n)/2,.172,.022,f-n+.344);
    box(m.dark,x+s*.214,.004,(f+n)/2,.038,.01,f-n+.336);
    handrail(k,3.68,(n+f)/2+s*.838,-.454);
    k.add(m.glow,new T.CircleGeometry(.073,12).rotateY(s<0?0:pi),1.21,-.264,z-s*.015);
  }
  for(let j=0;j<3;j++) {
    const x=r-.157-j*.314,h=-.1515*(j+1);
    box(m.tile,x,(h+y)/2,(f+n)/2,.315,h-y+.002,f-n-.005);
    box(m.pale,x-.128,h+.005,(f+n)/2,.045,.012,f-n-.045);
  }
  for(let j=1;j<9;j++) {
    const z=n+(f-n)*j/9;
    plane(m.pale,l+.013,z,r-.952,z+.009,y+.004,true,3);
  }
}

function vitality(k:Pool) {
  const {m,slab,turn,add,ring}=k;
  const x=1.935,z=16.692,r=1.534;
  slab(m.deck,[[0,b],[3.84,b],[3.84,north],[0,north]],-.118,.118,[oval(r,r,40,x,z)]);
  turn(m.shell,x,0,z,[[r+.129,.003],[r+.115,.019],[r,.018],[1.478,0],[1.46,-.125]],1,40);
  turn(m.tile,x,0,z,[[1.462,-.12],[1.462,-.358],[1.446,-.392],[1.241,-.393],
    [1.201,-.41],[1.185,-.618],[.919,-.618],[.884,-.638],[.884,-.935]],1,40);
  ring(m.pale,x,-.398,z,1.238,.016,1.238,false,36);
  ring(m.pale,x,-.618,z,.934,.014,.934,false,36);
  ring(m.dark,x,.002,z,r+.165,.022,r+.165,false,40);
  add(m.tile,new T.CircleGeometry(.891,40).rotateX(-pi/2),x,-.935,z);
  add(m.water,new T.CircleGeometry(1.465,40).rotateX(-pi/2),x,surface,z);
  for(let i=0;i<12;i++) {
    const az=i*pi/6;
    k.place(x,0,z,az,()=>{
      add(m.steel,new T.RingGeometry(.028,.06,9),0,-.26,-1.437);
      add(i%3===0?m.glow:m.dark,new T.CircleGeometry(.031,9),0,-.26,-1.434);
    });
  }
  for(const s of both)handrail(k,3.692,z+s*.467,-.932);
}

function timepiece(k:Pool) {
  const {m,add,ring,box,rod}=k;
  add(m.bronze,new T.CylinderGeometry(.256,.255,.067,32).rotateX(pi/2));
  add(m.pearl,new T.CircleGeometry(.236,32),0,0,.036);
  ring(m.brass,0,0,.041,.242,.015,.242,true,28);
  for(let i=0;i<12;i++) {
    const t=i*pi/6;
    box(m.dark,.19*Math.sin(t),.19*Math.cos(t),.043,.009,i%3?.027:.04,.006,0,0,-t);
  }
  rod(m.dark,[0,0,.047],[-.092,.068,.047],.017,.009,false);
  rod(m.dark,[0,0,.052],[.089,.157,.052],.013,.009,false);
  add(m.brass,new T.CircleGeometry(.021,9),0,0,.064);
}

function hood(k:Pool) {
  const {m,patch,disc,box,turn,add}=k;
  function point(u:number,v:number,r=1):Vec3 {
    const a=(u-.5)*3.76,t=.034+v*1.488,c=Math.cos(t)*r;
    return [1.412*c*Math.sin(a),.477+1.624*r*Math.sin(t),-1.073*c*Math.cos(a)-.125+.205*v];
  }
  // Elliptical wicker ribs curve forwards over a low circular mattress.
  patch(m.dark,26,11,(u,v)=>point(u,v));
  patch(m.dark,24,10,(u,v)=>point(u,v,1.028),true);
  for(let j=0;j<=28;j++) patch(m.walnut,1,9,(u,v)=>point(j/28+(u-.5)*.004,v,.991));
  for(let i=1;i<=13;i++) patch(m.deck,24,1,(u,v)=>point(u,i/14+v*.006,.984));
  for(const s of both) {
    const edge:Vec3[]=[];
    for(let i=0;i<=10;i++)edge.push(point(s<0?0:1,i/10,1.012));
    k.tube(m.dark,edge,.047,17);
  }
  k.tube(m.dark,[point(0,1),[0,2.142,.121],point(1,1)],.053,7);
  disc(m.dark,0,.209,0,1.364,.418,1.144,1.072,30);
  turn(m.sand,0,0,0,[[1.311,.389],[1.403,.424],[1.424,.516],[1.341,.58]],.781,32);
  add(m.towel,new T.CircleGeometry(1.342,32).rotateX(-pi/2).scale(1,1,.783),0,.579,0);
  for(let i=-2;i<=2;i++) {
    const s=Math.abs(i);
    k.place(i*.419,0,-.64+.101*s*s,i*.293,()=>{
      box(i%2?m.lime:m.teal,0,.81,0,.523,.531,.204,.085,-.29,.087*i);
    });
  }
  for(const s of both)box(m.towel,.504*s,.707,-.03,.461,.334,.182,.067,-.57,.1*s);
}

export function thermal(k:Pool) {
  const {m,place,wall,box}=k;
  children(k);
  vitality(k);
  box(m.shell,1.92,.064,axis,3.84,.128,b-a);
  box(m.brass,3.842,.101,axis,.014,.026,b-a-.023);
  place(0,0,axis,-pi/2,()=>bookmatch(k,b-a,high,4));
  place(.098,2.805,axis,-pi/2,()=>timepiece(k));
  place(1.598,.128,axis,-pi/2,()=>hood(k));
  for (const s of both) {
    const z=s<0?a:b,to=s<0?south:north,w=Math.abs(to-z);
    place(0,0,(z+to)/2,-pi/2,()=>{
      wall(m.deck,-w*.5,w*.5,0,0,high);
      for(let i=-5;i<=5;i++)box(m.brass,w*i/11,high*.5,.024,.021,high,.046);
      box(m.glow,0,high-.146,.081,w,.054,.093);
    });
    box(m.walnut,.346,high*.5,z,.691,high,.183);
    box(m.brass,.693,high*.5,z,.024,high,.127);
    box(m.dark,1.982,.042,z+s*.087,3.467,.073,.026);
  }
}
