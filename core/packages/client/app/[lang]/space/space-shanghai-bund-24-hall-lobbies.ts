import type { Plan } from './space-shanghai-block';
import { backWall, frontWall } from './space-shanghai-bund-24-hall-fabric';
import { axis, entry, pi, rear, seq, side, sides, type Hall } from './space-shanghai-bund-24-hall-kit';
import { bowl } from './space-shanghai-bund-24-hall-vault';

function teakDoors(k:Hall) {
  const {m,box,span,rim}=k;
  const x=1.185;
  // The host's ashlar step ends 1.769 m behind the gate. Match its exact
  // level, right through the opening in the front of the masonry core.
  span(0,2*x,-.197,0,1.769,2.778,m.sand);
  for(const d of [1.851,2.692]) box(0,.002,d,2.36,.004,.047,m.blue);
  span(0,2*x,3.518,5.798,2.772,frontWall,m.sand);
  for (const s of sides) {
    const leaf=k.station(1.08*s,2.192,s*pi/2);
    leaf.box(0,.569,0,1.163,1.112,.134,m.oak);
    leaf.rim(0,.568,.052,.972,.872,.054,.048,m.ebony);
    leaf.rim(0,.568,.087,.889,.784,.014,.026,m.brass);
    leaf.box(0,1.109,.038,1.164,.093,.136,m.oak);
    leaf.rim(0,2.286,0,1.164,2.448,.075,.088,m.oak);
    leaf.rim(0,2.289,.057,1.062,2.314,.028,.053,m.ebony);
    leaf.pane(0,2.301,.045,1.025,2.263,m.clear);
    for (const h of [1.267,1.973]) leaf.box(s*.525,h,.127,.071,.078,.171,m.bronze);
    leaf.bar([s*.525,1.233,.202],[s*.525,2.011,.202],.049,m.brass);
    for (const h of [.188,1.24,2.898]) leaf.box(-s*.571,h,-.041,.086,.129,.161,m.bronze);

    const left=s*(side+x)/2, width=side-x+.002;
    span(left,width,-.055,5.788,2.779,frontWall,m.sand);
    span(left,width,-.033,.832,2.861,frontWall+.06,m.ink);
    box(s*1.278,1.769,2.851,.191,3.549,.389,m.oak);
    // The two side pairs remain closed. Show their inside lining only.
    const u=s*axis;
    box(u,1.861,2.993,2.681,3.711,.167,m.ebony);
    rim(u,1.885,3.043,2.92,3.839,.126,.159,m.stone);
    for (const t of sides) {
      const a=u+.619*t;
      box(a,.652,3.111,1.125,1.234,.114,m.oak);
      rim(a,.661,3.153,.976,.946,.052,.055,m.bronze);
      box(a,2.366,3.088,1.076,2.148,.047,m.frost);
      rim(a,2.363,3.098,1.214,2.362,.081,.071,m.oak);
      box(u+.123*t,1.58,3.216,.034,.668,.119,m.brass);
      box(u+.123*t,1.299,3.156,.083,.064,.118,m.bronze);
      box(u+.123*t,1.877,3.156,.083,.064,.118,m.bronze);
    }
    box(u,4.271,3.034,2.317,.907,.196,m.black);
    for(let j=-3;j<=3;j++) box(u+j*.308,4.27,3.14,.035,.789,.049,m.bronze);
  }
  box(0,3.618,2.95,2.817,.217,.224,m.oak);
  box(0,3.749,3.002,2.943,.068,.279,m.brass);
  rim(0,4.144,2.969,2.549,.649,.079,.068,m.stone);
}

