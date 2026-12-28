import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan } from './space-shanghai-block';
import { localFace, sides, wall, wordmark } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { fosunKit, level, type FosunKit } from './space-shanghai-fosun-art-kit';
import { movingVeil } from './space-shanghai-fosun-art-veil';
import { foyer, galleries } from './space-shanghai-fosun-art-halls';
import { cloudBistro } from './space-shanghai-fosun-art-roof';

// Foster + Partners and Heatherwick Studio, N5. Read the longitudinal
// section together with the four room dimensions published by the venue.
// https://www.gooood.cn/shanghai-bund-finance-centre-by-foster-partners-and-heatherwick-studio.htm
// https://www.fosunfoundation.com/zh/fosun-foundation-shanghai
function cantilevers({ g, m, plan, strip, plate }: FosunKit) {
  // In the low soffit the core on the N3 side runs up behind the ribs.
  // Leave the same clear stair opening all the way through the truss.
  function lower(d: number): Plan {
    const compression = Math.min(d,3.14+.12*(d-3.14))/d;
    return plan(d).map(([x,z]) => [x,z<0 ? z-(17.11+z)*(1-compression) : z]);
  }
  type Course = [y:number, inset:number];
  function bowl(profile: Course[], edge: (d: number) => Plan) {
    profile.forEach(([y,d],i) => {
      if (!i) return;
      const [last,prev] = profile[i-1];
      const p = edge(d);
      const reveal = Math.min(.052,(y-last)*.21);
      strip(edge(prev),p,last,m.dark);
      wall(g,p,last,last+reveal,m.dark);
      wall(g,p,last+reveal,y,m.bronze);
    });
  }
  const base = level.foyer+4;
  const first: Course[] = [
    [base,8.8],[4.09,7.93],[4.21,7.06],[4.39,6.19],[4.67,5.4],[5.06,4.79],
    [5.57,4.26],[6.23,3.85],[6.98,3.52],[7.84,3.29],[level.stage,3.14],
  ];
  plate(lower(8.8),base,m.bronze,true,true);
  bowl(first,lower);
  plate(plan(3.14),level.stage,m.stone,false,true);
  const second: Course[] = [
    [level.stage+6.5,4.02],[15.415,3.83],[15.53,3.59],[15.72,3.38],[16.01,3.18],
    [16.43,3.03],[17.06,2.88],[17.96,2.75],[19.13,2.57],
    [19.94,1.76],[20.75,1.08],[21.53,.36],[22.31,0],
  ];
  plate(plan(4.02),level.stage+6.5,m.black,true,true);
  bowl(second,plan);
  strip(plan(0),plan(.98),22.31,m.bronze,level.terrace);
  plate(plan(.98),level.terrace,m.flags,false,true);
  plate(plan(2.88),level.gallery,m.stone,false,true);
  plate(plan(2.57),level.gallery+3.2,m.ivory,true,true);
  for (const [low,high] of [[base,level.stage],[level.stage+6.5,level.gallery],[level.gallery+3.2,level.terrace]]) {
    wall(g,[[-5.65,-9.04],[-3.62,-9.04]],low,high,m.black,undefined,false);
  }

  // The performance balcony has three exposed rails. The roof has one
  // continuous cap over glass, preserving the view across the Huangpu.
  for (const [d,floor,glass] of [[3.32,level.stage,false],[1.16,level.terrace,true]] as const) {
    const rail = plan(d);
    if (glass) wall(g,rail,floor,floor+1.11,m.glass);
    for (const h of glass ? [1.11] : [.27,.7,1.11]) {
      const a = plan(d-.059), b = plan(d+.059);
      const y = floor+h, half = h>1 ? .057 : .033;
      wall(g,a,y-half,y+half,m.bronze);
      wall(g,b.slice().reverse(),y-half,y+half,m.bronze);
      strip(a,b,y+half,m.gold);
      strip(b,a,y-half,m.dark);
    }
    sides(rail,(a,b,_,width) => {
      const n = Math.ceil(width/1.95);
      for (let i=0; i<n; i++) {
        const x = a[0]+(b[0]-a[0])*i/n, z = a[1]+(b[1]-a[1])*i/n;
        g.beam([x,floor,z],[x,floor+1.07,z],.076,m.bronze);
      }
    });
  }
}

function stairs({ g, m, font, box }: FosunKit) {
  const storeys = [level.foyer,level.stage,level.gallery,level.terrace];
  const x0 = -3.62, x1 = 3.08;
  // Keep the landing at the gallery end of each flight open to the foyer,
  // performance balcony, white gallery and roof. Rises are at most 177 mm.
  for (let i=0; i<storeys.length-1; i++) {
    const low = storeys[i], high = storeys[i+1], mid = (low+high)/2;
    const count = Math.ceil((mid-low)/.177);
    const rise = (mid-low)/count, going = (x1-x0)/count;
    const tread = i<2 ? m.stone : m.ivory;
    box((x1+4.85)/2,mid-.12,-11,4.85-x1,.24,3.92,tread);
    box((x0-5.65)/2,high-.12,-11,x0+5.65,.24,3.92,tread);
    box(4.828,mid+1.41,-11,.052,2.18,3.28,m.black);
    box(4.795,mid+2.43,-11,.025,.049,3.18,m.light);
    wordmark(g,localFace(4.79,-11,Math.PI/2),font,String(i+2),[0,mid+1.549,0],.633,.776,m.gold,
      {weight:0,depth:.031,curveSegments:2});
    for (const side of [1,-1]) {
      const start = side===1 ? low : mid;
      const x = side===1 ? x0 : x1, z = -11+side*.94;
      const end = side===1 ? x1 : x0;
      g.beam([x,start-.102,z],[end,start+mid-low-.102,z],.159,m.facing,1.811);
      const skirt = z+side*1.003;
      g.beam([x,start+.538,skirt],[end,start+mid-low+.538,skirt],.041,m.light,.058);
      for (let j=0; j<count; j++) {
        const p = x+(j+.5)*going*side, y = start+(j+1)*rise;
        box(p,y-rise/2-.031,z,going,rise+.062,1.81,tread);
      }
      for (const edge of [-.873,.873]) {
        g.beam([x,start+.935,z+edge],[end,start+.935+mid-low,z+edge],.065,m.gold);
        for (let k=0; k<6; k++) {
          const u = .02+.192*k, px = x+side*going*count*u, h = start+u*(mid-low);
          g.beam([px,h,z+edge],[px,h+.966,z+edge],.04,m.dark);
        }
      }
    }
  }
  box(-.4,level.terrace/2,-13.04,10.7,level.terrace,.16,m.facing);
  box(4.93,level.terrace/2,-11,.16,level.terrace,4,m.facing);
  box(-5.73,level.terrace/2,-11,.16,level.terrace,4,m.facing);
  box(.63,level.terrace/2,-8.99,8.55,level.terrace,.1,m.facing);
  for (const y of storeys.slice(0,-1)) {
    box(-4.64,y+2.6,-9.05,2,.14,.19,m.gold);
    box(-4.64,y+2.516,-9.05,1.84,.028,.057,m.light);
  }
}

export function fosunArt(lots: Lot, material: MaterialFactory, font: Font) {
  const site = fosunKit(lots,material,font);
  cantilevers(site);
  movingVeil(site);
  stairs(site);
  foyer(site);
  galleries(site);
  cloudBistro(site);
  return site.complete();
}
