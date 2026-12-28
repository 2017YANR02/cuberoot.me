import { localFace, type Face } from './space-shanghai-block';
import { type AtriumKit, type Mat, both, ground, room, turn } from './space-bund-peace-atrium-kit';

// Finished stone edges are coplanar. The many narrow inlays read separately
// even at the end of the sixty-metre sightline from the east door.
export function pavement(k: AtriumKit,f: Face,a: number,b: number,half: number) {
  const {m,quad} = k;
  const line = (x: number,u: number,z: number,v: number,mat: Mat) =>
    quad(mat,f(x,ground,v),f(u,ground,v),f(u,ground,z),f(x,ground,z));
  const edge = half-.697;
  const widths: [number,Mat][] = [[.057,m.border],[.113,m.floor],[.033,m.border],[.085,m.jasper],[.409,m.floor]];
  for (const s of both) {
    let start = edge;
    for (const [w,mat] of widths) {
      const lo = s<0 ? -start-w : start;
      line(a,b,lo,lo+w,mat);
      start+=w;
    }
  }
  const n=Math.ceil((b-a)/1.129);
  for (let i=0;i<n;i++) for (let j=0;j<5;j++) {
    line(a+(b-a)*i/n,a+(b-a)*(i+1)/n,edge*(j*.4-1),edge*((j+1)*.4-1),m.floor);
  }
}

export function sconce(k: AtriumKit,f: Face,x: number,y: number,z: number) {
  const {m,box,g,light} = k;
  box(f,m.iron,x,y,z+.028,.206,.861,.059);
  box(f,m.opal,x,y,z+.104,.152,.675,.136);
  for(const s of both) {
    box(f,m.iron,x+s*.087,y,z+.154,.024,.747,.058);
    box(f,m.bronze,x,y+s*.36,z+.087,.222,.052,.196);
    g.beam(f(x+s*.082,y-.389,z+.164),f(x,y-.528,z+.084),.034,m.iron);
    for(const d of both) {
      g.beam(f(x+d*.076,y+s*.299,z+.178),f(x-d*.076,y+s*.124,z+.178),.013,m.bronze);
    }
  }
  light(f(x,y,z+.217),.227);
}

// The bronze fretwork and transom seal the unmodelled rooms beyond the lobby.
function grille(k: AtriumKit,f: Face,w: number,closed: boolean) {
  const {m,box,stripe,light} = k;
  for(const s of both) {
    box(f,m.iron,s*(w*.5-.17),1.863,.157,.312,3.643,.259);
    stripe(f,m.moulding,s*(w*.5-.17),1.891,.294,.263,3.475,13,6,true);
    box(f,m.bronze,s*w*.5,1.909,.114,.089,3.742,.254);
    if(closed) {
      box(f,m.walnut,s*w*.183,1.628,.069,w*.36,3.174,.119);
      box(f,m.grey,s*w*.185,1.733,.136,w*.281,2.577,.022);
      stripe(f,m.goldGlass,s*w*.185,2.24,.158,w*.243,1.454);
      stripe(f,m.moulding,s*w*.185,.931,.164,w*.196,.735,3,6);
      for(const side of both) {
        box(f,m.iron,s*w*(.185+side*.064),2.24,.174,.021,1.463,.042);
        box(f,m.bronze,s*w*.185,2.24+side*.571,.182,w*.259,.036,.059);
      }
      box(f,m.brass,s*.115,1.077,.231,.048,.52,.066);
    }
  }
  box(f,m.iron,0,3.484,.143,w,.511,.277);
  stripe(f,m.moulding,0,3.478,.292,w-.099,.401,10,6);
  box(f,m.brass,0,3.231,.224,w+.075,.04,.117);
  light(f(0,3.302,.341),.224);
}

function elevator(k: AtriumKit, f: Face, x: number) {
  const { m, box, stripe, g, light } = k;
  box(f,m.nero,x,1.532,.073,1.918,3.017,.156);
  for (const s of both) {
    const u=x+s*.386;
    box(f,m.bronze,u,1.408,.173,.758,2.73,.106);
    stripe(f,m.moulding,u,2.449,.234,.601,.236,4,6);
    box(f,m.brass,u,2.627,.229,.67,.016,.032);
    for(const d of both) {
      box(f,m.brass,u+d*.292,1.31,.241,.023,1.924,.028);
      g.beam(f(u+d*.278,2.189,.248),f(u,1.84,.248),.019,m.brass);
      g.beam(f(u+d*.278,.362,.248),f(u,.669,.248),.018,m.brass);
    }
    box(f,m.brass,x+s*.842,1.478,.16,.093,2.876,.211);
    box(f,m.plaster,x+s*.971,1.638,.158,.1,3.206,.287);
  }
  box(f,m.brass,x,2.858,.172,1.83,.103,.221);
  box(f,m.plaster,x,3.121,.123,2.072,.377,.267);
  box(f,m.iron,x,3.131,.264,.47,.187,.026);
  box(f,m.opal,x,3.138,.281,.078,.107,.021);
  box(f,m.bronze,x+1.108,1.331,.085,.125,.48,.174);
  for(const y of [1.257,1.404]) box(f,m.opal,x+1.108,y,.181,.039,.031,.022);
  light(f(x,3.017,.382),.121);
}

