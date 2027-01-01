import type { Plan, Point } from './space-shanghai-block';
import { marinaCuts, marinaLanes, marinaLocal, marinaPoint } from './space-shanghai-huabin-street-marina-axis';
import { bankX } from './space-shanghai-huabin-street-shore-reach-axis';
import { spanProfile, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { offsetPoint } from './space-shanghai-plan-path';

// Only the vertices between the two toes contribute to the 4.5% grade.
// The approaches meet each carriageway and cycle track independently.
function lane(before:Plan,bridge:Plan,after:Plan) {
  const raised=bridge.map(marinaLocal),north=before.map(marinaLocal),south=after.slice(1,3);
  const start=raised[0][1],end=raised[raised.length-1][1];
  const line=[...north,...raised,...south];
  const onSpan=spanProfile(raised);
  const section=(v:number)=>{
    if(v>=start&&v<=end)return onSpan(v);
    const x=bankX(line,v),slope=(bankX(line,v+.0001)-bankX(line,v-.0001))/.0002;
    return {x,y:-.64,scale:Math.hypot(1,slope),slope,crossfall:0};
  };
  // Every offset polyline is mitered once at the bends. Its own cut
  // stations then follow the end caps of the original lane quads.
  const offset=(d:number)=>{
    const axis=line.map((_,i)=>offsetPoint(line,i,-d));
    const at=(v:number)=>{
      let i=1;
      while(i<axis.length-1&&axis[i][1]<v)i++;
      const [x,a]=axis[i-1],[z,b]=axis[i],f=(v-a)/(b-a);
      const t=line[i-1][1]+(line[i][1]-line[i-1][1])*f;
      const u=x+(z-x)*f;
      return {u,y:section(t).y,point:marinaPoint(u,v)};
    };
    return {axis,at};
  };
  return {line,start,end,section,offset};
}
function pair(side:SpanSide,before:Plan,drive:Plan,prior:Plan,cycle:Plan) {
  const after=marinaLanes[side<0?0:1],car=lane(before,drive,after.car),bike=lane(prior,cycle,after.cycle);
  const inner=car.offset(-4*side),outer=car.offset(4*side),inset=bike.offset(-side),rim=bike.offset(side);
  return {car,bike,inner,outer,inset,rim};
}
// 830659219, 1119094374 and 1031043059, 1119094373. Reorder northbound
// ways so that local V always increases towards Xitai Branch Road.
export const zhangAxes=[
  pair(-1,[[-4445.1,11273.8],[-4514.7,11351.5]],
    [[-4547.7,11395.8],[-4565.7,11425.1],[-4590.4,11470.6],[-4610.9,11527.9]],
    [[-4505.7,11327],[-4521.1,11348]],
    [[-4537.3,11370],[-4558.6,11399.1],[-4578.2,11430.3],[-4609.1,11499],[-4619.8,11533]]),
  pair(1,[[-4438.7,11278.7],[-4507.9,11358]],
    [[-4538.8,11399.9],[-4559.2,11430.1],[-4581.3,11471],[-4601.6,11527.4]],
    [[-4433.3,11282.5],[-4476.7,11330.9]],
    [[-4517.7,11379.2],[-4540.7,11412.7],[-4558.3,11443.8],[-4578,11484.2],[-4597,11533.7]]),
];
export const zhangRoadCuts=marinaCuts(zhangAxes.flatMap(({car,bike,inner,outer,inset,rim})=>
  [car.line,bike.line,inner.axis,outer.axis,inset.axis,rim.axis].flatMap(line=>line.map(p=>p[1]))));
export const zhangNorthToe=-431;
export function zhangEastY(v:number) {
  return zhangAxes[1].bike.section(v).y+.085;
}
export function zhangAxisPoint(v:number,side:SpanSide,cycle:boolean):Point {
  const {bike,car}=zhangAxes[side<0?0:1];
  return marinaPoint((cycle?bike:car).section(v).x,v);
}
