import { both, radial, rear, sector, soffit, stair, upper, type Suite } from './space-shanghai-w-sky-suite-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

function steps(k: Suite) {
  const { m, bar, gallery, pane, rod, slab, span, view } = k;
  const { from, to, inner, outer, rises } = stair;
  const tread = (to-from)/(rises-1);
  const rise = upper/rises;
  // The blue backpainted wall is recessed between fine metal joints.
  slab(m.cobalt,sector(.047,.435,16.137,16.181,19),.057,soffit-.062);
  for (let i=0;i<=19;++i) view(.047+.388*i/19,16.189,()=>{
    bar(i%3?m.silver:m.gold,0,soffit/2,0,.017,soffit,.021);
  });
  // The last support is the continuous upper deck. Each tapered tread has
  // its own return, contrasting leading edge and a rebated brass nosing.
  for (let i=0; i<rises-1; ++i) {
    const a = from+i*tread, b = a+tread;
    const y = (i+1)*rise;
    slab(m.nero,sector(a-.00044,b,inner,outer,1),y-.102,.102);
    slab(m.gold,sector(a-.00048,a+.00051,inner-.004,outer+.004,1),y-.084,.05);
    slab(m.piano,sector(a+.00013,a+.00155,inner+.005,outer-.005,1),y-rise-.009,rise-.094);
    for (const r of [inner+.106,outer-.105]) {
      const [x0,z0]=radial(a,r),[x1,z1]=radial(b,r);
      rod(m.gold,[x0,y-.318,z0],[x1,y+rise-.318,z1],.093,.132,false);
      view(a+.5*tread,r,()=>bar(m.gold,0,y-.16,0,.091,.157,.11));
    }
    for (const r of [inner+.023,outer-.021]) {
      const [x0,z0]=radial(a,r),[x1,z1]=radial(b,r);
      const start:Vec3=[x0,y+.912,z0], stop:Vec3=[x1,y+rise+.912,z1];
      rod(m.gold,start,stop,.043);
      view(a+.0007,r,()=> {
        bar(i%2?m.gold:m.silver,0,y+.459,0,.028,.931,.032);
      });
      if (r>17) k.strip(m.glass,1,(t,top)=>{
        const [x,z]=radial(a+t*tread,r);
        return [x,y+rise*t+(top?.884:.027),z];
      });
    }
  }
  // Protect the three exposed gallery edges, leaving the full stair width
  // open at the landing. Do not carry a railing straight across the exit.
  const rail:Plan = [radial(.092,16.18),...gallery,radial(to,outer-.014)];
  for (let i=1; i<rail.length; ++i) span(rail[i-1],rail[i],width=>{
    const count = Math.ceil(width/1.096);
    bar(m.gold,0,upper+.045,0,width+.006,.088,.06);
    bar(m.gold,0,upper+1.092,0,width+.005,.036,.043);
    bar(m.wick,0,upper-.181,-.013,width+.015,.022,.025);
    bar(m.gold,0,upper-.229,-.021,width+.014,.052,.038);
    for (let j=0; j<count; ++j) {
      const x = ((j+.5)/count-.5)*width;
      pane(x,upper+.581,0,width/count-.005,.996);
      if (width>.7) bar(m.silver,x-width/(count*2),upper+.565,.001,.014,1.034,.026);
    }
  });
  for (const a of [from,to]) for (const r of [inner+.02,outer-.021]) view(a,r,()=>{
    const y = a===from ? 0 : upper;
    bar(m.gold,0,y+.524,0,.052,1.094,.05);
    bar(m.nero,0,y+.104,0,.094,.188,.098);
  });
}

