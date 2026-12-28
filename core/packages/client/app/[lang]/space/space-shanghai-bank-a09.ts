import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, offsetPoint, onFace, panel, removeCollinearCaps, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// China Unicom, North Bund exchange. OSM v5 lists 60 m and 15 floors.
// https://www.openstreetmap.org/way/446937830
// https://map.baidu.com/place/4cf8d24e7e5f01e59cf7792c
// https://taojin-his.cdn.bcebos.com/f7246b600c338744272669e05a0fd9f9d62aa04f.jpg
// The street photo resolves the rose render, five-light ribbon, open
// equipment bay, inscription, bolted canopy, doors and four risers. Fit
// these to the 23 m Liyang Road end. The returns, repeated upper bays,
// blind positions, night occupancy and rooftop plant are estimates.
const way = 446937830;
const podium = 5.12, deck = 58.18, pitch = (deck-podium)/14;

function exchange(lots: Lot, material: MaterialFactory) {
  const { g, finish, outline, group } = block('North Bund Unicom exchange',[-955,239],lots,material);
  const plan = outline(way);
  const m = {
    render: new Members(g,finish('pale rose render',0xdcbdb1,.03,.81,.058)),
    stone: new Members(g,finish('brown granite',0x8e7068,.07,.65,.043)),
    alloy: new Members(g,finish('satin aluminium',0xaab5b9,.35,.42,.118)),
    frame: new Members(g,finish('ink and window channels',0x25313b,.24,.49,.045)),
    blue: new Members(g,finish('recessed glazing',0x506a7b,.31,.22,.062)),
    warm: new Members(g,finish('occupied rooms',0xffd3a0,.1,.43,.62)),
    cool: new Members(g,finish('frosted office lights',0xadc8d2,.18,.28,.29)),
    red: new Members(g,finish('enamel knot',0xbd162a,.19,.35,.56)),
    canopy: new Members(g,finish('canopy glass',0xaac2c5,.24,.2,.15)),
  };
  const box = (face: Face, u:number, y:number, d:number, w:number, h:number, t:number, part:Members) =>
    panel(g,face,[w,h,t],[u,y,d],part.material);
  return {g,plan,street:front(plan[0],plan[1]),box,m,group};
}
type Exchange = ReturnType<typeof exchange>;

function plane(f: Face, m: Members, l:number, r:number, b:number, t:number, d=0) {
  m.quad(f(l,b,d),f(r,b,d),f(r,t,d),f(l,t,d));
}

// Model the four returns independently so a lit room can recede behind
// the same mullions as the darker glass in the neighbouring office.
function reveal(f: Face, m: Members, l:number, r:number, b:number, t:number, depth:number) {
  m.quad(f(l,b),f(l,b,-depth),f(l,t,-depth),f(l,t));
  m.quad(f(r,b,-depth),f(r,b),f(r,t),f(r,t,-depth));
  m.quad(f(l,b),f(r,b),f(r,b,-depth),f(l,b,-depth));
  m.quad(f(l,t,-depth),f(r,t,-depth),f(r,t),f(l,t));
}

function windows({m}: Exchange, f:Face, side:number, bay:number, l:number, r:number) {
  let wallStart = podium;
  const sashes = side%2 ? 6 : 5;
  for (let row=0;row<14;row++) {
    // Seed each room independently, so a bay cannot light up as one
    // continuous vertical column when its pitch cancels the row number.
    const seed = Math.imul((side+1)*193+row*23+bay*11,0x45d9f3b);
    const key = (seed>>>16)%23;
    const lit = key<6 || (row===0 && side===0 && bay===1);
    const b = podium+row*pitch+1.02, t = b+1.58;
    const depth = lit ? .96 : .265;
    plane(f,m.render,l,r,wallStart,b);
    reveal(f,m.stone,l,r,b,t,depth);
    const room = key%3 ? m.cool : m.warm;
    plane(f,lit ? room : m.blue,l,r,b,t,-depth);
    // The lower rail is set back from the sill. A lowered blind has
    // its own leading edge, with the room still visible underneath.
    plane(f,m.alloy,l,r,b,b+.073,-.094);
    if (lit) {
      const drop = .17+.115*(key%4);
      plane(f,m.canopy,l,r,t-drop,t,-.312);
      m.frame.quad(f(l,t-drop,-.31),f(r,t-drop,-.31),f(r,t-drop,-.39),f(l,t-drop,-.39));
      const partition = l+(r-l)*(key%2 ? 2 : 3)/sashes;
      m.alloy.quad(f(partition,b,-.21),f(partition,b,-depth),f(partition,t,-depth),f(partition,t,-.21));
      // An interior return and a narrow sill shelf, visible looking up.
      m.frame.quad(f(partition-.036,b,-.21),f(partition+.036,b,-.21),
        f(partition+.036,t,-.21),f(partition-.036,t,-.21));
      plane(f,m.frame,partition,r,b+.296,b+.346,-.421);
      m.stone.quad(f(partition,b+.296,-.421),f(partition,b+.296,-depth),
        f(r,b+.296,-depth),f(r,b+.296,-.421));
    }
    for (let j=1;j<sashes;j++) {
      const x = l+(r-l)*j/sashes;
      plane(f,m.frame,x-.033,x+.033,b,t,-.078);
    }
    wallStart = t;
  }
  plane(f,m.render,l,r,wallStart,deck);
}

