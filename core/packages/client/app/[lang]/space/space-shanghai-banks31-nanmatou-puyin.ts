import { printSign } from './space-bund-chen-square-inscriptions';
import { plant, rect, riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { puyinBlocks, puyinLots, type PuyinWing } from './space-shanghai-banks31-nanmatou-puyin-plan';
import { length, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// Three-sided folded sheet. Slender full-height profiles leave the dark
// glazing visible from the axis and reflective aluminium from the side.
function fin(m: Members, f: Face, x: number, width: number, y: number, h: number, out: number) {
  const a = x - width / 2, b = x + width / 2;
  sheet(m,f,y,h,a,b,out);
  m.quad(f(a,y,.014),f(a,y,out),f(a,h,out),f(a,h,.014));
  m.quad(f(b,y,out),f(b,y,.014),f(b,h,.014),f(b,h,out));
}

function perforated(k: RiverLot, f: Face, w: number, wing: PuyinWing, court: boolean) {
  const {height,h,main} = wing, {m} = k;
  const count = Math.round(w / (main ? 5.19 : 3.47)), step = w / count;
  // D/E. Outer pairs of screens shift by half a bay at each two-floor
  // module. At one corner the frame opens to a deep square glass loggia.
  const rows = main ? 5 : Math.max(1,Math.round((h-height)/9.81));
  const pitch = (h-height)/rows;
  const end = Math.round(count*.69);
  for (let j=0; j<rows; j++) {
    const bottom = height + pitch*j, mid = bottom + pitch*.51;
    const left = -w/2, right = w/2;
    sheet(m.trim,f,bottom,bottom+.21,left,right,.081);
    if (main) sheet(m.shade,f,mid,mid+.68,left,right,.098);
    for (let i=0; i<count; i++) {
      if (main && court && i >= end && j >= 1 && j < 4) continue;
      const t = (j%2 ? .319 : .681);
      const centre = left + (i+t)*step;
      fin(m.fascia,f,centre,step*.464,bottom+.026,bottom+pitch+.015,.617);
      fin(m.trim,f,centre-step*.078,step*.051,bottom+.039,bottom+pitch,.693);
      const other = left + (i+1-t)*step;
      fin(m.fascia,f,other,step*.111,bottom+.014,bottom+pitch+.023,.519);
    }
  }
  if (main && court) {
    const a = -w/2 + end*step, b = w/2;
    const low = height+pitch, high = height+4*pitch;
    sheet(m.clear,f,low,high,a,b,.163,0,0,12,6);
    for (const x of [a,b]) fin(m.shade,f,x,.272,low,high,.739);
    for (const y of [low,high]) m.shade.strut(f(a,y,.381),f(b,y,.381),.742,4,.371);
    sheet(m.bed,f,low+.08,low+.633,a+.47,b-.47,.558);
  }
}

function gridded(k: RiverLot, f: Face, w: number, wing: PuyinWing) {
  const {m} = k, {height,h,main} = wing;
  // C/F. Close-spaced blades across the main wall and a deeper shadow
  // joint beneath the louvred overrun distinguish this pair from B/G.
  const count = Math.round(w/(main?2.71:3.13)), step = w/count;
  const cap = main ? h-4.89 : h-.54;
  for (let j=0; j<=count; j++) {
    const x = (j-count/2)*step;
    fin(m.fascia,f,x,j%3 ? .237 : .446,height,cap,j%3 ? .434 : .555);
    if (j !== count) sheet(m.trim,f,height,cap,x+step/2-.05,x+step/2+.05,.083);
  }
  if (main) {
    const r = w/2;
    sheet(m.shade,f,cap,h,-r,r,.098);
    sheet(m.grille,f,cap+.61,h-.15,-r+1.76,r-1.76,.137,0,0,w/3,3);
    for (let i=1; i<count; i++) fin(m.trim,f,(i-count/2)*step,.322,cap+.528,h-.13,.266);
  }
}

function roof(k: RiverLot, wing: PuyinWing, row: string, west: boolean) {
  const {a,b,l,r,h,main} = wing, {m,box} = k;
  const u = (a+b)/2, v = (l+r)/2, w = b-a-3.41, d = r-l-3.43;
  const y = h+.173;
  if (main) {
    // The two southern roofs have broad collector fields. The remaining
    // surface is broken up by recessed plant stacks and access strips.
    const array = row === 'fins';
    const offset = d*(array ? .341 : .247);
    for (const s of [-1,1]) {
      plant(k,u,v+s*offset,y,w*.717,d*(array ? .19 : .253));
      box(m.grille,u+s*w*.426,v,y+.946,w*.073,d*.882,1.919);
    }
    if (array) {
      for (let i=0; i<7; i++) {
        const x = u+w*(i-3)/10;
        box(m.shade,x,v,y+.258,w*.096,d*.406,.352);
        for (let j=1; j<7; j++) box(m.trim,x,v+(j-3.5)*d*.0577,y+.433,w*.096,.041,.031);
      }
    } else {
      box(m.stone,u,v,y+.64,w*.491,d*.187,1.36);
      for (let i=0; i<5; i++) box(m.grille,u+(i-2)*w*.078,v,y+1.417,w*.068,d*.13,.311);
    }
    return;
  }
  const s = west ? 1 : -1;
  box(m.bed,u,v,y+.17,w,d,.34);
  box(m.stone,u,v+s*d*.273,y+.348,w-1.07,1.346,.048);
  for (let i=0; i<3; i++) {
    box(m.stone,u+(i-1)*w*.302,v,y+.367,1.028,d-.574,.061);
  }
  if (w>22) {
    // Perimeter screen around the light well. A narrow planted return runs
    // along the path to the stepped edge of the office floor.
    box(m.trim,u,v-s*d*.076,y+.498,.679*w,.49*d,.341);
    box(m.clear,u,v-s*d*.076,y+.719,.652*w,.462*d,.159);
    for (let j=-3; j<=3; j++)
      box(m.fascia,u+j*.083*w,v-s*d*.076,y+.832,.093,.466*d,.087);
    if (row === 'grid') {
      box(m.grille,u,v-s*d*.383,y+.936,w*.899,d*.115,1.373);
      box(m.trim,u,v-s*d*.383,y+1.62,w*.902,d*.123,.133);
    }
  }
  for (let j=0; j<3; j++) box(m.bed,u+(j-1)*w*.292,v+s*d*.417,y+.632,.217*w,.085*d,.747);
}

export const puyinSites: ShanghaiSite[] = puyinLots.map((lot): ShanghaiSite => ({
  key: lot.key, ways: [lot.way],
  build(lots, material, font) {
    const {way,row,west} = lot;
    const label = lot.key.slice(-1);
    const color = row === 'grid' ? 0x526570 : row === 'bands' ? 0x455664 : 0x627886;
    const k = riverLot('Puyin Centre '+label,lots,material,way,0,color,
      row === 'grid' ? 0xc6c6c0 : 0xe2e0d9,0x123575);
    const {m,g,frame,face,wrap,slab,band,door,box} = k;
    const wings = puyinBlocks(lot,k.d);
    for (const wing of wings) {
      const {a,b,l,r,h,hall,height,piers,radius,main} = wing;
      const outer = rect(a,l,b,r);
      const floors = Math.round((h-height)/4.24);
      wrap(m.clear,hall,.15,height,height>9 ? 2 : 1);
      slab(m.shade,outer,height-.34,height+.09);
      for (const [x,z] of piers) {
        m.fascia.strut(frame(x,.149,z),frame(x,height-.32,z),radius*2,8);
        box(m.trim,x,z,.394,radius*2.17,radius*2.17,.481);
      }
      wrap(m.skin,outer,height,h,floors,outer,1.366,1);
      band(m.fascia,outer,height-.342,.674,.455);
      band(m.trim,outer,h-.369,.719,.461);
      slab(m.stone,outer,h-.17,h+.177);
      const edge = (i: number) => face(...outer[i],...outer[(i+1)%4]);
      const court = west ? 2 : 0;
      if (row === 'bands') {
        const pitch = (h-height)/floors;
        for (let j=1; j<=floors; j++) {
          const y = height+pitch*j;
          band(m.fascia,outer,y-1.68,1.49,.441);
          band(m.shade,outer,y-.19,.164,.36);
        }
      }
      for (let i=0; i<4; i++) {
        const f = edge(i);
        const width = length(outer[i],outer[(i+1)%4]);
        if (row === 'fins') perforated(k,f,width,wing,i===court);
        else if (row === 'grid') gridded(k,f,width,wing);
        else {
          for (const s of [-1,1]) fin(m.fascia,f,s*(width/2-1.17),2.19,height,h,.571);
          if (main && i===court)
            for (let j=-2; j<=2; j++) fin(m.trim,f,j*2.04,.384,height,h,.486);
        }
      }
      const hallFace = (i: number) => face(...hall[i],...hall[(i+1)%4]);
      if (main) {
        const prominent = west ? 3 : 1;
        const entry = hallFace(prominent);
        door(entry,6.09,3.171);
        door(hallFace(court),5.46,2.012);
        // Entrance lettering and paired street-side lights. The west tower
        // group in the opening photograph has a small blue high-level sign.
        printSign(g,entry,font,'浦银中心 '+label,[0,4.86,.188],6.744,.936,m.glow.material);
        if (row === 'fins' || row === 'grid') {
          const front = edge(3);
          const x = (r-l)*-.224;
          sheet(m.fascia,front,h-3.08,h-.682,x-6.47,x+6.44,.861);
          printSign(g,front,font,'浦银中心',[x,h-1.899,.903],9.18,1.773,m.accent.material);
        }
        for (const s of [-1,1])
          m.glow.strut(entry(s*4.96,.78,.097),entry(s*4.96,4.86,.097),.118);
      } else if (b-a>18.31) {
        door(hallFace(court),4.56,1.861);
        const t = west ? 1 : -1;
        const edgeV = (west ? r : l)+t*.41;
        for (let j=0; j<3; j++) {
          const x = a+1.68+(b-a-3.36)*(j+.5)/3;
          box(m.stone,x,edgeV,h-.32,(b-a-3.36)*.311,.82,.411);
          box(m.bed,x,edgeV,h+.039,(b-a-3.36)*.302,.69,.397);
        }
      }
      roof(k,wing,row,west);
    }
    // The gaps between volumes are glazed only above the colonnade.
    // Independent street-level halls preserve open transverse passages.
    const order = wings.slice().sort((a,b)=>a.a-b.a);
    for (let i=1; i<order.length; i++) {
      const left = order[i-1], right = order[i];
      const x = left.b, z = right.a, v = k.d/2;
      const lo = Math.max(left.height,right.height)+.61;
      const hi = Math.min(left.h,right.h)-1.17;
      if (hi-lo<2.61) continue;
      const wall = rect(x-.036,v-7.17,z+.036,v+7.17);
      wrap(m.clear,wall,lo,hi,Math.round((hi-lo)/4.23));
      slab(m.trim,wall,lo-.31,lo+.065);
      slab(m.stone,wall,hi-.061,hi+.19);
    }
    return k.group();
  },
}));
