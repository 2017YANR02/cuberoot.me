import { roundedPlan } from './space-shanghai-block';
import {
  across, at, east, fourth, front, pair, pi, riverEdge, second, southRoom, terrace, third,
  type Face, type Hotel, type Plan,
} from './space-shanghai-bund-waterhouse-kit';
import { sideChair } from './space-shanghai-bund-waterhouse-dining';
import { readingLamp } from './space-shanghai-bund-waterhouse-lobby';

// Both rooms have the low platform, overstuffed white bedding and alternating
// pendant / desk lamps seen in the completed project. A rolled duvet has
// a shallow trough between sleepers and longer gravity folds at the foot.
function bedding(k:Hotel,f:Face,b:number,h:number,desk:boolean) {
  const {m,box,soft,drum,beam}=k;
  box(m.walnut,0,b+.105,1.083,1.637,.205,1.933,f);
  box(m.milk,0,b+.239,1.101,1.901,.194,2.089,f);
  soft(m.linen,0,b+.394,1.117,1.873,.239,2.08,.096,f);
  box(desk?m.milk:m.timber,0,b+.489,.024,2.399,.972,.123,f);
  if(desk) {
    box(m.milk,0,b+.389,-.213,2.218,.765,.49,f);
    box(m.timber,.314,b+.788,-.447,1.669,.051,.568,f);
    // Tuck the seat under the desk to leave the path by the brick wall open.
    sideChair(k,at(f,.291,-.799),b);
    box(m.seam,.522,b+.837,-.446,.291,.029,.203,f);
    box(m.linen,.523,b+.861,-.445,.283,.019,.197,f);
    beam(m.iron,[.949,b+.799,-.524],[.92,b+1.123,-.519],.019,6,f);
    beam(m.iron,[.92,b+1.123,-.519],[.719,b+1.193,-.438],.017,6,f);
    drum(m.iron,.716,b+1.181,-.438,.072,.084,f,.047,8);
  }
  const sheet=(i:number,j:number) => {
    const x=i/8-1, v=j/18;
    const drop=Math.max(0,Math.abs(x)-.833)*1.98+Math.max(0,v-.89)*2.962;
    const ripple=Math.cos(36.573*x+6.8*v)+.37*Math.sin(7.2*x-23.47*v);
    const y=.667+.019*ripple-.037*Math.cos(2*pi*x)+.033*Math.sin(5.7*v)-drop*.777;
    return f(1.042*Math.sin(1.4*x),b+y,.524+1.744*(v>.89?.89+(v-.89)*.537:v));
  };
  for(let j=0;j<18;j++) for(let i=0;i<16;i++)
    m.linen.quad(sheet(i,j),sheet(i,j+1),sheet(i+1,j+1),sheet(i+1,j));
  soft(m.milk,0,b+.687,.629,1.943,.122,.294,.055,f,-.073);
  for(const s of pair) {
    soft(m.linen,.424*s,b+.718,.323,.803,.335,.417,.149,f,-.674,.098*s);
    soft(m.milk,.439*s,b+.673,.429,.73,.243,.341,.109,f,-.411,.078*s);
    box(m.iron,1.111*s,b+.723,.098,.11,.159,.038,f);
    for (const z of [.688,.758]) box(m.nickel,1.111*s,b+z,.121,.058,.041,.012,f);
    const u=s*1.319;
    drum(m.seam,u,b+.256,.463,.142,.473,f,.122,12);
    drum(m.timber,u,b+.492,.463,.279,.046,f,.277,16);
    if(!desk){
      beam(m.iron,[u,b+h-.235,.432],[u,b+1.223,.432],.013,6,f);
      drum(m.iron,u,b+1.337,.432,.053,.19,f,.05,10);
      for(const [y,r] of [[1.256,.096],[1.182,.188],[1.121,.141],[1.053,.091]])
        drum(m.bronze,u,b+y,.432,r,.053,f,r*.599,14,true);
      drum(m.lamp,u,b+1.064,.432,.046,.111,f,.052,10);
    }else if(s<0) {
      const p=f(u,b+.515,.471);
      readingLamp(k,p[0],p[1],p[2],.195);
    }else{
      box(m.rust,u,b+.541,.451,.275,.045,.191,f);
      box(m.walnut,u,b+.594,.447,.252,.047,.177,f);
    }
  }
}

