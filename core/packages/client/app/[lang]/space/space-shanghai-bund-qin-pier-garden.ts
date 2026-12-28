import { tree } from './space-shanghai-planting';
import { spanDeck } from './space-shanghai-walkway';
import { yard, type Pier } from './space-shanghai-bund-qin-pier-kit';
import type { Vec3 } from './space-state';

// The 4 m service spur (1370138602) connects the two access roads.
// Retain the original through routes underneath the raised crosswalks.
function spur({g,m,box}:Pier) {
  const route:Vec3[]=[
    [-3.736,yard-.009,16.211],[-3.73,.068,16.844],[-3.715,.068,18.8024],
    [-3.698,.068,20.824],[-3.67,.068,24.4031],[-3.5648,.068,36.2043],
    [-3.638,.068,41.1078],[-3.658,.068,42.8],
  ];
  const edge=(s:number)=>route.map(([x,y,z]):Vec3=>[x+s*2,y,z]);
  spanDeck(g,m.floor,edge(1),edge(-1),.081);
  for (let i=-3;i<=3;i++) {
    box(m.plaster,-3.717+i*.529,.071,18.806,.23,.01,3.334);
  }
  // The east side of the last station touches the lower stair nose.
  box(m.stone,-1.456,.057,40.824,.417,.13,3.914);
}

// Interpolated centres of 1370138603, kept at least a full 3.4 m clear.
// The gaps are the existing cross streets and the elevated bridge supports.
const beds=[
  [[-98.42,28.88],[-95.816,27.687],[-84.651,26.198],[-78.296,25.354]],
  [[-72.121,25.282],[-69.061,25.595],[-62.214,27.318],[-56.844,29.98],[-48.895,31.775],
    [-40.595,31.66],[-29.409,30.971],[-20.917,30.551],[-11.964,28.619],[-6.555,25.868]],
  [[-.951,24.96],[2.421,25.645],[6.561,26.488]],
  [[13.71,27.488],[17.731,28.051],[22.617,30.09]],
];

export function pierGarden(k:Pier) {
  const {g,m,post} = k;
  spur(k);
  for (const axis of beds) {
    for (const sign of [-1,1]) {
      const near:Vec3[]=[],far:Vec3[]=[];
      axis.forEach(([x,z],j)=>{
        const end=sign>0?38.781:21.329;
        const inset=(j===0 || j===axis.length-1) ? .347 : 0;
        const outer=z+(1.797+inset)*sign;
        near.push([x,.146,Math.min(outer,end-sign*inset)]);
        far.push([x,.146,Math.max(outer,end-sign*inset)]);
        if(Math.abs(outer-end)<2.02 || inset) return;
        // Clusters break at the paths, leaving the road and footway free.
        for (let i=-1;i<=1;i++) {
          const r=.723+.132*Math.sin(i+x);
          post(m.green,x+i*1.169,(outer+end)/2+.129*Math.cos(x+2*i),.121,.799+.234*Math.sin(z+i),r,r*.667,5);
        }
      });
      spanDeck(g,m.green,near,far,.177);
    }
  }
  for (const [x,z,h,r] of [[-89.31,34.683,6.81,2.87],[-63.13,34.707,7.21,3.28],[-49.765,24.621,6.977,2.791],
    [-34.19,35.412,5.897,2.986],[-20.869,24.191,5.88,2.693],[-12.36,34.77,6.805,3.15],
    [16.279,23.987,6.38,2.444]]) {
    tree(g,[x,.133,z],h,r,m.walnut,m.leaves);
  }
}
