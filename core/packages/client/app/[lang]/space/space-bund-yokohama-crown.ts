import { bundFlag } from './space-bund-flag';
import { axisPitch, crownSill, directions, elevation, sideBay, signSill, type FaceKit, type Kit } from './space-bund-yokohama-kit';
import { bankName } from './space-bund-yokohama-signs';
import { sash } from './space-bund-yokohama-windows';

function bracket(k: Kit, x: number) {
  const { box, m, face } = k;
  const side = elevation(k.g,(u,y,z=0)=>face(x+z,y,-u));
  side.carve([[-.16,27.884],[-.413,27.912],[-.584,27.987],[-.869,28.164],[-1.108,28.232],
    [-1.159,28.329],[-1.132,28.444],[-.145,28.444]],-.208,.416,m.carved);
  side.medal(-1.098,28.286,0,.149,.142,.46,m.carved,12);
  box(x,28.443,.707,.493,.133,1.206,m.rough);
  for (const d of [-.139,-.046,.046,.139]) k.bar([x+d,27.881,.364],[x+d,28.177,.932],.043,m.rough);
}

// Pointed anthemia alternate with round rosettes. On the returns the row
// stops where the dressed front block changes to the simpler service wing.
export function anthemion(k: Kit, side: FaceKit, x: number, z: number, full: boolean) {
  const { m } = k;
  const { carve, wire, medal } = side;
  carve([[x-.589,33.523],[x-.571,33.634],[x-.401,33.655],[x-.291,33.754],[x-.262,33.944],
    [x-.184,34.13],[x-.083,34.235],[x,34.293],[x+.083,34.235],[x+.184,34.13],
    [x+.262,33.944],[x+.291,33.754],
    [x+.401,33.655],[x+.571,33.634],[x+.589,33.523]],z,.231,m.carved);
  if (full) {
    wire([[x-.541,33.602],[x-.378,33.619],[x-.254,33.751],[x-.202,33.993],
      [x-.128,34.129],[x,34.249],[x+.128,34.129],[x+.202,33.993],
      [x+.254,33.751],[x+.378,33.619],[x+.541,33.602]],z+.223,.039,.052,m.rough);
    for (const s of directions) {
      wire([[x+.039*s,33.696],[x+.054*s,33.951],[x+.079*s,34.054],[x+.118*s,34.093]],
        z+.22,.031,.051,m.rough);
      wire([[x+.107*s,33.653],[x+.14*s,33.796],[x+.201*s,33.873],[x+.235*s,33.872]],
        z+.225,.032,.055,m.rough);
    }
    medal(x,33.635,z+.241,.069,.082,.044,m.rough,8);
  }
}

