import { between, length, offsetPoint, type Plan } from './space-shanghai-block';
import { heading } from './space-xuhui-survey';
import { offset } from './space-xuhui-kit';
import { leaf, type Species } from './space-xuhui-botany';
import { cycleCrest, cycleStart, level, line, local, point, southRamp, up } from './space-shanghai-west-grove-survey';
import type { Grove } from './space-shanghai-west-grove-kit';

type Island = {
  edge:Plan;
  trunks:Plan;
  h?:number;
  shrubSides?:number[];
  stakes?:boolean;
};

// Angular tree plots leave the radiating paths 694647207/8 and
// 694647210...215 open. The short south beds turn back from both
// the raised timber crossing and the route to Longhua's lower deck.
const islands:Island[]=[
  {edge:[[2,23.4],[10.25,23.4],[27.2,56.9],[2,60.7]],
    trunks:[[5,29],[6.5,37],[13.1,39.6],[6.5,46.1],[18,48.5],[10.9,54.3],[21.12,54.7]],shrubSides:[0,3]},
  {edge:[[15.6,22.4],[51,22.4],[41.28,49.1],[36.8,52.73]],
    trunks:[[21,25],[28.2,26.2],[35.75,25.32],[43.66,25.6],[27.43,33],[37,34],[42,31.76],[37.3,43.75]],
    h:.806,shrubSides:[1,3]},
  {edge:[[62,17.7],[84.4,17.4],[96.4,27.8],[94.6,52.4],[47.3,55.4]],
    trunks:[[65,21.8],[74,23.7],[82.7,22.84],[65,32.8],[76.6,32.3],[88.34,31.75],
      [58.8,40.4],[55.2,49.4],[63.13,50.01],[72.6,46.74],[84.23,44],[91.17,48.1]],shrubSides:[0,1,3]},
  {edge:[[105.1,24.61],[124.87,32.76],[137.33,32.78],[143,46.79],[102.2,51.62]],
    trunks:[[108.3,30.8],[110.5,44],[118.83,38.86],[128.3,43],[135.8,38],[116.3,31.44],[137,44.4]],shrubSides:[4,1]},
  {edge:[[98.67,13.25],[113.34,12.98],[118.88,22.09],[115.96,23.34],[100.51,17.49]],
    trunks:[[105.85,15.21],[113.5,17.2]],h:.447,stakes:true},
  {edge:[[122.7,25.82],[144.2,16.61],[148,23.89],[137.91,27.93],[127.1,27.83]],
    trunks:[[131.64,24.67],[141.63,22.5]],h:.492,stakes:true,shrubSides:[2]},
  {edge:[[143.4,31.74],[152.38,28.59],[160.23,29.9],[155.91,46.86],[149.2,46.84]],
    trunks:[[151.74,33.4],[152.12,41.2]],h:.408,shrubSides:[0,1]},
  {edge:[[162.2,12.54],[178.17,12.57],[175.7,20.8]],
    trunks:[[171.66,14.53]],h:.553,stakes:true},
  {edge:[[166.2,26.04],[167.95,21.17],[177.16,26.54],[191.54,21.9],[206.5,27.37],
    [211.49,32.44],[192.78,29.07]],
    trunks:[[171.66,25.32],[185.23,26.7],[191.87,25.12],[198.7,27.12],[204.64,28.88]],shrubSides:[2,3]},
  {edge:[[165.17,30.34],[192.13,33.63],[216.77,38.19],[224.22,36.39],[228.9,44.97],[161.4,46.39]],
    trunks:[[168.27,35.25],[174.85,41.94],[182.99,36.55],[191.2,42.18],[199,38.7],[207.1,42.1],
      [214.14,40.37],[220.46,41.6],[165.95,42.37]],shrubSides:[0,1,4]},
  {edge:[[181.7,13.55],[201.83,13.08],[211.2,15.26],[210.5,22.46],[205,22.4],[192,17.22],[180.02,20.88]],
    trunks:[[185.9,15.67],[199.5,16.4],[206.55,18.54]],stakes:true,h:.389},
  {edge:[[215.3,14.01],[229.32,15.79],[245,31.52],[240.03,44.4],[236.9,44.5],
    [231.47,36.55],[225.19,33.39],[219.44,30],[214.3,23.28]],
    trunks:[[219.05,19.84],[225.8,20.79],[225.4,29.28],[233.14,28.49],[239.7,34.01],[238,40.81]],shrubSides:[5,7]},
  {edge:[[245.5,34.36],[260.99,33.97],[261.67,44.45],[243.55,44.2]],
    trunks:[[248.13,38.11],[256.29,39.28]],stakes:true},
  {edge:[[267.9,34.87],[300.25,34.44],[303.14,39.75],[299.9,50.4],[291.22,53.16],
    [287.5,45.33],[270.33,44.54]],trunks:[[273.22,39.93],[280.53,39.19],[287.92,39.3],
      [295.4,38.15],[295.79,46.88],[289.8,44.18]],h:.361,shrubSides:[0,1,2,3]},
];

