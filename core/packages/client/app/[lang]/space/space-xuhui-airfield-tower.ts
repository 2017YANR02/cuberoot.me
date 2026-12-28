import type { Vec3 } from './space-state';
import { towerAngle as a, towerOrigin } from './space-xuhui-airfield-layout';
import { facade, type Facade, warningPlacard, wayfindingSign } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { offset, tau } from './space-xuhui-kit';
import { mix, right } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

// Longhua heliport on the quay. Match the stepped river end of way
// 863990760 and the south elevation photographed by West Bund, April 2025.
// The four floor levels, service units and antennae are visual estimates.
const [ox,oz]=towerOrigin;
export const towerPoint=(u:number,v:number)=>offset(ox,oz,a,u,v);
const sill=-.246;
const glass='tower-glass',red='fireclay';

function rail({beam}:Facade,x0:number,x1:number,y:number,v:number,pickets=false) {
  const n=Math.max(1,Math.ceil((x1-x0)/(pickets?.127:1.13)));
  for(let i=0;i<=n;i++){
    const x=mix(x0,x1,i/n);
    beam('steel',[x,y,v],[x,y+1.037,v],i%9&&pickets?.021:.044);
  }
  for(let i=0;i<(pickets?2:4);i++){
    const h=y+1.037-i*(pickets?.922:.306);
    beam('zinc',[x0,h,v],[x1,h,v],i?.031:.058,6);
  }
}

// Frames sit behind the reveals. The dark cavity between the outer skin
// and the inner sash also provides a readable bevel in the unlit preview.
function windowBay({box}:Facade,l:number,r:number,b:number,t:number,out:number,count=1,
  depth=.206,transom=.69,door=false) {
  const x=(l+r)/2,w=r-l,y=(t+b)/2,h=t-b;
  const z=out-depth,split=mix(b,t,transom);
  box('liner',x,y,z-.057,w+.02,h+.013,.096);
  box(glass,x,y,z,w-.078,h-.064,.039);
  for(const u of [l-.004,r+.004])box('oxide',u,y,out-depth/2,.069,h,depth);
  box('lip',x,b-.013,out-depth*.4,w+.071,.077,depth*1.38);
  box('oxide',x,t+.006,out-depth*.5,w,.067,depth);
  for(const q of [b+.045,t-.035,...(transom?[split]:[])]){
    box('liner',x,q,z+.041,w,.082,.07);
    box('zinc',x,q,z+.077,w,.033,.02);
  }
  for(let i=0;i<=count;i++){
    const col=mix(l+.04,r-.04,i/count);
    box('liner',col,y,z+.03,.072,h,.092);
    box('zinc',col,y,z+.08,.029,h,.025);
  }
  if(door){
    for(const dir of [-1,1]){
      box('steel',x+dir*.113,b+1.103,z+.172,.032,.833,.041);
      for(const dy of [.746,1.478])box('steel',x+dir*.113,b+dy,z+.107,.036,.041,.132);
    }
    box('ink',x,b+.014,out-.18,1.97,.038,.604);
  }
}

function condenser(f:Facade,u:number,b:number,v:number,units=1){
  const {box,beam}=f;
  for(let i=0;i<units;i++){
    const y=b+i*.698;
    box('chalk',u,y+.317,v,1.014,.642,.37);
    box('liner',u-.123,y+.318,v+.201,.574,.546,.036);
    for(const h of [0,.603])box('steel',u,y+h,v,1.073,.057,.439);
    for(let j=0;j<12;j++){
      const x=u-.123+.26*Math.cos(j*tau/12),q=y+.318+.26*Math.sin(j*tau/12);
      beam('zinc',[x,q,v+.226],[u-.123+.26*Math.cos((j+1)*tau/12),y+.318+.26*Math.sin((j+1)*tau/12),v+.226],.025);
    }
    for(let j=0;j<10;j++)box('zinc',u-.123,y+.075+.054*j,v+.23,.546,.014,.019);
    box('slate',u+.307,y+.445,v+.193,.212,.062,.017);
  }
  for(const side of [-1,1]){
    beam('steel',[u+side*.373,b-.29,v-.226],[u+side*.373,b-.052,v+.154],.048);
    beam('steel',[u+side*.373,b-.052,v-.248],[u+side*.373,b-.052,v+.216],.061);
  }
  // Bent condensate return, connected to the jamb.
  const line:Vec3[]=[[u+.487,b+.128,v],[u+.729,b+.136,v],[u+.735,b+.896,v],[u+.75,b+.91,v-.489]];
  for(let j=1;j<line.length;j++)beam('zinc',line[j-1],line[j],.038,5);
}

