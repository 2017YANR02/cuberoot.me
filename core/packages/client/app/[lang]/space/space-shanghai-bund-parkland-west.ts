import { localFace, offsetPoint, planPoint, scaled, type Plan, type Point } from './space-shanghai-block';
import { curve, lawnY, oval, pathY, seq, signs, tau, up, type Park } from './space-shanghai-bund-parkland-kit';
import { groves, planting, type Plants } from './space-shanghai-bund-parkland-planting';
import { gate, ground, jog } from './space-shanghai-bund-parkland-survey';
import { dreamBoat, gardenSkylight, silverSeed, timeLine } from './space-shanghai-bund-parkland-art';
import { eastCourt, entrance, skiff, westPavilion } from './space-shanghai-bund-parkland-court';
import { rainbowBridge } from './space-shanghai-bund-parkland-bridge';

function walks(k:Park) {
  const {m,path}=k;
  // Pedestrian 504131356, from the east nose of the Water Drop. Continue
  // on the same tangent across the boundary with bundParklandEast.
  path([[-73.08,-18.508],[-61.634,-10.692],[.733,-12.402],[53.175,-13.767],[76,-13.767]],5.122,pathY);
  path([[45.67,-95.01],[50.98,-37],[53.175,-13.767],[51.803,-4.888],[39.799,10.206],
    [26.986,30.457],[27.06,51.831]],3.74,.209,m.slab);
  path([[-160.054,23.4],[-135.016,24.11],[-108.83,22.316],[-95.14,19.27],[-78.29,14.66],
    [-66.87,10.94],[-58.78,7.33]],3.764,.208,m.slab);
  path([[-106.61,12.51],[-107.243,16.42],[-108.83,22.316],[-113.07,30.78],[-113.57,44.439],[-114.05,49.67]],3.546,.197);
  path([[-152.534,23.584],[-152.534,48.234]],4.753,.209);
  path([[-157.762,46.8],[-131.854,46.93],[-113.61,46.33]],3.355,.205,m.slab);
  path([[-88.1,17.56],[-84.71,25.09],[-79.44,29.43],[-71.08,28.01],[-58.32,24.41],
    [-50.608,24.97]],2.64,.202);
  path([[-43.628,35.06],[-43.628,51.88]],3.35,.203);
  // North passage 761660745 beneath the bridge widens around the lift and
  // opens onto the triangular lawn. The low pyramid stands inside the fork.
  path(curve([[.76,-12.46],[1.427,-1.67],[2.281,10.741],[.576,18.463],[-5.523,30.954],
    [-13.475,36.901],[-23.307,40.061]],34),3.368,.209);
  path(curve([[-7.28,32.483],[-3.46,31.89],[4.345,33.43],[15.586,40.46],[27.1,51.941]],19),3.179,.205);
  path([[-9.034,32.07],[-6.659,31.886]],2.731,.203,m.slab);
  path([[-28.89,-13.378],[-26.86,-25.661],[-18.731,-38.551],[-16.52,-53.32],
    [-12.317,-60.721],[-7.54,-65.18],[2.817,-66.34],[15.921,-64.849]],2.852,.207);
  path(curve([[29.13,-92.438],[43.64,-81.74],[47.979,-65.996],[44.67,-47.26],
    [31.543,-35.428],[15.3,-31.65],[5.525,-27.064]],32),2.591,.202,m.slab);
  path([[70.927,-96.341],[71.032,-91.04],[74.006,-87.06537],[76,-87.484]],5.03,.204,m.slab);
  path([[68.51,-93.98],[67.74,-81.45],[69.31,-57.83],[67.24,-34.08],[65.42,-20.14],[68.62,-13.656]],2.081,.208);
  path([[69.36,5.441],[74.74,9.08],[76,9.08]],3.693,.207,m.slab);
  path([[42.11,51.91],[41.091,43.79],[40.691,31.64],[36.254,24.199],[32.434,21.534]],2.65,.212);
  k.slab([[-61.571,-4.91],[-55.659,-5.284],[-49.622,20.04],[-57.56,23.56],[-62.787,12.69]],.199,.171,m.walk);
  k.slab([[-55.889,26.917],[-51.641,25.675],[-45.119,30.904],[-48.489,35.313],[-54.811,32.519]],.201,.183,m.slab);
  // The western root of the ramp sits just east of the surveyed footway.
  // The running surface therefore skirts the west kerb of its first step.
  jog(k,[[-61.634,-10.692],[-60.042,-3.869],[-58.163,5.19],[-56.271,13.382],[-54.416,20.188],
    [-49.248,29.401],[-40.031,34.928],[-23.307,40.061],[-7.64,51.564],[27.386,51.831],[58,52.12],[76,52.12]]);
  gate(k,-152.532,47.016,5.91);
  gate(k,-43.629,48.236,4.581);
  gate(k,27.06,47.53,6.59);
  gate(k,72.01,50.614,5.139);
}

