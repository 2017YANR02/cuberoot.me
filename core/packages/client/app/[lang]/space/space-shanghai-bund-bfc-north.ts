import { type Face, type Point } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { airHandler } from './space-shanghai-roofs';
import { box, cap, signs, stoneCuts, threshold, type Bfc } from './space-shanghai-bund-bfc-kit';
import { officeFace } from './space-shanghai-bund-bfc-facade';
import { retailRow } from './space-shanghai-bund-bfc-retail';

// N1 and N2 follow the two staggered west elevations in the architects'
// drawings. Each split pair has one service spine and its own stepped
// row of retail bays against the low-rise streets on the Renmin Road side.
type Wing = [left: number, right: number, river: number, town: number, top: number];
const n1: Wing[] = [[-137.84,-115.123,-16.63,7.71,65.53],[-112.37,-94.67,-24.72,7.71,58.16]];
const n2: Wing[] = [[-203.81,-180.342,-47.21,-25.01,60.438],[-177.482,-151.27,-47.21,-19.03,69.891]];
// The riverside strip is marked N3 by the present operator. The original
// architectural set numbered the neighbouring hotel N3 instead.
const n3: Wing[] = [
  [-214.56,-193.61,-79.43,-61.46,39.18],
  [-190.93,-174.83,-79.43,-62.41,34.69],
  [-172.27,-150.38,-79.43,-60.48,43.67],
  [-147.68,-135.95,-78.07,-62.81,22.794],
  [-134.11,-111.92,-79.85,-54.16,20.652],
];

function spine({m,frame}: Bfc, a: Wing, b: Wing) {
  const start = Math.max(a[2],b[2])+1.86, end = Math.min(a[3],b[3])-1.623;
  const w = b[0]-a[1], d = end-start;
  const neck = frame((a[1]+b[0])/2,(start+end)/2);
  const height = Math.min(a[4],b[4])-2.326;
  box(neck,m.vent,0,height/2,0,w+.748,height,d);
  box(neck,m.roof,0,height-.025,0,w+.563,.264,d+.411);
  for (const s of signs) {
    const face = frame((a[1]+b[0])/2,s>0?end:start,s>0?0:Math.PI);
    sheet(m.blue,face,.186,height-.38,-w/2,w/2,.019,192,0,194,Math.ceil(height/4.49));
    for (let y=4.49; y<height-.167; y+=4.49)
      box(face,m.frame,0,y,.097,w+.263,.212,.193);
  }
}

