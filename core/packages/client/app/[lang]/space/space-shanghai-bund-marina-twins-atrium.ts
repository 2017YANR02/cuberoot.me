import { CylinderGeometry, DoubleSide, OctahedronGeometry } from 'three';
import type { Vec3 } from './space-state';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { escalator, rotaryDoor } from './space-shanghai-tower-fittings';
import { railing } from './space-shanghai-walkway';
import { box, deck, downlight, floor, pane, panel, second, type Twins } from './space-shanghai-bund-marina-twins-kit';
import { hallFloor, shrub } from './space-shanghai-bund-marina-twins-court';

// The suspended curtain links B13A and B13B. The ETFE apex at +48.60
// in the curtain-wall drawings uses the +7.50 survey datum of the quay.
const ridge=deck+41.1, eaves=ridge-.87;
const fittings=({g,m}:Twins)=>({
  g, bronze:m.zinc.material, trim:m.silver.material, seal:m.dark.material,
  glass:m.clear.material, light:m.warm.material,
});

function endGlazing(k:Twins, south:boolean) {
  const {m}=k;
  const f=south?localFace(0,-23.8,0):localFace(12.7,-59,Math.PI);
  const w=south?14:8.65, columns=south?10:6, head=hallFloor+3.65;
  pane(m.clear,f,0,w,head,eaves);
  for(let i=0;i<=columns;i++) {
    const u=w*i/columns;
    panel(m.silver,f,[u,(head+eaves)*.5,-.044],[.046,eaves-head,.122]);
    panel(m.zinc,f,[u,(head+eaves)*.5,-.122],[.074,eaves-head,.039]);
  }
  for(let i=0;i<=17;i++) {
    const y=head+i*(eaves-head)/17;
    panel(m.silver,f,[w*.5,y,-.044],[w,.052,.124]);
    if(i%2===0) {
      panel(m.zinc,f,[w*.5,y,-.182],[w,.129,.21]);
      for(let j=1;j<columns;j++) {
        const u=w*j/columns;
        panel(m.chrome,f,[u,y,.044],[.139,.135,.066]);
        m.silver.strut(f(u,y,-.233),f(u,y-.281,-.072),.036);
      }
    }
  }
  panel(m.zinc,f,[w*.5,head-.122,-.068],[w,.244,.405]);
  panel(m.warm,f,[w*.5,head-.213,.143],[w,.03,.027]);
  const fixed=(a:number,b:number)=>{
    pane(m.clear,f,a,b,hallFloor,head-.232);
    for(const u of [a,b]) panel(m.silver,f,[u,hallFloor+1.71,0],[.111,3.42,.176]);
    for(const h of [.089,3.244]) panel(m.zinc,f,[(a+b)*.5,hallFloor+h,0],[b-a,.114,.128]);
    for(const h of [1.071,1.144]) panel(m.chrome,f,[(a+b)*.5,hallFloor+h,.004],[b-a,.027,.012]);
  };
  if(south) {
    // A clear pass door on the west side bypasses the two fixed turnstiles.
    fixed(0,1.17); fixed(3.69,4.08); fixed(6.97,7.35); fixed(10.24,14);
    for (const x of [5.525,8.795]) rotaryDoor(fittings(k),[x,-23.8],hallFloor,3.426,1.396,Math.PI*.5);
    openLeaves(k,f,1.17,3.69);
    panel(m.zinc,f,[12.17,hallFloor+1.69,0],[.086,3.38,.17]);
  } else {
    fixed(0,2.87); fixed(5.78,w);
    openLeaves(k,f,2.87,5.78);
  }
}

