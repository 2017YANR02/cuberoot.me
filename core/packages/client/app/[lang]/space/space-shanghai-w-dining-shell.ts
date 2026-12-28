import { length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { crescent, wDiningSpan } from './space-shanghai-w-hotel';
import { at, perimeter, point, storey } from './space-shanghai-w-hotel-kit';
import { arc, bar, barY, circle, dining, diningY, lowerHead, ring, samples, upperHead, type Dining } from './space-shanghai-w-dining-kit';

const stair = at(dining,-3.72,11.73);
const treads = 24;
const inner = 1.79, outer = 3.69;
const innerWell = 1.715, outerWell = 3.834;

// The straight edge between the two arcs is the actual top landing.
// At the opposite end there is a glass guard above the stair entrance.
function opening(): Plan {
  return [
    ...ring(stair,outerWell,treads,Math.PI,Math.PI),
    ...ring(stair,innerWell,14,0,Math.PI),
  ];
}

function landings(k: Dining, cut: Plan) {
  const { batch, m } = k;
  const edge = [...cut.slice(treads+1), ...cut.slice(0,treads+1)];
  const edgePoint = (i:number,h:number) => point(edge[i],barY+h);
  for (let i=1;i<edge.length;i++) {
    const glass = batch(m.clear);
    glass.quad(edgePoint(i-1,.042),edgePoint(i-1,1.036),edgePoint(i,1.036),edgePoint(i,.042));
    for (const [height, width, paint] of [
      [.035,.073,m.coal], [1.019,.043,m.brass], [1.071,.069,m.walnut],
      [-.097,.034,m.brass], [-.319,.025,m.filament],
    ] as const) batch(paint).strut(edgePoint(i-1,height),edgePoint(i,height),width);
    if (i%3===1 || i===edge.length-1 || i===15) {
      batch(m.brass).strut(edgePoint(i,.029),edgePoint(i,1.032),.035,4,.046);
    }
  }
  batch(m.brass).strut(edgePoint(0,0),edgePoint(0,1.038),.047);
}

// Radial treads, a continuous folded-steel soffit and two curving solid
// cheeks. Each light is recessed into its riser, keeping the walking face flat.
function windingStair(k: Dining) {
  const { batch, m } = k;
  const angle = (i:number) => Math.PI * (1 + i/treads);
  const rise = storey/treads;
  const p = (i:number,r:number,h:number) => arc(stair,r,h,angle(i));
  for (let i=0;i<treads;i++) {
    const h = rise*(i+1), low = rise*i;
    batch(m.basalt).quad(p(i,inner,h),p(i+1,inner,h),p(i+1,outer,h),p(i,outer,h));
    batch(m.walnut).quad(p(i,inner,low),p(i,inner,h),p(i,outer,h),p(i,outer,low));
    batch(m.honey).strut(p(i,inner,h-.015),p(i,outer,h-.015),.024,4,.027);
    batch(m.filament).strut(p(i-.019,inner+.083,h-.052),p(i-.011,outer-.084,h-.052),.018,4,.022);
    const foot = Math.max(.001,low-.213), toe = Math.max(.001,h-.213);
    batch(m.brass).quad(p(i,inner,foot),p(i,outer,foot),p(i+1,outer,toe),p(i+1,inner,toe));
    for (const r of [inner,outer]) {
      const sign = r===inner ? -1 : 1;
      const q=r+sign*.078;
      const r0=r===outer?r:q, r1=r===outer?q:r;
      const a=low+1.033,b=h+1.033;
      batch(m.coal).quad(p(i,r1,foot),p(i,r1,a),p(i+1,r1,b),p(i+1,r1,toe));
      batch(m.coal).quad(p(i,r0,foot),p(i+1,r0,toe),p(i+1,r0,b),p(i,r0,a));
      batch(m.brass).quad(p(i,r0,a),p(i+1,r0,b),p(i+1,r1,b),p(i,r1,a));
      batch(m.coal).quad(p(i,r0,foot),p(i,r1,foot),p(i+1,r1,toe),p(i+1,r0,toe));
      if (i===0) batch(m.coal).quad(p(0,r0,foot),p(0,r0,a),p(0,r1,a),p(0,r1,foot));
      if (i===treads-1) batch(m.coal).quad(p(i+1,r0,toe),p(i+1,r1,toe),p(i+1,r1,b),p(i+1,r0,b));
      batch(m.walnut).strut(p(i,(r+q)/2,a+.018),p(i+1,(r+q)/2,b+.018),.098,6);
      batch(m.brass).strut(p(i,r-sign*.014,a-.107),p(i+1,r-sign*.014,b-.107),.028);
      batch(m.filament).strut(p(i,q+sign*.007,low+.035),p(i+1,q+sign*.007,h+.035),.019);
    }
  }
}

// A suspended cloud of gilded reeds winds above the black marble plinth.
// The actual sensor sequence is represented here by fixed staggered lengths.
function chandelier(k: Dining) {
  const { m, disc, batch } = k;
  const roof = storey+upperHead;
  disc(stair(0,.074),1.32,.148,m.basalt,32);
  disc(stair(0,.153),1.297,.015,m.brass,32);
  disc(stair(0,.172),1.278,.024,m.shadow,32);
  disc(stair(0,roof-.062),1.594,.13,m.coal,36);
  for (const r of [.67,1.5]) {
    batch(m.filament).chain(samples(36,i=>arc(stair,r,roof-.134,circle*i/36)),.035,4,true);
  }
  for (let j=0;j<4;j++) {
    const n=16+j*6;
    for (let i=0;i<n;i++) {
      const a=circle*i/n+j*.417;
      const radius=.298+.302*j+.078*Math.sin(3*a+j);
      const y=2.093+.478*j+.816*Math.sin(a*1.98+j*.701)+.298*Math.cos(a*3.02-j*.912);
      const bottom=arc(stair,radius,y,a), top=arc(stair,radius,y+.489+.176*Math.cos(3*a+j),a);
      batch(m.brass).strut(top,arc(stair,radius,roof-.118,a),.008);
      batch(i%4?m.honey:m.brass).strut(bottom,top,.048+(i%3)*.011,6);
      disc(bottom,.046,.11,i%4?m.filament:m.opal,6,.083);
      if ((i+j)%3===1) {
        const end=arc(stair,radius+.067,y-.161,a+.038);
        batch(m.honey).strut(bottom,end,.021);
        disc(end,.036,.079,m.honey,6,.067);
      }
    }
  }
}

function cove(k: Dining, f: Face, u: number, v: number, w: number, head: number) {
  const { m, box }=k;
  box(f,[w,.081,.252],[u,head-.032,v],m.coal);
  box(f,[w-.099,.022,.041],[u,head-.077,v+.081],m.filament);
  for(let j=0;j<Math.floor(w/1.775);j++) {
    const count=Math.floor(w/1.775), x=u+w*((j+.5)/count-.5);
    k.disc(f(x,head-.094,v-.023),.077,.054,m.brass,8,.089);
    k.disc(f(x,head-.122,v-.023),.063,.014,m.opal,8);
  }
}

// The fitted floor touches the W lobby roof. Only the intermediate slab,
// its well and the two interior reveals are new. The curtain wall, transoms,
// bridge slab, roof garden and external shading all stay in wShanghai.
export function diningShell(k: Dining) {
  const { g, m, box, batch }=k;
  const profile = crescent(k.outline(442978944));
  const offset = (d:number) => perimeter(profile,-d).slice(wDiningSpan.first,wDiningSpan.last+1);
  const rim = offset(.018);
  const jambs = offset(.081);
  const strip = (a:number,b:number) => [...offset(a),...offset(b).reverse()];
  const back = 3.44;
  const foot = planPoint(dining,0), axis = planPoint(dining,1);
  const u = ([x,z]:Point) => (x-foot[0])*(axis[0]-foot[0])+(z-foot[1])*(axis[1]-foot[1]);
  const l = u(rim[rim.length-1]), r = u(rim[0]);
  const plan = [...rim, planPoint(dining,l,back), planPoint(dining,r,back)];
  const cut=opening();
  g.extrude({points:plan},diningY-.039,.039,m.basalt);
  g.extrude({points:plan,holes:[cut]},barY-.354,.354,m.basalt);
  g.extrude({points:perimeter(plan,-.212),holes:[perimeter(cut,.119)]},diningY+lowerHead-.079,.086,m.stone);
  g.extrude({points:plan},barY+upperHead,.237,m.stone);
  for (const f of [bar,dining]) {
    const ground = f===bar?barY:diningY;
    const head = f===bar?upperHead:lowerHead-.079;
    const width = r-l;
    box(f,[width,head+.014,.171],[(l+r)/2,head/2,back+.097],m.walnut);
    box(f,[width,.123,.068],[(l+r)/2,.061,back+.204],m.coal);
    box(f,[width,.041,.027],[(l+r)/2,head-.113,back+.195],m.filament);
    for (const end of [0,rim.length-1]) {
      const x = u(rim[end]), s = end===0 ? -1 : 1;
      const span=length(rim[end],planPoint(f,x,back));
      box(f,[.157,head+.03,span],[x+s*.082,head/2,back+span/2],m.walnut);
      box(f,[.106,.108,span-.1],[x+s*.182,.054,back+span/2],m.basalt);
      box(f,[.08,.072,span-.1],[x+s*.19,head-.117,back+span/2],m.brass);
      box(f,[.044,.026,span-.13],[x+s*.197,head-.159,back+span/2],m.filament);
      for (let j=1;j<span/.81;j++) box(f,[.024,head-.281,.024],[x+s*.168,head/2-.027,back+j*.81],m.brass);
    }
    // Miter the sill and head returns at the original seventeen chords.
    // This keeps even the short outside ends under the glazing line.
    for (const p of jambs) {
      batch(m.coal).strut(point(p,ground+.067),point(p,ground+head),.091,4,.109);
    }
    g.extrude({points:strip(.021,.261)},ground-.003,.151,m.basalt);
    g.extrude({points:strip(.194,.253)},ground+.125,.038,m.brass);
    g.extrude({points:strip(.031,.327)},ground+head-.197,.222,m.walnut);
    g.extrude({points:strip(.256,.286)},ground+head-.202,.018,m.filament);
    for (const x of [-14.471,-11.741]) {
      box(f,[2.224,2.807,.147],[x,1.405,3.699],m.coal);
      for (const sign of [-1,1]) {
        box(f,[.843,2.368,.076],[x+sign*.438,1.189,3.798],m.brass);
        box(f,[.103,2.525,.144],[x+sign*.958,1.265,3.802],m.honey);
      }
      box(f,[2.055,.093,.151],[x,2.576,3.806],m.honey);
      box(f,[.296,.038,.047],[x,2.703,3.789],m.opal);
      box(f,[.107,.187,.058],[x+1.043,1.134,3.796],m.coal);
      k.disc(f(x+1.043,1.177,3.833),.024,.03,m.opal,7);
    }
    for (const [x,v,w] of [[-11.33,6.46,9.86],[-4.113,16.33,9.89],[5.763,9.171,7.864],[4.043,18.04,7.74]]) {
      cove(k,f,x,v,w,head);
    }
    if(f===dining)cove(k,f,-13.366,14.229,6.531,head);
  }
  landings(k,cut);
  windingStair(k);
  chandelier(k);
}
