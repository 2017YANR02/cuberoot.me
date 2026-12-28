import { localFace, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { lobby, pair, type Pier } from './space-shanghai-bund-pier-east-kit';
import type { Vec3 } from './space-state';

const terrace = lobby+.196;
const rim = terrace+1.19;

// The river-facing windbreak carries boxes of red bracts and trailing
// foliage. Faceted pairs of leaves read from the park and from inside.
function planting(k:Pier,f:Face,x:number,seed:number){
  const {m,stock,rod}=k;
  const h=rim+.126+.076*Math.sin(seed*4.73);
  const at=f(x,h,.769+.047*Math.cos(seed*2.755));
  const stem=f(x,rim-.084,.761);
  rod(stem,at,.023,m.green);
  const rosette=(centre:Vec3,r:number,angle:number,red:boolean)=>{
    const g=localFace(centre[0],centre[2],angle);
    const a=g(-.012,centre[1],0);
    const b=g(r*.51,centre[1]+r*.257,-r*.331);
    const c=g(r,centre[1]-r*.264,0);
    const d=g(r*.51,centre[1]+r*.121,r*.329);
    const e=g(r*.492,centre[1]+r*.466,.018);
    const mesh=stock(red?m.red:m.leaves);
    mesh.quad(e,b,a,d);
    mesh.quad(e,d,c,b);
    mesh.quad(a,b,c,d);
  };
  for(let i=0;i<10;i++) {
    const red=i>=4;
    const p:Vec3=[at[0],h-(red?0:.087),at[2]];
    rosette(p,(red?.151:.231)+.042*Math.cos(seed+i),i*2.4+seed*.683,red);
  }
  if(seed%3!==0)return;
  let prev=at;
  for(let i=0;i<7;i++) {
    const p=f(x+.055*Math.sin(seed+i*1.94),h-.037-i*.098,.989+.043*Math.sin(i*.814));
    rod(prev,p,.014,m.green);
    rosette(p,.118-i*.007,seed+2.75*i,false);
    prev=p;
  }
}

function parasol(k:Pier,f:Face,folded=false){
  const {m,stock,rod,disk}=k;
  const hub=terrace+2.681;
  const pole=(h:number)=>f(0,h,.193);
  disk(pole(terrace+.041),.161,.079,m.steel,12);
  rod(pole(terrace),pole(hub+.038),.058,m.chrome,8);
  disk(pole(hub+.038),.051,.07,m.frame,10);
  const n=folded?18:10;
  const edge=(i:number,dy=0)=>{
    const a=i*Math.PI/n*(folded?2:1);
    const r=.13+.023*(i%2);
    return f(Math.cos(a)*(folded?r:1.29),hub-(folded?1.229:.427)-.047*(i%2)+dy,
      .193+Math.sin(a)*(folded?r:.763));
  };
  for(let j=0;j<n;j++){
    const a=edge(j),b=edge(j+1),c=edge(j+1,-.081),d=edge(j,-.081);
    stock(m.red).triangle(pole(hub),b,a);
    stock(m.red).triangle(pole(hub-.019),edge(j,-.01),edge(j+1,-.01));
    stock(m.red).quad(a,b,c,d);
    if(!folded)rod(pole(hub-.047),edge(j,-.021),.021,m.frame);
  }
  if(folded)disk(pole(hub-.926),.124,.081,m.red,16);
}

export function riverTerrace(k:Pier){
  const {map,m,stock,slab,rod}=k;
  const south=map.panels.filter(({mid:[x,z]})=>x>-12.8&&x<-4.7&&z>4.21);
  const edge:Plan=[south[0].a,...south.map(p=>p.b)];
  const rimAt=(d:number)=>edge.map((_,i)=>offsetPoint(edge,i,d));
  const at=(p:Point,h:number):Vec3=>[p[0],h,p[1]];
  const strip=(a:number,b:number)=>[...rimAt(a),...rimAt(b).reverse()];
  slab(strip(-.042,.951),terrace,terrace-.13,m.stone);
  slab(strip(.034,.82),terrace+.018,.033,m.oak);
  slab(strip(.562,.952),rim,.278,m.alloy);
  slab(strip(.591,.923),rim+.013,.022,m.frame);
  const screen=rimAt(.897);
  const windbreak=(a:Point,b:Point)=>{
    stock(m.skin).quad(at(a,terrace+.057),at(b,terrace+.057),at(b,rim-.15),at(a,rim-.15));
    rod(at(a,terrace+.043),at(b,terrace+.043),.056,m.chrome);
    rod(at(a,rim-.272),at(b,rim-.272),.059,m.frame);
  };
  for(let i=0;i<screen.length;i++){
    const p=screen[i];
    if(i>0)windbreak(screen[i-1],p);
    if(!i||i===screen.length-1)windbreak(p,edge[i]);
    rod(at(p,terrace-.018),at(p,rim-.183),.037,m.steel);
  }
  let index=0;
  for(const {face:f,width:w} of south) {
    const count=Math.max(1,Math.round(w/.417));
    for(let i=0;i<count;i++)planting(k,f,w*((i+.5)/count-.5),index++);
  }
  parasol(k,south[0].face,true);
  parasol(k,south[Math.floor(south.length/2)].face);
  parasol(k,south[south.length-1].face);
  for(const s of pair) {
    const f=south[s<0?0:south.length-1];
    rod(f.face(s*f.width/2,terrace,.051),f.face(s*f.width/2,rim-.119,.051),.048,m.steel);
  }
}