function framedPrint(k: AtriumKit,f: Face,x: number,y: number,w: number,h: number,variant: number) {
  const {m,box,stripe} = k;
  box(f,m.walnut,x,y,.044,w,h,.07);
  box(f,m.brass,x,y,.079,w-.052,h-.052,.027);
  box(f,m.plaster,x,y,.094,w-.084,h-.084,.017);
  stripe(f,m.gallery,x,y+.019,.109,w-.212,h-.233,1,variant*2);
}

function display(k: AtriumKit,f: Face,idx: number,w: number) {
  const {m,box,stripe,drum,g} = k;
  const width = w-.937;
  box(f,m.grey,0,1.936,.027,width,2.797,.062);
  box(f,m.stone,0,1.935,.061,width-.112,2.709,.051);
  if (idx%3===2) {
    box(f,m.nero,0,.398,.254,width-.363,.622,.49);
    box(f,m.walnut,0,1.201,.285,width-.137,1.101,.584);
    box(f,m.nero,0,1.781,.294,width-.057,.094,.653);
    for(const s of both) {
      framedPrint(k,f,s*.85,2.486,1.43,1.189,idx+(s+1));
      box(f,m.bronze,s*(width/2-.243),1.211,.587,.075,.886,.041);
      for(const d of both) box(f,m.brass,s*.917,1.19+d*.377,.599,1.466,.015,.016);
      box(f,m.brass,s*.087,1.257,.621,.026,.283,.113);
      stripe(f,m.moulding,s*(width/2-.884),.433,.504,.873,.251,6,4);
    }
    return;
  }
  if (idx===1 || idx===6) {
    // A horizontal sequence of smaller archive prints breaks up the run of
    // larger one-sheet frames on the approach to the bifurcated stair.
    for(let i=-2; i<=2; i++) {
      framedPrint(k,f,i*.804,2.231,.695,.965,i+idx+2);
      framedPrint(k,f,i*.804,1.394,.695,.568,i+idx+7);
    }
    box(f,m.bronze,0,2.907,.114,width-.386,.064,.177);
    box(f,m.opal,0,2.867,.136,width-.463,.024,.107);
    k.light(f(0,2.779,.318),.282);
    return;
  }
  for(let j=-1;j<=1;j++) {
    framedPrint(k,f,j*1.132,2.093,.891,1.283,idx*5+j+1);
    box(f,m.bronze,j*1.132,1.308,.113,.496,.109,.032);
    stripe(f,m.moulding,j*1.132,1.308,.134,.41,.064,7,10);
  }
  if (idx===0 || idx===4) {
    box(f,m.nero,0,.956,.297,3.847,.072,.613);
    for (const side of both) {
      const x=side*1.628;
      g.beam(f(x,.919,.476),f(x-side*.308,.096,.356),.057,m.bronze);
      g.beam(f(x-.321*side,.914,.441),f(x,.048,.423),.036,m.bronze);
      drum(m.brass,f(x,.997,.329),.097,.059,.089,10);
      drum(m.bronze,f(x,1.093,.329),.051,.169,.093,10);
      drum(m.brass,f(x,1.211,.329),.102,.081,.048,10);
    }
  }
}

function panelledBay(k: AtriumKit,f: Face,w: number,kind: number) {
  const {m,box,plane} = k;
  // Leave the opening, the threshold and a metre of architrave either side
  // clear for the separately authored jazz bar. Wall thickness is .23 m.
  if (kind===-1) {
    for (const s of both) box(f,m.stone,s*(w/4+.6),2.438,-.115,w/2-1.2,4.846,.23);
    box(f,m.stone,0,3.9975,-.115,2.4,1.705,.23);
    for(const s of both) box(f,m.nero,s*(w/4+.68),.237,.027,w/2-1.36,.393,.087);
    return;
  }
  plane(f,m.stone,0,2.428,0,w,4.836,.872);
  box(f,m.nero,0,.24,.036,w,.391,.089);
  box(f,m.grey,0,3.845,.041,w,.116,.091);
  for(const s of both) {
    box(f,m.grey,s*(w/2-.281),2.092,.053,.065,3.382,.122);
    box(f,m.bronze,s*(w/2-.362),2.092,.042,.023,3.38,.104);
  }
  if(kind===-2) {
    elevator(k,f,-1.236);
    elevator(k,f,1.236);
  } else if(kind===-3) grille(k,f,3.236,true);
  else if(kind===-4) {
    for(const s of both) {
      box(f,m.grey,s*1.076,2.097,.02,1.986,3.052,.077);
      box(f,m.plaster,s*1.076,2.097,.061,1.817,2.899,.054);
      framedPrint(k,f,s*1.076,2.167,1.351,1.886,s+2);
    }
  } else display(k,f,kind,w);
}

