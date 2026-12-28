import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { at, betweenWalls, pair, series, type GlenKit } from './space-bund-glen-kit';
import { pierced, stoneRail, wallLights, type Light } from './space-bund-glen-windows';

// A pointed, folded leaf rather than a flat printed motif. The two slopes
// either side of its midrib pick up different light at a grazing angle.
function leaf(k:GlenKit,f:Face,x:number,y:number,z:number,t:number,r:number,w:number) {
  const c=Math.cos(t),s=Math.sin(t);
  const root=f(x-c*r,y-s*r,z), tip=f(x+c*r,y+s*r,z);
  const left=f(x-s*w,y+c*w,z+.006), right=f(x+s*w,y-c*w,z+.006), vein=f(x,y,z+w*.81);
  k.tri(k.bead,root,right,vein); k.tri(k.bead,vein,right,tip);
  k.tri(k.dressed,vein,tip,left); k.tri(k.dressed,vein,left,root);
}

function consoleStone(k:GlenKit,f:Face,x:number,base:number) {
  const {dressed,bead,shade,panel,fillet,roundel,raised}=k;
  // The upper brackets sit below the stepped principal cornice. A central
  // floral disc and a ladder of pendants break the long pilaster shafts.
  const bracket=at(f,x,.117);
  panel(bracket,0,base+1.363,.847,2.726,.178,.224,dressed);
  fillet(bracket,0,base+1.254,.702,2.389,.209,.053,bead);
  for(const s of pair) {
    panel(bracket,.455*s,base+1.322,.111,2.383,.251,.299,dressed);
    for(let j=0;j<5;j++) panel(bracket,.455*s,base+.249+j*.465,.178,.184,.31,.161,bead);
  }
  for(let i=0;i<3;i++) {
    const y=base+.402+i*.424;
    raised(bracket,[[-.263,y-.141],[.263,y-.141],[.304,y+.133],[-.304,y+.133]],.153,.327,dressed);
    panel(bracket,0,y+.141,.64,.062,.348,.129,bead);
    for(const s of pair) panel(bracket,s*.201,y-.128,.085,.135,.36,.136,shade);
  }
  const mid=base+1.93;
  raised(bracket,[[0,mid-.59],[.354,mid-.266],[.381,mid+.316],[0,mid+.508],[-.381,mid+.316],[-.354,mid-.266]],.171,.298,bead);
  roundel(bracket,0,mid,.335,.358,shade);
  roundel(bracket,0,mid,.285,.39,dressed);
  for(const t of series(17,0,2*Math.PI).slice(0,-1)) {
    leaf(k,bracket,Math.cos(t)*.254,mid+Math.sin(t)*.254,.39,t+.923,.079,.046);
  }
  for(const s of pair) {
    for(const [i,y] of [base+.443,base+.831,base+1.263].entries()) {
      const a=.293+.014*i;
      leaf(k,bracket,s*a,y,.302,1.571-s*.489,.119,.047);
    }
  }
  panel(bracket,0,base+2.572,.675,.211,.414,.306,dressed);
  panel(bracket,0,base+2.743,.812,.138,.553,.499,bead);
  panel(bracket,0,base+2.892,.891,.162,.599,.491,dressed);
}

export function pilasters(k:GlenKit, f:Face, halfWidth:number) {
  const {panel,stone,dressed,shade,bead}=k;
  for(const s of pair) {
    const x=s*halfWidth;
    panel(f,x,15.387,1.194,10.318,.142,.238,stone);
    panel(f,x,14.093,.817,7.019,.184,.087,dressed);
    panel(f,x,10.58,.884,.157,.223,.081,shade);
    panel(f,x,10.698,.967,.096,.234,.11,bead);
    for(const dx of pair) panel(f,x+dx*.414,14.201,.041,6.936,.195,.081,bead);
    consoleStone(k,f,x,17.721);
  }
}

