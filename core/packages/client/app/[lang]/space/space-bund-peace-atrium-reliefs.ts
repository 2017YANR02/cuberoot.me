import type { Face, Point } from './space-shanghai-block';
import { type AtriumKit, both, sector } from './space-bund-peace-atrium-kit';

// Four repoussé panels of the pre-war Bund. The street and river compositions
// are taken from the restored lobby, with the smaller figures and boats
// interpreted in shallow relief. There are no photographic textures.
function chasing(k: AtriumKit, f: Face) {
  const {quad,tri,m} = k;
  const silver = m.silver;
  const p = ([x,y]: Point, d: number) => f(x,y,.153+d);
  function block(a: Point,b: Point,c: Point,d: Point,h: number,cols = 0,rows = 0,width = .012) {
    const corners = [a,b,c,d];
    // The little lanterns and tapered gables need a narrower bevel than
    // the base. Keep both vertices of their upper edge after welding.
    width = Math.min(width, .29*Math.abs(c[0]-d[0]), .29*Math.abs(b[0]-a[0]));
    const edge = corners.map((pt,i)=>{
      const other = corners[(i+2)%4];
      const u = other[0]-pt[0], v = other[1]-pt[1];
      return p([pt[0]+Math.sign(u)*Math.min(width,.22*Math.abs(u)),pt[1]+Math.sign(v)*Math.min(width,.22*Math.abs(v))],h);
    });
    const foot = corners.map(pt=>p(pt,h-width*.86));
    for (let j=0; j<4; j++) {
      const n=(j+1)%4;
      quad(silver,foot[j],foot[n],edge[n],edge[j]);
    }
    quad(silver,edge[0],edge[1],edge[2],edge[3],cols||1,rows||1,cols ? -cols-1 : 0);
  }
  const rect = (x: number,y: number,w: number,h: number,d: number,cols=0,rows=0,width=.012) =>
    block([x-w/2,y],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h],d,cols,rows,width);
  function ridge(x: number,y: number,u: number,v: number,r: number,h: number) {
    const a=u-x, b=v-y, t=r/Math.hypot(a,b);
    const head=p([x,y],h), tail=p([u,v],h);
    const at = (px: number, py: number,s: number) => p([px-b*t*s,py+a*t*s],h-r*.77);
    quad(silver,at(x,y,-1),at(u,v,-1),tail,head);
    quad(silver,head,tail,at(u,v,1),at(x,y,1));
  }
  function arc(x: number,y: number,w: number,h: number,z: number,n = 12,angle = Math.PI) {
    const mid=p([x,y],z+.011);
    const point=(i: number) => p([x+Math.cos(angle*i/n)*w,y+Math.sin(angle*i/n)*h],z);
    for(let j=0; j<n; j++) tri(silver,mid,point(j),point(j+1),[.5,.5],[0,0],[1,0]);
  }
  function person(x: number,y: number,s: number,z: number) {
    ridge(x-.043*s,y,x+.006*s,y+.126*s,.017*s,z);
    ridge(x+.054*s,y,x-.009*s,y+.144*s,.014*s,z+.001);
    block([x-.037*s,y+.107*s],[x+.037*s,y+.107*s],[x+.046*s,y+.223*s],
      [x-.035*s,y+.212*s],z+.004,0,0,.018*s);
    arc(x+.005*s,y+.249*s,.029*s,.032*s,z+.001,8,2*Math.PI);
  }
  return {rect,block,ridge,arc,person};
}

