import { between, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import {
  deck, frame, ground, level, line, pitch, radius, roomIndex, seq,
  type Finish, type Hotel,
} from './space-shanghai-bund-banyan-kit';

type Bay = { a: Point; b: Point; panes: number; open?: boolean; hinge?: boolean };
const point = planPoint;

// The hotel plan shows a set of five panes turned slightly towards the
// Bund, followed by a short return. The three pool rooms at the bow are
// trapezoids, each with a single broad chord instead of a sawtooth.
function facade(k: Hotel) {
  const { west,east,arc,w,e,p } = k;
  const river:Bay[] = [];
  function add(a: Point,b: Point,panes: number,open = false) {
    if (river.length) {
      const prev = river[river.length-1].b;
      if (length(prev,a)>.01) river.push({a:prev,b:a,panes:1,hinge:true});
    }
    river.push({a,b,panes,open});
  }
  for (const i of seq(7)) {
    add(point(west,w*(i-7),radius-.49),point(west,w*(i-6),radius+.49),5,i===5);
  }
  for (const i of seq(3)) add(point(arc(i),0,radius),point(arc(i+1),0,radius),3,i===0);
  for (const i of seq(6)) {
    add(point(east,e*i,radius-.49),point(east,e*(i+1),radius+.49),5);
  }
  const rear:Plan = [river[river.length-1].b,p[7],point(east,29,12.68),point(east,0,12.68),
    ...seq(8).map(i=>point(arc(3-(i+1)/3),0,12.68)),
    point(west,0,12.68),point(west,-38.65,12.68),p[20],p[0],river[0].a];
  const outline = [...river.map(b=>b.a),...rear.slice(0,-1)];
  return {river,rear,outline};
}

// A return and soffit on each floor edge. A neighbouring edge conceals
// both ends of the extrusion, so only the three exposed faces are needed.
function lip(k: Hotel,f: Face,w: number,y: number,h: number,d: number,m: Finish) {
  k.wall(f,0,w,y-h,y,d,m);
  k.top(f,0,w,-.024,d,y,m);
  k.top(f,0,w,d,-.024,y-h,m);
}

function riverFront(k: Hotel,rows: Bay[]) {
  const { wall,m }=k;
  rows.forEach(({a,b,panes,open,hinge},i)=>{
    const f=line(a,b),w=length(a,b);
    if (hinge) {
      wall(f,0,w,level(0),deck,0,m.bronze);
      for (const t of [.2,.8]) k.post(f,t*w,(level(0)+deck)/2,.024,.072,deck-level(0),.066,m.iron);
    } else {
      for (let j=0;j<9;j++) {
        const lo=level(j),high=lo+pitch-.447;
        if (open && j===roomIndex) {
          wall(f,0,w,lo-.09,high+.02,0,m.clear);
        } else {
          wall(f,0,w,lo-.055,high+.01,0,m.river,i+2,j+4);
        }
        // A shallow opening light in the end panel of each standard bay.
        if (panes===5 && !open) {
          const u=w/panes;
          wall(f,.018,u-.015,high-.557,high-.504,.046,m.bronze);
          wall(f,u*.41,u*.59,high-.62,high-.561,.053,j%5===3?m.brass:m.iron);
        }
        lip(k,f,w,lo+.135,.615,.137,m.iron);
        wall(f,.012,w-.012,lo-.373,lo-.315,.143,m.bronze);
        if ((j+i*3)%7!==1) wall(f,.028,w-.028,lo+.067,lo+.094,.145,m.brass);
      }
      for (let j=1;j<panes;j++) {
        const u=j*w/panes;
        k.post(f,u,(level(0)+deck)/2,.023,.065,deck-level(0),.113,m.iron);
        wall(f,u-.019,u+.019,level(0),deck,.086,m.nickel);
      }
    }
    k.post(f,0,(level(0)+deck)/2,.017,hinge?.119:.153,deck-level(0)+.015,.206,m.bronze);
    lip(k,f,w,deck,.477,.149,m.iron);
    wall(f,0,w,deck-.126,deck-.061,.153,m.brass);
  });
}

// The concave elevation is a luminous spine between the two lift towers.
// It stays opaque at the gallery wall, even behind an open guest door.
function streetFront(k: Hotel,rear: Plan) {
  const { m,post,wall }=k;
  for (let i=1;i<rear.length;i++) {
    const a=rear[i-1],b=rear[i],w=length(a,b),f=line(a,b);
    const panels=Math.max(1,Math.round(w/1.53));
    const isEnd=i<3 || i>=rear.length-3;
    for (let j=0;j<9;j++) {
      const y=level(j);
      if (isEnd) {
        // At the tips, glimpses of corner rooms interrupt the reflected
        // sky. Group adjacent panes so the curtains stay at room scale.
        const rooms=Math.max(1,Math.round(w/4.15));
        for (let n=0;n<rooms;n++) {
          const a=w*n/rooms,b=w*(n+1)/rooms,t=(13*j+7*n+i)%5;
          if (t===1 || t===4) wall(f,a,b,y,y+pitch-.39,0,m.river,i+n*3,j+9);
          else wall(f,a,b,y,y+pitch-.39,0,m.dining,7*i+n*3,j,Math.ceil(panels/rooms),1);
        }
      } else {
        for (let a=0;a<panels;a++) {
          const u=w*a/panels,v=w*(a+1)/panels;
          const endWing=(i===3 && u<1.85) || (i===rear.length-4 && u>29.38);
          const drawn=(7*a+3*j+13*i)%23;
          if (endWing || (drawn===9 && j!==roomIndex)) {
            wall(f,u,v,y,y+pitch-.39,0,m.dining,12+i+a,j+17);
          } else {
            wall(f,u,v,y,y+pitch-.39,0,m.amber);
            if (drawn<13) wall(f,u+.043,v-.044,y+pitch-.719,y+pitch-.67,.021,m.gold);
          }
        }
      }
      lip(k,f,w,y+.137,.653,.111,m.iron);
      wall(f,0,w,y-.372,y-.321,.116,m.bronze);
    }
    if (!isEnd) wall(f,0,w,level(0),deck,.051,m.clear);
    for(let a=0;a<panels;a++) {
      const x=w*a/panels;
      post(f,x,(level(0)+deck)/2,.026,.078,deck-level(0),.127,m.bronze);
      if(!isEnd && w/panels>1) {
        wall(f,x+.096,x+.12,level(0),deck,.047,m.brass);
        wall(f,x+.195,x+.216,level(0),deck,.047,m.brass);
      }
    }
    lip(k,f,w,deck,.516,.128,m.iron);
  }
}

function tower(k: Hotel,a: Point,b: Point,d: number,variant: number) {
  const { m,box,wall,top }=k;
  const f=line(a,b),w=length(a,b),cap=deck+3.35;
  const split=w*.694,slot=1.71;
  const bands:[[number,number],[number,number]]=[[0,split-slot/2],[split+slot/2,w]];
  for (const [start,end] of bands) {
    const span=end-start;
    box(f,(end+start)/2,(cap+ground)/2,-d/2-.086,span,cap-ground,d-.172,m.stone);
    // Recess the trunk behind the projecting stone faces. Each slot cuts
    // through this 172 mm lining and ends in a dark metal back. Signed
    // lamp UVs use the existing ashlar shader for the tall grazed piers.
    const blocks=(a:number,b:number,y0:number,y1:number)=>{
      const u=(a-start)/span,v=(b-start)/span;
      const t=(y:number)=>255.573-(y-ground)*.067;
      wall(f,a,b,y0,y1,0,m.stone,255.192+1.616*u,t(y0),1.616*(v-u),t(y1)-t(y0));
    };
    const reveal=(x:number,y0:number,y1:number,s:number)=>{
      const a=s>0?0:-.174,b=s>0?-.174:0;
      k.quad(m.bronze,f(x,y0,a),f(x,y0,b),f(x,y1,b),f(x,y1,a));
    };
    reveal(start,ground,cap-2.8,-1);
    reveal(end,ground,cap-2.8,1);
    // Long, staggered reglets cut into ashlar on both sides of the lift slit.
    const count=start===0?5:2;
    let last=start;
    for (let j=0;j<count;j++) {
      const x=start+span*(j+.674)/(count+.273);
      const hi=cap-4.88-((j*3+variant*2)%5)*3.174;
      const bottom=Math.max(2.42,hi-12.135-(j%3)*5.291);
      const a=x-.101,b=x+.101;
      blocks(last,a,ground,cap-2.8);
      blocks(a,b,ground,bottom);
      blocks(a,b,hi,cap-2.8);
      reveal(a,bottom,hi,1);
      reveal(b,bottom,hi,-1);
      wall(f,a,b,bottom,hi,-.164,m.iron);
      top(f,a,b,-.17,.012,bottom,m.brass);
      top(f,a,b,.008,-.172,hi,m.bronze);
      if ((variant+j)%3===0) wall(f,a+.024,b-.024,hi-.224,hi-.167,-.126,m.gold);
      last=b;
    }
    blocks(last,end,ground,cap-2.8);
    box(f,(start+end)/2,cap-1.408,-d*.5,span+.058,2.841,d+.091,m.iron);
    for (let i=0;i<Math.ceil(span/1.57);i++) {
      const u=start+.69+i*1.52;
      if (u<end-.01) box(f,u,cap-1.412,.064,.05,2.605,.07,m.bronze);
    }
  }
  box(f,split,(cap+ground)/2,-d/2-.14,slot,cap-ground,d-.301,m.iron);
  for (let j=0;j<12;j++) {
    const y=.43+(cap-1.19)*j/12,h=(cap-1.19)/12;
    wall(f,split-.81,split+.81,y+.145,y+h-.339,-.25,m.amber);
    for (let r=0;r<4;r++) {
      const a=y+.238+r*(h-.6)/4;
      wall(f,split-.832,split+.832,a,a+.072,-.217,m.bronze);
    }
  }
  for(const u of [split-slot/2-.39,split+slot/2+.39]) {
    box(f,u,cap/2,.128,.782,cap-.46,.271,m.bronze);
    for (const i of seq(6)) k.post(f,u+(i-2.5)*.122,cap/2,.292,.041,cap-.57,.112,m.iron);
  }
  for (const s of [0,1]) {
    const side=frame(f,s*w,0,s===0?Math.PI/2:-Math.PI/2);
    for (let i=0;i<2;i++) {
      const y=cap-5-(i*4+variant)*2.819;
      box(side,(2*s-1)*(.703+1.97*i),y-8,.03,.139,16,.083,m.bronze);
    }
  }
  // Narrow champagne pickets catch the light above the opaque cap.
  box(f,w/2,cap+.084,-d/2,w+.268,.178,d+.219,m.bronze);
  for (const j of [0,1]) {
    const z=j?-d:.037;
    box(f,w/2,cap+.204,z,w+.196,.139,.138,m.gold);
    const count=Math.round(w/.479);
    for (let i=0;i<count;i++) {
      const u=(i+.5)*w/count,h=.926+.417*Math.sin(2.19*i+variant);
      const y=cap+.244;
      wall(f,u-.084,u+.084,y,y+h,z+.063,m.lamp);
      wall(f,u+.075,u-.075,y,y+h,z-.06,m.amber);
      top(f,u-.084,u+.084,z-.06,z+.063,y+h,m.brass);
      k.post(f,u-.068,y+h/2,z,.039,h,.133,m.brass);
    }
    box(f,j*w,cap+.214,-d/2,.121,.143,d+.178,m.gold);
    for(const i of seq(9)) {
      box(f,j*w,cap+.708,-(i+.54)*d/9,.081,.911,.106,i%3===1?m.brass:m.lamp);
    }
  }
}

// Two-storey clear bow at the garden, with the opaque restaurant bays
// continuing along the two straight wings. No wall crosses the lobby.
function groundFloor(k: Hotel) {
  const { p,hall,fan,arc,m,wall,plate }=k;
  const front:Plan = [p[1],...seq(13).map(i=>point(arc(i/4),0,radius)),p[6]];
  const entry = [point(hall,12,-.43),point(hall,-12,-.43)];
  const back:Plan = [p[7],p[8],p[9],p[10],...entry,p[16],p[17],...p.slice(18),p[0]];
  const plan=[...front,...back];
  const podium=level(0)-.51;
  plate(plan,0,ground-.045,m.dark);
  plate(plan,podium,.393,m.bronze);
  // Pull flat architectural plaster across the double-height volume.
  k.top(hall,-12,12,16,-.411,podium-.045,m.bed,10,8);
  const approach=(a:Point,b:Point,transparent=false) => {
    const f=line(a,b),d=length(a,b),panels=Math.max(1,Math.round(d/1.93));
    if (transparent) wall(f,0,d,ground-.071,podium,0,m.clear);
    else for (let i=0;i<panels;i++) {
      const a=i*d/panels,b=(i+1)*d/panels;
      for (const j of [0,1]) {
        const y=j===0?ground-.071:5.246,hi=j===0?5.265:podium;
        const lit=(i+4*j+Math.floor(d*3.27))%9;
        if (lit===0 || lit===1) {
          wall(f,a,b,y,hi,0,m.amber);
          wall(f,a,b,y+.113,y+.628,.031,m.bronze);
          wall(f,a+.113,b-.113,hi-.827,hi-.788,.019,m.gold);
        } else wall(f,a,b,y,hi,0,m.dining,i+11,j+4);
      }
    }
    for(let i=0;i<panels;i++) k.post(f,i*d/panels,(podium+ground)/2,.024,.101,podium-ground,.267,m.bronze);
    for(const y of [ground+.083,5.244,podium-.145]) lip(k,f,d,y+.122,.271,.212,m.bronze);
    if(!transparent) wall(f,.016,d-.016,9.614,9.689,.047,m.amber);
  };
  // Stop the clear glass and the gallery floor at the *same* cuts in
  // the end chords. The wings have closed restaurant bays beyond them.
  const outer=radius*Math.sin(1.5*fan),inner=radius*Math.sin(1.25*fan);
  const t=(outer-12)/(outer-inner);
  const garden=front.slice(1,-1);
  const end=garden.length-1;
  garden[0]=between(garden[0],garden[1],t);
  garden[end]=between(garden[end],garden[end-1],t);
  approach(p[1],front[1]);
  approach(front[1],garden[0]);
  for(let i=1;i<garden.length;i++) approach(garden[i-1],garden[i],true);
  approach(garden[end],front[front.length-2]);
  approach(front[front.length-2],p[6]);
  const path=[p[6],...back,p[1]];
  for(let i=1;i<path.length;i++) if (path[i-1]!==entry[0]) approach(path[i-1],path[i]);
  return garden;
}

export function structure(k: Hotel) {
  const { m,p,plate }=k;
  const {river,rear,outline}=facade(k);
  const garden=groundFloor(k);
  for (let i=0;i<=9;i++) {
    const h=i===roomIndex?.403:.447;
    plate(outline,level(i)-.446,h,i===9?m.deck:m.dark);
  }
  riverFront(k,river);
  streetFront(k,rear);
  tower(k,p[16],p[17],4.48,0);
  tower(k,p[9],p[10],4.52,1);
  return { garden,rear };
}
