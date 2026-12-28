import type { Face, Plan } from './space-shanghai-block';
import sections from './space-shanghai-jinmao-tiers.json';
import { offset, radial, stoneTop, tau, tilt, type Deck } from './space-shanghai-jin-mao-deck-kit';

function bench(k: Deck, f: Face) {
  const { m, box, rod } = k;
  // Narrow gaps between the boards catch the raking light at the windows.
  for (let j = -3; j <= 3; j++) {
    box(m.chestnut, f, [0, .463, j*.074], [2.631, .054, .066]);
    box(m.copper, f, [0, .454, j*.074+.032], [2.625, .023, .009]);
  }
  for (const s of [-1,1]) {
    const x = .944*s;
    box(m.steel,f,[x,.407,0],[.114,.072,.521]);
    for (const dir of [-1,1]) {
      rod(m.steel,f(x,.398,.136*dir),f(x+.063*s,.072,.209*dir),.082,6);
      k.cylinder(m.shadow,f,[x+.063*s,.063,.209*dir],.066,.062,.057,10);
    }
    rod(m.chrome,f(x,.142,-.195),f(x,.142,.195),.067,6);
  }
  rod(m.slate,f(-.944,.367,0),f(.944,.367,0),.076,4,.053);
}

// These are small die-cast souvenirs in a display case, not traffic.
function modelCar(k: Deck, f: Face, paint: typeof k.m.cream) {
  const { m, relief, cylinder, box } = k;
  relief(paint,f,[[-.164,.036],[-.161,.082],[-.101,.094],[-.047,.148],[.055,.148],
    [.119,.094],[.158,.081],[.161,.039],[.142,.027],[-.149,.027]],.115);
  for (const s of [-1,1]) {
    const glass = offset(f,0,s*.061);
    relief(m.blue,glass,[[-.092,.094],[-.04,.137],[-.009,.137],[-.009,.094]],.011);
    relief(m.blue,glass,[[.003,.094],[.003,.137],[.049,.137],[.102,.094]],.011);
    for(const x of [-.103,.103]){
      cylinder(m.belt,f,[x,.037,s*.05],.037,.037,.042,10,Math.PI/2);
      cylinder(m.chrome,f,[x,.037,s*.074],.019,.019,.008,8,Math.PI/2);
    }
    box(m.cream,f,[.157,.077,.042*s],[.011,.018,.022]);
    box(m.vermilion,f,[-.161,.067,.047*s],[.011,.015,.017]);
  }
}

// A small gilded desk model uses the elevations and setbacks of the host
// tower. Only the tapered section profiles are carried down to this scale.
function maquette(k: Deck, f: Face) {
  const { m, box, rod, members } = k;
  box(m.slate,f,[0,.053,0],[.551,.102,.523]);
  box(m.copper,f,[0,.113,0],[.518,.021,.488]);
  box(m.basalt,f,[0,.143,0],[.426,.044,.387]);
  const scale=1/416, head=(h:number)=>.164+h*scale;
  const perimeter=[0,5,6,13,14,19,20,27,28,33,34,41,42,47,48,55];
  const section=(ring:number[][],h:number) => perimeter.map(i=>f(ring[i][0]*scale,head(h),ring[i][1]*scale));
  const data=sections.tiers;
  box(m.copper,f,[0,head(6.21),0],[.186,.032,.184]);
  for(const item of data) {
    const a=section(item.base,item.y[0]), b=section(item.top,item.y[1]);
    for(let j=0;j<a.length;j++){
      const n=(j+1)%a.length;
      members(m.copper).quad(a[j],b[j],b[n],a[n]);
      if(j%4===0) rod(m.chrome,a[j],b[j],.008);
    }
    members(m.chrome).chain(b,.006,4,true,.004);
  }
  for(let j=0;j<4;j++){
    const size=.127-.023*j;
    box(m.copper,f,[0,head(350+8.3*j),0],[size,.021,size]);
  }
  k.cylinder(m.chrome,f,[0,head(395),0],.021,.006,51*scale,8);
}

