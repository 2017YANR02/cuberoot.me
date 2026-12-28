import { front, length, planPoint, roundedPlan, wall, type Face, type Plan } from './space-shanghai-block';
import { guestFloor, level, orient, pair, radius, rectPlan, seq, type Hotel, type Mat } from './space-shanghai-bund-hyatt-kit';
import type { Wing } from './space-shanghai-bund-hyatt-towers';

// Furnish the two round ends in a frame normal to the chord of their
// windows. All furniture, glazing and ceilings use the actual floor datum.
export function roundEnd(s: Hotel, w: Wing, storey: number) {
  const { m,cap,box }=s;
  const base=level(storey), f=orient(w.tip,0,0,0,base), suite=!w.west;
  const back=suite ? 8.47 : 14.537, half=suite ? 4.163 : 3.471;
  const end: Plan=[...w.arc];
  for (const side of pair) {
    const sign=side*w.side;
    const a=planPoint(f,sign*radius,0), b=planPoint(f,sign*half,-.792);
    const lengthToWall=length(a,b);
    const face=front(b,a);
    box(face,0,base+1.605,0,lengthToWall+.062,3.219,.137,m.oak);
    const sidewall=orient(f,sign*half,-(back+.792)/2,sign*Math.PI/2);
    box(sidewall,0,1.627,0,back-.652,3.279,.129,suite?m.ivory:m.wood);
    if (suite) {
      box(sidewall,0,.063,.061,back-.712,.117,.041,m.bronze);
      box(sidewall,0,2.981,.125,back-.736,.218,.169,m.ivory);
      box(sidewall,0,2.843,.118,back-.729,.039,.082,m.opal);
    }
    for (const j of seq(6)) {
      const u=sign*(radius-.274-j*.094);
      box(f,u,1.554,-.119-j*.046,.102,3.125,.123+.096*Math.cos(3.14*j),suite?m.linen:m.wood);
    }
  }
  for(const sign of [w.side,-w.side]) {
    const edge=[planPoint(f,sign*half,-.792),planPoint(f,sign*half,-back)];
    end.push(...(sign===w.side ? edge : edge.reverse()));
  }
  if (suite) {
    // Keep the perimeter of the carpet on the exact window chord.
    // The denser central patch receives soft contact from the furniture.
    cap(end,base,m.wool,[rectPlan(f,0,-.576,8.09,7.688)]);
    for (const i of seq(32)) for (const j of seq(31)) {
      s.over(f,(i-15.5)*8.09/32,0,-.576+(j-15)*7.688/31,8.09/32,7.688/31,m.wool);
    }
    cap(end,base+3.134,m.ivory,[],true);
    for (let i=1;i<w.arc.length;i++) {
      const a=w.arc[i-1],b=w.arc[i],d=length(a,b),panel=front(a,b);
      s.ledge(panel,0,base+3.047,.129,d+.015,.186,.301,m.ivory);
      s.ledge(panel,0,base+2.945,.229,d-.049,.042,.047,m.opal);
      box(panel,0,base+.057,.031,d+.013,.111,.082,m.bronze);
      if (i%3===0) s.lamp(panel(0,base+2.752,.425),.126);
    }
  } else cap(end,base,m.deck);
  vestibule(s,f,back,half,suite);
  if (suite) for(const side of pair) {
    for(const j of seq(4)) {
      const z=-.471-j*2.273, x=side*(half-.612);
      s.drum(f,x,3.108,z,.085,.05,m.gold);
      s.drum(f,x,3.077,z,.069,.021,m.opal);
      s.lamp(f(x,2.829,z),.268);
    }
  }
  return f;
}

