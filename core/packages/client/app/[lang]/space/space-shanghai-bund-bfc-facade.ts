import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { box, cap, stoneCuts, signs, level, office, floorPitch, threshold, type Bfc } from './space-shanghai-bund-bfc-kit';

type Elevation = {
  width: number;
  base: number;
  top: number;
  bays: number;
  seed: number;
  north?: boolean;
  view?: boolean;
};

// The surveyed elevations show a continuous, recessed vertical channel
// between masses. The grille stops at the lower of the two cornices.
export function seam({m}: Bfc, f: Face, w: number, top: number, d = 1.14) {
  sheet(m.vent, f, 0, top, -w/2, w/2, -d);
  for (const side of signs) {
    const u = side*w/2;
    cap(f, m.frame, u, top/2, -.5*d - .048, .115, top, d);
    sheet(m.copper, f, 0, top, u-.055, u+.055, -.034);
  }
  for (let y = level(6); y < top-.1; y += floorPitch)
    sheet(m.frame, f, y-.066, y+.066, -.5*w, .5*w, -d+.027);
  box(f, m.roof, 0, top-.094, -d-.78, w+.013, .188, 1.619);
}

// Stone gives way to bronze as the blade thins above each setback.
// The paired glass facets meet behind the folded vertical nose.
function blade({m}: Bfc, f: Face, u: number, a: number, b: number, width: number,
  depth: number, tier: number, light: boolean) {
  const l = u-width/2, r = u+width/2, lip = depth + width*.41;
  const finish = tier === 0 ? m.granite : tier === 1 ? m.coping : m.copper;
  finish.quad(f(l,a,depth), f(l,b,depth), f(l,b,depth-.34), f(l,a,depth-.34));
  finish.quad(f(r,a,depth-.34), f(r,b,depth-.34), f(r,b,depth), f(r,a,depth));
  const rib = Math.min(.073, width*.348);
  finish.quad(f(u-rib,a,lip), f(u-rib,b,lip), f(l,b,depth), f(l,a,depth));
  finish.quad(f(r,a,depth), f(r,b,depth), f(u+rib,b,lip), f(u+rib,a,lip));
  sheet(light ? m.led : m.gold, f, a,b,u-rib,u+rib,lip);
  finish.quad(f(l,b,depth), f(r,b,depth), f(r,b,depth-.34), f(l,b,depth-.34));
  finish.quad(f(l,b,depth), f(u-rib,b,lip), f(u+rib,b,lip), f(r,b,depth));
}

