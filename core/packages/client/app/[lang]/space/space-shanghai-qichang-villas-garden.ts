import { IcosahedronGeometry } from 'three';
import { planPoint, type Face, type Point, type Plan } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { facade, paving, yard, type Works } from './space-shanghai-qichang-villas-frame';
import { turned } from './space-shanghai-qichang-villas-rails';

function wallBay(k:Works,f:Face,start:number,end:number,red:boolean) {
  const {m,box}=k;
  const cap=red?3.683:2.911;
  if(red) {
    box(f,m.brick,start,end,-.019,cap,-.171,.171);
    box(f,m.brick,start-.007,end+.007,cap-.082,cap+.026,-.194,.194);
  } else {
    box(f,m.brick,start,end,-.016,.669,-.151,.151);
    box(f,m.ecru,start,end,.653,2.484,-.138,.138);
    box(f,m.brick,start-.007,end+.007,2.456,2.599,-.159,.159);
    // Short stone balusters, each with a bell foot and narrowed neck,
    // open a strip of sky under the coping all along the street.
    const n=Math.max(2,Math.round((end-start-.37)/.293));
    for(let i=0;i<n;i++){
      const u=start+.185+(end-start-.37)*(i+.5)/n;
      turned(k,m.pale,f(u,2.579,0),[[0,.091],[.061,.047],[.159,.117],[.231,.062],[.266,.078]],6);
    }
    box(f,m.pale,start-.012,end+.012,2.838,cap,-.186,.186);
  }
}

function perimeter(k:Works) {
  const {m,box}=k;
  // Dongfang Road. The tall brick return changes to lower cream panels
  // south of the first house. Keep the east lane and both crossways open.
  const start:Point=[1523.138,883.392],end:Point=[1526.257,947.349];
  const {face:f,w}=facade(yard,start,end);
  const splits=[0,5.766,10.154];
  for(let i=1;i<=14;i++)splits.push(10.154+(w-10.154)*i/14);
  for(let i=0;i<splits.length;i++) {
    const u=splits[i],red=i<=2;
    const high=red?3.784:3.137;
    if(i>0)wallBay(k,f,splits[i-1]+.062,u-.061,red);
    box(f,m.brick,u-.197,u+.197,-.019,high,-.235,.235);
    box(f,m.brick,u-.231,u+.231,.027,.492,-.257,.257);
    for (const [dy,h,d] of [[-.077,.081,.254],[0,.134,.285],[.129,.073,.32]]){
      box(f,m.pale,u-d,u+d,high+dy,high+dy+h,-d,d);
    }
    const a=f(u,high+.194,0);
    const tip=[a[0],a[1]+.092,a[2]] as [number,number,number];
    const q=.304;
    const corners=[[-q,-q],[-q,q],[q,q],[q,-q]];
    for(let j=0;j<4;j++) {
      const [x,z]=corners[j],[v,r]=corners[(j+1)%4];
      k.triangle(m.pale,f(u+x,high+.201,z),f(u+v,high+.201,r),tip);
    }
  }
}

// The avenue tree shader is shared with the existing river walk. Low
// clipped shrubs leave all of the front steps and cross paths visible.
function bed(k:Works,x:number,z:number,w:number,h:number,seed:number) {
  const {g,m}=k;
  const t=Math.min(.586,h*.329),l=x-w*.5,r=x+w*.5,n=z-h*.5,s=z+h*.5;
  const outline:Plan=[[l+t,n],[r-.74*t,n],[r,n+t],[r,s-t],[r-t,s],[l+t,s],[l,s-.76*t],[l,n+.878*t]];
  const points=outline.map(([a,b])=>planPoint(yard,a,b));
  g.extrude({points},paving-.021,.083,m.lawn);
  for(let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length];
    g.beam([a[0],paving+.024,a[1]],[b[0],paving+.024,b[1]],.078,m.pale);
  }
  const count=Math.floor(w/.729);
  for(let i=0;i<count;i++) {
    const x0=l+w*(i+.5)/count;
    const z0=z+.256*h*Math.cos(.82*i+seed);
    const rad=.419+.108*Math.sin(i+seed);
    const high=.312+.134*Math.cos(i*.761+seed);
    g.add(new IcosahedronGeometry(1).scale(rad,high,.88*rad),m.privet,yard(x0,paving+.025+.61*high,z0));
    if((i+seed)%3===0){
      const x1=x0+.132,z1=z0+(z0>z?-.479:.479);
      g.add(new IcosahedronGeometry(1).scale(.276,.224,.191),m.red,yard(x1,paving+.202,z1));
    }
  }
}

function diskLamp(k:Works,x:number,z:number) {
  const {m,g}=k;
  for(let n=0;n<3;n++){
    const a=2*Math.PI*n/3,u=x+Math.cos(a)*.108,v=z+Math.sin(a)*.108;
    g.beam(yard(u,paving,v),yard(u,3.108,v),.038,m.iron);
  }
  for(const [y,d,t,lit] of [[paving,.326,.167,0],[2.627,.253,.173,0],[3.035,.714,.059,1],[3.091,.788,.056,0]]){
    g.beam(yard(x,y,z),yard(x,y+t,z),d,lit?m.light:m.iron,d,true);
  }
}

export function garden(k:Works) {
  const {g,m}=k;
  const court:Plan=[[1521.517,881.657],[1544.632,879.171],[1548.942,948.608],[1524.835,950.147]];
  g.extrude({points:court.map(([x,z])=>planPoint(yard,x,z))},-.024,paving+.024,m.paving);
  perimeter(k);
  const greens=[
    [1530.96,883.116,4.772,1.18],[1539.811,883.055,5.265,2.816],
    [1539.552,889.013,5.473,1.784],[1540.901,894.271,3.166,4.928],
    [1529.429,900.436,5.97,2.057],[1539.457,899.724,5.151,2.253],
    [1532.344,904.177,5.839,1.252],[1540.81,904.069,4.91,1.551],
    [1542.193,913.529,2.077,6.571],
    [1531.139,921.716,6.132,2.973],[1540.722,921.458,4.72,2.312],
    [1536.308,927.22,5.268,2.043],[1542.751,928.017,3.383,2.911],
    [1541.943,933.784,4.769,1.825],
    [1532.896,944.644,6.133,2.024],[1543.744,944.257,4.862,2.334],
  ];
  greens.forEach(([x,z,w,d],i)=>bed(k,x,z,w,d,i));
  for(const [x,z,h,r] of [
    [1540.707,883.206,6.82,1.67],[1538.561,889.172,5.83,1.327],
    [1529.641,900.633,6.39,1.717],[1540.15,899.695,7.12,1.761],
    [1542.49,914.493,6.213,1.305],[1530.858,921.704,6.421,1.588],
    [1541.258,921.23,6.959,1.93],[1542.918,927.795,7.349,1.761],
    [1532.42,944.589,5.761,1.402],[1544.466,944.165,6.433,1.56],
  ])tree(g,yard(x,paving+.042,z),h,r,m.trunk,m.sprays);
  for(const [x,z] of [[1541.374,889.296],[1542.7,904.201],[1542.741,911.264],
    [1542.605,921.82],[1543.878,933.783],[1542.739,944.239]])diskLamp(k,x,z);
}
