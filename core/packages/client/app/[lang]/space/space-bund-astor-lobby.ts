import labels from './space-shanghai-inscriptions.json';
import { type Face, type Point } from './space-shanghai-block';
import { chandelier, sconces } from './space-bund-astor-crystal';
import { centre, doorX, lobby, lobbyY, pair, peacockY, seq, shift, type MuseumKit } from './space-bund-astor-kit';

const west=25.52,east=53.56,first=-.82,last=-13.344,ceiling=5.548;
const [entrance]=centre;
const aisle=-8.1;

// Central corridor and cross-arches. The green spandrels extend to the
// cornice, while the wood panelling stops at the springing of each arch.
function arch(k:MuseumKit,f:Face,w:number) {
  const {m,box,section}=k;
  const half=w/2, span=half-.345, top=2.831, rise=1.924;
  const curve=(extra:number):Point[]=>seq(19).map(i=>{
    const a=Math.PI*(i/18-.5);
    return [Math.sin(a)*(span+extra),top+Math.cos(a)*(rise+extra)];
  });
  section(f,[...curve(0),[half,top],[half,ceiling],[-half,ceiling],[-half,top]],-.254,.508,m.green);
  const trim:Point[]=[...curve(-.043),...curve(.167).reverse()];
  section(f,trim,-.33,.66,m.ivory);
  for(const s of pair) {
    section(f,[...curve(.045),...curve(.078).reverse()],s*.344-.029,.058,m.cool);
    box(f,0,5.052,.274*s,w,.062,.068,m.ivory);
    box(f,0,5.159,.298*s,w,.101,.159,m.ivory);
    box(f,0,5.317,.321*s,w,.03,.203,m.bronze);
    box(f,0,5.461,.356*s,w,.157,.275,m.ivory);
    const count=Math.ceil(w/.287);
    for(const i of seq(count))box(f,(i+.5)*w/count-half,5.262,.296*s,.11,.117,.126,m.gilt);
  }
}

function pilaster(k:MuseumKit,f:Face) {
  const {m,box}=k;
  box(f,0,1.353,0,.599,2.706,.614,m.wood,1,5);
  for(const [y,h,w,mat] of [
    [.096,.192,.728,m.dark],[.237,.093,.686,m.oak],
    [2.335,.042,.647,m.oak],[2.423,.114,.677,m.dark],[2.517,.099,.722,m.wood],
    [2.648,.171,.794,m.wood],[2.766,.075,.853,m.dark],[2.826,.045,.702,m.ivory],
  ] as const)box(f,0,y,0,w,h,w,mat);
  for(const a of [0,1,2,3]) {
    const front=shift(f,0,0,0,a*Math.PI/2);
    for(const s of pair) {
      box(front,s*.215,1.267,.307,.056,2.097,.035,m.oak);
      box(front,0,1.285+s*.881,.308,.428,.047,.041,m.oak);
    }
    for(const i of seq(5))box(front,(i-2)*.123,2.656,.399,.066,.16,.025,m.dark);
  }
}

function panelling(k:MuseumKit,f:Face,w:number) {
  const {m,box}=k;
  const n=Math.ceil(w/1.177);
  box(f,0,2.78,0,w,5.56,.216,m.green,n,6);
  box(f,0,1.306,.125,w,2.612,.097,m.wood,n,3);
  for(const [y,h,d,mat] of [
    [.097,.19,.234,m.dark],[.208,.056,.211,m.oak],
    [.792,.092,.219,m.wood],[2.32,.046,.2,m.oak],[2.423,.131,.212,m.dark],
    [2.566,.118,.244,m.wood],[2.659,.074,.22,m.dark],[2.758,.126,.186,m.ivory],
    [4.981,.123,.186,m.ivory],[5.103,.046,.206,m.bronze],[5.161,.059,.267,m.ivory],
    [5.338,.208,.387,m.ivory],
  ] as const)box(f,0,y,d-.052,w,h,.104,mat);
  for(const i of seq(n)) {
    const u=w*((i+.5)/n-.5),width=w/n;
    box(f,u,1.541,.184,width-.182,1.246,.031,m.dark);
    box(f,u,1.541,.21,width-.241,1.168,.036,m.wood);
    box(f,u,.465,.18,width-.184,.364,.047,m.oak);
    box(f,u,.465,.206,width-.238,.322,.023,m.wood);
    box(f,u,3.867,.108,width-.155,1.962,.063,m.ivory);
    box(f,u,3.867,.146,width-.226,1.891,.036,m.green);
  }
}

function fanlight(k:MuseumKit,f:Face,y:number,w:number,h:number) {
  const {m,g,section}=k;
  const curve=(r:number):Point[]=>seq(25).map(i=>{
    const a=Math.PI*(i/24-.5);
    return [(w+r)*Math.sin(a),y+(h+r)*Math.cos(a)];
  });
  section(f,curve(0),.244,.043,m.opal);
  section(f,[...curve(0),...curve(.091).reverse()],.259,.102,m.dark);
  section(f,[...curve(.105),...curve(.191).reverse()],.264,.126,m.ivory);
  for(const i of seq(7)) {
    const a=(i-3)*Math.PI/8;
    g.beam(f(.39*a,y,.326),f(w*Math.sin(a),y+h*Math.cos(a),.326),.057,m.wood,.076);
  }
  k.box(f,0,y,.308,2*w+.201,.118,.166,m.dark);
}

