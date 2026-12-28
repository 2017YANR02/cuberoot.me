import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import { ends, pi, room, pitch, beltTop, setback, type Marquis, type RoomFrame } from './space-shanghai-expo-marquis-kit';
import { bathroom } from './space-shanghai-expo-marquis-bath';

const floor=.052;
const ceiling=2.917;
const entrance=1.064;
const back=room.length;
const bedAt=3.799;

// In the room frame the river lies beyond -Z. The as-built lower edge
// of the glass is already 64 cm into the room, so the reveals, blinds
// and lounge seat follow the tilt. There is no flat second window.
function envelope(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,rod,panel}=f;
  box(m.oak,[0,-.046,(back+.617)/2],[pitch,.196,back-.617]);
  box(m.plaster,[0,ceiling+.085,(back+.006)/2],[pitch,.17,back-.006]);
  for(const side of ends) {
    const x=side*(room.half-.058);
    box(m.plaster,[x,1.486,(back+.623)/2],[.116,2.952,back-.623]);
    box(m.walnut,[side*2.201,.109,3.441],[.047,.134,5.477]);
    // Triangular cheek between the square room and inclined jamb.
    const a=side*2.216;
    const glass=(y:number)=>setback*(1-y/beltTop);
    const cheek=(x:number,y:number):[number,number,number]=>[x,y,glass(y)];
    const v=cheek(a,.068),w=cheek(a,ceiling);
    if(side>0)panel(m.limestone,w,v,[a,.068,.648],[a,ceiling,.648]);
    else panel(m.limestone,[a,ceiling,.648],[a,.068,.648],v,w);
    for(const dx of [1.565,2.208])
      rod(m.fold,cheek(side*dx,.04),cheek(side*dx,2.958),.076,.103);
    // Draw drapery from the inset track. The pleats open towards the
    // bottom, with a narrow lighter voile folded next to the blackout.
    box(m.walnut,[side*1.911,2.751,.903],[.615,.151,.419]);
    for (let j=0;j<18;j++) {
      const at = (i:number,y:number):[number,number,number] => [
        side*(1.637+i*.028+(y-.065)*.023),y,
        .834+.079*Math.cos(i*pi)+.018*Math.sin(2.72*y+i*.67)];
      const l=side>0?j:j+1,r=side>0?j+1:j;
      const ys=[.082,.283,1.016,2.172,2.827];
      for(let i=1;i<ys.length;i++)panel(j<4?m.cloth:m.wine,at(l,ys[i-1]),at(r,ys[i-1]),at(r,ys[i]),at(l,ys[i]));
    }
  }
  rod(m.chrome,[-2.197,1.009,.507],[2.197,1.009,.507],.026);
  box(m.fold,[0,.084,.682],[4.426,.101,.112]);
  box(m.limestone,[0,2.818,1.87],[4.441,.2,.226]);
  box(m.glow,[0,2.723,1.747],[3.625,.031,.047]);
  box(m.walnut,[0,2.839,5.855],[4.429,.153,.131]);
  box(m.walnut,[0,2.895,3.912],[.024,.031,3.902]);
  // Twin rows of recessed spots and a narrow return-air slot.
  for(const z of [2.209,4.297,5.536])for(const side of ends) {
    const x=side*1.297;
    box(m.mullion,[x,2.902,z],[.149,.038,.144]);
    box(m.glow,[x,2.877,z],[.094,.021,.092]);
  }
  for(let i=0;i<4;i++) box(m.mullion,[0,2.903,5.544+.044*i],[1.606,.031,.023]);
}

