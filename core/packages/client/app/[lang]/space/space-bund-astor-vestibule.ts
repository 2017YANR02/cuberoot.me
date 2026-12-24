import type { Face, Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { doorX, lobby, pair, seq, shift, type MuseumKit } from './space-bund-astor-kit';
import { sconces } from './space-bund-astor-crystal';

// The record of the July visit describes an open Securities Law in the
// first-floor lobby. The scale, patina and embossed spread are interpretive.
function book(k:MuseumKit) {
  const {m,box,cyl,caption,print,spark}=k;
  const f=lobby(doorX,-11.842);
  const wall=lobby(doorX,-13.032);
  box(wall,0,1.428,0,4.617,2.482,.105,m.wood);
  box(wall,0,1.473,.065,4.518,2.326,.059,m.bronze);
  box(wall,0,1.465,.105,4.482,2.276,.035,m.dark);
  for(const s of pair) {
    box(wall,s*2.119,1.467,.132,.016,2.117,.019,m.gilt);
    box(wall,0,1.465+s*1.047,.132,4.249,.016,.02,m.gilt);
    sconces(k,shift(wall,s*1.761,1.646,.162),false);
  }
  k.text(wall,labels.securities,0,2.139,.139,2.598,.302,m.gilt,.027);
  caption(wall,labels.securitiesEnglish,0,1.823,.146,2.443,.073,m.gilt);
  box(f,0,.072,0,2.146,.142,1.197,m.marble);
  box(f,0,.176,0,1.971,.079,1.114,m.dark);
  box(f,0,.471,0,1.908,.514,1.031,m.marble,6,2,3);
  box(f,0,.709,0,2.018,.044,1.097,m.gilt);
  box(f,0,.784,0,2.127,.109,1.163,m.steel);
  for(const s of pair) {
    cyl(f,s*.564,.963,-.206,.04,.429,m.bronze,.063);
    k.g.beam(f(s*.57,.836,.341),f(s*.57,1.258,-.244),.079,m.bronze);
  }
  // Local reading plane pitched forty degrees back. The back of each
  // cover follows the same saddle as the individual turned page edges.
  const page:Face=(u,y,z=0)=>{
    const t=Math.abs(u)/.898;
    const lift=z+.129*Math.sin(t*2.824)+.018*t;
    return f(u,1.198+.638*y+.77*lift,-.771*y+.638*lift);
  };
  for(const s of pair) {
    box(page,s*.454,0,-.074,.906,1.081,.088,m.bronze,18);
    for(const i of seq(4))box(page,s*.454,.002,-.027+.024*i,.867-.005*i,1.016-.006*i,.021,i%2?m.bronze:m.gilt,15);
    for(const i of pair) {
      for(const n of seq(6))print(page,s*.469+(n-2.5)*.095,i*.437,.058,.095,.007,m.wood);
      for(const x of seq(3)) print(page,s*(.197+.228*x),i*.414,.059,.028,.006,m.bronze);
    }
  }
  k.tube([page(0,-.542),page(0,.542)],.048,m.bronze,4,8);
  caption(page,labels.astorLaw.slice(0,7),-.461,.146,.069,.667,.088,m.dark);
  caption(page,labels.astorLaw.slice(7),-.461,-.035,.069,.421,.123,m.dark);
  for(const i of seq(14)) {
    const indent=i%5===0?.048:0;
    const left=.169+indent,w=i===13?.364:.589-indent;
    for(const n of seq(14)) {
      const blank=(i*7+n*3)%17===1;
      if(!blank)print(page,left+w*(n+.5)/14,.341-.052*i,.062,w*.058,i%5?.011:.017,m.wood);
    }
  }
  const seal=shift(page,-.467,-.296,.063);
  box(seal,0,0,0,.122,.122,.009,m.red);
  for(const s of pair) {
    print(seal,s*.043,0,.009,.008,.097,m.gilt);
    print(seal,0,s*.043,.01,.093,.008,m.gilt);
  }
  k.tube([page(0,.378,.064),page(.031,-.452,.079),page(.058,-.549,.062),f(.091,.884,.474)],.011,m.red,10);
  spark(f(0,1.996,.614),.728);
  spark(wall(0,2.141,.76),.381);
}

function reception(k:MuseumKit) {
  const {m,box,cyl,bead,print,spark}=k;
  const f=lobby(28.381,-8.056,-Math.PI/2);
  box(f,0,.575,0,3.672,1.128,.674,m.wood,7,4,2);
  box(f,0,.13,.308,3.773,.229,.168,m.dark);
  box(f,0,1.162,0,3.881,.092,.816,m.marble);
  box(f,0,1.08,0,3.838,.07,.734,m.bronze);
  for(const x of [-1.374,-.458,.458,1.374]) {
    box(f,x,.632,.354,.789,.737,.061,m.dark);
    box(f,x,.632,.391,.724,.657,.041,m.oak);
    box(f,x,.632,.418,.649,.587,.033,m.wood);
  }
  // Bell, shallow tray, a fanned stack of brochures and a reading lamp.
  const bell=shift(f,-.217,1.217,.141);
  cyl(bell,0,.014,0,.103,.029,m.dark);
  cyl(bell,0,.032,0,.098,.012,m.bronze);
  bead(bell(0,.041),.078,.068,m.gilt,12);
  cyl(bell,0,.122,0,.011,.04,m.bronze,.011,8);
  cyl(bell,0,.145,0,.028,.014,m.gilt,.024,10);
  box(f,.461,1.231,.059,.543,.052,.396,m.dark);
  for(const i of seq(6)) {
    const slip=shift(f,.42+.03*i,1.268+i*.006,.068,-.028*i);
    box(slip,0,0,0,.179,.007,.276,m.white);
    box(slip,0,.006,.032,.153,.004,.182,i>2?m.blue:m.drape);
    box(slip,0,.007,-.086,.098,.006,.023,m.bronze);
  }
  for(const s of pair) {
    const lamp=shift(f,s*1.563,1.216,-.052);
    cyl(lamp,0,.027,0,.126,.047,m.bronze,.077);
    cyl(lamp,0,.244,0,.019,.412,m.gilt);
    bead(lamp(0,.342),.053,.071,m.bronze);
    cyl(lamp,0,.526,0,.191,.249,m.ivory,.112,16);
    cyl(lamp,0,.413,0,.197,.021,m.gilt,.194,16);
    cyl(lamp,0,.641,0,.122,.023,m.bronze,.121,16);
    cyl(lamp,0,.393,0,.141,.018,m.light);
    spark(lamp(0,.312,.138),.222);
  }
  box(f,-.886,1.423,-.099,.563,.431,.073,m.steel);
  box(f,-.886,1.348,-.027,.183,.252,.093,m.dark);
  box(f,-.886,1.236,-.016,.299,.036,.207,m.steel);
  print(f,-.886,1.533,-.048,.182,.038,m.bronze);
}

// Freestanding exhibition panels leave clear floor at either end of the
// runner. Broad shapes stand in for the historical photographs and text.
function easel(k:MuseumKit,f:Face,i:number) {
  const {box,m,print,g}=k;
  for(const s of pair) {
    g.beam(f(s*.435,.026,.299),f(s*.19,1.744,-.105),.035,m.bronze);
    box(f,s*.431,.032,.292,.079,.048,.062,m.dark);
  }
  g.beam(f(0,1.663,-.131),f(0,.022,-.583),.045,m.wood);
  box(f,0,.682,.158,1.021,.044,.197,m.bronze);
  const board:Face=(u,y,z=0)=>f(u,1.179+.973*y+.22*z,.137-.22*y+.973*z);
  box(board,0,0,0,1.113,.951,.055,m.dark);
  box(board,0,0,.039,1.063,.891,.024,m.white);
  const tone=i%2?m.blue:m.drape;
  print(board,0,.318,.057,1.062,.244,tone);
  print(board,-.141,.336,.062,.621,.03,m.gilt);
  print(board,-.224,.281,.062,.459,.012,m.ivory);
  print(board,0,.041,.055,.932,.228,m.marble);
  for(const j of seq(21)) {
    const t=.037+.109*(.54+.47*Math.cos(j*7.18+i*3.31));
    print(board,(j-10)*.043,-.072+t/2,.061,.041,t,j%4?tone:m.ink);
  }
  for(const j of seq(5)) {
    const w=j===4?.527:.801+.079*Math.sin(j*4+i);
    print(board,-.465+w/2,-.157-j*.046,.061,w,.014,m.ink);
  }
  print(board,.394,-.346,.058,.119,.112,m.red);
  for(const s of pair)print(board,.394+.037*s,-.347,.064,.009,.078,m.white);
}

// The real foyer has further connected rooms. Stop the walk at closed
// side doors so it cannot open into the unmodelled wings.
function sideDoors(k:MuseumKit,f:Face) {
  const {m,box,cyl}=k;
  box(f,0,1.626,.282,3.892,3.248,.207,m.wood);
  box(f,0,1.489,.406,2.924,2.962,.113,m.dark);
  for(const s of pair) {
    box(f,s*.647,1.476,.493,1.247,2.811,.114,m.wood);
    box(f,s*.642,1.842,.562,1.051,1.921,.037,m.dark);
    box(f,s*.642,1.842,.592,.941,1.817,.027,m.cool);
    for(const j of seq(3))box(f,s*.644,1.383+j*.449,.626,.978,.039,.052,m.wood);
    box(f,s*.642,1.842,.625,.042,1.817,.05,m.wood);
    box(f,s*.642,.449,.569,.961,.562,.039,m.oak);
    cyl(f,s*.207,1.203,.662,.027,.544,m.gilt,.027,9);
    for(const y of [.954,1.441])box(f,s*.207,y,.582,.049,.057,.163,m.bronze);
    box(f,s*1.561,1.537,.447,.175,2.974,.209,m.oak);
    sconces(k,shift(f,s*2.089,1.856,.282),false);
  }
  box(f,0,3.023,.383,3.962,.11,.201,m.bronze);
  box(f,0,3.181,.41,4.036,.162,.336,m.wood);
}

// A shallow landscape in relief across from the doorway: an original
// sunset study of the Great Wall, aligned with the red theatre valance.
function landscape(k:MuseumKit) {
  const {m,box,section,disc,g}=k;
  const f=lobby(47.05,-1.147,Math.PI);
  const w=3.817;
  box(f,0,1.718,0,w+.298,2.21,.142,m.wood);
  box(f,0,1.718,.077,w+.228,2.123,.062,m.gilt);
  box(f,0,1.718,.117,w+.172,2.067,.099,m.dark);
  box(f,0,1.718,.162,w,1.943,.056,m.opal);
  disc(f,.997,2.216,.208,.481,.481,.024,m.yellow,30);
  for(const i of seq(6)) {
    const x=(i-2.5)*.525;
    const y=2.398+.139*Math.sin(i*3.81);
    const ridge:Point[]=[[x-.29,y],[x-.098,y+.014],[x+.128,y+.042],[x+.314,y-.007]];
    section(f,ridge,.214,.01,m.ivory);
  }
  for(const [i,mat] of [m.marble,m.bronze,m.ink,m.drape].entries()) {
    const ridge:Point[]=seq(38).map(j=>{
      const x=w*(j/37-.5);
      const y=1.756-i*.219+.143*Math.cos(i*.82+x*4.73)+.036*Math.cos(x*27+i*4);
      return [x,y+.166*x*x];
    });
    section(f,[[-w/2,.746],...ridge,[w/2,.746]],.236+i*.027,.019,mat);
  }
  // Successive parapets become shallower towards the distant pass.
  const path:Point[]=[[-1.33,2.278],[-.888,1.943],[-.628,1.993],[-.218,1.749],
    [.237,1.562],[.55,1.494],[.961,1.66],[1.209,1.829],[1.396,1.716],
    [1.268,1.496],[.947,1.375],[.593,1.412],[.307,1.35],[.076,1.263],
    [-.112,1.324],[-.467,1.489],[-.888,1.438],[-1.125,1.286],[-1.493,1.179]];
  for(const [i,[x,y]] of path.entries()) {
    const scale=.045+i*.006,z=.347+.007*i;
    if(i) {
      const [px,py]=path[i-1];
      const parapet:Point[]=[[px,py],[x,y],[x,y-scale*1.96],[px,py-scale*1.92]];
      section(f,parapet,z,.014,m.marble);
      g.beam(f(px,py,z+.016),f(x,y,z+.016),.018,m.gilt,.018);
      for(const t of [.19,.47,.79])box(f,px+(x-px)*t,py+(y-py)*t,z+.039,scale*.37,scale*.37,.026,m.ivory);
    }
    if([0,2,5,7,10,13,15,18].includes(i)) {
      box(f,x,y-scale*.163,z+.027,scale*1.883,scale*2.264,.061,m.bronze);
      box(f,x,y+scale,z+.048,scale*2.203,scale*.222,.057,m.gilt);
      for(const s of pair)box(f,x+s*.386*scale,y+scale*.344,z+.065,.282*scale,.458*scale,.024,m.dark);
    }
  }
  for(const side of pair) {
    const stand=shift(f,side*2.249,0,.409);
    for(const s of pair)for(const t of pair)box(stand,s*.159,.524,t*.147,.051,1.036,.05,m.wood);
    box(stand,0,1.037,0,.409,.094,.412,m.wood);
    k.cyl(stand,0,1.198,0,.103,.258,m.ivory,.162);
    k.cyl(stand,0,1.306,0,.178,.033,m.gilt);
    for(const i of seq(11)) {
      const a=2.398*i,r=.077+i*.009;
      const tip=stand(r*Math.cos(a),1.71-i*.022,r*Math.sin(a));
      g.beam(stand(0,1.322),tip,.029,m.drape,.024);
      k.bead(tip,.049,.068,i%3?m.drape:m.red,6);
    }
    k.spark(stand(0,1.881,.346),.269);
  }
}

export function vestibuleDetails(k:MuseumKit) {
  book(k);
  reception(k);
  landscape(k);
  sideDoors(k,lobby(53.56,-8.1,Math.PI/2));
  sideDoors(k,lobby(25.52,-8.1,-Math.PI/2));
  for(const [i,x] of [36.871,38.324,40.938,42.58].entries()) {
    easel(k,lobby(x,-10.912,-.051),i);
    easel(k,lobby(x,-5.269,Math.PI+.036),i+1);
  }
  // The small brass guide can be read as soon as one comes in.
  const direction=lobby(34.63,-11.132,-.416);
  k.cyl(direction,0,.058,0,.199,.096,k.m.dark,.098);
  k.cyl(direction,0,.552,0,.024,.988,k.m.bronze);
  k.box(direction,0,1.172,0,1.067,.346,.052,k.m.bronze);
  k.box(direction,0,1.172,.034,1.038,.319,.027,k.m.dark);
  k.caption(direction,labels.astorPeacock,-.118,1.174,.057,.528,.148,k.m.gilt);
  k.box(direction,.248,1.173,.062,.205,.023,.012,k.m.gilt);
  for(const s of pair)k.g.beam(direction(.31,1.17+s*.081,.062),direction(.398,1.173,.062),.021,k.m.gilt,.016);
}
