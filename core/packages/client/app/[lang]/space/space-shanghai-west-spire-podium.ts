import { between, length, type Plan, type Point } from './space-shanghai-block';
import { deck, ends, floor, plate, street, type Cmg } from './space-shanghai-west-spire-kit';
import { fronds, planter, rail } from './space-shanghai-west-spire-garden';

function apron(k: Cmg) {
  const { m, box, slab, plane, sign, drum } = k;
  // Keep the north apron off the south kerb of Longwen Road. The two
  // points follow the mapped crossing at Yunjin and Yunshi roads.
  slab(m.paving,[[-43.7,-20.03],[58.1,-18.42],[58.1,29.1],[54,33.7],
    [-16.8,33.7],[-39.76,11.1],[-43.7,6.82]],street,street);
  for (const x of [-25.7,-18.3,-10.9,-3.5,3.5,10.9,18.3,25.7]) {
    box(m.stone,x,street+.005,-16.273,.242,.011,5.02);
  }
  for (const dir of ends) {
    for (let j=0;j<4;j++) {
      const x=dir*(7.3+j*4.89);
      box(m.vent,x,street+.009,-18.61,4.881,.02,.097);
      drum(m.steel,x,street+.457,-18.27,.073,.914,10);
      drum(m.ink,x,street+.844,-18.27,.079,.074,10);
      drum(m.cool,x,street+.923,-18.27,.072,.022,10);
    }
    planter(k,dir*29.8,street,-17.81,4.56,1.421);
  }
  const {f,piece}=plane(-5.18,-16.6,Math.PI);
  piece(m.ink,0,street+1.284,0,1.296,2.56,.268);
  piece(m.steel,-.58,street+1.307,.14,.071,2.608,.047);
  piece(m.red,0,street+2.527,.143,1.28,.08,.033);
  sign(m.ivory,f,'CMG',[0,street+2.212,.14],.851,.221);
  sign(m.ivory,f,'F1',[0,street+1.538,.14],.699,.572);
  sign(m.edge,f,'199',[0,street+.842,.14],.512,.163);
  piece(m.steel,0,street+.069,0,1.468,.138,.418);
  for(const x of [34,39.1,53.7]) planter(k,x,street,-17.24,3.74,1.268);
}

// A two-flight public stair, with a full-depth rest between the runs.
// The lower edge follows the shopfront so the passage stays open below.
const foot = -15.9, rise = (deck-street)/46, tread=.314, rest=1.685;
const topZ = foot + 46*tread + rest;
const midX=46.36, wide=7.16;
function stair(k: Cmg) {
  const { m, box, drum, sheet } = k;
  for (let flight=0;flight<2;flight++) {
    const z0 = foot + (23*tread+rest)*flight, y0 = street+23*rise*flight;
    for (let i=0;i<23;i++) {
      const z=z0+(i+.5)*tread, y=y0+(i+1)*rise;
      const thickness = Math.min(.484,y);
      box(m.paving,midX,y-thickness/2,z,wide,thickness,tread+.002);
      box(m.alu,midX,y-.019,z-.138,wide-.028,.039,.05);
      if (i%3 === 0) box(m.lamp,midX,y-.092,z-.16,wide-.236,.024,.012);
    }
    const top=y0+23*rise,end=z0+23*tread;
    if (!flight) {
      box(m.paving,midX,top-.327,end+rest/2,wide,.654,rest+.053);
      for(const side of ends) {
        const x=midX+side*(wide/2-.39);
        drum(m.steel,x,(top+street)/2,end+rest/2,.233,top-street,12);
      }
    }
    for (const side of [-1,0,1]) {
      const x=midX+side*(wide/2-.12);
      const segment=(z:number,y:number,z1:number,y1:number)=>{
        m.steel.strut([x,y+1.078,z],[x,y1+1.078,z1],.065,8);
        if (side) {
          m.ink.strut([x,y-.135,z],[x,y1-.135,z1],.222,4,.363);
          m.glass.quad([x,y-.035,z],[x,y+1.05,z],[x,y1+1.05,z1],[x,y1-.035,z1]);
        }
      };
      segment(z0,y0+rise,end,top);
      if (!flight) segment(end,top,end+rest,top+rise);
      for (let i=0;i<6;i++) {
        const j=4*i+.56, z=z0+j*tread;
        m.steel.strut([x,y0+j*rise-.083,z],[x,y0+j*rise+1.15,z],.064,6);
      }
    }
  }
  // Solid end cheeks extend the flights into the terrace fascia.
  for (const side of ends) {
    const x = midX+side*(wide/2+.01);
    sheet(m.ink,[x,topZ-.721],[x,topZ+.117],deck-1.012,deck-.672);
  }
}