function openLeaves({m}:Twins,f:Face,l:number,r:number) {
  const reach=(r-l)*.456;
  for (const x of [l+.084,r-.084]) {
    const foot=f(x,hallFloor,0), tip=f(x,hallFloor,-reach);
    const leaf=localFace(foot[0],foot[2],Math.atan2(tip[2]-foot[2],tip[0]-foot[0]));
    pane(m.clear,leaf,.027,reach,hallFloor+.026,hallFloor+3.275);
    for(const u of [.049,reach]) panel(m.chrome,leaf,[u,hallFloor+1.654,0],[.06,3.278,.063]);
    for (const h of [.047,3.246]) panel(m.silver,leaf,[reach*.5,hallFloor+h,0],[reach,.089,.072]);
    for (const s of [-1,1]) {
      const a=reach-.194;
      m.chrome.strut(leaf(a,hallFloor+.764,s*.119),leaf(a,hallFloor+1.723,s*.119),.033,8);
      for(const h of [.791,1.704]) m.chrome.strut(leaf(a,hallFloor+h,0),leaf(a,hallFloor+h,s*.122),.031,6);
    }
  }
}

// Pillow strips change span at the two offsets of the court. Four-sided
// patches are tessellated in both directions for a shallow double curvature.
function roof({m}:Twins) {
  m.membrane.material.side=DoubleSide;
  const runs = [[0,14,-23.8,-36,5],[4.05,14,-36,-47,4],[4.05,12.7,-47,-59,5]];
  for(const [l,r,z0,z1,n] of runs) {
    for(const x of [l,r]) {
      const bottom=x===l?eaves-.505:floor(8)+1.15;
      box(m.zinc,[x,eaves-.323,(z0+z1)*.5],[.256,.628,z0-z1]);
      if(x===r) {
        const f=localFace(x,z0,-Math.PI*.5);
        pane(m.clear,f,0,z0-z1,bottom,eaves);
        for(let j=0;j<n;j++) {
          const z=z0+(z1-z0)*j/n;
          box(m.zinc,[x,(bottom+eaves)*.5,z],[.166,eaves-bottom,.137]);
          m.zinc.strut([x,bottom,z],[x,eaves,z+(z1-z0)/n],.126);
        }
      }
    }
    for(let j=0;j<n;j++) {
      const at=(u:number,t:number):Vec3=>[
        l+(r-l)*u,eaves+.441*Math.sin(Math.PI*u)+.413*Math.sin(Math.PI*t)*Math.sin(Math.PI*u),
        z0+(z1-z0)*(j+t)/n,
      ];
      for(let v=0;v<8;v++) {
        const a=v/8,b=(v+1)/8;
        m.silver.strut(at(a,0),at(b,0),.137,4,.18);
        for(let q=0;q<4;q++) {
          const c=q/4,d=(q+1)/4;
          m.membrane.quad(at(a,c),at(b,c),at(b,d),at(a,d));
        }
      }
      box(m.chrome,[(r+l)*.5,eaves-.134,z0+(z1-z0)*j/n],[r-l,.215,.135]);
      for(const t of [.25,.5,.75]) m.zinc.strut(at(t,0),[l+(r-l)*t,eaves-.141,z0+(z1-z0)*j/n],.058);
    }
  }
  const returnGlass=(x:number,z:number,angle:number,w:number,y:number)=>{
    const f=localFace(x,z,angle);
    pane(m.clear,f,0,w,y,eaves);
    for(let i=0;i<=4;i++) panel(m.zinc,f,[w*i/4,(eaves+y)/2,0],[.095,eaves-y,.123]);
    for(let h=y;h<eaves;h+=2.2) panel(m.silver,f,[w/2,h,0],[w,.065,.087]);
  };
  returnGlass(4.05,-59,Math.PI*.5,7.41,deck);
  returnGlass(14,-47,Math.PI,1.3,floor(8)+1.15);
  // Triangular end lites below the shallow crown of the two terminal bows.
  for(const [l,r,z] of [[0,14,-23.8],[4.05,12.7,-59]]) {
    const end=(u:number,h:number):Vec3=>[l+u*(r-l),eaves+h,z];
    for(let i=0;i<8;i++) {
      const a=i/8,b=(i+1)/8;
      const p=end(a,.441*Math.sin(Math.PI*a)),q=end(b,.441*Math.sin(Math.PI*b));
      if(i) m.clear.triangle(end(a,0),p,q);
      if(i!==7) m.clear.triangle(q,end(b,0),end(a,0));
      if(z===-59) m.silver.strut(p,q,.137,4,.18);
    }
  }
}

