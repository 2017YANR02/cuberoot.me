import { both, half, depth, mezz, quarter, type Alipay, type Draft } from './space-shanghai-pudong-alipay-kit';
import { bench, ficus, lifts } from './space-shanghai-pudong-alipay-fittings';
import { lightMap } from './space-shanghai-pudong-alipay-signs';

function desk(k: Alipay, f: Draft) {
  const { m } = k;
  lightMap(k,f);
  f.box(m.carpet,0,.013,2.331,11.252,.024,4.79);
  f.box(m.ink,-2.962,.113,2.154,4.674,.153,1.06);
  f.box(m.walnut,-2.962,.682,2.261,4.613,1.054,.769);
  f.box(m.ink,-2.962,1.226,2.256,4.701,.056,.842);
  f.box(m.walnut,-2.962,.79,1.691,4.449,.062,.672);
  for (let i=0;i<54;i++) {
    f.box(m.walnut,-5.201+.08456*i,.663,2.662,.028,1.008,.037);
  }
  for (const x of [-3.959,-2.338]) {
    f.box(m.ink,x,.869,1.532,.364,.075,.267);
    f.box(m.metal,x,1.111,1.574,.087,.477,.089);
    f.box(m.white,x,1.343,1.653,.665,.408,.066);
    f.box(m.ink,x,1.348,1.617,.613,.355,.019);
    f.drum(m.sill,x,.258,.883,.063,.417);
    f.drum(m.ink,x,.411,.881,.227,.09);
  }
  ficus(k,f.sub(-4.893,2.17),1.259,.59,false);
  bench(k,f.sub(2.263,.947),.026,4,m.tangerine);
  bench(k,f.sub(.301,2.613,-quarter),.026,2,m.tangerine);
  f.box(m.granite,2.52,.409,2.676,1.642,.058,.792);
  for (const s of both) for (const t of both) {
    f.bar(m.ink,[2.52+s*.735,.042,2.676+t*.341],[2.52+s*.735,.398,2.676+t*.341],.039);
  }
  f.box(m.sea,2.333,.449,2.491,.302,.021,.213);
  f.box(m.white,2.334,.461,2.498,.278,.007,.201);
  ficus(k,f.sub(2.886,2.631),.441,.31,false);
  f.drum(m.tangerine,4.67,.232,2.56,.402,.421,.402,12);
  f.drum(m.felt,4.67,.451,2.56,.397,.062,.386,12);
  ficus(k,f.sub(-6.399,1.09),0,1.868);
}

// The photographed oak social stair has a full-width base, deep tiers
// on the left and half-height treads on the right. The latter connect the
// floor, the blue glass landing and a return flight up to the gallery.
function steps(k: Alipay) {
  const { axes:f,m } = k;
  const rise = mezz/32, t = .344, start = 12.006, end = start+18*t;
  const lo = 8.4, hi = 15.2, divide = 12.433, h = 18*rise;
  const glass = (a: Draft, l: number, r: number, y0: number, y1: number, z: number) => {
    a.quad(m.azure,[l,y0+.016,z],[r,y1+.016,z],[r,y1+1.102,z],[l,y0+1.102,z]);
    a.bar(m.metal,[l,y0+1.092,z],[r,y1+1.092,z],.054,6);
    a.bar(m.sea,[l,y0+.053,z],[r,y1+.053,z],.043);
  };
  for (let i=0;i<18;i++) {
    const x = start+(i+.5)*t, y=(i+1)*rise;
    const full=i<4, left = full?lo:divide;
    f.box(m.birch,x,y/2-.003,(left+hi)/2,t+.002,y+.006,hi-left);
    f.box(m.opal,x-t*.5-.006,y-.039,(hi+divide)/2,.019,.019,hi-divide-.19);
    if (!full && (i%2 === 1)) {
      f.box(m.birch,x-.5*t,y*.5-.003,(divide+lo)*.5,2*t-.001,y+.006,divide-lo+.002);
    }
  }
  for (const z of [lo,hi]) glass(f,start+4*t,end,4*rise,h,z);
  f.box(m.birch,end+3.382,h-.207,11.805,6.766,.414,6.812);
  for (const x of [end+.412,end+6.322]) {
    f.box(m.birch,x,(h-.411)/2,11.82,.184,h-.411,6.539);
  }
  glass(f,end,end+6.764,h,h,hi);
  glass(f,end,21.183,h,h,lo);
  glass(f.sub(end+6.754,0,quarter),lo,hi,h,h,0);
  for (let i=0;i<14;i++) {
    const z = lo-(i+.5)*.35, y=h+(i+1)*rise;
    f.box(m.birch,23.053,y-.118,z,3.739,.236,.351);
    f.box(m.opal,23.053,y-.043,z+.175,.981,.017,.018);
  }
  for (const x of [21.183,24.923]) {
    const a = f.sub(x,0,quarter);
    glass(a,3.5,8.4,mezz,h,0);
    a.bar(m.birch,[3.48,mezz-.175,0],[8.423,h-.176,0],.166,4,.441);
  }
  // The long north edge is entirely guarded except at the top landing.
  for (const [l,r] of [[-half+.17,21.183],[24.923,half-.145]]) {
    glass(f,l,r,mezz,mezz,3.502);
    const count = Math.ceil((r-l)/2.31);
    for (let i=0;i<=count;i++) f.box(m.metal,l+(r-l)*i/count,mezz+.481,3.513,.034,1.017,.039);
  }
  for (const x of [end+6.74,end,21.183]) f.box(m.metal,x,h+.51,lo,.061,1.017,.064);
  ficus(k,f.sub(12.187,7.107),0,1.966);
  ficus(k,f.sub(11.417,7.597),0,.778,false);
}