function hall(k: Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,rod,drum}=f;
  const centre=back+1.138;
  const end=back+2.261;
  const width=6.719;
  box(m.carpet,[0,.011,centre],[2*width,.083,2.288]);
  box(m.plaster,[0,1.456,end],[2*width,2.89,.111]);
  box(m.walnut,[0,2.865,centre],[width*2,.132,2.312]);
  for(const side of ends) {
    box(m.walnut,[side*width,1.469,centre],[.121,2.891,2.239]);
    const x=entrance+side*.625;
    const stop=side*width;
    box(m.oak,[(x+stop)*.5,1.471,back],[Math.abs(stop-x),2.937,.112]);
    box(m.walnut,[x,1.247,back],[.085,2.423,.247]);
    box(m.brass,[x-side*.044,1.27,back+.123],[.033,2.4,.044]);
    box(m.wine,[0,.062,centre+side*.812],[2*width,.024,.066]);
    const adjacent=entrance+side*pitch;
    box(m.walnut,[adjacent,1.261,back+.083],[1.135,2.443,.104]);
    box(m.brass,[adjacent+.445,1.019,back+.141],[.067,.348,.044]);
    rod(m.brass,[adjacent+.445,1.034,back+.182],[adjacent+.288,1.034,back+.182],.028);
    box(m.walnut,[(x+stop)*.5,.132,back+.086],[Math.abs(stop-x),.162,.027]);
  }
  box(m.walnut,[0,.132,end-.066],[width*2,.162,.027]);
  box(m.oak,[entrance,2.683,back],[1.25,.46,.113]);
  box(m.walnut,[entrance,2.455,back],[1.343,.079,.246]);
  box(m.brass,[entrance,.066,back],[1.157,.024,.208]);
  // Door held open against the closet return.
  box(m.walnut,[entrance+.441,1.265,back-.586],[.079,2.375,1.144]);
  box(m.chrome,[entrance+.392,1.08,back-1.034],[.037,.273,.071]);
  rod(m.brass,[entrance+.317,1.027,back-1.034],[entrance+.317,1.027,back-.918],.019);
  rod(m.brass,[entrance+.317,1.027,back-1.034],[entrance+.415,1.027,back-1.034],.019);
  for(const x of [entrance-pitch-.87,entrance-.87,entrance+pitch-.87]) {
    box(m.brass,[x,1.658,back+.119],[.236,.69,.116]);
    box(m.glow,[x,1.673,back+.183],[.197,.568,.048]);
    for(const z of [back+.2,back+.219])
      for(let j=0;j<5;j++)box(m.chrome,[x-.081+.04*j,1.673,z],[.009,.556,.014]);
  }
  for(let j=-3;j<=3;j++) {
    const x=j*1.813;
    box(m.plaster,[x,2.785,centre],[1.726,.077,1.98]);
    drum(m.glow,[x,2.735,centre],.084,.036,.082,10);
  }
}

function bed(k: Marquis, f: RoomFrame) {
  const {m}=k;
  const {box,rod,drum,add}=f;
  // Along the wall in this frame, the positive end is next to the glass.
  box(m.walnut,[0,.695,0],[3.728,1.306,.149]);
  box(m.cloth,[0,.738,.102],[2.187,1.306,.122],.047);
  for(let j=-2;j<=2;j++) {
    box(m.cloth,[j*.737,2.132,-.012],[.704,1.506,.127]);
    box(m.brass,[j*.737-.354,2.128,.057],[.016,1.512,.015]);
  }
  box(m.walnut,[0,.172,1.13],[1.926,.211,1.967],.082);
  box(m.carpet,[0,.29,1.155],[2.025,.314,2.063],.088);
  box(m.bed,[0,.511,1.133],[2.066,.246,2.114],.104);
  // A shaped duvet with small lengthwise wrinkles and relaxed edges.
  const puff = new THREE.PlaneGeometry(2.312,1.782,28,20).rotateX(-pi/2);
  const p=puff.getAttribute('position');
  for(let j=0;j<p.count;j++) {
    const x=p.getX(j), z=p.getZ(j), a=Math.max(0,Math.abs(x)-.935), b=Math.max(0,z-.693);
    const drop=Math.max(a*a*6.45,b*b*7.89);
    const fold=.009*Math.cos(x*16.1+z*2.73)+.012*Math.sin(21.5*z-4.13*x)+.011*Math.cos(12.4*x*z);
    p.setY(j,fold-.037*x*x-drop);
  }
  puff.computeVertexNormals();
  add(m.bed,[0,.738,1.425],puff);
  box(m.bed,[0,.766,.739],[2.138,.137,.326],.06,.079);
  const pillow=(at:Vec3,w:number,h:number,tilt:number,roll:number) => {
    const geo=new RoundedBoxGeometry(w,h,.202,2,.094);
    const p=geo.getAttribute('position');
    for(let j=0;j<p.count;j++) {
      const x=2*p.getX(j)/w, y=2*p.getY(j)/h;
      const bulge=1.37-.28*x*x-.22*y*y-.08*Math.cos(x*6.13)*Math.sin(3*y);
      p.setZ(j,bulge*p.getZ(j));
      p.setY(j,p.getY(j)-.029*(1-x*x)*Math.abs(y));
    }
    geo.computeVertexNormals();
    add(m.bed,at,geo.rotateX(tilt).rotateZ(roll));
  };
  for(const side of ends) {
    pillow([side*.483,.893,.347],.937,.613,-.163,side*.064);
    pillow([side*.478,.856,.575],.881,.526,-.246,-side*.058);
    const x=side*1.434;
    box(m.walnut,[x,.499,.364],[.711,.166,.623],.025);
    box(m.brass,[x,.448,.674],[.421,.014,.022]);
    box(m.walnut,[x,.167,.363],[.645,.108,.574]);
    box(m.mullion,[x,.883,.091],[.425,.215,.051]);
    for(let j=0;j<4;j++)box(m.chrome,[x-.142+.094*j,.909,.124],[.061,.068,.021]);
    const offset=x+side*.073, height=side>0?.81:.426, radius=side>0?.134:.18;
    const hood=1.252+height*.5;
    rod(m.mullion,[offset,.945,.077],[offset,.945,.261],.023);
    rod(m.mullion,[offset,.936,.261],[offset,hood,.261],.023);
    rod(m.mullion,[offset,hood,.261],[offset,hood,.492],.023);
    rod(m.mullion,[offset,hood,.489],[offset,hood-.102,.489],.023);
    drum(m.glow,[offset,1.173,.489],radius,height,radius,14,.863);
    for(const j of ends)
      drum(m.brass,[offset,1.173+j*height*.502,.489],radius+.003,.018,radius+.003,14,.865);
    const l=side*1.067;
    rod(m.brass,[l,1.128,.077],[l,1.128,.191],.035);
    box(m.mullion,[l,1.128,.21],[.118,.058,.065],.023);
    if(side<0) {
      add(m.mullion,[x,.698,.329],new THREE.CylinderGeometry(.112,.114,.11,16).rotateX(pi/2));
      add(m.chrome,[x,.698,.391],new THREE.CylinderGeometry(.09,.09,.023,16).rotateX(pi/2));
      rod(m.mullion,[x,.698,.407],[x+.028,.739,.407],.008);
      rod(m.mullion,[x,.698,.407],[x-.06,.684,.407],.008);
    }
  }
}

