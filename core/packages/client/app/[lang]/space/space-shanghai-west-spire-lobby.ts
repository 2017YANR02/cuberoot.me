import { localFace } from './space-shanghai-block';
import { entry, gates, lifts } from './space-shanghai-west-spire-doors';
import { pot } from './space-shanghai-west-spire-garden';
import { ends, fillet, lobby as y, street, type Cmg } from './space-shanghai-west-spire-kit';

const ceiling = y+12.5, doorway = -13.7, inner = -5.23, side = 26.62;
const bank = 8.983;

function architecture(k:Cmg) {
  const { m, box, slab, drum, sign } = k;
  const span = doorway - inner;
  box(m.floor,0,y-.089,(doorway+inner)/2,53.57,.178,-span+.28);
  box(m.grey,0,y-.1,1.114,53.171,.189,12.614);
  box(m.ink,0,y+.006,doorway-.06,53.113,.016,.184);
  // Full-height channels in the back wall overlook the lower lift hall.
  for (const [a,b] of [[-26.62,-bank-2.197],[-bank+2.197,bank-2.197],[bank+2.197,26.62]]) {
    const x=(a+b)/2;
    box(m.stone,x,(y+ceiling)/2,inner+.216,b-a,ceiling-y,.451);
    box(m.steel,x,y+.049,inner-.023,b-a-.012,.093,.059);
    for(const edge of [a+.044,b-.044]) {
      box(m.ink,edge,y+6.21,inner-.096,.082,12.433,.174);
      box(m.edge,edge,y+6.204,inner-.199,.041,12.421,.047);
    }
  }
  for (const dir of ends) {
    const x=dir*bank;
    box(m.stone,x,y+7.307,inner+.231,4.394,4.26,.476);
    box(m.ink,x,y+10.942,inner+.381,4.403,2.991,.043);
    box(m.glass,x,y+10.137,inner+.092,4.37,1.43,.035);
    box(m.steel,x,y+10.85,inner+.092,4.39,.059,.065);
    for (const s of ends) box(m.stone,x+s*2.148,y+10.935,inner+.216,.096,2.985,.47);
    lifts(k,x,inner-.041,y+.004,5.193);
    gates(k,x,inner-.91,y);
    // A marble threshold between the main hall and the lift cars.
    box(m.grey,x,y-.011,inner-.884,4.39,.049,1.782);
    pot(k,x-dir*2.747,y,inner-.552,1.037);
    pot(k,x+dir*2.757,y,inner-.663,.842);
    slab(m.paving,fillet(dir*24.11,doorway-1.461,1.33,1.33,.575,5),y+.209,y+.209-street);
    drum(m.alu,dir*24.11,(ceiling+y)/2,doorway-1.461,.58,12.545,16);
    drum(m.ink,dir*24.11,y+.472,doorway-1.461,.588,.519,16);
  }
  box(m.ink,0,y+6.207,7.338,53.47,12.583,.287);
  for (const s of ends) {
    box(m.stone,s*26.607,y+6.192,.985,.285,12.43,12.728);
    box(m.steel,s*26.607,y+.116,1.017,.306,.238,12.678);
  }
  box(m.vent,-side,y+6.25,(doorway+inner)/2,.161,12.5,-span);
  box(m.steel,-side+.115,y+6.25,(doorway+inner)/2,.113,12.496,.115);
  box(m.grey,-side+.135,y+4.152,(doorway+inner)/2,.132,8.301,-span-.067);
  box(m.ivory,0,ceiling+.132,-10.338,55.245,.274,12.371);
  for (let i=-8;i<=8;i++) {
    const x=i*3.176;
    box(m.ink,x,ceiling-.03,-9.954,.144,.066,8.233);
    for (let j=0;j<3;j++) box(m.lamp,x,ceiling-.067,-6.77-j*2.952,.085,.03,.306);
    drum(m.lamp,x+.026,ceiling-.018,-5.547,.073,.071,8);
  }
  for(const z of [-13.577,-5.986]) box(m.vent,0,ceiling-.019,z,52.795,.057,.155);

  entry(k,0,doorway,Math.PI,side*2);
  entry(k,side,(doorway+inner)/2,-Math.PI/2,-span);
  // A solid mat substrate prevents a hovering sill above the pavement.
  box(m.grey,0,(y+street)/2,doorway-1.14,6.851,y-street,2.276);
  box(m.grey,side+1.137,(y+street)/2,(doorway+inner)/2,2.287,y-street,6.834);
  box(m.ink,0,y+.009,doorway+2.29,7.46,.024,.707);
  box(m.ink,side-2.29,y+.009,(doorway+inner)/2,.712,.024,7.649);
  // Brushed reveals on the outside of the tall side entrance.
  for(const dz of [doorway+.247,inner-.291]) {
    box(m.steel,27.183,y+6.216,dz,1.084,12.512,.468);
    box(m.ink,27.755,y+6.21,dz,.069,12.511,.314);
  }
  box(m.ink,0,12.958,doorway+.192,53.391,.301,1.472);
  sign(m.edge,localFace(0,inner-.031,Math.PI),'CMG',[0,y+4.292,.032],4.53,.925,.074);
}

function concierge(k:Cmg) {
  const {m,box,slab,drum}=k;
  const x=17.498, z=-6.871;
  // Stepped dark counter, with a lower accessible writing return.
  slab(m.ink,fillet(x,z,7.087,.912,.113,2),y+.768,.671);
  slab(m.steel,fillet(x,z,6.807,.741,.116,2),y+.107,.118);
  box(m.ink,x+.982,y+.922,z-.336,5.147,.354,.235);
  box(m.steel,x+.981,y+1.102,z-.335,5.152,.037,.289);
  box(m.edge,x-2.56,y+.784,z-.024,1.901,.038,.876);
  for(const offset of [-.532,1.371]) {
    box(m.steel,x+offset,y+.937,z,.054,.331,.118);
    box(m.ink,x+offset,y+1.153,z+.058,.65,.381,.066);
    box(m.navy,x+offset,y+1.154,z+.094,.612,.345,.015);
    box(m.ink,x+offset,y+.78,z+.328,.513,.023,.17);
    const a=x+offset;
    drum(m.steel,a,y+.261,z+.934,.042,.484,8);
    drum(m.rug,a,y+.521,z+.934,.236,.08);
    box(m.ink,a,y+.772,z+1.114,.437,.389,.077);
  }
  for(const u of [-9.44,-7.92,-6.4,-4.88,4.88,6.4,7.92,9.44]) {
    drum(m.steel,u,y+.028,-11.39,.173,.045);
    drum(m.steel,u,y+.485,-11.39,.028,.903,8);
    drum(m.ink,u,y+.91,-11.39,.041,.087,8);
    if(u!==-4.88&&u!==9.44) box(m.navy,u+.758,y+.897,-11.39,1.514,.082,.017);
  }
  for (const s of ends) {
    for(let j=0;j<5;j++) pot(k,s*(13.41+j*.961),y,-13.037,.94-.052*(j%3));
  }
  box(m.steel,5.294,y+.063,-6.084,.621,.118,.612);
  box(m.ink,5.294,y+.95,-6.084,.535,1.716,.213);
  box(m.navy,5.294,y+1.338,-6.197,.481,.801,.019);
  for (let i=0;i<8;i++) box(i===0?m.gold:m.cool,5.241,y+1.641-.074*i,-6.212,.281,.014,.009);
}

export function lobby(k:Cmg) {
  architecture(k);
  concierge(k);
}