// A genuinely recessed bowl. At full size it is the tub nestled in the slot
// window. The smaller version forms the cast washbasin on a walnut vanity.
function bowl(k:Hotel,f:Face,y:number,size:number) {
  const {m,slab,box,drum}=k;
  const ring=(a:number,b:number)=>roundedPlan(f,a*size,b*size,4.6,24);
  const plate:Plan=[[-1.118,-.68],[1.118,-.68],[1.118,.68],[-1.118,.68]].map(([x,z])=>{
    const q=f(x*size,y,z*size);return [q[0],q[2]];
  });
  const top=y+.556*size;
  slab(m.render,plate,top,.553*size,[ring(.946,.51)]);
  const profile=[[.952,.516,.551],[.948,.514,.582],[.914,.492,.613],[.843,.429,.616],
    [.813,.405,.578],[.72,.34,.164],[.663,.282,.122]];
  for(let j=1;j<profile.length;j++){
    const [a,b,h]=profile[j-1], [u,v,t]=profile[j];
    const r=ring(a,b), s=ring(u,v);
    for(let i=0;i<r.length;i++){
      const next=(i+1)%r.length;
      m.milk.quad([r[i][0],y+h*size,r[i][1]],[s[i][0],y+t*size,s[i][1]],
        [s[next][0],y+t*size,s[next][1]],[r[next][0],y+h*size,r[next][1]]);
    }
  }
  slab(m.milk,ring(.664,.284),y+.124*size,.079*size);
  drum(m.nickel,0,y+.129*size,0,.044*size,.012*size,f,.044*size,9);
  box(m.nickel,0,top+.135,.566*size,.068,.261,.069,f);
  box(m.nickel,0,top+.239,.435*size,.073,.044,.346*size,f);
  for(const s of pair) drum(m.nickel,s*.163*size,top+.044,.563*size,.035,.081,f,.032,9);
}

function vanity(k:Hotel,f:Face,y:number) {
  const {m,box,beam,drum}=k;
  box(m.seam,0,y+.367,.379,1.315,.633,.584,f);
  for(const s of pair) {
    box(m.timber,s*.323,y+.389,.077,.631,.583,.038,f);
    box(m.bronze,s*.078,y+.494,.04,.074,.025,.029,f);
  }
  bowl(k,at(f,0,.37),y+.673,.388);
  box(m.iron,0,y+1.639,.678,.93,1.367,.051,f);
  box(m.nickel,0,y+1.644,.641,.876,1.319,.032,f);
  box(m.bronze,0,y+2.373,.577,1.074,.046,.247,f);
  box(m.lamp,0,y+2.34,.556,.921,.031,.097,f);
  beam(m.iron,[-.413,y+.59,-.038],[.408,y+.59,-.038],.023,6,f);
  for(let i=0;i<2;i++) {
    const x=.274*i-.176;
    box(m.linen,x,y+.449,-.067,.227,.325,.039,f);
    box(m.milk,x,y+.328,-.092,.227,.043,.017,f);
    drum(m.seam,.512,y+1.02,.501-.133*i,.049,.193,f,.042,8);
    drum(m.nickel,.512,y+1.126,.501-.133*i,.02,.048,f,.022,8);
  }
}

function shower(k:Hotel,f:Face,b:number) {
  const {m,box,beam,drum,pane}=k;
  box(m.soot,0,b+1.321,-.022,1.157,2.638,.077,f);
  box(m.render,0,b+.029,.599,1.201,.056,1.174,f);
  beam(m.nickel,[0,b+.794,.08],[0,b+2.329,.08],.029,6,f);
  beam(m.nickel,[0,b+2.312,.071],[0,b+2.312,.598],.035,6,f);
  drum(m.nickel,0,b+2.272,.598,.152,.042,f,.148,12);
  box(m.nickel,0,b+1.131,.108,.362,.086,.085,f);
  for (const s of pair) {
    box(m.iron,.571*s,b+1.272,.051,.021,2.54,.021,f);
    const g=at(f,.583*s,0,pi/2);
    pane(m.clear,g,0,1.147,b+.067,b+2.52,.008);
    box(m.nickel,.562,b+2.52,.012,1.148,.031,.032,g);
  }
  box(m.iron,0,b+.066,.92,.492,.014,.041,f);
  for(let i=0;i<12;i++)
    box(m.nickel,-.227+.041*i,b+.077,.92,.018,.012,.039,f);
}

