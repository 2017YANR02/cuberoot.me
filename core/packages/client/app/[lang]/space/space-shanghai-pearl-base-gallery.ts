import { localFace } from './space-shanghai-block';
import { TAU, axis, band, core, deck, deg, faceAt, polar, trim, type LowerKit } from './space-shanghai-pearl-base-kit';

const station = TAU/72;
const roof = 93.65 - .38/2;

// Exactly one bay between two of the original 72 stations. These unglazed
// openings face the three gaps between the vertical concrete tubes.
function slidingDoor(k: LowerKit, i: number) {
  const {m,box} = k;
  const a = (i+.5)*station;
  const face = faceAt(a,22.25*Math.cos(station/2));
  const half = 22.25*Math.sin(station/2);
  box(m.silver,face,[2*half+.13,.148,.254],[0,deck+2.43,.051]);
  box(m.seam,face,[2*half-.08,.036,.071],[0,deck+2.344,.146]);
  box(m.gunmetal,face,[.27,.084,.076],[0,deck+2.408,.202]);
  box(m.glow,face,[1.417,.026,.039],[0,deck+2.321,.109]);
  box(m.nickel,face,[2*half,.012,.153],[0,deck+.005,0]);
  for (const side of [-1,1]) {
    const x = side*(half-.047);
    box(m.silver,face,[.124,2.385,.235],[x,deck+1.183,.062]);
    box(m.brass,face,[.024,2.215,.062],[x,deck+1.18,.182]);
    // Park each sliding leaf on a real second track, parallel to its own
    // sidelight on the polygonal wall. The centre remains clear for walking.
    const leaf = faceAt(a+side*station,22.25*Math.cos(station/2));
    const l = side>0 ? 0 : -half+.03, r = side>0 ? half-.03 : 0;
    m.glass.quad(leaf(l,deck+.085,.154),leaf(r,deck+.085,.154),
      leaf(r,deck+2.293,.154),leaf(l,deck+2.293,.154));
    for (const u of [l,r]) box(m.nickel,leaf,[.056,2.319,.068],[u,deck+1.186,.154]);
    for (const y of [.095,2.281]) box(m.silver,leaf,[r-l,.105,.067],[(r+l)/2,deck+y,.156]);
    for (const y of [.998,1.059]) box(m.red,leaf,[r-l-.061,.021,.018],[(r+l)/2,deck+y,.169]);
  }
}

function coffer(k: LowerKit) {
  const { m } = k;
  // Keep the north stair bay clear. Its soffit is high and blind, with no
  // false skylight or hole through the lower sphere. The upper landing fits
  // below it when the 98 m visitor level is present.
  const a = 260*deg, b = 280*deg, inside = 15.4, outside = 19.9;
  const ceiling = 100.87;
  band(m.panel,[[3.19,roof],[inside,roof]],72);
  band(m.panel,[[outside,roof],[22.1,roof]],72);
  band(m.panel,[[inside,roof],[outside,roof]],68,b,a+TAU);
  band(m.panel,[[inside,roof],[inside,ceiling],[outside,ceiling],[outside,roof]],4,a,b);
  for (const end of [a,b]) {
    const top = end===a ? ceiling : 98;
    const r = end===a ? inside : outside, q = end===a ? outside : inside;
    m.panel.quad(polar(end,r,roof),polar(end,q,roof),polar(end,q,top),polar(end,r,top));
  }
  // A return above the upper exit prevents a view through the back of
  // the exterior skin in the low-detail version.
  const end = b+15*deg;
  band(m.panel,[[inside,98],[inside,ceiling],[outside,ceiling]],3,b,end);
  band(m.panel,[[outside,ceiling],[outside,98]],2,b,b+10*deg);
  band(m.panel,[[outside,ceiling],[outside,100.29]],1,b+10*deg,end);
  m.panel.quad(polar(end,outside,98),polar(end,inside,98),polar(end,inside,ceiling),polar(end,outside,ceiling));
  // Upper landing and sill meet the 98 m floor without overlapping it.
  band(m.stone,[[outside,98],[inside,98]],3,b,end);
}

