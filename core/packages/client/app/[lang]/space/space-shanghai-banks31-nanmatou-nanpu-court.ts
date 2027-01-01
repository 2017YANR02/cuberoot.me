import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { rect, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { shiboAxis, shiboCourtWay, shiboGallery, shiboGalleryHeight, shiboStair } from './space-shanghai-banks31-nanmatou-plan';
import { length } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const shiboBeds = [
  [16.43,28.24,13.78,3.38],[39.43,28.24,13.18,3.38],
  [19.53,52.65,16.38,2.61],[47.62,52.65,16.26,2.61],
  [67.97,25.73,9.61,3.19],[67.42,71.52,9.91,13.39],
] as const;

// From the central lawn, an open white stair silhouette separates the
// older roof from two grey bays. Limit the additions to the visible shell.
export function elevatedFront(k: RiverLot) {
  const {m,finish,g,frame,box,slab,face,band} = k;
  const grey = new Members(g,exteriorFinish(finish('Silver grey panels',0xb4bcc2,.216,.421,.048),'cladding'));
  const top = shiboGalleryHeight, ring = shiboGallery;
  slab(grey,ring,.073,top);
  band(m.shade,ring,.092,.452,.078);
  band(m.fascia,ring,top-.209,.291,.189);
  ring.forEach((a,i)=>{
    const b = ring[(i+1)%ring.length], f = face(...a,...b), w = length(a,b);
    if (w<1) return;
    if (i===0 || i===2) {
      // A wide dark curtain wall and the neighbouring tall strip light
      // are separated by a mullion that continues up to the roof.
      const centre = i===0 ? -.202 : 3.625, span = i===0 ? 11.936 : 4.456;
      const l = centre-span/2, r = centre+span/2, n = i===0 ? 7 : 3;
      sheet(m.shade,f,.813,top-1.231,l-.232,r+.227,.083);
      for (let s=0; s<4; s++) {
        const y = s*3.892+1.364;
        sheet(m.skin,f,y,y+3.056,l,r,.122,0,s,n,s+1);
        sheet(m.trim,f,y+3.107,y+3.198,l,r,.164);
      }
      for (let j=0; j<=n; j++) {
        const u = l+span*j/n;
        m.shade.strut(f(u,.839,.201),f(u,top-1.243,.201),.097);
      }
      sheet(m.shade,f,.597,top-.493,-w/2+.131,-w/2+.839,.086);
      sheet(m.trim,f,.612,top-.424,-w/2+.067,-w/2+.179,.157);
      if (i===2) {
        for (let j=0; j<3; j++) for (let q=0; q<5; q++) {
          const x = -5.644+q*1.412,y = j*4.015+4.987;
          sheet(m.shade,f,y,y+.284,x,x+.234,.067);
        }
      }
      return;
    }
    const n = Math.ceil((w-1.39)/2.331), pitch = (w-1.389)/n;
    for (let j=0; j<n; j++) {
      const x = (j+.5-n/2)*pitch;
      for (let s=0; s<4; s++) {
        const y = s*3.952+1.114;
        const width = s===3?.614:.539;
        if (i===7 && s===2 && Math.abs(x)>2.4) continue;
        if (i===5 && s===0 && Math.abs(x)<3) continue;
        sheet(m.shade,f,y-.137,y+3.251,x-width-.082,x+width+.082,.071);
        sheet(m.skin,f,y,y+3.09,x-width,x+width,.112,j,s,j+1,s+1);
        sheet(m.trim,f,y-.18,y-.071,x-width-.091,x+width+.09,.147);
      }
    }
    if (i===5) k.door(f,5.236,1.719);
  });

  // Stepped parapets and a bank of dark collectors on the longer roof.
  for (const [x,z,w,d] of [[71.727,13.261,14.423,13.443],[86.426,22.511,14.671,32.398]]) {
    const cap = rect(x-w/2,z-d/2,x+w/2,z+d/2);
    slab(m.trim,cap,top-.063,top+.194);
    band(m.fascia,cap,top+.151,.606,.097);
    box(m.accent,x,z,top+.247,w-.276,d-.311,.146);
  }
  for (let j=0; j<6; j++) {
    const v = 16.197+j*3.287;
    const a = frame(81.168,top+.714,v), b = frame(92.311,top+.714,v);
    const c = frame(92.311,top+1.419,v+2.444), d = frame(81.168,top+1.419,v+2.444);
    m.skin.quad(a,d,c,b,0,0,7,1);
    m.trim.chain([a,d,c,b],.121,4,true);
    for (let i=0; i<=7; i++) {
      const x = 81.168+11.143*i/7;
      if (i>0&&i<7) m.trim.strut(frame(x,top+.714,v),frame(x,top+1.419,v+2.444),.071);
      if (i%3===0) m.trim.strut(frame(x,top+.289,v+2.391),frame(x,top+1.4,v+2.391),.098);
    }
  }
  for (let i=0; i<6; i++) {
    const x = 81.568+1.887*i;
    box(m.grille,x,11.58,top+1.071,1.54,3.193,1.512);
    box(m.fascia,x,11.58,top+1.854,1.691,3.343,.126);
  }

  // Exterior frame and dark stair infill, without an accessible interior.
  const [l,v,r,d,h] = shiboStair, shaft = rect(l,v,r,d);
  slab(m.shade,rect(l+.394,v+.418,r-.385,d-.418),.089,h-2.1);
  for (const [x,z] of shaft) box(m.fascia,x,z,h/2,.453,.455,h);
  const delta = (h-2.713)/5;
  for (let j=0; j<6; j++) {
    const y = .153+j*delta;
    slab(m.fascia,shaft,y-.1,y+.236);
    if (j===5) break;
    const z = j%2?v+.19:v+.083;
    m.fascia.strut(frame(l,y+.107,z),frame(r,y+delta,z),.312,4,.429);
    m.fascia.strut(frame(l+.127,y+delta,v),frame(l+.127,y+.137,d),.312,4,.463);
  }
  slab(m.fascia,shaft,h-2.599,h);
  for (let j=0; j<4; j++) {
    const a = shaft[j], b = shaft[(j+1)%4], f = face(...a,...b);
    const w = length(a,b);
    sheet(m.shade,f,h-1.92,h-.834,-w*.364,w*.364,.046);
  }
  grey.flush();
}

export function pitchedWing(k: RiverLot,a: number,b: number,c: number,d: number,h: number,near: boolean) {
  const {m,frame,box} = k;
  const [p,q,r,s] = rect(a,b,c,d).map(([x,z])=>frame(x,h,z));
  const left = frame(a+6.913,h+3.17,(b+d)/2), right = frame(c-6.913,h+3.17,(b+d)/2);
  m.accent.quad(p,left,right,q);
  m.accent.quad(s,r,right,left);
  m.accent.triangle(s,left,p);
  m.accent.triangle(r,q,right);
  m.trim.strut(left,right,.213);
  m.fascia.chain([p,q,r,s],.221,4,true);
  for (const [start,end] of [[p,left],[q,right],[r,right],[s,left]])
    m.trim.strut(start,end,.134);
  if (!near) return;
  // The three small triangular gables can be seen over the west wing
  // from the riverside walk. Their ridges recede into the roof plane.
  for (const x of [a+9.467,(a+c)/2,c-9.467]) {
    const z=b+1.017, y=h+.362;
    const aa=frame(x-1.799,y+1.114,z),bb=frame(x+1.799,y+1.114,z),tip=frame(x,y+2.44,z);
    const back=frame(x,y+2.44,b+6.818);
    box(m.fascia,x,z+.933,y+.556,3.516,1.878,1.368);
    box(m.skin,x,z-.041,y+.58,2.526,.051,.908);
    m.fascia.triangle(aa,tip,bb);
    m.accent.quad(aa,frame(x-1.799,y+1.114,b+6.818),back,tip);
    m.accent.quad(tip,back,frame(x+1.799,y+1.114,b+6.818),bb);
    m.fascia.chain([aa,tip,bb],.16);
  }
}

export const shiboPlantingSite: ShanghaiSite = {
  key:'nanmatouShiboPlanting', ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,384,5390,'Shibo Avenue courtyard garden');
    const plants = park(p);
    const {point,box,slab} = stations(p,shiboAxis);
    for (const [x,z,w,d] of shiboBeds) {
      for (let i=0; i<3; i++) {
        const u = x+(i-1)*w*.294, v = z+.47*Math.cos(x+i);
        avenue(p,plants,point(u,v),-.213,5.47+p.random()*2.07,1.619+p.random()*.492);
      }
      for (let j=0; j<Math.ceil(w)*3; j++) {
        const [a,b] = point(x+(p.random()-.5)*(w-1.377),z+(p.random()-.5)*(d-.892));
        const h = .496+p.random()*.461;
        plants.tuft(j%3?leaf.privet:leaf.spiraea,a,-.223,b,1.615,h,4,.157);
      }
    }

    // Two lines of curb and dry joints follow the public edge. The shaded
    // strip on the main street ends before the driveway turns north.
    slab('flags',[[3.171,80.31],[95.89,86.47],[95.48,94.225],[3.39,89.34]],-.58);
    for (let i=0; i<14; i++) {
      const u = 5.64+6.47*i, v = 89.094+u*.052;
      box('curb',u,v,-.531,6.51,.236,.141);
      box('seam',u,v-2.209,-.568,.047,4.239,.031);
      if (i>3&&i<8) continue;
      box('curb',u,v-1.63,-.49,2.148,1.974,.201);
      box('verge',u,v-1.63,-.387,1.945,1.77,.17);
      avenue(p,plants,point(u,v-1.63),-.37,9.736+p.random()*2.471,2.117,5);
    }
    for (const [a,b] of [[7.251,30.762],[36.816,58.471],[75.45,89.787]]) {
      for (const v of [78.44,82.211]) box('curb',(a+b)/2,v,-.544,b-a,.144,.057);
      for (let u=a+.246; u<b; u+=2.426) box('seam',u,80.325,-.548,.028,3.618,.042);
    }
    // North-facing pavement by the high line. Do not mask the central
    // stair tower or extend a tree bed into the service road.
    for (const [a,b] of [[5.197,21.48],[24.195,45.736],[85.131,92.21]]) {
      const x = (a+b)/2, v = b>65?4.198:5.368;
      box('curb',x,v,-.503,b-a,1.265,.166);
      box('verge',x,v,-.417,b-a-.229,1.049,.134);
      for (let j=a+.522; j<b-.453; j+=.682) {
        const [u,z] = point(j,v+p.random()*.367-.193);
        plants.tuft(leaf.privet,u,-.419,z,1.307,.581+p.random()*.265,3,.166);
      }
      if (b<65) for (let j=a+2.214; j<b-1.319; j+=6.644)
        avenue(p,plants,point(j,v),-.406,8.622+p.random()*2.27,1.568,5);
    }
    for (let j=0; j<6; j++) {
      const v = 18.879+j*9.646;
      box('curb',5.11,v,-.486,1.913,2.18,.171);
      box('verge',5.11,v,-.406,1.703,1.946,.169);
      avenue(p,plants,point(5.11,v),-.392,7.773+p.random()*.684,1.441,5);
    }
    plants.flush();
    return p.finish();
  },
};
