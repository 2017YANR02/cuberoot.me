import { between, length, type Plan, type Point } from './space-shanghai-block';
import { Plants, leaf } from './space-xuhui-botany';
import { arc, ring } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { cubic, mix, plaza } from './space-xuhui-survey';
import { normal, shifted, type Twin } from './space-xuhui-twins-layout';

const terrace=plaza+.038;
const asphalt=terrace+.024;
const turf=terrace+.081;

export function grounds(p:Plot,border:Plan){
  p.slab('granite-pavers',border,plaza-.379,terrace);
  p.line('blade',border,terrace-.021,.15,.21,true);
}

export function island(p:Plot,boundary:Plan) {
  p.slab('turf',boundary,plaza-.151,turf);
  p.line('steel',boundary,turf-.021,.134,.178,true);
}

function drive(p:Plot,road:Plan,w:number){
  p.strip('steel',road,asphalt-.013,w+.474);
  p.strip('motorcourt',road,asphalt,w);
  // Outer stone bands and the brass reflectors let the drop-off read at
  // both ground and aerial scale, without adding another light source.
  for(const side of [-1,1]) {
    const edge=road.map((v,i)=>shifted(v,normal(road[i-1]??v,road[i+1]??v),side*(w/2-.163)));
    p.strip('blade',edge,asphalt+.018,.092);
    for(let i=0;i<edge.length;i+=3) {
      const [x,z]=edge[i];
      p.box('honey',x,asphalt+.04,z,.213,.047,.119);
    }
  }
}

export function hedge(p:Plot,g:Plants,a:Point,b:Point,w:number){
  const n=normal(a,b),count=Math.ceil(length(a,b)/1.22);
  for(let i=0;i<count;i++){
    const [u,v]=between(a,b,(i+.5)/count);
    const r=mix(.562,.835,p.random())*w;
    g.bush(u,turf-.031,v,r,r*.935,i%7===0);
    const [x,z]=shifted([u,v],n,r*.746);
    g.tuft(i%3===1?leaf.panicle:leaf.silver,x,turf,z,.735,.72,3);
  }
}

export function grove(p:Plot,g:Plants,a:Point,b:Point,n:number,h:number){
  for(let i=0;i<n;i++){
    const [x,z]=between(a,b,(i+.5)/n);
    const scale=.825+.298*p.random();
    g.tree(i%3===1?'camphor':'plane',x,turf,z,h*scale,.384*h*scale);
    for(let j=0;j<7;j++){
      g.tuft(j%4?leaf.privet:leaf.panicle,x+1.314*Math.cos(j),turf,z+1.314*Math.sin(j),1.594,.659,3);
    }
  }
}

