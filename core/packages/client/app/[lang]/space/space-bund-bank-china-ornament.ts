import { localFace, type Face, type Plan } from './space-shanghai-block';
import { pair, range, shift, type BankKit, type Mat } from './space-bund-bank-china-kit';

// A narrow carved ribbon in the tangent plane of its panel. Sharing the
// miter at a bend keeps the two shallow sides continuous in close views.
export function stroke(k: BankKit, f: Face, line: Plan, width: number, z: number, depth: number, mat: Mat) {
  const {quad}=k;
  const n=line.length-1;
  const loop=line[0][0]===line[n][0] && line[0][1]===line[n][1];
  const edges = line.map(([x,y],i)=>{
    const [a,b]=line[i ? i-1 : loop ? n-1 : 0], [c,d]=line[i<n ? i+1 : loop ? 1 : n];
    const prev=Math.hypot(x-a,y-b), next=Math.hypot(c-x,d-y);
    const ux=prev ? (x-a)/prev : (c-x)/next, uy=prev ? (y-b)/prev : (d-y)/next;
    const vx=next ? (c-x)/next : ux, vy=next ? (d-y)/next : uy;
    const h=width*.5/Math.max(.72,1+ux*vx+uy*vy);
    const dx=(uy+vy)*h, dy=-(ux+vx)*h;
    return [f(x+dx,y+dy,z),f(x-dx,y-dy,z),f(x+dx,y+dy,z-depth),f(x-dx,y-dy,z-depth)];
  });
  for (let i=1; i<edges.length; i++) {
    const [a,b,c,d]=edges[i-1], [e,g,h,j]=edges[i];
    quad(a,e,g,b,mat);
    if (depth>0) {
      quad(a,c,h,e,mat);
      quad(b,g,j,d,mat);
    }
  }
}

export function cloudBand(k: BankKit, f: Face, left: number, right: number, y: number, z: number, count: number) {
  const pitch=(right-left)/count, h=Math.min(.321,pitch*.266);
  k.box(f,(left+right)/2,y+h+.042,z+.008,right-left-.029,.067,.078,k.m.carving);
  for (const i of range(count)) {
    const x=left+(i+.5)*pitch;
    const line: Plan = [[-.503,-.29],[-.376,-.26],[-.251,.169],[-.09,.472],[.125,.496],[.274,.221],[.277,-.133],[.142,-.35],[.006,-.218],[.019,.02]];
    stroke(k,f,line.map(([u,v])=>[x+u*pitch,y+v*h*1.62]),.077,z+.078,.085,k.m.carving);
    const link: Plan=[[.138,-.347],[.233,-.56],[.37,-.45],[.499,-.29]];
    stroke(k,f,link.map(([u,v])=>[x+u*pitch,y+v*h*1.62]),.064,z+.075,.081,k.m.carving);
  }
}

export function coinScreen(k: BankKit, f: Face, x: number, y: number) {
  // Four L-shaped openings, two short square perforations and one long
  // slot. The stone bars sit flush with the ashlar and have actual returns.
  const o=shift(f,x,y,0);
  const {m,box}=k;
  for (const s of pair) {
    box(o,s*.196,0,-.09,.19,1.374,.18,m.wall);
    box(o,0,s*.669,-.09,.202,.378,.18,m.wall);
    for (const j of pair) box(o,s*.3865,j*.205,-.09,.191,.189,.18,m.wall);
  }
}

// A ruyi pendant on the two square entrance piers. The top and bottom
// are half motifs, as on the restored lintel.
export function ruyi(k: BankKit, f: Face, x: number, y: number, half: number) {
  const a=shift(f,x,y,0);
  for (const sign of pair) {
    if (sign===half) continue;
    for (const side of pair) {
      const points: Plan = [[0,.424],[.106,.392],[.159,.286],[.25,.236],[.29,.139],[.242,.036],[.124,.018],[.079,.081],[.13,.13]];
      stroke(k,a,points.map(([u,v])=>[u*side,v*sign]),.051,.061+.003*sign+.002*side,.067,k.m.relief);
      stroke(k,a,[[.006,.339*sign],[.087*side,.242*sign],[.181*side,.208*sign]],.033,.063-.003*sign-.002*side,.067,k.m.relief);
    }
  }
  k.ring(a,0,0,.072,.071,.038,.068,k.m.carving,8);
}