function lobbyCoffer(k:Hall,d:number,depth:number,wide:boolean) {
  const {m,rect,box,slab}=k;
  const y=5.368;
  const end=wide?side:5.734;
  const outer:Plan=[[-side,d-depth/2],[end,d-depth/2],[end,d+depth/2],[-side,d+depth/2]];
  const hole:Plan=[[-1.603,d-1.782],[1.603,d-1.782],[1.603,d+1.782],[-1.603,d+1.782]];
  slab(outer,y,.173,m.alabaster,[hole]);
  box(0,5.734,d,3.537,.506,3.918,m.alabaster);
  rect(0,5.322,d,3.287,3.649,.094,.121,m.bronze);
  rect(0,5.436,d,3.146,3.503,.058,.137,m.brass);
  rect(0,5.467,d,2.917,3.237,.052,.059,m.sand);
  for (let i=-2;i<=2;i++) box(0,5.463,d+i*.529,2.595,.047,.023,m.sand);
  for(const s of sides) {
    const a=s*2.647;
    box(a,5.297,d,.757,.159,depth,m.alabaster);
    box(s*3.068,5.246,d,.147,.256,depth,m.shadow);
    box(s*3.061,5.117,d,.162,.086,depth,m.brass);
    for(let i=-4;i<=4;i++) {
      box(a,5.205,d+.706*i,.374,.031,.366,m.opal);
      box(.706*i,5.339,d+3.424*s,.371,.074,.332,m.opal);
    }
    box(0,5.171,d+s*3.793,6.167,.359,.189,m.brass);
    box(0,5.011,d+s*3.694,6.164,.057,.077,m.opal);
    for (let i=-9;i<=9;i++) box(i*.307,5.17,d+s*3.693,.18,.17,.033,m.bronze);
    box(0,5.006,d+s*3.806,6.91,.042,.296,m.bronze);
  }
  for(const x of wide?[-7.718,7.718]:[-7.718]) {
    for(const t of sides) {
      rect(x,5.313,d+t*1.726,6.301,3.321,.247,.139,m.sand);
      rect(x,5.344,d+t*1.726,5.752,2.788,.052,.056,m.brass);
    }
    bowl(k,x,d,4.433,5.361,.735);
  }
  bowl(k,0,d,4.652,5.467,.821);
}

function shaft(k:Hall,x:number,z:number,r:number) {
  const {m,lathe,beam,box}=k;
  box(x,.095,z,r*2.53,.213,r*2.53,m.ink);
  lathe(x,z,[[1.194*r,.168],[r*1.196,.278],[1.083*r,.341],[r,.351],
    [r,4.813],[1.139*r,4.89],[1.184*r,4.977],[1.36*r,5.084],[1.36*r,5.132]],m.stone,16);
  lathe(x,z,[[r*1.02,4.766],[r*1.111,4.79],[r*1.117,4.855]],m.alabaster,16);
  for(let i=0;i<12;i++) {
    const t=i*pi/6, u=x+r*Math.cos(t),d=z+r*Math.sin(t);
    beam([u,.358,d],[u,4.795,d],.022,m.floor);
  }
  box(x,5.149,z,r*2.883,.137,r*2.883,m.stone);
  box(x,5.277,z,r*3.151,.159,r*3.151,m.alabaster);
}

