import { east, west, pierLine as y, type Yard } from './space-shanghai-mifa-hall-kit';

// Approximate centre lines digitised from KKAA's 1F plan. Closely paired
// supports flank service cores. The shipyard's main bays are about 12 m.
const axes = [-26.45,-14.32,-2.16,4,15.97,28.15,34.22,46.2,52.36,64.5,76.68,88.87,101.03];
const change = 4.5574314;

function latticeColumn(k: Yard, x: number, index: number) {
  const { m, box, span, beam, pipe, quad } = k;
  const top = x < change ? 22.74 : 17.56;
  const leg = .83;
  const base = .86;
  const shoulder = 10.96;
  box(m.repair, x, y, .156, 1.046, 2.575, .312);
  box(m.frame, x, y, .581, .888, 2.29, .568);
  for (const s of [-1,1]) {
    const d = y + s*leg;
    span(m.frame, x-.32,x+.32,d-.25,d+.25,base,shoulder);
    for (const h of [3.604,6.902,10.203]) box(m.repair,x,d,h,.653,.517,.021);
    for (const sign of [-1,1]) {
      const u = x + .327*sign;
      const z = 1.35 + ((index*17+sign+3*s)%7)*.13;
      // Irregular old repairs and dark formwork marks on the pier faces.
      const patch = [[d-.245,z],[d-.24,z+.53],[d-.109,z+.44],[d-.088,z+.14]];
      const [a,b,c,e] = sign > 0 ? patch.slice().reverse() : patch;
      quad(m.repair,[u,a[0],a[1]],[u,b[0],b[1]],[u,c[0],c[1]],[u,e[0],e[1]]);
      for (const h of [1.41,3.23,5.82,8.76]) {
        box(m.repair, u, d+.086*sign, h, .018, .096, .059);
      }
    }
  }
  // The triangular openings pass right through the exposed precast shaft.
  for (let i=0; i<5; i++) {
    const a = base + (shoulder-base)*i/5, b = base + (shoulder-base)*(i+1)/5;
    const side = i%2 ? 1 : -1;
    beam(m.frame,[x,y+side*.676,a-.019],[x,y-side*.676,b+.018],.524,.308);
  }
  box(m.frame,x,y,11.228,1.055,3.504,.555);
  box(m.repair,x,y,11.544,1.104,3.558,.088);
  for (const s of [-1,1]) {
    beam(m.repair,[x,y+s*.88,10.335],[x,y+s*1.53,11.143],.771,.352);
  }
  const neck = y-.765;
  span(m.frame,x-.269,x+.269,neck-.36,neck+.36,11.586,top);
  span(m.frame,x-.258,x+.258,y+.626,y+1.034,11.586,13.86);
  for (const h of [11.685,13.705,top-.23]) {
    box(m.web,x,neck,h,.647,.838,.144);
    for (const s of [-1,1]) box(m.oxide,x+s*.335,neck,h,.025,.67,.124);
  }
  box(m.repair,x,neck,top-.046,.763,.947,.128);
  // The old gantry rail shoes and the flange anchorage below it.
  box(m.web,x,y-1.35,11.638,.828,.729,.108);
  for (const s of [-1,1]) for (const t of [-1,1]) {
    pipe(m.zinc,[x+.324*s,y-1.35+.315*t,11.685],[x+.324*s,y-1.35+.315*t,11.773],.081);
  }
  if (index%3===0) {
    box(m.web, x+.374, y+.83, 2.497, .087, .442, .668);
    for (let j=0; j<4; j++) box(m.mesh, x+.427, y+.83, 2.281+.113*j, .02, .327, .021);
  }
}

function gantry(k: Yard) {
  const { m, box, beam, pipe, span, wayfinding } = k;
  // Exposed travelling-crane girders. Narrow proud lips stop the girder
  // from reading as a flat steel sheet when approached from the gallery.
  for (const [z, depth, d] of [[12.22,1.095,y-1.35],[9.12,.726,y+1.31]]) {
    span(m.web,east,west,d-.061,d+.061,z-depth/2,z+depth/2);
    for (const side of [-1,1]) {
      box(m.oxide,(east+west)/2,d,z+side*depth/2,west-east,.524,.08);
    }
    box(m.iron,(east+west)/2,d,z+depth/2+.098,west-east,.094,.118);
    for (let j=0; j<axes.length; j++) {
      const start = axes[j], end = axes[j+1] ?? west;
      const n = Math.round((end-start)/2.91);
      for (let t=0; t<n; t++) box(m.oxide,start+t*(end-start)/n,d,z,.067,.452,depth-.086);
    }
  }

  // Diagonal black-oxide scissors occupy selected structural bays only.
  for (const [i,j] of [[1,2],[4,5],[7,8],[10,11]]) {
    const a = axes[i]+.297, b = axes[j]-.297;
    for (const s of [-1,1]) {
      const d = y+s*.134;
      beam(m.oxide,[a,d,s>0?1.04:10.96],[b,d,s>0?10.96:1.04],.214,.275);
      beam(m.web,[a,d+s*.113,s>0?1.04:10.96],[b,d+s*.113,s>0?10.96:1.04],.039,.368);
      for (const x of [a,b]) {
        box(m.web,x,d,s>0?1.04:10.96,.516,.245,.534);
        for (const u of [-.13,.13]) {
          pipe(m.zinc,[x+u,d+s*.116,s>0?1.10:10.91],[x+u,d+s*.161,s>0?1.10:10.91],.062);
        }
      }
    }
    box(m.web,(a+b)/2,y,6,.724,.677,.593);
  }

  // The old steam services now carry supply air. Group long lengths and
  // short collar joints separately to retain the pipe silhouette.
  for (const [d,h,r] of [[y+1.44,7.86,.372],[y+1.54,8.353,.161]]) {
    pipe(m.web,[east,d,h],[west,d,h],r*2);
    for (const x of axes) {
      pipe(m.oxide,[x-.084,d,h],[x+.084,d,h],r*2+.085);
      beam(m.iron,[x,d+r+.026,h],[x,d+r+.026,8.784],.062);
    }
  }
  for (const x of [4,46.2,88.87]) {
    const d = y+1.45;
    pipe(m.oxide,[x+.988,d,0],[x+.988,d,7.86],.404);
    for (const h of [.22,2.12,4.74,7.05]) {
      pipe(m.web,[x+.988,d,h-.046],[x+.988,d,h+.046],.486);
      box(m.iron,x+.529,d,h,1.08,.081,.105);
    }
    box(m.web,x+.988,d,1.318,.527,.484,.689);
    for (let j=0; j<6; j++) box(m.iron,x+.988,d+.25,1.121+.078*j,.412,.042,.036);
  }
  const post = 76.68;
  for (const d of [y-.644,y+.644]) box(m.iron,post-.357,d,2.873,.231,.089,.423);
  wayfinding(post-.492, y, 2.873);
}

