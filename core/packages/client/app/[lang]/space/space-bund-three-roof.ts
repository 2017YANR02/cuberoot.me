import * as THREE from 'three';
import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { pair, ring, seq, shift, tau, turn, type Kit } from './space-bund-three-kit';
import type { Vec3 } from './space-state';
import { uplight } from './space-bund-three-doors';

// A wreath around a real oculus, not a clock dial. The black bars sit behind
// the sloping reveal. The front faces the diagonal corner of Guangdong Road.
function oculus(k: Kit, f: Face, carved: boolean) {
  const { m, quad, strip, oval, stroke, relief }=k;
  const y=31.713, r=.803;
  const p=(i:number,d:number,z:number)=>f(Math.sin(tau*i/24)*d,y+Math.cos(tau*i/24)*d,z);
  for(const i of seq(24)) {
    quad(p(i,r,-.257),p(i+1,r,-.257),p(i+1,r+.019,.063),p(i,r+.019,.063),m.reveal);
    // Inscribe the aperture in a square ashlar block.
    const edge=(j:number)=>1.248/Math.max(Math.abs(Math.cos(tau*j/24)),Math.abs(Math.sin(tau*j/24)));
    quad(p(i,r+.019,.063),p(i+1,r+.019,.063),p(i+1,edge(i+1),.063),p(i,edge(i),.063),m.granite);
  }
  strip(f,0,y,-.259,1.758,1.758,m.glass);
  for(const d of [-.343,.343]) strip(f,d,y,-.198,.052,1.447,m.iron);
  for(const d of [-.352,.096,.532]) strip(f,0,y+d,-.194,2*Math.sqrt(r*r-d*d),.056,m.iron);
  oval(f,0,y,.122,.82,.82,.097,m.trim,.09,24);
  oval(f,0,y,.161,.924,.924,.037,m.reveal,.114,24);
  k.section(f,[[-.088,y+.815],[.088,y+.815],[.153,y+1.199],[-.153,y+1.199]],.219,.212,m.trim);
  if(!carved) return;
  for(const hand of pair) {
    const contour=(t:number):[number,number]=>[
      hand*(1.018*Math.cos(1.941*t-.882)+.004),y-.006-1.069*Math.sin(1.941*t-.882),
    ];
    const branch=seq(17).map(i=>contour(i/16));
    branch.push([hand*.173,y-1.026],[-hand*.38,y-1.268]);
    stroke(f,branch,.228+.004*hand,.081,m.reveal);
    stroke(f,branch,.251+.004*hand,.042,m.bead);
    for(const i of seq(12)) {
      const [x,h]=contour(i/12);
      for(const side of pair) {
        const a=(i/12)*1.941-.882+side*.71;
        const dx=.103*Math.cos(a)*hand,dy=-.103*Math.sin(a);
        const u=x+side*dx,v=h+side*dy;
        const leaf=[f(x,h,.231),f(u-.054*dy/.103,v+.054*dx/.103,.31),
          f(x+2.1*side*dx,h+2.1*side*dy,.252),f(u+.054*dy/.103,v-.054*dx/.103,.268)];
        const [a1,b,c,d]=leaf;
        if(side>0) quad(a1,d,c,b,m.trim); else quad(a1,b,c,d,m.trim);
      }
    }
    for(const j of seq(4)) {
      const a=hand*(1.042+.052*Math.sin(j*3.2));
      k.g.add(new THREE.IcosahedronGeometry(.112-j*.012),m.trim,f(a,y-.44-.142*j,.239));
    }
    relief(f,hand*.99,32.776,.173,.22,.16,.157,m.trim);
  }
}