// Red rail and wire screen: https://www.thechinajourney.com/oriental-pearl-tower/
// The channels and saddle sections are estimates fitted to the existing
// posts. Mirror the sill at the head, reversing the sweep for the soffit.
function balconyGuard({m}: LowerKit) {
  const meshR = 24.45;
  band(m.net,[[meshR,deck+.17],[meshR,roof-.17]],72);
  for (const bottom of [true,false]) {
    const y = (h: number) => bottom ? deck+h : roof-h;
    const channel: [number,number][] = [
      [meshR+.052,y(0)],[meshR+.052,y(.138)],[meshR+.036,y(.16)],
      [24.279,y(.16)],[24.25,y(.136)],[24.25,y(0)],
    ];
    const gasket: [number,number][] = [
      [meshR+.026,y(.16)],[meshR+.018,y(.191)],[meshR-.018,y(.191)],[meshR-.026,y(.16)],
    ];
    band(bottom ? m.nickel : m.silver,bottom ? channel : channel.reverse(),72);
    band(m.seam,bottom ? gasket : gasket.reverse(),72);
  }
  band(m.red,[[24.173,deck+1.024],[24.224,deck+1.019],[24.262,deck+1.044],
    [24.262,deck+1.094],[24.226,deck+1.123],[24.174,deck+1.116],
    [24.152,deck+1.082],[24.152,deck+1.052],[24.173,deck+1.024]],72);
  // Drop the grip support inside the luminous rim (r >= 24.28, h >= .8725)
  // before turning out to the post. Both ends terminate inside solid metal.
  for (let i=0; i<72; ++i) {
    const f = localFace(0,0,i*station);
    const section = (r0: number, h0: number, r1: number, h1: number, half: number) => [
      f(r0,deck+h0,half), f(r1,deck+h1,half), f(r1,deck+h1,-half), f(r0,deck+h0,-half),
    ];
    const saddle = [
      section(24.183,1.042,24.239,1.042,.076),
      section(24.197,.844,24.245,.861,.029),
      section(24.273,.753,24.295,.81,.029),
      section(meshR,.753,meshR,.81,.046),
    ];
    for (let j=1; j<saddle.length; ++j) {
      const p = saddle[j-1], q = saddle[j];
      for (let side=0; side<4; ++side) {
        const next = (side+1)%4;
        m.nickel.quad(p[side],q[side],q[next],p[next]);
      }
    }
  }
}

export function balconyShell(k: LowerKit) {
  const {m,box} = k;
  // The separate exterior always supplies the threshold and reveals, even
  // when the interior is streamed out. The old outer ring survives intact.
  const lip = 24.88-2.85;
  band(m.stone,[[lip,deck],[3.18,deck]],72);
  coffer(k);
  balconyGuard(k);
  for (let i = 0; i < 72; ++i) {
    const a=i*station, door = i%24===10;
    m.gunmetal.strut(polar(a,22.25,deck),polar(a,22.25,roof),.092);
    if (door) slidingDoor(k,i);
    else {
      band(m.glass,[[22.25,deck+.496],[22.25,deck+2.53]],1,a,a+station);
      if (i%3===1) {
        const face = faceAt(a,22.25);
        box(m.nickel,face,[.128,3.255,.189],[0,deck+1.639,0]);
      }
    }
  }
  for (let i=0;i<3;++i) {
    const a=(11+24*i)*station, b=a+23*station;
    trim(m.panel,22.157,22.348,deck-.008,deck+.467,23,a,b);
    trim(m.nickel,22.121,22.378,deck+.466,deck+.518,23,a,b);
    band(m.gunmetal,[[22.358,deck+.062],[22.358,deck+.126]],23,a,b);
    // Seat each run of fixed glass in tapered beads. Both ends die into
    // the jambs, clear of the sliding leaves on the outer track.
    band(m.seam,[[22.292,deck+.518],[22.268,deck+.562],
      [22.232,deck+.562],[22.208,deck+.518]],23,a,b);
    band(m.seam,[[22.208,deck+2.502],[22.232,deck+2.458],
      [22.268,deck+2.458],[22.292,deck+2.502]],23,a,b);
  }
  trim(m.panel,22.13,22.38,deck+2.527,roof+.012);
  band(m.gunmetal,[[22.137,deck+2.531],[22.137,deck+2.502],[22.39,deck+2.502]],72);
  band(m.nickel,[[22.39,deck+2.502],[22.39,deck+2.59],[22.374,deck+2.602]],72);
}

