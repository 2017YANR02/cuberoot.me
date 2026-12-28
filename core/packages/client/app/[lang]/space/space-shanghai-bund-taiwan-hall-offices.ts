import type { Face } from './space-shanghai-block';
import { at, both, deck, end, gallery, tau, turn, type Hall } from './space-shanghai-bund-taiwan-hall-kit';
import { bench, monitor } from './space-shanghai-bund-taiwan-hall-banking';

const partition = 11.422;
const head = deck + 2.173;
const header = 6.997;
const cell = 3.291;
const office = 26.938;

// The restored booths have reeded panels, a black square grid beside
// the swing door and a clear light above. Retain the continuous view
// from every doorway to the open stone screen across the passage.
function partitionPanel(k: Hall, f: Face, a: number, b: number, lattice = false) {
  const { m, sheet, panel } = k;
  const x = (a+b)/2, w = b-a, h = head-deck-.118;
  const y = head - h/2;
  for (const s of both) panel(f,x+s*(w/2-.02),(head+deck)/2,0,.04,head-deck,.057,m.ebony);
  panel(f,x,deck+.066,0,w-.065,.128,.051,m.rim);
  panel(f,x,head,0,w-.058,.039,.057,m.ebony);
  if (!lattice) {
    sheet(f,x,y,0,w-.05,h,m.privacy);
  } else {
    sheet(f,x,y,0,w-.044,h,m.clear);
    for (let i=1;i<4;i++) panel(f,a+w*i/4,y,0,.009,h,.011,m.rim);
    for (let i=1;i<28;i++) panel(f,x,deck+.124+i*h/28,0,w-.064,.009,.016,m.ebony);
  }
}

function chair(k: Hall, f: Face, x: number, z: number, swivel: boolean) {
  const { m, panel, bar, parts } = k;
  const y=deck+.445;
  panel(f,x,y,z,.514,.102,.451,m.hide);
  if (swivel) {
    bar(f(x,deck+.096,z),f(x,y,z),.068,m.steel,8);
    for (let j=0;j<5;j++) {
      const dx = .278*Math.cos(tau*j/5), dz = .278*Math.sin(tau*j/5);
      bar(f(x,deck+.128,z),f(x+dx,deck+.063,z+dz),.04,m.rim);
      panel(f,x+dx,deck+.038,z+dz,.054,.078,.04,m.ebony);
    }
  } else {
    for (const a of both) for (const b of both)
      bar(f(x+a*.235,deck,z+b*.198), f(x+a*.179,y,z+b*.142),.041,m.walnut);
  }
  // Curved backrest returns into the armrests.
  const edge = (t:number, r:number, h:number) =>
    f(x+Math.sin(t)*r,y+h,z-Math.cos(t)*.211-.138*(r-.219));
  for (let j=0;j<10;j++) {
    const a=(j-5)*.322,b=a+.322;
    const height = (t:number) => .298+(swivel ? .244 : .126)*Math.cos(t);
    const side=parts(m.hide), rim=parts(m.ebony);
    side.quad(edge(a,.285,.01),edge(a,.285,height(a)),edge(b,.285,height(b)),edge(b,.285,.01));
    side.quad(edge(a,.246,.038),edge(b,.246,.038),edge(b,.246,height(b)),edge(a,.246,height(a)));
    rim.quad(edge(a,.285,height(a)),edge(a,.246,height(a)),edge(b,.246,height(b)),edge(b,.285,height(b)));
  }
  for (const s of both) {
    panel(f,x+s*.264,y+.197,z+.037,.041,.238,.13,m.ebony);
    panel(f,x+s*.268,y+.314,z+.052,.069,.049,.338,m.hide);
  }
}

function consultancy(k: Hall, xmin: number, open: boolean) {
  const { m, panel, sheet, box, bar } = k;
  const f = at(xmin + cell, partition, Math.PI);
  const door = cell - 1.245;
  partitionPanel(k,f,0,door-.34);
  partitionPanel(k,f,door-.34,door,true);
  partitionPanel(k,f,door+1.048,cell);
  const leaf = open ? turn(f,door+1.022,0,Math.PI/2) : turn(f,door,0);
  partitionPanel(k,leaf,open ? -.989 : 0,open ? 0 : 1.019);
  const latch = open ? -.876 : .132;
  for (const s of both) {
    panel(leaf,latch,deck+1.044,s*.044,.035,.069,.095,m.steel);
    panel(leaf,latch+.07,deck+1.057,s*.079,.157,.024,.033,m.steel);
  }
  panel(f,cell/2,head+.028,0,cell,.047,.102,m.ebony);
  sheet(f,cell/2,(head+header)/2,0,cell,header-head,m.clear);
  for (const u of [.013,door-.021,door+1.049]) panel(f,u,(head+header)/2,0,.043,header-head,.063,m.rim);

  const x=xmin+2.037, z=12.751;
  const edge=.893;
  const face = at(x,z,0);
  box(x,deck+.724,z,1.798,.055,.822,m.walnut);
  // Marble writing top with clipped corners to match the partition returns.
  const outline = [[-edge+.047,-.418],[edge-.047,-.418],[edge,-.371],[edge,.371],
    [edge-.047,.418],[-edge+.047,.418],[-edge,.371],[-edge,-.371]];
  k.g.extrude({points:outline.map(([u,v])=>[x+u,z+v])},deck+.748,.048,m.marble);
  for (const s of both) box(x+s*.798,deck+.36,z,.119,.696,.746,m.walnut);
  box(x+.546,deck+.399,z,.387,.639,.619,m.walnut);
  for (let j=0;j<3;j++) {
    panel(face,.544,deck+.19+.188*j,.319,.356,.17,.026,m.ebony);
    panel(face,.544,deck+.23+.188*j,.342,.144,.019,.041,m.steel);
  }
  monitor(k,face,.121,deck+.796,-.092);
  const xf=-.519;
  panel(face,xf,deck+.822,.082,.224,.063,.256,m.ebony);
  for (let i=0;i<4;i++) for(let j=0;j<3;j++)
    panel(face,xf+.004+j*.029,deck+.863,.066+i*.029,.022,.016,.016,m.steel);
  bar(face(xf-.067,deck+.897,-.021),face(xf-.067,deck+.897,.187),.042,m.ebony,6);
  for (const s of both) panel(face,xf-.067,deck+.879,.087+s*.089,.067,.064,.069,m.hide);
  for (const s of both) chair(k,face,.361*s,-.767,false);
  chair(k,turn(face,0,0,Math.PI),-.064,-.766,true);
}