// Street-facing shop bays share a small glazed vestibule module. It stays
// separate from the long curtain-wall runs so the door, hood, columns and
// threshold can be tuned without shifting the authored podium outline.
function shopEntry(k: Cmg, p: Point, q: Point, y0: number, y1: number) {
  const { m, box } = k;
  const width = length(p, q);
  if (width < 4.4) return;
  const centre = between(p, q, .5);
  const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
  let nx = -Math.sin(angle), nz = Math.cos(angle);
  // Choose the side away from the F1 footprint centre. This keeps the hood
  // and treads on the public side even where a return reverses its winding.
  if (nx * centre[0] + nz * centre[1] < 0) {
    nx = -nx;
    nz = -nz;
  }
  const doorWidth = Math.min(2.48, width * .34);
  const doorBottom = y0 + .048;
  const doorTop = Math.min(y1 - .115, y0 + 3.34);
  const cx = centre[0] + nx * .055, cz = centre[1] + nz * .055;

  // Recessed clear doors sit just behind the retail glazing. The dark frame
  // and two stainless jambs keep the opening legible in both day and night.
  box(m.clear, cx, (doorBottom + doorTop) / 2, cz,
    doorWidth, doorTop - doorBottom, .041, angle);
  for (const side of [-1, 1]) {
    const u = side * doorWidth / 2;
    box(m.ink, cx + Math.cos(angle) * u, (doorBottom + doorTop) / 2,
      cz + Math.sin(angle) * u, .11, doorTop - doorBottom, .23, angle);
    box(m.steel, cx + Math.cos(angle) * (u - side * .066),
      (doorBottom + doorTop) / 2, cz + Math.sin(angle) * (u - side * .066),
      .042, doorTop - doorBottom + .08, .27, angle);
  }
  box(m.steel, cx, doorTop - .048, cz, doorWidth + .22, .096, .28, angle);
  box(m.edge, cx, doorTop + .027, cz + nz * .025, doorWidth + .38, .055, .35, angle);

  // A shallow folded rain hood projects over the threshold. The opal strip
  // is deliberately narrow so it reads as a fitting rather than a second
  // illuminated facade band.
  const hoodY = doorTop + .25;
  const hoodDepth = .86;
  box(m.alu, centre[0] + nx * .45, hoodY, centre[1] + nz * .45,
    doorWidth + .78, .12, hoodDepth, angle);
  box(m.cool, centre[0] + nx * .44, hoodY - .071,
    centre[1] + nz * .44, doorWidth + .52, .038, .63, angle);
  for (const side of [-1, 1]) {
    const u = side * (doorWidth / 2 + .31);
    box(m.steel, centre[0] + Math.cos(angle) * u + nx * .05, y0 + 1.72,
      centre[1] + Math.sin(angle) * u + nz * .05, .071, 3.42, .12, angle);
  }

  // Three low granite treads settle the door onto the existing street slab.
  for (let i = 0; i < 3; i++) {
    const d = .99 - i * .29;
    box(m.paving, centre[0] + nx * d, y0 + .06 + i * .055,
      centre[1] + nz * d, doorWidth + .3, .12 + i * .022, .27, angle);
  }
}

function podiumGlass(k:Cmg,path:Plan,y0:number,y1:number,cap:boolean) {
  const { m, box, sheet } = k;
  for (let j=1;j<path.length;j++) {
    const p=path[j-1],q=path[j],centre=between(p,q,.5),w=length(p,q);
    const n=Math.ceil(w/1.493),a=Math.atan2(q[1]-p[1],q[0]-p[0]);
    sheet(m.shop,p,q,y0,y1,n,cap?6:2);
    for (let i=0;i<n;i++) {
      const [x,z]=between(p,q,i/n);
      box(m.ink,x,(y0+y1)/2,z,.105,y1-y0,.274,a);
    }
    for (const y of [y0+.215,y1-.229,(y1+y0)/2]) {
      box(m.steel,centre[0],y,centre[1],w+.012,.142,.193,a);
    }
    // Add one vestibule every few bays on the public-facing lower runs.
    // Upper pavilion and service returns stay continuous.
    if (!cap && (j === 1 || j % 3 === 0)) shopEntry(k,p,q,y0,y1);
    if (cap) {
      for(let i=0;i<5;i++) {
        const d=.283, y=y1-.4-i*.299;
        box(i===4?m.edge:m.alu,centre[0]+Math.sin(a)*d,y,
          centre[1]-Math.cos(a)*d,w+.038,.137,.526,a);
      }
    }
  }
}

