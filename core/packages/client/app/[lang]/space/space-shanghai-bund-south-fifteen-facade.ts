import { front, length, type Face } from './space-shanghai-block';
import {
  attic, bay, entry, lobby, pair, river, terrace, third, tier, type Fifteen,
} from './space-shanghai-bund-south-fifteen-kit';

// The tall piers run through six window rows. Keep the triple bays
// beneath each roof pavilion legible against the quieter intervals.
const risalit = (i: number) => Math.abs(i)<=1 || Math.abs(Math.abs(i)-6)<=1;
const occupied = (i: number, j: number) => (Math.abs(31*i+57*j+17*i*j+12)%23)<8;
const lowerBelt=third+6*tier;

function sash(k: Fifteen, i: number, storey: number) {
  const {m,pane,rect,relief} = k;
  const x=i*bay, projected=risalit(i), face=projected?.093:-.109;
  const clear=storey===2 ? Math.abs(i)<=2 : storey===5 && i===1;
  const y=storey===2 ? lobby : third + (storey-3)*tier;
  const height=storey===2 ? third-lobby : tier;
  const atticRow=storey===10;
  const sill=y+(clear?.157:storey===2?.51:atticRow?.34:.655);
  const head=y+height-(atticRow?.71:storey===8?.84:.56);
  const h=head-sill, centre=(head+sill)/2;
  const width=storey===2 ? 3.535 : atticRow ? 3.18 : projected ? 3.38 : 3.58;
  const z=face-.397;
  const colour=clear?m.glass:occupied(i,storey)?m.lit:m.smoke;
  const frame=projected?m.trim:m.stone;
  pane(colour,river,x,centre,z,width+.014,h+.012);
  for (const sign of pair) {
    const dx=sign*(bay+width)/4;
    relief(frame,river,x+dx,y+height/2,face,(bay-width)/2+.003,height+.002,.584,'pier');
    if (clear) rect(m.ivory,river,x+dx,y+height/2,face-.541,(bay-width)/2+.008,height,.18);
    relief(m.frame,river,x+sign*(width/2-.033),centre,z+.065,.075,h+.02,.086,'pier');
    if (!atticRow && storey>2) {
      pane(m.slate,river,x+sign*(width/2+.076),centre,face+.007,.026,h+.103);
    }
  }
  const glazingBars=atticRow?[-.249,0,.249]:[-.302,.302];
  for (const t of glazingBars) {
    if (clear) rect(m.frame,river,x+t*width,centre,z,.055,h+.04,.118);
    else pane(m.frame,river,x+t*width,centre,z+.028,.057,h+.012);
  }
  const cross=head-(atticRow?.56:.476);
  if (clear) {
    for (const y of [sill,cross,head]) rect(m.frame,river,x,y,z+.002,width+.032,.066,.123);
  } else pane(m.frame,river,x,cross,z+.046,width,.061);
  const skirt=clear?m.trim:projected?m.base:m.stone;
  relief(skirt,river,x,(y+sill)/2,face-.088,width+.012,sill-y+.003,.473,'sill');
  relief(frame,river,x,(head+y+height)/2,face-.055,width+.014,y+height-head+.007,.538,'sill');
  if (clear) {
    // The lining wraps the opening on the room side as well.
    rect(m.ivory,river,x,(sill+y)/2,face-.549,width+.026,sill-y,.147);
    rect(m.ivory,river,x,(head+y+height)/2,face-.539,width+.019,y+height-head,.19);
  }
  if (!clear && storey>=3 && storey<=8) {
    relief(m.trim,river,x,sill-.052,face+.092,width+.306,.122,.421,'sill');
    if (storey>3) {
      pane(m.slate,river,x,y+.022,face-.048,width-.336,.527);
      pane(m.base,river,x,y+.022,face-.035,width-.425,.452);
      if (projected) {
        for (const t of pair) pane(m.trim,river,x+t*.925,y+.022,face-.014,.074,.431);
        relief(m.trim,river,x,y+.021,face+.003,.243,.306,.086);
      }
    }
  }
}

