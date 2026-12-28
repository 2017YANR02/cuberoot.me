import { axisPitch, sideBay } from './space-bund-yokohama-kit';
import { facing, hands, lowerSill, sideSill, spans, topSill, type WindowKit } from './space-shanghai-bund-24-gallery-kit';
import { riverSash, upperSash } from './space-shanghai-bund-24-gallery-windows';

// Retain the original supporting slabs. The old stone shows through the
// 5 mm joints, including at the rear of the top reveals where the outer
// faces of the two end piers are slightly off the window centre line.
function sill(k:WindowKit,x:number,y:number,a:number,b:number,w:number,n:number,rows:number) {
  const {m,box}=k;
  const pitch=w/n,zStep=(b-a)/rows;
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++) {
    const u=x+(i+.5-n/2)*pitch;
    const subtle=(i+3*j+Math.floor(Math.abs(x)))%5===2;
    box(u,y+.006,a+zStep*(j+.5),pitch-.005,facing+.002,zStep-.005,subtle?m.second:m.flag);
  }
}

// The gully covers sit on the original exposed sill.
// All vertical edges terminate below the level of the raised stone lip.
function slot(k:WindowKit,x:number,y:number,z:number,w:number) {
  const {m,box}=k;
  box(x,y+.004,z,w,.012,.093,m.crease);
  for(const t of hands) {
    box(x,y+.011,z+.041*t,w,.009,.012,m.patina);
    box(x+t*(w/2-.017),y+.011,z,.033,.011,.072,m.frame);
    box(x+t*(w/2-.016),y+.017,z,.012,.003,.016,m.brass);
  }
  const count=Math.floor((w-.088)/.032);
  for(let i=0;i<=count;i++) {
    box(x+(i/count-.5)*(w-.085),y+.012,z,.012,.009,.071,m.patina);
  }
}

function top(k:WindowKit,i:number) {
  const x=i*axisPitch;
  const {m,box}=k;
  const centre=x-i*.029;
  const half=i===0?1.811:1.782;
  const floor=topSill+facing;
  sill(k,centre,topSill,-2.264,-.128,2*half,6,4);
  // A slim stone water check and drip groove return to the jambs. No
  // roof terrace or connection through the original piers is assumed.
  box(centre,floor+.002,-.077,2*half,.031,.116,m.edge);
  box(centre,floor-.012,-.011,2*half,.017,.025,m.weather);
  box(centre,floor+.005,-.136,2*half,.012,.015,m.patina);
  for(const s of hands) {
    const u=centre+s*half;
    box(u-s*.058,floor+.028,-1.174,.117,.081,2.106,m.weather);
    box(u-s*.051,floor+.076,-1.175,.102,.016,2.114,m.second);
    box(u-s*.042,floor+.091,-1.176,.092,.014,2.131,m.crease);
    // Four vertical stone courses, stepped back at the head. Staggered
    // return joints follow the width of the sunlit piers in the photo.
    for(let j=0;j<4;j++) {
      const h=.433;
      const y=floor+.101+h*(j+.5);
      const breaks=[-2.365,-1.287+(j%2)*.43,-.073];
      for(let r=1;r<breaks.length;r++) {
        const a=breaks[r-1],b=breaks[r];
        box(u-s*.016,y,(a+b)/2,.036,h-.007,b-a-.007,j===0?m.weather:m.flag);
      }
    }
    box(u-s*.043,31.297,-1.207,.088,.071,2.276,m.edge);
    box(u-s*.044,31.248,-1.215,.057,.021,2.277,m.weather);
    slot(k,centre+s*1.284,floor,-.205,.452);
  }
  // Frame the strip already on the original soffit. Dark end caps and
  // screw heads finish its mounting without a new light or glowing panel.
  for(const s of hands) {
    box(x,31.328,-.726+s*.105,3.373,.027,.019,m.frame);
    box(x+s*1.685,31.326,-.726,.031,.031,.229,m.patina);
    for(const v of [-1.137,0,1.137]) {
      box(x+v,31.329,-.726+s*.124,.08,.028,.035,m.patina);
      box(x+v,31.313,-.726+s*.125,.011,.007,.014,m.brass);
    }
    box(centre,31.331,-1.419+s*.36,2*half-.12,.017,.01,m.crease);
  }
  for(const s of hands) box(centre+s*.604,31.331,-1.469,.012,.019,1.243,m.crease);
  upperSash(k,x);
}