// The ICBC publication shows this fluted order, stepped lintel, two carved
// jambs and a polished dark double door. Model only its public-facing side.
function carvedDoor(k:Hall) {
  const {m}=k;
  const e=k.station(0,backWall,pi);
  const {box,rim,carve,medal,bar}=e;
  box(0,2.519,.058,3.377,5.065,.217,m.stone);
  box(0,2.786,.121,3.008,3.074,.201,m.shadow);
  box(0,1.416,.247,2.092,2.842,.182,m.ebony);
  for(const s of sides) {
    box(.452*s,1.416,.335,.894,2.838,.086,m.oak);
    rim(.448*s,1.422,.362,.809,2.627,.057,.062,m.ebony);
    box(.111*s,1.266,.429,.026,.323,.111,m.bronze);
    const v=1.149*s;
    box(v,1.402,.347,.466,2.842,.351,m.sand);
    box(1.51*s,2.328,.222,.138,4.63,.179,m.alabaster);
    for(let j=0;j<22;j++) e.pane(1.534*s,.173+.204*j,.321,.152,.035,m.shadow);
    for (let j=0;j<3;j++) {
      const h=.616+j*.836;
      carve([[v-.179,h+.229],[v-.119,h-.161],[v,h-.304],[v+.118,h-.16],
        [v+.188,h+.224],[v+.092,h+.309],[v-.098,h+.305]],.495,.081,m.sand);
      for (const t of sides) {
        bar([v+.019*t,h+.122,.606],[v+.154*t,h+.176,.594],.037,m.floor);
        medal(v+.086*t,h+.067,.586,.047,.018,.031,m.bronze,8);
        bar([v+.121*t,h-.178,.587],[v+.048*t,h-.248,.592],.031,m.shadow);
      }
      box(v,h-.025,.588,.054,.136,.077,m.alabaster);
      medal(v,h-.128,.598,.067,.018,.025,m.shadow,8);
    }
    for(const y of [.211,2.714]) box(v,y,.382,.534,.122,.386,m.stone);
    box(v,3.25,.302,.477,.563,.269,m.sand);
    box(v,3.523,.359,.518,.115,.351,m.alabaster);
  }
  for (const [w,y,h,t,mat] of [
    [2.85,2.889,.171,.536,m.sand],[2.86,3.015,.099,.599,m.alabaster],
    [1.821,3.27,.458,.318,m.sand],[2.954,3.691,.178,.521,m.sand],
    [3.08,3.821,.094,.65,m.alabaster],[3.13,3.922,.142,.622,m.sand],
    [3.195,4.039,.077,.711,m.floor],
  ] as const) box(0,y,t/2,w,h,t,mat);
  for(let j=-10;j<=10;j++) box(j*.144,3.729,.516,.098,.097,.092,m.alabaster);
  for(let j=-8;j<=8;j++) {
    const u=j*.137;
    bar([u-.066,2.928,.552],[u,2.857,.553],.026,m.floor);
    bar([u+.066,2.928,.552],[u,2.857,.553],.026,m.floor);
  }
}

