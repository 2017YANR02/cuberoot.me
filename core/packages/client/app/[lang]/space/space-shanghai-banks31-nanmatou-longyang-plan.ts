import type { Plan, Point } from './space-shanghai-block';

type Axis=[Point,Point];

// Longyang Road at Shibo Avenue. Each origin is the OSM platform, and
// u increases towards the rear of the corresponding stopped bus. This
// accounts for the angle between the two branches of the turning loop.
export const longyangStopsKey='nanmatouLongyangStops';
export const longyangAxis:Axis=[[519.1,5310.3],[544.3,5322]];
export const longyangStops:{line:string;axis:Axis;edge:number}[]=[
  {line:'640',axis:[[538.672,5343.747],[523.072,5338.947]],edge:3.419},
  {line:'988',axis:[[543.515,5327.406],[518.315,5315.706]],edge:2.441},
];
export const stopBack=-1.822;
export const stopHeight=-.488;
export const stopFloor=(front:number):Plan=>[
  [-4.245,stopBack],[15.811,stopBack],[16.486,stopBack+.684],[16.486,front-.417],
  [16.061,front],[-4.048,front],[-4.448,front-.41],[-4.448,stopBack+.231],
];

// The near side of the canopy is open. Only the timetable, rear uprights
// and seats meet the ground. The kerb itself has a low step at either end.
export const stopLegs=[1.331,4.713,8.098,11.484,14.865];
export const stopPanes=[[1.424,4.613],[8.187,11.371],[11.597,14.761]];
export const stopBenches=[[8.374,11.167],[11.963,14.359]];
export const stopRear=-.938;
export const stopSign=[0,0,.682,.257,3.968] as const;
export const stopFootings=[
  stopSign,
  ...stopLegs.map(x=>[x,stopRear,.187,.235,3.149] as const),
  ...stopPanes.map(([a,b])=>[(a+b)/2,stopRear,b-a,.162,2.813] as const),
  ...stopBenches.map(([a,b])=>[(a+b)/2,-.426,b-a,.472,.617] as const),
];

// Road-edge cut lines. Keep the service loop, both running lanes and
// the asphalt beneath the high viaduct under the base map's ownership.
export const longyangCourtKey='nanmatouLongyangCourt';
export const platformApron=-.608;
export const platformLots:Plan[]=[
  [[19.21,15.36],[35.24,13.159],[50.841,12.42],[45.847,6.363],[39.661,2.895],
    [26.575,2.199],[2.238,2.195],[2.578,10.795],[3.344,13.871]],
  [[-43.057,-16.964],[-33.963,-15.729],[-17.285,-17.043],[-2.671,-20.176],
    [-1.98,11.366],[-.392,18.114],[19.32,19.759],[35.618,17.397],[55.528,16.456],
    [62.89,19.413],[69.983,23.91],[74.147,26.283],[59.236,44.564],[41.51,63.676],
    [36.339,63.719],[35.31,55.212],[17.838,36.229],[-13.17,16.381],[-29.189,6.138],
    [-45.867,14.87],[-47.989,29.771],[-48.156,30.722]],
  [[1.771,-21.024],[22.89,-25.147],[40.848,-32.085],[46.287,-36.733],
    [54.374,-38.704],[63.372,-34.031],[76.538,-25.911],[82.564,-21.185],
    [86.947,-15.291],[90.312,-8.128],[91.204,.512],[90.38,3.299],
    [77.131,22.469],[72.325,19.773],[64.987,15.22],[57.214,12.241],
    [48.823,2.636],[40.83,-1.529],[27.797,-2.248],[2.203,-2.254]],
];

// The paving and trunks use the same local frame as the winding loop.
// Keep the boarding faces and the cross-footpath through the grove open.
export const platformTrees: [number,number,number,number][]=[
  [16.781,11.598,7.918,1.853],[23.371,11.121,8.174,1.921],[31.214,10.15,7.961,1.796],
  [-38.811,-11.411,8.331,2.825],[-30.019,-12.082,9.181,3.091],
  [-20.371,-10.641,9.071,3.234],[-10.028,-12.184,8.421,2.777],
  [-39.26,-2.966,9.424,2.76],[-32.031,-4.131,8.884,2.896],
  [-22.813,-3.998,9.213,3.274],[-12.179,-4.93,8.915,2.794],[-7.697,1.871,8.743,2.811],
  [-14.412,5.126,8.422,2.376],[-8.435,10.273,8.203,2.131],
  [-41.11,7.849,8.528,2.34],[-35.751,4.122,8.82,2.536],
  [27.426,34.132,8.008,2.638],[34.115,29.882,7.461,2.363],
  [38.729,37.95,8.235,2.838],[35.541,45.27,7.691,2.941],
  [43.611,50.501,7.93,2.634],[49.481,43.271,8.88,2.81],
  [56.149,36.31,8.647,2.614],[62.955,29.184,7.333,2.441],
  [47.515,29.83,7.936,2.227],[54.114,23.979,8.179,2.301],
  [11.297,-17.41,8.132,2.51],[20.41,-18.226,8.674,2.747],
  [29.973,-17.238,8.539,2.619],[38.182,-18.521,8.48,2.347],
  [8.062,-8.73,7.763,2.46],[16.413,-9.281,8.218,2.51],
  [25.191,-9.221,7.752,2.41],[35.782,-8.882,8.633,2.779],
  [50.922,-18.52,8.176,2.513],[59.412,-18.342,8.971,3.073],
  [69.553,-19.171,9.887,2.87],[76.164,-13.219,8.652,2.42],
  [47.231,-9.876,8.549,2.844],[57.236,-9.613,9.58,2.959],
  [65.844,-9.431,8.125,2.702],[72.719,-3.94,8.345,2.847],[82.342,-5.178,8.436,2.861],
  [58.815,.991,8.737,2.574],[66.131,5.227,8.237,2.424],[75.272,7.187,8.729,2.842],
  [83.766,2.414,9.039,2.592],[78.314,14.724,7.411,2.114],
];

// One parked 988 in the inset layover bay. Do not occupy a running
// lane or project the passenger doors across either boarding edge.
export const longyangCoachKey='nanmatouLongyangCoach';
export const longyangCoach={u:8.467,v:10.072,width:2.52,length:10.88,height:3.31,wheelbase:5.4};
export const coachBase=platformApron+.029;
export const coachPad:Plan=[
  [2.786,8.461],[14.256,8.461],[14.256,11.691],[2.846,11.691],
];
