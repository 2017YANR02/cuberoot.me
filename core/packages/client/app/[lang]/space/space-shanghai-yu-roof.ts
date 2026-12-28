import type { Finish, P, V, YFrame, YuKit } from './space-shanghai-yu-kit';

type RoofOptions = {
  style?: 'hip' | 'xie' | 'gable' | 'pyramid' | 'round' | 'roundXie';
  kick?: number;
  lit?: boolean;
  detail?: 0 | 1 | 2;
  wood?: Finish;
  tile?: Finish;
  ridge?: Finish;
};

const signs = [-1, 1] as const;
const shoulder = .4;

function between(a: V, b: V, t: number, lift = 0): V {
  return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t+lift, a[2]+(b[2]-a[2])*t];
}

type TilePoint = { p: V; uv: P };

// Rolls stay parallel to the fall line. At a hip, only the surplus ends of
// the lower course fan into the seam. The last course can be a single point.
function course(k: YuKit, tile: Finish, lower: TilePoint[], upper: TilePoint[]) {
  const facet = (a: TilePoint, b: TilePoint, c: TilePoint) =>
    k.tileTri(tile,a.p,b.p,c.p,a.uv,b.uv,c.uv);
  const clip = (lower.length - upper.length) / 2, last = upper.length - 1;
  for (let i = 0; i < clip; ++i) {
    const j = lower.length - i - 1;
    facet(lower[i],lower[i+1],upper[0]);
    facet(lower[j-1],lower[j],upper[last]);
  }
  for (let i = 0; i < last; ++i) {
    const a = lower[clip+i], b = lower[clip+i+1];
    facet(a,b,upper[i+1]);
    facet(a,upper[i+1],upper[i]);
  }
}

// A vertical section swept through the whole curve keeps the mitres closed
// even where a hip turns up sharply into the tip of a flying corner.
function coping(k: YuKit, f: YFrame, path: V[], w: number, h: number, body: Finish, cap: Finish,
  horn = false) {
  const [x0,,z0] = path[0], [x1,,z1] = path[path.length-1];
  const len = Math.hypot(x1-x0, z1-z0), dx = (z0-z1)/len, dz = (x1-x0)/len;
  const section = (i: number) => {
    const [x,y,z] = path[i], scale = horn && i < 2 ? (i ? .75 : .22) : 1;
    const at = (u: number, v: number) => f(x+dx*w*scale*u, y+h*scale*v, z+dz*w*scale*u);
    const lip = cap === 'amber' ? .56 : .7;
    return [at(-.5,-.32), at(.5,-.32), at(.42,lip), at(0,1), at(-.42,lip)];
  };
  let a = section(0);
  k.quad(body,a[0],a[1],a[2],a[4]);
  k.tri(cap,a[4],a[2],a[3]);
  for (let i = 1; i < path.length; ++i) {
    const b = section(i);
    for (let j = 0; j < 5; ++j) {
      const next = (j+1)%5;
      k.quad(j === 2 || j === 3 ? cap : body, a[j], b[j], b[next], a[next]);
    }
    a = b;
  }
  k.quad(body,a[4],a[2],a[1],a[0]);
  k.tri(cap,a[3],a[2],a[4]);
}