function riverSeat(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,drum,rod,add,oval}=f;
  box(m.walnut,[-1.578,.196,1.366],[.83,.269,1.267],.056);
  box(m.cloth,[-1.594,.406,1.364],[.986,.268,1.343],.119);
  box(m.cloth,[-2.014,.675,1.366],[.221,.423,1.267],.101);
  box(m.cloth,[-1.614,.649,.826],[.917,.389,.244],.115);
  for (let j=0;j<3;j++)
    box([m.walnut,m.cloth,m.bed][j],[-1.75+j*.153,.767,1.08+j*.152],[.466,.518,.213],.099,-.378,.14-j*.126);
  add(m.wine,[-1.636,.997,.962],new THREE.CylinderGeometry(.085,.085,.676,10).rotateZ(pi/2));
  drum(m.brass,[-.749,.288,1.573],.041,.443,.071);
  drum(m.walnut,[-.749,.074,1.573],.229,.041,.259);
  drum(m.black,[-.749,.538,1.573],.361,.069,.353,20);
  // A small tea setting and the room directory never extend into the
  // clear route down the middle of the window bay.
  const tea=f.child([-.75,.573,1.564],.22);
  tea.box(m.walnut,[0,.015,0],[.474,.03,.29],.014);
  for(const a of ends) {
    tea.box(m.brass,[a*.234,.035,0],[.009,.026,.286]);
    tea.drum(m.bed,[a*.118,.043,.03],.075,.018,.065,14);
    tea.drum(m.bed,[a*.118,.091,.03],.048,.081,.036,16);
    tea.drum(m.walnut,[a*.118,.132,.03],.041,.003,.041,12);
    tea.add(m.bed,[a*.166,.094,.03],new THREE.TorusGeometry(.023,.006,4,10));
  }
  // The ink circle and small gold accent are built directly on the print.
  const art=f.child([-2.156,1.711,1.327],pi/2);
  art.box(m.mullion,[0,0,0],[.878,1.312,.086]);
  art.box(m.bed,[0,0,.053],[.817,1.25,.034]);
  for(let j=0;j<22;j++) {
    const pt=(i:number,r:number):Vec3=>{
      const a=.168+i*pi/11.8;
      return [r*Math.sin(a),-.114+r*Math.cos(a),.078];
    };
    const w=.034+.021*Math.sin(j*.27);
    art.panel(m.wine,pt(j,.263),pt(j,.263-w),pt(j+1,.263-w),pt(j+1,.263));
  }
  art.oval(m.brass,[.117,-.216,.083],[.079,.083,.013],10);
  // Cantilevered desk, pair of suspended glass pendants and a tub chair.
  box(m.walnut,[2.005,.754,3.704],[.412,.074,4.371]);
  box(m.black,[1.969,.802,3.704],[.478,.033,4.402]);
  box(m.mullion,[2.124,1.499,3.842],[.141,.837,1.455]);
  box(m.chrome,[2.042,1.5,3.842],[.026,.765,1.39]);
  box(m.mullion,[2.026,1.501,3.842],[.014,.751,1.37]);
  drum(m.walnut,[1.524,.388,1.679],.128,.663,.206,12);
  drum(m.black,[1.524,.775,1.679],.524,.081,.55,24,.819);
  drum(m.limestone,[1.524,.825,1.679],.507,.019,.523,24,.815);
  const directory=f.child([1.45,.836,1.836],-.277);
  directory.box(m.walnut,[0,.017,0],[.216,.034,.28],.013);
  directory.box(m.bed,[.008,.019,0],[.209,.018,.266]);
  directory.box(m.brass,[0,.036,-.065],[.063,.004,.018]);
  directory.rod(m.chrome,[.14,.005,-.054],[.132,.005,.087],.011);
  drum(m.brass,[1.584,.951,1.512],.062,.244,.107,10);
  for(const side of ends) {
    const x=1.486+side*.124;
    const y=2.119+side*.211;
    rod(m.mullion,[x,2.921,1.301],[x,y+.073,1.301],.012);
    drum(m.brass,[x,y+.125,1.301],.047,.067,.041,8);
    oval(m.glow,[x,y,1.301],[.124,.122,.124],10);
    rod(m.walnut,[1.584,1.041,1.512],[1.58+side*.163,1.341,1.512],.012);
    oval(m.leaves,[1.58+side*.163,1.312,1.512],[.11,.057,.096],7);
  }
  const chair=f.child([1.26,0,2.451],pi-.37);
  chair.drum(m.walnut,[0,.254,0],.112,.365,.243,11);
  chair.drum(m.wine,[0,.467,0],.351,.151,.313,16);
  for(let j=0;j<12;j++) {
    const pt=(i:number,r:number,h:number):Vec3=>[Math.sin((i-6)*.28)*r,h,-Math.cos((i-6)*.28)*r];
    for(const [r,h,t,v] of [[.323,.409,.403,.891],[.403,.891,.363,.88],[.363,.88,.308,.478]])
      chair.panel(m.wine,pt(j+1,r,h),pt(j,r,h),pt(j,t,v),pt(j+1,t,v));
  }
}

