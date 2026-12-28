import { localFace, panel, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { levels, rectangle, signs, south, wellRadius, type Pavilion } from './space-shanghai-china-pavilion-kit';

// All flights are fixed geometry. Their upper landings coincide with the
// cut edges of the slabs, including the two diagonal trusses above +9.
function escalator(k: Pavilion, f: Face, base: number, top: number, run: number, steps: number,
  width: number, truss = false) {
  const {g,m,quad} = k;
  const h = top-base, half = width/2, depth = truss ? 1.82 : .51;
  const at = (u:number, d:number, offset=0) => f(u, base+d*h/run+offset,-d);
  for (let i=0; i<steps; i++) {
    const d = run*i/steps, end = run*(i+1)/steps;
    const y = base+(i+1)*h/steps;
    quad(m.steel,at(-half,d),at(half,d),f(half,y,-d),f(-half,y,-d));
    quad(m.silver,f(-half,y,-d),f(half,y,-d),at(half,end),at(-half,end));
    if (i%4===0) quad(m.seal,f(-half,y+.004,-d),f(half,y+.004,-d),
      f(half,y+.004,-d-.035),f(-half,y+.004,-d-.035));
  }
  quad(m.ribs,at(half,0,-depth),at(-half,0,-depth),at(-half,run,-depth),at(half,run,-depth));
  for (const s of signs) {
    const u = s*half;
    const a = s>0 ? 0 : run, b = run-a;
    quad(truss ? m.glass : m.ribs,at(u,a,-depth),at(u,b,-depth),at(u,b,.205),at(u,a,.205));
    quad(m.glass,at(u,0,.16),at(u,run,.16),at(u,run,1.055),at(u,0,1.055));
    g.beam(at(u,0,.089),at(u,run,.089),.24,m.steel);
    g.beam(at(u,0,.241),at(u,run,.241),.098,m.silver);
    g.beam(at(u,0,1.057),at(u,run,1.057),.119,m.ruby);
    if (truss) {
      g.beam(at(u,0,-depth+.12),at(u,run,-depth+.12),.22,m.steel);
      for (let i=0; i<20; i++) {
        const d = run*i/20;
        g.beam(at(u,d,-.054),at(u,d,-depth+.133),.094,m.steel);
        g.beam(at(u,d,-.054),at(u,run*(i+1)/20,-depth+.128),.143,m.steel);
      }
    }
  }
  quad(m.steel,at(-half,0,-.06),at(half,0,-.06),at(half,run,-.06),at(-half,run,-.06));
  for (const d of [0,run]) {
    for (const s of signs) g.beam(at(half*s,d,.025),at(half*s,d,1.057),.119,m.silver);
  }
}

export function glassRail(k: Pavilion, a: Vec3, b: Vec3) {
  const {g,m,quad} = k;
  const raised = ([x,y,z]:Vec3, h:number):Vec3 => [x,y+h,z];
  quad(m.glass, raised(a,.071), raised(b,.071), raised(b,1.104), raised(a,1.104));
  g.beam(raised(a,1.13),raised(b,1.13),.076,m.silver);
  g.beam(raised(a,.054),raised(b,.054),.096,m.steel);
}

function crossTrusses(k: Pavilion) {
  const {quad,m,g} = k;
  // A short stair at each side brings the visitor to the head of the
  // sloping structure. Keep the lower ends out of the centre of the court.
  for (const s of signs) {
    const landing = localFace(0,0,s===-1 ? Math.PI : 0);
    panel(g,landing,[8.22,.53,10.97],[39.91,12.785,-5.69],m.ribs);
    panel(g,landing,[3.97,3.6,9.75],[41.56,10.795,-5.7],m.steel);
    escalator(k,localFace(s*26.71,-s*3.65,s*Math.PI/2),9,13.05,9.09,24,3.17);
    // The 33 m exhibition drawing shows two parallel inclined axes in
    // plan, with opposing rises in section. Continue each diagonal to
    // the square cut, so that the landing never laps the floor slab.
    const run=Math.hypot(44.4,12.63), width=2.836;
    const flight=localFace(s*39.6,-s*7.86,-s*Math.PI/2-Math.atan2(12.63,44.4));
    escalator(k,flight,13.05,33.3,run,114,width,true);
    for (const z of [-.28,-11.095]) glassRail(k,landing(35.81,13.05,z),landing(44,13.05,z));

    const toe=(u:number,y:number)=>flight(u,y,-run);
    const edge=(u:number,y:number)=>{
      const x=toe(u,y)[0];
      return flight(u,y,-run-(wellRadius+s*x)*run/44.4);
    };
    const h=33.3,t=h-.582,a=width/2+.038;
    quad(m.tile,toe(-a,h),toe(a,h),edge(a,h),edge(-a,h));
    quad(m.ribs,toe(a,t),toe(-a,t),edge(-a,t),edge(a,t));
    for (const u of [-a,a]) {
      const left=u>0?toe:edge, right=u>0?edge:toe;
      quad(m.ribs,left(u,t),right(u,t),right(u,h),left(u,h));
      glassRail(k,toe(u,h),edge(u,h));
    }
    const x=-s*wellRadius;
    glassRail(k,[x,h,-wellRadius],[x,h,edge(s*a,h)[2]]);
    glassRail(k,[x,h,edge(-s*a,h)[2]],[x,h,wellRadius]);
    glassRail(k,[-wellRadius,h,s*wellRadius],[wellRadius,h,s*wellRadius]);
  }
  // Circular glazed vestibule around the square well. East and west
  // sectors stay open so that each landing leads into the galleries.
  const radius = 13.62, segs = 56;
  const p = (j:number, h:number):Vec3 => [radius*Math.cos(j*2*Math.PI/segs),h,radius*Math.sin(j*2*Math.PI/segs)];
  for (let j=0; j<segs; j++) {
    const z = p(j+.5,0)[2], x = p(j+.5,0)[0];
    if (Math.abs(z)<9.58 && Math.abs(z)>3.1 && x*z<0) continue;
    k.quad(m.glass,p(j,33.3),p(j+1,33.3),p(j+1,40.58),p(j,40.58));
    g.beam(p(j,33.3),p(j,40.58),.079,m.silver);
    g.beam(p(j,40.32),p(j+1,40.32),.34,m.walls);
    g.beam(p(j,40.13),p(j+1,40.13),.087,m.lamp);
    g.beam(p(j,33.395),p(j+1,33.395),.168,m.steel);
    if (j%3===0 && Math.abs(z)>8.7) {
      const [u,,v] = p(j,0);
      g.box([.79,.52,.79],[u*.925,33.56,v*.925],m.walls);
      g.box([.61,.36,.61],[u*.925,33.969,v*.925],m.leaves);
    }
  }
}

export function circulation(k: Pavilion) {
  // Ground reception to the +9 breezeway.
  escalator(k,localFace(-44.7,-9,Math.PI/2),0,9,20,52,3.44);
  for (const z of [-11,-7]) glassRail(k,[-32,9,z],[-24.7,9,z]);
  glassRail(k,[-32,9,-11],[-32,9,-7]);
  crossTrusses(k);
  // Two reversals along the north curtain link 33, 41 and 49 m.
  for (const j of [0,1]) {
    const s = j===0 ? 1 : -1, z = j===0 ? -34.1 : -37.9;
    escalator(k,localFace(-s*9.45,z,s*Math.PI/2),levels[j],levels[j+1],18.9,46,2.7);
    for (const edge of [z-1.6,z+1.6]) glassRail(k,[s*1.55,levels[j+1],edge],[s*9.45,levels[j+1],edge]);
    glassRail(k,[s*1.55,levels[j+1],z-1.6],[s*1.55,levels[j+1],z+1.6]);
  }
}

// The museum retains the reception and catering spaces on the 60 m
// deck. This return stair occupies the northwest shaft, not the glazed
// envelope. Exact service-room divisions are inferred.
export const serviceCut=rectangle(-31.51,-28.18,-33.22,-26.86);

export function serviceCore(k: Pavilion, y: number, ceiling: number) {
  const {m,box}=k;
  box(-35.07,-34.71,y-.018,ceiling+.013,-35.07,-19.84,m.walls);
  box(-28.13,-16.53,y-.018,ceiling+.013,-35.07,-19.84,m.walls);
  box(-35.07,-16.53,y-.018,ceiling+.013,-19.84,-16.53,m.walls);
  const centre = y<60 ? -33.11 : -29.85;
  box(-34.71,centre-1.24,y,ceiling,-35.07,-34.82,m.walls);
  box(centre+1.24,-28.13,y,ceiling,-35.07,-34.82,m.walls);
  box(centre-1.24,centre+1.24,y+2.85,ceiling,-35.07,-34.82,m.walls);
  box(centre-1.31,centre+1.31,y+2.85,y+3.03,-35.21,-34.6,m.lamp);
  for (const s of signs) box(centre+1.24*s-.046,centre+1.24*s+.046,y,y+2.93,-35.19,-34.73,m.steel);
}

export function serviceStair(k: Pavilion) {
  const {m,g,box,quad,plane,floor}=k;
  const run=10.88, n=32, rise=5.4/n;
  for (const lane of [0,1]) {
    const x=lane===0?-33.11:-29.85, dir=lane===0?1:-1;
    const base=49.5+lane*5.4, z=lane===0?-33.22:-22.34;
    const a=x-1.556, b=x+1.556;
    for (let i=0;i<n;i++) {
      const u=z+dir*i*run/n, v=z+dir*(i+1)*run/n, y=base+rise*(i+1);
      floor(a,b,Math.min(u,v),Math.max(u,v),y,m.granite);
      plane(south,dir>0?b:a,dir>0?a:b,y-rise,y,u,m.tile);
      floor(a+.05,b-.05,Math.min(u,u+dir*.04),Math.max(u,u+dir*.04),y+.003,m.bronze);
    }
    const start=base-.21, end=start+5.4;
    const left=dir>0?a:b, right=dir>0?b:a;
    quad(m.walls,[left,start,z],[right,start,z],[right,end,z+dir*run],[left,end,z+dir*run]);
    for (const s of signs) {
      const t=x+s*1.546;
      glassRail(k,[t,base,z],[t,base+5.4,z+dir*run]);
      const point=(i:number,dy:number):Vec3=>[t,base+5.4*i+dy,z+i*dir*run];
      const near=s===dir?0:1,far=1-near;
      quad(m.tile,point(near,-.22),point(near,.17),point(far,.17),point(far,-.22));
    }
    g.box([.261,.075,10.54],[x,59.419+lane*7.5,-27.7],m.lamp);
  }
  box(-34.71,-28.13,54.534,54.9,-22.34,-19.84,m.granite);
  box(-34.71,-28.13,59.4,59.531,-20.78,-20.49,m.lamp);
  for (const x of [-31.51,-28.18]) glassRail(k,[x,60.3,-33.22],[x,60.3,-26.86]);
  glassRail(k,[-31.51,60.3,-26.86],[-28.18,60.3,-26.86]);
}