function shell(e: Exchange) {
  const {plan,g,box,m} = e;
  const contour = [plan[3],...plan,plan[0]];
  const core = plan.map((_,i) => offsetPoint(contour,i+1,1.23));
  g.extrude({points:plan},-.427,.642,m.stone.material);
  g.extrude({points:core},-.22,deck+.3,m.frame.material);
  g.extrude({points:plan},deck,.229,m.alloy.material);
  for (let i=0;i<4;i++) {
    const a = plan[i], b = plan[(i+1)%4], width = length(a,b), half = width/2;
    const f = front(a,b);
    const ribbons = i===0 ? [[-9.13,-3.31],[2.32,8.25]] : i===2 ? [[-9.52,-3.66],[3.66,9.52]]
      : Array.from({length:5},(_,j) => {
        const x = (j-2)*width/5;
        return [x-3.52,x+3.52];
      });
    let left = -half;
    ribbons.forEach(([l,r],j) => {
      plane(f,m.render,left,l,podium,deck);
      windows(e,f,i,j,l,r);
      left = r;
    });
    plane(f,m.render,left,i===0 ? 8.65 : half,podium,deck);
    box(f,0,deck+.503,-.089,width,.611,.182,m.render);
    box(f,0,deck+.823,-.076,width+.043,.096,.262,m.alloy);
    if (i===0) continue;

    // Ground-floor openings give way to a broad solid return at the
    // service corner. The narrow end faces the interior of the block.
    const baseBays = i===2 ? 2 : 5;
    let end = -half;
    for (let j=0;j<baseBays;j++) {
      const x = (j-(baseBays-1)/2)*width/baseBays;
      const l = x-2.71, r = x+2.71;
      plane(f,m.render,end,l,.215,podium);
      plane(f,m.render,l,r,.215,1.59);
      plane(f,m.render,l,r,3.85,podium);
      reveal(f,m.alloy,l,r,1.59,3.85,.33);
      plane(f,(j+i)%3 ? m.blue : m.cool,l,r,1.59,3.85,-.33);
      for (let k=-1;k<=1;k++) box(f,x+1.352*k,2.72,-.184,.074,2.266,.12,m.alloy);
      box(f,x,3.29,-.136,5.45,.083,.089,m.frame);
      end = r;
    }
    plane(f,m.render,end,half,.215,podium);
    box(f,0,.367,.011,width,.325,.151,m.stone);
  }
}

function balconies({street:f,plan,m,box}:Exchange) {
  const right = length(plan[0],plan[1])/2;
  const l=8.65, r=right-.154, c=(l+r)/2;
  plane(f,m.render,r,right,podium,deck);
  reveal(f,m.alloy,l,r,podium,deck,1.085);
  plane(f,m.stone,l,r,podium,deck,-1.085);
  box(f,l,deck/2,.027,.35,deck,.318,m.alloy);
  box(f,l+.137,deck/2,.177,.074,deck,.093,m.frame);
  for (let k=0;k<14;k++) {
    const y = podium+k*pitch;
    box(f,l-.059,y+.345,.188,.211,.023,.018,m.frame);
    box(f,c,y+.081,-.422,r-l+.053,.193,1.363,m.alloy);
    box(f,c,y+1.59,-1.018,r-l-.323,2.455,.187,m.blue);
    for (const h of [.43,.758,1.098])
      m.alloy.strut(f(l,y+h,.178),f(r+.048,y+h,.178),.061);
    for (const x of [l+.172,c,r-.09])
      m.alloy.strut(f(x,y+.144,.178),f(x,y+1.122,.178),.074);
    if (k%3!==1) {
      const x=c+(k%2 ? .405 : -.396);
      box(f,x,y+.553,-.44,1.14,.814,.542,m.canopy);
      for (let j=0;j<6;j++) {
        const at=y+.275+.101*j;
        box(f,x,at,-.166,.964,.036,.034,m.frame);
      }
    }
  }
}