function waterfront(k: AtriumKit,f: Face, north: boolean) {
  const {rect,block,ridge,arc,person} = chasing(k,f);
  const {quad,m} = k;
  const horizon=north ? 1.755 : 2.076;
  quad(m.silver,f(-2.61,.536,.156),f(2.61,.536,.156),f(2.61,horizon,.156),f(-2.61,horizon,.156),1,1,0,-2);
  const buildings = north
    ? [[-.4,.51],[.24,.72],[.605,.62],[1.22,.61],[1.80,.82],[2.183,.928],[2.652,.698],
       [3.196,.79],[3.866,.613],[4.26,.857],[4.876,.581],[5.27,.34]]
    : [[-.32,.31],[.37,.503],[.86,.479],[1.189,.55],[1.653,.664],[2.42,.54],
       [2.888,.56],[3.29,.624],[3.644,.532],[4.087,.65],[4.52,.542],[4.83,.631],[5.271,.382]];
  for(let j=1; j<buildings.length; j++) {
    const w = buildings[j][0]-Math.max(0,buildings[j-1][0])-.013;
    const x = buildings[j][0]-w*.5-2.635, h = buildings[j][1];
    const depth=.035+.002*(j%3);
    const cols=Math.max(3,Math.round(w/.058)), rows=Math.max(3,Math.round(h/.093));
    rect(x,horizon,w,h,depth,cols,rows);
    rect(x,horizon+h-.061,w+.016,.036,depth+.01);
    rect(x,horizon+.056,w-.003,.078,depth+.008,Math.max(3,cols-1),1);
    for(const s of both) rect(x+s*(w/2-.025),horizon+.115,.031,h-.156,depth+.012);
    if(j%3===0) rect(x,horizon+h-.017,w*.67,.055,depth+.008,cols-1,1);
    if (j%4===1 && j!==5) {
      rect(x,horizon+h-.01,w*.87,.076,depth+.004,cols-1,1);
      arc(x,horizon+h+.066,w*.342,.053,depth+.006,8);
    }
    if (j%3===1 && w>.32) {
      const y=horizon+.284;
      ridge(x-w*.456,y,x+w*.456,y,.014,depth+.029);
      for(let q=0;q<5;q++) {
        const u=x+w*(q-2)*.182;
        arc(u,y-.089,w*.081,.047,depth+.021,6);
      }
    }
    if(j%4===0) ridge(x+.065,horizon+h,x+.065,horizon+h+.142,.006,.043);
  }
  if (!north) {
    // HSBC drum and cupola, the former Customs clock, colonnade and jetty.
    const x=-.604,y=horizon+.661;
    rect(x,y-.033,.426,.109,.057,7,1);
    rect(x,y+.067,.337,.126,.063,7,1);
    arc(x,y+.191,.169,.175,.059,16);
    for (const s of both) {
      ridge(x+s*.09,y+.174,x+s*.043,y+.333,.012,.077);
      ridge(x+s*.146,y+.187,x+s*.071,y+.332,.009,.074);
      ridge(x+s*.297,horizon+.531,x,horizon+.632,.019,.076);
    }
    rect(x,y+.361,.063,.065,.067,3,1);
    arc(x,y+.425,.037,.023,.071);
    ridge(x,y+.436,x,y+.48,.006,.068);
    for(let j=-3; j<=3;j++) rect(x+.081*j,horizon+.114,.031,.384,.069);
    rect(x,horizon+.496,.618,.032,.074);
    const tower = .454;
    rect(tower,horizon+.475,.273,.218,.049,4,2);
    rect(tower,horizon+.648,.237,.325,.064,3,2);
    rect(tower,horizon+.959,.25,.036,.081);
    rect(tower,horizon+.996,.178,.134,.074,5,1);
    rect(tower,horizon+1.114,.212,.042,.085);
    for(const b of both) ridge(tower+b*.093,horizon+1.16,tower,horizon+1.214,.013,.09);
    ridge(tower,horizon+1.181,tower,horizon+1.27,.007,.084);
    arc(tower,horizon+.838,.083,.083,.085,20,2*Math.PI);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6,u=Math.sin(a),v=Math.cos(a);
      ridge(tower+.064*u,horizon+.838+.064*v,tower+.078*u,horizon+.838+.078*v,.006,.101);
    }
    ridge(tower,horizon+.838,tower+.037,horizon+.876,.007,.104);
    ridge(tower,horizon+.838,tower-.042,horizon+.844,.006,.103);
  } else {
    const top=horizon+.937;
    rect(-.642,top-.19,.344,.226,.058,6,2);
    block([-.818,top+.036],[-.466,top+.036],[-.631,top+.37],[-.653,top+.37],.063);
    ridge(-.642,top+.354,-.642,top+.48,.009,.072);
    for(let i=-2;i<=2;i++) ridge(-.642+.061*i,top+.057,-.642+.006*i,top+.305,.003,.069);
    for(const b of both) {
      rect(-.642+.215*b,top-.342,.143,.213,.047,3,3);
      rect(-.642+.215*b,top-.181,.149,.021,.057);
    }
    ridge(1.379,horizon+.118,2.496,horizon+.118,.013,.081);
    ridge(1.379,horizon-.015,2.496,horizon-.015,.017,.078);
    for(let i=0;i<5;i++) {
      const x=1.403+i*.21;
      ridge(x,horizon-.025,x+.203,horizon+.107,.013,.058);
      ridge(x+.203,horizon-.022,x,horizon+.109,.013,.061);
    }
  }
  // Projecting wharf, mooring piles and small plane trees between the
  // promenade and the façades. The piers are staggered on the two panels.
  const quay=north ? -1.007 : .862;
  const step=north ? -.129 : .129;
  for(let i=0;i<8;i++) {
    const x=quay+step*i;
    ridge(x,horizon-.131,x,horizon+.048,.009,.077+.0003*i);
    if(i>0) ridge(x-step,horizon-.041,x,horizon-.122,.008,.074+.0003*i);
  }
  rect(quay+step*3.5,horizon-.058,.957,.039,.081);
  rect(quay+step*3.5,horizon-.001,.863,.083,.083,11,1);
  for(let j=0;j<16;j++) {
    const x=-2.396+j*.243+.107*Math.sin(j*4.19);
    const y=horizon+.132+.056*Math.sin(j*17.39);
    ridge(x,horizon+.006,x,y,.008,.082);
    ridge(x,y-.067,x+.039,y-.015,.006,.078);
    arc(x,y,.051,.049,.079,8,2*Math.PI);
    arc(x+.037,y-.014,.033,.037,.084,7,2*Math.PI);
    if(j%3===1) arc(x-.04,y-.017,.034,.032,.086,7,2*Math.PI);
  }
  // Stepped river wall, hazy cloudbanks, small steam launches and sampans.
  for(let i=0;i<10;i++) {
    const x=-2.405+.528*i;
    ridge(x-.22,horizon-.018,x+.216,horizon-.017,.016,.059);
    arc(x,3.244+.147*Math.sin(.5+i*1.44),.183+.036*Math.sin(i*2.15),.054,.009);
    if (i%3===0) {
      ridge(x,3.494,x-.067,3.522,.007,.021);
      ridge(x,3.494,x+.052,3.543,.006,.022);
    }
  }
  const boats=north
    ? [[-1.898,1.15,.56],[-.96,1.523,.28],[.298,.846,.573],[1.412,1.235,.464],[2.001,1.561,.207]]
    : [[-1.998,1.564,.437],[-1.573,.903,.613],[-1.241,1.289,.35],[.111,1.687,.382],[.52,.987,.233],[1.56,1.35,.327],[1.913,.977,.403]];
  boats.forEach(([x,y,w],i)=>{
    const d=.047+.002*i;
    block([x-.73*w,y],[x+.58*w,y-.005],[x+w,y+.218*w],[x-w,y+.148*w],d);
    ridge(x-.93*w,y+.148*w,x+.984*w,y+.218*w,.013,d+.013);
    if(i%3===0) {
      rect(x,y+.164*w,w*1.19,.083,d+.004,7,1);
      ridge(x-.12*w,y+.376*w,x-.18*w,y+.539*w,.019,d+.017);
      ridge(x-.353*w,y+.091*w,x-.601*w,y+.762*w,.005,d+.011);
      ridge(x-.601*w,y+.762*w,x-.034*w,y+.353*w,.004,d+.014);
      ridge(x+.434*w,y+.195*w,x+.432*w,y+.601*w,.005,d+.012);
      arc(x-.297*w,y+.589*w,.069,.024,d+.004,8,2*Math.PI);
    } else if(i%3===1) {
      rect(x-.211*w,y+.184*w,w*.813,.077,d+.001,4,1);
      person(x+.424*w,y+.192*w,w*.975,d+.024);
    } else {
      ridge(x,y+.173*w,x,y+1.34*w,.008,d+.018);
      block([x+.011,y+.271*w],[x+.46*w,y+.359*w],[x+.081*w,y+1.199*w],[x+.016,y+1.26*w],d+.006);
      for(let j=0;j<5;j++) {
        const rise=.292+.174*j;
        ridge(x+.013,y+w*rise,x+(.476-.082*j)*w,y+w*(rise+.058),.004,d+.012);
      }
    }
    for(let j=0;j<5;j++) {
      const offset=Math.sin(j*2.35)*.175;
      const span=(.91-.153*j)*w;
      ridge(x+offset*w-span,y-.021*j-.018,x+offset*w+span,y-.024*j-.017,.006,d-.027);
    }
  });
  for(let i=0; i<71; i++) {
    const x=-2.397+(i*.748%4.77), y=.586+(.3153*i%(horizon-.614));
    const w=.079+.079*Math.sin(i*.402);
    ridge(x-.015-w,y,x+.024+w,y+.013*Math.cos(.4*i),.01,.017);
  }
}