// Shallow grey stucco in the gable field. The two bevels bed directly into
// the plaster. The scroll is adapted from the side view of Jiushi Pavilion.
function gableTrim(k: YuKit, f: YFrame, sx: number, slope: V[], scroll: boolean) {
  const [x,y,z] = slope[0], h = slope[(slope.length-1)/2][1]-y;
  const size = Math.min(.064,h*.041,-z*.032);
  function bead(m: Finish, path: P[], r: number) {
    const profile = (i: number) => {
      const a = path[Math.max(0,i-1)], b = path[Math.min(i+1,path.length-1)];
      const [u,v] = path[i], dz = b[0]-a[0], dy = b[1]-a[1], s = -sx*r/Math.hypot(dz,dy);
      return [f(x-sx*.004,v-dz*s,u+dy*s), f(x+sx*r,v,u), f(x-sx*.004,v+dz*s,u-dy*s)];
    };
    let p = profile(0);
    k.tri(m,p[0],p[1],p[2]);
    for (let i=1; i<path.length; ++i) {
      const q = profile(i);
      k.quad(m,p[0],q[0],q[1],p[1]);
      k.quad(m,p[1],q[1],q[2],p[2]);
      p = q;
    }
    k.tri(m,p[2],p[1],p[0]);
  }
  bead('tileEdge',slope.map(([,v,u]): P => [u*.82,y+.055*h+(v-y)*.81]),size*.75);
  bead('tileLight',[[z*.86,y+.05*h],[-z*.86,y+.05*h]],size);
  if (scroll) {
    const fold: P[] = [[0,.23],[.23,.39],[.42,.425],[.53,.34],[.38,.31],[.29,.35]];
    for (const side of signs) {
      const u = side*Math.min(-z*.36,h*.79);
      bead('tileEdge',fold.map(([a,b]): P => [a*u,y+b*h]),size*.78);
      bead('tileLight',[[u*.46,y+.399*h],[u*.72,y+.37*h],[u*.84,y+.31*h],[u,y+.33*h]],size*.62);
    }
  }
}