function corridor(k: AtriumKit,f: Face,ends: number[],left: number[],right: number[]) {
  const {m,box,stripe,plane,pendant} = k;
  const mid=(ends[0]+ends.at(-1)!)/2, span=ends.at(-1)!-ends[0];
  pavement(k,f,ends[0],ends.at(-1)!,3.2);
  box(f,m.plaster,mid,4.885,0,span,.17,6.86);
  for(const s of both) {
    box(f,m.grey,mid,4.531,s*3.133,span,.328,.15);
    box(f,m.plaster,mid,4.685,s*3.006,span,.214,.204);
    box(f,m.brass,mid,4.769,s*2.856,span,.068,.098);
    box(f,m.plaster,mid,4.664,s*1.144,span,.282,.209);
    box(f,m.brass,mid,4.754,s*.977,span,.105,.076);
    const frieze: Face = (u,y,z=0) => f(mid-s*u,y,s*(3.2-z));
    stripe(frieze,m.moulding,0,4.508,.148,span,.17,Math.round(span/.49),10);
  }
  const lampIndices = ends.length>6 ? [0,3,6] : [0];
  for(let j=0; j<ends.length-1; j++) {
    const a=ends[j], b=ends[j+1], x=(a+b)/2, w=b-a;
    box(f,m.plaster,a+.089,4.661,0,.178,.314,6.35);
    box(f,m.rose,a+.18,4.698,0,.038,.184,6.214);
    for(const s of both) {
      const side: Face=(u,y,z=0) => f(x-s*u,y,s*(3.2-z));
      panelledBay(k,side,w,s<0 ? left[j] : right[j]);
      if (j===0) continue;
      const pier: Face=(u,y,z=0)=>f(a-s*u,y,s*(3.2-z));
      box(pier,m.grey,0,2.406,.074,.751,4.723,.177);
      box(pier,m.stone,0,2.383,.169,.564,4.68,.199);
      box(pier,m.nero,0,.263,.16,.667,.439,.315);
      box(pier,m.nero,0,4.288,.153,.735,.113,.324);
      box(pier,m.plaster,0,4.411,.192,.767,.134,.391);
      sconce(k,pier,0,2.348,.287);
    }
    if (lampIndices.includes(j)) pendant(...f(x,4.811,0),.772,1.417);
    else {
      box(f,m.rose,x,4.764,0,.538,.074,.534);
      box(f,m.opal,x,4.729,0,.371,.04,.364);
      k.light(f(x,4.617,0),.473);
    }
  }
  // A pair of stone returns closes the slightly wider hall above its portal.
  const back: Face = (u,y,z=0) => f(8+z,y,-u);
  plane(back,m.plaster,0,4.456,0,6.422,.789);
  for(const s of both) {
    box(back,m.stone,3.037*s,2.232,.078,.33,4.444,.178);
    box(back,m.nero,3.037*s,.269,.151,.357,.453,.114);
    stripe(back,m.moulding,3.037*s,2.339,.168,.163,3.648,17,2,true);
  }
}

function lockedPortal(k: AtriumKit, f: Face, distance: number) {
  const {m,box,plane}=k;
  const face: Face=(u,y,z=0)=>f(distance-z,y,u);
  plane(face,m.stone,0,2.455,0,6.416,4.874);
  box(face,m.nero,0,.222,.044,6.401,.361,.098);
  grille(k,face,3.629,true);
  for(const s of both) {
    box(face,m.grey,s*2.416,2.46,.054,.841,4.848,.125);
    box(face,m.stone,s*2.416,2.39,.111,.663,4.687,.13);
    sconce(k,face,2.413*s,2.195,.192);
  }
}

export const eastStairs = 55.62;
export function galleries(k: AtriumKit) {
  const west = localFace(0,0,Math.PI);
  const north = localFace(0,0,-2*turn);
  corridor(k,west,[8,14.71,21.32,27.92],[-4,-2,2],[0,-2,-3]);
  lockedPortal(k,west,27.92);
  corridor(k,north,[8,14.38],[-4],[4]);
  lockedPortal(k,north,14.38);
  corridor(k,room,[8,14.39,20.81,26.53,32.39,38.2,44.01,49.82,eastStairs],
    [0,-1,2,-3,3,4,5,6],[-2,-4,0,-3,4,5,1,7]);
}