function ceilings(k: Yard) {
  const { m, box, span, beam, quad } = k;
  // The original roof and its truss webs stay in SH1862 02 and 04.
  // These are the inner linings below the roof, never a second exterior.
  const arc = (u: number, a: number, b: number, h: number, rise: number) => {
    const r = ((b-a)*(b-a)*.25 + rise*rise)/(2*rise);
    return h + rise - r + Math.sqrt(r*r-(u-(a+b)/2)**2);
  };
  const westVault = (v: number) => arc(v,-2.04,28.66,18.42,4.15)-.105;
  for (let j=0; j<16; j++) {
    const a = 2.445+25.46*j/16, b = 2.445+25.46*(j+1)/16;
    const u = westVault(a), v = westVault(b);
    quad(j===5 || j===10 ? m.sky : m.pale,[63.542,a,u],[63.542,b,v],[85.409,b,v],[85.409,a,u]);
    beam(m.iron,[63.542,a,u-.08],[85.409,a,u-.08],.092,.141);
    // Stop the lining on the actual curve. The arch continues over the
    // adjoining spaces, but the two dark slab edges are open at this bay.
    quad(m.frame,[63.553,a,17.56],[63.553,b,17.56],[63.553,b,v],[63.553,a,u]);
    quad(m.frame,[85.397,b,17.56],[85.397,a,17.56],[85.397,a,u],[85.397,b,v]);
    for (const x of [63.599,85.351]) {
      beam(m.web,[x,a,u-.158],[x,b,v-.158],.119,.181);
      if (j%2===0) box(m.iron,x,a,(u+17.542)/2,.087,.081,u-17.542);
    }
  }
  for (const u of [2.445,27.90]) {
    const h = westVault(u);
    box(m.web,74.475,u,(h+17.509)/2,21.857,.085,h-17.509);
    box(m.iron,74.475,u,17.58,21.881,.137,.131);
  }
  const low = (v: number) => arc(v,28.58,43.43,13.85,2.37)-.579;
  for (let j=0; j<12; j++) {
    const a = 28.58+14.85*j/12, b = 28.58+14.85*(j+1)/12;
    quad(j===3 || j===5 ? m.sky : m.pale,[east,a,low(a)],[east,b,low(b)],[west,b,low(b)],[west,a,low(a)]);
    beam(m.iron,[east,a,low(a)-.073],[west,a,low(a)-.073],.082,.125);
  }
  for (const x of axes) {
    beam(m.iron,[x,28.53,13.037],[x,42.79,13.037],.17,.207);
    for (let j=0; j<6; j++) {
      const a=28.58+14.05*j/6, b=a+14.05/6;
      if (j===0) continue;
      beam(m.web,[x,a,j%2?13.037:low(a)-.163],[x,b,j%2?low(b)-.163:13.037],.104);
    }
  }
  for (const [a,b,h] of [[east,change,22.727],[change,west,17.547]]) {
    const count = Math.round((b-a)/2.66);
    span(m.iron,a,b,28.343,28.594,13.025,13.293);
    span(m.cool,a,b,28.441,28.49,13.29,h);
    for (let i=0; i<count; i++) box(m.iron,a+(b-a)*i/count,28.384,(13.29+h)/2,.091,.128,h-13.29);
    box(m.web,(a+b)/2,28.356,(13.29+h)/2,b-a,.183,.122);
  }
  // Eastern higher hall and the step at the western end of the fly tower.
  for (let j=0; j<10; j++) {
    const x = east+1.998+3.873*j;
    box(m.iron,x,22.42,22.545,.155,12.12,.273);
    if (x < -15.86) box(m.iron,x,9.588,22.545,.155,13.54,.273);
  }
  span(m.pale,east,-15.8,2.76,16.59,22.65,22.74);
  span(m.pale,east,change,16.59,28.42,22.65,22.74);
}

export function originalFrame(k: Yard) {
  axes.forEach((x, i) => latticeColumn(k, x, i));
  gantry(k);
  ceilings(k);
}