function island(p:Grove,{edge,trunks,h=.304,stakes=false,shrubSides=[]}:Island,index:number) {
  const ring=line(edge);
  p.surround('precast',ring,.189,h);
  p.cap('turf',ring,h);
  p.line('precast',ring,h+.021,h>.38 ? .287 : .163,.084,true);
  const species:Species[]=['camphor','plane','lime','camphor','plane'];
  for(let j=0;j<trunks.length;j++) {
    const pt=point(...trunks[j]), [x,z]=pt;
    const height=stakes?5.733+p.random()*1.421:6.47+p.random()*3.29;
    const width=height*((stakes ? .284 : .353)+.119*p.random());
    p.flora.tree(species[(index*3+j)%species.length],x,h,z,height,width,stakes,j===0&&index%4===1);
    if(!stakes && (index+j)%3===1) {
      const [bx,bz]=offset(x,z,index+.28*j,.884,.152);
      p.flora.bush(bx,h,bz,.818,.718,j%4===2);
    }
    p.light.shade(up(pt,h),width*.767,width*.728,.28,.67);
  }
  for(const i of shrubSides) {
    const a=ring[i],b=ring[(i+1)%ring.length],t=heading(a,b);
    const n=Math.floor(length(a,b)/.893);
    for(let j=0;j<n;j++) {
      const centre=between(a,b,(j+.56)/n);
      const [x,z]=offset(...centre,t,0,.718+p.random()*.37);
      if((i+j+index)%4===0) {
        p.flora.bush(x,h,z,.54+p.random()*.5,.651+p.random()*.283,j%3===0);
      } else {
        const tile=[leaf.silver,leaf.blade,leaf.panicle,leaf.pink,leaf.verbena][(i+j+index)%5];
        p.flora.tuft(tile,x,h,z,1.16,.494+p.random()*.38,4);
      }
    }
  }
}