export function projection(k:GlenKit, f:Face, east:boolean) {
  const {panel,profile,dressed,shade,bead,granite,stone,fillet,raised,roundel}=k;
  // Chamfered return lights on the south bays, blind cheeks on the narrow
  // projecting centre facing the river.
  const half=east ? .824 : 1.164, d=east ? .649 : .812, width=half+.547;
  const pts: Plan=[[width,-.035],[half,d],[-half,d],[-width,-.035]];
  const outline=pts.map(p=>planPoint(f,...p));
  const main=at(f,0,d);
  const y=east?13.71:9.664;
  const lights: Light[]=east ? [
    {x:0,y:14.336,w:1.363,h:2.358,dressing:'bow',pane:1},
    {x:0,y:18.106,w:1.247,h:1.979,dressing:'bow',pane:1},
  ] : [
    {x:0,y:10.49,w:1.633,h:2.318,dressing:'bow',cols:4},
    {x:0,y:14.507,w:1.633,h:2.236,dressing:'bow',cols:4},
  ];
  const roof=east?20.575:17.468;
  pierced(k,main,-half,half,y,roof,stone,lights);
  for(const i of [0,2]) {
    const side=betweenWalls(f,pts[i+1],pts[i]);
    const a=Math.hypot(width-half,d+.035)/2;
    pierced(k,side,-a,a,y,roof,dressed,east ? [] : lights.map(w=>({...w,w:.666,cols:2,depth:.126})));
  }
  if (east) {
    raised(f,[[-.146,12.726],[.146,12.726],[.672,13.75],[-.672,13.75]],-.014,.548,dressed);
    raised(f,[[-.102,12.827],[.102,12.827],[.272,13.536],[-.272,13.536]],.532,.634,bead);
    panel(f,0,13.068,1.951,.108,.151,.235,dressed);
    for(const s of pair) panel(f,s*.897,11.709,.087,2.631,.109,.189,dressed);
    fillet(main,0,14.009,1.452,.375,.072,.046,bead);
    roundel(main,0,14.009,.154,.106,granite);
    for(const t of series(9,0,2*Math.PI).slice(0,-1)) leaf(k,main,.097*Math.cos(t),14.009+.097*Math.sin(t),.108,t,.073,.037);
    for(const s of pair) {
      for(let j=0;j<5;j++) {
        const u=.237+j*.117;
        k.g.beam(f(s*u,13.493,.531),f(s*u*.53,13.171,.392),.087,dressed,.061);
      }
    }
    profile(outline,[[16.823,-.039,shade],[16.926,.141,shade],[17.013,.208,dressed],
      [17.109,.208,bead],[17.181,.123,dressed],[17.426,.083,dressed],[17.492,.184,bead],
      [17.554,.184,dressed],[17.602,.003,shade]]);
    raised(main,[[-.097,16.792],[.097,16.792],[.174,17.463],[-.174,17.463]],.068,.274,granite);
    panel(main,0,17.504,.468,.077,.267,.241,bead);
    panel(main,0,19.564,1.545,.166,.083,.337,dressed);
  }
  profile(outline,[[y-.528,-d-.024,shade],[y-.255,-.17,dressed],[y-.123,.012,dressed],
    [y-.059,.129,bead],[y+.004,.129,bead],[y+.036,.025,dressed],[y+.178,.002,dressed]]);
  for (const [i,level] of (east?[14.249,17.883]:[10.251,13.245,14.267,16.869]).entries()) {
    profile(outline,[[level-.102,-.012,shade],[level-.074,.086,dressed],[level-.029,.109,bead],
      [level+.046,.109,i%2?dressed:bead],[level+.094,-.022,dressed]]);
  }
  if (!east) {
    // Tapered tablet between the two lines of windows, a shell pediment above.
    fillet(main,0,13.768,2.139,.691,.064,.052,bead);
    raised(main,[[-.974,13.509],[.974,13.509],[1.031,14.031],[-1.031,14.031]],.012,.111,granite);
    for(const s of pair) {
      raised(main,[[s*.07,14.295],[s*1.101,13.933],[s*1.101,14.06],[s*.07,14.509]],.038,.238,dressed);
      panel(main,s*1.016,11.694,.112,2.841,.091,.146,dressed);
      panel(main,s*1.016,15.564,.112,2.555,.088,.155,dressed);
    }
    profile(outline,[[17.162,-.014,shade],[17.28,.112,dressed],[17.39,.157,bead],[17.494,.157,dressed],[17.533,-.832,bead]]);
    raised(f,[[-1.719,17.513],[1.719,17.513],[1.511,18.204],[0,18.474],[-1.511,18.204]],-.046,.275,stone);
    for(const s of pair) {
      k.g.beam(f(s*1.406,18.235,.304),f(0,18.566,.304),.089,bead,.13);
      for(let j=0;j<6;j++) {
        const t=(j+1)/7;
        leaf(k,f,s*(.254+.777*t),18.069-.236*Math.sin(t*Math.PI),.281,
          s*(1.21-Math.cos(t*Math.PI)),.113,.069);
      }
    }
    roundel(f,0,18.064,.269,.383,dressed);
    roundel(f,0,18.064,.175,.421,bead);
    for (const t of series(13,0,Math.PI*2).slice(0,-1)) leaf(k,f,.123*Math.cos(t),18.064+.123*Math.sin(t),.42,t,.086,.041);
    for (const s of pair) {
      k.g.beam(f(s*.952,9.119,.191),f(s*.952,9.624,.719),.206,dressed,.22);
      panel(f,s*.952,9.137,.242,.297,.241,.286,dressed);
      panel(f,s*.952,9.62,.326,.132,.747,.652,bead);
    }
  } else {
    profile(outline,[[19.424,-.028,shade],[19.476,.061,dressed],[19.647,.085,dressed],[19.718,-.025,bead]]);
    profile(outline,[[20.349,-.018,shade],[20.49,.075,dressed],[20.597,.077,dressed],
      [20.701,.197,bead],[20.835,.197,dressed],[20.908,.311,dressed],[21.101,.311,bead],[21.149,.036,dressed]]);
    raised(main,[[-.551,20.194],[.551,20.194],[.696,21.371],[-.696,21.371]],-.048,.342,dressed);
    panel(main,0,20.766,.794,.921,.379,.115,granite);
  }
}