function avenue(k: AtriumKit,f: Face, river: boolean) {
  const {rect,block,ridge,arc,person} = chasing(k,f);
  const focus = river ? -.456 : .406;
  const groundLine = 1.335;
  // Perspective-scaled courses. Vertical pilasters stay upright at the
  // vanishing point on either side of the tramway.
  for(const s of both) {
    const fractions=[.069,.125,.208,.326,.47,.694,1];
    const at=(u: number,h: number): Point => [focus+(2.612*s-focus)*u,groundLine+h*u];
    for(let i=0;i<6;i++) {
      const a=fractions[i],b=fractions[i+1],near=s===1 ? a : b,far=s===1 ? b : a;
      const high = Math.min(2.413/b,[5.278,3.759,6.477,3.512,3.279,2.68][i]*(s===-1?.967:1));
      const low=-.335, depth=.026+i*.009;
      block(at(near,low),at(far,low),at(far,high),at(near,high),depth,
        5+(i%3),Math.max(3,Math.round(high/.441)));
      for (const offset of [.305,.872,high-.125,high]) {
        const [x,y]=at(near,offset),[u,v]=at(far,offset);
        ridge(x,y,u,v,.013*b+.007,depth+.014);
      }
      for(let j=0;j<=3;j++) {
        const offset=a+.005+(b-a-.01)*j/3;
        const [x,y]=at(offset,low),[,h]=at(offset,high-.138);
        ridge(x,y,x,h,.009+.018*b,depth+.017);
      }
      if(i===2 || i===4 && river) {
        const [x,y]=at((a+b)*.5,high);
        const w=(b-a)*.977;
        rect(x,y,w*1.37,.092,depth+.016,4,1);
        if (river && s===1) arc(x,y+.081,w*.704,.176,depth+.007);
        else {
          block([x-w*.633,y+.089],[x+w*.633,y+.089],[x+.012,y+.424],[x-.012,y+.424],depth+.017);
          ridge(x,y+.405,x,y+.519,.004,depth+.024);
        }
      }
    }
    for(const r of [.134,.214,.502]) ridge(focus+s*.059,1.331,focus+s*4.078*r,.553,.009,.016+r*.027);
    for(let i=0;i<3;i++) {
      const x = focus+s*(.647+i*.686), y=groundLine-.139*i;
      const h = .569+.381*i;
      ridge(x,y,x,y+h,.016,.088);
      ridge(x,y+h,x-s*.178,y+h+.034,.009,.084);
      arc(x-s*.178,y+h+.034,.037,.056,.079,9,2*Math.PI);
      person(x+s*.17,y-.076,.846+.324*i,.094);
    }
  }
  const x = river ? .366:-.139;
  if (river) {
    block([x-.548,.856],[x+.559,.856],[x+.47,1.383],[x-.439,1.383],.098,5,2);
    rect(x,1.381,.956,.035,.116);
    for(const side of both) arc(x+side*.367,.858,.084,.084,.097,12,2*Math.PI);
    ridge(x-.142,1.402,x-.272,1.647,.014,.103);
    ridge(x-.272,1.647,x+.302,1.647,.014,.103);
  } else {
    // A two-wheeled rickshaw and a passenger, in front of the old Cathay.
    for(const s of both) {
      arc(x+s*.157,.927,.11,.151,.072,14,2*Math.PI);
      ridge(x+s*.211,1.095,x-.11+s*.14,.825,.014,.098);
    }
    rect(x,.983,.251,.13,.092);
    arc(x,1.341,.223,.063,.098);
    person(x-.029,1.058,.974,.102);
    person(x-.176,.743,1.144,.111);
  }
}