function lantern(k: Kit) {
  const { g,m,opening,strip,relief,box,lathe,arc,round }=k;
  const base=shift(k.sides[3].f,0,-3.143);
  const octagon=(a:number,b:number):Plan=>[
    [-a,b],[a,b],[b,a],[b,-a],[a,-b],[-a,-b],[-b,-a],[-b,a],
  ].map(([x,z])=>planPoint(base,x,z));
  const slab=(a:number,b:number,y:number,h:number,mat:THREE.Material)=>
    g.extrude({points:octagon(a,b)},y,h,mat);
  slab(1.359,2.674,30.205,2.779,m.granite);
  slab(1.111,2.233,32.882,.282,m.trim);
  slab(.84,1.613,33.061,6.594,m.shade);
  // The columns stand in four pairs, turned 45 degrees from the apertures.
  for(const index of seq(4)) {
    const axis=turn(base,0,0,index*Math.PI/2);
    const face=shift(axis,0,3.123);
    const h=shift(axis,0,2.018);
    box(face,0,31.729,-.36,2.493,2.614,.137,m.granite);
    for (const s of pair) {
      relief(face,s*1.295,31.715,.08,.149,2.621,.676,m.granite);
      relief(face,s*1.75,32.563,-.028,.902,.149,.688,m.trim);
      relief(face,s*1.674,31.814,-.125,.747,1.348,.69,m.granite);
    }
    box(face,0,32.998,-.192,2.647,.175,.558,m.trim);
    box(face,0,33.142,-.273,2.769,.113,.652,m.bead);
    oculus(k,face,index===0);
    const w=.619, y=38.409;
    opening(h,w,33.731,y,w/2,38.54,.316,m.sky,m.reveal,10);
    for(const s of pair) {
      relief(h,s*.555,36.223,.013,.483,4.534,.431,m.granite);
      relief(h,s*.336,36.131,-.136,.075,3.969,.197,m.copper);
      relief(h,s*.711,37.808,.042,.119,.982,.107,m.reveal);
      for(const j of seq(6)) {
        strip(h,s*.711,37.473+j*.134,.053,.072,.079,m.trim);
      }
      relief(h,s*.426,34.224,.307,.308,.487,.616,m.granite);
      box(h,s*.581,34.64,.228,.043,.337,.046,m.iron);
      box(h,s*.734,34.829,.052,.041,.036,.431,m.iron);
    }
    strip(h,0,35.279,-.182,.62,.107,m.copper);
    strip(h,0,37.021,-.18,.62,.041,m.iron);
    arc(h,w,y,w/2,.013,.068,.088,.162,m.trim,10);
    relief(h,0,33.57,.132,1.744,.909,.557,m.granite);
    relief(h,0,34.053,.336,1.552,.461,.643,m.granite);
    relief(h,0,34.347,.413,1.831,.142,.744,m.trim);
    arc(h,.81,34.548,.144,.019,.085,.465,.238,m.trim,8);
    box(h,0,34.841,.332,1.444,.044,.038,m.iron);
    k.section(h,[[-.114,38.398],[.114,38.398],[.326,39.266],[-.326,39.266]],.126,.241,m.trim);
    // Stepped bases under the paired columns and stone lighting parapet.
    const col=turn(base,0,0,(index+.5)*Math.PI/2);
    const piers=shift(col,0,1.972);
    relief(piers,0,35.913,-.085,1.708,5.814,.375,m.granite);
    box(piers,0,32.213,.471,2.102,1.496,1.171,m.granite);
    box(piers,0,32.935,.492,2.207,.222,1.266,m.trim);
    box(piers,0,33.083,.488,2.033,.134,1.118,m.bead);
    for (const s of pair) {
      const x=.515*s;
      lathe(piers(x,0,.441), [[.374,33.123],[.381,33.244],[.32,33.293],[.318,33.375],[.293,33.428],
        [.295,34.197],[.261,37.432],[.282,37.48],[.276,37.524],[.359,37.624],[.369,37.712]],m.shaft,14);
      uplight(k,piers,x,33.146,.991);
    }
    for (const [y1,width,z,height,mat] of [
      [37.774,1.841,.823,.143,m.trim],[37.912,2.063,.968,.155,m.bead],
      [38.127,2.007,.9,.298,m.granite],[38.301,2.168,.977,.128,m.trim],
      [38.429,2.247,1.054,.131,m.bead],
    ] as const) relief(piers,0,y1,z,width,height,z+.391,mat);
    box(piers,0,38.887,.159,1.872,.787,.809,m.granite);
    box(piers,0,39.327,.192,1.978,.154,.924,m.trim);
    const mount=shift(col,0,2.463);
    g.beam(mount(0,39.201),mount(0,39.429,.314),.059,m.copper);
    box(mount,0,39.507,.32,.286,.337,.206,m.roof);
    strip(mount,0,39.529,.426,.222,.238,m.lamp);
  }
  slab(.901,2.014,38.464,.957,m.granite);
  slab(.958,2.121,39.398,.163,m.trim);
  slab(.924,2.071,39.554,.21,m.granite);
  slab(.989,2.137,39.743,.106,m.bead);
  slab(.913,2.034,39.831,.101,m.roof);
  const foot=base(0,0);
  // The cupola has two pear-shaped lobes below the tall finial. A spherical
  // dome would omit the pinched base and the smaller bulb above it.
  lathe(foot,[[.934,39.921],[.977,39.989],[.986,40.072],[.907,40.115]],m.copper,32);
  lathe(foot,[[.907,40.115],[1.035,40.137],[1.173,40.251],[1.256,40.414],[1.28,40.594],
    [1.219,40.792],[1.108,40.979],[.93,41.128],[.693,41.248],[.473,41.314],[.401,41.381]],m.dome,32);
  lathe(foot,[[.401,41.381],[.434,41.439]],m.copper,32);
  lathe(foot,[[.434,41.439],[.46,41.503],[.461,41.566],[.407,41.658],[.299,41.737],
    [.242,41.817],[.244,41.893]],m.dome,32);
  lathe(foot,[[.244,41.893],[.156,41.933],[.097,42.038],[.065,42.084]],m.copper,32);
  round(base(0,43.874),.055,3.715,m.copper,.027,10);
  for (const y of [42.105,43.667,44.945]) round(base(0,y),.067,.136,m.roof,.051,8);
  k.bead(base(0,45.689),.058,.061,m.brass,8);
}