function plant(k: Hall, x:number, z:number, y:number) {
  const { m, spin, parts }=k;
  spin(x,y,z,[[.114,0],[.163,.231],[.168,.255],[.129,.263],[.024,.232]],m.nero,9);
  for(let i=0;i<13;i++) {
    const t=i*2.399, h=.187+.167*(.56+.44*Math.cos(t*2.184)), r=.131+.149*(1-h);
    const f=at(x,z,t);
    const base = f(0,y+.226,.031), tip = f(.011,y+.224+h,r);
    const mid = f(-.003,y+.239+h*.731,r*.494);
    for (const s of both) {
      const edge=f(s*.047,y+.218+h*.638,r*.515);
      parts(m.leaf).triangle(base,edge,mid);
      parts(m.leaf).triangle(edge,tip,mid);
    }
  }
}

function reception(k: Hall) {
  const { m, panel, sheet, disc }=k;
  const f=at(35.398,12.822,Math.PI);
  panel(f,0,deck+.516,.427,2.639,1.033,.655,m.nero);
  panel(f,0,deck+1.031,.431,2.702,.091,.712,m.verde);
  panel(f,0,deck+.067,.765,2.596,.123,.028,m.rim);
  panel(f,0,deck+.924,.76,2.591,.025,.016,m.gold);
  panel(f,-.211,deck+1.059,.761,.516,.019,.149,m.nero);
  const back=at(35.42,13.699,Math.PI);
  panel(back,-.987,deck+1.306,0,1.318,2.612,.157,m.walnut);
  panel(back,-1.014,deck+1.478,.142,1.066,.796,.132,m.ebony);
  sheet(back,-1.014,deck+1.478,.213,1.014,.752,m.screen);
  panel(back,.769,deck+.538,0,2.082,1.076,.122,m.marble);
  panel(back,.769,deck+1.724,0,2.087,1.288,.09,m.frost);
  for(const s of both) panel(back,.769+s*1.057,deck+1.723,.01,.041,1.356,.115,m.ebony);
  panel(back,.769,deck+2.385,.01,2.139,.047,.12,m.ebony);
  // Perforated sun motif, visible behind the podium in the west waiting area.
  for(let i=0;i<8;i++) for(let j=0;j<5;j++) {
    const a=tau*i/8, r=.197+j*.042;
    disc(back, .636+r*Math.cos(a), deck+1.778+r*Math.sin(a),.049,.012,m.ebony,6);
  }
  for(let i=0;i<22;i++) disc(back,.636+.169*Math.cos(tau*i/22),
    deck+1.778+.169*Math.sin(tau*i/22),.05,.012,m.ebony,6);
  plant(k,36.988,10.784,deck);
}

export function offices(k: Hall) {
  const { panel, m } = k;
  for (let i=0;i<3;i++) {
    const side=at(office+i*cell, partition,-Math.PI/2);
    partitionPanel(k,side,-2.536,0);
    panel(side,-1.274,(header+head)/2,0,2.553,header-head,.036,m.privacy);
  }
  consultancy(k,office,true);
  consultancy(k,office+cell,false);
  reception(k);
  // The east end is only documented as an active banking area. Keep its
  // private rooms screened, leaving the public gallery and waiting bay open.
  const f=at(16.248,partition,Math.PI);
  for (let j=0;j<4;j++) {
    const w=3.456;
    partitionPanel(k,f,j*w,(j+1)*w);
    panel(f,(j+.5)*w,(header+head)/2,0,w-.041,header-head,.044,m.privacy);
  }
  partitionPanel(k,at(16.248,partition,-Math.PI/2),-1.529,0);
  bench(k,at(18.964,12.475,Math.PI),0,deck,0,3,2.427);
  for (const x of [17.028,21.026]) {
    k.box(x,deck+.167,12.32,.551,.334,.529,m.walnut);
    k.box(x,deck+.352,12.32,.593,.046,.572,m.marble);
    plant(k,x,12.32,deck+.375);
  }
  for (const x of [6.0,15.61,20.983]) plant(k,x,gallery+.452,deck);
  k.box(end-.101,deck+1.19,12.43,.171,2.404,1.492,m.walnut);
}