// Eave and ridge elevations are the centre of the drip course and the top
// of the centre ridge. A sculpted end or a finial can sit above that datum.
export function roof(k: YuKit, f: YFrame, w: number, d: number, eave: number, rise: number,
  options: RoofOptions = {}): void {
  const { style = 'xie', detail = 1, wood = 'wood', tile = 'tile', ridge = 'tileEdge', lit = false } = options;
  const rolled = style === 'round' || style === 'roundXie';
  const gable = style === 'gable' || style === 'round';
  const broken = style === 'xie' || style === 'roundXie';
  const pointed = style === 'pyramid';
  const a = w/2, b = d/2, small = Math.min(a,b);
  const hipEnd = gable ? 0 : broken ? shoulder : 1;
  const inset = gable ? 0 : pointed ? a : broken ? .4*small : Math.min(a*.78,b);
  const halfRidge = a-inset;
  const kick = options.kick ?? Math.min(small*.23, rise*.42, 1.28) * (gable ? .23 : 1);
  const bow = Math.min(small*.046, kick*.21);
  const thickness = Math.min(.195, .10*small), overhang = Math.min(1.14, small*.216);
  const crest = rolled ? 0 : Math.min(.29, .18*rise, .128*small);
  const arch = rolled || pointed ? 0 : Math.min(.15, rise*.046, kick*.17);
  const curb = Math.min(.195, small*.091, rise*.21);
  const rim: Finish = lit ? 'amber' : ridge === 'tileEdge' ? 'tileLight' : ridge;
  const ceiling = eave - thickness*.23;

  // Equal stations on both planes of a corner. The rolled top is tangent
  // to the rising pitch at 3/4 of the run and horizontal at the crown.
  const rows = rolled
    ? [[0, .17, shoulder, .75, 1], [0, .16, shoulder, .75, .9, 1],
      [0, .08, .21, shoulder, .58, .75, .88, 1]][detail]
    : [[0, .17, shoulder, 1], [0, .15, shoulder, .7, 1],
      [0, .08, .21, shoulder, .62, .82, 1]][detail];
  const height = (t: number) => eave + (rise-crest) * (rolled
    ? t <= .75 ? .5*t+.75*t*t : 1-3.25*(1-t)**2
    : .43*t+.57*t*t);
  const width = (t: number) => gable ? a : a - inset * Math.min(1,t/hipEnd);
  const wing = (t: number) => Math.max(0,1-t/(gable ? 1 : broken ? shoulder : .52))**2;
  const sweep = (t: number) => arch * (broken ? Math.max(0,(t-shoulder)/(1-shoulder)) : t)**2;
  const tip = (t: number) => height(t) + kick*wing(t) + sweep(t);
  const corner = (x: number, z: number, t: number): V => [x*width(t), tip(t), z*b*(1-t)];
  const pitches = (gable ? [4,15,26] : [4,17,31])[detail];
  const pitch = Math.max(detail === 2 ? .235 : .293, (a + (gable ? 0 : b)) / pitches);

  function plane(end: boolean, sign: number) {
    const radius = end ? b : a, run = end ? a : b;
    const n = Math.max(2, Math.round(radius/pitch));
    const halfPitch = radius/(2*n);
    const roll = Math.min(halfPitch*.39, rise*.074, thickness*(detail ? .351 : .225));
    const limit = end ? hipEnd : 1;
    const at: YFrame = end ? (u,h,v) => f(sign*v,h,-sign*u) : (u,h,v) => f(sign*u,h,sign*v);
    const shape = (u: number, r: number) => {
      const t = Math.abs(u)/r, length = Math.min(r, Math.max(.8, small*.86));
      return .12*t*t + .88*Math.max(0,1-(r-Math.abs(u))/length)**2.45;
    };
    // U crosses one roll (valley to valley). V starts at 2 to distinguish
    // the clay courses from trim and measures metres along the curved pitch.
    const depth = (t: number) => end ? width(t) : b*(1-t);
    const centre = (t: number) => depth(t)-bow*wing(t);
    function row(t: number, distance: number) {
      const r = end ? b*(1-t) : width(t), v = depth(t);
      const point = (u: number, y: number, z: number): TilePoint =>
        ({p:at(u,y,z),uv:[n+u/(2*halfPitch),distance]});
      if (r === 0) return [point(0,tip(t),v)];
      // The last xie end course is the flat sill of the upper gable.
      const amplitude = t === limit && end ? 0 : roll;
      const max = Math.max(1, Math.ceil(r/halfPitch-.15));
      const points = [point(-r,tip(t),v)];
      for (let i = 1-max; i < max; ++i) {
        const u = i*halfPitch, lift = shape(u,r);
        const h = height(t) + kick*wing(t)*lift + sweep(t)*(end ? 1 : (u/r)**4);
        points.push(point(u,h + (i%2 ? amplitude : 0),v - bow*wing(t)*(1-lift)));
      }
      points.push(point(r,tip(t),v));
      return points;
    }
    let distance = 2, last = 0, previous = row(0,distance);
    const eaves = previous.map(p => p.p);
    for (const t of rows) {
      if (!t || t > limit) continue;
      distance += Math.hypot(centre(t)-centre(last),height(t)-height(last));
      const next = row(t,distance);
      course(k,tile,previous,next);
      previous = next;
      last = t;
    }

    // One course of hooked tile ends, alternating with the low points of
    // the water drips. The light is built into the fascia, below the clay.
    // Sample both the cover and the pan. A chord across the whole pitch
    // can come up through the tiles on the steepest part of the wing.
    const under = (i: number) => {
      const u = (i-2*n)*halfPitch, lift = shape(u,radius);
      const y = eave + kick*lift, edge = run - bow*(1-lift);
      const drop = (i%2 ? .38 : .54) - (lit ? .09 : 0);
      return {
        drip: at(u, y-drop*thickness, edge),
        lip: at(u, y-(drop+.374)*thickness, edge),
        bottom: at(u, y-thickness, edge),
        inner: at(u*(1-overhang/radius), ceiling, run-overhang),
      };
    };
    type Hem = ReturnType<typeof under>;
    const fascia = (p: Hem, q: Hem, striped = false) => {
      if (lit) k.quad('light',p.drip,p.lip,q.lip,q.drip);
      k.quad(wood,lit ? p.lip : p.drip,p.bottom,q.bottom,lit ? q.lip : q.drip);
      if (striped) {
        const a = between(p.bottom,q.bottom,.26), b = between(p.inner,q.inner,.26);
        k.quad(wood === 'ebony' ? 'wood' : wood,p.bottom,p.inner,b,a);
        k.quad('ebony',a,b,q.inner,q.bottom);
      } else {
        k.quad('ebony',p.bottom,p.inner,q.inner,q.bottom);
      }
    };
    let p = under(0);
    for (let i = 0; i < n*2; ++i) {
      const mid = under(2*i+1), q = under(2*i+2);
      const l = eaves[2*i], m = eaves[2*i+1], r = eaves[2*i+2];
      if (detail === 2) {
        // Pressed clay rosette, modelled into the fascia rather than a
        // row of intersecting cylinders. Each lip sits on the local pitch.
        const u = (2*(i-n)+1)*halfPitch, s = shape(u,radius);
        const eye = at(u, eave+kick*s-.025*thickness, run-bow*(1-s)+.18*thickness);
        const t = Math.min(.53,.335*thickness/halfPitch);
        const tl = between(m,l,t,-.078*thickness), tr = between(m,r,t,-.078*thickness);
        const bl = between(mid.drip,p.drip,t,.16*thickness), br = between(mid.drip,q.drip,t,.16*thickness);
        k.quad(tile,l,p.drip,bl,tl);
        k.tri(tile,l,tl,m);
        k.tri(tile,p.drip,mid.drip,bl);
        k.quad(tile,tr,br,q.drip,r);
        k.tri(tile,m,tr,r);
        k.tri(tile,mid.drip,q.drip,br);
        const ring = [tl,bl,mid.drip,br,tr,m];
        for (let j=0; j<6; ++j) k.tri(ridge,ring[j],ring[(j+1)%6],eye);
        // The fly rafters return to the level beam, each with an exposed
        // end grain. Their ends are cut vertically, even in the corners.
        const rafter = (side: Hem) => {
          const half = Math.min(.29,.038/halfPitch);
          const v = between(mid.bottom,side.bottom,half), w = between(mid.inner,side.inner,half);
          return [v,between(v,w,0,-.31*thickness),between(v,w,1,-.31*thickness),w];
        };
        const left = rafter(p), right = rafter(q);
        for (let j=0; j<3; ++j) k.quad(wood,left[j],left[j+1],right[j+1],right[j]);
        k.quad(wood,left[0],left[3],left[2],left[1]);
        k.quad(wood,right[1],right[2],right[3],right[0]);
        fascia(p,mid);
        fascia(mid,q);
      } else if ((p.bottom[1]+q.bottom[1])/2 - mid.bottom[1] > thickness*.21) {
        // Keep the extra station only where the wing rises too quickly.
        k.quad(tile, l,p.drip,mid.drip,m);
        k.quad(tile,m,mid.drip,q.drip,r);
        fascia(p,mid,detail === 1);
        fascia(mid,q);
      } else {
        const eye = between(mid.drip,m,.64);
        k.tri(tile,l,p.drip,eye);
        k.tri(ridge,l,eye,m);
        k.tri(ridge,m,eye,r);
        k.tri(tile,r,eye,q.drip);
        k.tri(tile,p.drip,q.drip,eye);
        fascia(p,q,detail === 1);
      }
      p = q;
    }
  }

  for (const sign of signs) {
    plane(false, sign);
    if (!gable) plane(true,sign);
  }
  const x = a-overhang, z = b-overhang;
  k.quad(wood,f(-x,ceiling,-z),f(x,ceiling,-z),f(x,ceiling,z),f(-x,ceiling,z));

  // Both halves of a hip-and-gable roof share the same corner samples.
  // One bargeboard wraps the entire gable, including a rolled crown.
  const start = rows.indexOf(hipEnd);
  // A deeper diagonal timber joins the two fan-shaped banks of rafters.
  // Stop the cut end just behind the drip line, inside the tiled footprint.
  function angleBeam(sx: number, sz: number) {
    const cut = Math.min(.068,overhang*.127,thickness*.35);
    const section = (t: number) => {
      const u = sx*(x+t*overhang), v = sz*(z+t*overhang);
      const h = ceiling+t*(eave+kick-thickness-ceiling);
      return [f(u-sz*cut,h+.17*cut,v+sx*cut),f(u+sz*cut,h+.17*cut,v-sx*cut),
        f(u+sz*cut,h-1.84*cut,v-sx*cut),f(u-sz*cut,h-1.84*cut,v+sx*cut)];
    };
    const heel = section(0), toe = section(1-1.22*cut/overhang);
    const timber = wood === 'ebony' ? 'wood' : wood;
    for (let j=0; j<4; ++j) {
      const next = (j+1)%4;
      k.quad(timber,heel[j],toe[j],toe[next],heel[next]);
    }
    k.quad(timber,heel[0],heel[1],heel[2],heel[3]);
    k.quad(timber,toe[3],toe[2],toe[1],toe[0]);
  }
  for (const sx of signs) {
    if (gable || broken) {
      const verge = rows.slice(start);
      const slope = [...verge.map(t => corner(sx,-1,t)), ...verge.slice(0,-1).reverse().map(t => corner(sx,1,t))];
      coping(k,f,slope,curb*1.07,curb*.88,ridge,rim);
      // Hero halls and the teahouse have individually sculpted reliefs.
      if (broken && detail && !(rolled && lit)) gableTrim(k,f,sx,slope,detail === 1);
    }
    for (const sz of signs) {
      const seam = rows.map(t => corner(sx,sz,t));
      if (!gable) {
        const diagonal = seam.slice(0,start+1);
        if (kick > 0) {
          const turn = Math.min(kick*.52,curb*2.5);
          diagonal.unshift([sx*(a+.13*turn), tip(0)+turn+.78*curb, sz*(b+.13*turn)],
            [sx*(a+.09*turn),tip(0)+turn*.31+.25*curb,sz*(b+.09*turn)]);
        }
        coping(k,f,diagonal,curb,curb,ridge,rim,kick > 0);
        if (detail) angleBeam(sx,sz);
      }
      if (!gable && !broken) continue;
      const sill = f(sx*halfRidge,height(hipEnd),0);
      const wall = broken ? 'plaster' : 'lime';
      const bottom = (t: number) => f(sx*a,eave+kick*(1-t)**3-thickness,sz*b*(1-t));
      for (let i = start; i < rows.length-1; ++i) {
        const p = f(...seam[i]), q = f(...seam[i+1]);
        if (broken) {
          if (sx === sz) k.tri(wall,p,sill,q);
          else k.tri(wall,q,sill,p);
        } else {
          const u = bottom(rows[i]), v = bottom(rows[i+1]);
          if (sx === sz) {
            k.quad(wall,p,u,v,q);
            k.quad(wood,u,f(sx*x,ceiling,sz*z*(1-rows[i])),f(sx*x,ceiling,sz*z*(1-rows[i+1])),v);
          } else {
            k.quad(wall,q,v,u,p);
            k.quad(wood,v,f(sx*x,ceiling,sz*z*(1-rows[i+1])),f(sx*x,ceiling,sz*z*(1-rows[i])),u);
          }
        }
      }
    }
  }

  if (pointed) {
    k.post(ridge,f(0,height(1)-curb*.25,0),curb,crest+curb*.25,8,curb*.67);
  } else if (!rolled) {
    const spans = detail ? [-1,-.88,-.64,0,.64,.88,1] : [-1,0,1];
    const spine = spans.map((u): V => [u*halfRidge,height(1)+arch*u**4,0]);
    coping(k,f,spine,curb*1.32,crest,ridge,rim);
  }

  // Ceramic ridge-end caps give the small halls a recognisable jiǎn tile
  // silhouette. They are shared by the entrance, teahouse and lane roofs,
  // so a single low-poly detail keeps the streamed scene coherent.
  if (detail > 0 && !rolled) {
    const capRadius = Math.min(.19, curb * .82);
    const capY = height(1) + arch + crest + curb * .66;
    for (const side of signs) {
      const x = side * halfRidge;
      k.post(ridge,f(x,capY-curb*.13,0),capRadius*.72,curb*.24,8,capRadius*.54);
      k.ball(rim,f(x,capY+curb*.13,0),[capRadius,capRadius*.78,capRadius],8,5);
    }
    // A modest central bead closes the ridge on hip roofs without adding a
    // high finial to the low gable halls.
    if (!gable) {
      k.post(ridge,f(0,capY-curb*.18,0),capRadius*.52,curb*.32,8,capRadius*.37);
      k.ball(rim,f(0,capY+curb*.08,0),[capRadius*.72,capRadius*.55,capRadius*.72],8,5);
    }
  }
}
