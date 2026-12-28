import { localFace } from './space-shanghai-block';
import { east, gallery, lobby, sides, west, type Expo } from './space-shanghai-expo-center-kit';
import type { Vec3 } from './space-state';

// Gate 2 at the south end looks through the tall Green Hall to the park.
// Leave the central sightline and the cross-aisle to both plenaries clear.
function garden(k: Expo) {
  const {m,box,pane}=k;
  // A planted wall on the back of the raked acoustic enclosure. Shallow
  // troughs project from it, with deeper planting at the exposed edges.
  const face=localFace(32.734,0,Math.PI/2);
  box(m.recess,32.796,15.901,0,.424,14.397,35.642);
  pane(m.leaf,face,-17.536,17.536,9.043,22.786,.238);
  for (let i=0;i<8;i++) {
    const wave=(j:number,v:number):Vec3=>{
      const z=(j-16)*1.085;
      return face(z,9.17+i*1.686+.503*Math.sin(z*.269+i*.641)+v,.302+.036*Math.cos(z*.79+i));
    };
    for (let j=0;j<32;j++) {
      if (i===0 && j>16 && j<27) continue;
      const rise=.285+.236*(1+Math.sin(j*.638+i));
      m.shoots.quad(wave(j,.26),wave(j+1,.26),wave(j+1,.26+rise),wave(j,.26+rise));
    }
  }
  for(let j=0;j<550;j++){
    const z=17.382*Math.sin(j*4.331),y=9.21+13.317*((j*89)%551)/551;
    const size=.127+.125*(Math.sin(3.24*j)+1),s=Math.sin(j*7.094);
    const leaves=j%3===0?m.leaf:m.shoots;
    leaves.triangle(face(z-size*.47,y,.22),face(z+size*.56,y+.084,.24),face(z+s*size,y-.73*size,.453+size*.36));
  }
  for (const y of [8.989,22.817]) {
    m.bronze.strut(face(-17.61,y,.52), face(17.61,y,.52),.119);
    m.warm.strut(face(-17.54,y+.106,.493), face(17.54,y+.106,.493),.082);
  }
  for (const s of sides) {
    box(m.silver,32.411,15.888,s*17.619,.299,14.118,.144);
    box(m.shell,32.709,15.863,s*21.363,.685,14.191,7.276);
    for(const z of [18.916,21.287,23.636]) {
      m.bronze.strut([32.346,8.926,s*z],[32.346,22.749,s*z],.057);
    }
  }

  // Slatted display on the opposite wall. Alternate slats leave real
  // open strips, backed by the dark ribbed carrier rather than a billboard.
  const screen=localFace(-6.446,0,-Math.PI/2);
  box(m.louvre,-6.628,16.113,0,.474,13.698,30.317);
  for(let i=0;i<92;i++) {
    const y=9.495+i*.144;
    const t=(i-46)/46;
    const w=14.909, e=.953*Math.cos(i*.083);
    pane(m.blue,screen,-w,w,y,y+.108,.071);
    if (i>9 && i<43) {
      const u=-3.96+9.415*t;
      pane(m.silver,screen,u-.532,u+.61,y,y+.108,.079);
    }
    if (i>38 && i<62) pane(m.white,screen,-10.03+e,-9.617+e,y,y+.108,.079);
  }
  k.sign(m.white,screen,'世博中心',1.52,16.418,.184,14.339,3.266);
  k.sign(m.silver,screen,'EXPO CENTER',1.52,13.621,.194,13.121,1.094);
}

