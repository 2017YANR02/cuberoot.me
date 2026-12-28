import { between, counterclockwise, front, length, offsetPoint, planPoint, type Face, type Point } from './space-shanghai-block';
import { axis, crown, guestFloor, level, orient, pair, radius, rectPlan, seq, terrace, type Hotel } from './space-shanghai-bund-hyatt-kit';
import { skyStorey } from './space-shanghai-hyatt-sky-suite-plan';

export type Wing = ReturnType<typeof wingPlan>;
const cut = 23, grille = 12;
export const stair = { x: 1.41, w: 1.64, start: -11.32, end: -4.8 };

// HOK's typical storey has a fan of rooms on the inner radius, five
// angled bays on the opposite wall and a glazed half-round at the tip.
// The mapped pentagons give the rear bearings but miss all three features.
export function wingPlan(s: Hotel, side: -1 | 1) {
  const west = side < 0;
  const survey = s.outline(west ? 446937834 : 446937836);
  const xy = (x: number, z: number) => planPoint(axis, side * x, z);
  const outer = between(xy(west ? 50.76 : 49.28,-26.5), survey[west ? 0 : 1], .22);
  const root = between(xy(20.2,-19.5), survey[west ? 4 : 0], .22);
  const tip = orient(axis, side*44.4, 20.2, -side*.74);
  const bow = (i: number) => planPoint(tip, -side*radius*Math.cos(Math.PI*i/16), radius*Math.sin(Math.PI*i/16));
  const arc = seq(17).map(bow);
  const control = planPoint(tip, -side*radius, -23.2);
  const curve = (t: number) => between(between(root,control,t), between(control,arc[0],t), t);
  const bank = seq(21).map(i => curve(i/20));
  const back = [xy(45.49,13.12), xy(45.49,-22.5)];
  const teeth = seq(11).map(i => xy(i%2 ? 50.34 : 45.49, 13.12 - i * 3.562));
  const ring = [outer, ...bank, ...arc.slice(1)];
  const upper = [...ring,...back], lower = [...ring,...teeth];
  const outside = (a: Point, b: Point) => west ? front(a,b) : front(b,a);
  return { side, west, tip, outer, root, bank, curve, arc, back, teeth, upper, lower, outside };
}

// Mullions run continuously from the stone base to the crown. A thin
// spandrel crosses every slab and a deeper louvre hides the refuge floor.
// Only the occupied bays have actual transparent, close-up glazing.
function curtainWall(s: Hotel, w: Wing, tip: boolean) {
  const { m,box,face } = s;
  const ring = tip ? w.arc : w.bank;
  const open = w.west ? 28 : guestFloor;
  const lo = level(0), hi = terrace;
  const count = ring.length-1;
  for (const i of seq(count)) {
    const a = ring[i], b = ring[i+1], f=w.outside(a,b), width=length(a,b);
    const u=(w.west?0:72)+(tip?22:0)+(w.west?-i:i);
    const loggia = !tip && i >= count-2;
    const depth = loggia ? -.73 : 0;
    const pier=tip && i%4===2;
    const panel=pier ? m.shell : !tip && !loggia && (i%5===1 || i%7===0) ? m.blind : m.glass;
    const glass = (start:number, end:number) =>
      face(f,0,level(start),level(end),width+.006,depth,panel,u,start,1,end-start);
    glass(0,grille);
    // Clear just the occupied West Tower windows. The narrow recessed
    // sliding door is part of the suite. Keep the stone piers and posts.
    const upper = tip ? open : 29;
    if (w.west && (tip ? !pier : i === count-1)) {
      glass(grille+1,skyStorey);
      if (tip) face(f,0,level(skyStorey),level(skyStorey+1),width,0,m.clear);
      glass(skyStorey+1,upper);
    } else glass(grille+1,upper);
    if (tip) {
      face(f,0,level(open),level(open+1),width,0,m.clear);
      if (open < 28) glass(open+1,29);
      box(f,0,level(open)+.728,0,width+.024,.057,.087,m.gold);
      box(f,0,level(open)+3.221,0,width+.011,.224,.123,m.pale);
    }
    face(f,0,level(grille),level(grille+1),width,depth,pier ? m.shell : m.bronze);
    if (!pier) for (const j of seq(4)) face(f,0,level(grille)+.37+j*.761,level(grille)+.783+j*.761,width,depth+.025,m.zinc);

    const post = w.west ? width/2 : -width/2;
    box(f,post,(lo+hi)/2,depth+.024,tip?.076:.094,hi-lo,.087,m.pale);
    if (!tip) face(f,0,lo,hi,.052,depth+.019,m.zinc);
    for (let n=0;n<=29;n++) {
      const y=level(n);
      const high = n === 29 ? y : y+.207;
      face(f,0,y-.151,high,width,depth+.059,tip ? m.sill : m.zinc);
      if (tip) face(f,0,y-.012,y+.113,width,.073,m.opal);
      if (n===29) continue;
      if (loggia) {
        s.ledge(f,0,y+.009,-.332,width+.014,.205,1.009,m.sill);
        face(f,0,y+.1,y+.994,width,.108,m.clear);
        face(f,0,y+.936,y+1.016,width,.14,m.bronze);
        face(f,0,y-.048,y+.042,width,.183,m.glow);
      } else if (!tip) {
        face(f,0,y+.824,y+.891,width,.026,m.pale);
      }
    }
    if (loggia && i===count-2) box(f,post,(hi+lo)/2,-.3,.183,hi-lo,.88,m.shell);
  }
}

