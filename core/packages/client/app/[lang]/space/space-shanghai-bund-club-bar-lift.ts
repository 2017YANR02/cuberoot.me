import * as THREE from 'three';
import { pi, both } from './space-bund-regent-interiors-kit';
import { arch } from './space-bund-shanghai-club-kit';
import { diamonds, closedDoor } from './space-shanghai-bund-club-bar-gallery';
import { riverPanels } from './space-shanghai-bund-club-bar-jazz';
import { bowl } from './space-shanghai-bund-club-bar-room';
import type { Woodwork } from './space-shanghai-bund-club-bar-kit';

// Triangular cabs and the angles of the two landings follow the historic
// stair core on the third-floor plan, fig. 14 in Time + Architecture 2014/2.
// The landing details are a ground-floor interpretation of the 2025 photos.
function car(k: Woodwork) {
  const { m, box, line, place, archTrim, plaque, border } = k;
  k.slab(m.walnut,[[-1.125,0],[0,-1.125],[1.125,0]],.009,.034);
  k.slab(m.wenge,[[-1.126,0],[0,-1.126],[1.126,0]],2.156,.081);
  for (const s of both) {
    const a = s*.563;
    place(a,0,-.563,s*pi/4,()=>{
      box(m.walnut,0,1.103,-.05,1.607,2.172,.11);
      for (const h of [.103,.91,2.064]) box(m.maple,0,h,.026,1.592,.068,.061);
      for (let j=-1;j<=1;++j) {
        const u = .488*j;
        border(m.maple,u,1.501,.016,.438,.945,.039,.019);
        border(m.maple,u,.519,.015,.433,.579,.028,.012);
        k.sheet(m.piano,u,1.513,.023,.241,.684);
        k.sheet(m.frost,u-.043,1.519,.031,.032,.648);
      }
    });
    box(m.bronze,s*1.111,1.257,.006,.088,2.519,.171);
    box(m.gold,s*1.054,1.244,.104,.027,2.479,.038);
    box(m.piano,s*.517,.087,.064,1.061,.071,.091);
    box(m.piano,s*.517,2.166,.065,1.067,.053,.082);
    k.pane(s*.79,1.134,.177,.523,2.046);
    box(m.bronze,s*.54,1.125,.181,.027,2.071,.047);
  }
  k.disc(m.glow,0,2.099,-.487,.154,.103,.154,1,9);
  // Two bands of blackened bronze scissor work are set behind the
  // glass leaves. Keep the mechanism closed, with the car visible in depth.
  for (let i=-5;i<=5;++i) {
    const x = i*.201;
    box(m.piano,x,1.123,.061,.019,2.088,.023);
    if (i===5) continue;
    for (const s of both) {
      for (const y of [.168,.666,1.223,1.721]) {
        line(m.bronze,[x+.098*(1+s),y,.077],[x+.098*(1-s),y+.477,.077],.018);
      }
    }
  }
  plaque(m.bronze,arch(0,1.171,2.189,2.491,.284),.071);
  plaque(m.gold,arch(0,1.109,2.244,2.466,.248),.083);
  plaque(m.washed,arch(0,.439,2.26,2.26,.376),.1);
  archTrim(m.bronze,0,2.257,.116,.451,.389,.044,14);
  for (let i=0;i<5;++i) {
    const a = .316+i*.624;
    const u = .348*Math.cos(a), v = 2.256+.301*Math.sin(a);
    const n=5-i;
    // I, II, III, IV and V on the porcelain dial.
    if (n<4) {
      for (let j=0;j<n;++j) {
        const x=u+(j-(n-1)*.5)*.017;
        line(m.bronze,[x,v,.13],[x,v+.041,.13],.009);
      }
    } else {
      const x=u+(n===4 ? .011:0);
      for (const s of both) line(m.bronze,[x,v,.13],[x+s*.017,v+.041,.13],.008);
      if (n===4) line(m.bronze,[x-.034,v,.13],[x-.034,v+.041,.13],.009);
    }
  }
  line(m.piano,[0,2.267,.134],[-.324,2.321,.134],.017);
  box(m.bronze,0,2.248,.09,2.269,.038,.116);
  box(m.gold,0,2.177,.112,2.302,.044,.123);
  for (let i=-7;i<=7;++i) {
    const u = i*.147;
    box(m.piano,u,3.404,-.043,.024,1.807,.026);
  }
  for (const y of [2.977,3.679,4.165]) box(m.piano,0,y,-.053,2.227,.058,.037);
}

