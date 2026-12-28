import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';

// The store and Fenghe Road clock share the existing clockPlaza group. The timber
// elevation follows a different axis from the long back wall of 427786590.
export const storeFace = (a: number, r: number) =>
  localFace(-2.32-r*Math.cos(a),8.64-r*Math.sin(a),a-Math.PI/2);

// The last bays wrap into two narrow wings. The old constant-radius
// backdrop passed through both returns. Keep the centre stations fixed.
export function displayBack(inset = 0): Plan {
  return Array.from({length:31},(_,j) => {
    const radius = j <= 7 ? 25.43 : j >= 27 ? 26.68 : 27.63;
    return planPoint(storeFace(-.953+j*.06353,radius-inset),0);
  });
}

// At the shallow bend facing the northern display, station 25 of the
// old front arc was 40 mm outside the glass. Keep its neighbours inside too.
export const displayFront = ():Plan=>Array.from({length:31},(_,j)=>
  planPoint(storeFace(-.953+j*.06353,j>=24&&j<=26?21.103:20.99),0));

export const storeHeading = -Math.atan2(30.7,55.5);
export const hall = localFace(-37,4,storeHeading);
export const retailPoint = (u:number,v:number):Point => planPoint(hall,u,v);
export const bay = (u:number,v:number,turn=0) => localFace(...retailPoint(u,v),storeHeading+turn);
export const retailFloor = .10;
export const ceiling = 6.84;

// Stations 8 through 22 coincide with the original display floor. The
// service partition is inferred from the reported 860 m² column-free shop.
export const lip = displayBack().slice(8,23);
export const perimeter:Plan = [lip[14], ...[
  [14.3,-5.3],[14.3,-10.85],[11.8,-13.35],[-8.7,-13.35],
  [-10.5,-11.55],[-10.5,17.65],[-8.88,19.15],
].map(([u,v])=>retailPoint(u,v)),lip[0]];
export const salesPlan:Plan = [...lip,...perimeter.slice(1,-1)];

// Centreline, in metres along the back-wall axes. Keep broad turns at the
// end displays, and the direct line from the central doors to the island.
export const circuit:Plan=[
  [5.06,7.75],[4.53,4.75],[6.4,1.04],[8.55,-1.96],[8.25,-6.23],
  [4.45,-8.72],[-.42,-8.96],[-4.81,-8.07],[-6.54,-5.06],
  [-6.4,-1.49],[-5.59,2.94],[-5.97,7.52],[-6.3,11.74],
  [-4.23,14.76],[-1.82,13.69],[-.33,10.76],[2.13,9.47],
];