// The taller plane trees line the avenue, with gaps for the two radial
// paths and both crossings. The survey includes only the park-side row.
function avenue(p:Grove) {
  const rows:Island[]=[
    {edge:[[1,66.51],[29.3,63.1],[32.71,66.87],[1,70.29]],trunks:[[5.4,67.91],[14.2,66.95],[23,65.41]]},
    {edge:[[44.8,61.87],[94,59.42],[94,63.5],[44.2,66.47]],trunks:[[48,64.4],[58.2,63.1],[68.8,63.03],[79.9,62.27],[89.1,61.58]]},
    {edge:[[101.28,58.14],[134.4,53.98],[135.58,61.89],[101.13,63.04]],trunks:[[105.52,60.11],[115.56,59.48],[125.64,58.9],[132.36,57.9]]},
    {edge:[[142.11,53.42],[182.44,51.69],[181.34,59.61],[144.04,61.31]],trunks:[[145.8,57.53],[155,56.82],[164,56.02],[173.3,55.87]]},
    {edge:[[188,51.95],[227.98,51.55],[228.25,57.53],[189.59,59.14]],trunks:[[191.1,55.29],[200.3,55.02],[209.6,54.71],[219.55,54.57]]},
    {edge:[[237.3,51.11],[274.55,51.6],[274.25,56.24],[237.12,57.72]],trunks:[[240.8,54.54],[250.28,54.2],[259.67,53.99],[269.5,53.84]]},
  ];
  rows.forEach((row,i)=>island(p,{...row,shrubSides:[0]},i+2));
  // Match the two surveyed corners at the end of Long Museum's 3.9 m
  // footpath, then settle back to plaza level along OSM 694647204.
  const walk=[local(-3785.062785,7778.834198),local(-3799.5,7818.4),local(-3802.6,7827.2),
    local(-3821,7877.9),local(-3822.3,7883),local(-3830.7,7916.7),local(-3834.7,7930.9),
    local(-3835.6,7933.8),local(-3838.4,7941.4),local(-3850.1,7972.7),local(-3865.3,8013.7),
    local(-3876,8042.8),local(-3882.8,8061.1)];
  const corner=(d:number)=>offsetPoint(walk,1,d);
  p.quad('precast',up(local(-3783.289565,7779.645486),.267),up(local(-3786.836005,7778.022909),.267),
    up(corner(1.95),.225),up(corner(-1.95),.225));
  p.ribbon('precast',walk.slice(1),.225,3.9,0,corner);
  // OSM 465844509 continues beyond both ends of this patch.
  const from=local(-3891.6,8053);
  const {high,low}=southRamp(from,local(-3906.5,8048.3));
  const cycle=[cycleCrest(0),local(-3810.6,7819),local(-3842.2,7907.7),from,high(0)];
  p.ribbon('cycle',cycle,.221,2.72,0,cycleCrest,high);
  p.ramp('cycle',2.72,cycleStart,cycleCrest,.025,.221);
  p.ramp('cycle',2.72,high,low,.221,.025);
  for(const side of [-1,1])p.ribbon('line',cycle,.228,.053,side*1.29,cycleCrest,high);
  for(const s of [16,52,81,106,139,159,187,203,228,246,261]) {
    const d=s<42?61.18:s<90?59.58:s<130?55.72:51.15;
    const pt=point(s,d), t=heading(point(s-1,d),point(s+1,d));
    p.lantern(pt);
    if(s>95&&s<230) p.seat(point(s+3.21,d+.135),t,3.694);
  }
}

function steps(p:Grove) {
  // Four shallow nosings project out from the high garden wall. There
  // is a continuous level bypass at each end, alongside the diagonal paths.
  const first=15.63,last=50.96;
  for(let i=0;i<4;i++) {
    const rise=.149*(1+i),d=20.825+.45*i;
    const a=point(first,d),b=point(last,d);
    p.stick('precast',a,b,level+rise/2-.003,rise+.006,.451);
    p.stick('flags',point(first,d-.167),point(last,d-.167),level+rise+.004,.009,.082);
    if(i===2) {
      for(const s of [18.72,27.46,36.2,44.94]) {
        p.beam('amber',up(point(s-.83,d-.231),level+rise-.067),up(point(s+.83,d-.231),level+rise-.067),.03);
        p.light.lamp(up(point(s,d-.9),level+rise),2.29,.341);
      }
    }
  }
  for(const s of [21.7,31.83,42.4]) {
    const a=point(s-2.1,22.39),b=point(s+2.1,22.39);
    p.stick('plank',a,b,.889,.073,.379);
  }
}

export function gardens(p:Grove) {
  islands.forEach((plot,i)=>island(p,plot,i));
  avenue(p);
  steps(p);
}
