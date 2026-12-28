import { localFace, type Face } from './space-shanghai-block';
import { box, collar, core, pair, sheet, shift, type Arrival } from './space-shanghai-ifc-arrival-kit';
import { kiosk, mark, reception } from './space-shanghai-ifc-arrival-art';

// The two public faces meet at a right angle in the developer's lobby
// photograph. Their doorways lead to separate banks, not intersecting tubes.
export function banks(k: Arrival) {
  const north=localFace(0,-core,Math.PI), west=localFace(-core,0,Math.PI/2);
  bank(k,north,-1.38,true);
  bank(k,west,1.314,false);
  reception(k,shift(north,5.91,1.904));
  kiosk(k,shift(west,8.829,1.015,-.14));
  mark(k,shift(north,6.064,0));
  mark(k,shift(west,6.685,0));
}

function bank(k: Arrival, f: Face, center: number, high: boolean) {
  const {m,sign}=k;
  const half=1.934, trim=2.516;
  const a=shift(f,center,0);
  for (const s of pair) {
    const end=core*s;
    const start=center+trim*s;
    const w=Math.abs(end-start);
    box(m.stone,f,(start+end)/2,4.564,-.129,w,8.729,.263);
    box(m.shadow,f,(start+end)/2,.312,.038,w,.204,.088);
    fields(k,f,Math.min(start,end)+.153,Math.max(start,end)-.153);
    // The backlighting lives behind the stone with both the upturned lip
    // and the shadow gap visible when looking down the long side.
    for (const u of [start+.145*s,end-.145*s]) {
      box(m.warm,f,u,4.396,.066,.059,7.438,.042);
    }
    for (const h of [.683,8.12]) box(m.warm,f,(start+end)/2,h,.071,w-.24,.056,.042);
    box(m.onyx,a,s*(half+trim)/2,3.646,.087,trim-half,6.879,1.217);
    box(m.onyx,a,s*(half+trim)/2,7.42,.083,trim-half,.664,1.211);
    box(m.smoke,a,s*(half+.036),3.589,.075,.081,6.769,1.112);
    box(m.brass,a,s*(half+.013),3.597,.646,.037,6.774,.061);
    // Sloped mirror returns inside the portal, just past the brighter face.
    box(m.onyx,a,s*1.973,3.459,-.746,.237,6.519,.623);
    box(m.black,a,s*1.856,3.441,-.814,.042,6.497,.165);
  }
  box(m.onyx,a,0,7.418,.091,2*half+.004,.678,1.219);
  box(m.stone,a,0,8.354,-.161,2*trim,1.208,.332);
  box(m.warm,a,0,7.779,.055,2*trim,.037,.152);
  m.smoke.quad(a(-half,7.078,.677),a(-half,6.736,-.843),a(half,6.736,-.843),a(half,7.078,.677));
  box(m.black,a,0,7.115,-.551,3.907,.719,.444);
  box(m.brass,a,0,7.069,.652,3.941,.041,.071);
  box(m.shadow,a,0,.218,.08,3.876,.018,.981);
  box(m.nickel,a,0,.232,.571,3.84,.012,.047);
  if(high) sign(a,3.347,3.368,.357,'43-57',1.139,.256,m.smoke,.029);
  else sign(a,3.177,3.34,.362,'L1',.51,.273,m.smoke,.033);
  directory(k,shift(a,-3.349,.484),high);
  turnstiles(k,a);
  liftHall(k,a);
}