function south(f:Facade){
  const {box}=f;
  // Projecting stair sign tower and two recessed balcony galleries.
  box(red,17.536,8.058,10.633,3.186,16.866,7.272);
  box('oxide',17.536,16.503,10.633,3.265,.065,7.38);
  box(red,6.382,4.911,6.837,7.424,10.452,10.462);
  box(red,1.893,4.975,13.119,1.502,10.753,1.64);
  box(red,3.274,4.901,12.982,.932,10.394,2.171);
  box(red,9.965,4.939,12.985,.886,10.469,2.193);
  for(const [lo,hi] of [[2.999,3.992],[6.181,7.273],[9.714,10.331]]) {
    box(red,6.633,(lo+hi)*.5,13.052,5.787,hi-lo,2.093);
    box('oxide',6.633,hi+.019,13.05,5.799,.039,2.175);
  }
  windowBay(f,3.772,9.48,sill,2.968,14.095,6,.226,.58,true);
  for(const [s,t] of [[4.009,6.163],[7.294,9.691]]){
    windowBay(f,3.793,9.461,s,t,12.334,5,.154,.81);
    box(red,6.69,(s+t)/2,12.57,.442,t-s,.553);
    box('honey',6.615,t-.042,13.101,2.663,.039,.061);
  }
  rail(f,3.738,9.523,3.996,14.038,true);
  condenser(f,7.687,7.35,13.626,2);
  condenser(f,6.479,7.351,13.601);

  // Stair hall openings are cut through the front course. Each floor has
  // two slim punched windows, in contrast to the ribbons in the lookout.
  box(red,13.168,4.913,7.463,5.548,10.476,12.348);
  for(const [l,r] of [[10.391,11.314],[12.518,14.406],[15.566,16.093]]){
    box(red,(l+r)/2,4.991,13.747,r-l,10.636,.556);
  }
  for(const [b,t] of [[-.311,1.119],[2.823,4.309],[6.004,7.712],[9.394,10.918]]) {
    box(red,13.123,(b+t)/2,13.723,5.71,t-b,.57);
  }
  for(const [b,t] of [[1.139,2.812],[4.321,5.991],[7.735,9.381]]) {
    windowBay(f,11.302,12.511,b,t,14.036,2,.195,.73);
    windowBay(f,14.399,15.572,b,t,14.036,2,.195,.73);
  }
  box('lip',13.169,10.924,13.995,5.662,.096,.251);
  // Frosted panes in the entrance and two half-drawn sun blinds.
  for(const i of [0,1,4,5]){
    const u=4.277+i*.938;
    box('frit',u,1.325,13.896,.857,2.984,.008);
    box('zinc',u,1.535,13.929,.886,.054,.03);
  }
  for(const [u,h] of [[4.401,.65],[8.866,.849]]) {
    box('frit',u,6.09-h*.5,12.21,.982,h,.022);
    box('chalk',u,6.08-h,12.215,.988,.043,.025);
  }
  box('liner',6.617,2.888,14.132,5.526,.136,.226);
  box('honey',6.617,2.821,14.201,4.075,.044,.047);
  for(const u of [5.136,8.092])box('chalk',u,1.309,13.952,.088,2.988,.064);
  box('frit',11.889,2.281,13.874,1.047,.829,.018);
  box('frit',14.973,5.238,13.873,1.013,1.029,.019);
  for(const u of [10.65,15.907]){
    f.pole('oxide',u,14.079,sill,10.234,.087);
    for(let i=0;i<5;i++)box('steel',u,.44+i*2.08,14.051,.157,.039,.143);
  }
  condenser(f,16.549,1.693,14.502);
  f.beam('lip',[16.547,1.764,14.327],[16.547,.094,14.327],.047,6);
  f.beam('lip',[16.547,.094,14.327],[15.704,.094,14.327],.047,6);
  f.beam('lip',[15.704,.094,14.327],[15.704,.094,14.008],.047,6);
  for(const x of [13.411,13.479])f.pole('zinc',x,14.076,sill,.827,.036,5);
  box('chalk',12.959,1.16,14.036,.445,.31,.032);
  box('ink',12.959,1.161,14.055,.309,.112,.018);
}

