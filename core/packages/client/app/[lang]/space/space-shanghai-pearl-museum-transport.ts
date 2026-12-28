import type { Face } from './space-shanghai-block';
import { face, pane, point, sides, turned, upper, zero, type Hall } from './space-shanghai-pearl-museum-kit';

// Generic early street transport in the entrance hall. No scanned exhibits,
// copied liveries or wax figures. The carriage wheels have axles, rims,
// tyres and open spokes so the rail remains legible between them.
function wheel({m}:Hall, f:Face, x:number, y:number, z:number, r:number, s:number, cart=false) {
  const spokes=cart?18:10, w=cart?.033:.075, hub=cart?.067:.114;
  const p=(a:number,radius:number,d:number)=>f(x+radius*Math.cos(a),y+radius*Math.sin(a),z+d*s);
  for(let i=0;i<spokes;i++){
    const a=i*s*2*Math.PI/spokes, b=(i+1)*s*2*Math.PI/spokes;
    const inside=r-(cart?.043:.073);
    m.iron.quad(p(a,r,-w),p(b,r,-w),p(b,r,w),p(a,r,w));
    m.iron.quad(p(a,inside,w),p(b,inside,w),p(b,inside,-w),p(a,inside,-w));
    for(const side of sides) {
      const front=side===1?a:b,back=side===1?b:a;
      const rim=cart?m.brass:m.steel;
      rim.quad(p(front,inside,w*side),p(front,r,w*side),p(back,r,w*side),p(back,inside,w*side));
    }
    (cart?m.steel:m.iron).strut(p(a,hub*.54,0),p(a,inside+.014,0),cart?.012:.039);
    m.iron.triangle(p(a,0,w),p(a,hub,w),p(b,hub,w));
    m.iron.quad(p(a,hub,-w),p(b,hub,-w),p(b,hub,w),p(a,hub,w));
  }
}