function coffee(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,drum,add,rod}=f;
  box(m.oak,[0,.483,0],[1.978,.85,.534]);
  box(m.black,[0,.942,0],[1.999,.073,.572]);
  box(m.walnut,[0,1.824,-.251],[1.971,1.722,.114]);
  for(const side of ends) {
    const x=side*.521;
    box(m.walnut,[x,.498,.273],[.862,.783,.044]);
    box(m.brass,[x,.755,.297],[.296,.036,.03]);
    box(m.oak,[side*.962,1.849,0],[.06,1.835,.595]);
  }
  for(const h of [1.627,2.138,2.651]) {
    box(m.oak,[0,h,0],[1.922,.056,.523]);
    box(m.glow,[0,h-.044,.184],[1.796,.026,.027]);
  }
  box(m.mullion,[-.593,1.164,.016],[.239,.357,.35],.049);
  box(m.chrome,[-.596,1.266,.207],[.144,.116,.128],.03);
  drum(m.black,[-.593,1.173,.227],.022,.087);
  for(const x of [-.077,.194]) {
    drum(m.bed,[x,1.002,.155],.09,.015,.08,12);
    drum(m.bed,[x,1.064,.155],.062,.117,.042,12);
    drum(m.walnut,[x,1.124,.155],.054,.003,.054,12);
    add(m.bed,[x+.064,1.068,.155],new THREE.TorusGeometry(.029,.007,4,9));
    drum(m.chrome,[x,1.812,.091],.042,.304,.056,10);
    drum(m.brass,[x,1.978,.091],.038,.034);
  }
  drum(m.chrome,[.652,1.097,.082],.113,.218,.097);
  drum(m.mullion,[.652,1.241,.082],.073,.092,.11);
  rod(m.mullion,[.765,1.027,.082],[.812,1.113,.082],.021);
  rod(m.mullion,[.812,1.113,.082],[.729,1.235,.082],.021);
}

export function guestRoom(k:Marquis) {
  const f=k.frame([0,room.y,room.z],pi/2);
  envelope(k,f);
  hall(k,f);
  f.box(k.m.carpet,[-.377,floor+.011,bedAt],[3.484,.027,3.21]);
  for(const side of ends) f.box(k.m.wine,[1.267,.078,bedAt+side*.795],[.063,.01,1.59]);
  bed(k,f.child([-2.067,0,bedAt],pi/2));
  riverSeat(k,f);
  bathroom(k,f);
  coffee(k,f.child([1.89,0,7.483],-pi/2));
}
