import { between, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Metres in the common city frame, centred on 299035402. Tower and
// boardwalk are separate streamable groups and share this cut line.
export const origin: Point = [-3920.02,8231.17];
export const grade=.21;
export const local=(x:number,z:number):Point=>[x-origin[0],z-origin[1]];
export const survey=(path:Plan)=>path.map(([x,z])=>local(x,z));
export const up=([x,z]:Point,h:number):Vec3=>[x,h,z];

export const river=survey([
  [-3952.8,8203.768],[-3907.2,8202.7],[-3898.9,8211.4],
  [-3895.3,8232],[-3904.5,8247],[-3912.7,8260.6],
  [-3898.6,8333.2],[-3930,8388.3],[-3924.7,8402.7],
]);

export const plazaEnd=local(-3958.8,8245.2);
export const bridgeEdge=survey([[-3963.5,8234.9],[-3962.8,8243.82]]);
export const avenue=survey([
  [-3956,8242.1],[-3923.9,8252.4],[-3919.4,8275.5],[-3909.1,8327.5],
  [-3930.9,8371.8],[-3938.1,8386.6],[-3941,8392.4],
]);

// Intersect a perpendicular lane offset with the angled ends of the
// plaza. On either side, both offset vertices are shared exactly.
function crossing(a:Point,b:Point,p:Point,q:Point) {
  const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz);
  const f=([x,z]:Point)=>(z-a[1])*dx-(x-a[0])*dz;
  return (d:number)=>between(p,q,(d*span-f(p))/(f(q)-f(p)));
}
export const bridgeStart=crossing(local(-3974.2,8235.5),avenue[0],bridgeEdge[0],bridgeEdge[1]);
export const split=crossing(avenue[1],avenue[2],plazaEnd,river[5]);

// The park lifts by 38 cm to the quay walk. Its paving joints continue
// across the skew. Cut the crossing in the same plane as the ramp.
export const terrace=.588;
export const boards=.653;
export const lip=between(river[5],river[6],.1953);
const lx=-3961.03-origin[0];
export const land:Point=[lx,lip[1]+(lx-lip[0])*(river[5][1]-plazaEnd[1])/(river[5][0]-plazaEnd[0])];
export const crest=crossing(avenue[1],avenue[2],land,lip);

export const cafe=survey([[-3956.9,8335.6],[-3952.5,8339.2],[-3958.4,8346.6],
  [-3967.9,8339],[-3961.6,8298.9],[-3950.2,8295],[-3946.7,8305],[-3952.4,8307]]);

export const inner=between(river[7],river[8],.704);
export const landing=local(-3941,8392.4);
export const crossingPath=survey([[-3977.3,8386.2],[-3938.1,8386.6]]);
export const westernCut=crossing(crossingPath[0],crossingPath[1],local(-3966.8,8384.3),local(-3966.8,8388.3));

export const pier=survey([[-3919.4,8275.5],[-3885.6,8284.1],[-3891.5,8378.9],[-3923.1,8399.9]]);
export const berth=survey([[-3882.4,8207.7],[-3885.6,8284.1]]);
export const moorings:Plan=[
  between(river[2],river[3],.61),between(river[3],river[4],.779),between(river[5],river[6],.141),
];

export const planters=([
  [[-3952.1,8249.5],[-3956.2,8260],[-3956.4,8272.8],[-3943.7,8276.9],
    [-3940.6,8278.9],[-3938.8,8283],[-3929.1,8315.9],[-3915.3,8316.2],[-3926.3,8257.4]],
  [[-3932.2,8333.3],[-3918.4,8338.2],[-3942.4,8381.8],[-3974.8,8380.6],[-3972,8373.4],
    [-3972,8366],[-3959.5,8365.8],[-3955.2,8364.7],[-3952.4,8361.4]],
  [[-3960.6,8278.5],[-3948.3,8282.2],[-3945,8284],[-3943.1,8286.2],[-3940,8297.2],
    [-3940.7,8299],[-3942.6,8301.2],[-3946.4,8302.7],[-3948.8,8294.4],[-3961.1,8297.9],
    [-3967.9,8341.4],[-3957.6,8348.2],[-3951.3,8339.4],[-3949.1,8341.9],[-3948.2,8344.4],
    [-3948.2,8347.2],[-3949.3,8349.2],[-3954.7,8357.1],[-3957.4,8358.8],[-3960.8,8359.8],
    [-3974,8359.8],[-3972.1,8338.6],[-3965.9,8300.9]],
] satisfies Plan[]).map(survey);
