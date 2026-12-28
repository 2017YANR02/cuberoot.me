import * as THREE from 'three';
import { front, localFace, sides, type Plan } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { both, series, type Bay, type Chartered } from './space-bund-chartered-kit';

// The early stone parapet is in front of the glazed, lightweight roof addition.
// Set it back enough for a person to walk from the dining room to the balustrade.
function diningRoom(c: Chartered) {
  const { m, g, view } = c;
  const f = view(localFace(0,2.512,Math.PI));
  const bays: Bay[] = [];
  for (const j of [-1,0,1]) for (const k of [-1,0,1]) {
    const x = j*5.343+k*1.378;
    const door = j===0 && k===0;
    const a=door?23.476:23.707;
    bays.push([x,.958,a,26.481]);
    if (!door) f.sash(x,25.085,-.172,.964,2.785,m.glass,2,[.29,.589,.798],.046);
    else {
      // Clear the sixth-floor sill-to-head opening onto the central balcony.
      f.box(x,26.209,-.221,.96,.548,.048,m.glass);
      f.box(x,25.935,-.197,1.023,.063,.124,m.iron);
    }
    f.box(x,26.553,.038,1.146,.125,.137,m.course);
  }
  f.course(-8.418,8.418,23.494,27.864,.003,.343,bays,m.stone);
  for (const s of both) f.box(8.152*s,25.847,.058,.454,4.536,.307,m.course);
  for (const [h,w,d] of [[27.675,17.38,.329],[27.932,17.471,.431],[28.091,17.671,.651]]) {
    f.box(0,h,.078,w,.171,d,h<27.8?m.under:m.course);
  }
  f.prism([[-8.596,28.17],[8.596,28.17],[0,29.445]],-.446,.512,m.granite);
  for (const s of both) {
    f.line([0,29.202],[s*7.187,28.179],.116,.084,.226,m.under);
    f.line([0,29.426],[s*8.773,28.175],.142,.144,.397,m.relief);
    f.line([0,29.614],[s*8.799,28.364],.056,.185,.716,m.course);
  }
  f.disc(0,29.697,.024,.307,.408,m.course,16);
  f.disc(0,29.697,.265,.18,.12,m.granite,16);
  const upper: Plan=[[-8.42,2.52],[8.42,2.52],[8.42,4.475],[14.745,4.475],
    [19.143,30.795],[13.92,47.37],[-3.167,50.645],[-10.965,11.86],[-13.907,9.905],
    [-14.221,4.475],[-8.42,4.475]];
  sides(upper,(a,b,i,w)=>{
    if(i===0)return;
    const side = view(front(a,b));
    const count=Math.floor(w/2.416);
    const windows: Bay[]=[];
    for (const j of series(count)) {
      const x=(j+.5-count/2)*(w-.907)/count;
      // Keep both wing lintels and the outer pair of sashes. The inner
      // pair opens to the two dining terraces, one on either side.
      const door = (i===2 && j===1) || (i===9 && j===0);
      const dining = i===2 || i===9 || (i===3 && j>=4);
      windows.push([x,1.243,door?23.456:23.895,26.463]);
      if (door) {
        side.box(x,26.184,-.212,1.267,.568,.046,m.glass);
        side.box(x,25.903,-.163,1.263,.072,.117,m.iron);
        for (const s of both) side.box(x+s*.597,25.036,-.163,.058,2.866,.117,m.iron);
      } else {
        const pane = dining ? m.glass : j%3===0 ? m.blue : m.amber;
        side.sash(x,25.178,-.177,1.25,2.589,pane,2,[.389,.719]);
      }
    }
    side.course(-w/2,w/2,23.456,27.661,0,.283,windows,m.stone);
    side.box(0,27.647,.074,w+.112,.213,.264,m.course);
  });
  g.extrude({points:upper},27.646,.282,m.slate);
  sides(upper,(a,b,index,w)=>{
    if(index===0 || index===1 || index===upper.length-1) return;
    const side = view(front(a,b));
    const steps=Math.ceil(w/1.996);
    const guard = index===2 || index===7 || index===8 || index===9;
    side.box(0,28.026,-.042,w,.274,.167,m.granite);
    side.box(0,29.096,-.076,w+.023,.068,.074,m.roof);
    if (guard) side.box(0,28.591,-.097,w,.973,.058,m.glass);
    else for(const y of [28.459,28.796]) side.box(0,y,-.096,w,.041,.047,m.roof);
    for (let i=0;i<steps;i++) side.box(w*(i/steps-.5),28.557,-.069,.055,1.084,.067,m.iron);
  });
  g.box([16.384,.13,9.475],[0,26.985,7.442],m.under);
  // Side returns and the modern glass guard sit just behind the original grille.
  for (const s of both) {
    f.box(s*10.929,24.024,2.379,7.654,.981,.044,m.glass);
    f.box(s*10.929,24.535,2.362,7.662,.064,.094,m.roof);
    for(const i of series(6)) f.box(s*(7.172+i*1.518),24.021,2.414,.051,1.042,.064,m.roof);
    f.box(s*14.703,24.031,.162,.063,1.016,4.344,m.glass);
    f.box(s*14.697,24.587,.163,.093,.054,4.381,m.roof);
  }
}