// Each zig-zag pairs a stone party wall with a full-width bay looking
// obliquely down the river. The last six floors step in behind the bays.
function foldedWall(s: Hotel, w: Wing) {
  const { m,box,face,cap } = s;
  const { teeth, outside, back, outer, root, arc } = w;
  for (const j of seq(10)) {
    const a=teeth[j], b=teeth[j+1], f=outside(a,b), d=length(a,b);
    if (j%2) {
      face(f,0,level(0),level(cut),d,0,m.shell);
      face(f,0,level(0),level(cut),.167,.019,m.sill);
      continue;
    }
    const u=(w.west?41:129)+j;
    for (const sign of pair)
      box(f,sign*(d/2-.127),(level(0)+level(cut))/2,.036,.259,level(cut)-level(0),.304,m.shell);
    face(f,0,level(0),level(cut),d-.43,0,m.glass,u,0,2,cut);
    for (const n of seq(cut)) {
      const y=level(n);
      s.ledge(f,0,y+.012,.024,d-.117,.437,.59,m.sill);
      face(f,0,y-.121,y-.046,d-.47,.331,m.glow);
      face(f,0,y+.85,y+.931,d-.39,.03,m.pale);
      if (n===16-j/2) {
        face(f,0,y+.235,y+3.239,d-.41,.018,m.bronze);
        for (const i of seq(8)) face(f,0,y+.32+i*.363,y+.405+i*.363,d-.34,.048,m.zinc);
      }
    }
  }
  for (const j of seq(5)) cap(teeth.slice(2*j,2*j+3),level(cut),m.pale);
  const long = outside(back[0],back[1]), span=length(back[0],back[1]);
  const pitch=span/6;
  for (const i of seq(6)) {
    const x=(i-2.5)*pitch;
    face(long,x,level(cut),terrace,pitch,0,m.zinc);
    for (const n of seq(6)) {
      const y=level(cut+n);
      s.ledge(long,x,y+1.719,.055,pitch-.938,2.636,.135,m.pale);
      face(long,x,y+.547,y+2.879,pitch-1.121,.131,m.glass,162+i*2,cut+n,2,1);
    }
  }
  const joint = (a: Point,b: Point) => {
    const f=outside(a,b), d=length(a,b);
    face(f,0,level(0),terrace,d,0,m.shell);
    for (const n of seq(29)) face(f,0,level(n),level(n)+.11,d,.016,m.pale);
  };
  joint(arc.at(-1)!, back[0]);
  joint(back[1],outer);

  const rear=outside(outer,root), width=length(outer,root);
  face(rear,0,level(0),terrace,width,0,m.shell);
  for (const sign of pair) {
    const x=sign*(width/2-3.49);
    face(rear,x,level(0),terrace,4.311,.043,m.glass,188+sign*3,0,3,29);
    box(rear,x+sign*2.361,(terrace+level(0))/2,.112,.31,terrace-level(0),.311,m.sill);
    for (const n of seq(29)) {
      const y=level(n);
      face(rear,x,y,y+.33,4.59,.077,m.sill);
      face(rear,sign*4.63,y+.465,y+2.76,1.18,.02,m.blind,208+sign,n);
    }
  }
  box(rear,0,(terrace+level(0))/2,.491,5.946,terrace-level(0),1.016,m.sill);
  for (const sign of pair) face(rear,sign*2.541,level(0),terrace,.244,1.01,m.zinc);
}

// Mitred returns keep the three floating bands continuous, including
// the acute angle beside the service core and the tight half-round.
function crownLights(s: Hotel,w: Wing) {
  const { m,quad }=s;
  const loop=counterclockwise(w.upper);
  const span=[loop.at(-1)!,...loop,loop[0],loop[1]];
  const path=(d:number)=>loop.map((_,i)=>offsetPoint(span,i+1,-d));
  const inner=path(-.183),outer=path(.397),inLight=path(-.19),outLight=path(.405);
  const pt=([x,z]:Point,y:number): [number,number,number]=>[x,y,z];
  for (const k of seq(3)) {
    const y=crown-.109-.338*k;
    for(const i of seq(loop.length)) {
      const j=(i+1)%loop.length,low=y-.091,high=y+.091;
      const a=outer[i],b=outer[j],c=inner[j],d=inner[i];
      quad(m.bronze,pt(a,low),pt(a,high),pt(b,high),pt(b,low));
      quad(m.bronze,pt(c,low),pt(c,high),pt(d,high),pt(d,low));
      quad(m.bronze,pt(a,high),pt(d,high),pt(c,high),pt(b,high));
      quad(m.bronze,pt(a,low),pt(b,low),pt(c,low),pt(d,low));
      for(const [u,v] of [[outLight[i],outLight[j]],[inLight[j],inLight[i]]])
        quad(m.glow,pt(u,y-.065),pt(u,y+.065),pt(v,y+.065),pt(v,y-.065));
    }
  }
}