// A real opening and a separate lift landing let a visitor enter either
// space from its corridor, without crossing a curtain wall or solid door.
function vestibule(s: Hotel, f: Face, back: number, half: number, suite: boolean) {
  const { m,box,drum,over,face }=s;
  const centre=suite ? -2.305 : -1.519, v=orient(f,centre,-back);
  const width=suite ? 1.286 : 1.812, height=suite ? 2.42 : 2.649;
  const span=suite ? 3.165 : 3.566, depth=suite ? 3.098 : 3.278;
  const outer=depth+.059;
  for(const d of pair) {
    const a=d*width/2,b=d*half-centre;
    box(v,(a+b)/2,1.603,0,Math.abs(a-b),3.25,.135,m.oak);
    box(v,a,1.263,0,.083,2.546,.183,m.bronze);
    box(v,d*span/2,1.519,-depth/2,.123,3.137,depth,m.wood);
    box(v,d*(span/2-.066),.137,-depth/2,.044,.251,depth,m.bronze);
    const light=orient(v,d*(span/2-.082),-depth*.576,d*Math.PI/2);
    box(light,0,1.709,0,.256,.577,.089,m.bronze);
    box(light,0,1.714,.062,.089,.479,.069,m.opal);
    s.lamp(light(0,1.697,.319),.308);
    if (!suite || d<0) {
      const leaf=orient(v,a,0,d*1.483);
      const w=width*(suite?1:.5);
      box(leaf,-d*w/2,height/2,0,w,height,.083,m.wood);
      for(const side of pair) {
        box(leaf,-d*(w-.154),1.155,side*.077,.091,.414,.052,m.gold);
        box(leaf,-d*(w-.093),1.116,side*.129,.207,.031,.042,m.bronze);
      }
    }
    const lift=orient(v,d*.405,-depth);
    box(lift,0,1.212,.024,.793,2.409,.094,m.bronze);
    face(lift,0,.116,2.303,.739,.079,m.gold);
    for(const i of seq(3)) face(lift,d*(.29-i*.038),.131,2.283,.013,.085,m.bronze);
  }
  box(v,0,(height+3.205)/2,.003,width,3.205-height,.149,m.oak);
  box(v,0,height,.016,width+.074,.086,.168,m.bronze);
  box(v,0,1.571,-outer,span,3.223,.111,m.oak);
  box(v,0,2.546,-depth+.063,.564,.119,.084,m.iron);
  box(v,0,2.547,-depth+.111,.264,.028,.017,m.glow);
  box(v,1.049,1.161,-depth+.038,.144,.453,.059,m.gold);
  for(const y of [1.086,1.228]) box(v,1.05,y,-depth+.088,.058,.057,.04,m.iron);
  for(const j of seq(6)) over(v,0,0,-(j+.5)*depth/6,span,depth/6,suite?m.wool:m.deck);
  over(v,0,3.036,-depth/2,span,-depth,m.ivory);
  for(const d of pair) {
    drum(v,d*.826,3.014,-1.492,.088,.057,m.opal);
    s.lamp(v(d*.826,2.748,-1.492),.219);
  }
}

// A low wraparound back with curved timber returns. The seat and the
// shell use different materials, as on the club chairs by the glass.
export function chair(s: Hotel, f: Face, cover: Mat, wicker=false) {
  const { m,quad,drum }=s;
  drum(f,0,.108,0,.275,.218,m.wood,.295,10);
  drum(f,0,.284,.044,.346,.167,cover,.366,18);
  drum(f,0,.395,.044,.366,.056,cover,.339,18);
  const point=(i:number,r:number,h:number) => f(r*Math.sin(i*.359),h,-r*Math.cos(i*.359));
  for (let i=-5;i<5;i++) {
    const h=(k:number)=>.824-.131*Math.abs(k/5)**3;
    const a=point(i,.449,h(i)),b=point(i+1,.449,h(i+1));
    const c=point(i,.351,h(i)),d=point(i+1,.351,h(i+1));
    const shell=wicker?m.oak:cover;
    quad(shell,point(i,.449,.169),a,b,point(i+1,.449,.169));
    quad(cover,point(i,.351,.249),point(i+1,.351,.249),d,c);
    quad(shell,a,c,d,b);
    if (wicker) {
      const strip=(k:number,top:boolean)=>point(k,.456,top?h(k)-.023:.194);
      quad(m.linen,strip(i,false),strip(i,true),strip(i+.193,true),strip(i+.193,false));
    }
  }
  for (const side of pair) {
    const i=side*5;
    const a=side>0?.351:.449,b=.8-a;
    quad(cover,point(i,a,.17),point(i,b,.17),point(i,b,.693),point(i,a,.693));
  }
}