function pilasters(k: Fifteen) {
  const {m,relief,pane}=k;
  for (let i=-8;i<=7;i++) {
    const x=(i+.5)*bay, edge=risalit(i)!==risalit(i+1), strong=risalit(i)||risalit(i+1);
    const face=edge?.476:strong?.32:.086, w=edge?1.18:strong?.755:.68;
    const shaft=lowerBelt-third-1.472, mid=third+.608+shaft/2;
    relief(m.pier,river,x,mid,face,w,shaft,face+.23,'pier');
    if (strong) {
      const reeds=edge?[-.347,-.174,0,.174,.347]:[-.19,0,.19];
      for (const dx of reeds) {
        pane(m.base,river,x+dx,mid,face+.008,.091,shaft-.391);
        pane(m.trim,river,x+dx+.036,mid,face+.016,.032,shaft-.423);
      }
    }
    for (const [oy,h,add,z] of [
      [.282,.584,.174,.06],[.608,.117,.255,.105],[.708,.115,.068,.041],
      [lowerBelt-third-.837,.126,.134,.081],[lowerBelt-third-.608,.38,.23,.116],
      [lowerBelt-third-.392,.114,.369,.167],
    ]) relief(m.trim,river,x,third+oy,face+z,w+add,h,face+z+.259);
    if (strong) {
      for (const t of pair) relief(m.base,river,x+t*w*.346,lowerBelt-.614,face+.151,.092,.25,.094,'pier');
      relief(m.line,river,x,third+.774,face+.073,w*.55,.039,.16,'sill');
    }
  }
  // Three continuous bands bracket the tall middle order.
  for (const [y,thick,depth] of [
    [lobby-.179,.224,.331],[lobby-.037,.093,.446],
    [third-.421,.184,.32],[third-.255,.161,.466],[third-.121,.082,.578],
    [lowerBelt-.358,.151,.509],[lowerBelt-.191,.157,.73],[lowerBelt+.031,.253,.824],
    [attic-.245,.23,.354],[attic-.078,.087,.422],
    [terrace-.474,.21,.438],[terrace-.298,.18,.709],[terrace-.101,.203,.902],
  ]) relief(m.trim,river,.22,y,depth,86.38,thick,depth+.339,'sill');
  for (const y of [third-.065,lowerBelt+.174,terrace-.01]) {
    relief(m.line,river,.22,y,y===third-.065?.517:.763,86.13,.047,.104,'sill');
  }
  for (let i=-8; i<=8; i++) {
    const x=i*bay;
    if (risalit(i)) {
      for (const t of [-1,0,1]) {
        const u=x+t*1.425;
        relief(m.trim,river,u,lowerBelt-.547,.516,.285,.34,.552);
        relief(m.trim,river,u,terrace-.634,.462,.238,.273,.402);
      }
    }
  }
  for (const sig of pair) {
    const u=sig<0?-42.62:42.89;
    relief(m.stone,river,u,terrace/2,.285,sig<0?.47:.8,terrace,.858);
  }
}

function side(k: Fifteen, f: Face, w: number, edge: number) {
  const {m,relief,pane,rect}=k;
  const north=edge===3, south=edge===5, side=north||south;
  const n=Math.max(1,Math.floor(w/(side?4.24:4.025)));
  const pad=edge===1?.46:1.01, pitch=(w-2*pad)/n;
  // Recessed side windows occupy a single gallery behind the quoins.
  // The short party wall remains blind until it clears the lower block.
  rect(m.stone,f,0,terrace/2,-.398,w+.034,terrace,.27);
  for (const t of pair) {
    relief(m.stone,f,t*(w-pad)/2,terrace/2,0,pad+.014,terrace,.497,'pier');
  }
  for (let j=0;j<n;j++) {
    const x=(j-(n-1)*.5)*pitch;
    const blank=edge===1 || !side && j%7===3;
    if (blank) {
      relief(m.base,f,x,terrace/2,-.059,pitch+.014,terrace,.352,'pier');
      for (const t of pair) relief(m.patina,f,x+t*.25,terrace/2,.029,.125,terrace,.165,'pier');
      continue;
    }
    const width=pitch*.692;
    if (j) relief(m.stone,f,x-pitch/2,terrace/2,-.021,pitch-width,terrace,.365,'pier');
    const first=south && j>=1 && j<=5 ? 4 : side ? 1 : 2;
    for (let level=first;level<=10;level++) {
      const y=level===1?entry:level===2?lobby:third+(level-3)*tier;
      const h=(level===1?lobby-entry:level===2?third-lobby:tier)-1.316;
      const cy=y+.682+h/2;
      pane(level===1 ? m.shop:occupied(j+edge,level)?m.lit:m.smoke,f,x,cy,-.244,width+.012,h);
      pane(m.frame,f,x,cy,-.22,.068,h);
      pane(m.frame,f,x,cy+h*.29,-.203,width,.068);
      if (side) {
        relief(m.trim,f,x,cy-h/2-.077,.054,width+.107,.143,.349,'sill');
        relief(m.stone,f,x,cy+h/2+.176,-.063,width+.008,.373,.247,'sill');
      }
    }
    if (first!==1) {
      const height=first===2 ? lobby : third+tier;
      relief(m.base,f,x,height/2,-.12,pitch-.015,height,.236,'pier');
      if (!side) {
        // Recessed utility grilles on the service court. Nothing projects
        // onto the neighbouring lots behind the building.
        relief(m.frame,f,x,2.118,-.085,width*.907,3.561,.081);
        if (j%3===1) {
          for (const s of pair) {
            relief(m.slate,f,x+s*width*.193,1.713,-.046,width*.377,2.683,.056);
            rect(m.brass,f,x+s*.109,1.526,.008,.046,.641,.085);
          }
          relief(m.line,f,x,3.279,-.041,width*.697,.073,.092);
        } else {
          for (let j=0;j<12;j++) pane(m.slate,f,x,.522+j*.283,-.058,width*.844,.154);
        }
      }
    }
  }
  for (const [y,d,h] of [[.422,.144,.76],[third-.212,.245,.38],[lowerBelt-.094,.282,.331],[terrace-.175,.32,.369]]) {
    relief(m.trim,f,0,y,d,w+.18,h,d+.367,'sill');
  }
  if (north) for (const x of [-w/2+.7,w/2-.7]) {
    for (let j=0;j<11;j++) relief(m.trim,f,x,.673+.847*j,.084,1.291,.723,.242);
  }
}

export function envelope(k: Fifteen) {
  const {m,plan,slab}=k;
  slab(m.base,plan,0,.194);
  for (let i=-8;i<=8;i++) for (let level=2;level<=10;level++) sash(k,i,level);
  pilasters(k);
  plan.forEach((a,i)=>{
    if (i===4) return;
    const b=plan[(i+1)%plan.length];
    side(k,front(a,b),length(a,b),i);
  });
  slab(m.slate,plan,terrace-.139,.139);
}