function foyer(k:Expo) {
  const {m,box,slab,sign,drum}=k;
  // Lobby details kept below the long view from the entrance.
  const x=29.44,z=26.587;
  box(m.walnut,x,lobby+.536,z,1.361,1.071,7.418);
  box(m.stone,x-.42,lobby+.638,z,.671,.943,7.502);
  box(m.bronze,x-.76,lobby+.719,z,.054,.105,7.514);
  box(m.floor,x,lobby+1.081,z,1.654,.086,7.705);
  box(m.warm,x-.728,lobby+.13,z,.055,.047,7.341);
  for(const dz of [-2.2,0,2.2]) {
    box(m.metal,x-.166,lobby+1.298,z+dz,.116,.444,.131);
    box(m.metal,x-.168,lobby+1.55,z+dz,.079,.479,.79);
    box(m.blue,x-.216,lobby+1.55,z+dz,.026,.426,.723);
    box(m.bronze,x-.532,lobby+1.189,z+dz,.069,.128,.564);
  }
  box(m.walnut,32.631,5.207,28.891,.818,6.868,7.923);
  sign(m.white,west,'INFORMATION',28.49,5.823,-32.192,5.774,.513);
  for(const z of [17.77,-17.77]) {
    const s=Math.sign(z);
    box(m.walnut,31.19,lobby+.162,z,1.36,.327,6.574);
    box(m.fabric,31.07,lobby+.409,z,1.25,.201,6.612);
    box(m.fabric,31.639,lobby+.683,z,.271,.579,6.623);
    for(let i=-2;i<=2;i++) box(m.bronze,31.121,lobby+.565,z+i*1.251,1.201,.086,.064);
    for(const dz of [-2.012,1.998]) {
      drum(m.bronze,29.47,lobby+.26,z+dz,.11,.51,.296);
      drum(m.walnut,29.47,lobby+.538,z+dz,.57,.067,.575,18);
    }
    for(const dz of [s*4.266,s*5.853]) {
      drum(m.silver,31.429,lobby+.431,z+dz,.534,.843,.38);
      drum(m.leaf,31.429,lobby+.911,z+dz,.49,.13);
      for(let j=0;j<31;j++) {
        const a=j*2.408, r=.76-j*.013, y=lobby+1.124+.043*j;
        const p=(u:number,v:number,w:number):Vec3=>[31.429+u*Math.cos(a)+w*Math.sin(a),v,z+dz+u*Math.sin(a)-w*Math.cos(a)];
        const leaves=j%2?m.shoots:m.leaf;
        for (const side of sides) {
          const mid=p(.58*r,y,.134*side);
          leaves.triangle(p(.04,lobby+.93,0),mid,p(.59*r,y+.098,0));
          leaves.triangle(mid,p(.59*r,y+.098,0),p(r,y-.245,0));
        }
      }
    }
  }
  // Recessed lift cars at the western flanks. These are closed; actual
  // public circulation to the north gallery uses the double stair.
  for(const s of sides) {
    const z=s*21.747;
    box(m.stone,-.31,11.967,z,13.381,20.496,9.757);
    box(m.walnut,6.469,5.918,z,.172,8.103,9.654);
    for(const dz of [-2.29,2.29]) {
      box(m.metal,6.618,3.315,z+dz,.254,3.009,2.97);
      for(const a of sides) box(m.silver,6.762,3.21,z+dz+a*.627,.031,2.779,1.212);
      box(m.recess,6.717,4.961,z+dz,.214,.406,.821);
      sign(m.white,east,'1',-z-dz,4.949,6.836,.124,.263);
      box(m.bronze,6.617,3.094,z+dz-1.742,.12,.528,.248);
      box(m.white,6.682,3.126,z+dz-1.742,.011,.061,.098);
    }
    box(m.warm,6.424,5.654,z,.319,.148,9.548);
    slab(m.metal,-6.98,6.611,z-4.875,z+4.875,22.367,.234);
  }
  // Fine strip inlays traversing the polished central floor.
  for (const z of [-24.263,-15.96,-12.226,12.23,15.97,24.267]) {
    const a=Math.abs(z)>16?6.451:-6.937;
    m.bronze.quad([a,lobby+.003,z],[32.913,lobby+.003,z],[32.913,lobby+.003,z+.098],[a,lobby+.003,z+.098]);
  }
  for(const x of [9.013,25.971]) {
    m.metal.quad([x,lobby+.005,-30.441],[x,lobby+.005,33.73],[x+.155,lobby+.005,33.73],[x+.155,lobby+.005,-30.441]);
  }
}