// The tray bridges the two lips of the bath. Keep the mixer to the rear
// and the rail on the exposed face clear of the approach from the bedroom.
function bathAccessories(k:Hotel,f:Face,b:number) {
  const {m,box,beam,drum,soft}=k;
  for(const s of pair){
    box(m.walnut,.617,b+.628,s*.387,.258,.029,.067,f);
    beam(m.nickel,[-.523+s*.257,b+.443,-.662],[-.523+s*.257,b+.443,-.778],.024,7,f);
  }
  beam(m.nickel,[-.839,b+.443,-.777],[-.207,b+.443,-.777],.023,7,f);
  for(let i=0;i<4;i++) box(m.timber,.512+.07*i,b+.655,0,.066,.027,1.082,f);
  for(const z of [-.519,.519]) box(m.walnut,.618,b+.683,z,.278,.033,.041,f);
  for(let i=0;i<2;i++) soft(m.linen,.611,b+.706+.068*i,-.184,.221,.073,.277,.029,f);
  drum(m.moss,.632,b+.739,.261,.056,.144,f,.055,11);
  drum(m.seam,.632,b+.818,.261,.026,.027,f,.024,9);
  drum(m.bronze,.632,b+.856,.261,.029,.051,f,.03,9);
  box(m.linen,.631,b+.744,.211,.058,.064,.018,f);
  for(const [z,h] of [[-.75,.238],[-.804,.346]]){
    soft(m.linen,-.532,b+.453-h/2,z,.37,h,.038,.016,f);
    box(m.milk,-.532,b+.501-h,z-.021,.366,.031,.011,f);
  }
  soft(m.linen,-.532,b+.467,-.775,.371,.061,.092,.029,f);
  // Glass carafe with a short neck, tumbler, and a low brass tray.
  box(m.bronze,-.997,b+.56,.25,.198,.019,.349,f);
  drum(m.clear,-1.007,b+.662,.311,.058,.186,f,.061,12,true);
  drum(m.clear,-1.007,b+.782,.311,.061,.054,f,.027,12,true);
  drum(m.clear,-1.007,b+.844,.311,.027,.071,f,.026,12,true);
  drum(m.nickel,-1.007,b+.877,.311,.029,.011,f,.03,12,true);
  drum(m.clear,-.994,b+.624,.149,.045,.11,f,.046,10,true);
  drum(m.nickel,-.994,b+.679,.149,.046,.006,f,.047,10,true);
}

function luggageStand(k:Hotel,f:Face,b:number) {
  const {m,box,beam,soft}=k;
  for(const s of pair) {
    beam(m.walnut,[s*.337,b,-.193],[s*.337,b+.479,.193],.038,6,f);
    beam(m.walnut,[s*.308,b,.193],[s*.308,b+.479,-.193],.037,6,f);
    beam(m.nickel,[s*.279,b+.241,0],[s*.367,b+.241,0],.039,7,f);
    beam(m.walnut,[-.356,b+.477,.192*s],[.356,b+.477,.192*s],.04,6,f);
    box(m.iron,s*.219,b+.492,0,.074,.024,.389,f);
  }
  soft(m.seam,0,b+.593,0,.719,.183,.398,.044,f);
  soft(m.walnut,0,b+.737,0,.718,.104,.394,.043,f);
  for(const s of pair){
    box(m.bronze,s*.222,b+.684,.204,.064,.069,.022,f);
    box(m.timber,s*.222,b+.792,0,.051,.011,.336,f);
    box(m.seam,s*.109,b+.619,.232,.024,.023,.079,f);
  }
  beam(m.seam,[-.122,b+.617,.268],[.122,b+.617,.268],.031,8,f);
}

function voile(k:Hotel,f:Face,l:number,w:number,b:number,h:number,z:number) {
  const n=Math.ceil(w/.071), p=(i:number,y:number) =>
    f(l+w*i/n+.012*Math.sin(i*.527+y),y,z+Math.cos(i*2.34)*.041);
  for(let j=0;j<n;j++) {
    k.m.linen.quad(p(j,b),p(j,b+h),p(j+1,b+h),p(j+1,b));
  }
  k.box(k.m.iron,l+w*.5,b+h+.007,z,w+.11,.025,.103,f);
}