function kingBed(s: Hotel, f: Face) {
  const {m,box,soft,drum,face,g}=s;
  const bed=orient(f,4.064,-2.317,Math.PI/2);
  box(bed,0,1.565,0,4.086,3.117,.145,m.oak);
  box(bed,0,1.667,.096,3.88,2.329,.071,m.linen);
  soft(bed,0,.728,.156,3.711,1.216,.202,.093,m.wood);
  box(bed,0,1.364,.156,3.583,.036,.039,m.opal);
  box(bed,0,.066,1.391,1.911,.135,2.204,m.wood);
  soft(bed,0,.208,1.404,2.055,.327,2.316,.107,m.wood);
  soft(bed,0,.449,1.358,2.051,.286,2.197,.102,m.linen);
  soft(bed,0,.598,1.616,2.119,.266,1.853,.129,m.ivory);
  soft(bed,0,.722,.888,2.076,.15,.357,.07,m.ivory,-.068);
  for(const sign of pair) {
    // Rolled edge of the duvet and two banks of separate pillows.
    soft(bed,sign*1.007,.501,1.604,.154,.357,1.766,.071,m.ivory);
    soft(bed,sign*.488,.817,.491,.944,.184,.568,.089,m.linen,-.547);
    soft(bed,sign*.496,.843,.668,.894,.179,.496,.088,m.ivory,-.287);
    const x=sign*1.472;
    drum(bed,x,.279,.516,.299,.561,m.wood,.299,20);
    drum(bed,x,.493,.516,.308,.055,m.gold,.308,20);
    drum(bed,x,.579,.516,.339,.051,m.charcoal,.339,20);
    drum(bed,x,.792,.496,.094,.386,m.bronze,.068);
    drum(bed,x,1.074,.496,.205,.342,m.opal,.191,18);
    for(const y of [.906,1.244]) drum(bed,x,y,.496,y>1?.193:.207,.014,m.gold,y>1?.193:.207,18);
    s.lamp(bed(x,1.097,.549),.473);
    s.lamp(bed(sign*.664,1.569,.33),.223);
    box(bed,x,.929,.259,.321,.154,.037,m.iron);
    for(const j of [-1,0,1]) face(bed,x+j*.078,.897,.961,.041,.28,m.gold);
  }
  for(const i of seq(3)) {
    s.lamp(bed((i-1)*.956,.383,2.882),.079);
    s.lamp(bed((i-1)*.956,1.561,.491),.069);
  }
  const art=orient(bed,.142,.159);
  box(art,0,2.114,0,1.507,1.063,.058,m.gold);
  face(art,0,1.623,2.604,1.428,.038,m.ivory);
  for (const line of seq(3)) {
    const t=(i:number)=>i*.349;
    const p=(i:number)=>art((.551-line*.081)*Math.cos(t(i)+line*.35),2.114+.328*Math.sin(t(i))-.063*line,.055+line*.014);
    for(const i of seq(18)) g.beam(p(i),p(i+1),.021,line===1?m.gold:m.bronze);
  }
}

// Preserve a walkable passage on either side of the television pier.
// The two window bays are joined inside the actual curved tower skin.
function lounge(s: Hotel,f: Face) {
  const {m,soft,box,drum,oval,face}=s;
  const screen=orient(f,-.92,-.741,-Math.PI/2);
  box(screen,0,1.565,0,1.987,3.157,.531,m.oak);
  box(screen,0,1.425,.301,1.553,.911,.097,m.iron);
  face(screen,0,1.032,1.818,1.422,.358,m.charcoal);
  box(screen,0,.461,.354,1.823,.082,.489,m.wood);
  const sofa=orient(f,3.486,1.401,1.827);
  box(sofa,0,.081,0,2.283,.163,.794,m.wood);
  soft(sofa,0,.257,0,2.527,.468,.976,.178,m.ivory);
  soft(sofa,0,.598,-.373,2.532,.83,.349,.149,m.ivory);
  for(const sign of pair) {
    soft(sofa,sign*.587,.462,.106,1.146,.158,.741,.071,m.linen);
    soft(sofa,sign*.567,.764,-.144,1.047,.471,.204,.092,m.rose,.094);
    soft(sofa,sign*1.176,.511,.097,.241,.687,.857,.109,m.ivory);
  }
  drum(sofa,0,.24,1.119,.191,.484,m.bronze,.099);
  drum(sofa,0,.504,1.119,.414,.057,m.charcoal,.414,20);
  drum(sofa,.066,.614,1.077,.061,.19,m.gold,.075);
  for(const i of seq(6)) oval(sofa,.039+.083*Math.cos(i),.744+.089*Math.cos(i*3),1.088+.06*Math.sin(i),.086,.095,.081,i%2?m.leaf:m.sage);
  const tea=orient(f,-2.046,2.216,-.616);
  drum(tea,0,.349,0,.191,.704,m.wood,.112);
  drum(tea,0,.708,0,.553,.062,m.charcoal,.553,24);
  drum(tea,0,.789,0,.134,.101,m.ivory,.231,12);
  for(const i of seq(5)) oval(tea,.134*Math.cos(i*1.26),.865,.112*Math.sin(i*1.26),.078,.077,.071,i%2?m.crimson:m.glow,1);
  for(const sign of pair) {
    chair(s,orient(tea,sign*1.097,0,sign*Math.PI/2),m.ivory);
    const cup=orient(tea,sign*.337,sign*.058,sign*.264);
    drum(cup,0,.746,0,.091,.014,m.ivory,.091,14);
    drum(cup,0,.793,0,.037,.081,m.ivory,.053,12,true);
    drum(cup,0,.822,0,.048,.007,m.wood,.048,12);
    box(cup,sign*.069,.79,0,.013,.043,.012,m.gold);
    for(const y of [.771,.809]) box(cup,sign*.055,y,0,.041,.013,.013,m.gold);
  }
}