// Low pitched skylights follow the east and west atrium rectangles on the
// third-floor plan. The frames are aligned with Guangdong Road.
function skylight(k: Kit, f: Face, y: number, width: number, d: number, panels: number) {
  const { g,m,box,quad }=k;
  box(f,0,y+.093,0,width+.263,.207,d+.264,m.roof);
  for (const hand of pair) {
    const point=(x:number,t:number)=>f(x*hand,y+.203+t*.539,(1-t)*d*.5*hand);
    quad(point(-width/2,0),point(width/2,0),point(width/2,1),point(-width/2,1),m.sky);
    for(const i of seq(panels+1)) {
      const x=(i/panels-.5)*width;
      g.beam(point(x,0),point(x,1),.083,m.iron);
    }
    const end=turn(f,hand*width/2,0,-hand*Math.PI/2);
    k.section(end,[[-d/2,y+.199],[d/2,y+.199],[0,y+.736]],.024,.068,m.roof);
    box(f,0,y+.215,hand*d/2,width,.101,.107,m.copper);
  }
  box(f,0,y+.763,0,width+.214,.142,.131,m.roof);
}

function dining(k: Kit, north: Face) {
  const { g,m,relief,box,strip,quad }=k;
  const points: Plan=[[-32.33,-5.368],[-4.06,-5.368],[-4.06,-24.62],[-34.918,-24.62]]
    .map(([u,v])=>planPoint(north,u,v));
  g.extrude({points},30.412,3.591,m.roof);
  g.extrude({points:ring(points,.625),holes:[ring(points,-.173)]},33.54,.46,m.roof);
  g.extrude({points:ring(points,.662),holes:[ring(points,-.245)]},33.94,.094,m.copper);
  for(const [i,a] of points.entries()) {
    const b=points[(i+1)%4], w=length(a,b), f=front(b,a);
    const count=Math.round(w/1.972);
    if(i===0||i===3) {
      for(const j of seq(count)) {
        const x=(j+.5)*w/count-w/2;
        const z=j%3===2?.073:.058;
        strip(f,x,32.114,z,w/count-.042,3.16,j%3?m.lit:m.sky);
        relief(f,x-w/count/2,32.149,.143,.07,3.218,.161,m.iron);
        if(j%3===1) {
          box(f,x,33.176,.297,.528,.172,.254,m.iron);
          strip(f,x,33.198,.428,.417,.039,m.lamp);
        }
      }
    } else {
      for (const j of seq(count)) relief(f,(j+.5)*w/count-w/2,32.19,.044,w/count-.077,i===1?2.931:2.915,.123,m.granite);
    }
    if(i!==0 && i!==3) continue;
    for(const j of seq(Math.round(w/2.4))) {
      const x=(j+.5)*w/Math.round(w/2.4)-w/2;
      strip(f,x,33.732,.635,.231,.042,m.lamp);
    }
    quad(f(-w/2,34.02,.668),f(w/2,34.02,.668),f(w/2,34.399,.668),f(-w/2,34.399,.668),m.clear);
  }
  skylight(k,shift(north,-24.344+7.967,-16.965),33.989,15.934,5.698,12);
  skylight(k,shift(north,14.179,-14.991),30.424,13.277,4.724,10);
  // The main lift, rear service stair, south addition and enclosed plant.
  for (const [x,z,w,d,h] of [[-.023,-13.837,8.194,14.651,4.879],[27.82,-13.571,5.829,10.417,2.711],
    [-17.738,-26.527,31.383,3.66,2.644],[15.848,-21.974,19.719,5.402,2.127],
    [13.591,-6.72,13.389,5.713,3.051]]) {
    box(north,x,30.38+h/2,z,w,h,d,m.granite);
    box(north,x,30.414+h,z,w+.214,.113,d+.18,m.roof);
    const count=Math.floor(w/2.61);
    for (const j of seq(count)) {
      const u=x+(j+.5)*w/count-w/2;
      relief(north,u,30.358+h/2,z+d*.5+.066,1.568,1.544,.091,m.shade);
      for(const l of seq(6)) strip(north,u,30.358+h/2+(l-2.5)*.238,z+d*.5+.083,1.597,.139,m.roof);
    }
  }
  for (const [x,z,y] of [[-1.194,-12.573,35.29],[1.293,-12.573,35.29],[12.863,-21.98,32.55],
    [15.513,-21.98,32.56],[18.11,-21.98,32.56],[20.711,-21.98,32.56]]) {
    box(north,x,y+.573,z,2.071,1.192,2.233,m.roof);
    k.round(north(x,y+1.176,z),.819,.137,m.iron,.814,12);
    k.round(north(x,y+1.259,z),.627,.063,m.copper,.631,12);
  }
}