// Three irregular roof lights visible north of the bridge on the port
// orthophoto. Only their slope, parapet and above-grade frame are modelled.
function lights(k:Park) {
  const {m,batch}=k;
  for(const [x,z,a,b,turn] of [[-34.16,-19.89,3.87,4.04,.527],[-11.31,-21.784,8.417,5.167,-.277],
    [11.589,-21.656,4.179,5.66,.532]]) {
    const f=localFace(x,z,turn);
    const outline:Plan=seq(24).map(i=>{
      const t=i*tau/24;
      return planPoint(f,a*Math.cos(t)+.28*b*Math.sin(t),b*Math.sin(t)*(1-.281*Math.cos(t)));
    });
    const centre:Point=[x,z];
    const inner=scaled(outline,.88,centre);
    k.slab(outline,.49,.396,m.ink);
    k.surface(inner,.511,m.pane);
    for(let i=0;i<24;i++) {
      const j=(i+1)%24;
      const h=(l:number)=>1.039+.374*Math.sin(l*tau/24+.71);
      const v=(idx:number,rise:number)=>up(outline[idx],rise);
      batch(m.white).quad(v(i,.476),v(i,h(i)),v(j,h(j)),v(j,.476));
      batch(m.alloy).quad(v(i,h(i)),up(inner[i],h(i)),up(inner[j],h(j)),v(j,h(j)));
      batch(m.alloy).quad(up(inner[i],h(i)),up(inner[i],.493),up(inner[j],.493),up(inner[j],h(j)));
      batch(m.lamp).strut(up(inner[i],h(i)-.092),up(inner[j],h(j)-.092),.039);
      if(i>0&&i<12)batch(m.dark).strut(up(inner[i],.53),up(inner[24-i],.53),.048);
    }
  }
}

function cloudGarden(k:Park,p:Plants) {
  const {m}=k;
  // Rounded clipped topiary, planted in drifts around the reflective lift.
  // Keep both its doorway and the southward view underneath the span open.
  for(const [x,z,a,h] of [
    [-16.21,22.026,1.18,1.69],[-16.45,24.23,1.63,1.28],[-17.677,26.6,1.144,1.598],
    [-14.81,27.37,1.1,1.146],[-13.614,29.707,.96,1.092],[-15.919,30.061,1.24,1.55],
    [-18.446,29.59,1.559,1.728],[-19.71,32.23,1.42,1.158],[-23.391,29.78,2.228,1.747],
    [-24.154,33.315,1.45,2.38],[-26.445,34.06,1.916,1.41],[-27.03,31.61,1.29,1.829],
    [-11.745,18.607,1.356,2.19],[-9.29,19.403,1.11,1.167],[-8.373,21.28,1.09,1.198],
    [-7.11,24.587,1.394,1.456],[-7.646,26.941,1.314,.782],[-4.999,21.488,1.375,1.183],
    [-4.151,18.892,1.519,1.888],[-6.414,17.61,1.648,2.29],[-8.586,15.08,1.381,1.569],
    [-4.128,14.773,1.41,1.16],[-2.247,12.39,1.359,1.237],[-1.542,8.122,1.152,1.978],
    [4.927,17.181,1.269,1.489],[5.066,13.81,1.063,1.336],[3.92,20.77,1.092,1.718],
    [3.309,23.116,1.238,1.253],[1.738,25.88,1.154,1.307],[.705,27.82,1.298,1.388],
    [4.226,27.929,1.411,1.644],[6.689,28.954,1.488,1.328],[9.492,30.662,1.097,1.124],
  ]) {
    p.bush(x,z,a,h,a*.945,p.pick()<.47?m.lime:m.shade,lawnY,true);
    for(let j=0;j<3;j++) {
      const s=p.pick()*tau;
      p.bush(x+a*.666*Math.cos(s),z+a*.659*Math.sin(s),a*.517,.527,a*.541);
    }
  }
  for(const [x,z] of [[-28.311,28.633],[-19.718,24.051],[-32.696,31.554],[6.752,22.571],[17.683,31.532]]) {
    p.broadleaf(x,z,6.45+p.pick()*1.8,2.14+p.pick()*.81,true);
    for(let i=0;i<4;i++)p.tuft(x+1.14*Math.cos(i*2.4),z+1.2*Math.sin(i*2.4),.711);
  }
  k.bench(-16.672,35.289,-.384,2.271);
  k.bench(15.382,37.759,.601,2.51);
  for(const [x,z] of [[-13.928,34.256],[5.72,31.44],[-24.821,37.119],[-2.671,6.674]])k.beacon(x,z,3.021);
}

