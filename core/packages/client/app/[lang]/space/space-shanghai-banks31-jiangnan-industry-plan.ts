import type { Plan, Point } from './space-shanghai-block';

// The public plan marks both existing buildings and the notch reserved
// for the ventilation shaft. Work parallel to the welding hall. The
// transverse bridge of the existing pavilion reaches x = -70.15, z 18..38.
// https://xz.ghzyj.sh.gov.cn/xg/wu_1hv3ncvtv5v5knicf819j2ep67.pdf#page=2
export const industryHallKey='jiangnanIndustryHall';
export const industryGateKey='jiangnanIndustryGate';
export const industryWorksKey='jiangnanIndustryWorks';
export const industryCourtKey='jiangnanIndustryCourt';
export const industryAngle=-Math.atan2(82.7,143.2);
const c=Math.cos(industryAngle),s=Math.sin(industryAngle);
export const industryPoint=(x:number,z:number):Point=>[-993.85+x*c-z*s,6164+x*s+z*c];
export const industryOrigin=industryPoint(-154,0);
export const industryEdge:Point=[154*c,154*s];

export const hallBack=-76.523, hallRiver=78.822;
export const hallPlan:Plan=[
  [-151.278,hallBack],[-66.141,hallBack],[-66.141,12.318],[-73.917,12.318],
  [-73.917,44.702],[-66.141,44.702],[-66.141,hallRiver],[-151.278,hallRiver],
];
export const gateCentre=-194.823, gateRadius=17.5;
export const gatePlan:Plan=[
  [-155.283,-44.31],[-151.278,-44.31],[-151.278,hallRiver],[-222.545,hallRiver],
  [-222.545,42.109],[-205.592,-17.621],[-193.923,-31.614],[-172.772,-31.614],
];
export const vent={x:-171.74,z:-69.04,r:4.453,h:24.931};

// The temporary enclosure projects past the permanent south setback.
// Site offices stand on the inland side of the public cycleway.
// https://mt1.google.com/vt/lyrs=s&x=439073&y=214283&z=19
export const worksPlan:Plan=[
  [-153.529,-85.618],[-63.881,-85.618],[-63.881,14.617],[-72.368,14.617],
  [-72.368,42.471],[-63.881,42.471],[-63.881,110.284],[-74.146,126.91],
  [-114.118,119.324],[-154.173,111.374],[-224.377,105.563],[-252.987,103.695],
  [-246.118,84.221],[-228.672,34.431],[-216.265,1.498],[-216.053,-26.96],
  [-215.884,-79.171],[-160.996,-79.171],
];

export const yardCars=[
  {x:-148.842,z:-108.464,w:1.842,d:4.724,h:1.536,face:1},
  {x:-148.842,z:-99.431,w:1.87,d:4.618,h:1.686,face:-1},
  {x:-177.65,z:-130.744,w:1.807,d:4.552,h:1.458,face:1},
  {x:-184.673,z:-133.033,w:1.876,d:4.914,h:1.731,face:1},
];

// These are both the render transforms and the pedestrian obstacles.
// Leave the central gate open and set the temporary rail behind the box.
export const yardBoxes=worksPlan.slice(7,11).flatMap(([x,z],j)=>{
  const [a,b]=worksPlan[8+j],dx=x-a,dz=z-b,w=Math.hypot(dx,dz);
  const n=Math.floor(w/11.391),angle=Math.atan2(dz,dx);
  return Array.from({length:n},(_,i)=>w*((i+.5)/n-.5))
    .filter(u=>j!==2||Math.abs(u-3.241)>=7.837)
    .map(u=>{
      const x0=(x+a)/2+u*dx/w,z0=(z+b)/2+u*dz/w;
      return {
        x:x0,z:z0,angle,
        box:{x:x0-3.318*dz/w,z:z0+3.318*dx/w,w:3.538,d:2.314,h:.986,angle},
        fence:{x:x0-5.157*dz/w,z:z0+5.157*dx/w,w:3.931,d:.631,h:.986,angle},
      };
    });
});