function insignia(p:Plot,f:Facade) {
  const {label,beam,at}=f;
  const x=17.532,z=14.327;
  for(const [i,c] of [...'上海龙华直升机场'].entries()){
    label('ivory',c,x,13.543-i*.925,z,.776,.714,.082);
  }
  label('ivory','中国民航',x,14.939,z,1.712,.344,.05);
  label('ivory','CAAC',x,14.486,z,1.159,.241,.048);
  // A shallow bird and wing relief centred above the vertical inscription.
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const l=x+d*(.223-.034*i),r=x+d*(1.303-.245*i);
      const h=15.985-.129*i;
      beam('ivory',[l,h-.018,z+.016],[r,h,z+.016],.069,4,.094);
    }
    beam('ivory',[x,15.362,z+.031],[x+d*.214,15.79,z+.031],.081);
  }
  for(let j=0;j<10;j++){
    const point=(i:number):Vec3=>{
      const r=i%2?.103:.214;
      return at(x+r*Math.sin(i*tau/10),15.924+r*Math.cos(i*tau/10),z+.11);
    };
    p.tri('ivory',at(x,15.924,z+.11),point(j+1),point(j));
  }
}

function lookout(f:Walls){
  const {box,pole,beam,west,north}=f;
  // The cantilevered control room is glazed on its three exposed sides.
  box(red,5.255,10.894,7.041,10.51,1.231,14.339);
  box(red,5.255,14.507,7.041,10.51,1.487,14.339);
  box('oxide',5.255,10.252,7.041,10.525,.07,14.335);
  box(red,5.212,12.626,6.949,9.417,2.317,13.382);
  box(red,1.715,13.231,13.649,3.421,1.026,1.137);
  for(const [u,w] of [[.274,.547],[3.119,.669]])box(red,u,12.034,13.713,w,1.37,.998);
  box(red,1.659,11.522,13.713,2.187,.172,.998);
  windowBay(f,.581,2.744,11.627,12.714,14.255,2,.196,0);
  // The dark room behind the left square opening is inset beyond its
  // reveals. The broad right window wraps the end of the wing.
  windowBay(f,3.484,10.433,11.919,13.734,14.207,7,.256,0);
  box(red,6.968,11.697,13.99,7.082,.412,.46);
  for(const [i,drop] of [[0,.479],[1,.346],[5,1.184],[6,1.479]]){
    const x=4.019+i*.979;
    box('frit',x,13.663-drop*.5,13.984,.882,drop,.024);
    box('zinc',x,13.634-drop,14.006,.911,.071,.068);
  }
  for(const u of [3.28,5.44,7.639,9.87])box('oxide',u,14.52,14.245,.025,1.41,.041);
  for(const [l,r] of [[.063,5.931],[6.233,12.561]])windowBay(west,l,r,11.595,13.748,1.102,6,.214,.761);
  for(const w of [-.055,6.09,12.797])west.box(red,w,12.586,.884,w>12?.51:.308,2.391,.443);
  for(const [l,r] of [[8.566,12.921],[13.246,18.804]])windowBay(north,l,r,11.692,13.746,.132,5,.193,.792);
  north.box(red,13.08,12.64,-.06,.324,2.31,.405);
  north.box(red,8.531,12.581,-.053,.303,2.321,.446);
  box(red,10.227,12.561,7.05,.607,2.42,13.994);
  box('liner',5.23,15.284,7.039,10.237,.083,13.94);
  // Thin parapets and rail posts, lightning conductors and a mast cluster.
  for(const u of [.09,10.38]){
    // Leave an actual opening at the top of the external stair.
    const end=u>10?12.637:13.876;
    box('zinc',u,15.426,end*.5,.177,.381,end+.087);
    for(let n=0;n<11;n++)pole('steel',u,mix(.026,end,n/10),15.568,16.303,.038,5);
    for(const y of [15.868,16.293])beam('steel',[u,y,.026],[u,y,end],.043);
  }
  for(const v of [-.004,14.092]){
    box('zinc',5.236,15.436,v,10.324,.396,.189);
    rail(f,.102,10.371,15.267,v);
  }
  for(const [u,v,h] of [[1.474,.908,19.688],[8.63,9.317,18.147],[2.924,10.78,18.427],[9.631,3.352,17.591]]){
    box('zinc',u,15.474,v,.483,.391,.48);
    pole('steel',u,v,15.48,h-.45,.078);
    pole('chalk',u,v,h-.64,h,.041,5);
    for(const d of [-1,1])beam('slate',[u,h-1,v],[u+.64*d,15.367,v+.166],.018);
  }
  box('panel',5.657,15.996,6.227,2.604,1.429,2.282);
  box('silver',5.648,16.743,6.224,2.782,.101,2.383);
  for(let i=0;i<9;i++)box('liner',5.649,15.591+i*.089,7.385,2.338,.036,.054);
  pole('ink',5.634,6.173,16.755,17.399,.08);
  box('mark',5.634,17.461,6.173,.153,.152,.153);
}

