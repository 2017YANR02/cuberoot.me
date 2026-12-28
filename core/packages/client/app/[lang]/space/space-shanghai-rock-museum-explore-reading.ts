import { pair, range } from './space-bund-rock-museum-kit';
import { roundedPlan, type Face } from './space-shanghai-block';
import { face, type Library } from './space-shanghai-rock-museum-explore-kit';

// Formed shells on four slender legs in the study bays. Wider folded
// panels on the low chairs use the same curvature with a continuous back.
function seat(k: Library, f: Face, low: boolean) {
  const {m,quad,g,box} = k;
  const w = low ? .297 : .211;
  const h = low ? .379 : .437;
  const seatDepth = low ? .267 : .202;
  const t = low ? .023 : .014;
  const y=f(0,h,0)[1];
  g.extrude({points:roundedPlan(f,w,seatDepth,6,20)}, y-t,t,m.seat);
  for(const s of pair) {
    if (low) {
      for (const end of pair) {
        const u=s*(w-.025), z=end*.187;
        box(f,u,h/2,z,.027,h-.008,.126,m.seat);
        box(f,u,.007,z,.031,.014,.109,m.black);
      }
    } else {
      for(const a of pair) {
        const u=.191*s, z=.166*a;
        g.beam(f(u,h-.016,z),f(u+s*.021,.008,z+.039*a),.016,m.seat,.016,true);
        k.cyl(f(u+s*.021,.006,z+.039*a),.012,.012,m.seat,.01,6);
      }
      g.beam(f(.174*s,h-.018,.162),f(.174*s,h+.255,.225),.016,m.seat,.016,true);
      g.beam(f(.188*s,h-.021,-.173),f(.188*s,h-.021,.164),.021,m.seat);
    }
  }
  const n=12, back=low?.284:.249;
  const profile = (i: number) => {
    const q=(i-n*.5)/(n*.5);
    const r=Math.sqrt(Math.max(0,1-Math.pow(q,8)));
    const bottom=h+(low?-.008:.156)+(1-r)*.034;
    const top=h+(low?.385:.353)-(1-r)*(low?.065:.036);
    const z=back-q*q*(low?.119:.044);
    return [f(q*(w-.003),bottom,z-.034), f(q*(w+.003),top,z+.032),
      f(q*(w-.003),bottom,z-.034-t), f(q*(w+.003),top,z+.032-t)];
  };
  let [a,b,c,d]=profile(0);
  quad(m.seat,c,a,b,d);
  for (let i=1;i<=n;i++) {
    const [e,higher,j,l]=profile(i);
    quad(m.seat,a,e,higher,b);
    quad(m.seat,j,c,d,l);
    quad(m.seat,b,higher,l,d);
    quad(m.seat,c,j,e,a);
    [a,b,c,d]=[e,higher,j,l];
  }
  quad(m.seat,a,c,d,b);
}

function lamp(k: Library, f: Face, hand: number) {
  const {g,m,box,cyl}=k;
  cyl(f(0,.755,0),.078,.008,m.tube,.073,12);
  cyl(f(0,.766,0),.016,.016,m.tube,.012,8);
  g.beam(f(0,.766,0),f(hand*.136,1.078,0),.009,m.tube,.009,true);
  g.beam(f(hand*.133,1.076,0),f(hand*.322,1.076,0),.009,m.tube,.009,true);
  box(f,hand*.248,1.071,0,.201,.031,.056,m.white);
  box(f,hand*.248,1.053,0,.181,.006,.039,m.light);
}

function openCatalogue(k: Library, f: Face) {
  const {box,quad,m}=k;
  box(f,0,.754,0,.382,.009,.251,m.garnet);
  for(const s of pair) {
    box(f,s*.093,.768,0,.182,.02,.242,m.leaf);
    for (const i of range(5)) {
      const x0=.003+i*.036, x1=x0+.036;
      const rise=(x:number)=>.78+Math.sin(Math.PI*(x-.003)/.18)*.008;
      const a=f(s*x0,rise(x0),-.121*s), b=f(s*x0,rise(x0),.121*s);
      const c=f(s*x1,rise(x1),.121*s), d=f(s*x1,rise(x1),-.121*s);
      quad(m.white,a,b,c,d);
    }
  }
  for(const i of range(6)) {
    const z=.06-i*.023;
    quad(m.seat,f(-.146,.788,z),f(-.146,.788,z+.002),f(-.044,.789,z+.002),f(-.044,.789,z));
  }
  quad(m.moss,f(.041,.788,-.067),f(.041,.788,.063),f(.147,.788,.063),f(.147,.788,-.067));
}

