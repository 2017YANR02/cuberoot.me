import { front, length, localFace, type Point } from './space-shanghai-block';
import { sofa, table } from './space-shanghai-jin-sui-fittings';
import { yucca } from './space-shanghai-jin-sui-garden';
import { arc, elevations, office as floor, path, pi, signs, towerPlan, type Kit } from './space-shanghai-jin-sui-kit';
import { lifts } from './space-shanghai-jin-sui-lifts';

const ceiling = floor+2.537;

// Keep the glass connected to both slabs at the two real window runs.
// Deep opaque returns block the unmodelled areas beyond the suite.
function envelope(k: Kit) {
  const {m,box,slab}=k;
  slab(m.floor,towerPlan,floor-.311,floor);
  slab(m.white,towerPlan,ceiling,ceiling+.239);
  for (const f of elevations.slice(0,2)) {
    const pts=path(-11.7,11.7);
    for (let j=1; j<pts.length; j++) {
      const a=pts[j-1],b=pts[j];
      const p=f(a,floor+.101,arc(a)-.093), q=f(b,floor+.101,arc(b)-.093);
      m.pale.strut(p,q,.222,4,.203);
      m.white.strut(f(a,floor+.206,arc(a)-.116),f(b,floor+.206,arc(b)-.116),.277,4,.041);
      m.pale.strut(f(a,ceiling-.052,arc(a)-.091),f(b,ceiling-.052,arc(b)-.091),.212,4,.129);
    }
    for (const u of [-11.565,-7.74,-4.02,4.02,7.74,11.565]) {
      box(m.white,u,floor+1.271,arc(u)-.217,.462,2.566,.408,f);
      box(m.steel,u,floor+.117,arc(u)-.451,.469,.102,.072,f);
    }
  }
  const partition = (a: Point,b: Point) => {
    const f=front(a,b),w=length(a,b);
    box(m.white,0,floor+1.269,0,w,2.543,.224,f);
    box(m.steel,0,floor+.062,.132,w,.127,.062,f);
  };
  partition([11.563,16.714],[11.563,7.141]);
  partition([11.608,7.241],[1.836,7.241]);
  partition([-1.835,7.241],[-6.977,7.241]);
  partition([-6.977,7.241],[-6.977,-11.603]);
  partition([-6.937,-11.567],[-16.708,-11.567]);
  partition([-16.729,11.522],[-11.519,16.732]);
  box(m.white,0,ceiling-.135,7.257,3.991,.277,.249);
  for (const s of signs) box(m.bronze,s*1.799,floor+1.204,7.299,.081,2.403,.307);
  box(m.dark,0,ceiling-.278,7.373,3.642,.053,.091);
  // A timber perimeter follows the L-shaped suite. The inner corridor
  // keeps its stone paving between the lifts and both open leaves.
  const west = path(-11.64,11.52).map(x => [x,arc(x)-.144] as Point);
  const north = path(-11.52,11.49).map(z => [-arc(z)+.144,z] as Point);
  slab(m.ash,[...north, ...west,[11.52,10.282],[-9.285,10.282],[-9.285,-11.52]],floor-.043,floor+.017);
  box(m.steel,1.101,floor+.011,10.25,20.78,.024,.051);
  box(m.steel,-9.284,floor+.013,-.606,.037,.027,21.711);
  for (let i=-3;i<=4;i++) {
    box(m.dark,i*2.482,floor+.003,8.771,.013,.008,2.792);
  }
  for (let j=0;j<10;j++) box(m.dark,-8.15,floor+.003,9.682-j*2.288,2.222,.008,.012);
  box(m.dark,1.804,ceiling-.029,8.807,18.47,.061,.252);
  box(m.dark,-8.217,ceiling-.029,-.808,.252,.06,19.938);
  for (let j=0;j<10;j++) {
    k.light(-8.217,ceiling-.052,8.373-j*1.966,.069);
    k.light(-6.851+j*1.912,ceiling-.051,8.808,.069);
  }
}

