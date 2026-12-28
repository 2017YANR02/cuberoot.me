import { between, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { attic, box, course, eave, foot, mezzanine, moulding, pair, pane, reveal, run,
  type Edge, type House } from './space-shanghai-huangpu-street-kit';
import { condenser, rail } from './space-shanghai-huangpu-street-windows';

// The courtyard face of the south-east return points towards Daming Road.
// Its two ground-level openings are measured from the north jamb of that wall.
export const passage = 3.569, landing = 9.275, landingHalf = 1.108;
export const landingY = (foot+mezzanine)/2;
export const sillY = landingY+.095, headY = 4.824;

function stairWall(k: House, edge: Edge) {
  const {f,w}=edge, {m}=k;
  const panel=(x: number, end: number, y: number, top: number) => {
    pane(m.lime,f,x,end,y,top);
    pane(m.lime,f,end,x,y,top,-.231);
  };
  const l=passage-1.132, r=passage+1.132, a=landing-landingHalf, b=landing+landingHalf;
  panel(0,l,foot,6.605);
  panel(l,r,2.943,3.979);
  panel(l,r,5.792,6.605);
  panel(r,a,foot,6.605);
  panel(a,b,foot,sillY);
  panel(a,b,headY,6.605);
  panel(b,w,foot,6.605);
  reveal(m.stone,f,a,b,sillY,headY,-.231);
  reveal(m.stone,f,l,r,foot,2.943,-.231,0,false);
  reveal(m.stone,f,l,r,3.979,5.792,-.231);
  pane(m.clear,f,l,r,3.979,5.792,-.152);
  for (const x of [l+.042,passage,r-.042]) box(m.wood,f,x,4.884,-.117,.084,1.824,.152);
  for (const y of [4.016,5.292,5.75]) box(m.wood,f,passage,y,-.122,r-l,.079,.152);
  box(m.stone,f,passage,3.923,-.041,r-l+.24,.114,.461);
  for (const x of [l+.045,r-.045]) box(m.wood,f,x,1.585,-.141,.085,2.751,.215);
  box(m.wood,f,passage,2.915,-.133,r-l,.098,.239);
}

function row(k: House, edge: Edge, i: number, floor: number, y: number, top: number) {
  const {f,w}=edge, {m}=k;
  const metal=floor===5, finish=metal?m.zinc:m.lime;
  const count=w<2.65?0:Math.max(1,Math.round(w/(floor===0?4.5:3.651)));
  if (i===0 || i===7 || !count) {
    course(finish,edge,0,w,y,top);
    if (!metal && i===7 && floor>1)
      for (const x of [1.776,w-1.772]) {
        box(m.charcoal,f,x,y+1.834,.045,.731,.401,.104);
        for (const bar of run(4)) rail(m.zinc,f,x,y+1.694+bar*.092,.122,.68,.031,.036);
      }
    return;
  }
  const wide=floor===0 || floor===1;
  const sill=y+(floor===0 ? .742 : .821), head=top-(metal ? .562 : .619);
  const span=Math.min((wide?1.649:1.123),w/count-.971);
  for (const bay of run(count)) {
    const x=(bay+.5)*w/count, l=x-span/2, r=x+span/2;
    const width=w/count;
    pane(finish,f,x-width/2,l,y,top);
    pane(finish,f,r,x+width/2,y,top);
    pane(finish,f,l,r,y,sill);
    pane(finish,f,l,r,head,top);
    reveal(m.stone,f,l,r,sill,head,-.131);
    const n=bay+i*3+floor*13;
    pane(n%8===1?m.warm:n%4===3?m.blue:m.cool,f,l,r,sill,head,-.129);
    rail(m.iron,f,x,(head+sill)/2,-.058,.051,head-sill,.078);
    rail(m.iron,f,x,head-.503,-.048,span,.046,.07);
    box(m.sill,f,x,sill-.046,-.015,span+.141,.091,.311);
    if (wide) for (const side of pair)
      rail(m.iron,f,x+side*span*.25,(sill+head)/2,-.062,.039,head-sill,.07);
    if (width>3.05 && floor>0 && n%5===3) condenser(k,f,x+span/2+.459,sill+.507,true);
    if (floor>1 && n%5===2) {
      for (const s of pair) m.iron.strut(f(x+s*.72,head-.099,.014),f(x+s*.72,head-.099,.602),.024);
      m.iron.strut(f(x-.759,head-.099,.597),f(x+.759,head-.099,.597),.031);
    }
  }
}

function back(k: House, i: number) {
  const edge=k.edge(i), upper=k.edge(i,true), {m}=k;
  const levels=[foot,mezzanine,6.605,9.975,14.005,attic];
  if (i===8) stairWall(k,edge);
  for (let j=i===8?2:0;j<5;j++) row(k,edge,i,j,levels[j],levels[j+1]);
  for (const y of [6.605,9.975,14.005]) moulding(m.stone,edge,y-.101,y+.017,.088);
  moulding(m.charcoal,edge,attic-.148,attic,.221);
  m.zinc.quad(edge.f(0,attic,.221),edge.f(edge.w,attic,.221),
    upper.f(upper.w,attic+.156),upper.f(0,attic+.156));
  row(k,upper,i,5,attic,eave);
  moulding(m.silver,upper,eave-.086,eave,.256);
  if (i>=8 && edge.w>5.1) {
    const x=i===8 ? .274 : edge.w-.278;
    m.charcoal.strut(edge.f(x,foot,.157),edge.f(x,attic-.165,.157),.117,7);
    for (const y of [1.248,6.761,10.133,14.166,17.782])
      box(m.iron,edge.f,x,y,.099,.164,.059,.231);
  }
}

function roof(k: House) {
  const {m}=k, rim=k.inset(-.164);
  const ridge=(f: Face,u: number,d: number) => f(u,23.432,d);
  const west=ridge(k.daming.f,55.4,-5.6), mid=ridge(k.daming.f,39.21,-5.6);
  const turn=ridge(k.daming.f,.943,-5.6), south=ridge(k.east.f,5.8,-6);
  const at=(p: Point): Vec3=>[p[0],eave,p[1]];
  const cap=(a: Vec3,b: Vec3, diameter=.124) => m.silver.strut(a,b,diameter,6);
  // Hips meet a single turning ridge. The re-entrant corners of the light
  // well each drain in a valley, away from the two pitched street planes.
  const ridgeAt=(i: number) => {
    if (i<=k.index(4) || i===k.index(17)) return west;
    if (i<=k.index(6)) return turn;
    if (i<=k.index(10)) return south;
    if (i<=k.index(12)) return turn;
    return mid;
  };
  for (const [i,p] of rim.entries()) {
    const j=(i+1)%rim.length;
    const a=at(p), b=at(rim[j]), l=ridgeAt(i), r=ridgeAt(j);
    if (l===r) {
      m.roof.triangle(a,l,b);
    } else if (i===k.index(4)) {
      const deck=at(between(p,rim[j],(55.4-39.21)/(55.4-.943)));
      m.roof.quad(a,l,mid,deck);
      m.roof.quad(deck,mid,r,b);
    } else m.roof.quad(a,l,r,b);
    if (i<=k.index(2) || i>=k.index(4)) cap(a,l,.08);
  }
  cap(west,mid); cap(mid,turn); cap(turn,south);
}

export function shell(k: House) {
  // A continuous ground slab also supports the small court. No second solid
  // block sits behind the openings in the two occupied lower storeys.
  const perimeter=k.plan.slice(0,k.index(8)+1);
  k.g.extrude({points:perimeter},-.451,foot+.451,k.m.pave.material);
  k.g.extrude({points:k.inset(-.082)},6.393,.147,k.m.lime.material);
  for (const i of [0,7,8,9,10,11,12,13,14,15,16,17]) back(k,i);
  roof(k);
}
