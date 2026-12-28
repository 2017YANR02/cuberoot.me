import { tree } from './space-shanghai-planting';
import { localFace, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { foyer, grade, pair, pi, south, type Kit } from './space-shanghai-standard-chartered-kit';
import { ribbonMark } from './space-shanghai-standard-chartered-signs';

// Narrow upright leaves at the core and broad folded leaves below it.
// Use the same family in stone planters, the meeting nook and desktop pots.
export function cluster(k: Kit, x: number, y: number, z: number, r: number, h: number, count = 14) {
  const { m }=k;
  for(let i=0;i<count;i++) {
    const a=x+z+i*2.39996, c=Math.cos(a), s=Math.sin(a), t=i/count;
    const reach=r*(.992-.714*t), lift=h*(.448+.552*t), w=.158*r;
    const p=(d:number,v:number,u=0):Vec3=>[x+c*d*reach+s*u,y+lift*v,z+s*d*reach-c*u];
    const root=p(0,0), rib=p(.48,.862), tip=p(1,.68+.38*t);
    for(const side of pair) {
      const edge=p(.57,.715,side*w);
      m.herb.triangle(root,rib,edge);
      (i%3===1?m.herb:m.fern).triangle(rib,tip,edge);
    }
  }
}

export function pot(k: Kit, x: number, y: number, z: number, h: number, dark = false) {
  const { m,round }=k;
  round(dark?m.ink:m.paint,x,z,y,y+.306*h,.204*h,.136*h,9);
  round(m.mullion,x,z,y+.295*h,y+.314*h,.182*h,.183*h,9);
  cluster(k,x,y+.309*h,z,h*.364,h*.683,h<.7?9:16);
}

function palm(k: Kit, x: number, z: number) {
  const {m,round}=k;
  round(m.ink,x,z,foyer,foyer+.614,.538,.386,14);
  round(m.mullion,x,z,foyer+.553,foyer+.628,.555,.539,14);
  round(m.walnut,x,z,foyer+.606,foyer+1.124,.176,.239,9);
  const centre:Vec3=[x,foyer+1.041,z];
  for(let i=0;i<15;i++) {
    const a=i*2.4, c=Math.cos(a), s=Math.sin(a), far=1.078-i*.046;
    const frond=(t:number,w=0):Vec3=>[x+c*far*t+s*w,centre[1]+t*(1.71+t*(i*.086-1.631)),z+s*far*t-c*w];
    m.herb.chain([centre,frond(.4),frond(.745),frond(1)],.019);
    for(let j=1;j<=7;j++) {
      const t=.11*j, w=(.094+.079*Math.sin(t*pi));
      for(const side of pair) {
        const tip=frond(t+.163,w*side);
        tip[1]-=.066;
        (i%3===2?m.herb:m.fern).triangle(frond(t),tip,frond(t+.102));
      }
    }
  }
}

// The two edges of the forecourt stop at footways 1300193612 and
// 166602827. A wide opening links them to the fan of the entrance stair.
const apron: Plan = [
  [-28.312,-27.755],[-6.678,-28.037],[-6.678,-28.92],[5.049,-29.128],
  [5.049,-28.188],[11.055,-28.263],[19.61,-25.866],[40.964,-.886],
  [41.523,11.96],[31.07,40.143],[17.545,54.056],[6.932,54.921],
  [6.932,55.047],[-6.932,56.174],[-6.932,56.057],[-13.19,56.57],
  [-26.419,51.162],[-29.105,25.343],
];
const base: Plan = [
  [-21.612,-18.243],[-10.582,-18.243],[-10.582,-21.271],[10.582,-21.271],
  [10.582,-18.858],[20.562,-18.858],[38.55,3.093],[21.372,18.955],
  [10.715,18.955],[10.715,31.27],[-10.715,31.27],[-10.715,18.955],[-21.612,18.955],
];
function apronSteps(k: Kit) {
  const { m,box,slab }=k;
  slab(m.ground,apron,0,grade);
  slab(m.rose,base,grade-.032,foyer);
  box(m.ink,0,foyer-.023,31.179,21.437,.046,.191);
  box(m.brass,0,foyer+.006,25.392,2.072,.012,11.522);
  for(const s of pair) {
    for(const z of [21.785,25.357,28.967]) {
      box(m.ink,s*5.818,foyer+.004,z,9.411,.008,.071);
    }
    for(let i=0;i<3;i++) box(m.ink,s*(1.101+i*3.273),foyer+.005,25.382,.046,.01,11.382);
    // Granite cheek walls continue down to the end of the bottom riser.
    box(m.rose,10.293*s,.859,32.665,.888,1.312,2.812);
    box(m.ink,10.291*s,1.519,32.665,.939,.061,2.898);
    box(m.lamp,10.289*s,1.241,34.088,.577,.051,.047);
    // The office entrance opposite has cheeks flanking its central rail.
    box(m.rose,7.597*s,.847,-22.645,1.482,1.292,2.797);
    box(m.sill,7.597*s,1.519,-22.646,1.531,.063,2.828);
    box(m.herb,7.597*s,1.747,-22.641,1.342,.43,2.626);
    for(const x of [7.824,9.092]) for(let i=0;i<6;i++)
      box(m.walnut,s*x,foyer+.034,21.344+i*.137,.895,.068,.109);
  }
  for(let i=0;i<4;i++) box(m.brass,(i-1.5)*.096,grade+.008,44.85,.046,.016,21.443);
  for (const s of pair) {
    // Granite kerbs reset at the two vehicle-free crossings. Mark the
    // top and bottom of each stair with paired brushed-steel shoes.
    for (const x of [4.728,8.524]) {
      box(m.rose,s*x,grade+.006,43.773,.099,.016,16.943);
      box(m.mullion,s*x,grade+.007,43.773,.033,.02,16.948);
    }
    for(let i=0;i<7;i++) {
      const x=s*(.168+i*.329);
      box(m.brass,x,grade+.017,34.593,.298,.034,.274);
      box(m.brass,x,foyer+.016,30.651,.303,.032,.269);
    }
  }
  for(const x of [-9.373,-5.638,5.638,9.373]) {
    box(m.mullion,x,grade+.014,34.668,2.943,.026,.272);
    for(let j=0;j<12;j++) box(m.sill,x-1.349+j*.243,grade+.034,34.671,.119,.016,.229);
  }
}

function bed(k: Kit, x: number, z: number, w: number, d: number, turn = 0) {
  const {m,panel}=k, f=localFace(x,z,turn);
  panel(m.rose,f,0,grade+.174,0,w,.348,d);
  panel(m.stone,f,0,grade+.347,0,w+.091,.087,d+.088);
  panel(m.herb,f,0,grade+.42,0,w-.296,.134,d-.298);
  for (const s of pair) {
    panel(m.herb,f,0,grade+.596,s*(d/2-.451),w-.442,.371,.512);
    panel(m.herb,f,s*(w/2-.46),grade+.595,0,.484,.332,d-1.427);
  }
  for(let j=0;j<Math.max(3,Math.floor(w/1.384));j++) {
    const p=f(-w/2+.771+j*1.389,grade+.69,d/2-.417);
    cluster(k,...p,.368,.221+(j%3)*.064,7);
  }
}

function courtyard(k: Kit) {
  const { m,g,box,round }=k;
  for(const s of pair) {
    palm(k,s*8.26,26.707);
    bed(k,s*16.248,27.437,9.393,14.995);
    bed(k,s*17.966,40.227,8.553,6.029);
    for(const [x,z,h] of [[16.451,29.923,7.72],[17.293,40.077,6.964]]) {
      tree(g,[s*x,grade+.402,z],h+(s>0?.81:0),h*.291,m.walnut.material,m.leaves.material);
    }
    // Lower planting around the garden gates leaves the address visible.
    box(m.herb,15.61*s,foyer+.195,18.018,8.749,.442,1.205);
    for(let j=0;j<5;j++) cluster(k,s*(12.145+j*1.726),foyer+.359,18.147,.541,.393,8);
    for(let j=0;j<3;j++) {
      const x=s*(5.04+j*3.41);
      round(m.mullion,x,37.883,grade,grade+.818,.103,.137,9);
      round(m.lamp,x,37.883,grade+.796,grade+.878,.099,.097,9);
      round(m.alloy,x,37.883,grade+.867,grade+.939,.113,.102,9);
    }
    for(let i=0;i<5;i++) box(m.walnut,s*17.88,.751,43.362+i*.107,4.313,.061,.081);
    for(const x of [16.212,19.546]) box(m.ink,x*s,.457,43.59,.168,.54,.507);
    // Stainless cut-off lanterns at the forecourt corners.
    const x=s*12.54, z=36.517;
    round(m.mullion,x,z,grade,5.86,.078,.154,9);
    for(const e of pair) {
      box(m.mullion,x+e*.373,5.623,z,.896,.102,.112);
      round(m.mullion,x+e*.732,z,5.488,5.846,.238,.296,8);
      round(m.lamp,x+e*.732,z,5.432,5.502,.264,.259,8);
    }
  }
  // A low double loop of colour wraps the left parterre. Across the stair
  // a small freestanding ribbon stands on a plinth of polished stone.
  for(const s of pair) {
    box(s>0?m.blue:m.lime,-16.426,.946,27.118+s*4.047,8.461,.522,.337);
    box(s>0?m.lime:m.blue,-16.426+s*4.049,.939,27.118,.342,.513,7.767);
  }
  box(m.rose,12.63,.941,33.245,3.167,1.453,1.78);
  box(m.ink,12.63,1.682,33.245,3.254,.09,1.814);
  ribbonMark(k,south,[12.63,3.042,33.089],2.758,.268);
  for (const x of [-10.034,-7.445,-4.86]) {
    round(m.ink,x,47.499,grade,.576,.24,.327,10);
    round(m.alloy,x,47.499,.549,12.658+(x===-7.445?.91:0),.047,.097,9);
  }
  bed(k,-24.124,-.441,5.853,22.088);
  bed(k,30.278,19.841,12.578,5.167,-.743);
  tree(g,[-24.216,grade+.344,-4.513],7.353,2.538,m.walnut.material,m.leaves.material);
  tree(g,[30.43,grade+.364,20.117],6.935,2.138,m.walnut.material,m.leaves.material);
}

export function streetGarden(k: Kit) {
  apronSteps(k);
  courtyard(k);
}
