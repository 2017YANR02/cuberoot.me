import { localFace, type Face } from './space-shanghai-block';
import { across, bankingFloor, eastEnd, gallery, pair, row, side, westEnd, type Hall } from './space-shanghai-bund-china-hall-kit';

const head=8.012;
const cheek=6.25;

// The two glass office galleries were retained in the restoration. Their
// shaded fronts are set back from the original line of freestanding columns.
function mezzanines(k:Hall) {
  const {m,panel,box,deck,sheet}=k;
  const span=westEnd-eastEnd,centre=(westEnd+eastEnd)/2;
  for(const s of pair){
    const l=s<0?-13:5.983;
    const r=s<0?-5.983:13;
    deck(l,r,eastEnd,westEnd,gallery,m.wool);
    deck(l,r,eastEnd,westEnd,3.582,m.ivory,true,3);
    deck(s<0?-13:5.507,s<0?-5.507:13,eastEnd,westEnd,head,m.ivory,true,3.5);
    for(const [x,y,w,h,mat] of [
      [6.034,3.789,.13,.42,m.chalk],[6.023,3.995,.231,.107,m.ivory],
      [5.961,3.961,.056,.031,m.gold],[6.185,4.21,.167,.461,m.chalk],
      [6.104,4.178,.049,.072,m.lamp],[6.154,4.217,.128,.046,m.ivory],
      [6.141,4.432,.236,.068,m.pearl],[6.07,7.805,.411,.423,m.ivory],
      [5.787,7.909,.66,.264,m.ivory],[5.846,7.758,.436,.081,m.chalk],
      [5.478,8.078,.238,.128,m.ivory],[5.514,8.153,.288,.052,m.pearl],
    ] as const)box(x*s,y,centre,w,h,span-.015,mat);
    const f=side(cheek*s);
    sheet(f,-s*centre,3.789,0,span,.42,m.chalk);
    // Thin aluminium rails and alternating aluminium window mullions.
    const pitch=span/32;
    for(let i=0;i<=32;i++) {
      const d=eastEnd+i*pitch;
      box(cheek*s,6.026,d,.088,3.213,i%4===0 ? .074 : .04,m.satin);
      if(i===32)continue;
      sheet(f,-s*(d+pitch*.5),6.031,0,pitch-.04,3.179,m.clear);
    }
    for(const y of [4.469,7.157,7.561])box(cheek*s,y,centre,.121,.061,span-.027,m.satin);
    // Linear ceiling battens and side-lit return panels visible behind glass.
    for(const i of row(8)){
      const d=eastEnd+3.1+i*6.21;
      box(s*8.914,7.973,d,2.657,.054,.174,m.satin);
      box(s*8.914,7.934,d,2.595,.032,.134,m.lamp);
      box(s*7.6,3.551,d,.447,.045,.454,m.smoke);
      box(s*7.6,3.518,d,.336,.029,.335,m.lamp);
      if(i%2===0){
        box(s*11.644,5.404,d+1.27,2.673,2.818,.087,m.chalk);
        box(s*11.644,6.825,d+1.27,2.689,.086,.115,m.satin);
      }
      for(const off of [-1.31,1.31])
        box(s*5.982,3.564,d+off,.211,.044,.212,m.lamp);
      for(const j of row(13))
        panel(f,-s*(d+(j-6)*.064),7.93,.808,.032,.078,.014,m.smoke,false);
    }
  }
  const f=side(13);
  sheet(f,-centre,head/2,0,span,head,m.chalk);
  for(const i of row(8)){
    const x=-eastEnd-(i+.5)*6.25;
    panel(f,x,6.027,.067,3.589,2.617,.163,m.smoke,false);
    panel(f,x,6.017,.169,3.429,2.493,.081,m.ivory,false);
    for(const d of [-.571,.571])panel(f,x+d,6.022,.222,.044,2.509,.035,m.satin,false);
    for(const h of [4.733,6.817])panel(f,x,h,.221,3.546,.068,.046,m.satin,false);
    panel(f,x,4.684,.202,3.709,.089,.37,m.pearl);
  }
}

