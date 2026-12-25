import type { Point, Plan } from './space-shanghai-block';
import type { Plants } from './space-xuhui-botany';
import { facade } from './space-xuhui-elements';
import { segment } from './space-xuhui-dome-mall-common';
import { garden } from './space-xuhui-lumina-planting';
import type { Plot } from './space-xuhui-plot';
import { between, cubic, heading, plaza, right } from './space-xuhui-survey';

function driveway(p:Plot){
  const straight:Plan=[[-309.107,290.49],[-283.96,353.53],[-272.1,382.82],[-268.117,396.584]];
  const lane:Plan=[
    [-297.07,319.21],[-242.68,297.27],
    ...cubic([-239.82,296.17],[-229.16,292.16],[-211.07,291.51],[-201.14,288.46],8),
    ...cubic([-174.78,280.39],[-162.32,276.57],[-152.85,280.88],[-148.37,293.39],10),
    ...cubic([-135.13,327.77],[-131.59,337.14],[-131.75,346.11],[-130.92,355.79],8),
    ...cubic([-130.61,358.09],[-130.13,364.28],[-126.55,367.36],[-116.06,367.16],6),
  ];
  const y=plaza-.169;
  // Public carriageways are at -.64. Split the private forecourt into
  // three raised pavements around one lower, continuous asphalt bed.
  // This avoids laying overlapping strips through the turning circle.
  const north:Plan=[[-167.28,239.01],[-160.18,237.89],[-154.12,239.55],[-149.636,244.471],[-116.786,325.35]];
  const south:Plan=[[-115.619,379.88],[-117.71,388.18],[-122.62,392.942],[-130.017,395.915]];
  const west:Plan=[[-274.97,396.65],[-279.74,392.2],[-317.438,300.361],[-317.19,295.471]];
  const nw:Point=[-313.25,291.907],ne:Point=[-304.964,288.797];
  const sw:Point=[-272.401,396.627],se:Point=[-263.833,396.53];
  const edge=(w:number):Plan=>lane.map(([x,z],i)=>{
    const a=heading(lane[i-1]??lane[i],lane[i+1]??lane[i]);
    return [x-w*Math.sin(a),z+w*Math.cos(a)];
  });
  const outer=edge(-3.586).slice(1);
  const inner=edge(3.586).slice(1);
  // The parking spur is aligned to the central pair of columns in the
  // inclined northern façade. Keep the full width clear of planting.
  inner.splice(8,2,[-206.081,293.399],[-202.655,303.735],[-191.969,300.571],[-195.351,290.463]);
  p.slab('asphalt',[nw,ne,...north,...south,se,sw,...west],-.769,y);
  p.slab('granite-pavers',[nw,[-288.1,355.189],[-276.285,384.36],sw,...west],y-.003,plaza);
  p.slab('granite-pavers',[ne,...north,...outer.reverse(),[-290.718,312.801],[-293.191,312.341],[-295.087,312.462]],y-.006,plaza);
  p.slab('granite-pavers',[[-289.992,324.013],[-289.333,321.692],[-288.186,319.487],...inner,...south,se,
    [-267.914,381.28],[-279.82,351.871]],y-.009,plaza);
  for(const s of [-1,1])p.strip('silver',edge(s*3.34).slice(1),y+.017,.104);
  for(const [a,b,d] of [
    [straight[0],straight[1],8.4],[straight[1],straight[2],0],[lane[0],lane[1],6.1],
    [lane[10],lane[11],.84],[lane[21],lane[22],.37],
  ] as [Point,Point,number][]){
    const f=segment(p,a,b);
    for(let j=d+1;j<f.width-1;j+=5.418)f.box('silver',j-f.width/2,y+.017,0,2.83,.012,.126);
  }
  for(const [x,z,t] of [[-293.409,330.14,-.381],[-275.44,374.733,-.381],[-160.768,282.849,1.909]]){
    for(let j=-4;j<=4;j++)p.box('silver',x+.839*j*Math.cos(t),y+.021,z+.839*j*Math.sin(t),.381,.01,2.697,t);
  }
}

function streetLights(p:Plot){
  for(const [a,b,count] of [
    [[-272.6,391.94],[-131.42,391.022],6],
    [[-123.01,368.57],[-123.583,323.93],3],
    [[-123.99,319.14],[-151.643,252.292],3],
    [[-175.34,249.54],[-303.7,295.82],5],
  ] as [Point,Point,number][]){
    for(let i=0;i<count;i++){
      const [x,z]=between(a,b,(i+.42)/count);
      p.lamp(x,plaza,z,heading(a,b)+right,5.621);
    }
  }
}

function paving(p:Plot,a:Point,b:Point,w:number,rows:number){
  const f=segment(p,a,b);
  for(let j=0;j<rows;j++){
    const t=-w*.5+w*(j+.5)/rows;
    const y=plaza+.006;
    for(let i=-f.width/2+(j%2)*.68;i<=f.width/2-1.249;i+=1.343){
      if(p.random()>.302)continue;
      p.quad('basalt',f.at(i,y,t-.298),f.at(i,y,t+.298),f.at(i+1.336,y,t+.298),f.at(i+1.336,y,t-.298));
    }
  }
}