function divider(k: Kit) {
  const {m,box}=k;
  // The two doors are pulled into their pockets. Frosted rails finish
  // at both jambs and never cross the opening.
  for (const [a,b] of [[-3.883,-1.318],[1.164,2.394],[8.646,11.517]]) {
    const f = localFace((a+b)/2,10.316,0), w=b-a;
    m.clear.quad(f(w/2,floor),f(w/2,ceiling),f(-w/2,ceiling),f(-w/2,floor));
    for (const s of signs) box(m.dark,s*(w/2-.027),floor+1.269,0,.056,2.55,.098,f);
    for (const y of [.048,1.012,1.237,2.484]) box(m.steel,0,floor+y,.005,w,.047,.073,f);
  }
  for (const u of [-1.56,1.42]) {
    box(m.steel,u,floor+1.11,10.414,.041,.68,.047);
    for (const h of [.793,1.436]) box(m.steel,u,floor+h,10.369,.049,.051,.101);
  }
  box(m.white,-.053,ceiling-.101,10.316,2.501,.211,.111);
  box(m.walnut,5.522,floor+1.271,10.321,6.284,2.557,.246);
  box(m.ink,5.529,floor+1.415,10.486,3.716,1.65,.117);
  box(m.dark,5.529,floor+1.415,10.553,3.632,1.554,.048);
  box(m.strip,5.529,floor+.555,10.502,3.51,.032,.062);
  box(m.ash,5.529,floor+.242,10.58,5.681,.432,.475);
  for (let j=0; j<8; j++) box(m.bronze,3.11+j*.688,floor+.249,10.823,.025,.389,.023);
  box(m.ink,5.529,floor+.503,10.636,1.96,.089,.126);
  const z=arc(4.02);
  box(m.white,-3.923,floor+1.268,(10.23+z)/2,.143,2.552,z-10.22);
  box(m.ash,-3.829,floor+1.213,14.224,.064,2.409,7.692);
  box(m.bronze,-3.784,floor+.133,14.225,.06,.157,7.563);
  // Fluted lining and brass corporate roundel beside the panel.
  const end = localFace(-3.789,14.198,-pi/2);
  for (let i=-12; i<=12; i++) {
    const x = i*.276;
    box(m.walnut,x,floor+1.316,.043,.036,2.132,.088,end);
  }
  box(m.walnut,0,floor+1.528,.119,2.739,1.193,.145,end);
  for (let j=0;j<24;j++) {
    const a=j*pi/12,b=(j+1)*pi/12;
    for (const i of [0,1]) {
      const r = i ? .273 : .352, y=floor+1.522+i*.071;
      const depth=.199+i*.009;
      (i ? m.teal : m.brass).triangle(end(0,y,depth),end(r*Math.cos(a),y+r*Math.sin(a),depth),end(r*Math.cos(b),y+r*Math.sin(b),depth));
    }
  }
  box(m.strip,0,floor+2.157,.081,2.611,.033,.089,end);
}

function seminar(k: Kit) {
  const {m,box}=k;
  for (const z of [11.841,13.558,15.279]) {
    // Two-place tables, pitched tubular feet, upholstered stacking chairs,
    // black recessed power rails and slender linear light tracks.
    for (let j=0; j<4; j++) {
      const x=1.776+j*2.152;
      box(m.white,x,floor+.764,z,2.116,.044,.558);
      box(m.grey,x,floor+.619,z-.18,2.024,.229,.032);
      box(m.dark,x,floor+.797,z-.167,.36,.018,.084);
      for (const s of signs) {
        const u=x+.916*s;
        for (const t of signs) {
          m.steel.strut([u+.129*s,floor+.043,z+t*.22],[u,floor+.753,z+t*.112],.042);
          box(m.ink,u+.129*s,floor+.038,z+t*.22,.087,.041,.058);
        }
        const a=x+s*.497,b=z+.561;
        box(m.grey,a,floor+.483,b,.426,.087,.443);
        box(m.grey,a,floor+.729,b+.202,.445,.324,.054);
        box(m.ink,a,floor+.849,b+.232,.304,.037,.015);
        for (const t of signs) {
          const v=a+t*.208;
          m.steel.chain([[v,floor+.046,b-.229],[v,floor+.481,b-.158],[v,floor+.473,b+.169],[v,floor+.047,b+.233]],.027);
          m.steel.chain([[v,floor+.465,b+.201],[v,floor+.876,b+.233],[a+t*.125,floor+.881,b+.236]],.026);
        }
        if (s>0 && j===2) {
          box(m.floor,a,floor+.791,z+.012,.223,.011,.249);
          box(m.ink,a+.124,floor+.795,z+.013,.014,.013,.181);
        }
      }
    }
    box(m.ink,3.29,ceiling-.047,z-.146,13.802,.113,.289);
    box(m.lamp,3.29,ceiling-.021,z+.665,13.734,.057,.053);
    for (let j=0;j<6;j++) k.light(-2.377+j*2.207,ceiling-.094,z-.146,.079);
  }
  for (const x of [-3.286,10.687]) {
    box(m.louver,x,ceiling-.035,13.393,.243,.074,4.944);
    yucca(k,x,floor+.018,10.983,.936);
  }
}