// Six pairs of square-ended, pale laminated reading tables appear in the
// 2025 plan. One chair and one bent-rod reading light face each half.
function readingTable(k: Library, x: number, d: number, display: boolean) {
  const {box,g,m}=k, f=face(x,d);
  for (const side of pair) {
    const centre=side*.449;
    box(f,0,.727,centre,1.752,.034,.889,m.wood);
    box(f,0,.747,centre,1.757,.006,.893,m.white);
    for(const s of pair) {
      box(f,.773*s,.692,centre,.023,.035,.718,m.shadow);
      box(f,0,.693,centre+.345*s,1.571,.028,.018,m.shadow);
      for (const a of pair)
        g.beam(f(.771*s,.006,centre+.348*a),f(.771*s,.703,centre+.348*a),.025,m.tube,.025,true);
      g.beam(f(.77*s,.136,centre-.349),f(.77*s,.136,centre+.349),.017,m.tube);
      g.beam(f(.769*s,.142,centre-.346),f(-.769*s,.684,centre-.346),.013,m.tube);
    }
    seat(k,face(x,d-side*1.085,side===1?0:Math.PI),false);
    lamp(k,face(x+Math.sign(x)*.654,d-side*.332),-Math.sign(x));
  }
  if(display)openCatalogue(k,face(x-.089,d-.592,.14));
}

export function readingBays(k: Library) {
  const {m,box,quad,g}=k;
  for (const s of pair) {
    for (const [i,d] of [9.896,14.985,19.681].entries())
      readingTable(k,4.354*s,d,i===0&&s===1 || i===1&&s===-1);
    const f=face(5.676*s,0,-Math.PI/2);
    const start=6.26,end=21.386;
    box(f,(start+end)*.5,3.032,0,end-start,.066,.094,m.white);
    const point = (i:number,y:number) => f(start+(end-start)*i/420,y,
      .047*Math.sin(i*Math.PI*.5)+.009*Math.sin(i*.057+3*y));
    for (const i of range(420)) {
      quad(m.voile,point(i,.025),point(i+1,.025),point(i+1,3.025),point(i,3.025));
    }
    // Twin slot diffusers run inboard of the existing track and columns.
    const slot=face(s*3.818,0,-s*Math.PI/2);
    box(slot,14.54*s,2.992,.026,16.61,.194,.069,m.plaster);
    for(const y of [2.956,2.989,3.022]) box(slot,14.54*s,y,-.014,16.54,.014,.016,m.seat);
    for (const d of [11.97,17.96]) {
      const x=3.896*s;
      g.beam([x,22.231,-d+.195],[x,24.854,-d+.195],.015,m.metal);
      g.box([.091,.099,.046],[x,22.223,-d+.216],m.white);
      g.beam([x,22.22,-d+.237],[x,22.22,-d+.245],.028,m.shadow,.028,true);
    }
  }
}

export function periodicals(k: Library) {
  const {m,box,cyl}=k;
  // Positions around the two small magazine tables follow the architect's
  // plan. The northern edge remains free between the stacks and terrace.
  for (const [x,d,a] of [[-1.441,24.991,2.51],[-.285,25.024,-2.521],[1.745,25.058,-2.458],
    [.162,23.283,.691],[1.406,23.331,-.793]]) seat(k,face(x,d,a),true);
  for(const [i,[x,d]] of [[-.861,24.341],[.742,23.888]].entries()) {
    const f=face(x,d,.285+i*.412);
    for (const a of [0,1,2]) {
      const angle=a*2*Math.PI/3;
      box(face(x,d,angle),0,.236,.127,.016,.466,.224,m.shadow);
    }
    cyl(f(0,.478,0),.289,.022,m.metal,.289,20);
    box(f,0,.499,0,.183,.018,.244,i===0?m.garnet:m.seat);
    box(f,0,.51,.001,.181,.005,.241,m.leaf);
    box(f,0,.515,0,.183,.004,.244,i===0?m.white:m.moss);
    box(f,-.01,.518,.016,.139,.002,.14,i===0?m.plum:m.navy);
  }
}
