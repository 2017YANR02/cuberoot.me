import { CylinderGeometry, IcosahedronGeometry, ShapeGeometry } from 'three';
import { roundedPlan, localFace, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { box, deck, fillet, local, xyz, type Twins } from './space-shanghai-bund-marina-twins-kit';

// The edges along 442978948 meet the landward lip of the separately authored
// 3.30 m marina walk (survey vertices 14–20 and a shared station on 20–21).
const outer:Plan = [
  [583,70],[643.4801,70],[643.4801,91.5232],[644.6904,126.1824],
  [642.3095,140.3759],[631.4077,152.0754],[614.883,155.4175],
  [582.0682,157.164],[577.1317,139.4506],[566,137.2821],[578,112],
];
const well:Plan = [[8.5,-38.2],[11.69,-38.2],[11.69,-28.1],[8.5,-28.1]];
export const hallFloor = deck+.018;

function paving({m,g}:Twins) {
  const land = outer.map(local);
  // Shared quay and B14 faces already have full-height retaining walls.
  // Terminate the flat top there and close the exposed north-east edge only.
  const base = new ShapeGeometry(shanghaiShape({points:land,holes:[well]}));
  g.add(base.rotateX(-Math.PI/2),m.paving.material,[0,deck,0]);
  const left=local([583,60]),right=local([643.4801,60]);
  const a=xyz(left,.21),b=xyz(right,.21),c=xyz(land[1],deck),d=xyz(land[0],deck);
  m.paving.quad(a,d,c,b,0,0,60.48,10);
  m.kerb.quad(b,c,xyz(land[1],0),xyz(right,0));
  m.kerb.quad(c,xyz(land[2],deck),xyz(land[2],0),xyz(land[1],0));
  m.kerb.quad(b,a,xyz(left,0),xyz(right,0));
  for(const offset of [0,.135,9.82,9.95]) {
    const p=local([583,60+offset]), q=local([643.48,60+offset]), y=.213+.103*offset;
    m.zinc.strut(xyz(p,y),xyz(q,y),.071,4,.014);
  }
  for(const x of [586.3,639.5]) {
    for(let j=0;j<3;j++) {
      const p=local([x+j*.21,60.2]),q=local([x+j*.21,69.72]);
      m.kerb.strut(xyz(p,.233),xyz(q,1.215),.121,4,.012);
    }
  }
  const interior:Plan = [[4.05,-59],[12.7,-59],[12.7,-47],[14,-47],[14,-23.8],[0,-23.8],[0,-36],[4.05,-36]];
  g.extrude({points:interior,holes:[well]},deck-.018,.036,m.marble.material);
  // Only the mouth of the B1 connection is visible at plaza level.
  // Keep everything above the uncut, continuous city ground.
  g.extrude({points:well},.024,.198,m.dark.material);
  for (let i=0;i<well.length;i++) {
    const p=well[i],q=well[(i+1)%well.length];
    m.zinc.quad(xyz(q,.178),xyz(q,hallFloor),xyz(p,hallFloor),xyz(p,.178));
  }
}

export function shrub(k:Twins, x:number,y:number,z:number,r:number, h:number, seed:number) {
  const {m,g}=k;
  for (let j=0;j<6;j++) {
    const a=j*2.4+seed;
    const width=r*(.6+.14*Math.cos(3*a));
    const v=new IcosahedronGeometry(1,0).scale(width,h*(.56+j*.042),width*.84);
    v.rotateY(a);
    g.add(v,j%3?m.hedge.material:m.leaf.material,[x+r*.48*Math.cos(a),y+h*.35,z+r*.48*Math.sin(a)]);
  }
}

function island(k:Twins,x:number,z:number,a:number,b:number,trees:number[],direction=0) {
  const {m,g}=k;
  const f=localFace(x,z,direction);
  const plan=(inset:number)=>roundedPlan(f,a-inset,b-inset,3.1,36);
  g.extrude({points:plan(0)},deck-.02,.232,m.kerb.material);
  g.extrude({points:plan(.036)},deck+.21,.112,m.chestnut.material);
  g.extrude({points:plan(.235)},deck+.316,.17,m.hedge.material);
  const count=Math.ceil(2*a/.76);
  for(let i=1;i<count;i++) {
    const [u,h,v]=f(-a+i*2*a/count,deck+.473,(i%2-.5)*(b-.72));
    shrub(k,u,h,v,.49,.338+.133*Math.sin(i),i);
  }
  for (const t of trees) {
    const [u,,v]=f(t,0);
    const y=deck+.431;
    g.add(new CylinderGeometry(.061,.124,2.4,7),m.trim.material,[u,y+1.2,v]);
    for(let j=0;j<5;j++) {
      const dir=j*2.4+t, h=y+2.46+j*.227;
      const p=u+.65*Math.cos(dir),q=v+.68*Math.sin(dir);
      m.trim.strut([u,y+1.41+j*.097,v],[p,h,q],.067,6);
      shrub(k,p,h,q,.97,.87,j);
    }
  }
}

// Broad prismatic skylight between the colonnades, roughly flush with
// the forecourt. Thin gutters separate the three runs of laminated panes.
function skylight({m,g}:Twins) {
  const shape=fillet([[1.7,-10.7],[12.8,-10.7],[12.8,-1.86],[1.7,-1.86]],[.75,.75,.75,.75]);
  g.extrude({points:shape},deck-.012,.219,m.kerb.material);
  box(m.dark,[7.25,deck+.216,-6.28],[10.42,.047,7.97]);
  for(let j=0;j<3;j++) {
    const z=-9.016+j*2.632;
    for(let i=0;i<8;i++) {
      const x=2.77+i*1.28;
      box(m.sky,[x,deck+.262,z],[1.243,.051,2.585]);
      if (i<7) box(m.zinc,[x+.64,deck+.27,z],[.038,.068,2.6]);
    }
    m.silver.strut([2,deck+.278,z+1.311],[12.5,deck+.278,z+1.311],.053);
  }
  for(const x of [1.99,12.51]) m.silver.strut([x,deck+.27,-10.26],[x,deck+.27,-2.31],.087);
  for(const z of [-10.53,-2.026]) box(m.warm,[7.25,deck+.209,z],[9.3,.014,.045]);
}

export function court(k:Twins) {
  paving(k);
  skylight(k);
  island(k,22.9,-8.83,5.64,1.29,[-2.44],.026);
  island(k,-22.43,-62.6,1.91,4.95,[0]);
  island(k,33.41,-69.78,2.01,5.7,[-.21]);
  const {g,m}=k;
  for (const x of [-9.5,-5.3,-1.1,3.1,7.3,11.5,15.7,19.9,24.1]) {
    box(m.kerb,[x,deck+.001,-72],[.108,.008,14.68]);
  }
  for (const z of [-72.6,-72.29]) box(m.kerb,[5.35,deck+.001,z],[48,.006,.114]);
  for (const x of [-13,-10,17,20,23]) {
    m.zinc.strut([x,deck,-65],[x,deck+.773,-65],.153,10);
    m.chrome.strut([x,deck+.629,-65],[x,deck+.665,-65],.166,10);
    g.add(new CylinderGeometry(.079,.079,.062,10),m.lamp.material,[x,deck+.752,-65]);
  }
}