const deckTop=30.488;

// The ends of the 2 cm tubing are buried in the seats and floor boards.
function tube(k: Kit, a: Vec3, b: Vec3, diameter: number, mat: THREE.Material) {
  const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
  const direction=end.clone().sub(start);
  const tube=new THREE.CylinderGeometry(diameter*.648,diameter*.648,direction.length(),4,1,true);
  const aim=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  k.g.add(tube,mat,start.lerp(end,.5).toArray(),aim);
}
function table(k: Kit, f: Face, x: number, z: number, angle: number) {
  const { m,g,box,section,stroke,quad }=k;
  const a=turn(f,x,z,angle);
  box(a,0,deckTop+.752,0,.881,.062,.819,m.timber);
  // The shallow plinth and tubular pedestal share one continuous skin.
  k.lathe(a(0,deckTop),[[.185,0],[.185,.045],[.054,.061],[.044,.729]],m.iron,7);
  box(a,0,deckTop+.823,0,.113,.09,.101,m.copper);
  g.add(new THREE.IcosahedronGeometry(.078,0),m.leaves,a(0,deckTop+.93));
  for(const side of pair) {
    // A shallow porcelain rim, folded napkin and two bentwood chairs.
    g.add(new THREE.CircleGeometry(.131,10).rotateX(-Math.PI/2),m.linen,a(side*.226,deckTop+.79));
    const napkin=(u:number,d:number)=>a(side*(.237+u),deckTop+.786,d*side+.23*side);
    quad(napkin(-.117,.066),napkin(.117,.066),napkin(.117,-.066),napkin(-.117,-.066),m.linen);
    const b=turn(a,side*.693,0,-side*Math.PI/2);
    box(b,0,deckTop+.454,0,.413,.061,.417,m.sash);
    const back:Plan=[[-.209,.437],[-.218,.733],[-.183,.824],[-.113,.89],[0,.914],
      [.119,.884],[.19,.802],[.212,.74],[.208,.437]];
    const face:Face=(u,y,v=0)=>b(u,y+deckTop,v+.178+(y-.437)*.127);
    section(face,back,.028,.052,m.iron);
    stroke(face,back,.034,.029,m.brass);
    stroke(turn(face,0,0,Math.PI),back,.029,.027,m.brass);
    for (const h of pair) {
      const u=.167*h;
      tube(k,b(u*1.17,deckTop,-.151),b(u,deckTop+.449,-.137),.026,m.copper);
      tube(k,b(u*1.186,deckTop,.181),b(u,deckTop+.45,.164),.026,m.copper);
      tube(k,b(u*1.18,deckTop+.638,.213),b(u*1.224,deckTop+.597,-.109),.029,m.brass);
      tube(k,b(u*1.224,deckTop+.599,-.109),b(u,deckTop+.443,-.117),.021,m.copper);
      const weave = h>0 ? face : turn(face,0,0,Math.PI);
      for(const j of [-2,-1,0,1,2]) {
        stroke(weave,[[j*.069,.492],[j*.069,.824-.022*Math.abs(j)]],.036,.013,m.copper);
      }
      for(const j of seq(4)) stroke(weave,[[-.162,.56+j*.069],[.162,.56+j*.069]],.039,.014,m.linen);
    }
  }
}

