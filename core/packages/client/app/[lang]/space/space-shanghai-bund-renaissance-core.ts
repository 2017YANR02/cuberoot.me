import { localFace, type Plan } from './space-shanghai-block';
import { glassStair, level, lobby, lounge, pi, pool, rectangle, room, signs, east, spaOpening,
  stairOpening, terrace, waterOpening, west, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { print } from './space-shanghai-bund-renaissance-signs';

const stops = [1,4,17,19,21];
const head = -.18, foot = -3.65;
const shell:Plan = [[-23.85,-14.31],[24.39,-14.31],[24.39,-14.01],[25.45,-14.01],
  [25.45,14.15],[4.83,14.15],[4.83,12.64],[-23.85,12.64]];

// The back-of-house stair is an inferred connection for walking. All its
// landings and doors meet real cuts, including the shortened upper slab.
function stair(k:Hotel) {
  const {m,span,part,box}=k;
  span(m.wall,-15.157,-15,-.16,pool+3.14,-5.64,1.78);
  span(m.wall,-15,-11.07,-.15,pool+3.139,-5.641,-5.5);
  span(m.wall,-15,-11.032,-.15,pool+3.135,1.65,1.782);
  span(m.wall,-11.15,-11.015,-.139,pool+3.12,-5.5,-.018);
  span(m.wall,-11.15,-11.004,-.138,pool+3.137,1.487,1.65);
  span(m.wall,-13.143,-13.008,-.12,pool+1.128,foot,head);
  span(m.wall,-15,-11.15,pool+3.103,pool+3.295,-5.5,1.65);
  function run(low:number,high:number,returning:boolean,steps:number) {
    const a=returning?-13.008:-13.143, b=returning?-11.15:-15;
    const z0=returning?foot:head, z1=returning?head:foot;
    for (let i=0;i<steps;i++) {
      const z=z0+(z1-z0)*i/steps,t=z0+(z1-z0)*(i+1)/steps;
      const bottom=low+(high-low)*i/steps,y=low+(high-low)*(i+1)/steps;
      m.wall.quad([a,bottom,z],[a,y,z],[b,y,z],[b,bottom,z]);
      m.paving.quad([a,y,z],[a,y,t],[b,y,t],[b,y,z]);
      const q=z+.038*Math.sign(z1-z0);
      m.bronze.quad([a,y+.002,z],[a,y+.002,q],[b,y+.002,q],[b,y+.002,z]);
    }
    m.wall.quad([a,low-.075,z0],[b,low-.075,z0],[b,high-.075,z1],[a,high-.075,z1]);
    for (const offset of [.064,.946]) {
      const x=a+(b-a)*offset;
      m.steel.strut([x,low+1.036,z0],[x,high+1.036,z1],.062,6);
      for (const t of [.139,.817]) {
        const h=low+t*(high-low)+1.033,z=z0+(z1-z0)*t;
        m.bronze.strut([x,h,z],[offset<.5?a:b,h-.09,z],.038);
      }
    }
  }
  for (let floor=1;floor<=21;floor++) {
    const y=level(floor),stop=stops.includes(floor);
    const end=floor===21?pool+3.12:level(floor+1);
    span(m.marble,-15,-11.15,y-.174,y,head,1.65);
    span(m.wall,-11.15,-11.002,stop?y+2.42:y,end,-.018,1.487);
    if (stop) {
      for(const z of [.007,1.455]) box(m.bronze,-11.067,y+1.196,z,.209,2.394,.061);
      box(m.bronze,-11.068,y+2.392,.732,.208,.067,1.513);
      box(m.opal,-10.979,y+2.592,.739,.051,.238,.74);
      print(k,localFace(-10.93,.739,-pi/2),m.black,'STAIR',[0,y+2.588,.004],.443,.135);
    }
    part(m.wood,east,[.85,.773,.04],[-.729,y+1.481,-14.974]);
    // The number faces those completing the second flight, on the
    // landing wall rather than in the middle of the next upward flight.
    print(k,localFace(-14.95,.729,-pi/2),m.opal,floor===4?'L':String(floor),[0,y+1.482,.004],floor<10?.26:.438,.422);
    box(m.opal,-12.48,y+2.424,1.616,.983,.129,.053);
    if (floor===21) {
      box(m.steel,-14.057,y+.55,head-.049,1.889,1.1,.088);
      break;
    }
    const mid=(end+y)/2;
    span(m.marble,-15,-11.15,mid-.165,mid,-5.5,foot);
    box(m.opal,-13.06,mid+2.34,-5.458,.984,.155,.083);
    run(y,mid,false,floor<4?12:10);
    run(mid,end,true,floor<4?12:10);
  }
}

function lifts(k:Hotel,y:number) {
  const {m,box,part,pane}=k;
  const base=y===0||y===lobby;
  for(const s of signs) {
    const f=localFace(-5.04,2.49*s,s===1?pi:0);
    part(m.wood,f,[7.16,2.964,.992],[0,y+1.467,-.511]);
    if (!base&&s===-1) {
      for(let j=0;j<13;j++) {
        const x=(j-6)*.48;
        pane(j%3===0?m.gold:m.oak,f,x-.029,x+.029,y+.118,y+2.91,.004);
      }
      part(m.black,f,[4.333,.516,.043],[0,y+1.571,.027]);
      for (let j=0;j<12;j++) {
        const x=(j-5.5)*.339,r=.073+(j%4)*.042;
        const ring=Array.from({length:14},(_,n)=>f(x+r*Math.cos(n*pi/7),y+1.573+r*Math.sin(n*pi/7),.071));
        m.gold.chain(ring,.019,4,true);
      }
      continue;
    }
    for (const x of [-2.344,0,2.344]) {
      part(m.bronze,f,[1.657,2.39,.076],[x,y+1.195,.023]);
      for (const d of signs) {
        part(m.steel,f,[.637,2.18,.026],[x+d*.327,y+1.09,.074]);
        part(m.gold,f,[.049,2.317,.117],[x+d*.726,y+1.158,.096]);
      }
      part(m.gold,f,[1.505,.066,.119],[x,y+2.289,.094]);
      pane(m.black,f,x-.228,x+.228,y+2.437,y+2.706,.037);
      const floor=y===0?'1':y===lobby?'L':y===room?'19':y===pool?'21':'17';
      print(k,f,m.opal,floor,[x,y+2.568,.042],floor.length===1?.076:.146,.134);
      part(m.bronze,f,[.111,.49,.067],[x+.962,y+1.14,.011]);
      for(const t of [1.072,1.196]) pane(m.opal,f,x+.941,x+.984,y+t-.021,y+t+.021,.05);
    }
  }
  box(m.wall,-5.05,y+3.017,0,7.216,.153,7.068);
  for (const s of signs) {
    box(m.glow,-5.038,y+2.929,s*2.159,6.91,.044,.113);
    box(m.wood,-5.04,y+2.878,s*2.028,6.932,.146,.116);
  }
  // Six doors at ground and L, with three continuing to guest levels.
  for(const x of [-7.44,-5.04,-2.64]) k.downlight(x,y+2.938,0,.101);
}

export function core(k:Hotel) {
  const {m,slab,box,span}=k;
  slab(m.marble,rectangle(-16.6,4.5,-5.88,14.52),0,.213,[stairOpening]);
  slab(m.marble,shell,lobby,.249,[stairOpening]);
  slab(m.wood,shell,lounge,.226,[stairOpening]);
  slab(m.blue,shell,room,.24,[stairOpening]);
  slab(m.marble,[[-23.85,-14.38],[25.45,-14.38],[25.45,14.78],[4.7,14.78],[4.7,13.12],[-23.85,13.12]],
    pool,.273,[stairOpening,waterOpening,spaOpening]);
  slab(m.paving,[[-23.9,-14.4],[25.65,-14.4],[25.65,14.84],[4.61,14.84],[4.61,13.18],[-23.9,13.18]],
    terrace,.241,[glassStair]);
  stair(k);
  for (const y of [0,lobby,lounge,room,pool]) {
    lifts(k,y);
    // Close the parts of the core which are outside the visitable floors.
    const ceiling = y===0?3.862:y===pool?3.35:2.97;
    span(m.wall,-11.025,-8.612,y,y+ceiling,-3.556,-3.423);
    box(m.wall,-9.81,y+ceiling+.061,-.19,2.436,.132,6.739);
    if (y!==0) span(m.wall,-11.076,-8.615,y,y+ceiling,2.935,3.123);
    if (y!==0) span(m.wall,-11.019,-10.849,y,y+ceiling,1.786,3.097);
  }
  // The stair and the lift banks are aligned on all stops.
  box(m.wall,-11.038,1.918,6.696,.131,3.842,9.832);
  box(m.wall,-11.02,1.93,12.739,.181,3.886,2.26);
  print(k,west,m.gold,'L',[10.37,1.76,11.114],.4,.52);
}
