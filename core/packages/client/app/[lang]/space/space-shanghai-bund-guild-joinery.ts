import type { Members } from './space-shanghai-tower-members';
import { sides, type Kit, type Sign, type V } from './space-shanghai-bund-guild-kit';

// Linked square hooks in the door lattice and the carved stone surround.
// Chamfered turns share the same edge, including at the crossing rails.
function fret(k:Kit,o:Members,x:number,y:number,z:number,h:number,w:number,n:number,thick:number) {
  const {line}=k;
  const pitch=w/n;
  for(let i=0;i<n;i++){
    const start=z-w*.5+i*pitch;
    const path=[[0,.92],[.89,.92],[.89,.20],[.36,.20],[.36,.60],[.61,.60]];
    for(let j=1;j<path.length;j++) {
      const [a,b]=path[j-1], [c,d]=path[j];
      line(o,x,y+h*(b-.5),start+a*pitch,y+h*(d-.5),start+c*pitch,thick);
    }
    line(o,x,y-h*.39,start+.08*pitch,y+h*.43,start+.08*pitch,thick);
  }
}

export function frieze(k:Kit,o:Members,x:number,y:number,z:number,h:number,w:number,segments:number) {
  const {line}=k;
  fret(k,o,x,y,z,h*.92,w,segments,.021);
  for (const sign of sides) line(o,x,y+sign*h*.51,z-w*.5,y+sign*h*.51,z+w*.5,.022);
}

export function bracket(k:Kit,x:number,y:number,z:number,dir:Sign,paint=true,scale=1) {
  const {m,box}=k;
  const p=paint ? m.green : m.stone, cap=paint ? m.gold : m.pale;
  for(let j=0;j<3;j++){
    const cx=x+dir*j*.116*scale,cy=y+j*.118*scale;
    box(j===1?p:m.wood,cx,cy,z,.228*scale,.119*scale,(.198+.129*j)*scale);
    box(p,cx+.047*dir*scale,cy+.039*scale,z,(.34+.145*j)*scale,.079*scale,.089*scale);
    const end=cx+dir*(.216+.0725*j)*scale;
    if (j!==1) box(cap,end,cy+.049*scale,z,.033*scale,.084*scale,.095*scale);
  }
  for(const side of sides){
    const a:V=[x+.218*dir*scale,y+.246*scale,z+side*.184*scale];
    const b:V=[x+.213*dir*scale,y+.333*scale,z+side*.31*scale];
    p.strut(a,b,.069*scale);
  }
}

// Wood-faced box beams below the painted brackets. The ornamental lips
// leave the shaded western face of the proscenium readable from the court.
export function lintel(k:Kit,x:number,y:number,z:number,w:number,dir:Sign,count:number,h=.318) {
  const {m,box,line}=k;
  box(m.wood,x,y,z,.324,h,w);
  const f=x+dir*.165;
  frieze(k,m.gold,f,y,z,h*.57,w-.112,Math.round(w/.39));
  for(const s of sides) box(m.red,x+dir*.127,y+s*(h*.5-.014),z,.132,.044,w+.024);
  for(let j=0;j<count;j++){
    const v=z+((j+.5)/count-.5)*w;
    bracket(k,x,y+h*.5+.057,v,dir);
    if(j<count-1) {
      const a=v+w/count*.5;
      const dy=y+h*.5+.05;
      m.green.triangle([f,dy,a-.14],[f,dy+.121,a],[f,dy,a+.14]);
      line(m.gold,f+dir*.003,dy,a-.091,dy+.076,a,.022);
      line(m.gold,f+dir*.003,dy,a+.091,dy+.076,a,.022);
    }
  }
}

export function basket(k:Kit,x:number,y:number,z:number) {
  const {lathe,m}=k;
  lathe(m.gold,x,z,[[y-.367,.016],[y-.273,.087],[y-.208,.092],[y-.16,.142],[y-.108,.16],[y-.07,.116],[y,.126]],8);
  lathe(m.red,x,z,[[y-.228,.102],[y-.195,.13]],8);
}

