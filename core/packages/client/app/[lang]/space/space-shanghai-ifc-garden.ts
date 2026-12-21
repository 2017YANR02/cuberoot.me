import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import type { MallMaterials } from './space-shanghai-ifc-mall';
import { between,front,length,localFace,panel,ribbon,wall,type block,type Plan,type Point } from './space-shanghai-block';
import { plantMaterial,tree } from './space-shanghai-planting';

// The glazing strip follows the inner U on the mapped upper floor.
// [ridge east, south, horizontal offsets to first eave] in scene metres.
// The section and the lawns are fitted to the oblique overview, not surveys.
const ridge:[number,number,number,number][]=[
  [-130.5,1654.0,2.505,0.125],[-130.64,1656.8,3.306,0.165],[-130.75,1659.0,3.715,0.186],
  [-130.86,1661.2,4.148,-0.256],[-130.37,1664.0,4.472,-0.783],[-129.88,1666.8,4.507,-1.281],
  [-129.0,1669.0,4.327,-1.731],[-128.12,1671.2,4.194,-2.063],[-126.907,1673.253,4.012,-2.37],
  [-125.693,1675.307,4.012,-2.371],[-124.48,1677.36,3.882,-2.591],[-123.16,1679.12,3.728,-2.796],
  [-121.84,1680.88,3.728,-2.796],[-120.52,1682.64,3.515,-3.048],[-118.747,1684.413,3.295,-3.295],
  [-116.973,1686.187,3.295,-3.295],[-115.2,1687.96,3.007,-3.584],[-113.0,1689.5,2.672,-3.818],
  [-110.8,1691.04,2.488,-3.946],[-108.653,1692.253,2.293,-4.056],[-106.507,1693.467,2.293,-4.057],
  [-104.36,1694.68,2.126,-4.151],[-101.5,1696.0,1.953,-4.231],[-98.64,1697.32,1.555,-4.415],
  [-96.4,1697.88,1.13,-4.521],[-94.16,1698.44,1.13,-4.521],[-91.92,1699.0,0.574,-4.66],
  [-89.5,1699.0,0.0,-4.66],[-87.08,1699.0,-0.42,-4.66],[-84.0,1698.44,-0.834,-4.585],
  [-80.92,1697.88,-1.222,-4.514],[-78.5,1697.0,-1.593,-4.379],[-76.08,1696.12,-2.638,-3.999],
  [-73.98,1693.88,-3.4,-3.187],[-71.88,1691.64,-4.098,-2.442],[-71.0,1689.0,-4.171,-1.39],
  [-70.12,1686.36,-3.791,-1.389],[-69.0,1683.56,-3.793,-1.517],[-67.88,1680.76,-4.252,-1.701],
  [-66.76,1677.96,-4.06,-1.713],[-65.587,1675.32,-3.834,-1.704],[-64.413,1672.68,-4.101,-1.823],
  [-63.24,1670.04,-4.261,-1.887],[-62.19,1667.66,-4.264,-1.881],[-61.14,1665.28,-4.264,-1.881],
  [-60.09,1662.9,-4.264,-1.881],[-59.04,1660.52,-4.266,-1.874],[-58.013,1658.173,-4.27,-1.867],
  [-56.987,1655.827,-3.948,-1.728],[-55.96,1653.48,-3.518,-1.539],[-54.98,1651.24,-3.087,-1.351],
  [-54.0,1649.0,-2.657,-1.162]
];
const lawns:Plan[]=[
  [[-184.72,1641.39],[-145.6,1640.4],[-151.2,1658.7],[-150.7,1675.06],[-140.1,1688.2],[-129.5,1692.83],[-125.7,1705.27],[-123.1,1728.03],[-177.1,1729.5],[-181.4,1725.6]],
  [[-113.2,1632.6],[-83.3,1639.1],[-72.78,1646.0],[-81.76,1661.35],[-85.37,1665.6],[-83.2,1671.2],[-76.98,1673.03],[-81.4,1677.5],[-93.5,1680.3],[-105.68,1677.03],[-108.5,1671.11],[-105.31,1667.5],[-109.1,1658.4],[-112.02,1658.9],[-109.5,1653.9],[-114.64,1646.52]],
  [[-55.82,1690.31],[-38.04,1677.72],[-41.61,1708.45],[-54.54,1716.63]],
  [[-109.6,1716.1],[-94.5,1720.0],[-81.13,1724.09],[-64.0,1717.06],[-53.4,1722.5],[-69.35,1742.55],[-101.8,1734.51]]
];

export function ifcGarden(g:CityGeometry,upper:Plan,anchor:Point,base:number,kit:MallMaterials,
  finish:ReturnType<typeof block>['finish']) {
  const {metal,steel,grey,white,clear,warm}=kit;
  const relative=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
  const sky=finish('azure roof',0x547989,.641,.148,.287);
  const grass=finish('green roof',0x58754c,.034,.846,.124);
  const turf=finish('lawn',0x437045,.032,.792,.111);
  const bark=finish('bark',0x5c432c,.01,.823,.134);
  const leaves=plantMaterial(finish('sprays',0xffffff,0,.819,.022));
  const top=base+5.04;
  g.extrude({points:upper},top-.367,.367,metal);
  for(let i=0;i<upper.length;i++){
    const a=upper[i],b=upper[(i+1)%upper.length];
    const glass=[0,1,2,9,10,12,13,17,18,22,23,24,25,26,28,31,32,33,34].includes(i);
    const face=front(b,a),w=length(a,b),n=Math.ceil(w/2.38);
    wall(g,[b,a],base-.021,top-.18,glass?grey:metal,undefined,false);
    panel(g,face,[w,.201,.256],[0,top-.093,.029],white);
    for(let j=0;j<n;j++){
      const x=(j/n-.5)*w;
      panel(g,face,[.079,4.931,.209],[x,base+2.491,.031],steel);
      if(glass&&!(j%2))panel(g,face,[.814,.117,.173],[x+.418,top-.26,.113],warm);
    }
  }
  const rows=ridge.map(([x,z,dx,dz])=>{
    const [u,v]=relative([x,z]);
    return [1,.5,0,-.5,-1].map((t):Vec3=>[u+dx*t,top+.046+1.314*(1-t*t),v+dz*t]);
  });
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    for(let j=1;j<row.length;j++)g.beam(row[j-1],row[j],.094,steel);
    if(i===0||i===rows.length-1){
      const foot=row.map(([x,,z]):Vec3=>[x,top-.047,z]);
      ribbon(g,foot,row,clear);
    }
    if(!i)continue;
    const last=rows[i-1];
    ribbon(g,row,last,sky);
    for(let j=0;j<row.length;j++)g.beam(last[j],row[j],.085,steel);
  }
  for(const lawn of lawns){
    const points=lawn.map(relative);
    g.extrude({points},base-.023,.196,grass);
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length];
      if(length(a,b)<9.6)return;
      const [x,z]=between(a,b,.5);
      tree(g,[x,base+.166,z],2.918,1.41,bark,leaves);
    });
  }
  const axis=localFace(...relative([-165.72,1681.3]),Math.atan2(1,.045));
  panel(g,axis,[56.3,.076,23.6],[0,base+.174,0],turf);
  for(let i=0;i<12;i++)panel(g,axis,[.145,.046,23.62],[56.3*(i/11-.5),base+.221,0],white);
  for(let i=0;i<5;i++)panel(g,axis,[56.32,.047,.134],[0,base+.231,23.6*(i/4-.5)],white);
}
