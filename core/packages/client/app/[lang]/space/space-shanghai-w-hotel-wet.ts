import * as THREE from 'three';
import { between, front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { magnoliaWetEdge, magnoliaWestGarden } from './space-shanghai-magnolia-mall-plan';
import { wetPools } from './space-shanghai-w-hotel-plan';
import {
  at, axis, ground, local, mapped, monogram, perimeter, point, railing, soffit, spline, wet, type Hotel,
} from './space-shanghai-w-hotel-kit';

// Locally the pool long edge is almost parallel to East Daming Road.
const shore = mapped(-590.5,368,-.492);
const deck = wet + .037;
const place = (u: number, v: number, yaw = 0) => at(shore,u,v,yaw);

function hotelLink(k: Hotel, ring: Plan, garden: Plan) {
  const { g, m, batch, outline, pane, box } = k;
  const bridge = outline(520206090);
  // Two surveyed cheek walls bound the span. No cross wall between the
  // crescent and the gallery, and no supports on the ground-level throughway.
  const outer=spline([ring[13],bridge[7],garden[21]],6,false);
  const inner=spline([garden[9],bridge[1],ring[33]],6,false);
  const plan = [...ring.slice(13,34).reverse(),...outer.slice(1,-1),...garden.slice(9,22).reverse(),...inner.slice(1,-1)];
  for (let i=1;i<=3;i++) {
    const y=ground+i*6;
    g.extrude({points:plan},y-.419,.419,i===3?m.porcelain:m.vent);
  }
  g.extrude({points:plan},soffit,.43,m.ivory);
  for (const run of [outer,inner]) {
    for (let i=1;i<run.length;i++) {
      const a=run[i-1], b=run[i];
      pane(a,b,ground+6,soffit,m.clear);
      batch(m.silver).strut(point(a,ground+6),point(a,soffit),.109);
    }
    for (const y of [ground+6, ground+12, wet, soffit]) {
      k.profile(run,y,[0,-.322],[[.129,-.297,m.ink],[.13,-.217,m.silver],[.133,.082,m.blue]],false);
    }
  }
  // Inset wall planes enclose only the lower service levels.
  for (let i=13;i<33;i++) pane(ring[i],ring[i+1],ground+6,wet-.38,m.frit,i,1,i+1,3);
  box(axis,[12.8,.025,3.812],[0,wet+.012,25.571],m.charcoal);
  for (const u of [-5.142,5.142]) {
    box(axis,[.051,.024,3.617],[u,wet+.027,25.565],m.gold);
    box(axis,[.115,.09,4.108],[u,soffit-.051,25.699],m.led);
  }
}

function cocktailTable(k: Hotel, f: Face, y: number, wide = false) {
  const { disk, m, batch, box } = k;
  const r=wide?.714:.469;
  disk(f(0,y+.722),r,.064,wide?m.oak:m.ivory,12);
  disk(f(0,y+.367),.052,.651,m.bronze,6,.072);
  disk(f(0,y+.039),.286,.069,m.ink,8);
  for (const sign of [-1,1]) {
    const chair = at(f,0,(r+.518)*sign,sign>0?0:Math.PI);
    const metal=batch(m.ink);
    for (const s of [-1,1]) {
      for (const q of [-1,1]) {
        batch(m.oak).strut(chair(s*.227,y+.012,q*.218),chair(s*.178,y+.415,q*.179),.043);
      }
    }
    box(chair,[.528,.096,.496],[0,y+.443,0],m.charcoal);
    const row = (i: number,h: number) => {
      const t=i*.36;
      return chair(Math.sin(t)*(.182+h*.132),y+h,Math.cos(t)*(.144+h*.146));
    };
    for(let i=-4;i<=4;i+=2) {
      metal.strut(row(i,.45),row(i,.81),.022);
      if(i>-4) metal.strut(row(i-2,.81),row(i,.81),.036);
    }
    disk(f(.153*sign,y+.829,sign*r*.51),.041,.153,m.clear,6);
    if(wide) disk(f(-.091*sign,y+.765,.384*sign),.122,.016,m.ivory,8);
  }
}

function lounge(k: Hotel, f: Face, y: number, color: THREE.Material) {
  const { box, m } = k;
  box(f,[3.346,.211,.811],[0,y+.168,0],m.ink);
  for (const u of [-1.14,0,1.14]) {
    box(f,[1.131,.195,.899],[u,y+.362,0],color);
    box(f,[1.13,.411,.239],[u,y+.641,-.336],color);
  }
  for (const u of [-1.376,1.316]) {
    const back=at(f,u,-.111,u*.18);
    box(back,[.351,.371,.137],[0,y+.638,.054],u>0?m.red:m.lime);
  }
  k.disk(f(.353,y+.484,1.104),.452,.068,m.oak);
  k.disk(f(.353,y+.235,1.104),.055,.431,m.gold,6,.156);
  k.disk(f(-.775,y+.234,1.164),.307,.437,m.red,10);
}

function gallery(k: Hotel, garden: Plan) {
  const { g, m, pane, box, batch, disk } = k;
  const inside=perimeter(garden,-.073);
  // Shared with the mall slab above and below. Recessed stone, clear
  // storefront, open 5.7 m terrace door and a continuous timber floor.
  g.extrude({points:garden},wet-.004,.031,m.timber);
  g.extrude({points:garden},soffit-.112,.108,m.ivory);
  batch(m.bronze).chain(garden.slice(9,22).map(p=>point(p,soffit-.069)),.183,4,false,.19);
  let bay=0;
  for (let i=0;i<garden.length;i++) {
    if(i>=9 && i<21) continue;
    const j=(i+1)%garden.length;
    const a=inside[i], b=inside[j], n=Math.ceil(length(a,b)/2.486);
    // W floor glazing shared by FIT, indoor WET and the two-level AWAY spa.
    // Leave the bronze frames and the original terrace opening in place.
    const open=i===53||i===54, clear=i>=30&&i<70;
    const lo=open?wet+3.385:wet;
    pane(a,b,lo,soffit,clear?m.clear:m.windows,bay,2,bay+n,3);
    if(!clear) pane(b,a,lo,soffit,m.timber);
    if(!open) for (let t=0;t<n;t++) {
      const p=between(a,b,t/n);
      batch(m.bronze).strut(point(p,wet),point(p,soffit),.075,4,.102);
    }
    batch(m.ink).strut(point(a,soffit-.378),point(b,soffit-.378),.155,4,.571);
    batch(m.gold).strut(point(a,wet+3.389),point(b,wet+3.389),.168,4,.081);
    bay+=n;
  }
  const exit=front(inside[53],inside[55]);
  const span=length(inside[53],inside[55]);
  for (const s of [-1,1]) {
    box(exit,[.138,3.351,.316],[s*span*.497,wet+1.707,0],m.gold);
    const edge=s*(span*.5-.57);
    pane(planPoint(exit,edge-.493,-.139),planPoint(exit,edge+.493,-.139),wet+.032,wet+3.35,m.clear);
    box(exit,[.04,3.324,.059],[edge-s*.493,wet+1.7,-.139],m.gold);
  }
  // The reception and kitchen share the W floor. Gold linear ceiling
  // lights lead to the terrace without obstructing the river sight line.
  box(axis,[3.757,.016,60.054],[0,wet+.034,62.093],m.charcoal);
  for (const s of [-1,1]) {
    box(axis,[.058,.017,60.164],[s*1.783,wet+.036,62.093],m.gold);
    box(axis,[.061,.044,65.24],[s*1.632,soffit-.152,61.817],m.led);
    box(axis,[.26,5.31,49.088],[s*11.432,wet+2.664,60.601],m.timber);
    // Splayed return screens at the lobby end conceal the back-of-house
    // bays, leaving a pair of side passages past the column line.
    const screen=at(axis,s*17.421,38.802,s*.441);
    box(screen,[12.99,5.305,.257],[0,wet+2.677,0],m.oak);
    box(screen,[13.107,.16,.309],[0,wet+.136,0],m.ink);
    box(screen,[12.99,.074,.108],[0,wet+4.775,-.182],m.led);
    for(let i=-10;i<=10;i++) box(screen,[.065,4.53,.151],[i*.622,wet+2.469,-.204],m.bronze);
    for (let i=0;i<7;i++) {
      const v=38+7.11*i;
      const pillar=axis(s*9.447,wet+2.673,v);
      disk(pillar,.509,5.314,m.porcelain,10);
      disk(axis(s*9.447,wet+.214,v),.527,.393,m.gold,10);
      box(axis,[.354,5.2,.097],[s*11.368,wet+2.641,v],m.gold);
      box(axis,[.417,.074,.49],[s*4.568,soffit-.146,v+.117],m.opal);
    }
    for (let i=0;i<3;i++) {
      lounge(k,at(axis,s*6.834,39.363+5.377*i,s*Math.PI*.5),wet+.029,m.violet);
    }
    for (const v of [68.753,74.486,80.211]) {
      cocktailTable(k,at(axis,s*5.813,v,s*.235),wet+.028,true);
    }
  }
  // A counter, its ribbed front and the suspended bamboo-coloured lights.
  const counter=at(axis,6.986,59.22,Math.PI/2);
  box(counter,[11.078,1.016,1.465],[0,wet+.531,.071],m.timber);
  box(counter,[11.399,.097,1.661],[0,wet+1.084,.072],m.oak);
  box(counter,[11.124,.063,.091],[0,wet+.979,.827],m.led);
  for(let i=-16;i<=16;i++) box(counter,[.035,.839,.099],[i*.334,wet+.498,.803],m.bronze);
  for(let i=-3;i<=3;i++) {
    const u=i*1.543;
    disk(counter(u,wet+.383,1.653),.077,.713,m.ink,6,.183);
    disk(counter(u,wet+.745,1.653),.256,.094,m.violet,8);
    batch(m.ink).strut(counter(u,wet+2.746,.523),counter(u,soffit-.116,.523),.021);
    disk(counter(u,wet+2.662,.523),.083,.327,m.gold,8,.321);
    disk(counter(u,wet+2.495,.523),.269,.039,m.opal,8);
  }
  for (const v of [34.634,45.688,60.818,77.217,88.618]) {
    const cutout=at(axis,0,v,(v%2-.5)*.24);
    box(cutout,[15.6,.088,.842],[0,soffit-.189,0],m.gold);
    box(cutout,[15.7,.03,.071],[0,soffit-.193,.451],m.opal);
  }
  for (const u of [-14.618, -6.731, 6.92]) {
    cocktailTable(k,at(axis,u,90.716,.551),wet+.028,true);
  }
}

function pavilion(k: Hotel) {
  const { m, g, box, batch, pane } = k;
  const foot=place(24.63,-28.114,-.146);
  const plan = (w: number,d: number) => spline(([
    [-.96,-.32],[-.59,-.948],[.064,-.958],[.701,-.769],[1,-.263],[.99,.427],
    [.623,.932],[.087,.874],[-.439,.988],[-.907,.768],[-1,.17],
  ] as Plan).map(([u,v])=>planPoint(foot,u*w,v*d)),33);
  const lower=plan(11.63,7.183), crown=plan(8.133,4.706);
  const head=deck+4.198;
  for (let i=0;i<lower.length;i++) {
    const a=lower[i],b=lower[(i+1)%lower.length];
    if(i<21||i>23) pane(a,b,deck,head,m.frit,i,0,i+1,1);
    if(i!==22&&i!==23) batch(m.bronze).strut(point(a,deck),point(a,head),.144);
    const c=crown[i],d=crown[(i+1)%crown.length];
    pane(c,d,head+.34,head+4.183,m.bronze);
    for (const t of [0,.333,.666]) {
      const p=between(c,d,t);
      batch(m.oak).strut(point(p,head+.416),point(p,head+4.137),.051,4,.073);
    }
  }
  const flange=perimeter(lower,1.056);
  g.extrude({points:flange},head,.388,m.sand);
  g.extrude({points:perimeter(crown,.25)},head+4.182,.246,m.silver);
  for (const [p,y] of [[flange,head+.05],[crown,head+4.113]] as [Plan,number][]) {
    batch(m.gold).chain(perimeter(p,.066).map(a=>point(a,y)),.094,4,true,.106);
  }
  for(const y of [deck+.296,head-.437,head-.218]) {
    batch(m.gold).chain(perimeter(lower,.102).map(a=>point(a,y)),.081,4,true,.144);
  }
  const bar=at(foot,-1.913,6.974);
  const left=planPoint(bar,-3.221,-2.231),right=planPoint(bar,3.032,-2.231);
  pane(lower[24],left,deck,head,m.timber);
  pane(right,lower[21],deck,head,m.timber);
  box(bar,[6.25,4.2,.203],[-.09,deck+2.099,-2.286],m.timber);
  box(bar,[6.299,.34,.21],[-.09,head-.225,-.298],m.ink);
  for(const y of [1.294,1.934,2.571]) {
    box(bar,[5.87,.066,.333],[0,deck+y,-2.042],m.oak);
    box(bar,[5.807,.026,.032],[0,deck+y-.031,-1.875],m.led);
    for(let j=-6;j<=6;j++) {
      const u=j*.41+.037*Math.sin(j+y*17);
      const h=.217+.061*Math.cos(j*28+y*11);
      const bottle=batch(j%3===0?m.red:j%3===1?m.gold:m.clear);
      bottle.strut(bar(u,deck+y+.026,-2.012),bar(u,deck+y+h,-2.012),.096);
      bottle.strut(bar(u,deck+y+h,-2.012),bar(u,deck+y+h+.097,-2.012),.045);
    }
  }
  box(bar,[9.223,1.054,1.117],[0,deck+.527,0],m.bronze);
  box(bar,[9.486,.112,1.289],[0,deck+1.08,0],m.sand);
  box(bar,[9.338,.047,.062],[0,deck+.957,.614],m.led);
  for (let j=-3;j<=3;j++) {
    const u=j*1.153;
    k.disk(bar(u,deck+.347,1.457),.067,.704,m.ink,6,.163);
    k.disk(bar(u,deck+.734,1.457),.278,.113,m.red,8);
  }
}

function basin(k: Hotel, ring: Plan, depth: number) {
  const { g, pane, m, profile, batch } = k;
  // The mall roof has matching holes. A concrete shell, turned-up waterproof
  // lining and a recessed reflective surface fit inside the .94 m slab.
  const low = wet-depth;
  const liner = perimeter(ring,-.087);
  g.extrude({points:ring},low-.12,.12,m.porcelain);
  for (let i=0;i<ring.length;i++) {
    const j=(i+1)%ring.length;
    pane(liner[j],liner[i],low,deck+.012,m.blue);
    pane(ring[i],ring[j],low,deck,m.sand);
  }
  g.extrude({points:perimeter(ring,-.082)},deck-.094,.071,m.swimming);
  profile(ring,deck,[-.109,-.083],[
    [-.109,.018,m.ivory],[.24,.018,m.ivory],[.24,.011,m.ink],[.36,.011,m.silver],
    [.36,.017,m.ivory],[.417,.017,m.ivory],[.417,-.019,m.sand],
  ]);
  batch(m.led).chain(perimeter(ring,-.117).map(p=>point(p,deck-.01)),.019,4,true,.016);
}

function umbrella(k: Hotel, f: Face, r: number) {
  const { disk, m, batch } = k;
  const post = batch(m.bronze);
  const y=deck+2.33;
  disk(f(0,deck+.057),.343,.13,m.ink,8);
  post.strut(f(0,deck+.081),f(0,y+.58),.059,6);
  const spoke=(i: number,s: number,h: number)=>f(r*s*Math.cos(i*Math.PI*.25),y+h,r*s*Math.sin(i*Math.PI*.25));
  for(let i=0;i<8;i++) {
    const p=spoke(i,1,0),q=spoke(i+1,1,0),a=spoke(i,.087,.47),b=spoke(i+1,.087,.47);
    batch(m.red).quad(a,b,q,p);
    batch(m.red).quad(p,q,spoke(i+1,1,-.083),spoke(i,1,-.083));
    batch(m.red).quad(spoke(i,.087,.451),spoke(i,1,-.018),spoke(i+1,1,-.018),spoke(i+1,.087,.451));
    post.strut(f(0,y+.484),spoke(i,1,-.029),.024);
  }
  disk(f(0,y+.505),.113,.082,m.red,8,r*.118);
}

function planter(k: Hotel, f: Face) {
  const { disk, m, batch } = k;
  disk(f(0,deck+.491),.551,.969,m.sand,12,.318);
  disk(f(0,deck+.827),.561,.127,m.porcelain);
  disk(f(0,deck+.983),.473,.039,m.timber);
  disk(f(0,deck+1.147),.129,.303,m.timber,7,.176);
  for (let i=0;i<19;i++) {
    const leaf = at(f,0,0,i*2.392);
    const scale=.55+(i%4)*.155, tilt=1.837-(i%5)*.107;
    const shade=batch(i%4?m.leaves:m.lime);
    const root=leaf(0,deck+1.283),tip=leaf(scale,deck+tilt-.187),spine=leaf(.43*scale,deck+tilt);
    const a=leaf(.534*scale,deck+tilt-.064,-.128),b=leaf(.538*scale,deck+tilt-.051,.126);
    shade.quad(spine,tip,a,root);
    shade.quad(spine,root,b,tip);
  }
}

// A red wire basket and the white sign share a low poolside photo point.
function wireChair(k: Hotel, f: Face) {
  const { batch, box, m } = k;
  const cage=batch(m.red);
  const p=(u: number,h: number,v: number)=>f(u,deck+1+h,v);
  for(let i=-3;i<=3;i++) {
    const x=i*.206,r=Math.sqrt(.772**2-x*x);
    const arc=Array.from({length:10},(_,j)=>Math.PI*j/9);
    cage.chain(arc.map(t=>p(x,r*Math.cos(t),r*Math.sin(t))),.028);
    cage.chain(arc.map(t=>p(r*Math.cos(t),x,r*Math.sin(t))),.028);
  }
  cage.chain(Array.from({length:24},(_,i)=>p(.777*Math.cos(i*Math.PI/12),.777*Math.sin(i*Math.PI/12),0)),.046,4,true);
  for(const x of [-.371,.371]) for(const z of [-.202,.36]) cage.strut(p(x,-1,z),p(x*.81,-.562,z*.7),.046);
  box(f,[.857,.139,.709],[0,deck+.506,.063],m.charcoal);
  box(f,[.622,.477,.202],[0,deck+.744,.297],m.red);
}

function sunLounge(k: Hotel, f: Face, white: boolean, y: number) {
  const { m, box, batch } = k;
  const canvas=white?m.linen:m.red;
  box(f,[.834,.123,1.362],[0,y+.247,.281],m.ivory);
  box(f,[.831,.109,1.344],[0,y+.357,.282],canvas);
  batch(canvas).strut(f(0,y+.345,-.382),f(0,y+.728,-.998),.826,4,.155);
  for(const s of [-1,1]) {
    batch(m.ink).chain([f(s*.378,y,.791),f(s*.378,y+.236,.716),f(s*.378,y+.236,-.791),
      f(s*.378,y,-.81)],.034);
  }
  k.g.beam(f(-.29,y+.537,.651),f(.29,y+.537,.651),.154,white?m.red:m.linen,.154,true);
}

function cabanas(k: Hotel) {
  const { box, m, batch } = k;
  // Shallow west cove, three white curtained beds and the timber pergola.
  for (let i=0;i<6;i++) {
    const f=place(-24.06-i*2.826,-7.494-i*i*.135,.016+i*.098);
    sunLounge(k,f,true,deck-.151);
  }
  for (const u of [-18.484,-15.168,-11.851]) {
    const c=place(u,-3.694);
    box(c,[2.79,.114,3.014],[0,deck+2.603,0],m.linen);
    box(c,[2.372,.25,2.274],[0,deck+.206,-.119],m.ink);
    box(c,[2.398,.19,2.298],[0,deck+.414,-.119],m.linen);
    for (const s of [-1,1]) {
      box(c,[.919,.296,.328],[s*.54,deck+.641,-1.022],m.red);
      for(const v of [-1.368,1.368]) {
        box(c,[.073,2.56,.083],[s*1.259,deck+1.28,v],m.ivory);
        batch(m.linen).chain([c(s*1.285,deck+.048,v*.94),c(s*1.304,deck+.988,v),
          c(s*1.246,deck+2.582,v*.847)],.215,4,false,.338);
      }
    }
  }
  const roof = place(-15.535,-9.486);
  for (const u of [-4.324,4.324]) for(const v of [-2.412,2.412]) {
    box(roof,[.151,3.225,.157],[u,deck+1.6125,v],m.gold);
  }
  for (const v of [-2.427,0,2.427]) box(roof,[9.274,.169,.135],[0,deck+3.236,v],m.bronze);
  for(let i=-15;i<=15;i++) box(roof,[.146,.132,5.71],[i*.293,deck+3.379,0],m.oak);
  for(const u of [-3.057,0,3.057]) cocktailTable(k,at(roof,u,0,-.15),deck,true);
}

function openAir(k: Hotel) {
  const { m, g, box, batch }=k;
  monogram(k,place(6.349,-1.267,Math.PI),deck+.033,2.231,1.588,.191,m.opal);
  for (const u of [5.807,6.891]) box(shore,[.259,.056,.394],[u,deck+.031,-1.268],m.silver);
  wireChair(k,place(4.003,-1.309,.258));
  for (const u of [-4.08,3.33,11.18,19.754,27.649]) planter(k,place(u,u<6?-17.654:-14.168));
  for (const [x,z] of [[-5.071,-3.767],[25.856,-12.092]]) {
    for (const offset of [-.324,.324]) {
      const f=place(x+offset,z);
      const d=x<0?-1:1;
      batch(m.silver).chain([f(0,deck,d*-.44),f(0,deck+.57,d*-.44),f(0,deck+.826,d*-.124),
        f(0,deck+.847,d*.296),f(0,deck+.654,d*.61),f(0,deck-.526,d*.61)],.048,6);
    }
  }
  const patio = spline(([
    [-4.15,-29.197],[.72,-34.636],[9.954,-37.71],[12.58,-31.8],
    [13.57,-21.22],[9.83,-17.694],[.07,-18.577],[-5.107,-21.318],
  ] as Plan).map(([u,v])=>planPoint(shore,u,v)),24);
  g.extrude({points:patio},deck-.005,.034,m.timber);
  // Filtered daylight over the tables. The entry aisle passes between
  // the posts and ends at the clear opening between the pools.
  const canopy=place(4.616,-27.26);
  for(const s of [-1,1]) {
    for(const t of [-1,1]) {
      box(canopy,[.161,3.403,.174],[s*5.352,deck+1.724,t*4.631],m.bronze);
      box(canopy,[.234,.117,.246],[s*5.352,deck+.087,t*4.631],m.ink);
    }
    box(canopy,[.148,.196,9.78],[s*5.352,deck+3.393,0],m.bronze);
    box(canopy,[.044,.053,8.997],[s*5.352,deck+3.271,0],m.led);
  }
  for(const t of [-1,0,1]) box(canopy,[11.16,.152,.206],[0,deck+3.557,t*4.615],m.bronze);
  for(let i=-17;i<=17;i++) box(canopy,[.144,.149,9.873],[i*.316,deck+3.703,0],m.oak);
  for(const u of [-.737,9.968]) planter(k,place(u,-29.92));
  for(const [u,v,r] of [[-3.386,-20.338,1.817],[4.817,-19.991,1.959],[11.806,-16.734,1.226],
    [28.611,-16.318,1.597],[35.308,-10.741,1.852]]) umbrella(k,place(u,v),r);
  for(const [u,v] of [[-1.48,-23.742],[3.633,-24.082],[8.147,-24.263],
    [6.443,-30.129],[11.004,-26.631]]) {
    cocktailTable(k,place(u,v,u*.791),deck+.029,true);
  }
  for (const [u,v] of [[-6.334,-19.169],[1.413,-17.65],[15.144,-16.727],[28.59,-18.743]]) {
    lounge(k,place(u,v,-.11),deck,m.red);
  }
  for (let i=0;i<4;i++) {
    sunLounge(k,place(30.364+2.213*i,-6.663,-.19),false,deck);
    sunLounge(k,place(33.867+2.328*i,-14.239,-.295),false,deck);
  }
  cabanas(k);
}

export function wetDeck(k: Hotel, ring: Plan) {
  const garden=magnoliaWestGarden.map(local);
  const facade=magnoliaWetEdge(k.outline(1318376930));
  const plan=[...facade,garden[0],...garden.slice(40).reverse()];
  const pools=wetPools.map(p=>p.map(local));
  hotelLink(k,ring,garden);
  gallery(k,garden);
  k.g.extrude({points:plan,holes:pools},wet-.003,deck-wet+.003,k.m.sand);
  railing(k,[...facade,garden[0]],wet+.24,1.011);
  basin(k,pools[0],.78);
  basin(k,pools[1],.28);
  pavilion(k);
  openAir(k);
}