function bridge(k:Twins,y:number) {
  const {m,g}=k;
  const l=4.05,r=14,z=-44.29,half=1.462;
  box(m.stone,[(l+r)/2,y-.211,z],[r-l,.422,half*2]);
  for(const side of [-1,1]) {
    const v=z+side*half;
    box(m.zinc,[(l+r)/2,y-.198,v],[r-l,.364,.115]);
    box(m.warm,[(l+r)/2,y-.331,v+side*.066],[r-l-.148,.042,.034]);
    railing(g,m.chrome.material,[[l+.043,y,v],[r-.043,y,v]],1.183,1.86,m.clear.material);
    const face=localFace(side>0?l:r,z,side>0?-Math.PI*.5:Math.PI*.5);
    panel(m.zinc,face,[0,y+1.574,.251],[2.218,3.15,.276]);
    for(const d of [-1,1]) {
      panel(m.sky,face,[d*.511,y+1.522,.404],[.989,2.992,.043]);
      panel(m.chrome,face,[d*.093,y+1.254,.495],[.031,.89,.067]);
      for(const h of [.853,1.661]) panel(m.silver,face,[d*.093,y+h,.45],[.033,.038,.088]);
    }
  }
  for(let j=0;j<4;j++) downlight(k,l+1.299+2.462*j,y-.429,z);
}

function lowerLanding(k:Twins) {
  const {m,g}=k;
  for(const x of [9.319,10.879]) {
    const path=(dx:number,h:number):Vec3[]=>[
      [x+dx,.228+h,-35.827],[x+dx,.228+h,-36.024],
      [x+dx,hallFloor+h,-38.176],[x+dx,hallFloor+h,-38.965],
    ];
    escalator(fittings(k),[path(0,0),path(.694,.963),path(-.694,.963)],6);
    box(m.zinc,[x,hallFloor+.017,-38.601],[1.3,.034,.837]);
    for(let i=0;i<8;i++) box(m.dark,[x,hallFloor+.035,-38.262-i*.087],[1.26,.009,.024]);
  }
  const run:Vec3[]=[[8.389,hallFloor,-38.8],[8.389,hallFloor,-27.97],[11.797,hallFloor,-27.97],[11.797,hallFloor,-38.8]];
  railing(g,m.chrome.material,run,1.13,1.55,m.clear.material);
  for(let j=0;j<3;j++) {
    const x=8.624+j*1.478;
    m.dark.strut([x,.21,-35.815],[x,.219,-28.26],.137);
  }
}

function seat(k:Twins,x:number,z:number,yaw:number) {
  const {g,m}=k;
  const f=localFace(x,z,yaw),y=hallFloor;
  for (const u of [-1,1]) for(const v of [-1,1]) {
    m.trim.strut(f(u*.276,y-.006,v*.241),f(u*.214,y+.342,v*.184),.063);
  }
  g.add(new CylinderGeometry(.379,.397,.169,14),m.leather.material,[x,y+.389,z]);
  g.add(new CylinderGeometry(.404,.383,.079,14),m.chestnut.material,[x,y+.279,z]);
  const shell=(i:number,h:number,inset=0) => {
    const a=(i-5)*.388, r=.388+h*.062-inset;
    const top=.667+.236*Math.cos(a);
    return f(Math.sin(a)*r,y+.281+(top-.281)*h,-Math.cos(a)*r);
  };
  for(let j=0;j<10;j++) {
    const a=shell(j,0),b=shell(j,1),c=shell(j+1,1),d=shell(j+1,0);
    const w=shell(j,0,.051),q=shell(j,1,.051),s=shell(j+1,1,.051),t=shell(j+1,0,.051);
    m.chestnut.quad(a,b,c,d);
    m.leather.quad(w,t,s,q);
    m.champagne.quad(b,q,s,c);
    if(!j) m.trim.quad(a,w,q,b);
    if(j===9) m.trim.quad(d,c,s,t);
  }
}