// The staircase and the bar share a curved plinth. The sound equipment is
// static geometry. No media, new light source or browser dependency.
function sound(k: Suite) {
  const { m, bar, slab, view, rod, coin, ring } = k;
  const a = .069, b = .413;
  slab(m.nero,sector(a,b,17.79,18.345,20),.006,.151);
  slab(m.gold,sector(a,b,18.34,18.354,20),.094,.026);
  for (let i=0; i<24; ++i) {
    const t = i/23;
    view(a+(b-a)*t,17.97,()=>{
      const h = t*3.521+.266;
      bar(i%3?m.gold:m.piano,0,(h+.16)/2,0,.042,h-.16,.071);
    });
  }
  // Low screen in front of the gilt balusters, flanked by floor speakers.
  view(.182,18.114,()=>{
    bar(m.piano,0,.874,0,.072,1.421,.067);
    bar(m.gold,0,1.367,-.067,1.627,.943,.11);
    bar(m.piano,0,1.369,-.134,1.604,.921,.061);
    bar(m.silver,0,.885,-.134,.204,.013,.054);
    for (const side of both) {
      const x=side*1.035;
      coin(m.piano,x,.175,.032,.14,.053,14);
      coin(m.silver,x,.893,.032,.092,1.398,12);
      bar(m.piano,x,.899,-.041,.149,1.308,.081);
      for (const h of [.478,.669,1.227,1.414]) ring(m.silver,x,h,-.084,.054,.005,.054,true,10);
    }
  });
  // Folded counter underneath the high end of the flight with room for the
  // operator on the rear side. Twin decks, cue buttons, faders and two arms.
  view(.352,17.587,()=>{
    bar(m.piano,0,.506,0,1.79,.98,.683);
    for (let i=-17;i<=17;++i) bar(m.gold,i*.051,.52,-.354,.022,.882,.042);
    bar(m.nero,0,1.018,0,1.934,.074,.744);
    bar(m.piano,0,1.083,0,1.788,.062,.621);
    for (const side of both) {
      const x=side*.536;
      coin(m.silver,x,1.125,0,.213,.026,24);
      coin(m.piano,x,1.149,0,.199,.025,24);
      coin(m.fuchsia,x,1.164,0,.056,.009,16);
      coin(m.silver,x,1.175,0,.008,.017,8);
      const pivot=x+side*.255;
      coin(m.gold,pivot,1.15,-.184,.029,.059,9);
      rod(m.silver,[pivot,1.187,-.184],[x+side*.114,1.181,.095],.013);
      bar(m.gold,x+side*.115,1.176,.093,.021,.021,.05);
      for (let i=0;i<4;++i) bar(i?m.blue:m.violet,x+.079*i-.11,1.126,.259,.057,.013,.028);
    }
    for (let i=-2;i<=2;++i) {
      bar(m.silver,i*.082,1.119,.101,.008,.007,.208);
      bar(m.mink,i*.082,1.138,.071+.054*Math.sin(i*3.83),.043,.027,.024);
      for (let j=0;j<3;++j) coin(j?m.gold:m.mink,i*.082,1.138,-.063-j*.077,.019,.045,8);
    }
  });
}

