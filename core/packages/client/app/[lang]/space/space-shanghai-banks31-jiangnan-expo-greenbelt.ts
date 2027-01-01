import { between, type Plan, type Point } from './space-shanghai-block';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { terraceBenches } from './space-shanghai-banks31-jiangnan-quay-plan';

// From the L5 waiting area to the Jumen Road opening, the planted
// ribbon lies between the mapped cycle lane and the waterside run.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214286/439061
export function expoGreenbelt(k:Landscape) {
  const {granite,lawn,steel,bark,light,fill,strip,shrubs,alley,tree,box}=k;
  function island(p:Plan) {
    fill(lawn,p,.027);
    const loop=p.concat([p[0]]);
    for(let i=0;i<p.length;i++)strip(granite,[loop[i],loop[i+1]],.292,.053);
  }
  island([[-304.893,-78.137],[-290.806,-78.413],[-289.94,-51.415],[-299.811,-51.369],
    [-301.775,-61.846],[-301.722,-75.177]]);
  alley([-297.874,-52.764],[-299.271,-76.117],3,5.462,.271);
  shrubs([-293.288,-54.706],[-295.711,-74.266],2.976);
  island([[-282.804,-84.036],[-254.668,-83.597],[-250.266,-78.058],[-281.237,-77.374]]);
  alley([-282.334,-80.937],[-253.693,-80.41],4,6.109,.41);
  shrubs([-278.76,-78.345],[-253.661,-78.614],1.173);
  island([[-231.113,-66.873],[-210.096,-69.843],[-182.147,-67.647],[-162.796,-59.123],
    [-150.883,-52.366],[-155.281,-49.308],[-194.782,-46.981],[-212.831,-45.128],
    [-220.927,-35.384],[-226.581,-30.774],[-230.763,-31.706]]);
  alley([-227.628,-33.479],[-223.852,-66.738],5,7.613,1.069);
  alley([-218.019,-49.912],[-159.837,-52.087],9,7.983,1.346);
  alley([-218.644,-56.198],[-167.47,-57.825],8,7.867,1.049);
  alley([-222.334,-63.373],[-176.118,-63.179],7,8.593,1.417);
  shrubs([-217.787,-45.099],[-206.644,-47.628],2.372);
  shrubs([-205.726,-48.447],[-151.983,-50.468],1.823);
  shrubs([-222.473,-66.27],[-183.602,-65.94],1.489);
  for(const [a,b] of [
    [[-134.765,-48.993],[-108.636,-47.775]],
    [[-95.187,-45.93],[-86.18,-39.244]],
    [[-81.361,-36.959],[-69.539,-29.869]],
    [[-66.413,-29.855],[-42.313,-29.856]],
    [[-39.397,-29.841],[-12.438,-29.834]],
    [[-9.586,-29.887],[15.152,-29.847]],
  ] as [Point,Point][]) {
    strip(lawn,[a,b],1.799,.033);
    strip(granite,[a,b],.211,.047,-.96);
    shrubs(a,b,1.039);
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/8.99);
    for(let i=0;i<n;i++)tree(between(a,b,(i+.5)/n),5.457);
  }
  // Broad triangle on the landward side of the track at the old L3
  // terminal. Keep the gate on way 730656929 open to the boardwalk.
  island([[47.061,-34.476],[64.941,-40.608],[135.341,-68.778],[144.661,-68.566],
    [149.433,-56.711],[147.127,-17.884],[130.322,-17.378],[82.81,-17.867],
    [70.266,-19.388],[56.111,-20.747]]);
  for(let i=0;i<5;i++) {
    const a:Point=[55.134+18.152*i,-27.516-8.317*i];
    const b:Point=[144.767-i*.361,-24.032-8.271*i];
    alley(a,b,13-2*i,7.439+i*.554,2.589);
    shrubs(a,b,2.161);
  }
  shrubs([66.674,-37.699],[137.232,-64.399],2.714);
  shrubs([62.782,-21.239],[145.367,-20.171],2.382);
  // A narrow line of crowns backed by the arches. The front rank of
  // the sail frame stays free of foliage.
  strip(lawn,[[157.565,-56.431],[204.613,-54.104]],3.537,.038);
  alley([157.92,-56.435],[203.58,-54.138],7,5.182,.208);
  shrubs([159.443,-56.055],[202.521,-54.01],1.341);
  for(const {x,z,w} of terraceBenches) {
    box(granite,x,.217,z,3.726,.488,.554);
    for(const t of [-1,0,1])box(bark,x,.489,z+t*.236,w,.121,.201);
    box(steel,x,.186,z+.296,3.123,.144,.054);
    box(light,x,.197,z+.327,2.761,.06,.044);
  }
}
