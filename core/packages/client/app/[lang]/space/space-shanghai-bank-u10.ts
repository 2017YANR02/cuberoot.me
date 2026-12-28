import { SphereGeometry, TorusGeometry, type Mesh } from 'three';
import { block, localFace, panel, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';

// Changqing School, Huoshan Road campus. The rectangle mapped in 2017 now
// lies on the southwest portion of the sprint straight at 4, Lane 125.
// Hongkou Education Bureau confirms reuse of the cleared land as a field:
// https://www.shhk.gov.cn/hkjy/zfxx/001023/20240614/a2e9f011-0c99-4dd0-af7f-b801a15cac02.html
// Vantor WV03, 2025-04-18, Esri World Imagery 5307770, 31.25667/121.506193:
// measured the 44 x 24 m pitch, track outline and blue court in the same
// local grid as the adjoining school blocks. Stage, pink gateposts, ball
// lamps and steel rails appear in https://www.jfdaily.com/sgh/detail?id=1758999
// Lane widths, goals, light heights and court markings are estimates.
const way = 496407712;
const origin: Point = [673.87, -396.91];
const angle = -.785;
const f = localFace(0,0,angle);
const half = 12.08, radius = 17.16, pi = Math.PI;
const base = -.427, track = .008, grass = .036, court = .019;
const sides = [-1,1];

export const bankU10: ShanghaiSite = {
  key: 'bankU10', ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Changqing School Huoshan Road athletics field',origin,lots,material);
    const site = outline(way);
    // This substitution is specific to the former footprint in the red strip.
    if (site.length !== 4 || site.some(([x,z]) => {
      const u = x*Math.cos(angle) + z*Math.sin(angle), v = z*Math.cos(angle) - x*Math.sin(angle);
      return u < -35 || u > -9 || v < 15 || v > 33;
    })) throw new Error('Recheck the Huoshan Road track survey');

    const rubber = new Members(g,finish('terracotta rubber',0xb64e41,.024,.879,.066));
    const blue = new Members(g,finish('blue courts',0x345783,.037,.728,.074));
    const dark = new Members(g,finish('dark pile',0x245637,.022,.887,.068));
    const turf = new Members(g,finish('cross-cut pile',0x306444,.018,.881,.076));
    const white = new Members(g,finish('chalk white',0xe4e2d8,.072,.665,.172));
    const peach = new Members(g,finish('peach stucco',0xce8871,.038,.745,.142));
    const steel = new Members(g,finish('painted uprights',0x29323b,.386,.392,.045));
    const globe = new Members(g,finish('opal glass',0xffe5b6,.081,.263,2.316));
    const net = new Members(g,wireNet(finish('goal net',0xc0d0ce,.095,.61,.141)));
    const box = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g,f,[w,h,d],[x,y,z],m.material);
    const slab = (m: Members, plan: Plan, top: number) => {
      g.extrude({points:plan.map(([x,z])=>planPoint(f,x,z))},base,top-base,m.material);
    };
    const stripe = (x: number, z: number, w: number, d: number, y: number) => {
      const a = x-w/2, b = x+w/2, l = z-d/2, r = z+d/2;
      white.quad(f(a,y,l),f(a,y,r),f(b,y,r),f(b,y,l));
    };
    function arc(x: number, z: number, r: number, y: number, start: number, end: number, n: number, width: number) {
      const point = (i: number, offset: number) => {
        const t = start+(end-start)*i/n;
        return f(x+(r+offset)*Math.cos(t),y,z+(r+offset)*Math.sin(t));
      };
      const b = width/2;
      for (let i=0; i<n; i++) white.quad(point(i,-b),point(i+1,-b),point(i+1,b),point(i,b));
    }

    // The long edge beside the parked cars narrows towards the blue court.
    // The west notch keeps the lane to the neighbouring classroom clear.
    slab(rubber,[[-37.11,-19.89],[-30.73,-19.89],[-17.89,-29.76],[-14.59,-25.16],
      [35.74,-25.16],[39.021,-22.61],[33.37,33.68],[-37.11,33.68]],track);
    slab(blue,[[-37.11,33.62],[33.37,33.62],[32.48,41.29],[38.89,41.29],
      [38.89,55.66],[-16.02,57.138],[-16.02,42.076],[-37.11,40.174]],court);

    // Sod lengths terminate at the same points as the two track bends.
    // Separate end triangles avoid the collapsed quad at each tangent.
    function cut(a: number, b: number, l: number, r: number, m: Members) {
      const A=f(a,grass,-l), B=f(a,grass,l), C=f(b,grass,r), D=f(b,grass,-r);
      if (!l) m.triangle(A,C,D);
      else if (!r) m.triangle(A,B,C);
      else m.quad(A,B,C,D);
      m.quad(f(a,track-.007,l),f(b,track-.007,r),C,B);
      m.quad(f(b,track-.007,-r),f(a,track-.007,-l),A,D);
    }
    for (let i=0; i<8; i++) {
      cut((i-4)*half/4,(i-3)*half/4,radius,radius,i%2 ? turf : dark);
    }
    for (let i=0; i<40; i++) {
      const a = i*pi/80, b = (i+1)*pi/80;
      const l = radius*Math.cos(a), r = i===39 ? 0 : radius*Math.cos(b);
      const x = half+radius*Math.sin(a), y = half+radius*Math.sin(b);
      const strip = Math.floor((x-half)*4/half);
      cut(x,y,l,r,strip%2 ? turf : dark);
      cut(-y,-x,r,l,strip%2 ? dark : turf);
    }

    for (let i=0; i<=5; i++) {
      const r = radius+.265+1.236*i;
      for (const s of sides) {
        stripe(0,s*r,2*half,.089,track+.015);
        const angle = s<0 ? pi/2 : -pi/2;
        arc(s*half,0,r,track+.015,angle,angle+pi,56,.089);
      }
    }
    // Parallel sprint lanes run past the oval's southeast edge.
    for (let i=0; i<=6; i++) stripe(-1.94,25.142+i*1.222,67.583,.097,track+.014);
    for (const x of [-31.81,-21.81,18.19,28.19]) stripe(x,28.808,.1,7.336,track+.021);
    for (let i=0; i<6; i++) {
      const z = 25.753+i*1.222;
      stripe(-32.435,z,.088,.476,track+.022);
      stripe(28.81,z,.093,.51,track+.022);
    }
    box(steel,-1.387,track-.012,24.715,68.298,.041,.122);
    stripe(0,0,.115,23.98,grass+.012);
    arc(0,0,4.018,grass+.018,0,2*pi,56,.109);
    for (const s of sides) {
      stripe(0,s*11.94,44.13,.12,grass+.014);
      stripe(s*22,0,.119,23.739,grass+.016);
      for (const [depth,width] of [[8.05,15.028],[3.049,6.696]]) {
        stripe(s*(22-depth),0,.113,width,grass+.016);
        for (const k of sides) stripe(s*(22-depth/2),k*width/2,depth,.114,grass+.014);
      }
      const start = s<0 ? -pi/2 : pi/2;
      arc(s*13.95,0,1.146,grass+.02,start,start+pi,15,.099);
      stripe(s*17.5,0,.211,.211,grass+.018);
      const goal = (d: number,y: number,z: number) => f(s*(22+d),grass+y,z);
      white.chain([goal(0,-.021,-2.483),goal(0,2.092,-2.483),
        goal(0,2.092,2.483),goal(0,-.021,2.483)],.104,8);
      for (const k of sides) {
        const z = 2.483*k;
        steel.chain([goal(0,2.092,z),goal(.745,2.035,z),goal(1.313,.024,z),goal(0,.024,z)],.067,6);
        net.quad(goal(0,.021,z),goal(0,2.092,z),goal(.745,2.035,z),goal(1.313,.021,z),0,0,1.312,2.09);
      }
      steel.strut(goal(1.313,.024,-2.483),goal(1.313,.024,2.483),.069,6);
      net.quad(goal(.745,2.035,-2.483),goal(.745,2.035,2.483),goal(1.313,.021,2.483),goal(1.313,.021,-2.483),0,0,4.966,2.11);
      net.quad(goal(0,2.092,-2.483),goal(0,2.092,2.483),goal(.745,2.035,2.483),goal(.745,2.035,-2.483),0,0,4.966,.747);
    }

    // The blue marking system includes a short basketball court. Leave
    // the extra painted rectangle beside it free of inferred equipment.
    const basket = 49.867, run = 12.88, line = court+.013;
    for (const s of sides) {
      stripe(.04,basket+s*5.965,2*run+.119,.09,line);
      stripe(.04+s*run,basket,.094,11.817,line);
      stripe(23.98,basket+s*5.974,14.59,.089,line);
      stripe(23.98+s*7.25,basket,.089,11.828,line);
      const paint = .04+s*(run-5.057);
      stripe(paint,basket,.084,4.373,line+.004);
      for (const k of sides) stripe(paint+s*2.529,basket+k*2.191,5.053,.082,line+.009);
      arc(paint,basket,1.558,line+.005,0,2*pi,30,.081);
      const end = .04+s*run, rim = end-s*1.393;
      arc(end,basket,5.804,line+.011,s<0 ? -pi/2 : pi/2,s<0 ? pi/2 : 1.5*pi,38,.096);
      const foot = end+s*1.039;
      box(blue,foot,.148,basket,1.526,.289,.854);
      box(steel,foot,1.342,basket,.234,2.604,.267);
      steel.strut(f(foot,2.546,basket),f(end-s*.919,3.115,basket),.173);
      for (const k of sides) steel.strut(f(foot,1.573,basket),f(end-s*.901,2.86,basket+k*.53),.089);
      box(white,end-s*.949,3.167,basket,.108,.966,1.514);
      for (const k of sides) {
        box(rubber,end-s*1.009,3.096+k*.208,basket,.039,.045,.605);
        box(rubber,end-s*1.009,3.096,basket+k*.28,.042,.407,.041);
      }
      box(rubber,end-s*1.091,2.839,basket,.339,.059,.093);
      g.add(new TorusGeometry(.226,.017,4,24).rotateX(pi/2),rubber.material,f(rim,2.853,basket));
      const yarn = (k: number,low: boolean) => f(rim+(low ? .136 : .226)*Math.cos(k*pi/6),
        low ? 2.436 : 2.853,basket+(low ? .136 : .226)*Math.sin(k*pi/6));
      for (let k=0; k<12; k++)
        net.quad(yarn(k,true),yarn(k,false),yarn(k+1,false),yarn(k+1,true),0,0,.114,.421);
    }
    stripe(.04,basket,.092,11.88,line+.009);
    arc(.04,basket,1.69,line+.015,0,2*pi,37,.091);

    // Two stone risers, side rails and the dark display on the platform
    // opposite the half-way line. Keep the whole first lane passable.
    box(white,0,.262,-14.96,10.323,.546,4.189);
    box(white,0,.143,-12.557,10.337,.257,.734);
    box(peach,0,.541,-15.763,7.402,.193,.777);
    box(steel,0,1.986,-15.802,7.136,2.956,.439);
    box(blue,0,2.035,-15.578,6.949,2.618,.044);
    for (const s of sides) {
      const x = 4.967*s;
      for (const z of [-16.763,-15.003,-13.175])
        white.strut(f(x,.472,z),f(x,1.497,z),.062,6);
      for (const y of [.791,1.127,1.491]) {
        white.strut(f(x,y,-16.801),f(x,y,-13.123),.057,6);
        white.strut(f(x,y,-16.734),f(s*3.553,y,-16.734),.055,6);
      }
      white.strut(f(s*3.568,.479,-16.734),f(s*3.568,1.495,-16.734),.063,6);
    }

    // Short plinths under the wrought rails. Breaks to the southwest
    // and southeast keep the connecting paths to the school open.
    function boundary(a: Point, b: Point, spans: number) {
      const len = Math.hypot(b[0]-a[0],b[1]-a[1]);
      const A = planPoint(f,a[0],a[1]), B = planPoint(f,b[0],b[1]);
      const face = localFace(A[0],A[1],Math.atan2(B[1]-A[1],B[0]-A[0]));
      const step = len/spans;
      panel(g,face,[len,.776,.362],[len/2,-.039,0],peach.material);
      for (const y of [.399,1.781,1.893]) {
        steel.strut(face(0,y),face(len,y),.046);
      }
      for (let i=0; i<=spans; i++) {
        const x = step*i;
        panel(g,face,[.416,2.432,.42],[x,.792,0],peach.material);
        panel(g,face,[.521,.097,.534],[x,2.023,0],white.material);
        panel(g,face,[.442,.086,.454],[x,2.101,0],white.material);
        panel(g,face,[.142,.239,.149],[x,2.19,0],steel.material);
        g.add(new SphereGeometry(.15,8,5),globe.material,face(x,2.387));
        if (i===spans) continue;
        const count = Math.floor((step-.448)/.204);
        for (let j=0; j<count; j++) {
          const t = x+.224+(step-.448)*(j+.5)/count;
          steel.strut(face(t,.316),face(t,1.909),.033);
        }
      }
    }
    boundary([-14.404,-25.427],[35.993,-25.427],12);
    boundary([-37.415,-19.864],[-37.415,4.917],6);
    boundary([-31.011,-20.111],[-18.107,-30.043],4);

    // The hooked light standards stand in the narrow drain between the
    // two running surfaces. The lamps turn back towards the infield.
    for (const x of [-27.118,0,27.118]) {
      const z = 24.647;
      box(steel,x,.214,z,.396,.49,.392);
      white.chain([f(x,.181,z),f(x,8.254,z),f(x,8.667,z-.172),f(x,9.071,z-1.08)],.127,8);
      box(steel,x,9.103,z-1.235,.424,.152,.77);
      box(globe,x,9.03,z-1.246,.348,.113,.713);
    }
    for (const m of [rubber,blue,dark,turf,white,peach,steel,globe,net]) m.flush();
    const model = group();
    for (const mesh of model.children as Mesh[]) {
      if (mesh.material === net.material || mesh.material === globe.material) mesh.castShadow = false;
    }
    return model;
  },
};
