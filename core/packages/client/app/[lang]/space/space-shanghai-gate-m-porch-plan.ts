import type { Plan,Point } from './space-shanghai-block';

// Door reveals and water gardens share the building's local facade axes.
// u increases to the visitor's right, d increases towards the street.
export const vestibule=6, waterCourt=13;
export const entranceHalf=1.179, vestibuleHalf=5.262, setBack=-.781, innerWall=-6.807;
export const gardenHalf=10.182, endWall=-12.786;
export const gardens=[
  [-5.873,-2.776,3.218,2.171],[-6.17,-7.719,2.016,2.69],
  [5.459,-6.981,3.392,3.752],[5.816,-1.321,1.712,1.512],
] as const;
export function poolContour([u,d,w,h]:typeof gardens[number],scale=1):Plan {
  return Array.from({length:24},(_,i):Point=>{
    const a=i*Math.PI/12;
    return [u+w*scale*Math.cos(a),d+h*scale*Math.sin(a)];
  });
}
export function hotelFloor(poly:Plan):Plan[] {
  const wall:Plan=[],shrubbery:Plan[]=[];
  const ring=poly.filter((p,i)=>!i||p[0]!==poly[0][0]||p[1]!==poly[0][1]);
  // Only open a wall when the OSM portico still matches the authored
  // plan. The unmodified building remains solid on other map revisions.
  if(ring.length!==18||Math.abs(ring[vestibule][0]+3631)>.1||Math.abs(ring[waterCourt][1]-10294.3)>.1)return [poly];
  for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length];
    wall.push(a);
    if(j!==vestibule&&j!==waterCourt)continue;
    const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const u=(a[0]-b[0])/len,v=(a[1]-b[1])/len;
    const point=([x,d]:Point):Point=>[(a[0]+b[0])/2+u*x-v*d,(a[1]+b[1])/2+v*x+u*d];
    const e=entranceHalf,h=vestibuleHalf,w=gardenHalf;
    const notch:Plan=j===vestibule
      ? [[e,0],[e,setBack],[h,setBack],[h,innerWall],[-h,innerWall],[-h,setBack],[-e,setBack],[-e,0]]
      : [[w,0],[w,endWall],[-w,endWall],[-w,0]];
    wall.push(...notch.map(point));
    if(j===waterCourt)for(const basin of gardens)shrubbery.push(poolContour(basin).map(point));
  }
  return [wall,...shrubbery];
}
