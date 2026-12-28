import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, east, north, west, office as y, pi, type TomsonCentre } from './space-shanghai-tomson-centre-kit';
import { pottedTree } from './space-shanghai-tomson-centre-garden';

// The measured typical-plan proportions give the west end units about
// 50 square metres each. The partition and tenant fit-out are illustrative.
// Two adjacent spaces off one hall show the unfurnished kitchenette and
// a small, occupied study overlooking Zhangyang Road.
const top = y+2.764;
function shells(s: TomsonCentre) {
  const {m,box,plate,panel,disc}=s;
  box(m.oak,-39.012,y-.084,-11.816,7.669,.168,13.634);
  box(m.cream,-34.218,y-.093,-8.392,1.918,.186,20.28);
  box(m.wall,-38.139,top+.076,-11.811,9.544,.152,13.838);
  box(m.wall,-34.229,top+.044,-1.617,2.093,.101,6.871);
  box(m.wall,-39.013,y+1.38,-11.836,7.64,2.765,.157);
  box(m.wall,-39.013,y+1.38,-5.037,7.64,2.765,.154);
  box(m.wall,-34.226,y+1.38,1.656,2.066,2.765,.16);
  box(m.wall,-35.248,y+1.38,-1.651,.148,2.765,6.963);
  box(m.wall,-33.236,y+1.38,-8.297,.134,2.765,20.095);
  box(m.wall,-34.227,y+1.38,-18.257,2.014,2.765,.148);
  for(const z of [-11.836,-5.037]){
    box(m.walnut,-39.01,y+.054,z-.088,7.672,.108,.035);
    if(z<-10)box(m.walnut,-39.01,y+.054,z+.097,7.672,.108,.035);
  }
  for (const z of [-8.449,-15.226]) {
    const door=z+1.277;
    for(const [a,b] of [[z-3.391,door-.556],[door+.556,z+3.386]]){
      box(m.wall,-35.236,y+1.366,(a+b)/2,.133,2.792,b-a);
      box(m.walnut,-35.236,y+.059,(a+b)/2,.176,.118,b-a);
    }
    box(m.wall,-35.236,y+2.469,door,.133,.613,1.118);
    box(m.oak,-35.245,y-.026,door,.308,.066,1.101);
    for (const q of both)box(m.oak,-35.231,y+1.099,door+q*.551,.192,2.212,.069);
    box(m.oak,-35.232,y+2.189,door,.19,.074,1.149);
    // Doors stand open against the inner wall. The corridor remains clear.
    box(m.wall,-35.789,y+1.082,door+.474,1.022,2.116,.059);
    for (const q of both) {
      box(m.walnut,-35.794+q*.426,y+1.064,door+.438,.02,1.794,.018);
      box(m.walnut,-35.798,y+1.065+q*.892,door+.438,.859,.02,.019);
    }
    disc(m.brass,-36.19,y+1.061,door+.394,.037,.071,8);
    box(m.brass,-36.106,y+1.07,door+.358,.181,.036,.036);
    panel(m.ink,east,-door+.935,y+1.473,-35.154,.411,.201,.042);
    s.label(m.gold,east,z<-10?'22 K':'22 J',[-door+.935,y+1.472,-35.121],.29,.087,.01);
    // Fixed reveals mask the slab behind each opening rather than applying
    // a second opaque plane over the clear office windows.
    box(m.wall,-42.806,y+.427,z,.241,.856,6.76);
    box(m.wall,-42.806,y+2.578,z,.241,.395,6.76);
    box(m.cream,-42.729,y+.841,z,.389,.043,6.72);
    for(const side of both) {
      box(m.wall,-42.803,y+1.611,z+side*2.968,.241,1.576,.877);
      box(m.steel,-42.747,y+1.621,z+side*2.521,.312,1.516,.069);
    }
    for (let i=-1;i<=1;i++){
      const a=z+i*1.237;
      box(m.steel,-42.894,y+1.621,a,.116,1.525,.059);
      box(m.ink,-42.845,y+.936,a+.132,.064,.12,.03);
      box(m.steel,-42.824,y+.973,a+.196,.045,.034,.134);
    }
    box(m.steel,-42.88,y+1.743,z,.161,.067,5.078);
    box(m.walnut,-42.661,y+.057,z,.051,.114,6.697);
    for (const h of [-1.59,1.59]) {
      box(m.steel,-39.176,top-.043,z+h,1.327,.096,.236);
      box(m.lamp,-39.176,top-.094,z+h,1.196,.027,.168);
    }
    box(m.wall,-36.174,top-.144,z,1.789,.301,6.747);
    for(let i=0;i<3;i++)box(m.sill,-37.074,top-.10-.035*i,z,.009,.022,1.713);
  }
  // The front of unit K has a second bank of windows facing the skyline.
  box(m.wall,-39.025,y+.427,-18.726,7.582,.854,.228);
  box(m.wall,-39.025,y+2.577,-18.726,7.582,.407,.228);
  box(m.cream,-39.025,y+.841,-18.676,7.58,.052,.368);
  box(m.walnut,-39.025,y+.055,-18.587,7.601,.111,.052);
  for(const dir of both) {
    box(m.wall,-39.017+dir*3.156,y+1.622,-18.738,1.264,1.578,.222);
    box(m.steel,-39.017+dir*2.528,y+1.623,-18.786,.065,1.548,.24);
  }
  for(let i=-1;i<=1;i++)box(m.steel,-39.017+i*1.265,y+1.616,-18.811,.073,1.554,.105);
  box(m.steel,-39.017,y+1.743,-18.816,5.077,.066,.116);
  for(const side of both){
    box(m.ink,-34.212+side*.799,y+.004,-8.367,.061,.008,19.774);
    box(m.cream,-34.212+side*.784,top-.058,-8.37,.284,.119,19.785);
  }
  for(let i=0;i<10;i++) {
    const z=-17.186+i*1.914;
    box(m.ink,-34.212,y+.005,z,.149,.01,.149);
    disc(m.lamp,-34.212,top-.039,z,.095,.079,8);
  }
  plate(m.chocolate,north,33.361,35.099,y+.104,y+2.692,-1.556);
  panel(m.gold,north,34.236,y+1.608,-1.524,.618,.423,.057);
  s.label(m.ink,north,'22',[34.213,y+1.612,-1.466],.399,.252,.019);
  pottedTree(s,-34.888,y,.862,1.032);
}