function checkIn(k: Alipay) {
  const { axes:f,m } = k;
  // East bank and security gates. Leave the aligned middle lane open and
  // keep a clear public route past their north end into the exhibition.
  f.box(m.granite,-.53,2.585,.22,13.091,5.175,6.339);
  lifts(k,f.sub(-.53,3.39),0,false);
  for (let i=0;i<7;i++) {
    const x=-5.835 + i*1.799;
    f.box(m.sill,x,.466,7.591,.252,.923,1.091);
    f.box(m.metal,x,.939,7.6,.294,.103,1.21);
    f.box(m.ink,x,1.031,7.916,.211,.079,.418);
    f.box(m.jade,x,1.081,8.026,.163,.024,.102);
    f.box(m.opal,x,.771,8.145,.156,.028,.024);
    if (i>0 && i!==3) f.box(m.azure,x-.331,.626,7.42,.45,.472,.026);
  }
  // The visitor route goes round the core. Service spaces close the gap
  // to the south return, without covering the clear edge of the stair.
  f.box(m.white,-11.167,2.564,-11.347,23.938,5.141,14.617);
  f.box(m.sill,-11.16,.079,-4.033,23.96,.16,.094);
  f.box(m.white,-3.265,2.564,-3.437,7.159,5.137,1.238);
}

function gallery(k: Alipay) {
  const { axes:f,m } = k;
  // The mezzanine behind the timber stair overlooks the entire entrance.
  f.box(m.granite,0,mezz-.187,-8.923,2*half-.083,.374,24.851);
  f.box(m.metal,0,mezz-.233,3.519,2*half-.197,.181,.112);
  f.box(m.opal,0,mezz-.318,3.571,2*half-.213,.047,.024);
  f.box(m.white,-1.113,7.632,-6.625,24.008,4.488,9.07);
  f.box(m.sill,-1.126,mezz+.079,-2.071,24.105,.161,.075);
  f.box(m.sea,2.181,7.387,-2.017,6.861,2.141,.141);
  f.label(m.opal,'S Space',2.013,7.38,-1.938,4.232,.818,.035);
  for (const s of both) {
    const x = s*18.106;
    bench(k,f.sub(x,-6.08),mezz,4,m.sea);
    bench(k,f.sub(x,-2.943,Math.PI),mezz,4,m.felt);
    f.drum(m.metal,x,mezz+.212,-4.521,.306,.388,.053);
    f.drum(m.birch,x,mezz+.413,-4.521,.627,.066,.627,16);
    ficus(k,f.sub(x+2.46,-5.828),mezz,1.47);
  }
}

export function lobby(k: Alipay) {
  const { axes:f,m } = k;
  f.box(m.granite,0,-.033,0,2*half,.066,2*depth);
  // The lower part of the building is transparent on both long sides.
  // Read the exposed joints of the double-height ceiling from below.
  f.box(m.white,0,10.194,0,2*half-.043,.748,2*depth-.062);
  for (const sign of both) {
    for (const x of [-24.36,-16.228,-8.097,8.097,16.228,24.36]) {
      f.box(m.white,x,4.931,sign*18.489,.706,9.862,.712);
      f.box(m.metal,x,.236,sign*18.489,.721,.468,.724);
    }
  }
  for (let i=-8;i<=8;i++) {
    const x=3.249*i;
    f.box(m.metal,x,9.809,0,.109,.059,42.63);
    if (i%2===0) for (const z of [-13.1,-4.149,6.142,13.428]) {
      f.box(m.opal,x,9.771,z,.086,.041,5.904);
    }
  }
  for (const z of [4.38,9.32,14.167,18.517]) {
    for (const x of [-20.539,-17.343,-13.619,-3.093,.13,3.496,13.82,17.09,21.473]) {
      f.drum(m.sill,x,9.713,z,.147,.168,.147,8);
      f.drum(m.opal,x,9.619,z,.113,.044,.108,8);
    }
  }
  checkIn(k);
  desk(k,f.sub(-15.932,4.288));
  gallery(k);
  steps(k);
}