// The light catches four slightly irregular horizontal courses. Each piece
// has a recessed lower return, a sloping side and a broad flat polished bed.
function fields({m}: Arrival, f: Face, left: number, right: number) {
  const n=Math.round((right-left)/1.025), width=(right-left)/n;
  const lo=.694, rise=(8.106-lo)/4;
  for(let i=0;i<n;i++) for(let j=0;j<4;j++) {
    const a=left+width*i+.005, b=left+width*(i+1)-.005;
    const y=lo+rise*j+.006, h=lo+rise*(j+1)-.006;
    const hand=(i+j)%3, side=(i%2 ? 1 : -1);
    const depth=.242+.063*Math.cos(2.083*i+1.441*j);
    const l=a+(side===1?.127:.018), r=b-(side===-1?.126:.018);
    const z0=hand===1 ? .153 : depth, z1=hand===1 ? depth : .207;
    const lt=f(l,h-.113,z1), lb=f(l,y+.138,z0), rt=f(r,h-.113,z1), rb=f(r,y+.138,z0);
    const a0=f(a,y,.087),a1=f(a,h,.087),b0=f(b,y,.087),b1=f(b,h,.087);
    m.cream.quad(lt,lb,rb,rt,l,h,r,y);
    m.cream.quad(a1,a0,lb,lt,a,h,l,y);
    m.cream.quad(rt,rb,b0,b1,r,h,b,y);
    m.stone.quad(a1,lt,rt,b1);
    m.stone.quad(lb,a0,b0,rb);
    // Close the two external reveals so that a grazing view never sees
    // the slab orbiting the core wall.
    if (!i) m.stone.quad(f(a,h,0),f(a,y,0),a0,a1);
    if (i===n-1) m.stone.quad(b1,b0,f(b,y,0),f(b,h,0));
  }
}

function directory({m,sign}: Arrival, f: Face, high: boolean) {
  box(m.nickel,f,0,.481,0,.525,.539,.192);
  box(m.smoke,f,0,.723,.002,.557,.064,.214);
  box(m.glass,f,0,1.297,0,.511,1.117,.037);
  for(const u of [-.243,.243]) box(m.nickel,f,u,1.295,.03,.013,1.101,.024);
  sign(f,0,1.706,.027,high?'43-57':'L1',high?.383:.164,.089,m.black,.009);
  for(const h of [.957,1.226,1.505]) {
    box(m.nickel,f,0,h,.03,.441,.009,.014);
    for(let i=0;i<3;i++) box(i===0?m.smoke:m.shadow,f,-.03+.026*i,h-.068+.026*i,.035,.257+.035*i,.012,.01);
  }
  sign(f,.084,.594,.106,'ifc',.142,.083,m.black,.008);
}

function turnstiles({m}: Arrival, a: Face) {
  const positions=[-1.812,-.758,.097,.951,1.805];
  for(const [i,u] of positions.entries()) {
    const f=shift(a,u,1.331);
    for(const d of [-.688,.688]) {
      collar(m.nickel,f,0,.765,d,.087,1.088,14);
      collar(m.smoke,f,0,1.283,d,.09,.122,14);
      collar(m.black,f,0,1.354,d,.086,.028,14);
      collar(m.nickel,f,0,.263,d,.093,.068,14);
    }
    box(m.black,f,0,1.314,0,.17,.104,1.396);
    box(m.nickel,f,0,.303,0,.106,.087,1.397);
    sheet(m.glass,shift(f,0,0,Math.PI/2),0,.804,0,1.303,.887);
    for(const side of pair) box(m.nickel,f,.064*side,.816,-.056,.025,.914,.142);
    box(m.screen,f,0,1.375,.536,.128,.019,.188);
    const go=i<=1;
    const accent=go?m.emerald:m.red;
    for (const s of pair) {
      accent.strut(f(.034*s,1.387,.568),f(go?0:-.034*s,1.387,.502),.011,5);
    }
    if (go) m.emerald.strut(f(0,1.387,.502),f(0,1.387,.606),.013,5);
    box(accent,f,0,1.235,.78,.081,.024,.013);
  }
  for(let i=0;i<positions.length-1;i++) {
    // The wider first lane has both glazed leaves parked along the rail.
    const w=(positions[i+1]-positions[i])/2-.096;
    for(const s of pair) {
      const pivot=positions[i+(s===1?0:1)]+.085*s;
      const leaf=shift(a,pivot,1.271,i===0 ? s*1.491 : 0);
      sheet(m.glass,leaf,s*w/2,.775,0,w,.787);
      box(m.nickel,leaf,s*w/2,1.177,0,w,.017,.019);
      box(m.nickel,leaf,s*w,.771,0,.013,.787,.017);
    }
  }
}