export function frontLintel(k:GlenKit,f:Face) {
  const {bead,dressed,shade,stone,panel}=k;
  k.shelf(f,0,9.34,[[9.073,-.032,shade],[9.182,.445,shade],[9.281,.487,dressed],
    [10.086,.487,dressed],[10.121,.568,bead],[10.232,.568,bead],[10.314,.049,dressed]]);
  for(const x of [-4.35,-3.574,-1.15,1.15,3.574,4.35]) {
    panel(f,x,8.688,.322,.877,.221,.287,dressed);
    for(const s of pair) panel(f,x+s*.081,8.721,.053,.812,.246,.064,shade);
    panel(f,x,9.063,.462,.228,.392,.44,stone);
    for(const dx of [-.114,0,.114]) panel(f,x+dx,9.086,.06,.181,.425,.066,bead);
  }
  k.inscription(f,'SHANGHAI CLEARING HOUSE',0,9.72,.504,8.921,.421,k.letters,.056);
  wallLights(k,f,[-4.298,-2.731,2.731,4.298],10.257,.386);
  for(const x of [-6.47,6.47]) {
    stoneRail(k,f,x,5.639,2,.342);
    stoneRail(k,f,x,21.563,2,.369);
    for (const dx of pair) k.solid(f,x+dx*.942,21.556,.328,.743,.355,.261,dressed);
    for(const s of pair) {
      const u=x+s*.894, disc=x+s*1.242;
      panel(f,u,19.483,.189,.788,.172,.173,dressed);
      for(const dx of [-.064,0,.064]) {
        panel(f,u+dx,19.491,.043,.598,.195,.069,bead);
        panel(f,u+dx,19.018,.05,.097,.19,.102,dressed);
      }
      panel(f,u,19.128,.239,.055,.199,.115,dressed);
      panel(f,u,19.069,.235,.093,.223,.174,bead);
      panel(f,u,19.878,.257,.105,.214,.173,bead);
      k.roundel(f,disc,19.534,.218,.162,shade,18);
      k.roundel(f,disc,19.534,.201,.19,bead,18);
      k.roundel(f,disc,19.534,.163,.201,dressed,18);
    }
  }
}

export function dentils(k:GlenKit, f:Face, l:number,r:number, y:number,spacing:number, out:number) {
  const n=Math.max(2,Math.floor((r-l)/spacing));
  for(const x of series(n,l+spacing*.42,r-spacing*.42)) {
    k.panel(f,x,y,.236,.215,out,.289,k.dressed);
  }
}