function festivalTram(k:Hall) {
  const {m,box,sign}=k;
  const f=face(63.4,22.287,true);
  box(f,m.flags,0,.292,0,7.161,.123,2.441);
  for (const s of sides) {
    box(f,m.iron,0,.368,s*.796,7.04,.063,.111);
    for(const j of sides) wheel(k,f,j*1.857,.673,s*.815,.285,s);
    box(f,m.iron,0,.897,s*.688,5.179,.248,.168);
    box(f,m.steel,0,.871,s*.861,3.887,.105,.081);
  }
  box(f,m.wood,0,1.035,0,6.511,.171,1.937);
  box(f,m.iron,0,.989,0,6.583,.085,1.982);
  // The saloon sits between open end decks. Timber rails and suspended
  // grips are visible through a single layer of clear clerestory glazing.
  for(const s of sides) {
    const d=.933*s;
    box(f,m.jade,0,1.489,d,4.193,.838,.114);
    box(f,m.wood,0,1.914,d,4.237,.076,.163);
    box(f,m.brass,0,1.211,s*.997,4.029,.036,.025);
    box(f,m.jade,0,2.795,d,6.401,.154,.129);
    box(f,m.enamel,0,2.661,d,4.236,.178,.109);
    box(f,m.pine,0,1.43,s*.593,3.936,.099,.507);
    box(f,m.wood,0,1.217,s*.639,3.871,.372,.137);
    box(f,m.pine,0,1.662,s*.781,3.916,.389,.077);
    for(let i=-3;i<=3;i++) {
      const x=i*.676;
      box(f,m.wood,x,2.287,d,.083,.86,.126);
      box(f,m.enamel,x,2.271,d+s*.064,.071,.618,.031);
      if (i<3) {
        pane(m.glass,f,x+.338,2.263,d,.596,.633);
        box(f,m.jade,x+.338,1.56,d+.065*s,.507,.476,.023);
        m.brass.strut(f(x+.307,2.501,s*.501),f(x+.307,2.707,s*.501),.021);
      }
    }
    box(f,m.brass,0,2.734,s*.501,4.046,.037,.037);
    for(const j of sides) {
      box(f,m.iron,j*2.582,.716,s*.838,1.041,.081,.517);
      box(f,m.iron,j*2.582,.868,s*.784,.993,.052,.224);
      box(f,m.wood,j*3.159,2.367,s*.812,.121,.889,.112);
      box(f,m.jade,j*3.126,1.5,s*.884,.296,.815,.133);
      m.brass.strut(f(j*2.945,.868,s*.974),f(j*2.945,2.795,s*.974),.041,7);
      m.glass.quad(f(j*3.145,1.931,s*.81),f(j*3.145,2.679,s*.81),
        f(j*3.145,2.679,0),f(j*3.145,1.931,0));
    }
  }
  for (const j of sides) {
    box(f,m.iron,j*3.309,1.023,0,.143,.19,1.794);
    box(f,m.jade,j*3.155,1.527,0,.147,.854,1.781);
    box(f,m.wood,j*3.15,2.749,0,.183,.141,1.751);
    box(f,m.wood,j*3.155,2.383,0,.103,.744,.089);
    box(f,m.enamel,j*3.237,1.919,0,.077,.067,1.838);
    m.brass.strut(f(j*3.217,1.636,0),f(j*3.311,1.636,0),.278,12);
    box(f,m.light,j*3.319,1.637,0,.019,.167,.171);
    box(f,m.wood,j*2.017,1.499,0,.114,.804,1.843);
    box(f,m.wood,j*2.017,2.372,0,.077,.904,.072);
    box(f,m.brass,j*2.017,1.921,0,.098,.058,1.887);
  }
  // Six slats across the crown form a barrel roof with projecting ends.
  const profile=(j:number,s:number)=>f(s*3.413,3.173-.319*(j/4)**2,1.045*j/4);
  for(let j=-4;j<4;j++) {
    m.enamel.quad(profile(j,-1),profile(j+1,-1),profile(j+1,1),profile(j,1));
    for(const s of sides) m.enamel.triangle(f(s*3.413,2.811,0),profile(j+(s===1?1:0),s),profile(j+(s===1?0:1),s));
  }
  box(f,m.wood,0,2.828,0,6.735,.089,2.031);
  for(const j of [-1,0,1]) box(f,m.milk,j*1.457,2.769,0,.785,.045,.211);
  box(f,m.iron,.681,3.197,0,.526,.191,.469);
  m.iron.strut(f(.687,3.268,0),f(-1.69,4.585,0),.052,6);
  m.iron.strut(f(-2.097,4.596,0),f(-1.271,4.596,0),.07,6);
  m.iron.strut(f(-3.422,4.647,0),f(3.437,4.647,0),.022);
  for(const x of [-3.415,3.431]) m.iron.strut(f(x,4.63,0),f(x,6.56,0),.026);
  box(f,m.iron,0,2.654,1.033,1.247,.317,.085);
  sign(f,m.light,'1908',0,2.655,1.079,.867,.201);
  for(let i=0;i<5;i++) {
    const x=i*1.89-3.78;
    turned(m.iron,f,x,1.536,[[.19,.24],[.141,.281],[.024,.303],[.024,1.073],[.042,1.098],[0,1.134]],8);
    if(i>0)m.iron.chain([f(x,1.053,1.536),f(x-.451,.961,1.536),f(x-.945,.92,1.536),
      f(x-1.439,.961,1.536),f(x-1.89,1.053,1.536)],.029);
  }
}