function waiting(k:Twins) {
  const {m,g}=k;
  for(const [x,z] of [[2.24,-30.65],[20.69,-37.84],[24.73,-43.93]]) {
    const radius=1.213;
    for (let i=0;i<3;i++) {
      const t=Math.PI*(i*.67+.1);
      seat(k,x+Math.sin(t)*radius,z+Math.cos(t)*radius,Math.PI-t);
    }
    g.add(new CylinderGeometry(.37,.387,.074,18),m.marble.material,[x,hallFloor+.408,z]);
    m.trim.strut([x,hallFloor,z],[x,hallFloor+.397,z],.17,10);
    g.add(new CylinderGeometry(.284,.299,.042,12),m.trim.material,[x,hallFloor+.021,z]);
    g.add(new CylinderGeometry(.086,.062,.201,8),m.stone.material,[x,hallFloor+.54,z]);
    for (let j=0;j<5;j++) {
      const a=j*2.4+x;
      const ux=x+.117*Math.cos(a),vz=z+.117*Math.sin(a),h=hallFloor+.747+.098*Math.cos(j);
      m.hedge.strut([x,hallFloor+.572,z],[ux,h,vz],.009);
      const leaf=new OctahedronGeometry(1).scale(.048,.091,.014).rotateZ(-.842).rotateY(-a);
      g.add(leaf,j%2?m.hedge.material:m.leaf.material,[ux+.041*Math.cos(a),h+.041,vz+.041*Math.sin(a)]);
    }
  }
  for(const [x,z] of [[1.11,-34.26],[13.11,-26.36],[27.71,-46.163]]) {
    g.add(new CylinderGeometry(.365,.275,.654,12),m.stone.material,[x,hallFloor+.318,z]);
    shrub(k,x,hallFloor+.664,z,.419,.675,x);
  }
}

