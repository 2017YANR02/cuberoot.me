import { between, localFace, type Plan } from './space-shanghai-block';
import crown from './space-shanghai-tower-crown.json';
import { azimuth, circle, inset, polar, section, up } from './space-shanghai-tower-layout';
import type { Vec3 } from './space-state';
import { degree, frame, lower, platform, radial, upper, type DeckKit } from './space-shanghai-sh-tower-deck-kit';

// Bay numbers refer to the original 144 glass seams. At the return the corner
// index is preserved, rather than stretching the counter across the V.
const seats = inset(section(554.3),.41);
export function bay(n: number, setback: number) {
  const [x,z] = seats[(n+143)%144], [a,b] = seats[(n+1)%144];
  const f = localFace(...seats[n],Math.atan2(z-b,x-a));
  return frame(f,0,-setback);
}
const close = (shape: Plan) => shape.slice(0,137).concat([shape[140]]);

function upperWindow(k: DeckKit) {
  const { m,g,member,fixture } = k;
  const edge = inset(section(upper+.18),.44);
  const ledge = inset(edge,.284);
  const bottom = inset(edge,.097), head = inset(section(555.9),.49);
  const rail = inset(section(upper+1.08),.669);
  g.extrude({points:close(edge),holes:[close(ledge)]},upper-.012,.194,m.pier);
  const steel=member(m.steel), enamel=member(m.pier), black=member(m.shadow);
  // The continuous timber bar replaces the waist rail across its own bays.
  steel.chain(rail.slice(75).concat(rail.slice(0,62)).map(p=>up(p,upper+1.078)),.049,8);
  black.chain(ledge.map(p=>up(p,upper+.177)),.019,4,true,.024);
  for (let j=0; j<144; j++) {
    enamel.strut(up(bottom[j],upper+.166),up(head[j],555.923),.115,4,.19);
    if (j<=61 || j>=75) steel.strut(up(bottom[j],upper+1.078),up(rail[j],upper+1.078),.041,6);
  }
  const panels = close(inset(section(555.9),.379));
  g.extrude({points:panels,holes:[circle(20.61)]},555.888,.076,m.ceiling);
  black.chain(circle(20.622).map(p=>up(p,555.881)),.033,4,true);
  const line=inset(section(555.886),1.08);
  for (let j=0; j<136; j+=3) {
    const [x,z]=line[j];
    if(j>1)fixture([x,555.89,z],.073);
    // Black aperture on a second, offset row of the punched panel system.
    const p = between(line[j+1],polar(20.7,azimuth(line[j+1])),.6);
    const port = member(m.shadow);
    for (let n=0; n<8; n++) {
      const point=(i: number): Vec3 => [p[0]+.046*Math.cos(i*Math.PI/4),555.885,p[1]+.046*Math.sin(i*Math.PI/4)];
      port.triangle(up(p,555.885),point(n),point(n+1));
    }
  }
  for (let j=0; j<crown.posts.length; j++) {
    const {inner}=crown.posts[j];
    if (j%3!==1) continue;
    // Sleeve selected original inclined members. Do not add freestanding posts.
    const p = (y: number): Vec3 => {
      const i=y<552.1?1:2,t=(y-inner[i][1])/(inner[i+1][1]-inner[i][1]);
      return [inner[i][0]*(1-t)+inner[i+1][0]*t,y,inner[i][2]*(1-t)+inner[i+1][2]*t];
    };
    enamel.strut(p(upper+.066),p(555.901),.688,20);
    steel.strut(p(upper),p(upper+.081),.71,20);
    black.strut(p(555.844),p(555.9),.7,20);
  }
}