// The terrace above the pediment looks north to the Peace Hotel. A low
// lounge occupies the view side. A single step leads up to the standing tables.
function highTable(c: Chartered, x: number, z: number, yaw: number, three = false) {
  const { g, m } = c;
  const floor = 28.122;
  function round(r: number, r2: number, h: number, y: number, mat: THREE.Material) {
    g.add(new THREE.CylinderGeometry(r,r2,h,12),mat,[x,y+floor,z]);
  }
  round(.158,.323,.038,.02,m.roof);
  round(.043,.052,.981,.524,m.iron);
  round(.408,.296,.166,1.067,m.cobalt);
  round(.414,.414,.02,1.154,m.blue);
  round(.066,.064,.095,1.212,m.light);
  for (const side of three ? [0,2.0944,-2.0944] : [0,Math.PI]) {
    const t = side + yaw;
    const chair = c.view(localFace(x-.77*Math.sin(t),z+.77*Math.cos(t),t));
    for (const i of both) {
      for (const j of both) {
        g.beam(chair.f(.239*i,floor,.236*j),chair.f(.187*i,floor+.74,.19*j),.023,m.black);
      }
      chair.box(0,floor+.285,.212*i,.423,.021,.019,m.iron);
      chair.box(.212*i,floor+.285,0,.02,.025,.406,m.iron);
    }
    chair.box(0,floor+.747,0,.487,.063,.477,m.black);
    chair.box(0,floor+.794,-.015,.465,.06,.432,m.cushion);
    const back = new THREE.CylinderGeometry(.319,.299,.304,8,1,true,-1.353,2.706);
    chair.add(back,m.iron,0,floor+.932,-.037);
    chair.box(0,floor+1.073,.214,.415,.144,.148,m.cushion);
    for(const j of both) chair.box(.253*j,floor+.972,.049,.044,.059,.251,m.iron);
  }
}

function lounge(c: Chartered, x: number, z: number, yaw: number, width: number) {
  const { g, m } = c;
  const f = c.view(localFace(x,z,yaw));
  f.box(0,28.171,0,width,.259,.729,m.black);
  const n=Math.round(width/.81);
  for (let i=0; i<n; i++) {
    const u=((i+.5)/n-.5)*width;
    f.box(u,28.373,.041,width/n-.023,.164,.717,m.silk);
    f.add(new THREE.BoxGeometry(width/n-.025,.537,.161).rotateX(-.158),m.granite,u,28.553,-.299);
  }
  for (const sign of both) {
    f.box((width/2+.036)*sign,28.399,.007,.101,.446,.888,m.roof);
    f.add(new THREE.BoxGeometry(.385,.329,.143).rotateX(-.278).rotateZ(.225*sign),
      m.cushion,(width/2-.296)*sign,28.593,-.103);
  }
  f.box(0,28.155,.361,width,.029,.052,m.cove);
  const w=width*.57;
  f.box(0,28.235,1.111,w-.153,.425,.485,m.bronze);
  f.box(0,28.458,1.111,w,.049,.616,m.relief);
  g.add(new THREE.CylinderGeometry(.059,.076,.139,9),m.light,f.f(w*.21,28.55,1.159));
  for (const j of [1,2]) f.add(new THREE.CylinderGeometry(.036,.027,.123,7),m.glass,-.247,28.546,.929+j*.136);
}

function terraceFloor(c: Chartered) {
  const { g,m }=c;
  const shape:Plan = [[-8.19,2.826],[8.161,2.826],[8.161,4.698],[14.473,4.698],
    [15.896,12.598],[-10.83,12.598],[-10.775,11.677],[-13.766,9.803],[-13.913,4.694],[-8.19,4.694]];
  g.extrude({points:shape},27.915,.109,m.walnut);
  g.box([20.665,.138,5.395],[1.845,28.053,9.432],m.walnut);
  g.box([20.661,.036,.033],[1.844,28.067,6.723],m.cove);
  for (let i=0;i<20;i++) {
    g.add(new THREE.CylinderGeometry(.028,.038,.014,6),m.light,[-7.928+i*1.023,28.125,7.052]);
  }
  for (const [x,z,yaw,three] of [
    [-6.93,8.445,.14,true],[-3.734,8.79,-.408,false],[-.871,8.55,.63,true],
    [3.042,8.76,-.332,false],[6.12,8.461,.46,true],[9.32,8.742,-.28,true],
  ] as const) highTable(c,x,z,yaw,three);
  for (const x of [-5.924,-2.205,2.462,5.905]) lounge(c,x,3.471,.0,x===-5.924?2.922:2.483);
  lounge(c,-12.925,7.605,-Math.PI/2,3.286);
  lounge(c,13.999,7.397,Math.PI/2-.161,3.632);
  // The white stone nose and the flagstaff interrupt the glass parapet.
  for (const side of both) {
    for (const i of series(4)) {
      const x=side*(1.989+i*1.821);
      g.box([1.815,1.064,.042],[x,28.533,2.738],m.glass);
      g.box([.042,1.191,.057],[x+side*.889,28.525,2.761],m.iron);
    }
    g.box([7.28,.071,.084],[side*4.711,29.108,2.731],m.roof);
    g.box([.09,.991,1.806],[side*8.301,28.544,3.623],m.glass);
    g.box([.087,.072,1.817],[side*8.318,29.109,3.62],m.iron);
  }
  // The terrace is shielded from the service yard by a louvred screen.
  g.box([4.047,1.588,.154],[-8.919,28.756,12.523],m.black);
  for(const i of series(12)) g.box([4.121,.059,.091],[-8.923,28.108+.115*i,12.408],m.walnut);
  const sign = c.view(localFace(-10.423,10.784,Math.PI+.598));
  sign.box(0,29.796,.065,3.391,3.699,.251,m.granite);
  sign.box(0,31.655,-.049,3.656,.122,.649,m.relief);
  sign.box(0,31.592,.171,3.576,.062,.087,m.cove);
  sign.box(0,29.852,.213,2.964,2.869,.128,m.walnut);
  sign.disc(.67,29.949,.29,.362,.085,m.light,20);
  for(const s of both) sign.box(1.351*s,29.649,.302,.074,2.404,.055,m.bronze);
}