function inscription({g,m,street:f}:Exchange,font:Font) {
  // The two crossed stems have heart-shaped ends. The two independent
  // side loops are shorter. Return each strip into the metal sign panel.
  const knot = (path:Point[],d:number) => {
    const point = (i:number,side:number,out=d) => {
      const [x,y] = offsetPoint(path,i,.054*side);
      return f(-.293+x,3.031+y,out);
    };
    for (let i=1;i<path.length;i++) {
      m.red.quad(point(i-1,-1),point(i,-1),point(i,1),point(i-1,1));
      for (const side of [-1,1]) {
        const a=side<0 ? i : i-1, b=side<0 ? i-1 : i;
        m.red.quad(point(a,side),point(b,side),point(b,side,.015),point(a,side,.015));
      }
    }
    const end=path.length-1;
    m.red.quad(point(0,-1),point(0,1),point(0,1,.015),point(0,-1,.015));
    m.red.quad(point(end,1),point(end,-1),point(end,-1,.015),point(end,1,.015));
  };
  for (const s of [-1,1]) {
    const hook:Point[] = [[-.091*s,.238],[.115*s,.422],[.168*s,.443],[.225*s,.431],
      [.266*s,.389],[.277*s,.331],[.252*s,.275]];
    knot([...hook,...hook.slice().reverse().map(([x,y]):Point => [-x,-y])],.076+s*.004);
    knot([[.197*s,.128],[.433*s,-.075],[.489*s,-.105],[.548*s,-.101],[.601*s,-.063],
      [.62*s,0],[.595*s,.066],[.536*s,.106],[.471*s,.097],[.204*s,-.13]],.065+s*.002);
  }

  // The local sign subset lacks 联. Its two components are simple raised
  // strokes in the same plane as the three neighbouring cast characters.
  const line = (text:string,x:number,y:number,width:number,height:number) => {
    const step = width/text.length;
    [...text].forEach((ch,i) => {
      const u=x+(i-(text.length-1)/2)*step;
      if (ch==='联') {
        const p = (a:number,b:number) => f(u+(a-.5)*height,y+(b-.5)*height,.038);
        for (const [a,b,c,d] of [[.02,.925,.47,.925],[.105,.92,.105,.176],[.364,.94,.364,.013],
          [.09,.674,.37,.674],[.096,.418,.37,.418],[.01,.129,.47,.199],[.527,.974,.627,.784],
          [.886,.974,.794,.784],[.47,.759,.949,.759],[.436,.48,.988,.48],[.701,.755,.695,.45],
          [.695,.45,.467,.038],[.695,.45,.977,.038]]) g.beam(p(a,b),p(c,d),.032,m.frame.material,.036);
        return;
      }
      const glyph = new THREE.ExtrudeGeometry(font.generateShapes(ch,1),{
        depth:.039,bevelEnabled:false,curveSegments:1,
      });
      removeCollinearCaps(glyph);
      glyph.computeBoundingBox();
      const bounds = glyph.boundingBox!, size = bounds.getSize(new THREE.Vector3());
      const centre = bounds.getCenter(new THREE.Vector3());
      glyph.translate(-centre.x,-centre.y,0);
      glyph.scale(Math.min(height/size.y,step*.91/size.x),height/size.y,1);
      glyph.translate(u,y,.019);
      onFace(g,f,glyph,m.frame.material);
    });
  };
  line('中国联通',2.022,3.115,2.055,.371);
  line('CHINAUNICOM',1.696,2.73,2.835,.241);
  line('上海分公司北外滩局',1.169,2.053,3.901,.329);
}