function balusters(k:WindowKit,x:number) {
  const {m,box}=k;
  const back=k.placed(x,.112,Math.PI);
  // Leave the exterior face of every X and the broad top moulding alone.
  // Model the bevel of the back and the small raised square at the joint.
  for(const j of spans) {
    const u=j*.941;
    for (const s of hands) for (const t of hands)
      back.bar([u+t*.071,9.361+t*s*.061,.065],[u+t*.402,9.361+t*s*.349,.065],.054,m.flag);
    const cy=9.361;
    const octagon=(r:number,z:number,d:number) =>
      back.carve([[u-r,cy-r*.35],[u-r*.35,cy-r],[u+r*.35,cy-r],[u+r,cy-r*.35],
        [u+r,cy+r*.35],[u+r*.35,cy+r],[u-r*.35,cy+r],[u-r,cy+r*.35]],z,d,m.edge);
    octagon(.12,.032,.062);
    back.carve([[u,cy-.083],[u+.083,cy],[u,cy+.083],[u-.083,cy]],.093,.018,m.second);
  }
  for(const s of hands) {
    box(x+.47*s,9.376,-.025,.092,.703,.054,m.second);
    box(x+1.371*s,9.372,.019,.133,.712,.204,m.flag);
    box(x+1.338*s,9.769,-.187,.166,.118,.047,m.edge);
    box(x+s*1.377,9.386,-.129,.071,.691,.072,m.edge);
  }
  box(x,9.744,-.181,2.835,.058,.078,m.weather);
  box(x,9.796,-.209,2.835,.039,.059,m.edge);
  box(x,8.996,-.22,2.841,.072,.051,m.second);
  box(x,9.028,-.24,2.843,.018,.026,m.edge);
}

function lower(k:WindowKit,i:number) {
  const {m,box}=k;
  const x=i*axisPitch, floor=lowerSill+facing;
  sill(k,x,lowerSill,-1.919,-.213,2.865,5,3);
  for(const s of hands) {
    const u=x+s*1.422;
    box(u-s*.042,9.063,-1.041,.117,.312,1.663,m.flag);
    box(u-s*.046,9.214,-1.041,.161,.043,1.668,m.second);
    box(u-s*.043,9.259,-1.041,.132,.051,1.668,m.edge);
    box(x+s*1.219,9.083,-1.859,.387,.362,.071,m.weather);
    box(x+s*1.237,9.246,-1.829,.417,.043,.077,m.second);
    slot(k,x+.917*s,floor,-.34,.334);
    // The fanlight and central opening sit within a deep stone rebate.
    box(x+s*1.002,10.981,-1.977,.093,4.153,.152,m.weather);
    box(x+s*1.041,10.966,-1.894,.062,4.113,.062,m.edge);
    box(x+s*1.034,10.963,-1.859,.045,4.119,.014,m.flag);
  }
  box(x,8.944,-1.966,2.014,.067,.219,m.second);
  box(x,8.986,-1.969,2.003,.022,.231,m.weather);
  balusters(k,x);
  riverSash(k,x,false,i+1);
}

function oriel(k:WindowKit,s:number) {
  const {m,box}=k;
  const x=s*sideBay;
  sill(k,x,sideSill,.836,1.234,3.119,6,1);
  sill(k,x,sideSill,.642,.836,1.519,3,1);
  const inside=k.placed(x,1.292,Math.PI);
  // The existing shield has a decorated outer boss. Fit its backing
  // plate, retaining ring, flush cotters and the rail shoes on the inside.
  inside.medal(0,9.424,.019,.334,.334,.072,m.iron,8);
  inside.ring(0,9.424,.049,.315,.315,.021,.024,m.patina,8);
  inside.medal(0,9.424,.061,.172,.172,.031,m.frame,14);
  inside.ring(0,9.424,.066,.157,.157,.015,.022,m.patina,14);
  inside.medal(0,9.424,.076,.046,.046,.036,m.brass,8);
  for(const t of hands) {
    for(const d of hands) {
      inside.medal(t*.169,9.424+.169*d,.059,.022,.022,.019,m.patina,8);
      inside.medal(t*.169,9.424+.169*d,.068,.012,.012,.008,m.brass,6);
    }
    for(const u of [.902,1.596]) {
      const a=x+t*u;
      box(a,8.839,1.276,.118,.047,.128,m.frame);
      box(a,8.881,1.276,.091,.051,.097,m.patina);
      box(a,9.926,1.263,.09,.083,.103,m.frame);
      inside.medal(t*u,9.927,.091,.025,.025,.019,m.brass,8);
      for(const d of hands) inside.medal(t*u,9.416+d*.325,.054,.024,.024,.019,m.patina,8);
    }
    for(const d of hands) box(x+t*.745,9.427+d*.383,1.249,.046,.063,.046,m.patina);
    box(x+t*.758,10.373,.642,.066,2.868,.064,m.patina);
  }
  box(x,8.895,.707,1.53,.127,.134,m.second);
  box(x,8.959,.757,1.585,.029,.117,m.patina);
  riverSash(k,x,true,s+3);
}

export function windowBays(k:WindowKit) {
  for(const i of spans) {
    lower(k,i);
    top(k,i);
  }
  for(const s of hands) oriel(k,s);
}