type Walls=Facade & {west:Facade; north:Facade; east:Facade};

function riverWing(f:Walls) {
  const {box,east,north}=f;
  // Recessed, open upper storey overlooking the running track.
  box(red,21.879,3.174,5.484,6.828,7.142,10.986);
  box(red,22.162,5.364,10.929,6.294,3.264,.287);
  box(red,19.871,1.756,11.083,1.562,4.221,.535);
  box(red,25.026,1.774,11.08,.708,4.251,.544);
  box(red,22.134,7.511,11.13,6.392,.941,.394);
  windowBay(f,20.678,24.611,.122,3.18,11.351,4,.236,.686,true);
  box('slate',22.627,3.319,11.407,4.311,.134,.424);
  box('honey',22.629,3.248,11.529,2.694,.049,.092);
  for(let i=0;i<2;i++){
    box('precast',22.402,-.216+i*.191,11.859-.137*i,3.368,.184,.829-.213*i);
    box('lip',22.402,-.114+i*.191,12.19-.243*i,3.379,.037,.094);
  }
  box(red,22.664,-.053,11.133,4.078,.373,.443);
  box(red,22.65,3.553,11.145,4.123,.73,.44);
  for(const u of [18.949,20.791,25.068]){
    box(red,u,8.716,10.939,u===25.068?.571:.307,10.974-6.721,.799);
  }
  for(const u of [18.928,25.043]){
    box(red,u,8.717,.264,.581,4.215,.557);
    box(red,u,10.394,5.574,.61,1.141,11.191);
  }
  for(const v of [.183,10.964]){
    box(red,22.122,10.421,v,6.371,1.144,.613);
    rail(f,19.295,24.825,6.872,v);
  }
  box('slate',22.05,6.814,5.578,6.183,.171,10.827);
  for(const [l,r] of [[.592,4.764],[5.169,10.593]]){
    windowBay(east,l,r,.806,3.249,.336,4,.232);
    windowBay(east,l,r,4.547,6.395,.342,4,.223);
    rail(east,l,r,6.891,.137);
  }
  east.box(red,5.555,7.52,.116,10.992,.875,.448);
  east.box(red,4.967,8.741,.137,.443,4.279,.434);
  for(const [l,r] of [[.53,2.756],[3.118,5.531]]){
    windowBay(north,l-6.373,r-6.373,.581,2.679,.231,2,.159);
    windowBay(north,l-6.373,r-6.373,4.062,6.361,.228,2,.157);
  }
  box('light',22.021,9.815,10.998,3.726,.023,.087);
}

