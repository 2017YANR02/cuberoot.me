import * as T from 'three';
import { front, localFace, sides, wordmark, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { axis, bay, floor, frame, grade, pair, pi, rectangle, series, shop, type Kit } from './space-shanghai-bund-waldorf-kit';
import { course, monogram, type Bay } from './space-shanghai-bund-waldorf-tower';

export const entrance=localFace(1.74,axis,pi/2);
export const edge=32.08;

// The curved Guangdong Road range has the same windows, service louvres
// and stone as the tower. Keep the easterly party line on way/446933517.
export function cornerWing(k: Kit) {
  const {m}=k;
  const {plate,box}=shop(k);
  const [a,b,c,d,e]=k.plan(446933517);
  const bend: Plan=series(7).map(i => {
    const theta=i*pi/12;
    return [a[0]+(e[0]-a[0])*Math.cos(theta), e[1]+(a[1]-e[1])*Math.sin(theta)];
  });
  const ring: Plan=[a,b,c,d,...bend.slice(0,-1)];
  const roof=floor(4)+2.01;
  plate(m.grill,ring,roof,.176);
  plate(m.drive,ring,grade,.54);
  sides(ring,(u,v,j,width)=>{
    const f=front(u,v),side=shop(k,f);
    const n=j===0||j===1 ? 4 : j===2 ? 7 : j===3 ? 2 : 1;
    const spacing=width/n;
    const bays: Bay[]=series(n).map(i=>[(i-(n-1)/2)*spacing,Math.min(3.53,spacing*.759)]);
    if (j===0) {
      // The paved service entrance runs back from Guangdong Road.
      const span=5.16;
      side.box(m.stone,-width/4-span/4,3.09,-.15,(width-span)/2,6.73,.32);
      side.box(m.stone,width/4+span/4,3.09,-.15,(width-span)/2,6.73,.32);
      for (const sign of pair) side.box(m.grill,sign*(span/2+.117),2.63,-3.51,.239,5.37,6.41);
      side.box(m.iron,0,2.67,-6.765,span,.22+5, .23);
      side.box(m.stone,0,5.65,-3.479,span,1.62,6.96);
      side.box(m.line,0,4.823,-2.02,3.75,.038,.067);
    } else side.box(m.stone,0,3.09,-.155,width,6.73,.32);
    course(k,f,width,6.45,4.25,bays,2,60+j*7,true);
    side.skin(m.stone,0,12.955,0,width,4.51);
    for (const [x,w] of bays) side.skin(m.grill,x,12.76,.039,w,1.17);
    for (let l=0;l<4;l++) course(k,f,width,floor(l),3.2,bays,3+l,60+j*7);
    side.skin(m.stone,0,roof-1.006,0,width,2.012);
    for (const [x,w] of bays) side.skin(m.sash,x,roof-1.156,.023,w,.723,j,7);
    side.box(m.trim,0,roof+.039,-.044,width,.099,.16);
  });
  box(m.grill,12.22,roof+.887,-31,16.12,1.627,8.87);
  box(m.trim,12.22,roof+1.713,-31,16.26,.107,8.99);
  for (const x of [7.24,12.21,17.32]) box(m.grill,x,roof+2.251,-30.35,3.118,1.06,4.43);
  box(m.stone,9.31,9.764,-20.584,8.87,10.9,4.09);
  box(m.iron,9.31,15.232,-20.584,9.01,.125,4.23);
}

function podium(k: Kit) {
  const {m}=k, {box,plate}=shop(k);
  const top=floor(0);
  // Shell steps around the actual cut in the north-east corner of the lot.
  const footprint: Plan=[[.05,-19.16],[25.02,-19.16],[25.02,-11.29],[edge,-11.29],
    [edge,17.24],[.05,17.24],[.05,axis+9.10],[1.74,axis+9.10],
    [1.74,axis-9.10],[.05,axis-9.10]];
  plate(m.grill,footprint,top-.006,.176);
  for (const sign of pair) {
    const z=axis+sign*13.65;
    for (let i=0;i<2;i++) {
      const mid=z+(i-.5)*4.55;
      box(m.stone,1.019,3.168,mid,.39,7.31,4.55);
      box(m.grill,.79,2.438,mid,.106,4.368,3.44);
      box(m.stone,.515,3.416,mid-2.007,1.038,6.802,.553);
      box(m.stone,.515,3.416,mid+2.006,1.038,6.802,.553);
    }
    const win=shop(k,localFace(.05,z,pi/2));
    win.box(m.stone,0,7.387,-.32,9.10,1.639,.65);
    for (const d of pair) {
      win.skin(m.sash,d*2.275,9.5,-.15,3.39,2.788,9+d+sign*2,1);
      win.box(m.iron,d*2.275,9.5,-.096,.07,2.788,.097);
      win.box(m.grill,d*2.275,13.482,.016,3.477,1.12,.073);
    }
    for (const [u,w] of [[-4.274,.552],[0,1.16],[4.274,.552]]) win.box(m.stone,u,9.5,-.124,w,2.802,.258);
    win.box(m.stone,0,13.04,-.222,9.1,4.33,.465);
    const d=sign*(bay*2+.116);
    box(m.stone,.884,top/2-.116,axis+d,1.714,top+.232,.232);
    const side=localFace(sign>0 ? 16.06:12.535,axis+sign*18.2,sign>0?0:pi);
    const width=sign>0?32.03:24.97;
    const s=shop(k,side);
    s.box(m.stone,0,7.362,-.105,width,15.625,.229);
    for (const x of [-7.892,-3.946,0,3.946,7.892]) {
      s.box(m.grill,x,13.432,.022,3.09,1.113,.082);
      s.skin(m.sash,x,9.5,.057,3.09,2.784,x+9,2);
    }
  }
  box(m.stone,28.55,7.36,-11.22,7.066,15.624,.154);
  box(m.stone,24.945,7.35,-15.252,.169,15.64,7.8);
  // Terrace face in the courtyard photographs. Clear paired outer lights
  // frame a broad central window. The north door is held open.
  const rear=shop(k,localFace(edge,0,-pi/2));
  rear.box(m.stone,-14.134,7.368,-.157,6.206,15.67,.321);
  for (const d of pair) {
    rear.box(m.stone,d*9.421,7.374,-.167,3.748,15.664,.338);
    rear.box(m.stone,d*3.922,7.374,-.166,.784,15.661,.344);
  }
  rear.box(m.stone,0,13.918,-.172,15.151,2.575,.35);
  rear.box(m.trim,0,15.296,-.11,22.562,.224,.41);
  rear.box(m.stone,0,4.815,-.18,15.16,1.146,.369);
  for (const [u,w] of [[-5.937,3.243],[0,7.063],[5.937,3.243]]) {
    rear.box(m.grill,u,13.263,.019,w,1.044,.064);
    rear.skin(m.clear,u,10.598,-.156,w,4.059);
    rear.box(m.iron,u,8.569,-.14,w,.088,.188);
    for (const i of series(w>4?6:3)) {
      const v=u+w*(i/(w>4?5:2)-.5);
      rear.box(m.iron,v,10.62,-.16,.067,4.088,.188);
      if (u<4) rear.box(m.iron,v,6.966,-.144,.052,3.153,.146);
    }
    if (u<4) rear.skin(m.clear,u,6.955,-.164,w,3.151);
    else for (const side of pair) {
      rear.box(m.iron,u+side*1.562,6.955,-.14,.102,3.165,.153);
      rear.box(m.bronze,u+side*1.35,6.959,-.709,.094,3.12,1.325);
      rear.box(m.gold,u+side*1.264,6.656,-1.167,.066,.762,.049);
    }
  }
  box(m.cream,28.36,12.669,0,7.681,.165,22.3);
  plate(m.drive,rectangle(25.18,31.776,-10.92,10.94),15.281,.086);
  for (let i=0;i<7;i++) box(m.trim,31.858,15.621,(i-3)*3.548,.246,.62,.25);
  box(m.trim,31.858,15.962,0,.252,.175,21.61);
}

function canopy(k: Kit) {
  const {m}=k;
  const {box,rod,skin,add}=shop(k,entrance);
  const upper=11.988,lower=4.213,depth=6.723;
  const slope=Math.hypot(upper-lower,depth), theta=-Math.atan2(depth,upper-lower);
  add(m.clear,[0,(upper+lower)/2,depth/2],new T.PlaneGeometry(15.99,slope).rotateX(theta));
  for (const i of series(11)) {
    const w=i===0||i===10?.19:(i===2||i===5||i===8)?.138:.042;
    const u=(i-5)*1.599;
    box(m.iron,u,(upper+lower)/2,depth/2,w,slope,.117,0,theta);
  }
  for (const j of series(6)) {
    const t=j/5;
    box(m.iron,0,lower+(upper-lower)*t,depth*(1-t),16.223,j===0||j===5?.144:.044,.139,0,theta);
  }
  for (const sign of pair) {
    rod(m.iron,[sign*4.797,3.731,0],[sign*4.797,5.732,5.335],.091);
    rod(m.iron,[sign*4.797,9.652,0],[sign*4.797,7.986,3.352],.073);
    box(m.stone,sign*4.73,5.776,-.134,.924,12.641,.336);
    box(m.stone,sign*8.545,5.791,-.12,1.134,12.66,.322);
    skin(m.clear,sign*6.594,6.038,-.059,2.865,11.956);
    box(m.iron,sign*6.584,6.065,-.019,.074,11.859,.136);
    box(m.iron,sign*6.593,3.24,-.044,2.901,.084,.155);
    box(m.iron,sign*4.739,1.843,.074,.466,.489,.062);
    monogram(k,frame(entrance,sign*4.739,1.913,.122),.19,m.gold);
    box(m.gold,sign*4.739,1.742,.11,.324,.023,.019);
  }
  box(m.stone,0,13.566,-.13,18.2,3.293,.333);
  skin(m.clear,0,7.439,-.044,8.614,9.012);
  for (const i of series(9)) box(m.iron,(i-4)*1.063,7.457,-.009,.057,9.057,.149);
  for (const h of [3.089,4.391,8.092,11.889]) box(m.iron,0,h,-.019,8.638,.075,.143);
  // Two arcs of the glazed drum leave the axis clear, with the stationary
  // pair of door leaves folded into the side openings.
  for (const sign of pair) {
    const rail: Plan=series(11).map(i=>{
      const a=pi*(i/10-.5)*.574;
      return [sign*1.54*Math.cos(a),1.54*Math.sin(a)];
    });
    const u=shop(k,entrance);
    u.guard(m.clear,m.steel,rail,grade,2.734,10);
    for (const y of [grade+.035,grade+2.685]) for (let i=1;i<rail.length;i++) {
      rod(m.steel,[rail[i-1][0],y,rail[i-1][1]],[rail[i][0],y,rail[i][1]],.041);
    }
    skin(m.clear,sign*2.888,grade+1.411,-.044,2.711,2.833);
    for (const x of [1.533,2.757,4.211]) box(m.iron,sign*x,grade+1.44,-.027,.052,2.886,.114);
    box(m.steel,sign*2.628,grade+1.209,.105,.037,1.624,.044);
  }
  add(m.steel,[0,2.981,0],new T.CylinderGeometry(1.597,1.596,.08,28));
  add(m.cream,[0,2.93,0],new T.CylinderGeometry(1.477,1.481,.026,28));
}

function bronzeWall(k: Kit) {
  const {m,g,font}=k;
  const front=localFace(-10.376,axis,pi/2);
  const {box,oval}=shop(k,front);
  box(m.iron,0,.788,-.634,15.737,1.264,1.299);
  box(m.bronze,0,1.017,.048,6.108,1.37,.096);
  box(m.iron,0,1.033,.102,5.996,1.331,.069);
  monogram(k,frame(front,-1.661,1.292,.146),.53,m.steel);
  const cast={depth:.036,spacing:.095,weight:0,curveSegments:2};
  wordmark(g,front,font,'WALDORF ASTORIA',[.426,1.454,.147],2.921,.233,m.steel,cast);
  wordmark(g,front,font,'SHANGHAI ON THE BUND',[.133,1.132,.147],2.335,.162,m.steel,cast);
  wordmark(g,front,font,labels.bundWaldorf,[0,.68,.147],5.1,.327,m.steel,cast);
  for (const sign of pair) {
    for (const d of [1.031,2.993]) box(m.line,d*sign,.24,.389,.108,.031,.119);
    for (let j=0;j<5;j++) {
      const x=sign*(3.53+j*.931);
      oval(j%2 ? m.spring:m.evergreen,x,1.48,-.648,.573,.38+.079*(j%3),.546,7);
    }
  }
}

export function arrival(k: Kit) {
  const {m}=k,{box,plate}=shop(k);
  podium(k);
  canopy(k);
  const paving: Plan=[[-13.74,-20.91],[1.765,-20.91],[1.765,17.24],[-5.6,17.24],[-13.66,16.801]];
  plate(m.drive,paving,grade-.042,.608);
  box(m.pavers,-.186,grade-.072,axis,3.852,.143,17.961);
  box(m.pavers,-12.23,grade-.08,axis,2.921,.172,26.541);
  for (const sign of pair) {
    for (let i=0;i<3;i++) box(m.bronze,-4.668-i*.191,grade-.034,axis+sign*10.195,.057,.013,6.835);
    box(m.trim,-2.201,.184,axis+sign*12.524,3.127,.384,5.967);
    for (let j=0;j<5;j++) {
      const z=axis+sign*(10.362+j*1.153);
      const plant=shop(k);
      plant.oval(j%2?m.evergreen:m.spring,-2.141,.703,z,1.179,.626,.869,8);
      plant.oval(m.evergreen,-1.493,1.138,z,.717,.978,.827,7);
    }
  }
  bronzeWall(k);
  cornerWing(k);
}