// Raised doorway. All four real treads meet the floor of the museum,
// with an uninterrupted landing through the depth of the wall.
function threshold(k:MuseumKit) {
  const {box,m,text,cyl}=k;
  const f=lobby(entrance,last), height=peacockY-lobbyY;
  const tread=.37, start=1.596;
  for(const i of seq(4)) {
    const h=(i+1)*height*.25, d=start-tread*i;
    box(f,0,h*.5,d-tread*.5,4.445,h,tread,m.marble,9);
    box(f,0,h-.021,d-.024,4.46,.04,.098,m.ivory);
    box(f,0,h-.013,d-.086,4.376,.021,.029,m.bronze);
  }
  box(f,0,height/2,-.64,4.45,height,1.535,m.marble,8);
  box(f,0,3.816,-.765,3.231,.134,1.79,m.ivory);
  box(f,0,4.624,0,3.163,1.85,.224,m.green);
  for(const s of pair) {
    box(f,s*1.546,1.916,-.714,.184,3.818,1.72,m.dark);
    box(f,s*1.494,2.197,.278,.189,3.112,.178,m.wood);
    box(f,s*1.479,2.213,.396,.036,3.057,.061,m.bronze);
    box(f,s*2.383,.398,.885,.312,.796,1.969,m.dark);
    box(f,s*2.383,.808,.882,.354,.083,2.025,m.wood);
    const leaf=shift(f,s*1.377,0,-.484,s*Math.PI/2);
    for(const e of pair) {
      box(leaf,e*.703,2.184,0,.076,3.022,.105,m.wood);
      box(leaf,e*.067,2.172,0,.039,2.859,.078,m.wood);
    }
    for(const y of [.733,1.346,2.17,2.961,3.621])box(leaf,0,y,0,1.417,.08,.116,m.dark);
    box(leaf,0,1.012,0,1.382,.472,.051,m.wood);
    cyl(leaf,-s*.537,1.896,.117,.021,.548,m.gilt,.021,8);
  }
  fanlight(k,f,3.691,1.609,.854);
  box(f,0,3.695,.434,.996,.369,.081,m.dark);
  box(f,0,3.695,.479,.907,.307,.034,m.bronze);
  box(f,0,3.695,.503,.869,.273,.021,m.wood);
  text(f,labels.astorPeacock,0,3.698,.522,.727,.181,m.gilt);
  k.spark(f(0,3.737,.941),.376);
  k.spark(f(0,1.814,1.553),.376);
}

export function museumLobby(k:MuseumKit) {
  const {m,box,deck,spark}=k;
  const x=(east+west)/2,z=(first+last)/2,w=east-west,d=first-last;
  const f=lobby(x,z);
  const opening=(plane:Face,span:number,left:number,right:number,head:number)=>{
    panelling(k,shift(plane,-(left+span)/2,0,0),left-span);
    panelling(k,shift(plane,(right+span)/2,0,0),right-span);
    if (head) {
      box(plane,0,(head+ceiling)/2,0,2*span,ceiling-head,.218,m.green);
      fanlight(k,plane,head,span,.713);
      for(const side of pair)box(plane,side*span,head/2+.02,.178,.204,head,.221,m.wood);
    }
  };
  deck(f,0,0,0,w,d,m.floor,.356);
  deck(lobby(doorX,-.403),0,.004,0,2.137,.843,m.marble);
  deck(lobby(x,aisle),0,.013,0,w-1.022,4.206,m.rug,.334);
  box(f,0,ceiling+.131,0,w,.262,d,m.ivory,29,1,13);
  panelling(k,lobby(west,z,-Math.PI/2),d);
  panelling(k,lobby(east,z,Math.PI/2),d);
  opening(lobby(doorX,first,Math.PI),1.064,east-doorX,doorX-west,2.914);
  opening(lobby(entrance,last),1.575,entrance-west,east-entrance,0);
  const row=[west,doorX-2.93,doorX+2.93,39.669,entrance-2.93,entrance+2.93,east];
  for(const s of pair) {
    const z=aisle+s*3.183;
    for(const [i,x] of row.entries()) {
      if(i>0)arch(k,lobby((row[i-1]+x)*.5,z),x-row[i-1]);
      if(i>0 && i<row.length-1)pilaster(k,lobby(x,z));
    }
  }
  for(const x of row.slice(1,-1))arch(k,lobby(x,aisle,Math.PI/2),6.366);
  for(const x of [doorX,entrance]) {
    const at=lobby(x,aisle);
    chandelier(k,at,ceiling,3.241,.702,true);
    for(const s of pair) {
      box(at,0,5.504,s*1.796,3.561,.089,.066,m.ivory);
      box(at,s*1.793,5.504,0,.066,.089,3.647,m.ivory);
    }
    for(const [r,h,mat] of [[.767,.131,m.ivory],[.516,.089,m.cool],[.468,.057,m.ivory]] as const)
      k.cyl(at,0,5.542-h*.61,0,r,h,mat,r*.91,26);
  }
  for(const x of [doorX-2.93,doorX+2.93,39.669,entrance-2.93,entrance+2.93]) {
    for(const s of pair)sconces(k,
      shift(lobby(x,aisle+s*3.183,s===-1?0:Math.PI),0,1.923,.341),false);
  }
  for(const x of [doorX,entrance,37.714,41.851]) {
    const f=lobby(x,x===doorX?-2.543:x===entrance?-12.132:aisle);
    k.cyl(f,0,5.126,0,.015,.88,m.steel);
    k.cyl(f,0,4.689,0,.331,.118,m.bronze,.149);
    k.bead(f(0,4.588),.27,.133,m.light,12);
    spark(f(0,4.387),.683);
  }
  threshold(k);
}