function roof(s: Hotel,w: Wing) {
  const { g,m,box,face,mark,drum,cap }=s;
  const { upper, outside, tip }=w;
  const slot=rectPlan(tip,stair.x,(stair.start+stair.end)/2,stair.w,stair.end-stair.start);
  const holes=w.west ? [slot] : [];
  cap(upper,terrace,w.west?m.deck:m.paving,holes);
  if (w.west) cap(upper,terrace-.253,m.deck,holes,true);
  crownLights(s,w);
  const first = w.bank.length, last=first+w.arc.length-1;
  for (let i=0;i<upper.length;i++) {
    const a=upper[i], b=upper[(i+1)%upper.length], d=length(a,b);
    const f=outside(a,b), curved=i>=first && i<last;
    const n=curved ? 1 : Math.ceil(d/3.37);
    for (const j of seq(n)) {
      const x=w.side*d*((j+.5)/n-.5);
      face(f,x,terrace+.059,terrace+1.265,d/n-.014,-.035,m.clear);
      s.ledge(f,x,terrace+.075,-.028,d/n-.023,.157,.161,m.bronze);
      box(f,x,terrace+1.283,-.038,d/n-.012,.066,.087,m.pale);
      if (i%2===0 || !curved) {
        box(f,x-w.side*d/(2*n),(terrace+crown)/2,-.081,.132,crown-terrace,.124,m.bronze);
      } else {
        box(f,x-w.side*d/(2*n),terrace+.682,-.051,.053,1.26,.058,m.zinc);
      }
    }
    if (curved) {
      box(f,0,crown-1.125,-.169,.389,.207,.289,m.iron);
      box(f,0,crown-1.244,-.184,.278,.046,.173,m.opal);
    }
  }

  // West: an open-air bar in the rounded end. East: screened roof plant.
  const core=orient(axis,w.side*34,-8,-w.side*.219);
  box(core,0,terrace+1.755,0,16.6,3.51,18.94,m.shell);
  box(core,0,terrace+3.539,0,16.93,.152,19.23,m.pale);
  for (const sign of pair) {
    const rail=orient(core,sign*8.364,0,-sign*Math.PI/2);
    for (const i of seq(7)) box(rail,0,terrace+.426+i*.406,0,17.98,.183,.134,m.zinc);
    for (const i of seq(3)) {
      const x=sign*3.72, z=(i-1)*5.76;
      box(core,x,terrace+3.936,z,4.827,.677,4.49,m.zinc);
      const fan=seq(16).map(j=>planPoint(core,x+1.701*Math.cos(j*Math.PI/8),z+1.701*Math.sin(j*Math.PI/8)));
      cap(fan,terrace+4.282,m.iron);
      drum(core,x,terrace+4.329,z,.312,.092,m.pale,.312,8);
      for (const k of seq(4)) {
        box(orient(core,x,z,k*Math.PI/4),0,terrace+4.358,0,3.47,.064,.07,m.pale);
      }
    }
  }
  if (!w.west) {
    box(tip,0,terrace+1.531,-4.121,6.968,3.062,9.823,m.zinc);
    for (const i of seq(8)) box(tip,0,terrace+.173+i*.357,.861,6.921,.106,.174,m.pale);
  }
  const signFace: Face = outside(w.back[0],w.back[1]);
  for (const [x,name,width,h] of [[-8.59,'HYATT',8.113,1.41],[0,'ON THE',5.363,.735],[7.63,'BUND',7.87,1.41]] as const) {
    mark(orient(signFace,x,.346),name,terrace+2.288,0,width,h,m.opal,.116);
  }
  for (const h of [1.651,2.914]) {
    g.beam(signFace(-2.87,terrace+h,.317),signFace(2.87,terrace+h,.317),.06,m.sill);
  }
  for (const h of [1.951,2.577]) {
    for (const k of seq(9)) {
      const x=-13.025+k*2.82;
      g.beam(signFace(x,terrace+h,.226),signFace(x+2.809,terrace+h,.226),.061,m.iron);
    }
  }
}

export function tower(s: Hotel, w: Wing) {
  curtainWall(s,w,false);
  curtainWall(s,w,true);
  foldedWall(s,w);
  roof(s,w);
}
