import { avenueTree } from './space-shanghai-avenue';
import { localFace, planPoint, roundedPlan, type Plan } from './space-shanghai-block';
import { frontage, local, pavement, quay } from './space-shanghai-bund-shiliupu-plan';
import type { Shiliupu } from './space-shanghai-bund-shiliupu-kit';

// The north approach follows the diagonal of footway/909084827. Measure
// setbacks perpendicular to the path, leaving room for cross movements.
export const northAxis = localFace(-982.7,2123.8,Math.atan2(200.3,196.4));
export const northPoint=(s:number,d:number)=>planPoint(northAxis,s,d);
export const northBeds:Plan[]=[
  [42,10.8,19,4.3],[87,10.3,16,4.9],[131,11.5,18.6,5.6],
  [181,13.1,22,6.5],[236,15.4,20,8.2],[278,12.6,13,6.6],
].map(([s,d,a,b])=>roundedPlan(localFace(...northPoint(s,d),Math.atan2(200.3,196.4)),a,b,3.5,24));

export const lamps:Plan=[
  ...[15,39,63,87,111,135,159,183,207,231,255,279,303,327].map(s=>northPoint(s,3.64)),
  [-730.8,2383],[-711.8,2393.7],[-690.8,2412.4],[-667.35,2428.62],
  [-646.6,2449.9],[-627.4,2466],[-608.2,2478.2],[-584.9,2501.4],
  [-562.7,2518.2],[-540.9,2528.9],[-517.6,2540.7],[-500.1,2559.8],
  [-487.45,2577.6],[-474,2604.5],[-455.3,2623.6],[-435,2639.8],
  [-412.2,2661.5],[-389.1,2686.8],[-378.1,2699.2],
];

export function camphors({g,m}:Shiliupu) {
  // Positions are individual slots inside the acquired green ribbons.
  // Keep the 16 bollard, gateway axes, canopy and boardwalk view open.
  const crowns:Plan=[
    [-719,2406.5],[-708,2409],[-700.8,2423.1],[-691.2,2425.4],[-682.7,2433.7],
    [-675.4,2441.8],[-679.6,2443.5],[-654.5,2453],[-646,2460.5],[-619.4,2479.4],
    [-625.5,2491.5],[-617.5,2499.7],[-552.8,2529.7],[-538,2535.4],[-497.7,2571.3],
    [-491.5,2583.5],[-528,2599.5],[-517.5,2597.5],[-506,2619.2],[-497.5,2625.7],
    [-486.5,2634.5],[-485.1,2614],[-477,2624],[-469.9,2633.2],
    [-436.7,2669.1],[-425,2674],[-417,2681],[-414,2689.4],[-391.5,2695.5],
  ];
  for(const [i,p] of northBeds.entries()) {
    const a=p[0],b=p[12],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.ceil((span-6)/8);
    for(let j=0;j<count;j++) {
      const t=(j+.5)/count;
      const v=((j+i)%2===0?1:-1)*(1.15+.19*i);
      crowns.push([a[0]+(b[0]-a[0])*t-.71*v,a[1]+(b[1]-a[1])*t+.70*v]);
    }
  }
  crowns.forEach((p,i)=>{
    const [x,y,z]=local(p,pavement(p[1])+.04);
    const width=2.49+.34*(i*7%5),h=3.75+.47*(i*11%7);
    avenueTree(g,[x,y,z,2.72+.12*(i%3),h,width,.92*width,.79,i%4===1?1:0,3260+i],
      m.bark.material,m.leaves.material);
  });

  // Street trees flank the portal. The younger second row has diagonal
  // props and a tie, matching the 2022 approach from Zhongshan Road.
  const angle=Math.atan2(40.3,39.8);
  const axis=localFace(-593.7,2549.25,angle);
  const roadside=[-177,-155,-133,-111,-89,-72,-57,-46,-35,-24,
    20,30,40,52,68,86,104,122,139,151,178];
  const streetTree=(u:number,v:number,i:number,sapling:boolean)=>{
    const p=planPoint(axis,u,v);
    const f=frontage(...p,angle);
    const width=sapling?1.96:3.31+.198*(i%4);
    const h=sapling?3.61:4.35+.23*(i%5);
    avenueTree(g,[...local(p,quay),2.91,h,width,.83*width,angle,sapling?8:i%2,3410+i],
      m.bark.material,m.leaves.material);
    const a=.606,y=quay+.021;
    m.slots.quad(f(-a,y,-a),f(-a,y,a),f(a,y,a),f(a,y,-a),0,0,2*a,1);
    if(sapling) {
      for(const x of [-1,1])for(const z of [-1,1]) {
        m.dark.strut(f(x*.65,y,z*.65),f(x*.116,y+1.851,z*.116),.046);
        m.hedge.strut(f(x*.406,y+.827,z*.406),f(x*.131,y+1.819,z*.131),.057);
      }
      for(const d of [-.137,.137])
        m.dark.strut(f(-.172,y+1.809,d),f(.172,y+1.809,d),.062);
    }
  };
  roadside.forEach((u,i)=>streetTree(u,7.56-u*.014,i,false));
  [-59,-48,49,60,71].forEach((u,i)=>streetTree(u,2.25,i+roadside.length,true));
}
