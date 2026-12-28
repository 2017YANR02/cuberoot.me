import { lettering, type Face, type Plan } from './space-shanghai-block';
import {
  box, column, deck, downlight, elevation, floor, pane, panel, second, xyz, type Twins,
} from './space-shanghai-bund-marina-twins-kit';

// B13B, the seven-storey China P&I Club building. Keep the indented
// centre bay on the east, the forward silver screen on the south and the
// steps on the north from the site plan. A straight box loses the view
// between the two projecting banks of terracotta blades.
const upper:Plan = [
  [12.7,-62.95],[25.72,-62.95],[25.72,-59.66],[31.8,-59.66],[31.8,-60.62],
  [37.04,-60.62],[37.04,-38.21],[32.78,-38.21],[32.78,-26.44],[33.55,-26.44],
  [33.55,-12.9],[30.51,-12.9],[30.51,-12.27],[15.68,-12.27],[15.68,-12.93],
  [13.5,-12.93],[13.5,-23.8],[14,-23.8],[14,-47],[12.7,-47],
];
// The last three bays of the short east wing step back on the top floor.
// The recessed silver band turns the corner, below the lettering.
const last:Plan = upper.map(([x,z],i)=>[x,i===8||i===9 ? -19.65 : z]);
const intermediate:Plan = [
  [12.7,-59],[32.44,-59],[32.44,-39.2],[31.45,-39.2],[31.45,-16.99],
  [13.5,-16.99],[13.5,-23.8],[14,-23.8],[14,-47],[12.7,-47],
];
const under = floor(3)-.32, parapet = floor(8)+2.184;

// A louvre has a sloping face, an exposed bottom lip and a narrow
// horizontal shadow joint. Only the outer corner bays are lit at night.
function shade({m}:Twins,f:Face,l:number,r:number,y:number,lit:boolean,grey:boolean,height:number) {
  const count=Math.round(height/(grey ? .148 : .265));
  const pitch=height/count, material=grey?m.silver:lit?m.ochre:m.fired;
  pane(m.dark,f,l,r,y,y+height+.038,.096);
  for(let i=0;i<count;i++) {
    const base=y+i*pitch+.032,top=base+pitch-.035;
    const a=f(l,base,.308),b=f(r,base,.308);
    material.quad(b,f(r,top,.217),f(l,top,.217),a);
    (grey?m.zinc:m.trim).quad(a,f(l,base,.107),f(r,base,.107),b);
    if(lit && i===count-1) m.warm.strut(f(l,top,.247),f(r,top,.247),.038);
  }
}

function bank(k:Twins, plan:Plan, i:number, lo:number, storeys:number, top:number) {
  const {m}=k;
  const {face:f,span:w}=elevation(plan[(i+1)%plan.length],plan[i]);
  const main=plan!==intermediate, grey=main&&[2,7,12,18].includes(i);
  const returnWall=w<1.14, bays=Math.max(1,Math.round(w/2.19)), dx=w/bays;
  // A narrow, blind terracotta return closes the west end of the north screen.
  if(main&&i===1) {
    panel(m.trim,f,[w*.5,(top+lo)/2,.044],[w,top-lo,.157]);
    for(let row=0;row<65;row++) {
      const y=lo+(row+.5)*(top-lo)/65;
      panel(m.fired,f,[w*.5,y,.172],[w,(top-lo)/65-.032,.158]);
    }
    for(const u of [.042,w/2,w-.042]) panel(m.silver,f,[u,(lo+top)/2,.284],[.108,top-lo,.092]);
    return;
  }
  const cut=plan===last;
  const base=lo+(cut?1.254:0);
  pane(m.office,f,0,w,base,top,0,bays*2,(top-base)/4.4,23*i,(base-deck-1.6)/4.4);
  if(returnWall) return;
  // A 15 mm recess at the stepped sill keeps the two sets of closed
  // mullion end caps separate. The continuous pane meets the sill below.
  const foot=cut?base+.015:base;
  for(let j=0;j<=bays*2;j++) {
    const x=j*dx*.5;
    if(j%2) {
      panel(m.zinc,f,[x,(top+foot)*.5,.054],[.054,top-foot,.133]);
    } else {
      panel(m.silver,f,[x,(top+foot)*.5,.165],[.077,top-foot,.386]);
      panel(m.zinc,f,[x,(top+foot)*.5,.363],[.118,top-foot,.05]);
    }
  }
  for(let level=0;level<=storeys;level++) {
    const y=lo+level*4.4;
    const high=level===storeys;
    if (high&&!main) break;
    if(!cut || level) {
      const crest=high&&top===parapet;
      const height=crest?top-y-.194:1.028;
      // The south parapet has a continuous recessed glass strip, unlike
      // the tall grille on the projecting north wing.
      if(crest&&i===12) {
        panel(m.zinc,f,[w*.5,y+.305,.138],[w,.058,.237]);
      } else if(grey) {
        shade(k,f,0,w,y+.098,false,true,height);
      } else if(main&&i===5) {
        shade(k,f,0,w-3*dx,y+.098,false,false,height);
        shade(k,f,w-3*dx,w,y+.098,true,false,height);
      } else {
        const hot=main&&[9,10,14].includes(i);
        const reach=hot?Math.min(w,dx*(level===0||high?3:2)):0;
        if(reach>0) shade(k,f,0,reach,y+.098,true,false,height);
        if(reach<w) shade(k,f,reach,w,y+.098,false,false,height);
      }
      for(const h of [y+.039,y+height+.183]) panel(m.silver,f,[w*.5,h,.212],[w+.036,.083,.322]);
    }
    if(high) continue;
    panel(m.zinc,f,[w*.5,y+1.41,.064],[w,.074,.116]);
    for(let j=0;j<bays;j++) {
      const start=j*dx, centre=start+dx*.263;
      m.silver.strut(f(start+dx*.5,y+.182,.329),f(start+dx*.5,y+1.187,.329),.036);
      // Projecting ventilation lights alternate with fixed full-height glass.
      if ((j+i)%2===0) {
        const x0=centre-.218*dx,x1=centre+.218*dx;
        for(const x of [x0,x1]) m.zinc.strut(f(x,y+1.62,.168),f(x,y+4.31,.066),.05);
        m.chrome.strut(f(x0-.038,y+1.62,.168),f(x1+.038,y+1.62,.168),.057,4,.055);
      }
    }
  }
}

