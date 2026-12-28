import { localFace } from './space-shanghai-block';
import { band, bearing, cross, degree, face, point, sides, start, sweep, turned, upper, zero, type Hall } from './space-shanghai-pearl-museum-kit';

// The cladding cylinder is sampled from north on a 5 degree grid, while
// the stone entrance axes follow the shafts. Join its actual cut vertices
// to straight sliders instead of extending the glass across the threshold.
function entrance({ m, box, sign }: Hall, t: number, high = false) {
  const f=face(t,24.35), level=high?upper:zero, head=high?6.12:3.50;
  const mid=(level+head)/2, height=head-level;
  const edge=high ? [ -20,-35 ] : [ 0,-15 ];
  const delta=high ? start-.34 : start;
  const finish=high ? m.steel : m.iron;
  const clear=high ? 1.85 : 1.986;
  for (const s of sides) {
    const a=edge[s<0?0:1]*degree-delta;
    const x=-Math.sin(a)*24.4, d=Math.cos(a)*24.4-24.35;
    const lo=level+.037, hi=head-.039;
    const jamb=s*(clear+.086);
    m.glass.quad(f(x,lo,d),f(x,hi,d),f(jamb,hi,.002),f(jamb,lo,.002));
    box(f,finish,jamb,mid,.002,.134,height,.23);
    box(f,m.steel,s*(clear+.01),mid,.015,.045,height,.236);
    box(f,m.brass,s*(clear+.06),mid,.137,.021,height-.123,.019);
    const parked=s*(clear+.362);
    // Staggered, parked leaves and recessed handles, with an uninterrupted
    // free opening under the operator. The old outer jambs stay in place.
    m.glass.quad(f(jamb,lo+.11,-.14),f(parked,lo+.11,-.14),
      f(parked,hi-.2,-.14),f(jamb,hi-.2,-.14));
    box(f,m.iron,parked,mid,-.14,.039,height-.16,.058);
    box(f,m.steel,jamb,level+1.07,-.25,.052,.38,.047);
    for (const h of [level+.886,level+1.253]) box(f,m.steel,jamb,h,-.181,.037,.032,.128);
    if (high) {
      const jambAtCut=face(t+a/degree,24.46);
      box(jambAtCut,m.steel,0,3.65,0,.044,.349,.522);
    }
  }
  box(f,finish,0,head-.11,.002,2*clear+.115,.215,.277);
  box(f,m.cool,0,head-.169,.153,2*clear-.153,.023,.057);
  box(f,m.iron,0,head-.13,.189,.357,.105,.05);
  box(f,m.steel,0,level+.008,.003,clear*2,.016,.294);
  if (!high) {
    box(f,m.floor,0,.186,1.953,4.13,.121,4.292);
    box(f,m.iron,0,.255,-.858,3.78,.025,1.34);
    for (let j=-5;j<=5;j++) box(f,m.steel,0,.269,-.858+j*.112,3.563,.005,.012);
    box(f,m.enamel,0,3.495,1.715,5.86,.154,2.839);
    for (const u of [-2.21,-1.28,1.28,2.21])
      turned(m.cool,f,u,2.55,[[0,3.4],[.093,3.4],[.104,3.421]],10);
    if (t===0) {
      box(f,m.iron,0,4.359,3.289,6.391,.803,.274);
      box(f,m.steel,0,4.786,3.294,6.514,.061,.337);
      sign(f,m.cool,'0M',-2.283,4.373,3.429,1.03,.438);
      sign(f,m.light,'商业中心',.583,4.384,3.429,2.711,.51);
    }
  } else {
    // This tongue reaches the 3.17 m top landing of the right-hand flight.
    box(f,m.flags,0,upper-.081,-.128,4.315,.177,1.39);
    box(f,m.iron,0,5.886,.282,4.64,.425,.295);
    sign(f,m.cool,'ENTRANCE',0,5.886,.431,2.32,.241);
  }
}

function ground({ m, box }: Hall) {
  // Breccia and dark inlay courses share their topological edges. No
  // ground quad or threshold interferes with the entrance stairs.
  const bands = [
    [0,2.5,m.iron],[2.5,2.78,m.stone],[2.78,2.865,m.brass],[2.865,4.15,m.floor],
    [4.15,4.27,m.iron],[4.27,4.37,m.stone],[4.37,4.415,m.brass],[4.415,13.84,m.floor],
    [13.84,13.933,m.iron],[13.933,14.24,m.stone],[14.24,14.29,m.brass],[14.29,24.28,m.floor],
  ] as const;
  for (const [a,b,mat] of bands) {
    if (a===0) {
      for(let i=0;i<90;i++) mat.triangle([0,zero,0],point((i+1)*4,b,zero),point(i*4,b,zero));
    } else sweep(mat,0,360,[[b,zero],[a,zero]]);
  }
  sweep(m.iron,0,360,[[24.28,.098],[24.28,zero]]);
  for (let i=0;i<24;i++) box(face(i*15+7.5,9.125),m.stone,0,zero+.002,0,.039,.005,9.36);
}