// The metal relief along the lower edge of the glass appears in the tea-room
// photographs. The shallow stepped fins are actual sill trim, below the view.
function sillInserts(k: DeckKit) {
  const {m,member}=k;
  const strip=member(m.steel), back=member(m.pier);
  for (const n of [4,10,16,21,26,32,38,44,50,56,78,84,99,104,110,115,120,126,132]) {
    const f=bay(n,.19);
    const p = (u:number,y:number,d:number) => f(u,upper+.182+y,d);
    const height = [.033,.057,.046,.08,.048,.062,.029,.047,.105,.081,.072,.115,.062,.023,.084,.061,.042,.065];
    const x = (i:number) => (i+.5)*.048;
    for(let i=0; i<height.length; i++) {
      const a = x(i)+.086,b = a+.047,h=height[(i+n)%height.length];
      const L=p(a,0,0),R=p(b,0,0),T=p(a,h,0),U=p(b,h,0);
      strip.quad(L,T,U,R);
      back.quad(T,p(a,h,.012),p(b,h,.012),U);
    }
  }
}

function lobbyPortals(k: DeckKit) {
  const {m,box,sign}=k;
  for(const angle of [0,180]) for(const y of [lower,upper]) {
    const f=radial(17.882,angle), below=y===lower, h=below?3.09:2.896;
    // F118 already has split glazed doors. F119 was a blind core wall.
    if (!below) for(const side of [-1,1]) {
      box(f,m.steel,.794,h,.099,.402*side,y+h/2,.032);
      box(f,m.shadow,.012,h-.028,.016,.021*side,y+h/2,.082);
    }
    for (const side of [-1,1]) {
      box(f,m.brass,.126,h+.211,.21,.887*side,y+h/2+.101,.016);
      box(f,m.cove,.018,h-.081,.018,.83*side,y+h/2,.124);
    }
    box(f,m.brass,1.91,.21,.247,0,y+h+.103,.014);
    box(f,m.shadow,.781,.186,.016,0,y+h+.104,.142);
    sign(f,m.white,below?'118':'119',[0,y+h+.104,.154],.317,.119);
    box(f,m.shadow,.146,.377,.163,1.18,y+1.197,-.02);
    for(const j of [-1,1]) {
      k.member(m.steel).strut(f(1.18,y+1.197+.071*j,.057),f(1.18,y+1.197+.071*j,.075),.071,12);
      k.member(m.white).strut(f(1.169,y+1.197+.067*j,.075),f(1.191,y+1.197+.067*j,.075),.007);
    }
  }
}

// The south sector in the underlying model has no glass rail. A low curved
// planter closes that one-metre drop and leaves the four public aisles clear.
function planter(k: DeckKit) {
  const {g,m,member}=k;
  const angles = Array.from({length:47},(_,i)=>(75+i*1.75)*degree);
  const run = (a:number,b:number) => angles.map(t=>polar(b,t)).concat(angles.slice().reverse().map(t=>polar(a,t)));
  g.extrude({points:run(21.102,21.692)},lower-.009,1.073,m.steel);
  g.extrude({points:run(21.146,21.64)},platform+.082,.048,m.leaf);
  member(m.brass).chain(angles.map(t=>up(polar(21.1,t),platform+.108)),.044,4,false,.052);
  const blades=[member(m.leaf),member(m.sage)];
  for (let i=0;i<131;i++) {
    const t=(75.32+i*.614)*degree, r=21.396+.144*Math.sin(i*2.25);
    const f=radial(r,t/degree);
    for (let s=0;s<6;s++) {
      const angle=2.4*s+i, u=.201*Math.sin(angle),v=.186*Math.cos(angle);
      const h=.189+.084*Math.sin(i*7.17+s*.61);
      const root=f(0,platform+.116),tip=f(u,platform+h+.15,v);
      const point=(sign:number)=>f(.7*u+sign*v*.212,platform+.183+h*.698,.7*v-sign*u*.212);
      const left=point(1),right=point(-1);
      const blade=blades[(s+i)%2];
      blade.triangle(root,tip,left);
      blade.triangle(root,right,tip);
    }
  }
}

export function deckGallery(k: DeckKit) {
  upperWindow(k);
  sillInserts(k);
  lobbyPortals(k);
  planter(k);
}
