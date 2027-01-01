import type { Plan } from './space-shanghai-block';

export const dongsanStreetKey='nanmatouDongsanStreet';
export const dongsanLane=-.621;
export const dongsanFlags=-.564;

// Inset each kerb by its own road width. The north block has a narrower
// service drive along the east edge. No road mesh or road elevation changes.
export const east: Plan = [[455.73,5551.55],[447.65,5553.8],[331.69,5603.29],[344.31,5624.37],
  [368.41,5674.27],[392.6,5738.52],[539.07,5677.23],[487.37,5562.17],
  [483.56,5557.4],[478.15,5554],[471.45,5551.83],[463.55,5551.08]];
export const eastLanes: Plan = [[456.55,5556.47],[449.3,5558.49],[338.87,5605.62],[348.72,5622.11],
  [372.92,5672.21],[395.43,5731.96],[532.46,5674.62],[483.11,5564.77],
  [480.21,5561.15],[476.03,5558.52],[470.44,5556.71],[463.46,5556.05]];
export const north: Plan = [[443.82,5548.54],[430.54,5494.09],[422.49,5491.57],[417.41,5490.85],
  [412.54,5491.22],[358.27,5506.72],[348.82,5510.07],[340.66,5513.31],
  [302.13,5531.23],[289.28,5538.28],[308.52,5563.57],[321.12,5586.52],[328.33,5597.83]];
export const northLanes: Plan = [[438.02,5545.62],[426.51,5497.76],[421.38,5496.07],[417.43,5495.59],
  [413.54,5496.09],[359.78,5511.45],[342.62,5517.87],[304.37,5535.66],
  [296.72,5539.86],[312.86,5561.17],[325.4,5584],[330.25,5591.62]];

// The ring stops at the last joint. Close the joint with the same
// millimetre offset as the rendered flags, leaving the inner yard below.
export function streetFlags(boundary: Plan,lanes: Plan) {
  return [
    {ring:[...boundary,...lanes.slice().reverse()],y:dongsanFlags},
    {ring:[lanes[0],boundary[0],boundary.at(-1)!,lanes.at(-1)!],y:dongsanFlags+.001},
  ];
}

export type LanePath={line:Plan; width:number; y:number};
// Follow the individual square-ended segments of Plot.line, including
// both ends of each turn. Do not raise the space between the paths.
export function lanePaving(paths:LanePath[],depth:number,visit:(ring:Plan,y:number)=>void) {
  for (const {line,width,y} of paths) {
    for (let i=1;i<line.length;i++) {
      const [a,b]=line[i-1],[c,d]=line[i];
      const scale=width*.5/Math.hypot(c-a,d-b);
      const u=(b-d)*scale,v=(c-a)*scale;
      visit([[a-u,b-v],[c-u,d-v],[c+u,d+v],[a+u,b+v]],y+depth*.5);
    }
  }
}