function parasol(k: Kit, f: Face, x: number, index: number) {
  const { m,round,quad }=k;
  const c=shift(f,x,-.766);
  const slide=Math.sin(index*2.6)*.071;
  round(c(0,deckTop+1.575),.039,3.154,m.copper,.037,7);
  round(c(0,deckTop+3.18),.063,.107,m.copper,.047,8);
  // Six gathered folds turn slightly as the canvas comes down to the tie.
  const rings=[[1.197,.216],[1.49,.171],[1.727,.091],[1.876,.104],[2.773,.272],[3.051,.146],[3.185,.05]];
  const point=(i:number,j:number)=>{
    const t=tau*i/12+index*.469-j*.049;
    const [y,r]=rings[j],d=(i%2 ? .636 : 1)*r;
    return c(Math.sin(t)*d+slide*Math.max(0,1.712-y),
      deckTop+y+(j===0?.123*Math.cos(t*2):j===4?.046*Math.sin(t):0),Math.cos(t)*d);
  };
  for(const i of seq(12)) {
    for(const j of seq(rings.length-1)) {
      quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),m.linen);
    }
  }
  round(c(0,deckTop+1.754),.108,.073,m.timber,.108,8);
}

function bistro(k: Kit, f: Face, a: number, n: number, pitch: number) {
  const left=a-1.37, right=a+pitch*(n-1)+1.698;
  const boards=new THREE.PlaneGeometry(right-left,5.082);
  const uv=boards.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(right-left),uv.getY(i)*5.082);
  const first=f(0,0), last=f(1,0);
  boards.rotateX(-Math.PI/2).rotateY(-Math.atan2(last[2]-first[2],last[0]-first[0]));
  k.g.add(boards,k.m.deck,f((left+right)/2,deckTop,-2.88));
  for (const i of seq(n)) {
    const x=a+i*pitch;
    table(k,f,x,-1.621-(i%2)*.083,.056*Math.cos(4.381*i));
    if (i%2===0) parasol(k,f,x-.827,i);
  }
}

export function terrace(k: Kit, eastCentre: number) {
  const { plan,sides,m,box,strip,g,finish }=k;
  g.extrude({points:ring(plan,-.194)},30.387,.085,m.roof);
  // Stop both continuous parapet runs short of the recessed corner oculus.
  const run = (d:number,stop:number) => {
    const edge=ring(plan,d), cut=sides[3].f;
    return [planPoint(cut,stop,d),edge[4],...edge.slice(0,4),planPoint(cut,-stop,d)];
  };
  g.extrude({points:[...run(.016,1.298), ...run(-.396,1.298).reverse()]},30.204,.768,m.stone);
  g.extrude({points:[...run(.081,1.282), ...run(-.453,1.282).reverse()]},30.906,.118,m.trim);
  for (const [i,{f,w}] of sides.entries()) {
    if(i===3) {
      const width=(w-2.597)/2;
      box(f,0,30.374,-.285,2.666,.37,.613,m.granite);
      for (const hand of pair) {
        const x=hand*(w-width)/2;
        box(f,x,31.331,-.384,width,.689,.793,m.granite);
        box(f,x,31.716,-.401,width+.065,.164,.86,m.trim);
      }
      for(const j of seq(6)) uplight(k,f,(j-2.5)*1.047,30.214,.258);
      continue;
    }
    if (i===2||i===4) {
      const c=i===4?-16.619:-1.333;
      const v=i===4?27.918:21.483;
      const n=Math.round(v/1.328);
      for (const j of seq(n)) {
        const u=c+(j+.5)*v/n-v/2;
        strip(f,u,31.268,-.186,v/n-.024,.587,m.clear);
        box(f,u-v/(2*n),31.25,-.197,.033,.631,.062,m.iron);
      }
      box(f,c,31.569,-.191,v+.024,.051,.072,m.copper);
    }
  }
  const n=sides[4].f, e=sides[2].f;
  dining(k,n);
  bistro(k,n,-27.802,9,2.487);
  bistro(k,e,-10.871,9,2.463);
  for (const x of [-26.96,-21.96,-16.54,-11.38]) table(k,n,x,-4.443,.064*Math.sin(x));
  for(const x of [-27.828,-16.68,-7.081]) {
    box(n,x,30.766,-.515,1.79,.628,.414,m.roof);
    for(const j of seq(6)) g.add(new THREE.IcosahedronGeometry(.224,0),m.leaves,n(x+(j-2.5)*.27,31.179+.045*Math.sin(j),-.571));
  }
  lantern(k);
  bundFlag(g,finish,e(eastCentre,30.452,-.631),4.822,2.347,.032);
}
