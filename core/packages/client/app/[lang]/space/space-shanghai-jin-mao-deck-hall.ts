import { scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { cap, circle, datum, edge, radial, sample, stoneTop, tau, tier, tilt, type Deck } from './space-shanghai-jin-mao-deck-kit';
import type { Vec3 } from './space-state';

function paving(k: Deck) {
  const { m, slab, members } = k;
  // The old setback surrounds a 13.26 m opening. The existing atrium cap
  // ends at 12.54 m. Bridge only that seam, then lay a 28 mm dark finish.
  slab(m.slate, circle(13.276, 48, 0), .015, .123, scaled(cap.xz as Plan, .998));
  const outer = scaled(tier.base as Plan, .9956);
  const hole = scaled(cap.hole as Plan, 1.001);
  slab(m.basalt, outer, stoneTop, .028, hole);
  const walls = [outer, hole];
  // Clip each straight stone joint at the alternating inner/outer edges.
  // This keeps the sightline into the centre entirely clear.
  for (let axis = 0; axis < 2; axis++) {
    const t = tilt + axis * Math.PI / 2;
    const c = Math.cos(t), s = Math.sin(t);
    const project = ([x,z]: Point): Point => [x*c+z*s, z*c-x*s];
    const loops = walls.map(path => path.map(project));
    for (let n = -23; n <= 23; n++) {
      const z = n * 1.14, stops: number[] = [];
      for (const loop of loops) {
        for (const [j, [x, h]] of loop.entries()) {
          const [u, v] = loop[(j+1) % loop.length];
          if ((v > z) !== (h > z)) stops.push(x + (u-x) * (z-h)/(v-h));
        }
      }
      stops.sort((a,b) => a-b);
      const p = (x: number, v: number): Vec3 => [x*c-v*s, datum+.0355+axis*.00025, v*c+x*s];
      for (let j=0;j+1<stops.length;j+=2) {
        const a=stops[j]+.012, b=stops[j+1]-.012;
        if (b-a>.1) members(m.slate).quad(p(a,z-.004),p(a,z+.004),p(b,z+.004),p(b,z-.004));
      }
    }
  }
}

// The 28 original balusters and their two continuous metal rails remain
// untouched. Individual clear infill panels have separate edge laminates.
function well(k: Deck) {
  const { m, ring, slab, members, rod, spot } = k;
  const top = cap.guard[1] - datum;
  const at = (i: number, h: number, r = 1): Vec3 => {
    const [x, z] = cap.hole[i % cap.hole.length];
    return [x * r, datum + h, z * r];
  };
  for (let j=0; j<cap.hole.length; j++) {
    const r = 1.0016;
    members(m.pane).quad(at(j,.15,r),at(j,top-.055,r),at(j+1,top-.055,r),at(j+1,.15,r));
    members(m.pane).quad(at(j,top+.019,r),at(j,2.422,r),at(j+1,2.422,r),at(j+1,top+.019,r));
    if (j%6===0) rod(m.steel, at(j,top+.013,r),at(j,2.429,r),.041,6);
    rod(m.green, at(j,top-.053,r), at(j+1,top-.053,r), .013);
    if (j%3) continue;
    for (const y of [.294,.929]) rod(m.chrome, at(j,y,.995), at(j,y,1.008), .088, 6);
  }
  ring(m.slate,7.744,.109,.112,.141);
  ring(m.copper,7.811,.106,.023,.111);
  ring(m.cream,7.945,.039,.033,.009);
  ring(m.steel,8.026,.04,.071,.011);
  // A circular soffit meets the existing luminous atrium ceiling. Two
  // stepped rings conceal the square perimeter of the older glass grid.
  slab(m.plaster, circle(10.64), 2.548, .118, circle(7.57));
  ring(m.copper,7.579,2.478,.037,.132);
  ring(m.amber,7.635,2.427,.083,.019);
  ring(m.copper,10.59,2.449,.141,.119);
  ring(m.amber,10.518,2.432,.047,.046);
  slab(m.plaster,circle(12.16),2.961,.167,circle(10.545));
  ring(m.marble,10.653,2.659,.127,.335);
  ring(m.steel,10.701,2.729,.073,.048);
  ring(m.plaster,12.11,3.548,.096,1.29);
  ring(m.amber,12.061,2.951,.068,.068);
  for (let i=0;i<28;i++) {
    const f=radial(tilt+tau*(i+.5)/28, 8.891);
    rod(m.steel,f(0,2.424,-1.156),f(0,2.424,1.492),.019,4,.012);
    spot(f,.325,.618,2.43,.087);
  }
}

function canopy(k: Deck) {
  const { m, slab, rod, spot, box } = k;
  const outer = tier.base.map((_,j)=>sample(j,4.19));
  slab(m.plaster,outer,4.214,.119,circle(12.026));
  // Folded triangular ceiling panels follow the four lobes of the plan.
  for (let j=0; j<4; j++) {
    const f=radial(tilt+j*tau/4, 0);
    for(const s of [-1,1]) {
      const pt=(x:number,z:number):Vec3=>f(s*x,4.058,z);
      for(const h of [14.55,18.32,22.09]) {
        rod(m.slate,pt(0,h),pt(6.82,h+3.77),.048,4,.087);
        rod(m.slate,pt(0,h),pt(6.82,h),.054,4,.087);
        rod(m.chrome,pt(6.82,h),pt(6.82,h+3.77),.115,4,.094);
        rod(m.amber,f(s*.41,4.007,h),f(s*2.3,4.007,h),.044,4,.029);
        for(const x of [1.58,5.12])spot(f,s*x,h+1.81,4.095,.108);
      }
      rod(m.plaster,f(s*6.79,4.063,13.95),f(s*7.38,4.063,26.28),.224,4,.135);
      // Fan diffusers are flush with the triangular fields.
      box(m.slate,f,[s*3.3,4.076,22.74],[1.407,.047,.332]);
      for(let i=-2;i<=2;i++)box(m.chrome,f,[s*3.3,4.049,22.74+.055*i],[1.367,.019,.027]);
    }
    rod(m.slate,f(0,4.056,12.09),f(0,4.056,26.576),.092,4,.091);
    rod(m.amber,f(0,4.006,14.1),f(0,4.006,25.63),.056,4,.024);
    for (const i of [0,4,5,9,13]) {
      const { at,cells } = edge(14*j+i,4.0);
      rod(m.shadow,at(.104,4.048,.687),at(cells-.104,4.048,.687),.28,4,.13);
      rod(m.steel,at(.12,4.035,.84),at(cells-.12,4.035,.84),.067,4,.164);
      rod(m.white,at(.198,3.978,.712),at(cells-.198,3.978,.712),.068,4,.028);
      if (i === 9) {
        const f=radial(tilt+tau*(j+.5)/4,0);
        for(const s of [-1,1]){
          rod(m.slate, f(0,4.06,12.128),f(s*3.68,4.06,18.301),.052,4,.094);
          spot(f,s*2.14,17.562,4.095);
          spot(f,s*1.383,15.872,4.095);
        }
      }
    }
  }
}

function braces(k: Deck, f: Face) {
  const { m, box, rod, cylinder } = k;
  for (const s of [-1,1]) {
    const x = s*6.551;
    box(m.basalt,f,[x,.168,0],[.78,.269,.735]);
    box(m.steel,f,[x,.317,0],[.653,.055,.644]);
    for(const dir of [-1,1]){
      const foot=f(x,.321,dir*.107), head=f(x,4.103,dir*2.982);
      rod(m.vermilion,foot,head,.313,4,.353);
      rod(m.vermilion,f(x+s*.158,.373,dir*.129),f(x+s*.158,4.081,dir*2.957),.043,4,.411);
      rod(m.vermilion,f(x-s*.158,.373,dir*.129),f(x-s*.158,4.081,dir*2.957),.043,4,.411);
      box(m.vermilion,f,[x,4.033,dir*2.915],[.533,.139,.773]);
      for(const a of [-.247,.247]) {
        cylinder(m.chrome,f,[x+a,.361,dir*.228],.042,.039,.038,6);
      }
    }
    box(m.vermilion,f,[x,3.946,0],[.392,.232,5.852]);
    rod(m.slate,f(x,3.8,-2.533),f(x,3.8,2.533),.133,4,.111);
    rod(m.white,f(x,3.744,-2.47),f(x,3.744,2.47),.054,4,.02);
  }
}

export function architecture(k: Deck) {
  paving(k);
  well(k);
  canopy(k);
  for(let i=0;i<4;i++){
    const a=tilt+i*tau/4;
    braces(k,radial(a,21.96));
    const f=radial(a,11.67);
    for(const sign of [-1,1]) {
      const x=sign*2.736;
      k.box(k.m.marble,f,[x,1.481,0],[.756,2.958,.696]);
      k.box(k.m.basalt,f,[x,.164,0],[.798,.271,.734]);
      k.box(k.m.copper,f,[x,.309,0],[.817,.027,.752]);
      k.box(k.m.steel,f,[x,2.717,0],[.859,.221,.802]);
      k.box(k.m.amber,f,[x,2.837,0],[.833,.036,.784]);
    }
  }
}