function kitchenette(s: TomsonCentre, z:number) {
  const {m,box,disc}=s;
  const x=-37.788;
  box(m.wall,x,y+.442,z,2.218,.883,.588);
  box(m.cream,x,y+.904,z,2.279,.061,.642);
  box(m.wall,x,y+2.211,z+.119,2.26,.695,.357);
  for(let i=0;i<4;i++) {
    const u=x-.832+i*.553;
    for(const [h,t,d] of [[.479,.755,-.314],[2.194,.637,-.079]]){
      box(m.cream,u,y+h,z+d,.536,t,.036);
      box(m.wall,u,y+h,z+d-.019,.463,t-.096,.031);
      box(m.steel,u+(i%2?-.206:.206),y+h+(h>1?-.178:.17),z+d-.051,.022,.156,.027);
    }
  }
  box(m.ink,x+.384,y+.936,z,.589,.009,.372);
  box(m.steel,x+.384,y+.942,z,.562,.012,.343);
  disc(m.sill,x+.384,y+.952,z,.038,.019,8);
  m.steel.chain([[x+.423,y+.93,z+.223],[x+.423,y+1.214,z+.223],[x+.423,y+1.26,z+.151],[x+.423,y+1.26,z],[x+.423,y+1.207,z]],.034,6);
  box(m.wall,x-1.46,y+.887,z-.043,.674,1.763,.717);
  for(const [h,height] of [[.355,.653],[1.243,1.062]]){
    box(m.cream,x-1.46,y+h,z-.437,.673,height,.055);
    box(m.steel,x-1.714,y+h,z-.493,.03,.383,.055);
  }
  box(m.steel,x-1.46,y+.697,z-.422,.662,.021,.049);
  for(let i=0;i<3;i++)disc(m.cream,x-.561,y+.949+i*.019,z,.118,.014,12,.099);
  disc(m.blue,x-.826,y+.999,z,.064,.139,10,.054);
  disc(m.ink,x-.826,y+1.071,z,.054,.008,10);
}