// Turn the original skew window jambs back into the orthogonal hall. The
// grille, stone sills, transoms and lower window remain in the host shell.
function dianchiWindows(k:Hall) {
  const {m,windows,south,sheet,quad,panel}=k,inside=side(-13);
  const low=5.876-bankingFloor, mid=8.149-bankingFloor;
  const bar=10.221-bankingFloor, high=13.47-bankingFloor;
  const width=2.478;
  let previous=eastEnd;
  const wall=(a:number,b:number)=>{
    sheet(inside,(a+b)/2,high/2,0,b-a,high,m.chalk);
    panel(inside,(a+b)/2,.103,.046,b-a,.206,.093,m.nero,false);
    panel(inside,(a+b)/2,gallery+.088,.047,b-a,.176,.095,m.smoke,false);
  };
  for(const {u} of windows){
    const left=u+width/2,right=u-width/2;
    const d0=-south(left,0,-.421)[2],d1=-south(right,0,-.421)[2],d=(d0+d1)/2;
    wall(previous,d0);
    previous=d1;
    for(const [a,b] of [[0,low],[mid,bar],[bar,high]])
      for(const s of pair)sheet(south,u+s*width/4,(a+b)/2,-.421,width/2,b-a,m.clear);
    for(const [a,b] of [[0,low],[mid,high]]){
      const p=inside(d0,a),q=inside(d1,a),r=inside(d0,b),t=inside(d1,b);
      const l0=south(left,a,-.421),r0=south(right,a,-.421);
      const l1=south(left,b,-.421),r1=south(right,b,-.421);
      quad(m.smoke,p,l0,l1,r);
      quad(m.smoke,r0,q,t,r1);
      quad(m.pearl,l0,p,q,r0);
      quad(m.pearl,r,t,r1,l1);
      for(const z of [d0,d1])panel(inside,z,(a+b)/2,.037,.097,b-a+.043,.076,m.chalk);
    }
    sheet(inside,d,(mid+low)/2,0,d1-d0,mid-low,m.chalk);
    panel(inside,d,low+.029,.056,d1-d0+.133,.108,.118,m.pearl);
    panel(inside,d,gallery-.085,.133,d1-d0+.13,.178,.316,m.chalk);
    panel(inside,d,gallery+.036,.145,d1-d0+.15,.067,.338,m.pearl);
    // Close the slot above the suspended gallery ceiling, including the
    // outward face seen from the real high windows on the street.
    panel(inside,d,head+(high-head)/2,.071,d1-d0+.015,high-head+.02,.143,m.smoke);
  }
  wall(previous,westEnd);
}