// Curved backs and slatted seats follow the cores. Leave all three radial
// aisles and a continuous walking loop between the seats and the glazing.
function seating(k: LowerKit, i: number) {
  const {m} = k;
  const center = core(i), bearing = axis+i*TAU/3;
  const a=bearing-28*deg, b=bearing+28*deg;
  trim(m.gunmetal,4.483,4.633,deck+.276,deck+.936,11,a,b,center);
  for (let j = 0; j<4; ++j) {
    const y=deck+.538+j*.095;
    trim(m.veneer,4.612,4.681,y,y+.081,11,a,b,center);
  }
  for (let j=0;j<5;++j) {
    const r=4.66+.092*j;
    trim(m.veneer,r,r+.083,deck+.407,deck+.474,11,a,b,center);
  }
  for (let j=0;j<6;++j) {
    const angle=a+(b-a)*(.055+.89*j/5);
    const face=faceAt(angle,4.853,false,center);
    k.box(m.gunmetal,face,[.088,.078,.548],[0,deck+.372,0]);
    k.box(m.nickel,face,[.089,.369,.129],[0,deck+.18,-.072]);
    k.box(m.seam,face,[.175,.039,.19],[0,deck+.021,-.072]);
    if (j===0||j===5) {
      m.nickel.strut(face(0,deck+.602,.193),face(0,deck+.469,.193),.049,8);
      m.nickel.strut(face(0,deck+.602,.193),face(0,deck+.682,-.22),.054,8);
    }
  }
}

export function viewingHall(k: LowerKit) {
  const {m,box} = k;
  k.lift(deck);
  for (let i=0; i<3; ++i) {
    const center = core(i);
    seating(k,i);
    trim(m.nickel,4.418,4.528,deck,deck+.142,32,0,TAU,center);
    trim(m.nickel,4.416,4.566,roof-.355,roof-.151,32,0,TAU,center);
    band(m.glow,[[4.52,roof-.366],[4.593,roof-.366],[4.593,roof-.317]],32,0,TAU,center);
  }
  // The outer balcony already has its own deck and ceiling. Only joints
  // and the narrow drain grating sit above the old folded metal threshold.
  for (const r of [22.565,23.092,23.61,24.026]) {
    band(m.gunmetal,[[r+.012,deck+.003],[r,deck+.003]],72);
  }
  for (let i=0; i<144; ++i) {
    const a = i*TAU/144;
    const edge = localFace(0,0,a);
    m.gunmetal.quad(edge(22.402,deck+.004,-.006),edge(22.402,deck+.004,.006),
      edge(24.19,deck+.004,.006),edge(24.19,deck+.004,-.006));
  }
  for (const r of [14.916,19.985,21.682]) {
    band(m.brass,[[r+.042,deck+.004],[r,deck+.004]],72);
  }
  trim(m.gunmetal,14.747,15.288,roof-.193,roof+.013);
  band(m.glow,[[14.816,roof-.198],[15.045,roof-.198]],72);
  trim(m.nickel,20.16,20.924,roof-.159,roof+.016);
  band(m.glow,[[20.236,roof-.163],[20.316,roof-.163]],72);
  band(m.seam,[[20.417,roof-.164],[20.84,roof-.164]],72);
  for(let i=0;i<72;++i) {
    const a=(i+.5)*station;
    const face=faceAt(a,20.608);
    for (const d of [-.115,0,.115]) box(m.nickel,face,[1.79,.032,.035],[0,roof-.179,d]);
    if (i%2===0 && !(i>=52&&i<=55)) k.downlight(polar(a,17.699,roof));
    if (i%3===0) k.downlight(polar(a,23.278,roof),.091);
    if (i%24===10) {
      k.downlight(polar(a,9.556,roof),.145);
      k.downlight(polar(a,12.658,roof),.145);
    }
  }
  for (const a of [263,270,277]) k.downlight(polar(a*deg,17.65,100.87),.163);
  // Short belt queues on the two sides of the lift approach. The mouth
  // opens out into the ring so walkers can turn in either direction.
  const queue = faceAt(52.5*deg,10.46);
  for (const side of [-1,1]) {
    for (let j=0;j<4;++j) {
      const x=side*(1.22+.058*j), d=j*1.481;
      const at = queue(x,deck,d);
      const center: [number,number] = [at[0],at[2]];
      band(m.nickel,[[.162,deck],[.153,deck+.023],[.078,deck+.054],[.032,deck+.057],
        [.032,deck+.921],[.045,deck+.936],[.045,deck+.991],[.011,deck+1.009]],10,0,TAU,center);
      if (j) m.red.strut(queue(x,deck+.946,d),queue(x-side*.058,deck+.946,d-1.481),.012,4,.061);
    }
  }
}