function apronWalls(f:Walls){
  const {box,pole,west,north,east}=f;
  // Camera-facing apron wall under the overhang, with a two-storey
  // sheltered service opening, jambs and a horizontal rain-screen grille.
  box(red,2.039,4.971,5.285,1.729,10.492,10.777);
  for(const [l,r] of [[.472,2.987],[3.956,6.248],[7.089,9.328]]){
    for(const y of [.742,4.096,7.511])windowBay(west,l,r,y,y+1.903,.178,2,.193);
  }
  windowBay(west,10.575,13.196,sill,2.571,.171,2,.181,.777,true);
  for(let j=0;j<14;j++)west.box('oxide',11.677,5.487+j*.289,.12,1.61,.093,.16);
  for(const v of [.343,9.801]){
    pole('steel',.84,v,sill,10.33,.102);
    for(const y of [.739,3.968,7.486,9.75])box('slate',1.013,y,v,.48,.069,.076);
  }
  box(red,10.036,4.969,.729,17.87,10.485,1.829);
  box(red,17.297,5.356,4.911,3.202,11.39,8.492);
  const banks=[[.437,2.629],[3.152,4.703],[5.71,7.182],[8.203,9.321],[10.738,12.46],[13.23,14.901],[15.954,17.208]];
  for(const [l,r] of banks)for(const y of [.736,4.036,7.397]){
    windowBay(north,l,r,y,y+1.79,.402,2,.197,.682);
  }
  for(const u of [1.801,9.401,14.068])condenser(north,u,3.062,.622);
  box('lip',10.01,10.332,.197,17.811,.139,1.031);
  box('panel',12.968,10.344,7.124,5.94,.215,13.493);
  // The higher service core is recessed behind the main roof terrace.
  box(red,13.238,12.397,7.728,5.399,4.088,8.32);
  box(red,16.888,12.321,5.411,2.161,4.041,3.617);
  box('zinc',14.244,14.487,7.494,7.495,.107,8.811);
  box('liner',13.159,14.561,7.44,4.955,.067,7.667);
  box('slate',14.538,11.641,11.901,.978,2.347,.102);
  box('steel',14.882,11.349,11.982,.042,.168,.046);
  box('light',14.533,13.007,11.922,.639,.136,.08);
  for(let i=0;i<14;i++)box('oxide',11.64,11.417+i*.101,11.937,1.746,.057,.116);
  for(const u of [11.303,12.764]){
    condenser(f,u,14.732,10.486);
    for(const d of [-1,1])box('steel',u+.374*d,14.643,10.479,.081,.17,.578);
    f.beam('zinc',[u+.742,15.641,9.997],[u+.742,14.569,9.997],.066,5);
    f.beam('slate',[u+.742,14.619,9.997],[u+.742,14.619,6.519],.073,5);
  }
  box('slate',13.376,14.634,6.461,4.281,.11,.124);
  box('silver',13.493,14.668,4.832,1.294,.132,.944);
  box('seam',13.493,14.746,4.833,1.128,.047,.781);
  // The taller sign wall has a recessed roof inside a thin coping.
  box('oxide',17.533,16.536,10.626,2.973,.054,7.018);
  for(const u of [16.012,19.056])box('lip',u,16.609,10.638,.089,.164,7.274);
  for(const v of [7.022,14.219])box('lip',17.536,16.609,v,3.134,.164,.098);
  for(const v of [8.419,10.983]) {
    box('slate',17.708,16.668,v,.473,.187,.441);
    f.pole('steel',17.708,v,16.712,16.985,.219);
    f.pole('zinc',17.708,v,16.984,17.038,.344);
  }
  for(let i=0;i<10;i++)box('seam',1+i*.958,15.333,7.12,.026,.02,13.526);
  // Steel access flights, with open treads and angled handrails.
  for(const [u,v,count,rise,run] of [[13.678,13.253,22,.222,-.144],[22.111,5.573,18,.23,-.1644]]){
    const isMain=u<14;
    const start=isMain?10.456:6.933;
    for(let i=0;i<count;i++){
      box('steel',u+i*run,start+i*rise,v,Math.abs(run)+.021,.055,.91);
    }
    for(const d of [-1,1]){
      const z=v+d*.457;
      for(const lift of [-.074,.524,1.041]){
        f.beam(lift<0?'slate':'steel',[u,start+lift,z],[u+run*count,start+lift+rise*count,z],lift<0?.113:.044);
      }
      for(let n=0;n<=count;n+=4){
        pole('steel',u+run*n,z,start+rise*n,start+rise*n+1.039,.039,5);
      }
    }
  }
  box('steel',10.089,15.309,13.253,1.148,.065,1.091);
  box('steel',18.588,11.076,5.573,1.316,.072,1.073);
  east.box('slate',5.598,12.167,-7.292,1.002,2.081,.072);
  east.box('steel',5.954,12.154,-7.237,.051,.244,.064);
  for(const v of [5.061,6.087])rail(f,18.021,19.208,11.124,v);
  rail(f,10.62,15.88,10.465,13.961);
  rail(f,10.664,18.687,10.45,.063);
}