function northBalcony(k: Expo) {
  const {m,slab,box,guard}=k;
  slab(m.floor,-7,33,-43.417,-33.64,gallery,.498);
  slab(m.floor,-167.77,-7,-49.653,-33.64,gallery,.484);
  slab(m.floor,33,154,-43.756,-33.64,gallery,.481);
  for(const [a,b] of [[-167.77,7.81],[17.61,154]]) {
    guard([a,gallery,-33.722],[b,gallery,-33.722]);
    box(m.oak,(a+b)/2,gallery-.295,-33.578,b-a,.699,.162);
    box(m.warm,(a+b)/2,gallery-.497,-33.458,b-a,.059,.095);
  }
  // Broad twin stair tucked beneath the river-facing clerestory.
  for(let j=0;j<30;j++) {
    const z=-20.863-.378*j-(j>=15?1.437:0);
    const y=lobby+.16*(j+1),depth=j===14?1.815:.378;
    k.tread(m.stone,7.808,17.608,z-depth,z,y,.283);
    m.bronze.strut([7.854,y+.005,z-.064],[17.562,y+.005,z-.064],.019);
    if(j%3===0) m.warm.strut([12.814,y-.073,z+.004],[13.27,y-.073,z+.004],.032);
  }
  for(const x of [7.897,12.721,17.52]) {
    const a:Vec3=[x,lobby+.05,-20.863], b:Vec3=[x,lobby+2.37,-26.533];
    const c:Vec3=[x,lobby+2.37,-27.97], d:Vec3=[x,gallery-.028,-33.64];
    guard(a,b);guard(b,c);guard(c,d);
    const lower=([u,v,w]:Vec3):Vec3=>[u,v-.359,w];
    m.lining.chain([a,b,c,d].map(lower),.397,4,false,.643);
  }
  for (const z of [-36.77,-40.841]) {
    for(const x of [1,14.01,26.27]) {
      m.white.strut([x-4.131,gallery-.521,z],[x+4.131,gallery-.521,z],.128);
    }
  }
  // The building has two continuous glazed river walks, not an open
  // view into the service rooms behind the operable hall partitions.
  for(const [a,b,z] of [[-165,-9,-49.08],[34,150,-43.05]]){
    const left=a<0?-167.78:33, right=a<0?-7:154;
    const end=a<0?left:right, edge=a<0?-49.937:-43.839;
    box(m.stone,end,6.228,(edge-32.714)/2,.535,9.087,-32.714-edge);
    box(m.lining,(left+right)/2,6.238,-32.947,right-left,9.091,.54);
    for(const v of [lobby,gallery]) {
      const high=v===lobby?6.094:10.331;
      box(m.oak,(left+right)/2,v+1.024,-33.307,right-left,2.048,.214);
      box(m.bronze,(left+right)/2,v+2.073,-33.396,right-left,.082,.107);
      box(m.warm,(left+right)/2,high-.09,-33.785,right-left,.091,.214);
      for(const s of [.24,.61]) {
        const p=edge+(-33.97-edge)*s;
        m.metal.strut([left,high,p],[right,high,p],.147);
      }
    }
    const mid=(a+b)/2;
    for(let j=0;j<7;j++) {
      const x=mid+(j-3)*(b-a)/7.15;
      box(m.stone,x,6.217,-33.954,.628,8.967,.627);
      box(m.metal,x,6.349,z,.286,9.068,.374);
      const wide=(b-a)/7.15;
      for (const y of [lobby,gallery]) {
        const high=y===lobby?6.047:10.278;
        const f=localFace(x,-33.44,Math.PI);
        // A thin panel over each settee, with a pair of overlapping
        // curves continuing the river motif from the conference dais.
        const paint=j%3===1 ? m.walnut : m.blue;
        k.pane(paint,f,-5.12,-1.067,y+1.47,y+3.231,.009);
        for(const t of [0,1]) {
          const p=(i:number,h:number):Vec3=>{
            const u=-5.061+i*.49;
            return f(u,y+1.809+.27*t+.149*Math.cos(u*2.047+t+j)+h,.021+t*.012);
          };
          for(let i=0;i<8;i++){
            (t?m.bronze:m.shell).quad(p(i,0),p(i,.047),p(i+1,.047),p(i+1,0));
          }
        }
        for(const dx of [.226,.574,-.213]) {
          const u=x+dx*wide;
          m.silver.strut([u,y,-33.444],[u,high,-33.444],.073);
        }
        for(const s of [.24,.61]) {
          const p=edge+(-33.97-edge)*s;
          const u=x-.313*wide,v=x+.317*wide;
          m.white.quad([u,high-.079,p-.055],[v,high-.079,p-.055],
            [v,high-.079,p+.055],[u,high-.079,p+.055]);
        }
        box(m.walnut,x+3.113,y+.175,-35.342,4.076,.346,1.136);
        box(m.fabric,x+3.113,y+.436,-35.342,4.12,.213,1.161);
        box(m.fabric,x+3.113,y+.759,-34.937,4.14,.634,.205);
        for(const p of sides) box(m.bronze,x+3.11+p*1.981,y+.523,-35.321,.079,.367,1.026);
      }
    }
  }
}