function frameRows(k: Bfc, plan: Wing, seed: number, low = false) {
  const {frame,g,m} = k;
  const [left,right,river,town,top] = plan;
  const x = (left+right)/2, z = (river+town)/2;
  const w = right-left, d = town-river;
  const roof = frame(x,z);
  const base = low ? 17.812 : 12.485;
  const faces: [Face,number][] = [
    [frame(x,river,Math.PI),w],[frame(right,z,-Math.PI/2),d],
    [frame(x,town),w],[frame(left,z,Math.PI/2),d],
  ];
  faces.forEach(([f,span],i)=>{
    const screen = low && top<25;
    const key = seed+19*i;
    if (screen) {
      retailRow(k,f,span,top,key,i===1 || i===2,1);
      return;
    }
    const head = low ? base : base+1.122*(seed%2);
    officeFace(k,f,{width:span,base:head,top,bays:Math.max(4,Math.round(span/3.16)),north:true,seed:key});
    if (low) {
      retailRow(k,f,span,head,key,i===0,1);
      return;
    }
    const opening = span-2.71;
    const lights = Math.round(opening/1.81);
    const window = i===0 || i===1;
    sheet(m.display,f,threshold,head-.95,-opening/2,opening/2,-.427,key,0,key+lights,2);
    box(f,m.granite,0,head-.487,-.397,opening,.987,.761);
    box(f,m.gold,0,head-.968,-.119,opening,.139,.352);
    box(f,m.shade,0,threshold-.05,-.354,opening,.18,.483);
    for (const s of signs) {
      box(f,m.granite,s*(span/2-.677),head/2,-.415,1.361,head,.83);
      if (window) stoneCuts(f,m.granite,s*(span/2-.677),0,5);
      box(f,m.copper,s*opening/2,head/2,-.195,.153,head,.474);
      box(f,m.led,s*(span/2-.65),.54,.061,.501,.143,.114);
    }
    for (let j=1;j<lights;j++) {
      const x=(j/lights-.5)*opening;
      cap(f,m.frame,x,(head-.649)/2,-.359,.105,head-1.177,.239);
      if (window && j%2===1) {
        cap(f,m.gold,x,(head-.649)/2,-.195,.057,head-1.179,.115);
        sheet(m.led,f,5.341,head-1.027,x-.021,x+.021,-.133);
      }
    }
    box(f,m.copper,0,5.17,-.27,opening,.246,.366);
    if (window) {
      // Copper cheeks at each entrance frame a shallow, roofed threshold.
      box(f,m.copper,0,4.033,.252,5.234,.322,1.65);
      box(f,m.led,0,3.887,.959,5.122,.069,.155);
      for (const s of signs) {
        box(f,m.frame,s*2.33,2.069,-.06,.393,3.744,.817);
        box(f,m.gold,s*.169,1.615,-.126,.069,1.759,.133);
      }
      box(f,m.frame,0,2.043,-.241,.083,3.673,.325);
      box(f,m.marble,0,.21,.269,5.192,.147,1.693);
    }
  });
  box(roof,m.roof,0,top-.537,0,w-.281,.665,d-.281);
  for (const s of signs) {
    box(roof,m.frame,s*(w/2-.49),top-.147,0,.144,.24,d-.586);
    box(roof,m.frame,0,top-.148,s*(d/2-.492),w-.614,.233,.151);
  }
  const depth = Math.min(10.4,d*.49);
  const width = Math.min(12.83,w*.638);
  box(roof,m.vent,0,top+.808,0,width,2.093,depth);
  box(roof,m.roof,0,top+1.923,0,width+.172,.16,depth+.133);
  airHandler(g,roof,0,top+2.011,0,width*.86,.788,Math.min(3.943,depth*.56),m.roof.material,m.vent.material);
}

function streetShops(k: Bfc, line: Point[], z: number, seed: number) {
  const {frame,m}=k;
  for (let i=1;i<line.length;i++) {
    const [left,v] = line[i-1], right=line[i][0], w=right-left;
    const h = 17.63+.41*((seed+i)%3);
    const x = (left+right)/2;
    box(frame(x,(v+z)/2),m.roof,0,h-.283,0,w,.453,v-z);
    retailRow(k,frame(x,v),w,h,seed+i,false,1);
    for (const sign of signs) {
      const other = sign===1 ? (i+1<line.length ? line[i][1] : undefined) : line[i-2]?.[1];
      const start = other===undefined?z:Math.max(z,other);
      if (v-start<1.012) continue;
      const f = frame(sign===1?right:left,(v+start)/2,-sign*Math.PI/2);
      retailRow(k,f,v-start,h,seed+i+15,false,1);
    }
    // Return the short sides above the neighbouring parapet.
    if (i>1) {
      const common = Math.min(v,line[i-2][1])-z;
      box(frame(left,z+common/2),m.granite,0,17.737,0,.217,1.317,common);
    }
  }
}

export function northHouses(k: Bfc) {
  n1.forEach((wing,i)=>frameRows(k,wing,20+i*57));
  n2.forEach((wing,i)=>frameRows(k,wing,200+i*57));
  n3.forEach((wing,i)=>frameRows(k,wing,320+i*51,true));
  for (const row of [n1,n2,n3]) {
    for (let i=1;i<row.length;i++) spine(k,row[i-1],row[i]);
  }
  streetShops(k,[[-137.81,14.5],[-131.03,17.488],[-123.71,22.8],[-115.04,24.65],[-101.52,19.49],[-94.69,0]],7.625,5);
  streetShops(k,[[-203.78,-12.032],[-195.25,-9.133],[-180.34,-3.117],[-173.047,-1.032],[-164.211,3.07],[-151.31,0]],-24.979,31);
}