// Public side of the lobby only. The reception furniture and finishes
// are estimated from the seat groups and lift core on the plaza plan.
function lobby(k:Twins) {
  const {g,m}=k, head=second-.278;
  // Narrow border courses follow the vestibule and the two turns of the
  // atrium. Keep the floor clear at both accessible side doors.
  for(const [x,z0,z1] of [[.38,-35.55,-24.18],[4.45,-58.7,-36.32],
    [12.27,-58.7,-46.59],[13.65,-34.5,-24.18],[28.83,-46.58,-39.33],[27.3,-38.6,-34.98]]) {
    for(const off of [0,.106]) {
      box(off?m.trim:m.kerb,[x+off,hallFloor+.001,(z0+z1)*.5],[off ? .024 : .106,.011,z1-z0]);
    }
  }
  const room:Plan=[[14,-47],[29.31,-47],[29.31,-39],[27.802,-39],[27.802,-34.5],[14,-34.5]];
  g.extrude({points:room},deck-.027,.045,m.marble.material);
  g.extrude({points:room},head-.154,.157,m.stone.material);
  for (const z of [-46.98,-34.54]) {
    const north=z===-46.98;
    const l=north?12.706:14.006, r=north?29.316:27.816;
    const width=r-l, count=Math.round(width/1.042), x=(l+r)*.5;
    const face=z+(north ? .096 : -.096);
    box(m.marble,[x,(head+deck)*.5,z],[width,head-deck,.189]);
    for (let j=1;j<count;j++) box(m.trim,[l+width*j/count,(head+deck)*.5,face],[.028,head-deck,.012]);
    box(m.champagne,[x,hallFloor+.096,face],[width-.064,.171,.072]);
    box(m.warm,[x,head-.233,face],[width-.087,.061,.037]);
  }
  for(const [z0,z1,x] of [[-34.54,-19.88,14],[-59,-47,12.7]]) {
    const f=localFace(x,z0,Math.PI*.5);
    pane(m.office,f,0,z1-z0,deck,head,0,Math.round((z1-z0)/1.5),1);
    for(let z=z0;z<z1;z+=1.496) box(m.silver,[x-.049,(deck+head)*.5,z],[.184,head-deck,.088]);
  }
  // The windows beside the seats face east over the yacht berths.
  pane(m.clear,localFace(29.32,-39,-Math.PI*.5),0,8,deck,head);
  pane(m.clear,localFace(27.82,-34.5,-Math.PI*.5),0,4.5,deck,head);
  box(m.kerb,[28.566,(head+deck)*.5,-39],[1.51,head-deck,.174]);
  for(let i=0;i<10;i++) {
    const x=14.84+1.424*i;
    box(m.zinc,[x,head-.157,-40.74],[.021,.019,i<9?12.19:12.02]);
  }
  for(let i=0;i<9;i++) {
    box(m.trim,[20.956,head-.157,-46.438+1.43*i],[13.61,.021,.017]);
  }
  for(const x of [17.53,25.3]) {
    box(m.warm,[x,head-.173,-40.74],[.17,.056,11.174]);
    for(let i=0;i<4;i++) downlight(k,x+1.37,head-.169,-45.22+i*2.88);
  }
  box(m.chestnut,[20.29,(head+deck)*.5,-45.619],[7.16,head-deck,2.68]);
  for(const x of [18.688,21.879]) {
    box(m.trim,[x,hallFloor+1.621,-44.153],[2.729,3.29,.324]);
    for(const d of [-1,1]) box(m.silver,[x+d*.566,hallFloor+1.534,-43.968],[1.108,3.045,.066]);
    box(m.dark,[x,hallFloor+3.35,-44.121],[.651,.174,.072]);
    box(m.warm,[x,hallFloor+3.35,-44.073],[.148,.096,.037]);
    for(const s of [-1,1]) box(m.chrome,[x+s*1.154,hallFloor+1.56,-43.89],[.047,3.161,.067]);
    box(m.silver,[x+1.253,hallFloor+1.238,-43.965],[.162,.41,.091]);
    for(const y of [1.159,1.306]) box(m.lamp,[x+1.253,hallFloor+y,-43.915],[.072,.046,.023]);
  }
  box(m.chestnut,[15.39,hallFloor+.514,-38.846],[1.2,1.035,4.394]);
  box(m.marble,[15.389,hallFloor+1.073,-38.846],[1.375,.115,4.552]);
  for(let i=0;i<32;i++) box(m.trim,[14.776,hallFloor+.513,-40.933+i*.135],[.072,.963,.038]);
  box(m.warm,[14.743,hallFloor+.966,-38.85],[.058,.038,4.325]);
  for(const z of [-40.52,-37.409]) {
    box(m.trim,[15.683,hallFloor+1.15,z],[.24,.04,.316]);
    box(m.zinc,[15.673,hallFloor+1.31,z],[.105,.321,.098]);
    box(m.dark,[15.594,hallFloor+1.492,z],[.067,.319,.542]);
    box(m.sky,[15.632,hallFloor+1.491,z],[.024,.267,.499]);
    box(m.dark,[15.909,hallFloor+1.143,z],[.161,.031,.412]);
  }
  for(const [x,z0,z1] of [[.146,-35.74,-24.031],[4.195,-51.3,-36.24],[13.871,-34.378,-23.876]]) {
    box(m.zinc,[x,hallFloor+.121,(z0+z1)/2],[.158,.219,z1-z0]);
    box(m.warm,[x,hallFloor+.236,(z0+z1)/2],[.133,.027,z1-z0]);
  }
  waiting(k);
}

export function atrium(k:Twins) {
  endGlazing(k,true);
  endGlazing(k,false);
  roof(k);
  // The award documents confirm the connection, but the B13 typical
  // plan does not show repeated upper crossings. Model one link at the
  // shared lower podium level and leave the office floors private.
  bridge(k,second);
  lowerLanding(k);
  lobby(k);
}