function wings(k: Cmg) {
  const { m, outline, box, drum, slab } = k;
  const y = floor(3);
  // Chamfered south-west shops and curved Yunjin return. Retain the
  // survey vertices where the podium departs from the office footprint.
  const west: Plan = [[-8.76,18.95],...outline.slice(6),outline[0],[-27.12,-13.62]];
  podiumGlass(k,west,street,deck-.37,false);
  const east:Plan = [[27.5,1.79],[54.17,1.79],outline[2],outline[3],[27.25,18.1]];
  podiumGlass(k,east,street,deck-.31,false);
  for(const x of [30.83,36.51,52.64]) {
    for(const z of [-14.81,-5.66]) {
      drum(m.steel,x,(deck+street)/2,z,.371,deck-street,12);
      drum(m.ink,x,street+.142,z,.397,.282,12);
      drum(m.lamp,x,deck-1.23,z,.402,.158,12);
    }
  }
  // The soffit passes over the entire hall. Extrusion includes the
  // triangular fold at the base of the office shaft.
  slab(m.alu,plate(3),y,.438);
  const rear:Plan = [[-27.6,7.31],[27.6,7.31],[27.6,18.38],[-27.6,18.38],[-27.6,7.31]];
  podiumGlass(k,rear.slice(1),street,deck-.353,false);
  for (const x of [5.46,15.781,26.249]) {
    const z=23.754-(x-3.6)*.123;
    drum(m.alu,x,(deck+y-.402)/2,z,.277,y-deck-.402,10);
    drum(m.ink,x,deck+.127,z,.307,.254,10);
  }
  const back2:Plan = [[27.45,-3.34],[27.45,18.98],[-27.46,18.98],[-27.46,7.37]];
  podiumGlass(k,back2,deck,y-.408,false);
  const terrace:Plan = [[-38.31,-14.69],[-34.58,-17.013],[-27.53,-17.013],
    [-27.53,7.09],[27.11,7.09],[27.11,-16.626],[42.739,-16.626],
    [42.739,topZ],[50.008,topZ],[50.008,-16.626],outline[1],
    [55.32,16.61],[52.36,28.21],[49.27,31.63],[-13.86,33.026],
    [-17.983,31.782],[-34.17,12.382],[-36.22,8.01]];
  slab(m.paving,terrace,deck,.347);
  const soffit=terrace.map(([x,z]):Point=>[x*.998,z*.998]);
  slab(m.alu,soffit,deck-.332,.53);
  for(let i=0;i<terrace.length;i++) {
    if ([2,3,4,7].includes(i)) continue;
    const a=terrace[i], b=terrace[(i+1)%terrace.length];
    rail(k,a,b,deck);
    const c=between(a,b,.5), w=length(a,b), angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    box(m.edge,c[0],deck-.338,c[1],w,.318,.167,angle);
    box(m.lamp,c[0],deck-.547,c[1],w-.045,.063,.136,angle);
  }
  for (const x of [-13.75,-3.11,7.61,18.32,29.1,40.33,49.01]) {
    drum(m.stone,x,(street+deck)/2,26.92,.447,deck-street);
    drum(m.steel,x,deck-1.13,26.92,.537,.565);
  }
  const pavilion:Plan=[[33.19,5.188],[51.792,4.011],[52.08,14.835],
    [35.733,16.836],[34.711,16.54],[34.042,15.779],[33.573,14.935]];
  podiumGlass(k,[...pavilion,pavilion[0]],deck,y+.376,true);
  slab(m.alu,pavilion,y+.75,.429);
  // A narrow planted strip sits behind the metal upstand of the flat
  // roof. The adjacent stair looks into the screened service recess.
  box(m.vent,42.934,y+.921,7.885,14.32,.391,2.893,-.05);
  box(m.leaf,43.124,y+.804,12.462,15.925,.183,3.802,-.094);
  for (let i=0;i<19;i++) {
    const x=35.713+i*.815;
    fronds(k,x,y+.891,12.561-.094*(x-43.4)+1.009*Math.sin(1.69*i),.661,7);
  }
  const alcove:Plan=[[-8.969,19.037],...outline.slice(6),outline[0],[-27.665,-13.444],
    [-27.665,11.431],[-21.31,18.874]];
  podiumGlass(k,alcove.slice(0,-3),deck,y+.18,true);
  slab(m.steel,alcove,y+.515,.464);
  for (const [x,z] of [[-30.28,-7.03],[-30.086,-2.827],[-29.321,1.437]]) {
    box(m.vent,x,y+.804,z,3.321,.578,3.821,-.147);
    drum(m.ink,x,y+1.138,z,1.299,.088,12);
    drum(m.steel,x,y+1.215,z,.171,.128,8);
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      box(m.alu,x+.62*Math.cos(a),y+1.19,z+.62*Math.sin(a),.866,.034,.136,a+.219);
    }
  }
  // Western sun-breaks mark the public side, outside the commercial glass.
  for (let i=0;i<8;i++) {
    const z=2.337-i*1.981;
    box(m.edge,-33.583+z*.152,deck+2.929,z,1.04,5.746,.107,-.137);
  }
}

function seats(k:Cmg) {
  const {m,box}=k;
  for(const x of [-2.5,11.961,25.2,39.884]) {
    planter(k,x,deck,29.4,7.498,2.34);
    for (const s of ends) box(m.ink,x+s*2.25,deck+.242,27.799,.22,.482,.568);
    for (let j=0;j<6;j++) box(m.walnut,x,deck+.501,27.45+j*.121,5.681,.091,.111);
  }
  planter(k,52.909,deck,21.88,1.445,5.338);
  for(const x of [2.893,17.775,32.617,48.674]) {
    box(m.ink,x,deck+.332,30.081,.223,.663,.223);
    box(m.lamp,x,deck+.694,30.081,.189,.077,.192);
    box(m.alu,x,deck+.772,30.081,.241,.079,.241);
  }
}

export function podium(k:Cmg) {
  apron(k);
  stair(k);
  wings(k);
  seats(k);
}