// The panes remain transparent and are separate from the fretted timber
// leaves. A paired centre opening is left genuinely clear for walking.
export function grille(k:Kit,x:number,y:number,z:number,h:number,w:number,dir:Sign,rows:number,glass=true) {
  const {m,line,facing}=k;
  const plane=x+dir*.019, half=w/2, high=h/2;
  if (glass) facing(m.glass,x,y,z,h,w);
  const rail=(a:number,b:number,c:number,d:number,thick=.021) =>
    line(m.fret,plane,y+a,z+b,y+c,z+d,thick);
  for(const sign of sides) {
    rail(high*sign,-half,high*sign,half,.034);
    rail(-high,sign*half,high,sign*half,.035);
    rail(-high,sign*half*.71,high,sign*half*.71,.017);
  }
  const step=h/rows;
  for(let i=0;i<rows;i++){
    const base=-high+step*i, turn=i%2===0?1:-1;
    const path=[[-.995,.49],[-.26,.49],[-.26,.78],[.29,.78],[.29,.24],[-.26,.24],[-.26,.397]];
    for(let j=1;j<path.length;j++) {
      const [a,b]=path[j-1], [c,d]=path[j];
      rail(base+b*step,a*turn*half,base+d*step,c*turn*half);
    }
    rail(base+.49*step,.29*turn*half,base+.49*step,half*turn);
    if(i)rail(base,-half*.72,base,half*.72,.023);
    rail(base+.79*step,.073*turn*half,base+step,.073*turn*half,.019);
    rail(base,-.073*turn*half,base+.238*step,-.073*turn*half,.019);
  }
}

export function windows(k:Kit,x:number,base:number,z:number,h:number,width:number,count:number,dir:Sign,
  mode:'long'|'passage'|'half'|'theatre') {
  const {m,box}=k;
  const pitch=width/count, half=mode==='half', gate=mode==='passage', short=mode==='theatre';
  const top=base+h, rail=top-(short?.155:.54);
  const sill=base+(short?.164:half?.21:1.036);
  for(const side of sides)box(m.wood,x,(base+top)/2,z+side*width/2,.187,h,.104);
  for(const y of [rail,top]) box(m.wood,x,y,z,.164,.105,width);
  for(let i=0;i<count;i++){
    const v=z+pitch*(i+.5-count/2);
    if(!short && i%2===0) {
      const centre=v+pitch/2;
      grille(k,x,(rail+top)*.5,centre,top-rail-.105,2*pitch-.102,dir,1);
      for(let j=-1;j<=1;j++) {
        const zz=centre+j*pitch*.51;
        m.red.strut([x+dir*.012,rail,zz],[x+dir*.012,top,zz],.031);
      }
      box(m.wood,x,(rail+top)*.5,centre-pitch,.124,top-rail,.081);
    }
    if (gate && (i===count/2-1||i===count/2)) continue;
    const foot=base+.042,high=rail-.046;
    const member=m.red;
    for(const s of sides) {
      const t=v+s*(pitch/2-.024);
      member.strut([x,foot,t],[x,high,t],.049,4,.079);
    }
    for(const y of [foot,sill,high]) box(m.red,x,y,v,.1,.08,pitch-.014);
    box(m.wood,x,(foot+sill)*.5,v,.042,sill-foot-.019,pitch-.056);
    if(!half&&!short) {
      const f=x+dir*.032;
      box(m.red,f,(foot+sill)*.5+.047,v,.026,sill-foot-.256,pitch-.163);
      box(m.red,x,foot+.143,v,.081,.039,pitch-.061);
      box(m.gold,x+dir*.048,sill+.128,v+dir*(pitch*.5-.056),.027,.064,.019);
    }
    grille(k,x,(sill+high)/2,v,high-sill-.082,pitch-.102,dir,short?3:4);
  }
  if(gate){
    // Two leaves folded against the inside of the jambs.
    for(const side of sides){
      const v=z+side*(pitch+.04), middle=x-.52*pitch;
      box(m.wood,middle,base+.522,v,pitch,1.02,.094);
      for(const j of sides) box(m.red,middle+j*(pitch/2-.025),(base+rail)/2,v,.058,rail-base,.089);
      for(let j=0;j<4;j++) box(m.red,middle,base+1.144+j*(rail-base-1.226)/3,v,pitch,.038,.055);
      for(let j=1;j<4;j++) box(m.red,x-j*pitch/4,(base+1.14+rail)/2,v,.029,rail-base-1.14,.045);
    }
  }
}