export function officeFace(k: Bfc, f: Face, e: Elevation) {
  const {m} = k;
  const {width: w, base, top, bays, seed, north = false} = e;
  const half = w/2;
  const pitch = north ? 4.49 : floorPitch;
  // Crests follow the four quadrants of each tower, including the position
  // of the changing mullion sections. Service floors are continuous.
  const ladder = north
    ? [base, top-8*pitch, top-4*pitch, top-.29]
    : [base, top-28*pitch, top-20*pitch, top-12*pitch, top-.3];
  const ribs = north ? [.604,.354,.13] : [.713,.473,.274,.127];
  const edges = north ? [1.283,.827,.466] : [1.885,1.422,.887,.471];
  const uvZero = north ? base : level(6);
  const stops = north ? [] : [level(14),level(27)];
  // One continuous warm floor crosses all four crests, below the plant
  // rooms. Use the same cut lines on both sides of every glazed fold.
  const band = level(37);
  const cuts = stops.flatMap(y=>[y-1.07,y+1.07]);
  if (!north) cuts.push(band,band+pitch);
  if (e.view) cuts.push(office,office+pitch);
  const frameDepth = north ? .444 : .491;
  for (let t=0; t<ladder.length-1; t++) {
    const a = ladder[t], b = ladder[t+1];
    if (b <= base || b <= a) continue;
    const low = Math.max(a,base);
    const edge = edges[t], r = half-edge, bay = 2*r/bays;
    const d = -.34 + .053*t;
    // Each stepped shoulder includes the soffit that closes the return.
    for (const s of signs) {
      const u = (half-edge/2)*s;
      box(f, m.granite, u,(low+b)/2,-frameDepth/2,edge,b-low,frameDepth);
      cap(f, m.copper, s*(r+.07),(low+b)/2,-.007,.093,b-low,.182);
      sheet(m.gold,f,low,b,s*r-.018,s*r+.018,.023);
      if (!north || t<2) {
        sheet(m.led, f, low, b, u-.076,u+.076,.006);
        box(f,m.frame,u,low+.126,.084,.366,.151,.19);
        sheet(m.led,f,low+.206,Math.min(low+1.344,b),u-.142,u+.142,.013);
      }
    }
    const ys = [low, b, ...cuts.filter(y=>y>low && y<b)];
    ys.sort((x,y)=>x-y);
    for (let j=0; j<bays; j++) {
      const x0 = -r + j*bay, x1=x0+bay;
      const mid = x0 + bay*.5;
      const inset = d - .092;
      // The occupied conference room has one continuous, transparent
      // storey in place of its opaque patterned glazing.
      for (let i=1; i<ys.length; i++) {
        const lo = ys[i-1], hi = ys[i], y = (hi+lo)/2;
        if (stops.some(s=>Math.abs(y-s)<1.07)) continue;
        const view = e.view && y>office && y<office+floorPitch;
        const lit = !north && y>band && y<band+pitch;
        const finish = view ? m.clear : lit ? m.crown : (seed+j)%7===3 ? m.blue : m.glass;
        const v0=(lo-uvZero)/pitch+16, v1=(hi-uvZero)/pitch+16, u=seed+j*2;
        finish.quad(f(mid,lo,inset), f(mid,hi,inset), f(x0,hi,d), f(x0,lo,d), u+1,v0,u,v1);
        finish.quad(f(x1,lo,d), f(x1,hi,d), f(mid,hi,inset), f(mid,lo,inset), u+2,v0,u+1,v1);
      }
      const profile = e.view ? box : cap;
      profile(f,m.frame,mid,(low+b)/2,inset+.028,.066,b-low,.112);
      if (j) blade(k,f,x0,low,b,ribs[t],d+.243,t,(j+seed)%4!==0 && (t<3 || j%2===1));
    }
    if (!north && low<band && band<b) {
      sheet(m.led,f,band+pitch-.368,band+pitch-.222,-r,r,d+.015);
    }
    if (t>0 && low>base) {
      box(f,m.frame,0,low-.048, d-.064,2*r+.09,.135,.433);
      sheet(m.gold,f,low-.03,low+.023,-r,r,d+.16);
    }
    if (e.view && low<=office && b>office) {
      for (const y of [office+.086,office+3.751]) {
        box(f,m.frame,0,y,d-.089,2*r,.205,.33);
        box(f,m.copper,0,y+.013,d+.103,2*r-.045,.077,.056);
      }
    }
  }
  for (const y of stops) {
    const tier = ladder.findIndex(t=>t>y)-1;
    const span = w-2*edges[tier];
    box(f,m.vent,0,y,-.403,span,2.14,.385);
    for (const s of signs) box(f,m.frame,0,y+s*1.01,-.181,span,.128,.126);
  }
  // Brushed caps, thin enough to read against the sky without a luminous
  // wall around the service roof.
  box(f,m.coping,0,top-.157,-.282,w,.314,.564);
  box(f,m.gold,0,top-.096,.016,w-.061,.177,.046);
  sheet(m.led,f,top-.162,top-.041,-half+.11,half-.11,.042);
}

export function plinth(k: Bfc, f: Face, w: number, base: number, glazed: boolean, seed: number, carved = false) {
  const {m} = k;
  const inner = w/2-1.87;
  for (const s of signs) {
    box(f,m.granite,s*(w/2-.935),base/2,-.52,1.87,base,1.04);
    cap(f,m.copper,s*(inner+.048),base/2,-.183,.133,base,.47);
    if (carved) stoneCuts(f,m.granite,s*(inner+.935),0,6);
    box(f,m.frame,s*(inner+.937),.321,-.5,1.876,.442,1.145);
    box(f,m.led,s*(inner+.935),.613,.029,.559,.136,.152);
  }
  box(f,m.granite,0,base-.688,-.402,2*inner,1.376,.8);
  box(f,m.copper,0,base-1.401,-.362,2*inner,.128,.854);
  const lo = glazed ? 11.755 : threshold;
  const hi = base-1.455;
  sheet(m.display, f, lo,hi,-inner,inner,-.522,seed,0,seed+12,glazed?1:3);
  for (let j=-5;j<=5;j++) cap(f,m.frame,inner*j/6,(hi+lo)/2,-.479,.075,hi-lo,.172);
  if (!glazed) {
    for (const y of [4.38,10.3]) box(f,m.frame,0,y,-.465,inner*2,.15,.215);
    box(f,m.shade,0,threshold-.069,-.359,inner*2,.154,.579);
  }
}