function vessel(s: Hotel, f: Face, x: number, z: number, y: number, top: number, rim: number) {
  const { g,m,cap,drum }=s;
  const base=f(0,0)[1], n=x>1 ? 36 : 24;
  const outer=roundedPlan(f,x,z,3.6,n), foot=roundedPlan(f,x*.914,z*.82,3.8,n);
  const inner=roundedPlan(f,x-rim,z-rim,3.49,n), bottom=roundedPlan(f,x*.74,z*.624,3.226,n);
  const basin=base+y+.224*(top-y);
  wall(g,foot,base+y,base+top,m.ivory,outer);
  cap(outer,base+top,m.ivory,[inner]);
  cap(bottom,basin,m.ivory);
  wall(g,bottom.reverse(),basin,base+top,m.ivory,inner.reverse());
  drum(f,0,basin-base+.006,0,x>1?.056:.033,.011,m.pale);
}

function bath(s: Hotel, f: Face) {
  const { m,over,box,drum,soft }=s;
  for(const i of seq(18)) for(const j of seq(9)) {
    over(f,(i-8.5)*8.225/18,.016,-6.457+(j-4)*3.891/9,8.225/18,3.891/9,m.marble);
  }
  const wall=orient(f,0,-4.592);
  box(wall,1.23,1.537,0,5.719,3.147,.067,m.clear);
  box(wall,-3.601,1.537,0,1.048,3.147,.109,m.oak);
  for(const x of [-3.103,-1.574,.662,2.238]) box(wall,x,1.557,0,.081,3.121,.147,m.gold);
  for(const y of [.133,2.759])box(wall,1.237,y,.04,5.692,.089,.133,m.bronze);
  box(wall,0,2.901,0,8.306,.467,.196,m.oak);
  const tub=orient(f,.569,-5.791);
  vessel(s,tub,1.037,.529,.015,.588,.087);
  const rail=orient(f,.126,-6.527);
  box(rail,0,.569,0,.969,.042,.047,m.gold);
  for (const d of pair) box(rail,d*.437,.246,0,.042,.65,.044,m.gold);
  for (const i of seq(3)) soft(rail,0,.608+.077*i,0,.541,.079,.268,.032,m.ivory);
  drum(tub,1.091,.44,0,.024,.857,m.pale);
  box(tub,.999,.87,0,.214,.056,.064,m.pale);
  box(f,2.206,1.483,-6.396,.064,2.932,3.553,m.clear);
  box(f,3.613,1.407,-7.311,.962,2.814,.084,m.clear);
  box(f,3.089,2.452,-8.113,.042,.083,.603,m.gold);
  drum(f,3.089,2.428,-7.817,.186,.073,m.pale);
  const vanity=orient(f,-3.987,-6.683,-Math.PI/2);
  box(vanity,0,.43,.389,2.791,.723,.824,m.wood);
  box(vanity,0,.842,.389,2.938,.131,.861,m.marble);
  for(const d of pair) {
    const u=d*.683;
    vessel(s,orient(vanity,u,.498),.398,.294,.896,1.051,.029);
    s.lamp(vanity(u,1.624,.402),.277);
    drum(vanity,u,1.092,.126,.021,.379,m.gold);
    box(vanity,u,1.277,.229,.057,.048,.242,m.gold);
    box(vanity,u,1.779,.051,1.261,1.432,.061,m.opal);
    box(vanity,u,1.777,.103,1.189,1.366,.049,m.zinc);
  }
  box(vanity,.121,.102,.856,.514,.046,.291,m.oak);
  for(const i of seq(3))soft(vanity,.121,.189+.135*i,.862,.483,.133,.242,.061,m.ivory);
  const shower=orient(f,3.149,-8.286);
  box(shower,0,1.264,0,.064,2.398,.096,m.pale);
  box(shower,0,1.009,.086,.316,.184,.081,m.bronze);
  for(const d of pair) box(shower,d*.081,1.03,.141,.083,.084,.054,m.gold);
}

export function riverSuite(s: Hotel, w: Wing) {
  const f=roundEnd(s,w,guestFloor);
  kingBed(s,f);
  lounge(s,f);
  bath(s,f);
}