function sign({g,m,font}:Twins) {
  const east=elevation(last[10],last[9]).face;
  const south=elevation(last[11],last[10]).face;
  const h=parapet-1.079;
  lettering(g,east,font,'中船保',[3.451,h,.412],6.54,1.49,m.lamp.material,.099);
  for(const x of [1.22,3.45,5.62]) {
    for(const t of [-.47,.47]) panel(m.dark,east,[x,h+t,.392],[1.62,.056,.104]);
  }

  // The south jamb carries the square white-on-red CPI monogram.
  panel(m.red,south,[1.54,h,.437],[2.086,2.035,.13]);
  const stroke=(u:number,v:number,w:number,d:number)=>
    panel(m.lamp,south,[1.54+u,h+v,.542],[w,d,.093]);
  stroke(-.723,0,.271,1.761);
  for(const t of [-.738,.738]) stroke(-.468,t,.554,.277);
  for(const t of [-.467,.467]) stroke(-.215,t,.23,.622);
  stroke(.146,0,.27,1.761);
  stroke(.405,.735,.569,.269);
  stroke(.734,.474,.253,.786);
  stroke(.423,.19,.503,.249);
  stroke(.734,-.476,.253,.817);
}

function colonnade(k:Twins) {
  const {m,g}=k;
  const plinth:Plan = [
    [12.7,-56.5],[29.32,-56.5],[29.32,-39],[27.82,-39],
    [27.82,-19.88],[14,-19.88],[14,-47],[12.7,-47],
  ];
  const soffit=second-.284;
  for(let i=0;i<plinth.length-3;i++) {
    const {face:f,span:w}=elevation(plinth[i+1],plinth[i]);
    const ribs=i===4||i===2;
    const n=Math.max(1,Math.round(w/1.63)), step=w/n;
    // The atrium reception occupies two bays in the east return.
    const begin=i===1?8:0, end=i===3?w-4.5:w;
    pane(ribs?m.trim:m.office,f,begin,end,deck,soffit,0,n,1,35*i);
    if(ribs) {
      for(let h=deck+.072;h<soffit;h+=.144) panel(m.fired,f,[w*.5,h,.111],[w,.096,.144]);
    }
    for(let j=0;j<n;j++) {
      const x=step*(j+.5);
      if(ribs) panel(m.trim,f,[x,(soffit+deck)*.5,.175],[.087,soffit-deck,.081]);
      else panel(m.zinc,f,[x,(soffit+deck)*.5,.038],[.087,soffit-deck,.102]);
    }
    for(const y of [deck+.19,deck+3.58,soffit-.19]) panel(m.silver,f,[w*.5,y,.083],[w,.107,.192]);
  }
  g.extrude({points:intermediate},soffit,second-soffit,m.jacket.material);
  for(let i=0;i<intermediate.length;i++) bank(k,intermediate,i,second,1,under);
  const pier=(x:number,z:number,tall=true)=>column(k,x,z,tall?under+.028:soffit+.023,1.284);
  for(const x of [15.49,23.78,31.76]) pier(x,-14.88);
  for(const z of [-23.21,-31.58]) pier(30.29,z,false);
  for(const z of [-40.17,-48.56,-56.98]) pier(34.28,z);
  for(const x of [15.12,23.62]) pier(x,-17.92,false);
  for(const x of [15.13,23.54]) pier(x,-60.4);
  for(let j=0;j<7;j++) downlight(k,15.08+j*2.69,under-.014,-13.77);
  for(let j=0;j<8;j++) downlight(k,35.64,under-.012,-58.62+j*2.619);
  for(let j=0;j<12;j++) downlight(k,30.85,soffit-.012,-55.89+j*3.22);
  for(let i=0;i<14;i++) {
    const z=-57.73+i*2.897;
    box(m.zinc,[30.983,soffit-.006,z],[2.611,.018,.026]);
    if(i%2) box(m.warm,[30.878,soffit-.013,z+.09],[1.563,.033,.045]);
  }
  for(const x of [16.76,21.35,25.84]) {
    box(m.warm,[x,soffit-.012,-18.62],[3.32,.035,.048]);
  }
  for (const z of [-24.1,-28.9,-33.7]) {
    box(m.zinc,[27.94,deck+1.644,z],[.187,3.288,2.429]);
    for(const d of [-1,1]) {
      const frame=elevation([28.05,z+.566*d+.54],[28.05,z+.566*d-.54]).face;
      pane(m.lowE,frame,0,1.08,deck+.043,deck+3.163,.024);
      for(const h of [.078,3.146]) panel(m.silver,frame,[.54,deck+h,.027],[1.078,.065,.083]);
      m.chrome.strut([28.147,deck+.81,z+d*.098],[28.147,deck+1.96,z+d*.098],.038,8);
      for(const h of [.84,1.93]) m.chrome.strut([28.068,deck+h,z+d*.098],[28.16,deck+h,z+d*.098],.033);
    }
  }
}

