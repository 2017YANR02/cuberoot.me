import type { Face } from './space-shanghai-block';
import { both, frame, seq, TAU, type Hotel } from './space-shanghai-expo-intercontinental-kit';

// The carpet is a woven map. The irregular blue cutout is flanked by
// the stepped buildings from the lobby photograph, in two facing rows.
export function riverRunner(h:Hotel) {
  const {A,m,box,deck,batch}=h;
  const front=-9.21;
  box(A,0,.002,front-15.625,9.586,.011,31.25,m.rust);
  const line=(t:number)=>.431*Math.sin(.203*t)-.31*Math.sin(t*.335+.44);
  const side=(t:number)=>1.294+.148*Math.cos(.44*t+.52);
  const steps=66;
  function ribbon(column:number,t:number,y:number) {
    return A(line(t)+side(t)*column,y,front-t);
  }
  for(const j of seq(steps)){
    const a=j*31.23/steps,b=(j+1)*31.23/steps;
    batch(m.blue).quad(ribbon(-1,a,.014),ribbon(1,a,.014),ribbon(1,b,.014),ribbon(-1,b,.014));
    for(const c of [-.93,-.84,-.45,.61,.78,.88]){
      const d=c+.031*Math.cos(j*.61+c),e=c+.031*Math.cos((j+1)*.61+c);
      batch(m.zinc).quad(ribbon(d,a,.0155),ribbon(d+.014,a,.0155),ribbon(e+.014,b,.0155),ribbon(e,b,.0155));
    }
  }
  for(const sign of both){
    for(const j of seq(39)){
      const t=j*.798,z=front-t;
      const inward=1.16+.38*Math.cos(j*1.49);
      const near=sign*inward+line(t),far=sign*4.532;
      const mat=[m.wood,m.linen,m.pear,m.red,m.brass,m.night,m.marble][(j*19+sign+2)%7];
      deck(A,Math.min(near,far),Math.max(near,far),z-.734,z-.027,.0091,mat);
      const q=sign*(3.57-.84*Math.sin(t*1.12));
      const t0=sign*3.93;
      deck(A,Math.min(q,t0),Math.max(q,t0),z-.632,z-.115,.0107,j%2?m.wool:m.night);
      if(j%4===1){
        for(const k of seq(3)){
          const x=sign*(3.45+k*.225);
          deck(A,x-.072,x+.072,z-.557,z-.228,.0122,m.pear);
        }
      }
    }
  }
}

// A ring of folded, scalloped brass petals wraps the small opal globe.
// The guest bedside lights use the same motif at a different scale.
export function pendant(h:Hotel,f:Face,x:number,z:number,y:number,r:number,ceiling:number) {
  const {m,bar,oval,batch,bounce}=h;
  bar(f(x,y+r*.69,z),f(x,ceiling,z),.009,m.chrome,5);
  oval(f,x,y,z,r*.877,r*.837,r*.877,m.glow,8,6);
  for(const i of seq(18)){
    const petal=frame(f,x,z,2.399963*i);
    const ny=(i+.5)/9-1,nz=Math.sqrt(1-ny*ny);
    const point=(t:number,d:number)=>{
      const radius=d*(.438+.074*Math.cos(4*t+i*1.4));
      const u=radius*Math.cos(t),v=radius*Math.sin(t);
      const w=.917+.078*d*Math.sin(t*3+.61*i);
      return petal(r*u,y+r*(v*nz+w*ny),r*(w*nz-v*ny));
    };
    const knot=point(0,0);
    for(const j of seq(8)) {
      const a=TAU*j/8,b=TAU*(j+1)/8;
      batch(j%5===i%5 ? m.brass : m.glow).triangle(knot,point(a,1),point(b,1));
      if(j===3)batch(m.chrome).triangle(point(a,1),point(a,1.08),point(b,1));
    }
  }
  bounce(f(x,y,z),r*1.18);
}

export function plafonnier(h:Hotel,x:number,z:number) {
  const {m,A,turn}=h;
  const y=4.638;
  turn(A,x,z,[[1.414,y-.201],[1.653,y-.201],[1.653,y-.003],[1.414,y-.003],[1.414,y-.201]],m.chalk,32);
  turn(A,x,z,[[1.549,y-.076],[1.603,y-.054],[1.61,y+.041],[1.371,y+.041],[1.369,y-.065]],m.gold,32);
  for(const [dx,dz,dy] of [[-.46,.21,-.65],[.411,.242,-.573],[.058,-.42,-.907]]){
    pendant(h,A,x+dx,z+dz,y+dy,.396,y+.039);
  }
}

// Cast-glass partition. Each square has a flared circular eye with a
// separate return. The sightline between the gallery and tea lounge
// passes through the open eye instead of hitting an opaque wall.
export function glassScreen(h:Hotel) {
  const {m,A,box,batch}=h;
  const f=frame(A,5.741,-27.366,Math.PI/2);
  const pitch=.421,cols=15,rows=9,bottom=.413,half=pitch*cols*.5;
  box(f,0,.203,0,2*half+.71,.406,.474,m.taupe);
  box(f,0,4.427,0,2*half+.71,.463,.434,m.taupe);
  for(const s of both){
    box(f,s*(half+.179),2.316,0,.335,4.64,.45,m.taupe);
    box(f,s*(half+.009),2.313,0,.041,3.84,.156,m.gold);
  }
  for(const j of seq(rows+1)) box(f,0,bottom+j*pitch,0,2*half+.025,.016,.084,m.brass,'x');
  for(const i of seq(cols+1)) box(f,i*pitch-half,bottom+rows*pitch/2,0,.011,rows*pitch,.081,m.zinc,'y');
  for(const i of seq(cols)) for(const j of seq(rows)){
    const x=(i+.5)*pitch-half,y=bottom+(j+.5)*pitch;
    const edge=(angle:number,inner:boolean)=>{
      const c=Math.cos(angle),s=Math.sin(angle);
      const r=inner?.088:pitch*.486/Math.max(Math.abs(c),Math.abs(s));
      return f(x+c*r,y+s*r,(inner?.076:-.056)+.017*Math.cos(2*angle));
    };
    for(const s of seq(8)){
      const a=s*TAU/8,b=(s+1)*TAU/8;
      batch(m.chrome).quad(edge(a,false),edge(b,false),edge(b,true),edge(a,true));
      if(s===1 || s===5) {
        batch(m.glow).triangle(edge(a,true),edge(b,true),f(x+.103*Math.cos(a),y+.103*Math.sin(a),.094));
      }
    }
  }
}