// The service core roof is visible from the river walk and the heliport
// approach.  Keep the plant low, with a raised plinth, screened coils and
// short exhaust cowls so it reads as building equipment instead of another
// storey.  The positions stay in the tower's existing local facade frame.
function roofEquipment(f:Walls){
  const {box,beam,pole}=f;
  const deck=14.53;
  box('precast',13.24,deck+.078,7.72,4.72,.156,6.18);
  box('liner',13.24,deck+.164,7.72,4.39,.046,5.83);
  const units=[[11.93,6.24,1.34,1.22],[14.55,9.18,1.23,1.46]] as const;
  for(const [u,v,w,d] of units){
    box('panel',u,deck+.477,v,w,.748,d);
    box('liner',u,deck+.514,v+d*.5+.018,w-.12,.651,.046);
    for(let i=0;i<9;i++){
      const h=deck+.208+i*.064;
      box('zinc',u,h,v+d*.5+.046,w-.18,.022,.023);
    }
    for(const side of [-1,1]){
      const x=u+side*(w*.5+.035);
      beam('steel',[x,deck+.16,v-d*.5],[x,deck+.92,v-d*.5],.037,5);
      beam('steel',[x,deck+.16,v+d*.5],[x,deck+.92,v+d*.5],.037,5);
    }
    box('slate',u,deck+.914,v,w+.08,.058,d+.08);
  }
  // Two capped flues and a service pipe break up the broad roof plane.
  for(const [u,v,h] of [[12.84,8.07,1.32],[15.03,6.52,1.04]] as const){
    pole('steel',u,v,deck+.17,deck+h,.092,8);
    box('zinc',u,deck+h+.041,v,.34,.082,.34);
    box('liner',u,deck+h+.097,v,.22,.032,.22);
  }
  pole('zinc',13.83,10.13,deck+.17,deck+1.12,.048,6);
  beam('zinc',[13.83,deck+1.08,10.13],[14.25,deck+1.08,10.13],.041,5);
}

// Give the south entrance a readable threshold, jamb depth and pull bars.
// The existing windowBay remains the source of the glass and transoms.
function entranceHardware(f:Walls){
  const {box,beam}=f;
  const out=14.095;
  box('precast',6.633,2.986,out+.167,5.724,.121,.594);
  box('liner',6.633,2.898,out+.194,5.413,.046,.083);
  for(const u of [3.687,9.579]){
    box('oxide',u,1.354,out+.111,.118,3.03,.276);
    box('zinc',u,1.346,out+.269,.052,2.846,.031);
  }
  box('lip',6.633,.019,out+.214,5.806,.087,.083);
  for(const u of [4.39,5.31,7.95,8.87]){
    box('steel',u,1.318,out+.218,.034,1.527,.049);
    box('zinc',u,1.318,out+.254,.054,.071,.028);
  }
  for(const side of [-1,1]){
    const u=6.633+side*2.12;
    beam('steel',[u,2.845,out+.249],[u+side*.17,2.705,out+.249],.042,5);
    box('honey',u+side*.116,1.414,out+.253,.046,.083,.041);
  }
}

function towerSigns(p:Plot,f:Facade) {
  const [sx,,sz]=f.at(6.633,0,14.34);
  wayfindingSign(p,sx,sz,3.37,a,
    signs.xuhuiLonghuaHeliport,signs.xuhuiLonghuaHeliportEn,3.82,.96);
  const [wx,,wz]=f.at(10.74,0,14.27);
  warningPlacard(p,wx,wz,.34,a,
    signs.xuhuiNoEntry,signs.xuhuiNoEntryEn,2.72,.76);
}

export function tower(p:Plot) {
  p.surface(red,'terracotta',0x9e584d,.047,.832,.014);
  p.surface('oxide','terracotta',0x824b3e,.118,.696,.008);
  p.surface(glass,'glazing',0x37434a,.41,.231,.011);
  p.paint('frit',0xc2c8c0,.103,.449,.179);
  p.paint('ivory',0xf6e9d3,.32,.46,.629);
  p.paint('mark',0xf34128,.1,.41,4.92);
  const f:Walls={
    ...facade(p,ox,oz,a),
    west:facade(p,...towerPoint(1.1,0),a+right),
    north:facade(p,...towerPoint(18.98,0),a+Math.PI),
    east:facade(p,...towerPoint(25.293,11.171),a-right),
  };
  south(f);
  riverWing(f);
  apronWalls(f);
  lookout(f);
  roofEquipment(f);
  entranceHardware(f);
  insignia(p,f);
  towerSigns(p,f);
}