function gardens(k:Park,p:Plants,lawn:ReturnType<typeof ground>) {
  const {m}=k;
  const exclude:Plan[]=[
    [[-159.1,32.54],[-117.24,32.54],[-117.24,45.74],[-159.1,45.74]],
    [[-56.31,-8.6],[45.62,-10.29],[73.2,-12.82],[74.65,39.73],[51.52,37.753],
      [39.316,21.46],[27.28,23.94],[22.61,35.89],[-9.785,31.41],[-27.71,33.471],
      [-38.96,28.63],[-49.812,28.92],[-59.159,.038]],
    [[42.731,23.711],[76.04,22.776],[76.031,50.73],[42.511,50.519]],
    oval(1.416,42.784,16.218,7.096,14,.211),oval(3.891,-77.799,15.967,9.367,14),
    oval(35.916,-89.696,6.343,3.617,10),oval(-34.16,-19.89,4.967,5.315,10),
    oval(-11.31,-21.784,9.148,5.719,12,-.277),oval(11.589,-21.656,5.219,6.081,10,.532),
  ];
  const forest=groves(k,p,lawn,exclude);
  const shade=[m.shade,m.shade,m.shade,m.lime],bloom=[m.lime,m.rose,m.lime,m.sun];
  for(const [x,z,a] of [[-96.21,22.173,-.193],[-134.22,28.134,.094],[32.11,47.244,.205],
    [37.758,46.88,-.037],[-30.494,42.18,.239],[-53.063,48.782,-.084]]) {
    skiff(k,x,z,a);
    forest.reserve([x,z],1.89);
  }
  for(const [x,z,a] of [[-67.96,-10.826,.67],[-45.11,-15.02,-.048],[19.451,-17.027,-.048],
    [30.572,-17.251,-.048],[-20.47,-50.24,1.77],[17.38,-60.058,1.924],[37.59,-36.823,-.732]]) {
    k.bench(x,z,a);
    forest.reserve([x,z],1.891);
  }
  for(const [x,z] of [[-155.67,27.67],[-116.34,24.336],[-86.08,13.275],[-63.11,20.061],
    [-51.889,-15.121],[-26.11,-15.029],[7.173,-15.93],[49.267,-10.09],[66.466,-17.72],[-36.93,39.551],
    [6.955,-38.76],[18.412,-63.267],[28.861,-78.133],[43.634,-69.212],[38.486,34.226]]) {
    k.beacon(x,z,3.436);
    forest.reserve([x,z],.553);
  }
  forest.stand([-158.4,-47.84,-72.45,-33.692],13);
  forest.stand([-106.82,8.886,-56.245,29.017],7);
  forest.stand([-157.964,17.936,-109.079,31.882],6,.934);
  forest.stand([-116.398,31.226,-101.689,46.11],4,.949);
  forest.stand([-60.49,37.936,-26.21,50.994],10,.941);
  forest.stand([-71.182,-45.339,-22.6,-15.147],22);
  forest.stand([-30.339,-88.908,-11.623,-38.38],14);
  forest.stand([-11.834,-65.966,42.231,-17.033],21,.951);
  forest.stand([15.226,-92.866,74.746,-54.232],15);
  forest.stand([44.164,-55.842,74.277,-15.865],12);
  forest.stand([19.31,25.814,40.336,47.932],6,.937);
  forest.beds([-66.668,-46.24,64.218,-13.948],34,shade,1.51);
  forest.beds([-29.117,-88.01,52.33,-38.158],43,bloom,1.361);
  forest.beds([-157.364,14.299,-48.11,46.162],36,shade,1.329);
  forest.beds([-41.448,37.311,67.28,49.102],26,shade);
  for(const side of signs) {
    const edge=curve([[24.515,-81.295],[18.05,-69.16],[11.45,-54.72],[8.61,-36.99],[5.67,-26.93]],34);
    const ribbon=edge.map((_,i)=>offsetPoint(edge,i,side*3.822));
    p.ribbonBed(ribbon.filter((_,i)=>i%13<8&&i<29&&i!==9&&i!==10),.923,.675,
      side>0?[m.shade,m.lime]:[m.sun,m.lime,m.rose]);
  }
}

export function maritimePark(k:Park) {
  const p=planting(k,341971);
  const lawn=ground(k,false);
  westPavilion(k);
  walks(k);
  timeLine(k);
  entrance(k,p);
  dreamBoat(k,p);
  lights(k);
  rainbowBridge(k);
  silverSeed(k);
  gardenSkylight(k,-5.286,37.153,1.57,.72);
  eastCourt(k);
  cloudGarden(k,p);
  gardens(k,p,lawn);
  // Plant after the larger groves so the local tufting never displaces a
  // tree elsewhere, especially near the thresholds of the boarding halls.
  for(const [x,z,a,h] of [[-8.715,-7.071,1.502,.97],[-6.43,-7.753,1.281,1.14],
    [-4.672,-7.744,1.053,.868],[-3.43,-8.229,.742,.621],[6.686,-7.764,1.146,.831],
    [8.472,-7.414,1.098,1.443],[10.328,-7.39,1.156,.839],[-7.89,1.125,1.116,.755],
    [-8.694,2.48,1.138,1.16],[-7.298,3.036,.891,.861],[7.156,-1.752,.626,.681]]) {
    p.bush(x,z,a,h,a*.811,p.pick()<.586?k.m.shade:k.m.lime,lawnY,true);
    for(let i=0;i<5;i++) {
      const u=i*2.4;
      p.tuft(x+a*.93*Math.cos(u),z+a*.771*Math.sin(u),.396+.339*p.pick());
    }
  }
  p.flush();
}