function workstations(k: Kit) {
  const {m,box}=k;
  for (const z of [-7.595,-3.713,.756,4.818]) {
    const x=-12.693;
    box(m.white,x,floor+.762,z,3.353,.047,1.588);
    box(m.grey,x,floor+.998,z,3.219,.469,.044);
    for (const s of signs) {
      const u=x+1.557*s;
      box(m.steel,u,floor+.386,z,.065,.756,1.445);
      for (const t of signs) {
        const v=z+t*.355, a=x+s*.785;
        box(m.ink,a,floor+.817,v,.343,.066,.184);
        box(m.steel,a,floor+.971,v,.071,.265,.046);
        box(m.ink,a,floor+1.165,v,.609,.35,.051);
        box(m.teal,a,floor+1.159,v+t*.031,.568,.309,.019);
        box(m.dark,a,floor+.802,v+t*.248,.432,.038,.116);
        box(m.white,a+s*.447,floor+.804,v+t*.227,.204,.039,.256);
        const chair=v+t*.846;
        box(m.ink,a,floor+.501,chair,.451,.091,.445);
        box(m.grey,a,floor+.736,chair+t*.191,.462,.478,.081);
        k.cylinder(m.steel,a,floor+.299,chair,.063,.357,.069,8);
        for (let j=0; j<5; j++) {
          const b=j*pi*2/5;
          m.dark.strut([a,floor+.144,chair],[a+.308*Math.cos(b),floor+.05,chair+.308*Math.sin(b)],.043);
        }
      }
    }
  }
  // A shallow bank of lockers along the service core leaves the entire
  // inner passage and a turning circle in front of the north windows.
  for (let i=0;i<7;i++) {
    const z=-9.15+i*1.074;
    box(m.white,-7.314,floor+1.077,z,.482,2.116,1.049);
    for (const s of signs) {
      box(m.ash,-7.569,floor+1.076,z+s*.264,.036,2.074,.516);
      box(m.bronze,-7.593,floor+1.157,z+s*.077,.038,.233,.031);
    }
  }
  for (let i=0;i<5;i++) {
    const z=-9.44+i*3.643;
    for (const x of [-10.45,-12.873,-15.17]) {
      box(m.steel,x,ceiling-.021,z,.703,.045,.657);
      box(m.lamp,x,ceiling-.052,z,.652,.032,.619);
    }
  }
  box(m.walnut,-13.291,floor+.456,-10.914,5.841,.892,.991);
  box(m.floor,-13.291,floor+.947,-10.911,5.893,.102,1.015);
  for (let i=0;i<6;i++) {
    box(m.ash,-15.739+i*.979,floor+.471,-10.409,.961,.757,.039);
    box(m.bronze,-15.739+i*.979,floor+.751,-10.375,.163,.039,.044);
  }
  // The pantry is separated from the window-side passage by a low
  // service run, with an open niche between two upper racks.
  for (const side of signs) {
    const x=-13.197+side*1.891;
    box(m.ash,x,floor+1.919,-11.222,1.462,.842,.465);
    for (const s of signs) box(m.white,x+s*.366,floor+1.917,-10.975,.713,.811,.059);
    box(m.strip,x,floor+1.489,-11.14,1.363,.028,.129);
  }
  box(m.walnut,-13.206,floor+1.674,-11.268,2.266,.05,.366);
  for (let i=0;i<4;i++) k.cylinder(m.white,-13.911+i*.334,floor+1.789,-11.25,.074,.186,.056,8);
  box(m.ink,-14.427,floor+1.218,-10.819,.443,.46,.421);
  box(m.steel,-14.429,floor+1.356,-10.586,.403,.128,.072);
  box(m.dark,-14.427,floor+1.068,-10.554,.386,.055,.244);
  k.cylinder(m.white,-14.422,floor+1.156,-10.527,.062,.118,.044,10);
  yucca(k,-16.324,floor+.018,7.954,1.114);
  yucca(k,-15.599,floor+.018,-8.747,1.289);
}

export function offices(k: Kit) {
  envelope(k);
  lifts(k,floor,true);
  divider(k);
  seminar(k);
  workstations(k);
  sofa(k,-11.168,floor+.018,13.288,-pi/2,3);
  sofa(k,-8.805,floor+.018,14.718,pi,2);
  sofa(k,-7.533,floor+.018,12.719,pi/2,1);
  table(k,-9.517,floor+.018,13.16,0,1.534);
  yucca(k,-11.138,floor+.018,15.461,1.184);
  yucca(k,-4.605,floor+.018,17.357,.969);
  // A low book wall closes the back of the waiting area. Solid ends
  // keep each shelf clear of the pocket door and the window return.
  for (const z of [11.451,12.469,13.487,14.505,15.523]) {
    k.box(k.m.ash,-4.16,floor+.386,z,.343,.713,1.012);
    k.box(k.m.walnut,-4.335,floor+.419,z,.049,.603,.981);
    k.box(k.m.bronze,-4.364,floor+.615,z,.016,.066,.187);
  }
  k.box(k.m.floor,-4.215,floor+.781,13.487,.543,.089,5.298);
  for (let j=0; j<3;j++) {
    const h=.991+j*.547;
    k.box(k.m.ash,-4.135,floor+h,13.478,.365,.073,5.027);
    for (let i=0;i<25;i++) {
      if ((j+i)%8===0 || (j*6+i)%7===1) continue;
      const z=11.202+i*.186;
      const tall=.215+.148*Math.abs(Math.sin(1.31*j+2.371*i));
      k.box([k.m.teal,k.m.walnut,k.m.floor,k.m.grey,k.m.brass][(j*23+3*i)%5],-4.189,floor+h+.035+tall/2,z,.204,tall,.155);
    }
  }
  for (const z of [11.405,14.567,16.033]) {
    k.box(k.m.dark,-8.054,ceiling-.031,z,6.507,.065,.171);
    k.box(k.m.strip,-8.054,ceiling-.064,z,6.339,.022,.079);
  }
}