function roof({m,g}:Twins) {
  const b=floor(8);
  g.extrude({points:last},b-.25,.273,m.kerb.material);
  for(let i=0;i<last.length;i++) {
    const a=last[i],d=last[(i+1)%last.length];
    m.zinc.quad(xyz(d,b+.019),xyz(d,parapet),xyz(a,parapet),xyz(a,b+.019));
    m.chrome.strut(xyz(a,parapet),xyz(d,parapet),.144,4,.087);
  }
  box(m.vent,[24.32,b+1.78,-51.11],[13.45,3.54,9.92]);
  for(let i=0;i<13;i++) box(m.fired,[24.32,b+.204+i*.252,-46.074],[13.49,.13,.169]);
  for(const x of [20.07,24.32,28.57]) {
    box(m.silver,[x,b+3.735,-51.13],[3.56,.48,4.2]);
    box(m.dark,[x,b+3.997,-51.13],[3.31,.063,3.97]);
    for(let j=0;j<9;j++) box(m.zinc,[x,b+4.05,-52.85+.43*j],[3.29,.058,.112]);
  }
  for(const x of [16.45,29.68]) box(m.hedge,[x,b+.419,-32.3],[1.62,.884,18.32]);
  for(const z of [-17.76,-26.11,-34.46,-42.81]) {
    for(const x of [18.1,28.43]) box(m.chrome,[x,b+1.46,z],[.141,2.93,.148]);
    box(m.chrome,[23.27,b+2.93,z],[11.64,.173,.178]);
  }
  for(let j=0;j<11;j++) {
    box(m.jacket,[17.92+j*1.064,b+3.044,-30.28],[.26,.127,26.7]);
  }
  for(let j=0;j<6;j++) {
    box(m.stone,[23.27,b+3.139,-19.155-j*4.45],[11.582,.097,4.432]);
  }
}

export function seven(k:Twins) {
  colonnade(k);
  k.g.extrude({points:upper},under-.035,.298,k.m.zinc.material);
  const hinge=under+.226+4*4.4;
  box(k.m.silver,[33.21,hinge+1.207,-23.045],[.98,.124,6.802]);
  for(let i=0;i<upper.length;i++) {
    if(i>=7&&i<=9) {
      bank(k,upper,i,under+.226,4,hinge+1.254);
      bank(k,last,i,hinge,1,parapet);
    } else {
      bank(k,upper,i,under+.226,5,parapet);
    }
  }
  roof(k);
  sign(k);
}