function skylight(k: Expo) {
  const {m,slab,box}=k;
  // Never cap the atrium with an opaque roof. A glazed lantern rests
  // on transverse trusses, enclosed by a narrow plant deck on four sides.
  slab(m.lining,-7,52,-43.554,-29.271,37.78,.46);
  slab(m.lining,-7,52,27.984,42.486,37.78,.451);
  slab(m.lining,-7,1.24,-29.271,27.984,37.78,.45);
  slab(m.lining,37.44,52,-29.271,27.984,37.78,.445);
  box(m.lining,44.747,30.741,-.618,14.51,13.398,57.676);
  for(const z of [-29.269,27.979]) {
    box(m.lining,19.36,38.31,z,36.572,1.523,.333);
    box(m.warm,19.36,37.24,z,36.391,.081,.127);
  }
  const at=(x:number,z:number,y:number):Vec3=>[x,y+.039*(18.1-Math.abs(x-19.34)),z];
  for (const a of [1.242,19.34]) {
    const b=a+18.098;
    m.clear.quad(at(a,-29.276,38.438),at(a,28.011,38.438),at(b,28.011,38.438),at(b,-29.276,38.438));
    for(let j=0;j<=6;j++) {
      const x=a+3.016*j;
      if(j===6&&a===1.242)continue;
      m.silver.strut(at(x,-29.271,38.31),at(x,27.985,38.31),.222);
    }
    for(let i=0;i<=22;i++) {
      const z=-29.267+i*57.247/22;
      m.silver.strut(at(a,z,38.439),at(b,z,38.439),.099);
      if(i%2===1) continue;
      m.shell.strut(at(a,z,38.11),at(b,z,38.11),.285);
      m.shell.strut(at(a,z,36.379),at(b,z,36.379),.312);
      for(let j=0;j<6;j++) {
        const x=a+j*3.015, bottom=j%2===0?36.38:38.11, top=j%2===0?38.11:36.38;
        m.shell.strut(at(x,z,bottom),at(x+3.015,z,top),.118);
      }
      m.white.strut(at(a+.688,z,36.18),at(b-.688,z,36.18),.137);
    }
  }
  for(const x of [1.235,37.456]) {
    box(m.metal,x,37.981,-.614,.215,.963,57.117);
  }
  for(const x of [-6.771,32.976]) {
    for (const z of [-28.24,27.571]) box(m.silver,x,19.385,z,.777,35.347,.729);
  }
}

// Exhibition entrances in the two openings between the lift cores.
function silverEntry(k:Expo) {
  const {m,box,slab,guard,sign}=k;
  const y=lobby;
  let last=-31.78;
  for(const z of [-13.12,13.12,33.83]){
    const gap=z-2.048;
    box(m.stone,-7.548,5.545,(last+gap)/2,1.129,7.547,gap-last);
    if(z===33.83)break;
    box(m.walnut,-7.51,7.041,z,1.165,4.554,4.096);
    for(const s of sides) {
      box(m.oak,-7.536,3.269,z+1.911*s,1.382,2.982,.239);
      box(m.bronze,-6.937,3.294,z+1.749*s,.269,2.986,.127);
    }
    box(m.warm,-6.888,4.796,z,.226,.107,3.541);
    sign(m.white,east,'银厅',-z,6.171,-6.897,2.431,1.167);
    sign(m.bronze,east,'SILVER HALL',-z,5.32,-6.866,2.527,.344);
    last=z+2.048;
  }
  box(m.lining,-7.13,23.435,0,.692,28.299,63.501);
  // Western approach stairs and open gallery overlooking the Green Hall.
  for(let j=0;j<30;j++) {
    const x=9.941-(j+1)*.356;
    const y1=y+(j+1)*.16;
    k.tread(m.stone,x,x+.356,-4.271,4.271,y1,.222);
    m.silver.strut([x+.292,y1+.009,-4.217],[x+.292,y1+.009,4.217],.021);
  }
  slab(m.floor,-6.922,-.739,-8.215,8.215,gallery,.461);
  for(const s of sides) {
    const z=s*4.194;
    guard([9.942,lobby+.114,z],[-.741,gallery,z]);
    guard([-.81,gallery,z],[-.81,gallery,s*8.152]);
    guard([-.81,gallery,s*8.152],[-6.81,gallery,s*8.152]);
    m.metal.strut([9.861,lobby-.11,z],[-.802,gallery-.288,z],.419);
  }
}

export function expoAtrium(k:Expo) {
  foyer(k);
  garden(k);
  northBalcony(k);
  skylight(k);
  silverEntry(k);
  // Offsets of the loop galleries on either side of the central void.
  for(const y of [11.517,16.498,21.622,26.742,32.063]) {
    const {m,box,slab,guard}=k;
    for (const s of sides) {
      const z=s*29.078;
      const left=s===1?6.355:-6.948, right=51.911;
      slab(m.lining,left,right,z-2.227,z+2.227,y,.438);
      box(m.oak,(left+right)/2,y-.294,z-s*2.271,right-left,.755,.191);
      box(m.warm,(left+right)/2,y-.576,z-s*2.389,right-left,.067,.066);
      guard([left,y,z-s*2.171],[right,y,z-s*2.171]);
    }
  }
  k.box(k.m.lining,34.993,30.093,0,4.85,14.169,53.81);
  k.box(k.m.stone,33.32,7.968,-28.698,.92,12.412,7.88);
  k.box(k.m.walnut,42.666,8.053,-28.886,18.333,12.493,.313);
  k.box(k.m.oak,42.44,8.046,31.346,18.773,12.518,.448);
  k.box(k.m.stone,51.543,19.969,34.767,.91,36.59,7.296);
  k.box(k.m.walnut,-7.142,5.48,34.739,.414,7.772,6.78);
  k.box(k.m.stone,-7.147,6.021,-32.411,.462,8.606,1.961);
  k.box(k.m.lining,51.901,8.03,-30.892,.318,12.55,4.161);
}