export function flowerScreen(k: BankKit, f: Face, x: number, y: number, z: number) {
  const a=shift(f,x,y,z);
  const {box,m,ring}=k;
  const w=.824, h=2.275;
  const bar=(x:number,y:number,w:number,h:number)=>box(a,x,y,h>w ? -.016 : -.026,w,h,.137,m.carving,true);
  for (const s of pair) {
    bar(s*(w/2-.018),0,.053,h);
    bar(0,s*(h/2-.019),w-.057,.061);
    bar(0,s*.704,.067,.798);
    for (const side of pair) {
      const arc: Plan=range(11).map(i=>{
        const t=i*Math.PI/10;
        return [side*(.419-.282*Math.sin(t)),s*(.739+.332*Math.cos(t))];
      });
      stroke(k,a,arc,.055,.059,.133,m.carving);
      bar(.332*side,.739*s,.158,.057);
      for (const q of pair) bar(side*.344,(.749+q*.143)*s,.124,.035);
      stroke(k,a,[[side*.345,s*.31],[side*.24,s*.32],[side*.116,s*.455],[side*.11,s*1.08]],.042,.058,.102,m.carving);
      bar(.341*side,.085*s,.128,.037);
    }
    ring(a,.337*s,0,.098,.079,.029,.125,m.relief,10);
  }
  ring(a,0,0,.088,.322,.044,.119,m.carving,24);
  ring(a,0,0,.111,.266,.024,.103,m.relief,24);
  for (const i of range(8)) {
    const q=i*Math.PI*.25, ca=Math.cos(q), sa=Math.sin(q);
    const petal: Plan=[[.063,0],[.118,-.039],[.202,-.047],[.239,0],[.202,.047],[.118,.039],[.063,0]];
    stroke(k,a,petal.map(([u,v])=>[u*ca-v*sa,u*sa+v*ca]),.032,.117+.008*(i%2),.093,m.relief);
  }
  ring(a,0,0,.136,.077,.048,.083,m.carving,12);
}

// A shallow processional relief. The original plaster was removed during
// the restoration. Keep individual contours, poles, wheels and a distinct
// central teacher without claiming a figure-for-figure transcription.
export function reliefProcession(k: BankKit, z: number, y: number) {
  const {m,box,ring,cutout}=k;
  const f=localFace(0,z,0);
  const width=9.932;
  box(f,0,y,-.036,width,.904,.076,m.carving);
  for (const sign of pair) box(f,0,y+sign*.467,.011,width-.025,.036,.095,m.relief);
  for (const i of range(33)) {
    const s=i-16, dir=s<0 ? 1 : -1;
    const x=s*.294+.031*Math.sin(s*2.22);
    const a=shift(f,x,y-.381,.012);
    const kneel = i%6===3 || i%7===6;
    const h = !s ? .692 : (kneel?.365:.493)+.049*Math.cos(s*3.66);
    const tilt=dir*(kneel?.083:.031*Math.sin(i));
    const d=.049+.011*Math.sin(i*4.67);
    const body:Plan=[[-.113,.051],[-.104,h*.36],[tilt-.077,h-.063],[tilt-.032,h],
      [tilt+.057,h-.006],[tilt+.097,h*.7],[.091,h*.33],[.121,.031],[.046,.058],[-.032,.032]];
    cutout(a,body,-.01-.003*(i%2),d,m.relief);
    const head: Plan = [[-.05,.002],[-.064,.057],[-.046,.115],[-.011,.133],
      [.053,.106],[.069,.058],[.054,.008],[.012,-.028]];
    cutout(a,head.map(([u,v])=>[u+tilt,v+h]),-.014,d+.013,m.relief);
    if (i%4!==2) box(a,tilt,h+.118,d-.021,.148,.035,.052,m.carving);
    const palm = i%4===0 ? h+.057 : h*.518+.082*Math.cos(2*i);
    const hand:Plan=[[tilt-.052*dir,h-.05],[.01,h*.58]];
    if (i%4===0) hand.push([dir*.078,h*.593]);
    hand.push([dir*.14,palm]);
    stroke(k,a,hand,.041,d+.023,.046,m.relief);
    stroke(k,a,[[tilt+.037,h*.685],[.013,h*.401],[-.033,.051]],.016,d+.013,.031,m.carving);
    if (i%4===0 && s) stroke(k,a,[[.143*dir,.018],[.11*dir,h+.165]],.019,d+.009,.04,m.relief);
    if (i%5===3) stroke(k,a,[[-.19,h+.109],[.047,h+.16],[.236,h+.126]],.023,d+.011,.033,m.relief);
  }
  for (const x of [-.542,.545]) {
    ring(f,x,y-.239,.108,.144,.034,.059,m.relief,16);
    for (const i of range(4)) {
      const a=i*Math.PI/4, u=.122*Math.cos(a), v=.122*Math.sin(a);
      stroke(k,f,[[x-u,y-.239-v],[x+u,y-.239+v]],.016,.112,.044,m.relief);
    }
  }
  box(f,0,y-.184,.069,1.51,.053,.083,m.relief);
}
