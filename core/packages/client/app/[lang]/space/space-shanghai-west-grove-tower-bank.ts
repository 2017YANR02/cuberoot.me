import { between, counterclockwise, length, type Plan } from './space-shanghai-block';
import { leaf } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import { heading } from './space-xuhui-survey';
import { avenue, cafe, crest, crossingPath, grade, inner, land, landing, lip, local, planters,
  plazaEnd, river, split, survey, terrace, up, westernCut } from './space-shanghai-west-grove-tower-plan';
import type { Maritime } from './space-shanghai-west-grove-tower-kit';
import { magnolia } from './space-shanghai-west-grove-tower-magnolia';

const a=heading(avenue[5],landing);
export const south=(d:number)=>offset(...landing,a,0,d);
const cross=heading(crossingPath[0],crossingPath[1]);
const start=(d:number)=>offset(...crossingPath[0],cross,0,d);

function plaza(p:Maritime) {
  // Leave the mapped café (863895485) in place and keep its entire
  // inboard footprint outside this parcel's new plaza paving.
  const edge=[land,lip,river[6],river[7],inner,south(-3.2),south(3.2),
    local(-3976.3,8390.2),start(1.63),westernCut(1.63),westernCut(-1.63),
    start(-1.63),local(-3977.5,8370),local(-3976.27,8338.6),local(-3971,8303.8)];
  p.top('plaza',edge,terrace,[cafe]);
  for(let j=5;j<edge.length;j++) {
    const b=edge[j],c=edge[(j+1)%edge.length];
    p.quad('concrete',up(b,-.277),up(b,terrace),up(c,terrace),up(c,-.277));
  }
  // A flush joint with the tower plaza, then a gentle rise to the pier.
  p.quad('plaza',up(plazaEnd,grade),up(land,terrace),up(lip,terrace),up(river[5],grade));
  p.quad('concrete',up(plazaEnd,-.251),up(land,-.251),up(land,terrace),up(plazaEnd,grade));
  p.walk([split(0),crest(0)],split,crest,grade,terrace);
  p.walk([crest(0),...avenue.slice(2)],crest,south,terrace);
  const lo=.026,high=terrace+.026;
  p.quad('granite',up(start(-1.63),lo),up(start(1.63),lo),
    up(westernCut(1.63),high),up(westernCut(-1.63),high));
  const last=(d:number)=>offset(...crossingPath[1],cross,0,d);
  p.quad('granite',up(westernCut(-1.63),high),up(westernCut(1.63),high),
    up(last(1.63),high),up(last(-1.63),high));
  p.quad('concrete',up(river[5],-1.369),up(river[5],grade),up(lip,terrace),up(lip,-1.369));
}

const stemRows:Plan[]=[
  survey([[-3948.6,8255.5],[-3941.14,8258.12],[-3933.83,8260.31],[-3929.6,8264.75],
    [-3952,8261.13],[-3945.32,8264.02],[-3938.76,8265.12],[-3932.78,8270.3],
    [-3952.9,8270.6],[-3946.3,8271.72],[-3938.17,8273.46],[-3928.36,8276.15],
    [-3933.31,8281.8],[-3924.485,8283.794],[-3930.47,8289.82],[-3924.42,8291.2],
    [-3930.54,8295.95],[-3921.453,8297.45],[-3927.21,8302.6],[-3920.47,8306.27],
    [-3925.2,8311.69],[-3919.65,8312.42]]),
  survey([[-3931.8,8337.63],[-3925.64,8339.78],[-3936.44,8343.01],[-3929.8,8346.4],
    [-3941.3,8349.83],[-3934.85,8353.413],[-3945.967,8356.226],[-3938.46,8358.67],
    [-3951.17,8363.17],[-3944.78,8364.3],[-3939.79,8368.69],[-3968.19,8370.22],
    [-3961.42,8371.14],[-3954.112,8370.276],[-3947.21,8371.19],[-3968.65,8377.11],
    [-3960.87,8377.56],[-3954.17,8377.16],[-3946.8,8378.01]]),
  survey([[-3959.936,8283.707],[-3953.17,8285.06],[-3947.12,8287.89],[-3962.223,8290.827],
    [-3954.37,8291.646],[-3944.294,8297.55],[-3963.2,8297.3],[-3965.16,8304.7],
    [-3966.42,8312.33],[-3967.73,8319.96],[-3968.98,8327.63],[-3970.14,8335.09],
    [-3970.22,8342.897],[-3964.495,8345.52],[-3955.13,8348.93],[-3951.42,8344.616],
    [-3970.36,8355.47],[-3963.799,8355.02],[-3957.15,8354.14]]),
];

function groves(p:Maritime) {
  for(let j=0;j<planters.length;j++) {
    const bed=planters[j],h=terrace+.161;
    p.edge('concrete',bed,grade-.041,h);
    p.top('lawn',bed,h);
    p.line('granite',bed,h+.015,.202,.093,true);
    const center=counterclockwise(bed)===bed ? 1 : -1;
    for(const [index,[x,z]] of stemRows[j].entries()) {
      const front=(j===0&&index===19)||(j===1&&index===10);
      if(front)magnolia(p,x,z,h,index*.732,.952);
      else {
        const width=2.33+1.089*p.random();
        p.plants.tree((j+index)%3===0?'plane':'camphor',x,h,z,5.861+2.82*p.random(),width);
        if(index%3===0)p.plants.bush(x+.741,h,z+.244,1.365,.715);
        p.glow.shade([x,h,z],width*.801,width*.717,index*.43,.691);
      }
    }
    for(let k=0;k<bed.length;k++) {
      const u=bed[k],v=bed[(k+1)%bed.length];
      if(j===2&&k>=8&&k<=11)continue;
      const t=heading(u,v),n=Math.floor(length(u,v)/1.146);
      for(let i=0;i<n;i++) {
        const pt=between(u,v,(i+.479)/n);
        const [x,z]=offset(...pt,t,0,center*(.697+p.random()*.145));
        if((i+j)%5===1)p.plants.bush(x,h,z,.657,.721,true);
        else p.plants.tuft([leaf.pink,leaf.verbena,leaf.silver,leaf.purple][(j+i+k)%4],
          x,h,z,1.561,.479+p.random()*.332,3);
      }
    }
  }
}

function seating(p:Maritime) {
  for(const [x,z,t,w] of [[-3937.7,8281,.146,3.43],[-3933.718,8295.555,1.26,3.194],
    [-3929.861,8308.847,1.283,3.42],[-3939.427,8344.174,2.211,3.323],
    [-3947.847,8356.572,2.213,3.111],[-3919.47,8320.748,.057,3.437],
    [-3931.744,8329.673,.354,2.754],[-3955.3,8362.917,-.347,2.873]]) {
    p.seat(local(x,z),t,w,terrace);
  }
  const posts:Plan=survey([[-3923.17,8279.35],[-3920.395,8293.42],[-3917.474,8308.265],
    [-3915.476,8321.4],[-3918.843,8338.73],[-3926.627,8354.976],[-3934.131,8369.502],
    [-3943.65,8381.449],[-3959.661,8363.66],[-3942.75,8347.025],[-3931.5,8319.176],
    [-3935.321,8290.012],[-3943.7,8279.558]]);
  for(const [x,z] of posts)p.bollard(x,z,terrace);
}

export function greenbank(p:Maritime) {
  plaza(p);
  groves(p);
  seating(p);
}