export function lift(k: Woodwork) {
  const { m, box, place, sheet } = k;
  const start=4.874, end=15.447, low=21.691, high=26.141;
  const centre=(start+end)/2, d=(high+low)/2, w=end-start, depth=high-low;
  box(m.shell,centre,-.089,d,w,.178,depth);
  diamonds(k,centre,d,w-.827,depth-.792);
  box(m.plaster,centre,4.346,d,w,.138,depth);
  for (const s of both) {
    sheet(m.piano,centre,.006,d+s*(depth/2-.28),w-.531,.128,true);
    sheet(m.piano,centre+s*(w/2-.279),.007,d,.117,depth-.557,true);
    const x = s<0 ? start:end;
    box(m.washed,x-s*.014,2.118,d,.13,4.314,depth);
    box(m.piano,x-s*.068,.142,d,.087,.253,depth);
    box(m.plaster,x-s*.127,4.115,d,.203,.189,depth);
    place(centre+s*2.592,0,d,0,()=>bowl(k,0,0,4.277,.418));
  }
  for (const s of both) {
    place(centre+s*(w/2-.098),0,d-1.111,s*pi/2,()=>{
      k.border(m.plaster,0,2.367,.004,1.881,2.574,.079,.042);
      k.border(m.plaster,0,.639,.006,1.886,.628,.071,.039);
      box(m.shell,0,1.013,.028,2.344,.068,.113);
      riverPanels(k,0,2.13,.078,false,s<0 ? 0:3);
    });
  }
  box(m.washed,centre,2.148,high,w,4.316,.138);
  box(m.plaster,centre,4.127,high-.077,w,.137,.139);
  for (const [a,b] of [[start,12.391],[14.481,end]]) {
    box(m.washed,(a+b)/2,2.158,low+.057,b-a,4.348,.111);
    box(m.piano,(a+b)/2,.127,low+.119,b-a,.251,.12);
    box(m.plaster,(a+b)/2,.295,low+.121,b-a,.081,.137);
  }
  box(m.plaster,13.436,3.459,low+.056,2.094,1.669,.117);
  box(m.plaster,centre,4.122,low+.14,w,.132,.194);
  for (let i=0;i<26;++i) {
    const x = start+.233+i*.282;
    sheet(m.plaster,x,2.147,low+.119,.093,3.429);
  }
  place(13.436,0,low,0,()=>{
    box(m.wenge,0,2.647,-.134,2.137,.096,.671);
    k.plaque(m.frost,arch(0,.954,2.712,2.712,.697),.128);
    k.archTrim(m.walnut,0,2.703,.134,.979,.721,.086);
    for (const s of both) {
      box(m.walnut,s*1.034,1.316,-.146,.064,2.656,.661);
      box(m.wenge,s*1.112,1.354,.144,.16,2.699,.141);
    }
    box(m.shell,0,.003,-.125,1.992,.018,.721);
  });
  for (const s of both) place(8.386+s*1.772,0,25.142,pi-s*pi/4,()=>car(k));
  for (const [a,b] of [[4.877,5.823],[10.948,15.438]]) {
    box(m.plaster,(a+b)/2,2.126,24.32,b-a,4.303,.165);
    box(m.piano,(a+b)/2,.135,24.243,b-a,.257,.129);
  }
  box(m.plaster,8.386,2.143,25.927,1.981,4.291,.21);
  place(8.386,0,25.794,pi,()=>{
    box(m.washed,0,1.945,.031,1.598,3.422,.072);
    k.border(m.plaster,0,2.324,.079,1.445,2.331,.066,.042);
    k.border(m.plaster,0,.694,.079,1.445,.731,.066,.042);
    box(m.shell,0,1.109,.074,1.706,.082,.156);
    box(m.bronze,0,2.521,.131,.177,.614,.092);
    for (const s of both) {
      k.line(m.bronze,[0,2.312,.139],[s*.161,2.46,.353],.029);
      k.disc(m.glow,s*.16,2.608,.351,.094,.292,.094,.8,8);
      k.disc(m.gold,s*.16,2.472,.351,.098,.034,.098,1,8);
    }
    box(m.gold,0,1.786,.13,.154,.482,.048);
    k.border(m.bronze,0,1.786,.157,.147,.465,.014,.006);
    for (const s of both) {
      k.add(m.bronze,new THREE.CircleGeometry(.038,10),0,1.786+s*.083,.162);
      k.add(m.washed,new THREE.CircleGeometry(.024,9),0,1.786+s*.083,.167);
    }
  });
  box(m.piano,8.386,.139,25.819,1.97,.273,.171);
  place(13.228,0,24.23,pi,()=>closedDoor(k));
  for (const x of [5.79,11.014]) {
    box(m.shell,x,2.112,24.278,.213,4.303,.249);
    box(m.bronze,x,1.219,24.14,.094,.281,.038);
    k.add(m.gold,new THREE.OctahedronGeometry(.027),x,1.202,24.111);
  }
}
