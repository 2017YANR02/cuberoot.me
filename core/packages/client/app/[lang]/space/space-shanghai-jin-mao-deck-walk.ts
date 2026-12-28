import { planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { edge, entrance, gates, offset, stoneTop, tau, tread, walk, type Deck,
  type Gate } from './space-shanghai-jin-mao-deck-kit';
import type { Vec3 } from './space-state';

function boarding(k: Deck, gate: Gate) {
  const { m, box, rod, slab, members } = k;
  const f = entrance(gate), { end, dir, edge: i, cell } = gate;
  const high = edge(i, 3.26).at;
  // The opening follows the original taper right up to the transom.
  // Its fixed sidelight stays inside the adjacent fins.
  for (const j of [cell,cell+1]) {
    rod(m.chrome, edge(i,tread).at(j,tread,.114),high(j,3.26,.114),.13);
  }
  rod(m.steel,high(cell,3.26,.083),high(cell+1,3.26,.083),.188,4,.184);
  box(m.slate,f,[-1.167*dir,1.772,.128],[1.081,2.519,.073]);
  box(m.shadow,f,[-1.164*dir,1.817,.184],[.919,2.143,.057]);
  box(m.pane,f,[-1.164*dir,1.821,.237],[.854,2.052,.025]);
  for (const h of [.664,2.994]) box(m.chrome,f,[-1.164*dir,h,.236],[1.09,.059,.044]);
  rod(m.chrome,f(-.782*dir,1.36,.335),f(-.782*dir,1.895,.335),.059,8);
  for (const h of [1.412,1.843]) rod(m.chrome,f(-.782*dir,h,.235),f(-.782*dir,h,.34),.046);
  // Three equal rises under 16 cm, with the last tread meeting the first
  // mitred glass panel. Keep both original rail end posts unobstructed.
  const pitch = .356, rise = (tread - stoneTop) / 3, front = 1.965;
  for (let j=0;j<2;j++) {
    const h=(j+1)*rise, z=front+(1.5-j)*pitch;
    box(m.basalt,f,[0,stoneTop+h/2,z],[1.272,h,pitch]);
    for(const dz of [.098,.138])box(m.steel,f,[0,stoneTop+h+.003,z+dz],[1.24,.007,.017]);
    box(m.amber,f,[0,stoneTop+h-.047,z+.179],[1.084,.025,.01]);
  }
  const at = (x: number, z: number) => planPoint(f, dir*x,z);
  const outline: Plan = [
    at(-.636,front),at(.636,front),at(.636,.642),at(.479,.436),at(.471,-.579),
    walk.inside[end+2*dir] as Point,walk.inside[end+dir] as Point,walk.inside[end] as Point,
    at(-.493,-.834),at(-.49,.475),at(-.636,.701),
  ];
  slab(m.steel,outline,tread,.132);
  box(m.slate,f,[0,(stoneTop+tread-.116)/2,1.321],[1.229,tread-stoneTop-.117,1.281]);
  for(let j=0;j<11;j++) box(m.belt,f,[0,tread+.003,1.873-j*.161],[.824,.007,.02]);
  rod(m.steel,f(0,tread-.092,-.399),f(.229*dir,tread-.167,-1.711),.225,4,.142);
  for (const s of [-1,1]) {
    const x=.592*s;
    for (const z of [.715,1.887,2.569]) {
      const y=z<front?tread:stoneTop+rise;
      rod(m.steel,f(x,y-.068,z),f(x,y+.891,z),.068,6);
    }
    rod(m.chrome,f(x,1.39,.661),f(x,1.39,1.915),.066,8);
    rod(m.chrome,f(x,1.39,1.915),f(x,1.072,2.644),.066,8);
    members(m.pane).quad(f(x,.593,.72),f(x,1.307,.72),f(x,1.307,1.887),f(x,.593,1.887));
    members(m.pane).quad(f(x,.592,1.9),f(x,1.308,1.9),f(x,.978,2.57),f(x,.287,2.57));
    box(m.slate,f,[.717*s,1.591,.792],[.168,3.135,.228]);
    box(m.chrome,f,[.717*s,1.597,.914],[.044,3.092,.024]);
  }
  // Project the sign forward of the suspension point, so the overhead
  // guide no longer hides the lettering from the queue.
  for (const s of [-1,1]) {
    rod(m.slate,f(s*.717,3.119,.799),f(s*.717,3.457,2.275),.091);
    rod(m.chrome,f(s*.608,3.703,2.253),f(s*.608,4.097,2.253),.048,6);
  }
  box(m.slate,f,[0,3.477,2.296],[1.612,.617,.221]);
  box(m.shadow,f,[0,3.463,2.412],[1.548,.491,.036]);
  k.label(f,'SKYWALK',[0,3.458,2.438],1.336,.162,m.white);
  const entryLine = f(.025*dir,3.12,-1.475);
  const junction = walk.wire[end+dir] as Vec3;
  rod(m.shadow, junction,entryLine,.085,8);
  rod(m.shadow,entryLine, f(.025*dir,3.12,2.06),.085,8);
  rod(m.steel,f(.025*dir,3.12,2.013),f(.025*dir,4.094,2.013),.069,6);
  // The trolley is parked alongside the opening, with its two tethers
  // clipped to the return fitting, clear of the central boarding route.
  const [u,v]=walk.inside[end+dir];
  const second:Vec3=[junction[0]+.287*(u-junction[0]),junction[1]+.026,junction[2]+.287*(v-junction[2])];
  rod(m.steel,second,f(-.154*dir,3.146,-1.475),.068);
  rod(m.steel,f(-.154*dir,3.146,-1.475),f(-.154*dir,3.146,2.019),.068);
  rod(m.steel,f(-.189*dir,3.145,2.012),f(.03*dir,3.145,2.012),.064);
  box(m.shadow,f,[-.064*dir,3.034,.339],[.311,.093,.289]);
  for(const s of [-1,1]) {
    const z=.341+s*.098;
    rod(m.chrome,f(-.195*dir,3.052,z),f(.061*dir,3.052,z),.114,8);
    rod(m.chrome,f(-.111*dir,2.98,z),f(-.111*dir,2.867,z),.029,6);
    members(m.web).chain([f(-.111*dir,2.879,z),f(-.481*dir,2.514,z),
      f(-.679*dir,1.988,z),f(-.734*dir,1.769,z)],.031,6);
    const link=Array.from({length:10},(_,j)=>f((-.756+.043*Math.sin(j*tau/10))*dir,1.71+.08*Math.cos(j*tau/10),z));
    members(m.chrome).chain(link,.017,5,true);
  }
  rod(m.steel,f(-.749*dir,1.697,.209),f(-.749*dir,1.697,.485),.029,6);
  // A waist-high retraction post to either side of the indoor queuing area.
  for(const s of [-1,1]){
    const x=.974*s;
    for(const z of [2.825,4.437]){
      k.cylinder(m.slate,f,[x,.061,z],.166,.142,.061,12);
      k.cylinder(m.chrome,f,[x,.518,z],.031,.031,.892,10);
      k.cylinder(m.belt,f,[x,.978,z],.054,.054,.108,10);
    }
    box(m.vermilion,f,[x,.977,3.631],[.019,.065,1.552]);
  }
}

function suspension(k: Deck) {
  const { m, rod, members } = k;
  const line = walk.wire as Vec3[];
  // Keep the old centre guide. Build up its carrier section with twin
  // running flanges and a second independent, inboard track.
  const follow = (j: number, d: number, h: number): Vec3 => {
    const [x,y,z]=line[j], [u,v]=walk.inside[j];
    return [x+(u-x)*d,y+h,z+(v-z)*d];
  };
  for (const [y,d,w,h] of [[.081,0,.056,.105],[.133,0,.164,.027],
    [.066,.287,.042,.127],[.014,.287,.079,.034]]) {
    members(m.steel).chain(line.map((_,j)=>follow(j,d,y)),w,4,false,h);
  }
  const anchors: Vec3[] = [];
  for (const i of [33,37,41,42,46,47,51,55]) {
    const { at,cells } = edge(i,3.382);
    for(let j=0; j<=cells;j++) anchors.push(at(j,3.382,-.253));
  }
  // Cantilevers terminate on actual tower fins and carry the upper rail.
  for (let j=0; j<line.length;j+=2) {
    const b=follow(j,0,.194);
    const distance=([x,,z]:Vec3)=>Math.hypot(x-b[0],z-b[2]);
    const a=anchors.reduce((u,v)=>distance(u)<distance(v)?u:v);
    const c:Vec3=[a[0],a[1]+.522,a[2]];
    rod(m.slate,a,c,.163,4,.174);
    rod(m.steel,a,b,.128,4,.147);
    rod(m.chrome,c,b,.064,6);
    rod(m.slate,follow(j,-.101,.175),follow(j,.386,.175),.155,4,.09);
    rod(m.steel,follow(j,.297,.174),follow(j,.297,.089),.055);
    const [[x,h,z],[u,v,w]] = walk.brackets[j/2];
    // The original square tube is the upper chord of the cantilever.
    const end:Vec3=[u,v,w], root:Vec3=[x,h,z];
    const heel:Vec3=[x,h-.089,z];
    rod(m.slate,root,heel,.164);
    rod(m.slate,heel,[u,v-.074,w],.056,4,.105);
    rod(m.steel,end,[u,v-.094,w],.119);
    rod(m.steel, [u,v+.028,w], [u,walk.y[0],w], .068,6);
  }
}

function harness(k: Deck, f: Face) {
  const { m, box, rod } = k;
  rod(m.steel,f(0,2.115,.126),f(0,1.945,.108),.025,6);
  rod(m.steel,f(-.045,1.946,.111),f(.045,1.946,.111),.023);
  for (const s of [-1,1]) {
    const strap: Vec3[] = [
      f(.034*s,1.946,.111),f(.137*s,1.876,.123),f(.097*s,1.577,.186),
      f(.192*s,1.339,.193),f(.147*s,1.127,.187),f(.199*s,.918,.155),
      f(.058*s,.787,.172),f(.03*s,1.137,.23),
    ];
    k.members(m.web).chain(strap,.045,4,false,.027);
    box(m.shadow,f,[.11*s,1.598,.178],[.101,.098,.057]);
    box(m.steel,f,[.11*s,1.589,.212],[.068,.046,.015]);
    box(m.steel,f,[.148*s,1.13,.219],[.069,.061,.02]);
    box(m.belt,f,[.132*s,.874,.14],[.176,.099,.062]);
    const lanyard: Vec3[] = [f(.135*s,1.299,.242), f(.237*s,1.44,.249),
      f(.233*s,1.653,.242),f(.169*s,1.77,.235),f(.14*s,1.75,.24)];
    k.members(m.yellow).chain(lanyard,.022,6);
    const hook = Array.from({length:10},(_,j)=>f(.155*s+.036*Math.sin(j*tau/10),1.701+.065*Math.cos(j*tau/10),.252));
    k.members(m.chrome).chain(hook,.018,4,true);
  }
  box(m.belt,f,[0,1.212,.168],[.393,.149,.071]);
  box(m.web,f,[0,1.239,.218],[.405,.054,.025]);
  box(m.chrome,f,[0,1.232,.244],[.089,.076,.041]);
}

function prep(k: Deck, gate: Gate) {
  const { dir } = gate;
  const { m, box }=k;
  const f=offset(entrance(gate),-3.136*dir,3.899);
  // One bank of lockers for personal items, the return rail for webbing
  // on the opposite side. Everything remains inside the room-side sill.
  box(m.shadow,f,[0,1.14,-.328],[3.36,2.213,.642]);
  box(m.steel,f,[0,.151,.019],[3.363,.172,.08]);
  box(m.slate,f,[0,2.33,-.194],[3.443,.203,.995]);
  box(m.white,f,[0,2.225,.235],[3.293,.031,.066]);
  if (dir===1) {
    for(let j=0;j<8;j++)for(let t=0;t<4;t++) {
      const x=(j-3.5)*.416,h=.491+t*.483;
      box(t%2?m.slate:m.steel,f,[x,h,.037],[.399,.463,.072]);
      box(m.belt,f,[x+.134,h,.082],[.064,.112,.036]);
      box(m.chrome,f,[x+.134,h,.109],[.037,.068,.028]);
      box(m.cream,f,[x-.127,h+.146,.084],[.087,.045,.02]);
      for(const v of [-.042,0,.042])box(m.shadow,f,[x-.047+v,h-.146,.076],[.021,.052,.015]);
    }
  } else {
    k.rod(m.chrome,f(-1.62,2.122,.141),f(1.62,2.122,.141),.043,8);
    for (const x of [-1.6,1.6])k.rod(m.steel,f(x,2.119,-.024),f(x,2.119,.146),.049);
    for (let j=0;j<6;j++) harness(k,offset(f,(j-2.5)*.522,.018));
    box(m.chestnut,f,[0,.468,.351],[3.29,.081,.658]);
    for(const x of [-1.455,0,1.455])box(m.slate,f,[x,.239,.34],[.127,.423,.524]);
  }
}

export function skywalk(k: Deck) {
  suspension(k);
  for(const gate of gates){
    boarding(k,gate);
    prep(k,gate);
  }
}