function parapet(k: Kit) {
  const { m,half,span,carve,box,medal,lathe,rim } = k;
  span(0,half*2+.192,31.465,31.587,-2.881,.138,m.carved);
  span(0,half*2+.012,31.573,32.739,-2.944,.041,m.stone);
  span(0,half*2+.285,32.724,32.857,-.65,.148,m.ash);
  span(0,half*2+.384,32.834,33.308,-.561,.222,m.rough);
  span(0,half*2+.476,33.289,33.418,-.601,.262,m.carved);
  span(0,half*2+.071,33.403,33.613,-.402,.106,m.rough);
  const pitch = 1.482;
  for (const s of directions) {
    for (let i=0;i<7;i++) {
      const u = (3.294+i*pitch)*s;
      anthemion(k,k,u,-.115,true);
      const v = u+.5*pitch*s;
      box(v,33.162,.217,.342,.416,.108,m.rough);
      medal(v,33.631,.09,.223,.223,.241,m.carved,14);
      medal(v,33.631,.211,.131,.131,.055,m.rough,12);
    }
    carve([[s*13.329,33.561],[s*13.572,34.116],[s*13.827,34.273],[s*13.998,34.306],
      [s*13.911,33.921],[s*13.819,33.562]],-.271,.418,m.carved);
  }
  // The central stepped die, framed cartouche and mast shoe stand in
  // front of the parapet. No historic bank name remains carved here.
  span(0,6.693,33.347,34.508,-.706,.243,m.rough);
  rim(0,33.925,.226,6.421,1.061,.097,.094,m.carved);
  for (const s of directions) {
    box(s*1.691,33.934,.276,2.041,.538,.137,m.carved);
    medal(2.71*s,33.933,.297,.265,.265,.095,m.carved,16);
    box(s*1.731,33.934,.352,1.993,.425,.042,m.rough);
    medal(2.691*s,33.934,.359,.211,.211,.038,m.rough,14);
    medal(s*.83,33.942,.357,.361,.361,.122,m.carved,18);
  }
  box(0,33.94,.312,1.632,.794,.218,m.carved);
  rim(0,33.942,.409,1.523,.654,.052,.049,m.rough);
  carve([[-2.677,34.467],[-2.677,34.956],[-2.28,35.358],[2.28,35.358],[2.677,34.956],[2.677,34.467]],
    -.758,.871,m.carved);
  for (const s of directions) {
    k.wire([[s*2.515,34.575],[s*2.515,34.88],[s*2.197,35.209],[s*1.366,35.209]],
      .094,.061,.079,m.rough);
    for (let i=0;i<8;i++) {
      const x=1.449+i*.131;
      span(x*s,.063,34.587,35.176-Math.max(x-2.177,0),.109,.172,m.carved);
    }
  }
  span(0,2.818,34.433,35.577,-.873,.196,m.rough);
  rim(0,35.026,.181,2.506,.865,.077,.087,m.carved);
  lathe(0,-.382,[[.591,35.536],[.571,35.676],[.455,35.832],[.411,35.847],[.339,35.998],
    [.197,36.039],[.091,36.042]],m.ash,22);
  bundFlag(k.g,k.finish,k.face(0,35.792,-.382),10.405,3.585,.091);
}

export function crown(k: Kit) {
  const { m, half, box, span, pane } = k;
  const width = 2*half;
  span(0,width+.422,signSill-.018,25.563,-2.832,.221,m.carved);
  span(0,width+.17,25.541,27.247,-2.814,.133,m.rough);
  span(0,width+.273,27.223,27.369,-2.88,.176,m.carved);
  span(0,width+.355,27.358,27.489,-2.902,.193,m.ash);
  span(0,width+.556,27.476,27.789,-2.891,.286,m.rough);
  span(0,width+.713,27.777,27.909,-2.847,.355,m.carved);
  span(0,width+.444,27.894,28.492,-2.871,.227,m.ash);
  for(let i=-65;i<=65;i++) box(i*.214,27.617,.308,.137,.176,.115,m.carved);
  for (let i=-13;i<=13;i++) bracket(k,i*1.057);
  span(0,width+2.424,28.438,28.827,-2.964,1.286,m.rough);
  span(0,width+2.634,28.804,28.938,-2.943,1.366,m.carved);
  span(0,width+2.793,28.918,29.055,-2.878,1.402,m.ash);
  span(0,width+2.84,29.034,29.121,-2.864,1.451,m.carved);
  box(0,28.481,1.257,width+.448,.054,.052,m.light);
  bankName(k);
  // Three open bays at the sixth-floor loggia, clasped by two small
  // end windows. The innermost glazing sits behind the full-depth soffit.
  span(0,width-.03,crownSill,31.591,-2.978,-2.519,m.vault);
  span(0,width+.054,29.024,29.438,-2.761,.046,m.rough);
  for (const s of directions) {
    span(s*axisPitch/2,1.448,29.399,31.563,-2.704,-.037,m.stone);
    span(s*8.189,2.732,29.394,31.545,-2.747,-.016,m.stone);
    span(s*(half+11.029)/2,half-11.029,29.373,31.538,-2.737,-.014,m.stone);
    sash(k,sideBay*s,29.412,31.146,-.329,1.598,1,.77);
    span(s*sideBay,1.655,31.127,31.529,-2.746,-.022,m.rough);
  }
  for (const i of [-1,0,1]) {
    const x = i*axisPitch;
    pane(x,30.43,-2.408,3.645,2.19,m.glass[0]);
    for (const t of directions) box(x+t*.612,30.454,-2.37,.067,2.191,.092,m.iron);
    box(x,31.415,-1.17,3.617,.152,2.329,m.ash);
    box(x,31.337,-.726,3.38,.043,.199,m.light);
  }
  parapet(k);
}