function doorHall({ m, box, sign }: Hall) {
  // The old mast carries an octagonal rail pattern outside a round lift.
  // Continue only the missing length below y=9; use two curved leaf pairs.
  sweep(m.glass,0,360,[[2.45,zero+.08],[2.45,9]],48);
  for (let i=0;i<8;i++) {
    const f=face(-start/degree+i*45,2.52);
    box(f,m.steel,0,(9+zero)/2,0,.118,9-zero,.139);
    box(f,m.cool,0,5.81,.078,.031,5.79,.026);
  }
  for (const h of [zero+.045,2.59,3.09,5.64,8.72]) {
    band(m.iron,0,360,2.312,2.552,h-.041,h+.051,48);
    sweep(m.steel,0,360,[[2.555,h-.025],[2.555,h+.023]],48);
  }
  for (const t of [60,240]) {
    for (const s of sides) {
      const from=s===1?t+.43:t-24, to=s===1?t+24:t-.43;
      sweep(m.glass,from,to,[[2.58,zero+.093],[2.58,2.567]],7);
      for(const x of [from,to]) box(face(x,2.58),m.steel,0,1.437,0,.047,2.292,.065);
      for(const y of [zero+.126,1.123,2.511]) band(m.steel,from,to,2.559,2.614,y-.028,y+.026,7);
    }
    band(m.enamel,t-28,t+28,2.362,2.693,2.622,3.042,15);
    band(m.cool,t-26.5,t+26.5,2.687,2.711,2.672,2.715,15);
    box(face(t,2.715),m.iron,0,2.867,0,1.007,.273,.138);
    sign(face(t,2.715),m.cool,'0M',0,2.863,.071,.489,.16);
  }
  // Old inclined forks terminate above the visitor lanes. A suspended
  // light below each foot preserves the clear floor and the original tube.
  for(const t of [60,180,300]) {
    const f=face(t,9.478);
    turned(m.steel,f,0,0,[[0,3.421],[1.192,3.421],[1.271,3.49],[1.25,3.623],[0,3.623]],24);
    turned(m.cool,f,0,0,[[.84,3.423],[.858,3.394],[1.156,3.394],[1.177,3.423]],24);
    turned(m.shell,f,0,0,[[0,3.379],[.74,3.395],[.801,3.419]],20);
    for(let j=0;j<3;j++) {
      const a=2*Math.PI*j/3,z=.941*Math.cos(a),x=.941*Math.sin(a);
      m.steel.strut(f(x,3.617,z),f(x,5.07-z*.86,z),.051,6);
    }
  }
  // The suspended projection surface is continuous around the three
  // existing structural tubes. The seam at its crown clears the lift.
  sweep(m.shell,0,360,[[2.55,8.891],[4.4,8.89],[8.97,8.57],[13.8,7.93],[16.4,7.19],[20.97,6.707]]);
  for (const [r,h] of [[2.744,8.827],[13.86,7.867],[16.39,7.118]]) {
    sweep(m.steel,0,360,[[r-.088,h+.078],[r-.083,h],[r+.084,h],[r+.084,h+.08]]);
    sweep(m.cool,0,360,[[r-.051,h-.004],[r+.051,h-.004]]);
  }
  sweep(m.enamel,0,360,[[20.97,6.707],[24.25,6.707]]);
  for (let i=0;i<30;i++) {
    const f=face(i*12+6,15.55,true);
    box(f,m.iron,0,7.026,.055,.38,.167,.59);
    box(f,m.steel,0,7.241,-.064,.119,.292,.11);
    box(f,m.cool,0,7.061,.368,.097,.086,.034);
  }
  for (let i=0;i<36;i++) {
    const t=i*10+5;
    m.enamel.strut(point(t,13.94,7.814),point(t,16.27,7.161),.065);
    m.enamel.strut(point(t,16.54,7.134),point(t,20.89,6.68),.061);
  }
}

function balcony({ m, box }: Hall, a:number, b:number, r:number) {
  const n=Math.ceil((b-a)*degree*r/1.4);
  sweep(m.glass,a,b,[[r,upper+.112],[r,upper+1.023]],n);
  sweep(m.steel,a,b,[[r+.09,upper-.156],[r-.075,upper-.156],[r-.075,upper+.105],[r+.083,upper+.105]],n);
  band(m.brass,a,b,r-.053,r+.049,upper+1.018,upper+1.076,n);
  for (let i=0;i<=n;i++) box(face(a+(b-a)*i/n,r),m.steel,0,upper+.557,0,.039,.945,.054);
}