// The portals have black jambs, four upper lights and a relief spandrel.
// A clear centre connects the river stair. The far doors stay closed.
function portal(k:Hall,d:number,arrival:boolean) {
  const f=across(d,arrival);
  const {box,m,panel,sheet}=k;
  for(const s of pair){
    sheet(f,s*7.801,5.012,0,10.398,10.024,m.chalk);
    panel(f,s*8.049,.134,.058,9.905,.265,.123,m.nero,false);
    panel(f,s*2.839,3.914,.048,.506,7.828,.257,m.black);
    for(const q of pair){
      panel(f,s*2.839+q*.209,3.899,.182,.029,7.658,.024,m.ridge,false);
      panel(f,s*2.839+q*.184,3.899,.179,.013,7.646,.011,m.nero,false);
    }
    panel(f,s*2.841,.171,.061,.562,.338,.297,m.nero);
    panel(f,s*2.841,3.009,.129,.56,.089,.229,m.ridge);
  }
  sheet(f,0,6.528,0,5.207,6.991,m.chalk);
  panel(f,0,7.723,.049,5.728,.387,.258,m.black);
  panel(f,0,3.65,.035,5.193,1.209,.164,m.iron);
  for(const y of [3.099,3.21,4.129,4.246,7.517])
    panel(f,0,y,.159,5.206,.072,.082,m.copper);
  for(const i of row(4)){
    const u=(i-1.5)*1.298;
    panel(f,u,5.912,.043,1.283,3.201,.057,m.smoke,false);
    panel(f,u,6.064,.076,1.209,2.721,.024,m.ivory,false);
    panel(f,u,7.093,.091,1.219,.071,.038,m.lamp,false);
    sheet(f,u,5.901,.152,1.231,3.17,m.clear);
    panel(f,u,3.675,.117,1.216,.864,.039,m.black,false);
    // Shallow chased ruyi heads in the four metal spandrel panels.
    for(const s of pair) {
      const trace:[number,number][]=[[0,.22],[.127,.275],[.262,.21],
        [.261,.116],[.364,.128],[.453,.041],[.453,-.068],[.356,-.167],
        [.231,-.172],[.173,-.087],[.212,-.019],[.316,-.024]];
      for(const scale of [1,.76])
        k.ribbon(f,trace.map(([a,b])=>[u+s*a*scale,3.673+b*scale]),.142+.003*scale,.021,scale===1?m.copper:m.ridge);
      k.ribbon(f,[[u+s*.183,3.566],[u+s*.103,3.554],[u,3.411]],.147,.022,m.ridge);
    }
  }
  for(const j of [-2,-1,0,1,2])panel(f,j*1.298,5.303,.149,.094,4.567,.127,m.iron);
  for(const s of pair){
    for(const u of [1.46,2.511])panel(f,s*u,1.532,.019,.094,3.064,.121,m.iron);
    panel(f,s*1.986,.14,.028,1.002,.268,.114,m.copper);
    sheet(f,1.986*s,1.541,.021,.991,2.56,m.clear);
    for(const y of [1.18,2.902])panel(f,s*1.982,y,.044,1.017,.109,.115,m.iron);
    const leaf:Face=arrival ? localFace(s*1.457,-d,-s*Math.PI/2) : f;
    const x=s*.704;
    const out=arrival?0:.026;
    for(const q of pair)panel(leaf,x+.661*q,1.514,out,.083,2.978,.096,m.iron);
    panel(leaf,x,.158,out,1.286,.266,.094,m.copper);
    panel(leaf,x,2.934,out,1.303,.181,.096,m.copper);
    sheet(leaf,x,1.568,out,1.261,2.602,m.clear);
    panel(leaf,x,1.261,out,1.265,.072,.031,m.paper);
    const pull=x+s*(arrival ? .506 : -.506);
    for(const q of pair){
      panel(leaf,pull,1.21,out+q*.124,.034,.722,.034,m.gold);
      for(const y of [.88,1.54])panel(leaf,pull,y,out+q*.079,.035,.03,.117,m.gold);
    }
  }
  if(!arrival){
    box(0,1.506,d+.292,5.254,3.064,.146,m.oak);
    for(const x of [-1.976,0,1.976]){
      box(x,1.699,d+.174,x===0?2.217:1.034,1.79,.062,m.timber);
      box(x,2.76,d+.159,x===0?2.162:.966,.094,.082,m.gold);
    }
  }
}

// Split the joints out of the polished stone. A continuous floor at
// exactly one level avoids overlay flicker and catches the column shadows
// in the centres of the slabs as well as along their edges.
function stoneCourt(k:Hall) {
  const n=12,count=48,w=12.38/n,h=(westEnd-eastEnd)/count,joint=.0031;
  for(const i of row(n)){
    const x=-6.19+i*w,t=x+w;
    const r=i+1<n ? t-joint : t;
    for(const j of row(count)){
      const a=eastEnd+j*h,b=a+h;
      const last=j+1<count ? b-joint : b;
      k.deck(x,r,a,last,0,k.m.pearl,false,.58);
      if(i+1<n)k.deck(r,t,a,last,0,k.m.smoke);
      if(j+1<count)k.deck(x,t,last,b,0,k.m.smoke);
    }
  }
}

export function architecture(k:Hall) {
  const {m,deck,box}=k;
  deck(-13,-6.19,eastEnd,westEnd,0,m.pearl,false,2.05);
  stoneCourt(k);
  deck(6.19,13,eastEnd,westEnd,0,m.pearl,false,2.05);
  for(const s of pair){
    // The black border turns across each threshold and follows the arcades.
    box(s*6.19,.003,eastEnd+25,.123,.006,49.615,m.nero);
    box(s*6.047,.004,eastEnd+25,.019,.008,49.652,m.copper);
    for(const d of [eastEnd+.379,westEnd-.379])
      box(s*4.41,.003,d,3.148,.006,.121,m.nero);
    box(0,.003,(s===1?eastEnd:westEnd)+s*.379,5.531,.006,.053,m.nero);
  }
  mezzanines(k);
  dianchiWindows(k);
  portal(k,eastEnd,true);
  portal(k,westEnd,false);
}