function chair(s: TomsonCentre, f: Face, u: number, v: number) {
  const {m,panel,disc}=s;
  const [x,,z]=f(u,0,v);
  panel(m.sill,f,u,y+.461,v,.533,.089,.464);
  panel(m.shadow,f,u,y+.747,v-.219,.491,.417,.061);
  disc(m.steel,x,y+.244,z,.047,.389,8);
  for(let i=0;i<5;i++) {
    const a=i*2*pi/5;
    const p:Vec3=[x+.278*Math.cos(a),y+.054,z+.278*Math.sin(a)];
    m.ink.strut([x,y+.133,z],p,.049);
    disc(m.shadow,p[0],y+.036,p[2],.035,.071,6);
  }
  for(const side of both){
    m.steel.chain([f(u+side*.256,y+.45,v),f(u+side*.256,y+.663,v),f(u+side*.256,y+.663,v-.211)],.029);
  }
}

function study(s: TomsonCentre) {
  const {m,box,disc}=s;
  const x=-39.383,z=-15.307;
  box(m.oak,x,y+.731,z,1.85,.054,.887);
  for (const q of both){
    box(m.ink,x+q*.826,y+.357,z,.065,.72,.765);
    box(m.steel,x+q*.826,y+.023,z,.082,.046,.847);
  }
  box(m.ink,x,y+.779,z-.212,.267,.041,.162);
  box(m.sill,x,y+.913,z-.212,.054,.256,.061);
  box(m.ink,x,y+1.164,z-.201,.677,.427,.056);
  box(m.sill,x,y+1.164,z-.17,.639,.395,.009);
  box(m.wall,x-.014,y+.779,z+.117,.438,.031,.144);
  for(let i=0;i<5;i++)box(m.steel,x-.011,y+.795,z+.062+.027*i,.393,.004,.008);
  disc(m.sill,x+.315,y+.774,z+.091,.044,.042,8);
  disc(m.blue,x-.667,y+.829,z+.146,.055,.145,10,.046);
  disc(m.ink,x-.667,y+.903,z+.146,.044,.009,10);
  chair(s,north,-x,-z-.823);
  // Freestanding drawer unit and water dispenser in the letting photographs.
  box(m.wall,-36.031,y+.326,-18.219,.628,.659,.573);
  for(let i=0;i<3;i++){
    box(m.cream,-36.031,y+.123+i*.207,-17.916,.599,.188,.044);
    box(m.ink,-36.031,y+.166+i*.207,-17.883,.147,.037,.03);
  }
  box(m.ink,-36.031,y+.669,-18.219,.651,.035,.608);
  box(m.wall,-42.019,y+.465,-12.253,.38,.933,.339);
  box(m.ink,-42.019,y+.694,-12.438,.263,.352,.024);
  disc(m.steel,-42.019,y+1.121,-12.253,.14,.396,12,.161);
  for(const side of both)box(side===1?m.scarlet:m.blue,-42.019+side*.063,y+.778,-12.483,.057,.064,.109);
  pottedTree(s,-42.211,y,-17.966,1.162);
}

function meeting(s: TomsonCentre) {
  const {m,box,disc}=s;
  const x=-39.706,z=-8.803;
  box(m.oak,x,y+.734,z,1.194,.062,2.302);
  for(const side of both){
    box(m.sill,x,y+.351,z+side*.883,.866,.711,.071);
    chair(s,side===1?west:east,side*(z-.536),-side*x-1.081);
    chair(s,side===1?west:east,side*(z+.536),-side*x-1.081);
    disc(m.cream,x+side*.366,y+.819,z+side*.176,.055,.107,10);
    disc(m.ink,x+side*.366,y+.876,z+side*.176,.045,.011,10);
  }
  // A dry-erase board with a marker tray on the wall shared by J and K.
  box(m.steel,x,y+1.591,-11.721,2.37,1.208,.079);
  box(m.wall,x,y+1.591,-11.677,2.319,1.155,.017);
  box(m.steel,x,y+1.004,-11.632,2.323,.044,.122);
  for(const side of both)box(side>0?m.blue:m.scarlet,x+side*.206,y+1.037,-11.604,.171,.019,.021);
}

export function tomsonOffice(s: TomsonCentre) {
  shells(s);
  kitchenette(s,-12.259);
  kitchenette(s,-5.462);
  study(s);
  meeting(s);
}