function west(p:Plot,g:Plants) {
  grounds(p,[[-600.9,133.647],[-545.085,128.607],[-505.478,105.64],[-444.184,106.2],
    [-441.118,280.76],[-596.691,332.997],[-603.1,190.491]]);
  const forecourt:Plan=[
    ...cubic([-574.093,228.131],[-545.12,246.37],[-530.09,280.74],[-505.139,277.771],17),
    ...cubic([-505.139,277.771],[-476.806,274.512],[-485.262,251.643],[-454.122,248.985],14).slice(1),
    [-450.226,275.082],[-591.224,320.442],[-594.773,232.622],
  ];
  island(p,forecourt);
  const oval=ring(-551.7,277.99,23.14,44,11.08);
  p.slab('steel',oval,turf-.125,turf+.081);
  p.slab('turf',ring(-551.7,277.99,21.62,44,9.878),turf+.061,turf+.148);
  p.line('honey',oval,turf+.113,.092,.119,true);
  p.strip('granite-pavers',cubic([-588.024,310.976],[-565.71,281.378],[-541.296,309.038],[-481.993,274.476],32),turf+.061,2.814);
  hedge(p,g,[-583.142,311.08],[-504.325,286.17],1.099);
  grove(p,g,[-578.52,254.928],[-537.696,265.18],6,6.134);
  grove(p,g,[-583.051,310.728],[-497.96,282.067],7,6.636);

  // Separate drop-offs for the office and hotel entries on Yunjin Road.
  const arcway=arc(-474.57,216.973,11.481,-Math.PI*.5,-Math.PI*1.5,39);
  const path:Plan=[
    ...cubic([-442.459,195.439],[-451.213,195.282],[-456.41,205.492],arcway[0],14),
    ...arcway.slice(1),
    ...cubic(arcway[arcway.length-1],[-461.311,228.509],[-454.921,235.829],[-442.08,236.044],13).slice(1),
  ];
  drive(p,path,6.615);
  const islandPlan:Plan=[
    ...arc(-474.57,216.973,7.07,-Math.PI*.5,-Math.PI*1.5,29),
    [-457.139,224.77],[-453.737,221.802],[-454.681,211.598],[-457.477,209.425],
  ];
  island(p,islandPlan);
  hedge(p,g,[-475.334,210.65],[-458.091,210.386],1.274);
  grove(p,g,[-476.277,216.863],[-455.232,218.112],3,6.62);
  const court:Plan=[
    ...cubic([-444.005,117.939],[-489.608,114.343],[-494.32,146.936],[-507.02,163.174],21),
    ...cubic([-507.02,163.174],[-519.521,178.396],[-502.94,193.505],[-486.531,192.316],20).slice(1),
    ...cubic([-486.531,192.316],[-464.857,190.333],[-449.112,184.212],[-442.811,184.212],16).slice(1),
  ];
  drive(p,court,5.536);
  const lawn:Plan=[[-450.866,123.903],[-448.742,179.546],[-478.092,185.735],
    ...cubic([-485.216,180.664],[-490.362,149.836],[-483.635,122.473],[-464.405,123.621],15)];
  island(p,lawn);
  p.strip('granite-pavers',cubic([-471.899,124.627],[-483.415,132.183],[-474.567,160.242],[-450.669,168.312],17),turf+.042,2.029);
  hedge(p,g,[-450.637,178.351],[-451.904,124.516],1.151);
  grove(p,g,[-455.591,183.37],[-458.66,125.702],6,7.39);
}

function east(p:Plot,g:Plants) {
  grounds(p,[[-409.721,80.789],[-242.21,78.858],[-227.948,91.679],[-206.095,183.525],
    [-342.51,235.41],[-406.127,258.96]]);
  const sweep:Plan=[
    ...cubic([-313.048,197.376],[-304.711,162.451],[-256.435,155.687],[-231.159,145.316],23),
    [-215.51,178.902],[-305.757,213.837],
  ];
  island(p,sweep);
  p.strip('granite-pavers',cubic([-307.845,205.11],[-276.441,174.843],[-274.655,197.51],[-221.257,166.244],24),turf+.024,2.323);
  hedge(p,g,[-219.648,179.426],[-302.731,210.913],1.183);
  grove(p,g,[-302.717,206.996],[-229.287,178.335],7,6.865);
  const circle=arc(-359.197,207.118,12.044,Math.PI*1.22,Math.PI*3.22,40);
  const axis=cubic([-405.6,186.684],[-391.107,193.733],[-385.805,180.349],circle[0],21);
  drive(p,[...axis,...circle.slice(1)],6.395);
  const neck=cubic([-360.78,219.05],[-375.252,220.996],[-384.744,195.203],[-405.544,198.787],20);
  drive(p,neck,6.4);
  p.slab('panel',ring(-359.197,207.118,7.215,28),terrace,terrace+.331);
  p.slab('granite-pavers',ring(-359.197,207.118,6.931,28),terrace+.304,terrace+.421);
  p.band('honey',-359.197,207.118,7.266,terrace+.238,.057,.099,28);
  const lawn:Plan=[
    ...cubic([-396.821,209.439],[-379.827,212.991],[-374.507,245.667],[-342.524,217.204],18),
    [-331.076,202.273],[-317.817,214.968],[-395.766,246.042],
  ];
  island(p,lawn);
  grove(p,g,[-394.784,239.781],[-349.238,224.095],5,5.8);
  hedge(p,g,[-332.39,219.743],[-391.389,242.117],1.272);
  island(p,[[-406.366,96.483],[-401.889,96.352],[-398.305,171.979],[-405.913,172.712]]);
  grove(p,g,[-403.84,99.161],[-402.74,171.17],6,7.58);
}

export function forecourt(p:Plot,t:Twin) {
  p.surface('motorcourt','road',0x635f5a,.029,.851,.033);
  const g=new Plants(p);
  if(t.west)west(p,g);else east(p,g);
  g.flush();
}