function treeWell(p:Plot,x:number,z:number,t=0){
  const f=facade(p,x,z,t);
  f.box('basalt',0,plaza+.016,0,1.863,.077,1.863);
  f.box('verge',0,plaza+.043,0,1.526,.061,1.526);
  for(const s of [-1,1]){
    const y=plaza+.077;
    const a=(u:number,v:number)=>f.at(s*u,y,s*v);
    p.quad('steel',a(-.783,.756),a(-.783,.804),a(.783,.804),a(.783,.756));
    p.quad('steel',a(.756,-.756),a(.756,.756),a(.804,.756),a(.804,-.756));
    p.quad('light',a(-.166,.631),a(-.166,.708),a(.166,.708),a(.166,.631));
  }
}

function towerGarden(p:Plot,plants:Plants){
  // The broad northern reserve has long drifts separated by more gently
  // angled paths. Interpolate *inside* each bed so roots stay clear of
  // paths even at the tapered ends, where the two boundaries converge.
  const g=(a:Point,b:Point,c:Point,d:Point,n=0,alongDepth=false)=>{
    garden(p,plants,plaza,[a,b,c,d],'border');
    const l=alongDepth?a:d,r=alongDepth?b:a;
    const v=alongDepth?d:c,w=alongDepth?c:b;
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      const [x,z]=between(between(l,r,.493),between(v,w,.493),t);
      plants.tree(j%2===0?'camphor':'lime',x,plaza+.091,z,5.617+p.random()*2.662,2.524+p.random()*.842);
    }
  };
  g([-296.72,294.05],[-239.42,273.23],[-262.35,294.15],[-294.11,306.47],4);
  g([-254.713,291.163],[-232.651,270.775],[-190.19,255.52],[-224.278,282.337],3);
  g([-218.547,281.494],[-184.74,253.662],[-161.483,245.16],[-176.573,269.484],3);
  g([-169.27,269.313],[-157.901,250.27],[-142.264,283.751],[-152.409,273.296],2);
  g([-144.664,286.811],[-138.537,290.746],[-125.69,320.513],[-130.219,318.399],2,true);
  g([-128.444,325.523],[-123.328,327.765],[-121.33,358.77],[-125.518,356.299],2,true);
  g([-263.477,379.066],[-245.43,372.927],[-232.87,389.31],[-257.144,390.827]);
  g([-242.28,371.477],[-229.841,367.066],[-227.469,381.294],[-232.718,383.152]);
  for(const [x,z] of [[-258.614,382.95],[-250.448,378.15],[-241.168,386.573],[-232.456,372.715]])
    plants.tree('camphor',x,plaza+.085,z,5.81+1.552*p.random(),2.81);
  for(const [x,z] of [[-296.17,338.39],[-291.858,349.093],[-287.403,359.984],[-283.52,369.59]]){
    treeWell(p,x,z,-.382);
    plants.tree('lime',x,plaza+.063,z,5.51+1.234*p.random(),2.1);
  }
}

function promenade(p:Plot,plants:Plants){
  const g=(a:Point,b:Point,c:Point,d:Point)=>garden(p,plants,plaza,[a,b,c,d],'hedge');
  for(let i=0;i<4;i++){
    const x=-216.019+i*15.167;
    g([x,384.263],[x+13.318,384.15],[x+13.409,386.602],[x+.24,386.681]);
  }
  g([-155.594,384.12],[-152.34,384.133],[-148.256,386.55],[-155.717,386.527]);
  g([-141.13,365.97],[-138.449,349.626],[-136.147,349.21],[-136.018,361.559]);
  g([-139.311,347.122],[-141.44,330.56],[-139.348,329.779],[-136.52,346.69]);
  g([-142.08,328.681],[-149.004,311.527],[-146.982,310.661],[-139.994,327.288]);
  g([-151.488,309.214],[-155.996,301.52],[-153.136,298.972],[-148.812,307.108]);
  g([-191.329,294.62],[-178.97,290.606],[-175.84,292.526],[-190.243,297.169]);
  g([-140.57,389.374],[-135.368,385.776],[-133.876,390.427],[-139.707,392.793]);
  g([-131.691,381.616],[-128.195,376.39],[-124.228,377.115],[-126.139,383.232]);
  for(const x of [-222.597,-211.317,-201.291,-188.33,-181.731,-164.751,-155.65]){
    const z=391.387;
    treeWell(p,x,z);
    plants.tree('plane',x,plaza+.073,z,5.374+p.random()*1.116,2.154);
  }
  for(const [x,z] of [[-126.542,380.027],[-136.118,389.45]])
    plants.tree('plane',x,plaza+.147,z,5.351+p.random()*.784,2.11);
}

export function forecourt(p:Plot,plants:Plants){
  driveway(p);
  paving(p,[-146.54,376.013],[-135.773,386.277],18,28);
  paving(p,[-220.409,382.441],[-156.541,382.211],3.34,5);
  paving(p,[-142.04,365.439],[-143.378,340.889],3.141,5);
  paving(p,[-272.61,359.114],[-279.127,342.54],4.139,6);
  streetLights(p);
  towerGarden(p,plants);
  promenade(p,plants);
}