function liftHall(k: Arrival, a: Face) {
  const {m}=k;
  const pitch=2.612, end=8.787;
  // The lift run has its own hard tread and three opposing recessed pairs.
  box(m.shadow,a,0,.185,-4.741,3.996,.048,8.842);
  for (let j=0;j<8;j++) {
    for (const s of pair) {
      const d=-.952-j*1.041;
      box(m.polish,a,.864*s,.212,d,1.721,.012,1.034);
      box(m.grain,a,1.819*s,.211,d,.18,.012,1.034);
    }
  }
  for(const s of pair) {
    const wall=shift(a,s*1.851,-(end-1.5*pitch),s*Math.PI/2);
    for(const i of [-1,0,1]) lift(k,shift(wall,i*pitch,0));
  }
  box(m.stone,a,0,3.486,-end-.096,4.019,6.573,.22);
  for (let j=0;j<7;j++) {
    for(const side of pair) {
      box(m.cream,a,.902*side,.689+j*.925,-end+.024,1.79,.91,.063);
    }
  }
  box(m.smoke,a,0,2.792,-end+.084,1.452,.901,.085);
  box(m.screen,a,0,2.798,-end+.139,1.336,.79,.031);
  for(let j=0;j<8;j++) {
    const h=.103+.177*(1+Math.sin(1.383*j));
    box(j%3===1?m.nickel:m.smoke,a,(j-3.5)*.151,2.484+h/2,-end+.157,.132,h,.009);
  }
  box(m.joint,a,0,6.728,-4.798,3.907,.196,8.157);
  for(let i=0;i<6;i++) {
    const d=-1.441-1.317*i;
    for(const s of pair) {
      box(m.oak,a,.989*s,6.597,d,1.624,.093,1.297);
      collar(m.black,a,1.268*s,6.54,d,.094,.031,10);
      collar(m.light,a,1.268*s,6.523,d,.059,.016,10);
    }
    box(m.smoke,a,0,6.566,d,.294,.148,1.306);
    box(m.warm,a,0,6.484,d,.25,.022,1.263);
  }
}

function lift({m}: Arrival, f: Face) {
  // Recessed jambs, split bronze doors and a deep stainless header. There
  // is no lift-car interior behind the shut doors.
  box(m.black,f,0,3.491,-.217,2.611,6.569,.078);
  for(const side of pair) {
    box(m.cream,f,.994*side,3.364,-.082,.61,6.319,.181);
    box(m.smoke,f,.693*side,3.374,-.047,.074,6.332,.239);
    box(m.brass,f,.649*side,3.386,.028,.031,6.349,.056);
    box(m.smoke,f,.317*side,1.624,-.103,.621,2.779,.101);
    box(m.nickel,f,.627*side,1.637,-.084,.018,2.777,.07);
    box(m.nickel,f,.597*side,4.836,-.066,.041,3.165,.076);
  }
  box(m.nickel,f,0,.226,-.055,1.39,.033,.194);
  box(m.smoke,f,0,.249,-.016,1.239,.012,.024);
  box(m.nickel,f,0,3.104,-.032,1.319,.18,.21);
  box(m.brass,f,0,3.246,-.031,1.312,.077,.163);
  box(m.warm,f,0,3.216,.045,1.26,.027,.043);
  box(m.smoke,f,0,4.899,-.135,1.231,3.163,.112);
  box(m.black,f,0,3.772,-.054,.54,.247,.062);
  for(const side of pair) m.warm.strut(f(.077*side,3.739,-.019),f(0,3.816,-.019),.017,5);
  box(m.nickel,f,1.02,1.419,.023,.144,.491,.053);
  for(const side of pair) {
    const y=1.419+side*.081;
    m.black.strut(f(1.02,y,.037),f(1.02,y,.061),.084,10);
    for(const s of pair) m.light.strut(f(1.02+.018*s,y-.011*side,.066),f(1.02,y+.011*side,.066),.008,4);
  }
}