function terrace(c: Chartered) {
  const { g,m }=c;
  // Wrap-around restaurant, glazed wind screens and a narrow river-side deck.
  const room: Plan=[[-6.731,12.493],[13.464,12.493],[16.428,29.063],[-2.307,33.177]];
  sides(room,(a,b,i,w)=>{
    const f=c.view(front(a,b));
    const n=Math.floor(w/2.641);
    for (let j=0; j<n; j++) {
      const x=((j+.5)/n-.5)*w;
      f.sash(x,30.103,-.065,w/n,4.35,i===0||j%3===0 ? m.amber : m.blue,1,[.786],.054);
    }
    f.box(0,32.284,.046,w+.251,.205,.896,m.roof);
    f.box(0,32.188,.345,w,.065,.103,i===0?m.cove:m.under);
    if(i===0){
      for(const s of both) {
        f.box(s*6.934,30.08,.329,.147,3.911,.682,m.bronze);
        f.box(s*6.934,30.047,.678,.037,3.813,.038,m.cove);
      }
      f.box(0,31.39,.433,13.877,.264,1.46,m.iron);
      f.box(0,31.271,1.162,13.875,.052,.046,m.cove);
      for(const j of [-2,-1,0,1,2])f.add(new THREE.CylinderGeometry(.115,.127,.094,10),m.light,j*2.393,31.225,.787);
    }
    f.box(0,28.105,.04,w,.342,.124,m.iron);
  });
  g.extrude({points:room},32.283,.244,m.roof);
  g.box([15.934,1.592,9.839],[3.412,33.286,19.862],m.granite);
  g.box([16.138,.143,10.064],[3.412,34.116,19.862],m.roof);
  for (const s of both) {
    g.box([15.413,1.246,.103],[3.412,33.273,19.862+s*4.962],m.under);
    for(let j=0;j<7;j++)g.box([15.307,.072,.136],[3.412,32.751+j*.172,19.862+s*5.061],m.roof);
  }
  for (const x of [-2.022,1.068,4.158,7.248]) {
    g.box([2.42,.753,1.612],[x,32.895,13.696],m.roof);
    for (const s of both) {
      g.add(new THREE.CylinderGeometry(.437,.483,.116,14),m.iron,[x+s*.542,33.324,13.706]);
    }
  }
  terraceFloor(c);
  for (const x of [5.518,9.814,13.475])for (const z of [34.91,40.74]) {
    g.box([2.971,.97,4.115],[x,28.417,z],m.granite);
    for (const s of both) {
      const centre=z+1.003*s;
      g.add(new THREE.CylinderGeometry(.821,.847,.118,16),m.iron,[x,28.958,centre]);
      for(let j=-3;j<=3;j++){
        const depth=.2*j;
        g.box([1.98*Math.sqrt(.695-depth*depth),.044,.057],[x,29.029,centre+depth],m.roof);
      }
      g.box([.055,.037,1.611],[x,29.067,centre],m.roof);
    }
  }
}

export function charteredRoof(c: Chartered, plan: Plan) {
  const { g,m }=c;
  diningRoom(c);
  terrace(c);
  sides(plan,(a,b,_,w)=>{
    if(Math.min(a[1],b[1]) < 2 && Math.max(a[1],b[1]) < 3)return;
    const f=c.view(front(a,b));
    f.box(0,23.872,.042,w,.71,.246,m.stone);
    f.box(0,24.243,.034,w+.13,.083,.34,m.relief);
  });
  // Flag is held high on the setback above the central tympanum.
  bundFlag(g,c.finish,[0,27.963,3.035],8.833,2.196);
}