// Two separate neon bends on the metal brick wall, seen through the void.
// The silhouettes are drawn in elevation. Every tube stands off the wall
// on short clips and the head, claws and body have independent returns.
function dragon(k: Suite, second:boolean) {
  const { m, tube, rod, ball } = k;
  const px = (x:number) => second ? .84-x*.83 : x;
  const line = (points:Plan, blue=false, thickness=.017, layer=0) => {
    const path = points.map(([x,y]):Vec3=>[px(x),y,.242+layer*.024]);
    tube(blue ? m.blue : m.violet,path,thickness,Math.max(6,Math.floor(path.length*1.65)));
    for (let i=1;i<path.length;i+=5) {
      const [x,y,z] = path[i];
      rod(m.silver,[x,y,.145],[x,y,z],.015);
    }
  };
  line([[-2.79,2.38],[-2.45,2.41],[-2.31,2.54],[-2.17,2.5],[-1.99,2.65],
    [-1.7,2.49],[-1.33,2.29],[-.91,2.35],[-.35,2.74],[.07,2.82],[.382,2.64],
    [.59,2.23],[1.17,1.97],[1.7,2.01],[1.97,1.84],[1.73,1.43],
    [1.78,1.15],[2.17,.98],[2.71,1.019],[3.03,1.29]]);
  line([[-2.83,2.35],[-2.694,2.177],[-2.38,2.156],[-2.206,2.238],
    [-1.987,2.17],[-1.568,1.958],[-1.1,1.899],[-.71,1.984],[-.02,2.485],
    [.3,2.074],[.65,1.79],[1.13,1.65],[1.528,1.72],[1.39,1.31],[1.52,.988],
    [1.949,.772],[2.485,.813],[2.941,1.12],[3.03,1.29]]);
  line([[-1.894,2.335],[-1.364,2.112],[-.949,2.14],[-.414,2.473],
    [-.016,2.675],[.261,2.513],[.462,2.121],[.972,1.841],[1.72,1.87],
    [1.565,1.392],[1.688,1.08],[2.221,.88]],true,.015,1);
  line([[-2.63,2.19],[-2.44,2.045],[-2.09,2.089],[-1.869,2.054]],true,.016,1);
  line([[-2.628,2.421],[-2.772,2.572],[-2.759,2.703],[-2.63,2.647],
    [-2.713,2.536],[-2.953,2.526],[-3.196,2.412],[-3.323,2.54]],true,.01,1);
  line([[-2.669,2.217],[-2.888,2.237],[-3.112,2.053],[-3.247,2.073],[-3.252,2.192]],false,.011,1);
  line([[-2.121,2.545],[-2.27,2.799],[-2.128,2.733],[-2.148,2.972],
    [-1.961,2.803],[-1.803,2.885],[-1.877,2.614]]);
  line([[-1.942,2.618],[-1.713,2.794],[-1.641,2.731],[-1.355,2.795],
    [-1.52,2.57],[-1.265,2.6],[-1.48,2.381]],true);
  line([[-.592,2.553],[-.53,2.834],[-.271,3.03],[-.361,2.755]],true,.014,1);
  line([[.606,2.251],[.887,2.467],[.838,2.267],[1.166,2.378],[1.023,2.037]],true);
  line([[1.103,1.683],[.805,1.412],[.684,1.479],[.392,1.301],[.638,1.353],[.514,1.166]],false,.015,1);
  line([[1.289,1.653],[.962,1.23],[.759,1.307],[.641,1.101]],true,.013,1);
  line([[2.263,.99],[2.495,1.308],[2.511,1.643],[2.741,1.529],[3.226,1.658],[3.022,1.296]],true);
  for (let i=0;i<6;i++) {
    const u = -.93+i*.118;
    line([[u,2.138+i*.069],[u+.102,2.005+i*.067],[u+.189,2.124+i*.069]],false,.009,2);
  }
  ball(m.blue,px(-2.259),2.387,.278,.071,.044,.025,8);
  ball(m.wick,px(-2.739),2.309,.259,.028,.03,.02,7);
}

function lights(k: Suite) {
  const { m, rod, coin, ball } = k;
  // Angled drop tubes and the branching pendant over the conversation pit.
  const ceiling = upper+soffit;
  for (let i=0; i<9; ++i) {
    const a = i*2.39;
    const x = 5.11+Math.cos(a)*(1.22+i*.081);
    const z = 6.854+Math.sin(a)*(1.009+i*.051);
    const end: Vec3 = [x, 3.226+.311*i+.49*Math.sin(a), z];
    const branch: Vec3 = [5.055+(x-5.1)*.732, end[1]+.684,6.91+(z-6.854)*.793];
    coin(m.piano,branch[0],ceiling-.025,branch[2],.059,.047,9);
    rod(m.piano,[branch[0],ceiling-.04,branch[2]],branch,.013);
    ball(m.gold,...branch,.042,.042,.042,7);
    rod(m.piano,[5.11,5.735,6.91],branch,.028);
    rod(m.wick,branch,end,.033);
    ball(m.gold,...end,.018,.02,.018,6);
  }
}

export function atrium(k: Suite) {
  const { span, end, facade, place, m, bar, rod } = k;
  steps(k);
  sound(k);
  lights(k);
  span(facade[facade.length-1],radial(end,rear),()=>{
    for (const y of [0,upper]) place(0,y,0,0,()=>dragon(k,y>0));
    // A folding fan on its own feet in front of the lower mural.
    place(-.862,.228,.296,0,()=>{
      for (let i=0;i<19;++i) {
        const a=(i-9)*.137;
        const p:Vec3=[Math.sin(a)*1.136,Math.cos(a)*1.136,.053];
        rod(m.gold,[0,0,.053],p,.013);
        if(i===18) continue;
        const r=1.106;
        k.strip(i%3?m.mauve:m.nero,1,(t,high)=>{
          const th=a+.137*t, radius = high?r:.517;
          return [radius*Math.sin(th),radius*Math.cos(th),.018+(i%2?t:1-t)*.033];
        });
        bar(i%3?m.silver:m.fuchsia,.958*Math.sin(a),.958*Math.cos(a),.078,.041,.078,.034);
      }
      bar(m.piano,0,-.109,.016,.261,.238,.181);
    });
  });
}
