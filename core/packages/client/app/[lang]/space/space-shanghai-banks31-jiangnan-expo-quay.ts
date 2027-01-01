import { between, front, length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { jogging, quayAngle, quayKey, quayOrigin, quayShore, walkSlope, walkToe, walkTop,
  walkWidth } from './space-shanghai-banks31-jiangnan-quay-plan';

// Retain the full floodwall between the two old river gates. The older
// concrete platform in the middle is distinct from the newer wood deck.
// https://mt1.google.com/vt/lyrs=s&x=439060&y=214287&z=19
function edge(k:Landscape,shore:Plan) {
  const {quay,strip,slope,parallel,box,bark,steel,granite,paving}=k;
  quay(shore,walkWidth);
  const stripStart=parallel(shore,walkWidth);
  strip(bark,shore,3.716,walkTop,3.114);
  strip(steel,shore,.097,walkTop+.007,1.207);
  strip(steel,shore,.087,walkTop+.007,4.994);
  slope(granite,stripStart,walkTop,walkSlope,walkToe);
  for(let i=1;i<shore.length;i++) {
    const a=shore[i-1],b=shore[i],f=front(a,b);
    const d=length(a,b),n=Math.ceil(d/3.189);
    for(let j=1;j<n;j++)box(steel,(j/n-.5)*d,walkTop+.006,3.086,.038,.016,3.727,f);
    for(let j=0;j<n;j+=2) {
      const u=((j+.5)/n-.5)*d;
      box(granite,u,-.623,-.254,.577,1.821,.312,f);
      box(steel,u,-.613,-.428,.463,1.683,.164,f);
      box(paving,u,.208,-.299,.628,.163,.484,f);
    }
  }
}

function routes(k:Landscape,cycle:Plan) {
  const {strip,granite,track,paving,steel}=k;
  strip(granite,jogging,7.113,-.027);
  strip(paving,jogging,.148,.017,1.721);
  strip(track,jogging,3.94,-.008);
  strip(steel,jogging,.097,.009,-2.093);
  if(cycle.length<2)return;
  strip(granite,cycle,6.284,-.038);
  strip(paving,cycle,.162,.013,1.579);
  strip(paving,cycle,.162,.013,-1.579);
  for(let i=1;i<cycle.length;i++) {
    const a=cycle[i-1],b=cycle[i],span=length(a,b);
    // A thin intermittent seam beside the original cycle surface.
    // The road itself supplies the central two metres of asphalt.
    const n=Math.floor(span/6.116);
    for(let j=0;j<n;j++) {
      const p=between(a,b,(j+.191)/n),q=between(a,b,(j+.476)/n);
      strip(paving,[p,q],.086,.021,-1.199);
    }
  }
}

export const expoQuay:ShanghaiSite={
  key:quayKey,ways:[],requires:[496382750,441870728,441878350],
  build(lots,material,_font,roads) {
    const k=landscape('Expo Waterfront Boardwalk',quayOrigin,quayAngle,lots,material,roads);
    const shore=quayShore.map(k.project);
    k.pad(k.granite,[...shore,[245.287,-60.351],[230.279,-84.762],[130.661,-90.864],
      [119.579,-183.276],[46.886,-201.367],[-84.877,-142.945],[-409.184,-132.584],
      [-456.121,-132.141],[-492.086,-107.81]],-.097);
    edge(k,shore);
    // Follow road 730656919 to the point at which it runs into the
    // already modelled shipyard. The offset lane continues from there.
    const cycle=(roads.find(r=>r.id===730656919)?.points??[]).map(k.project)
      .filter(([x])=>x<244.319);
    routes(k,cycle);
    return k.build();
  },
};
