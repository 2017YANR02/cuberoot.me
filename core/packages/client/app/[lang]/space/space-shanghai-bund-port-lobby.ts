import { between, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { courses, hall, level, pairs, point, seq, softRect, spring, straight, type Port } from './space-shanghai-bund-port-kit';
import { crest } from './space-shanghai-bund-port-envelope';
import { ficus, urn } from './space-shanghai-bund-port-sculpture';

const ceiling = hall + 5.42;
const jamb = 1.71;
const frontZ = -6.56;

// The fluted enclosure stops either side of a full-depth lift hall.
function lifts({ m, box, drum, slab }: Port) {
  const plan = softRect(straight,0,.946,13.49,15.012,1.687,7);
  slab(plan,ceiling+.399,spring-.188,m.satin);
  for (const i of seq(plan.length)) {
    const a=plan[i], b=plan[(i+1)%plan.length];
    if (i===23) continue;
    m.satin.quad(point(a,hall),point(a,ceiling),point(b,ceiling),point(b,hall));
    m.edge.strut(point(a,hall+.042),point(b,hall+.042),.043,4,.082);
    const n=Math.ceil(length(a,b)/(i<15 || i>30 ? .77 : .156));
    for (const j of seq(n)) {
      const p=between(a,b,j/n);
      m.edge.strut(point(p,hall+.067),point(p,ceiling),.026);
    }
    if (i<15 || i>30) {
      for (const y of [2.86,4.46]) m.edge.strut(point(a,y),point(b,y),.026);
    }
  }
  for (const k of pairs) {
    const x = 2.941*k;
    const surface = k*5.063;
    const left=Math.min(surface,x), right=Math.max(surface,x);
    m.satin.quad([left,hall,frontZ],[left,ceiling,frontZ],[right,ceiling,frontZ],[right,hall,frontZ]);
    for (const i of seq(17)) {
      const u=x+.124*i*k;
      m.edge.strut([u,hall,frontZ-.021],[u,ceiling,frontZ-.021],.026);
    }
    box(m.marble,[2.323*k,(ceiling+hall)/2,frontZ+.212],[1.226,ceiling-hall,.513]);
    box(m.silver,[jamb*k,hall+1.918,frontZ+.388],[.104,3.836,.84]);
    box(m.satin,[1.865*k,hall+1.959,.58],[.351,3.918,12.956]);
    for (const n of seq(3)) {
      const z=-3.58+3.62*n;
      box(m.shadow,[k*1.657,hall+1.348,z],[.101,2.696,2.368]);
      for (const side of pairs) {
        box(m.edge,[k*1.591,hall+1.278,z+side*.46],[.063,2.556,.9]);
        box(m.bronze,[k*1.553,hall+1.357,z+side*1.017],[.115,2.714,.12]);
        box(m.satin,[k*1.578,hall+1.24,z+side*.881],[.019,2.45,.016]);
      }
      box(m.dark,[k*1.547,hall+2.855,z],[.032,.18,.468]);
      box(m.warm,[k*1.522,hall+2.855,z],[.023,.051,.117]);
      box(m.dark,[k*1.651,hall+1.233,z+1.463],[.077,.418,.114]);
      for (const y of [1.144,1.304]) box(m.lamp,[k*1.608,hall+y,z+1.463],[.011,.044,.06]);
      box(m.silver,[k*1.544,hall+.012,z],[.302,.02,2.048]);
    }
    for (const z of [-3.96,2.18]) {
      box(m.bronze,[k*6.749,hall+1.263,z],[.051,2.526,1.178]);
      box(m.satin,[k*6.792,hall+1.125,z+.418],[.045,.461,.063]);
    }
  }
  box(m.marble,[0,ceiling-.815,frontZ+.21],[3.42,1.63,.51]);
  box(m.plaster,[0,hall+3.918,.097],[3.49,.127,13.333]);
  box(m.marble,[0,hall+1.956,6.919],[3.424,3.91,.391]);
  for (const n of seq(6)) {
    const z = -5.31+2.064*n;
    box(m.bronze,[0,hall+3.742,z],[3.39,.302,.709]);
    box(m.warm,[0,hall+3.583,z],[2.668,.047,.187]);
    for (const k of pairs) drum(m.lamp,[k*1.492,hall+3.576,z],.065,.041,.065,8);
  }
}

function gates(port: Port) {
  const { m, slab, box, drum } = port;
  for (const i of seq(4)) {
    const x=(i-1.5)*.959;
    slab(softRect(straight,x,-8.519,.217,1.7,.102,4),hall,hall+1.022,m.silver);
    slab(softRect(straight,x,-8.519,.227,1.729,.108,4),hall+1.02,hall+1.064,m.shadow);
    box(m.blue,[x,hall+1.066,-9.127],[.139,.016,.247]);
    for (const k of pairs) {
      m.lamp.strut([x,hall+1.079,-9.073],[x+k*.043,hall+1.079,-9.132],.011);
    }
    // Retracted safety glass still shows at the edges of each lane.
    for (const side of pairs) {
      if ((i===0 && side===-1)||(i===3 && side===1)) continue;
      const a=x+.101*side, b=x+.191*side;
      m.lowIron.quad([a,hall+.11,-8.51],[a,hall+.94,-8.51],[b,hall+.93,-8.51],[b,hall+.11,-8.51]);
      m.satin.strut([a,hall+.943,-8.51],[b,hall+.934,-8.51],.016);
    }
    if (i===0 || i===3) {
      drum(m.edge,[x,hall+1.232,-7.89],.046,.35,.046,8);
      box(m.dark,[x,hall+1.377,-7.923],[.222,.152,.067]);
      box(m.blue,[x,hall+1.377,-7.967],[.171,.116,.02]);
    }
  }
  for (const k of pairs) {
    urn(port,4.117*k,frontZ-.635);
    ficus(port,[6.769*k,hall,-6.889],.977);
  }
}

// A white suspended ceiling leaves a tall glazed strip free at the edges.
// The diagonally crossed lighting tracks echo the structural grid outside.
function soffit({ m, slab, box, drum }: Port) {
  const outline: Plan = [[-14.26,-13.64],[14.26,-13.64],[14.26,-1.69],[8.01,10.55],
    [2.9,15.68],[-2.9,15.68],[-8.01,10.55],[-14.26,-1.69]];
  slab(outline,ceiling,ceiling+.414,m.plaster);
  const lights: Point[]=[[-13.62,-7.53],[-6.222,-12.83],[1.5,-7.444],[8.51,-12.83],[13.53,-9.346]];
  for (const k of pairs) {
    for (let i=0;i<lights.length-1;i++) {
      const a=lights[i], b=lights[i+1], h=ceiling-(k>0 ? .527 : .411);
      const pos=(t: number, y: number): [number,number,number] => {
        const [x,z]=between(a,b,t);
        return [x*k,y,z];
      };
      m.satin.strut(pos(0,h),pos(1,h),.122,4,.104);
      for (const f of [0,.5]) m.satin.strut(pos(f,h),pos(f,ceiling),.036);
      for (const t of [.147,.482,.827]) {
        drum(m.dark,pos(t,h-.136),.094,.217,.074,8);
        drum(m.warm,pos(t,h-.247),.067,.014,.067,8);
      }
    }
    for (const j of seq(8)) {
      const z=-6.61+1.805*j, x=k*(10.51-.42*Math.max(0,j-3));
      box(m.dark,[x,ceiling-.011,z],[2.746,.036,.16]);
      box(m.lamp,[x,ceiling-.033,z],[1.664,.014,.077]);
    }
  }
  for (const x of [-12,-9,-6,-3,0,3,6,9,12]) {
    for (const z of [-12.67,-7.72]) {
      drum(m.satin,[x,ceiling-.02,z],.124,.052,.124,10);
      drum(m.lamp,[x,ceiling-.046,z],.094,.02,.094,10);
    }
  }
}

function counter(port: Port) {
  const {m,box,slab,drum} = port;
  // Splayed metal desk between two of the double-height entrance piers.
  const f=localFace(13.618,-12.11,.238);
  const toe=softRect(f,0,0,5.579,.832,.147), top=softRect(f,0,0,6.43,1.19,.173);
  for (const i of seq(toe.length)) {
    const j=(i+1)%toe.length;
    m.silver.quad(point(toe[i],hall),point(top[i],hall+1.16),point(top[j],hall+1.16),point(toe[j],hall));
  }
  slab(top,hall+1.16,hall+1.224,m.dark);
  for (const x of [-2.47,.608]) {
    box(m.satin,[x,hall+1.363,-.1],[.08,.315,.109],f);
    box(m.slate,[x,hall+1.455,-.1],[.678,.418,.067],f);
  }
  for (const u of [-1.43,1.43]) {
    m.edge.strut(f(u*.89,hall,.419),f(u,hall+1.16,.599),.018);
  }
  const pot=f(2.21,hall+1.361,.08);
  drum(m.white,pot,.104,.277,.191,10);
  for (const j of seq(9)) {
    const t=j*2.39;
    port.ball(j%3===0 ? m.bud : m.foliage,f(2.21+.155*Math.cos(t),hall+1.574+.072*Math.sin(3*t),.08+.155*Math.sin(t)),
      [.142,.075,.065],-t,5,.452);
  }
  ficus(port,[14.82,hall,-14.44],.891);
  box(m.silver,[17.781,hall+.57,-9.855],[.562,1.14,.466]);
  box(m.dark,[17.781,hall+1.23,-9.842],[.703,.461,.216]);
  box(m.blue,[17.781,hall+1.23,-9.724],[.607,.346,.027]);
}

// A curved wall with round bronze inserts separates the coffee counter
// from the lift queue. Leave the passage to the west windows unobstructed.
function coffee({ m, slab, box, drum, sign }: Port) {
  const shop=localFace(-11.823,-3.655,Math.PI);
  const curve=(u: number,h: number,depth=0): [number,number,number] =>
    shop(u,hall+h,depth-.176*u*u);
  for (const j of seq(11)) {
    const a=.438+j*.295, b=a+.295;
    m.oak.quad(curve(a,0),curve(b,0),curve(b,2.96),curve(a,2.96));
    m.bronze.quad(curve(b,0,-.08),curve(a,0,-.08),curve(a,2.96,-.08),curve(b,2.96,-.08));
    m.bronze.strut(curve(a,2.966),curve(b,2.966),.112);
    m.dark.strut(curve(a,.078),curve(b,.078),.167);
    for (const i of seq(6)) {
      const u=a+.1475, y=.413+.423*i;
      const circle=seq(10).map(n=>curve(u+.127*Math.cos(n*Math.PI/5),y+.161*Math.sin(n*Math.PI/5),.022));
      const material=(i+j)%3===0 ? m.satin : m.bronze;
      for (const n of seq(10)) material.triangle(curve(u,y,.022),circle[n],circle[(n+1)%10]);
    }
  }
  // Double sliding entrance in front of the coffee counter. The doors
  // are stacked on the right, leaving a clear path between the tables.
  const bar = localFace(-12.977,1.017,Math.PI);
  slab(softRect(bar,0,0,4.322,.77,.21),hall,hall+1.122,m.bronze);
  slab(softRect(bar,0,0,4.421,.869,.239),hall+1.121,hall+1.199,m.marble);
  box(m.satin,[-2.052,hall+2.899,-.024],[4.563,.226,.239],shop);
  sign(shop,'STARBUCKS COFFEE',[-2.052,hall+3.145,.049],4.19,.27,.048,m.foliage);
  for (const x of [.176,-4.289]) box(m.edge,[x,hall+1.498,-.024],[.074,2.996,.064],shop);
  for (const [a,b,d] of [[-4.278,-3.281,0],[-1.665,.169,0],[-1.621,-.686,.05]]) {
    m.lowIron.quad(shop(a,hall,d),shop(a,hall+2.831,d),shop(b,hall+2.831,d),shop(b,hall,d));
    for (const u of [a,b]) m.edge.strut(shop(u,hall,d),shop(u,hall+2.824,d),.034);
    m.silver.strut(shop(a,hall+.043,d),shop(b,hall+.043,d),.072);
    box(m.bronze,[a+.102,hall+1.257,d+.046],[.051,.81,.058],shop);
  }
  // A second narrow return closes the gap to the curved screen.
  box(m.oak,[.312,hall+1.481,-.033],[.257,2.962,.085],shop);
  box(m.dark,[.911,hall+1.456,-.085],[1.11,.567,.558],bar);
  box(m.silver,[.911,hall+1.584,.205],[1.08,.196,.088],bar);
  for (const i of seq(4)) drum(m.white,bar(-1.331+i*.21,hall+1.308,.05),.056,.219,.086,9);
  for (const x of [-10.471,-10.692]) {
    const z=x===-10.471 ? -2.102 : .175;
    drum(m.bronze,[x,hall+.366,z],.092,.732,.092,8);
    drum(m.oak,[x,hall+.746,z],.507,.068,.507,16);
    for (const k of pairs) {
      const u=x+.756*k;
      drum(m.dark,[u,hall+.222,z],.14,.444,.062,8);
      drum(m.textile,[u,hall+.474,z],.224,.115,.224,12);
    }
  }
}

// Model seen in the reception hall. Re-use the tower's surveyed outlines
// and actual truss rhythm, reduced into a small glass exhibition case.
function exhibit({m,slab,box,bow,street,footprint}: Port) {
  const f=localFace(7.552,-12.38,.824);
  const scale=1/77, base=hall+.158;
  const at=(p: Point,y: number,k=1)=>f(p[0]*scale*k,base+scale*y,p[1]*scale*k);
  slab(softRect(f,0,0,1.994,1.453,.097),hall,hall+.123,m.bronze);
  box(m.satin,[0,base-.018,0],[1.971,.036,1.416],f);
  slab(footprint.map(p=>{
    const [x,,z]=at(p,0);
    return [x,z];
  }),base,base+.189,m.edge);
  for (const path of [street,bow]) {
    const step = path===street ? 4 : 2;
    const glazing = path===street ? m.back : m.office;
    for (let i=0;i<path.length-1;i+=step) {
      const a=path[i], b=path[i+step], h=level(courses);
      glazing.quad(at(a,spring),at(a,h),at(b,h),at(b,spring),i,0,i+step,courses);
      if (path===street) continue;
      for (const j of seq(8)) {
        const a0=at(a,level(3*j),1.015), b0=at(b,level(3*j),1.015);
        m.silver.quad(a0,at(a,level(3*j)+.707,1.015),at(b,level(3*j)+.707,1.015),b0);
        const odd=(i/step+j)%2===1;
        const t=at(odd ? a : b,level(3*j+3),1.026);
        const v=at(odd ? b : a,level(3*j),1.026);
        const d=(w:typeof t):typeof t=>[w[0]+.141*(b0[0]-a0[0]),w[1],w[2]+.141*(b0[2]-a0[2])];
        m.silver.quad(v,t,d(t),d(v));
      }
      m.silver.quad(at(a,h),at(a,crest(a)),at(b,crest(b)),at(b,h));
    }
  }
  box(m.silver,[0,base+1.724,-.034],[.299,.062,.32],f);
  box(m.lowIron,[0,base+1.044,0],[1.877,2.089,1.311],f);
  for (const k of pairs) {
    for (const j of pairs) m.edge.strut(f(k*.94,base,j*.656),f(k*.94,base+2.089,j*.656),.012);
  }
}

export function lobby(port: Port) {
  lifts(port);
  gates(port);
  soffit(port);
  counter(port);
  exhibit(port);
  coffee(port);
}