function stairs(k:Hall) {
  const {m,box,beam,station}=k;
  const bottom=44.083, n=12, step=.313, rise=.171, h=n*rise, run=n*step;
  const half=bottom+run;
  const x=7.318, right=9.733, w=2.003, gap=right-x-w;
  // Enclose the short return bay. The staff door ends the public route.
  box(5.82,6.225,45.661,.259,1.827,9.37,m.sand);
  box(8.835,7.131,45.663,6.352,.207,9.497,m.alabaster);
  box(right,h+(h+2.78)/2,42.077,w+.524,h+2.78,.32,m.stone);
  box(right,h*2+1.119,42.239,1.574,2.236,.094,m.ebony);
  k.rim(right,h*2+1.132,42.283,1.679,2.345,.129,.11,m.sand);
  for(const s of sides) {
    box(right+s*.349,h*2+1.107,42.293,.642,2.056,.042,m.oak);
    box(right+s*.078,h*2+1.016,42.353,.042,.439,.114,m.brass);
  }
  box((x+right)/2,h/2,(half+backWall)/2,2*w+gap,h,backWall-half,m.sand);
  box(right,h*2-.136,(42.093+bottom)/2,w,.272,bottom-42.093,m.stone);
  box(right,h*2-.031,(42.106+bottom)/2,w+.044,.065,bottom-42.103,m.floor);
  for (const s of sides) {
    const u=s<0?x:right;
    const d=s<0?bottom:half;
    const b=s<0?0:h;
    const section:Plan=[[-d,0]];
    for(let i=0;i<n;i++) {
      const v=d-s*i*step, high=b+(i+1)*rise;
      section.push([-v,high],[-v+s*step,high]);
      box(u,high-.031,v-s*.034,w+.036,.061,.09,m.ink);
      box(u,high+.001,v-s*.099,w-.01,.004,.018,m.bronze);
    }
    section.push([-d+s*run,0]);
    station(u-w/2,0,-pi/2).carve(section,0,w,m.sand);
    for (const edge of sides) {
      const v=u+edge*(w/2-.054);
      const begin=b+1.041;
      beam([v,begin,d],[v,begin+h,d-s*run],.084,m.oak);
      for(const offset of [.181,.933]) beam([v,b+offset,d],[v,b+offset+h,d-s*run],.036,m.black);
      for(let i=0;i<n*2;i++) {
        const q=(i+.293)/2;
        const start=b+(Math.floor(q)+1)*rise;
        const p=d-s*q*step;
        box(v,(begin+q*rise+start)/2,p,i%6?.023:.041,begin+q*rise-start+.034,.031,m.black);
        if(!(i%6)) box(v,begin+q*rise-.224,p,.072,.082,.072,m.bronze);
      }
      box(v,begin-.486,d,.073,1.077,.073,m.black);
      k.bead(v,begin+.048,d,.067,.089,.067,m.bronze,8);
      box(v,begin+h-.49,d-s*run,.066,1.107,.066,m.black);
    }
  }
  // Bridge the small well between the returns with one continuous rail.
  beam([x+w/2-.054,h+1.041,half],[right-w/2+.054,h+1.041,half],.084,m.oak);
  for(const s of sides) {
    const u=right+s*(w/2-.054);
    box(u,h*2+1.041,43.186,.083,.084,1.798,m.oak);
    for(const j of seq(11)) box(u,h*2+.516,42.343+j*.157,.03,1.032,.027,m.black);
    const edge=s<0?x-w/2+.054:right+w/2-.054;
    const z=(half+backWall-.114)/2,depth=backWall-.114-half;
    box(edge,h+1.041,z,.083,.084,depth,m.oak);
    box(edge,h+.132,z,.044,.038,depth,m.black);
    for(const j of seq(13)) box(edge,h+.528,half+.169*(j+1),.039,1.056,.039,m.black);
  }
  // The return carries a buff stone facing and the black stair nosing
  // follows it round to both landings.
  box(right,.146,bottom-.019,w,.292,.098,m.ink);
  box(right,1.843,bottom-.023,w,.064,.079,m.bronze);
  for (let j=1;j<=5;j++) k.station(right,bottom,pi).pane(0,.315*j,.037,w-.046,.009,m.shadow);
  for (let j=1;j<=10;j++) k.station(8.474,backWall,pi).pane(0,1.109+j*.479,.016,5.706,.011,m.shadow);
  const window=station(side,48.358,pi/2);
  window.box(0,4.462,.122,1.904,3.747,.189,m.white);
  window.rim(0,4.462,.189,1.965,3.824,.137,.133,m.stone);
  for (const s of sides) window.box(s*.281,4.462,.231,.045,3.636,.091,m.black);
  for (let i=-1;i<=1;i++) window.box(0,4.654+i*.891,.236,1.731,.056,.086,m.black);
  for (let i=0;i<3;i++) box(8.563,6.998,43.57+i*2.428,.148,.069,.148,m.bulb);
}

export function lobbies(k:Hall) {
  const {m,box}=k;
  teakDoors(k);
  box(0,3.612,backWall+.123,side*2,7.462,.266,m.sand);
  box(0,.462,backWall-.002,side*2,.942,.242,m.ink);
  for(const s of sides) {
    shaft(k,s*3.333,5.178,.313);
    shaft(k,s*3.333,9.007,.313);
    shaft(k,s*3.243,42.684,.318);
    shaft(k,s*2.632,49.851,.274);
    shaft(k,s*4.748,49.719,.303);
  }
  lobbyCoffer(k,(frontWall+entry)/2,entry-frontWall+.034,true);
  lobbyCoffer(k,(rear+backWall)/2,backWall-rear+.029,false);
  carvedDoor(k);
  stairs(k);
}