function rickshaw(k:Hall) {
  const {m,box}=k,f=face(49.7,18.971,true);
  box(f,m.stone,.28,.312,0,4.029,.151,2.152);
  box(f,m.pine,.28,.407,0,3.933,.045,2.058);
  box(f,m.wood,-.56,1.037,0,.88,.203,1.082);
  box(f,m.lake,-.636,1.172,0,.679,.116,1.021);
  box(f,m.lake,-1.003,1.462,0,.132,.604,1.083);
  box(f,m.wood,.046,.789,0,.497,.084,.966);
  m.iron.strut(f(-.685,.977,-.791),f(-.685,.977,.791),.085,8);
  for(const s of sides) {
    wheel(k,f,-.685,.979,s*.725,.549,s,true);
    const z=.516*s;
    m.pine.chain([f(-1.092,1.054,z),f(.378,.694,z),f(1.841,.938,z),f(2.203,.941,z)],.052,7);
    m.brass.strut(f(1.904,.941,z),f(2.216,.941,z),.065,7);
    m.wood.strut(f(.237,.745,z),f(.338,.431,z),.059);
    box(f,m.wood,-.544,1.27,z,.857,.295,.073);
    box(f,m.brass,-.544,1.433,z,.876,.042,.093);
    for (const [x,y] of [[-1.184,1.874],[-.781,2.294],[-.203,2.429],[.211,2.336]])
      m.iron.strut(f(-.742,1.383,.59*s),f(x,y,.59*s),.022);
  }
  const canopy=[[-1.198,1.789],[-1.194,1.935],[-1.022,2.196],[-.777,2.32],[-.432,2.405],
    [-.211,2.454],[.214,2.365],[.184,2.259]];
  for (let j=1;j<canopy.length;j++) {
    const [x,y]=canopy[j-1],[u,v]=canopy[j];
    m.silk.quad(f(x,y,-.633),f(x,y,.633),f(u,v,.633),f(u,v,-.633));
    m.wood.quad(f(x,y-.024,-.613),f(u,v-.024,-.613),f(u,v-.024,.613),f(x,y-.024,.613));
    for(const s of sides)m.brass.strut(f(x,y,.632*s),f(u,v,.632*s),.022);
  }
}

// A full-size stair occupies an 18 degree sector; 329 mm going at the
// walking line. On the second stair the treads run in the opposite order.
function flight({m}:Hall, start:number, dir:number) {
  const base=17.53, outside=20.19;
  const at=(i:number,r:number,h=0)=>point(start+i*dir,r,zero+(upper-zero)*i/18+h);
  for(let j=1;j<=18;j++) {
    const a=dir===1?j-1:j,b=dir===1?j:j-1;
    const lo=(j-1)*(upper-zero)/18+zero, hi=j*(upper-zero)/18+zero;
    const p=(i:number,r:number,y:number)=>point(start+i*dir,r,y);
    m.flags.quad(p(a,base,hi),p(b,base,hi),p(b,outside,hi),p(a,outside,hi));
    const far=dir===1?outside:base,near=dir===1?base:outside;
    m.stone.quad(p(j-1,near,lo),p(j-1,near,hi),p(j-1,far,hi),p(j-1,far,lo));
    m.iron.quad(p(a+.129,base,hi+.004),p(a+.219,base,hi+.004),p(a+.219,outside,hi+.004),p(a+.129,outside,hi+.004));
    for(const r of [base,outside]) {
      const i=r===base?b:a, n=r===base?a:b;
      m.blue.quad(p(i,r,zero),p(i,r,hi),p(n,r,hi),p(n,r,zero));
      m.brass.strut(at(j-1,r,1.047),at(j,r,1.047),.055,6);
      if(j%3===1 || j===18) m.iron.strut(at(j,r,-.052),at(j,r,1.047),.061);
      m.glass.quad(at(j-1,r,.192),at(j-1,r,.981),at(j,r,.981),at(j,r,.192));
      if(j%3===1) m.light.strut(p(j-1,r===base?r+.04:r-.04,hi-.048),
        p(j-1,r===base?r+.227:r-.227,hi-.048),.036);
    }
  }
}

export function transport(k:Hall) {
  festivalTram(k);
  rickshaw(k);
  flight(k,83,1);
  flight(k,286,-1);
}