function balconyRoom(k:Hotel) {
  const {m,wall,box,drum}=k, b=second;
  wall(across(32.731,0,-pi/2),.32,8.76,b,third-.234,.173,m.plaster,[[5.886,7.051,b,b+2.43]],m.lime);
  box(m.lime,35.942,b+1.583,-8.783,6.565,3.158,.167);
  box(m.walnut,33.233,b+1.222,-7.048,1.16,2.426,.069);
  box(m.bronze,33.655,b+1.055,-6.985,.139,.038,.052);
  for(const z of [-5.87,-7.103]) box(m.walnut,32.65,b+1.245,z,.217,2.493,.069);
  box(m.walnut,32.659,b+2.462,-6.478,.221,.092,1.274);
  bedding(k,across(32.856,-3.024,-pi/2),b,third-b,false);
  // Wraparound curtains do not cover the opening onto the small balcony.
  voile(k,front,33.02,.47,b+.038,2.807,-.372);
  voile(k,east,1.787,.549,b+.046,2.731,-.404);
  voile(k,east,3.014,.443,b+.04,2.771,-.395);
  box(m.plaster,36.341,b+1.347,-8.617,.682,2.687,.103);
  box(m.walnut,36.334,b+.658,-8.426,.671,1.302,.326);
  for(const y of [.31,.54,.91]) box(m.linen,36.329,b+y,-8.239,.593,.057,.055);
  vanity(k,across(35.003,-7.942,pi),b);
  shower(k,across(37.833,-8.647),b);
  k.pane(m.clear,front,37.021,39.44,b+.031,b+2.689,-5.507);
  box(m.iron,37.017,b+1.359,-5.507,.027,2.698,.043);
  box(m.iron,38.235,b+2.68,-5.506,2.446,.032,.04);
  k.pane(m.clear,front,33.98,35.019,b+.03,b+2.689,-5.515);
  box(m.iron,35.022,b+1.359,-5.512,.028,2.691,.042);
  for(const x of [34.11,35.171,36.241,37.33,38.414])
    drum(m.lamp,x,third-.257,-7.415,.052,.047,front,.053,9);
  const seat=across(35.849,-1.267,2.494);
  sideChair(k,seat,b);
  drum(m.seam,35.436,b+.225,-1.823,.118,.426,front,.081,10);
  drum(m.milk,35.436,b+.46,-1.823,.268,.042,front,.264,13);
  box(m.iron,35.44,b+.494,-1.829,.239,.023,.118);
  box(m.seam,35.09,b+.394,-6.917,.715,.765,.461);
  for(let j=0;j<3;j++) k.soft(m.linen,35.065,b+.815+.088*j,-6.914,.499,.089,.342,.038);
  // A narrow viewing ledge is visible beyond the partly open steel door.
  box(m.soot,riverEdge(-7.079)+.182,b+.356,-7.079,.396,.685,.427);
  box(m.timber,riverEdge(-7.079)+.182,b+.706,-7.079,.399,.056,.435);
}