export function impressionsOfTheBund(k: AtriumKit) {
  const {m,box,stripe,light,g} = k;
  for(const i of [1,3,5,7]) {
    const f=sector(i);
    box(f,m.iron,0,2.201,.071,5.773,3.575,.149);
    stripe(f,m.silver,0,2.193,.153,5.271,3.381);
    for (const s of both) {
      const x=s*2.725;
      stripe(f,m.moulding,x,2.163,.158,.185,3.39,19,4,true);
      box(f,m.bronze,x-s*.095,2.19,.176,.039,3.418,.069);
    }
    stripe(f,m.moulding,0,3.971,.157,5.666,.191,32,4);
    box(f,m.bronze,0,3.855,.173,5.364,.044,.056);
    box(f,m.plaster,0,4.049,.207,5.706,.047,.125);
    box(f,m.wick,0,4.028,.183,5.416,.016,.023);
    for (let j=-3;j<=3;j++) light(f(j*.711,4,.233),.173);
    if (i===1||i===7) waterfront(k,f,i===1);
    else avenue(k,f,i===5);
    if (i===7||i===3) {
      for (const s of both) {
        const x=s*2.12;
        for(const side of both) {
          g.beam(f(x+side*.257,.045,.624),f(x+side*.132,1.497,.424),.029,m.iron);
          g.beam(f(x+side*.207,.045,.307),f(x+side*.141,1.339,.453),.026,m.iron);
        }
        box(f,m.iron,x,1.004,.514,.569,.836,.046);
        box(f,m.plaster,x,1.005,.542,.516,.795,.013);
        stripe(f,m.gallery,x,1.031,.553,.41,.617,1,i===7?2:0);
        box(f,m.iron,x,1.454,.513,.098,.062,.205);
        box(f,m.opal,x,1.422,.584,.071,.019,.054);
        light(f(x,1.358,.627),.077);
      }
    }
  }
}