function radialRail({ m, box }: Hall,t:number, lo:number, hi:number) {
  const n=Math.ceil((hi-lo)/1.31);
  const f=face(t,(lo+hi)/2), width=hi-lo;
  for(let i=0;i<=n;i++) box(f,m.steel,0,upper+.52,-width/2+i*width/n,.052,1.09,.045);
  box(f,m.steel,0,upper+.035,0,.114,.112,width);
  box(f,m.brass,0,upper+1.054,0,.086,.073,width);
  m.glass.quad(f(0,upper+.093,-width/2),f(0,upper+1.02,-width/2),
    f(0,upper+1.02,width/2),f(0,upper+.093,width/2));
}

function ascent(k:Hall) {
  const {m,box,sign}=k;
  band(m.floor,-44,39,14.1,23.83,upper-.215,upper,83);
  band(m.floor,30,47,5.9,14.1,upper-.215,upper,17);
  balcony(k,-44,30,14.134);
  balcony(k,39,47,14.061);
  balcony(k,30,47,5.943);
  radialRail(k,-43.87,14.15,23.79);
  radialRail(k,38.91,14.137,23.79);
  radialRail(k,46.86,5.93,14.05);
  radialRail(k,30.07,5.93,6.67);
  radialRail(k,30.07,9.26,14.08);
  // The low-glare lift reveal is tangent to the existing east cylinder.
  const [x,,z]=point(0,9.1,0), [u,,v]=point(120,4.59,0);
  const f=localFace(x+u,z+v,bearing(30));
  for (const s of sides) {
    box(f,m.steel,s*.504,upper+1.16,-.059,1.001,2.322,.106);
    box(f,m.iron,s*1.125,upper+1.187,-.045,.211,2.374,.37);
    box(f,m.light,s*1.116,upper+1.219,.146,.03,2.284,.02);
    box(f,m.steel,s*1.232,upper+1.19,-.19,.054,2.38,.616);
  }
  box(f,m.iron,0,upper+2.585,-.081,2.521,.447,.383);
  box(f,m.steel,0,upper+2.811,-.209,2.607,.056,.673);
  sign(f,m.cool,'1  ELEVATOR',0,upper+2.594,.113,1.557,.217);
  box(f,m.steel,1.338,upper+1.327,-.054,.178,.417,.24);
  box(f,m.ink,1.339,upper+1.329,.074,.132,.324,.024);
  for(const v of [-1,1]) {
    box(f,v===1?m.cool:m.steel,1.338,upper+1.33+.069*v,.092,.062,.046,.023);
  }
  // The back wall of the queue faces the gallery entrance wall, separated
  // from the stair landing by a glazed safety rail. Point to the east core.
  const board=cross(42,18.956);
  box(board,m.steel,0,5.033,.167,5.112,1.234,.18);
  box(board,m.iron,0,5.033,.276,5.047,1.163,.077);
  box(board,m.cool,0,5.572,.324,4.951,.019,.022);
  sign(board,m.cool,'263M',-.692,5.052,.317,2.291,.632);
  box(board,m.light,1.328,5.057,.331,.792,.127,.038);
  for(const s of sides) m.light.strut(board(1.495,5.057+s*.31,.328),board(1.834,5.057,.328),.126);
  // Short return queues leave both the approach and the atrium view free.
  for (let j=0;j<4;j++) {
    const r=15.468+j*1.749, a=j%2?-7.16:-11.91, b=j%2?14.1:9.3;
    const n=5;
    for (let i=0;i<=n;i++) {
      const post=face(a+(b-a)*i/n,r);
      turned(m.steel,post,0,0,[[.167,upper],[.151,upper+.029],[.028,upper+.051],[.028,upper+.89],
        [.048,upper+.894],[.048,upper+.971],[0,upper+.971]],8);
    }
    sweep(m.lake,a,b,[[r-.009,upper+.911],[r-.009,upper+.846]],n);
    sweep(m.lake,a,b,[[r+.009,upper+.846],[r+.009,upper+.911]],n);
  }
  for(const a of [-32,-28,-24,-3,3,12,22,32]) {
    const f=face(a,22.85);
    turned(m.stone,f,0,0,[[.271,upper],[.345,upper+.563],[.296,upper+.578],[.293,upper+.482],[0,upper+.482]],10);
    for(let i=0;i<11;i++) {
      const p=i*2.4, h=upper+1.05+.37*Math.sin(4*i), radial=.35+.084*Math.cos(p);
      const leaf=(j:number,s:number)=>f(radial*j*Math.cos(p)-s*Math.sin(p),upper+.483+(h-upper-.483)*j+.171*Math.sin(j*Math.PI),
        radial*j*Math.sin(p)+s*Math.cos(p));
      m.jade.triangle(leaf(0,0),leaf(.54,-.087),leaf(.54,.087));
      m.jade.triangle(leaf(.54,-.087),leaf(1,0),leaf(.54,.087));
    }
  }
}

export function visitorHall(k: Hall) {
  ground(k);
  for(const t of [0,120,240]) entrance(k,t);
  entrance(k,-.34/degree,true);
  doorHall(k);
  ascent(k);
}