function bathRoom(k:Hotel) {
  const {m,box,wall,drum,beam}=k, b=fourth;
  // The wall behind this bed doubles as a low desk. The slot windows stand
  // at different depths because the retained Waima facade is oblique.
  const f=across(32.121,0,-pi/2);
  wall(f,.231,12.997,b,terrace-.336,.161,m.plaster,[
    [6.164,7.281,b,b+2.562],[2.787,3.817,b,b+2.493,m.walnut],
  ]);
  for(const z of [-5.71,-12.852]) {
    const r=riverEdge(z)-.176;
    box(m.lime,(r+32.088)/2,b+1.872,z,r-32.088,3.745,.178);
  }
  box(m.walnut,32.777,b+1.254,-5.97,1.144,2.52,.072);
  box(m.bronze,33.211,b+1.081,-6.034,.151,.038,.054);
  box(m.iron,32.008,b+2.572,-6.713,.216,.095,1.266);
  box(m.brick,32.227,b+1.766,-9.982,.085,3.48,4.711);
  bedding(k,across(33.824,-8.199,-pi/2),b,terrace-b,true);
  box(m.lime,35.266,b+1.766,-9.859,1.311,3.503,.11);
  box(m.walnut,35.297,b+.687,-9.729,1.154,1.351,.169);
  const tub=at(east,4.742,-.886);
  bowl(k,tub,b,1);
  box(m.soot,0,b+.317,.639,2.256,.631,.069,tub);
  bathAccessories(k,tub,b);
  luggageStand(k,across(37.041,-6.028,pi),b);
  vanity(k,across(34.997,-12.042,pi),b);
  shower(k,across(33.243,-12.647),b);
  k.pane(m.clear,front,32.242,34.606,b+.035,b+3.316,-10.184);
  box(m.iron,34.622,b+1.67,-10.185,.049,3.343,.044);
  k.pane(m.clear,front,36.878,38.898,b+.038,b+3.316,-9.891);
  box(m.iron,36.892,b+1.676,-9.893,.046,3.34,.046);
  for(const x of [32.906,35.13,37.127]) {
    drum(m.lamp,x,terrace-.368,-11.089,.051,.058,front,.054,8);
    drum(m.lamp,x,terrace-.368,-6.667,.051,.058,front,.054,8);
  }
  // A brass tripod by the east window, plus the black low reading chair.
  for(let i=0;i<3;i++){
    const a=i*2*pi/3;
    beam(m.iron,[37.771+.261*Math.cos(a),b,-6.394+.264*Math.sin(a)],[37.771,b+1.152,-6.394],.026);
  }
  drum(m.bronze,37.771,b+1.307,-6.394,.015,.333,front,.015,8);
  drum(m.shade,37.771,b+1.574,-6.394,.263,.289,front,.196,15,true);
  sideChair(k,across(37.982,-7.021,1.11),b);
  drum(m.seam,37.929,b+.211,-7.749,.171,.42,front,.132,11);
  drum(m.milk,37.929,b+.453,-7.749,.312,.061,front,.309,13);
  drum(m.walnut,37.911,b+.498,-7.751,.107,.027,front,.113,10);
  drum(m.milk,37.91,b+.556,-7.747,.044,.089,front,.056,11,true);
  voile(k,east,.28,.445,b+.093,3.449,-.359);
  box(m.iron,36.118,b+3.422,-8.66,5.527,.147,.124);
}

export function riverRooms(k:Hotel) {
  const {m,box,wall}=k;
  balconyRoom(k); bathRoom(k);
  // Recesses and doors to the rooms outside this visit keep the hall usable.
  // Services are on the landward side, between the stair and the lift.
  for(const y of [second,third,fourth]) {
    const hi=y===fourth?terrace:y+3.4;
    const len=hi-y-.231;
    const limit=y===second?8.809:y===third?5.671:13.008;
    const f=across(31.711,-15.642,pi/2);
    wall(f,0,15.642-limit,y,hi-.236,.145,m.lime,[[.858,1.957,y,y+2.379,m.walnut]]);
    box(m.walnut,31.548,y+1.132,-14.241,.153,2.293,.943);
    box(m.nickel,31.441,y+1.044,-14.003,.064,.048,.129);
    if(y!==fourth) box(m.lime,32.216,y+len/2,-limit,1.142,len,.161);
    for (const z of [-10.081,-12.144,-14.589]) {
      box(m.lamp,30.128,hi-.26,z,.336,.044,.063);
      box(m.iron,30.128,hi-.223,z,.393,.047,.109);
    }
  }
  // The tall slot over the desk is an interior window into the upper room.
  box(m.lime,17.292,southRoom+1.935,-3.563,.198,3.874,6.524);
  box(m.plaster,19.717,southRoom+1.916,-6.752,4.575,3.833,.143);
  box(m.timber,20.323,southRoom+.414,-4.63,.164,.833,2.524);
  k.soft(m.linen,19.369,southRoom+.494,-4.641,1.79,.359,2.12,.126);
  k.soft(m.milk,20.018,southRoom+.724,-4.663,.446,.316,1.622,.141);
  box(m.walnut,20.563,southRoom+.441,-5.832,.432,.889,.451);
  readingLamp(k,20.537,southRoom+.889,-5.838,.109);
  box(m.timber,19.627,southRoom+.748,-1.098,2.622,.09,.641);
  for(const x of [18.43,20.81]) box(m.walnut,x,southRoom+.368,-1.099,.056,.737,.489);
  box(m.lamp,20.577,southRoom+3.941,-4.681,.096,.086,.87);
}