function gifts(k: Deck) {
  const { m, pad, box, rod, members } = k;
  const f = radial(tilt-tau/8,13.026);
  const plan: Plan = [[-2.44,-.587],[2.44,-.587],[2.661,-.364],[2.661,.344],
    [2.484,.528],[2.274,.578],[-2.274,.578],[-2.484,.528],[-2.661,.344],[-2.661,-.364]];
  pad(m.basalt,f,plan,.208,.174);
  pad(m.chestnut,f,plan.map(([x,z])=>[x*.984,z*.964]),.669,.466);
  pad(m.copper,f,plan,.694,.031);
  box(m.chestnut,f,[0,1.068,-.428],[4.976,.767,.157]);
  for (const x of [-2.447,-.456,.456,2.447]) {
    box(m.steel,f,[x,1.042,.041],[.071,.706,.937]);
    box(m.white,f,[x,1.408,.082],[.039,.014,.633]);
  }
  maquette(k,offset(f,0,.065,.694));
  for (const s of [-1,1]) {
    const x=s*1.444;
    box(m.slate,f,[x,1.398,.031],[2.072,.078,1.018]);
    box(m.amber,f,[x,1.348,.346],[1.864,.027,.067]);
    box(m.marble,f,[x,1.459,.031],[2.089,.064,1.056]);
    for (let j = 0; j < 2; j++) {
      const y=.72+j*.305;
      box(m.cream,f,[x,y-.008,.092],[1.882,.028,.714]);
      for (let n=-1;n<=1;n++) {
        const paint=[m.vermilion,m.cream,m.blue,m.steel,m.yellow][n+2+j*s];
        modelCar(k,offset(f,x+.54*n,.283,y+.006),paint);
      }
    }
    const lo=x-.954,hi=x+.954;
    members(m.pane).quad(f(lo,.703,.521),f(hi,.703,.521),f(hi,1.378,.521),f(lo,1.378,.521));
    rod(m.green,f(lo,.997,.526),f(hi,.997,.526),.014);
  }
  for(const x of [-.414,.414])rod(m.chrome,f(x,1.408,.467),f(x,2.038,.467),.019);
  box(m.pane,f,[0,1.711,.062],[.819,.651,.779]);
  box(m.copper,f,[0,2.048,.062],[.862,.043,.804]);
  box(m.white,f,[0,2.016,.07],[.49,.017,.099]);
}

function info(k: Deck, f: Face) {
  const {m, box, rod} = k;
  box(m.steel,f,[0,.112,0],[1.09,.157,.439]);
  box(m.slate,f,[0,1.122,0],[.966,1.951,.171]);
  box(m.cream,f,[0,1.181,.087],[.856,1.716,.026]);
  box(m.blue,f,[0,1.269,.106],[.774,1.381,.018]);
  // The visitor panel is a relief section of this tower. The highlighted
  // datum corresponds to the level of the observation hall.
  const at = (h: number) => .74 + h/391;
  for(const item of sections.tiers) {
    const [lo,hi]=item.y;
    const radius=Math.max(...item.top.map(([x,z])=>Math.hypot(x,z)))/315;
    box(m.chrome,f,[-.152,at((lo+hi)/2),.126],[radius*2,(hi-lo)/391-.003,.025]);
  }
  rod(m.chrome,f(-.152,at(346.5),.131),f(-.152,at(420.5),.131),.014);
  rod(m.vermilion,f(-.324,at(340.1),.162),f(.278,at(340.1),.162),.019);
  k.label(f,'88',[.153,1.425,.145],.29,.146,m.cream);
  k.label(f,'340.1 m',[0,.457,.123],.622,.089,m.shadow);
  box(m.white,f,[0,2.03,.097],[.834,.046,.058]);
}

export function visitorFacilities(k: Deck) {
  const north = radial(tilt+tau*3/4,18.305);
  for (const s of [-1,1]) bench(k,offset(north,3.376*s,0));
  bench(k,radial(tilt+tau*3/8,14.537));
  gifts(k);
  info(k,radial(tilt+tau*3/8,12.564));
  // One low strip below the wall display picks out the public approach.
  k.box(k.m.amber,radial(tilt+tau*3/8,12.564),[0,stoneTop+.107,.222],[.964,.027,.019]);
}