function entrance(e:Exchange,font:Font) {
  const {street:f,plan,box,m} = e;
  const end=length(plan[0],plan[1])/2;
  const rect = (x:number,y:number,d:number,w:number,h:number,t:number,mat:Members) =>
    box(f,x,y,d,w,h,t,mat);
  plane(f,m.render,-end,-10.06,.215,podium);
  plane(f,m.render,8.335,end,.215,podium);
  plane(f,m.alloy,-10.06,8.335,3.712,podium);
  // Stagger the plaque and double doors. The glass is behind the stone
  // face; the two handles and thin safety band stay clear of the inscription.
  rect(1.11,1.95,-.106,5.25,3.54,.269,m.alloy);
  inscription(e,font);
  reveal(f,m.frame,3.735,8.335,.215,3.712,.366);
  plane(f,m.blue,3.735,8.335,.215,3.712,-.366);
  rect(6.035,3.553,.007,4.633,.328,.218,m.alloy);
  for (const x of [3.795,8.266]) rect(x,1.95,.011,.15,3.501,.2,m.alloy);
  for (const x of [4.749,6.035,7.321]) rect(x,1.836,-.335,.05,3.257,.104,m.frame);
  rect(6.035,2.977,-.313,4.63,.069,.092,m.frame);
  rect(6.035,1.407,-.252,4.63,.049,.034,m.cool);
  rect(6.035,2.953,-.213,4.34,.026,.159,m.alloy);
  for (const x of [4.749,7.321]) {
    for (const h of [.327,2.84]) rect(x,h,-.277,.194,.165,.107,m.alloy);
    rect(x,.276,-.252,.279,.103,.127,m.frame);
  }
  for (const x of [5.94,6.13]) {
    rect(x,1.31,-.156,.044,.753,.052,m.alloy);
    for (const h of [1.031,1.587]) rect(x,h,-.256,.044,.044,.227,m.alloy);
  }
  reveal(f,m.stone,-10.06,-1.515,.215,3.712,.756);
  for (let j=0;j<6;j++) {
    const w=8.545/6, l=-10.06+j*w;
    plane(f,j<2 || j===5 ? m.cool : m.warm,l,l+w,.215,3.712,-.756);
    if (j) rect(l,1.956,-.161,.097,3.512,.174,m.alloy);
    rect(l+w*.5,2.928,-.723,w-.086,.306,.098,m.canopy);
    rect(l+w*.5,2.772,-.669,w-.069,.037,.081,m.frame);
  }
  rect(-5.788,.74,-.699,8.55,1.071,.298,m.blue);
  rect(-5.788,1.28,-.556,8.56,.086,.369,m.stone);
  for (const h of [.317,1.364,3.12]) rect(-5.788,h,-.074,8.575,.114,.133,m.alloy);
  for (const x of [-10.072,-1.549]) rect(x,2.66,.007,.377,4.931,.266,m.alloy);
  rect(6.035,3.382,-.046,4.24,.043,.125,m.warm);
  // Four brown granite risers starting below the -1.002 m street ground.
  for (let k=0;k<4;k++) {
    const run = 2.68-.31*k, top = -.201+.14*k, bottom = -.396+.011*k;
    const edge = run-.038-.004*k;
    rect(-.628,(top+bottom)/2,edge-run/2,18.53-.008*k,top-bottom,run,m.stone);
    rect(-.628,top-.018,edge+.008,18.541,.035,.044,m.alloy);
  }
  rect(-.628,-.379,2.805,18.69,.093,.548,m.alloy);

  // Point-supported translucent canopy, paired clamp arms and through pins.
  const bays=16, pitch=18.67/bays;
  for (let i=0;i<=bays;i++) {
    const u=-9.963+i*pitch;
    if (i<bays) rect(u+pitch/2,4.77,1.474,pitch-.021,.046,2.99,m.canopy);
    rect(u,4.593,1.443,.055,.174,3.02,m.frame);
    rect(u,4.512,1.448,.134,.048,3.024,m.alloy);
    rect(u,4.611,.044,.217,.351,.134,m.alloy);
    for (const d of [.64,1.774,2.804]) {
      rect(u,4.712,d,.362,.081,.049,m.alloy);
      for (const sign of [-1,1]) rect(u+sign*.142,4.764,d,.066,.117,.091,m.frame);
    }
  }
  rect(-.628,4.762,2.974,18.763,.083,.075,m.alloy);
  rect(-.628,4.479,.079,18.674,.049,.107,m.warm);
}

function rooftop({m,street:f,box}:Exchange) {
  const unit = (x:number,y:number,d:number,w:number,h:number,t:number,mat:Members) =>
    box(f,x,y,d,w,h,t,mat);
  unit(-2.4,59.156,-31.2,7.73,1.56,11.6,m.render);
  unit(-2.4,59.939,-31.2,7.98,.122,11.87,m.alloy);
  for (let j=0;j<6;j++) unit(-2.4,58.672+j*.188,-25.389,5.765,.083,.079,m.frame);
  for (const x of [-5.15,-1.78,1.59,4.96]) {
    unit(x,58.986,-15.266,2.638,1.173,5.315,m.alloy);
    for (let row=0;row<4;row++)
      unit(x,58.656+.193*row,-12.601,2.27,.081,.058,m.frame);
    for (const d of [-16.47,-14.062]) {
      const rim = (j:number,r:number,y:number) =>
        f(x+r*Math.cos(j*Math.PI/8),y,d+r*Math.sin(j*Math.PI/8));
      for (let j=0;j<16;j++) {
        m.frame.quad(rim(j,.971,59.56),rim(j,.971,59.656),rim(j+1,.971,59.656),rim(j+1,.971,59.56));
        m.frame.triangle(f(x,59.656,d),rim(j+1,.971,59.656),rim(j,.971,59.656));
      }
      for (let j=0;j<4;j++) m.alloy.strut(rim(j*2,.991,59.66),rim(8+j*2,.991,59.66),.037);
    }
  }
}

export const bankA09: ShanghaiSite = {
  key:'bankA09',
  ways:[way],
  build(lots,material,font) {
    const e = exchange(lots,material);
    shell(e);
    balconies(e);
    entrance(e,font);
    rooftop(e);
    for (const part of Object.values(e.m)) part.flush();
    return e.group();
  },
};
