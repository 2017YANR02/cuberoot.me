import * as T from 'three';
import { ribbon, type Face, type Plan } from './space-shanghai-block';
import { ellipse, frame, pair, pi, rectangle, series, shop, type Kit } from './space-shanghai-bund-waldorf-kit';
import { joinery, panelFrame } from './space-shanghai-bund-waldorf-furniture';
import { monogram } from './space-shanghai-bund-waldorf-tower';

const octagon=(w:number,h:number,r:number): Plan=>[
  [-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r],
];

// An enamelled basin sits below the pierced stone. The rim and liner
// follow the same sampling order so there are no radial cracks.
function basin(k:Kit,f:Face,x:number,y:number,z:number,a:number,b:number,depth:number) {
  const {m,g}=k;
  const {plate,rim,drum}=shop(k,f);
  const loop=(scale:number)=>ellipse(x,z,a*scale,b*scale,32);
  const path=(s:number,h:number)=>[...loop(s),loop(s)[0]].map(([u,v])=>f(u,y-h,v));
  rim(m.silk,loop(1.017),loop(.958),y+.003);
  ribbon(g,path(.958,-.003),path(.913,depth*.375),m.silk);
  ribbon(g,path(.913,depth*.375),path(.728,depth*.927),m.silk);
  ribbon(g,path(.728,depth*.927),path(.574,depth),m.silk);
  plate(m.silk,loop(.576),y-depth,.022);
  drum(m.steel,x,y-depth+.004,z-b*.258,.025,.01,.026,12);
}

function taps(k:Kit,f:Face) {
  const {m}=k, {rod,drum,oval}=shop(k,f);
  const {turned}=joinery(k,f);
  turned(m.steel,0,0,0,[[.036,0],[.04,.013],[.026,.032],[.016,.107],[.019,.134],[.014,.139]],12);
  rod(m.steel,[0,.122,0],[0,.14,.047],.025,.025,true);
  rod(m.steel,[0,.14,.047],[0,.139,.136],.025,.025,true);
  rod(m.steel,[0,.139,.136],[0,.113,.157],.026,.026,true);
  drum(m.steel,0,.108,.157,.017,.019);
  for (const d of pair) {
    drum(m.steel,d*.124,.028,0,.014,.056,.027,10);
    rod(m.steel,[d*.124,.057,0],[d*.192,.063,0],.013,.013,true);
    oval(m.silk,d*.193,.063,0,.028,.011,.011);
  }
}

// One round light through the chamfered partition, with front and back
// mouldings. Opal glass transmits a warm glow towards the minibar.
function roundel(k:Kit,f:Face) {
  const {m}=k;
  const {add}=shop(k,f);
  const panel=new T.Shape([[-1.235,0],[1.235,0],[1.235,2.797],[-1.235,2.797]].map(([u,y])=>new T.Vector2(u,y)));
  const opening=new T.Path();
  opening.absarc(0,1.587,.401,0,2*pi,true);
  panel.holes.push(opening);
  add(m.sage,[0,0,-.057],new T.ExtrudeGeometry(panel,{depth:.114,bevelEnabled:false,curveSegments:24}));
  for (const d of pair) {
    const side=frame(f,0,1.587,d*.057,d>0?0:pi);
    const r=shop(k,side);
    r.add(d>0?m.light:m.mirror,[0,0,-.046],new T.CircleGeometry(.412,48));
    r.add(m.cream,[0,0,.009],new T.RingGeometry(.372,.532,48));
    for (const [radius,depth,tube] of [[.537,.019,.023],[.399,.026,.019],[.482,.016,.012],[.251,.003,.016]]) {
      r.add(m.cream,[0,0,depth],new T.TorusGeometry(radius,tube,6,48));
    }
    for (const x of pair) for (const y of pair) r.rod(m.cream,[.18*x,.18*y,.005],[.279*x,.279*y,.005],.025,.029);
  }
}

function cabinet(k:Kit,f:Face) {
  const {m}=k, {box,plate,add,drum,oval,rod}=shop(k,f);
  // Curved lacquer doors with interlaced bronze grille work.
  const arc=(w:number,d:number):Plan=>series(21).map(i=>[w*Math.cos(pi*i/20),.109+d*Math.sin(pi*i/20)]);
  plate(m.oak,arc(.719,.394),.908,.721);
  plate(m.oak,arc(.746,.408),.934,.037);
  plate(m.marble,arc(.735,.401),.953,.019);
  for (const d of pair) {
    box(m.oak,d*.563,.128,.298,.043,.254,.046);
    box(m.oak,d*.651,.139,.15,.046,.278,.051);
    box(m.gold,d*.563,.036,.298,.049,.067,.051);
    box(m.bronze,d*.134,.778,.508,.03,.035,.02);
  }
  for (const j of series(4)) {
    const a=(j+.5)*pi/4;
    const u=.713*Math.cos(a),v=.106+.399*Math.sin(a);
    const face=frame(f,u,0,v,Math.atan2(-.407*Math.cos(a),.713*Math.sin(a)));
    const b=shop(k,face),w=j===0||j===3?.317:.465;
    b.box(m.enamel,0,.437,.006,w,.428,.017);
    panelFrame(k,face,0,.44,.027,w+.035,.489,.031,.051,m.oak);
    panelFrame(k,face,0,.791,.024,w+.041,.152,.024,.042,m.oak);
    for (const sign of pair) {
      const profile=new T.TorusGeometry(w*.48,.009,4,12,pi);
      profile.rotateZ(sign<0?-pi/2:pi/2);
      profile.scale(1,.202/(w*.48),1);
      b.add(m.oak,[sign*w*.469,.44,.046],profile);
    }
    b.oval(m.gold,0,.795,.057,.016,.016,.022);
    b.oval(m.gold,w*.324,.62,.057,.013,.015,.018);
  }
  // Espresso machine, small porcelain cup and saucer.
  box(m.enamel,-.374,1.092,.218,.15,.279,.232,.027);
  box(m.iron,-.375,.973,.316,.142,.041,.191,.017);
  box(m.iron,-.374,1.172,.324,.149,.136,.159,.027);
  add(m.steel,[-.374,1.177,.403],new T.TorusGeometry(.043,.007,4,14));
  rod(m.steel,[-.375,1.126,.371],[-.375,1.081,.373],.02);
  drum(m.silk,-.374,1.025,.365,.033,.061,.022);
  oval(m.gold,-.375,1.244,.257,.011,.008,.014);
  joinery(k,f).cup(.231,.953,.278,.846);
}

function tub(k:Kit,room: Face) {
  const {m}=k;
  const f=frame(room,4.023,0,.997,-pi/2-.155);
  roundel(k,f);
  cabinet(k,f);
  const {box,rod,plate,drum,oval}=shop(k,room);
  const cx=3.511,cz=.996;
  plate(m.marble,[[3.008,-.094],[3.842,-.094],[4.166,2.121],[3.008,2.121]],
    .572,.056,[ellipse(cx,cz,.286,.864,32)]);
  box(m.marble,3.071,.264,cz,.119,.537,2.204);
  box(m.marble,cx,.262,1.996,.889,.548,.214);
  box(m.marble,3.421,.261,-.038,.814,.54,.124);
  basin(k,room,cx,.572,cz,.286,.864,.388);
  taps(k,frame(room,3.131,.572,1.332,-pi/2));
  rod(m.steel,[3.11,.577,1.676],[3.11,.789,1.676],.027,.027,true);
  oval(m.steel,3.104,.801,1.679,.041,.055,.048);
  box(m.silk,3.121,.615,.562,.209,.082,.383,.034);
  const inner=shop(k,frame(f,0,0,-.047,pi));
  inner.box(m.marble,0,.732,.089,2.208,.363,.125);
  inner.box(m.marble,0,.914,.135,2.143,.04,.203);
  inner.box(m.nero,0,.714,.158,1.091,.18,.049);
  inner.box(m.silk,-.074,.688,.183,.526,.102,.097,.024);
  drum(m.enamel,3.934,.686,1.827,.038,.213);
  drum(m.silk,3.934,.688,1.827,.039,.085);
}

function orchids(k:Kit,f:Face) {
  const {m}=k,{drum,rod,oval}=shop(k,f);
  drum(m.silk,0,.06,0,.064,.121,.052,12);
  for (const d of pair) {
    rod(m.evergreen,[0,.086,0],[.051*d,.288,.014],.005);
    rod(m.evergreen,[.051*d,.288,.014],[-.004,.368,.035],.004);
    oval(m.evergreen,d*.053,.127,.023,.061,.022,.026);
    for (const i of series(3)) {
      const x=d*(.068-.02*i),y=.269+i*.052;
      oval(m.peonies,x,y,.033,.015,.017,.012);
      for(const q of pair) oval(m.silk,x+.022*q,y+.006,.025,.019,.019,.014);
    }
  }
}

function vanity(k:Kit,room:Face) {
  const {m}=k;
  const f=frame(room,2.103,0,2.075,pi);
  const {box,rod,add,plate,drum,source}=shop(k,f);
  const mirror=frame(f,0,1.647,.064);
  const panel=(w:number,h:number,v:number)=>{
    const poly=octagon(w,h,.188);
    return [...poly,poly[0]].map(([u,y])=>mirror(u,y,v));
  };
  box(m.marble,0,1.358,-.071,1.878,2.746,.151);
  box(m.mirror,0,1.677,.053,1.735,1.574,.024);
  const bevel=octagon(.626,.557,.188);
  const glass=new T.Shape(bevel.map(([x,y])=>new T.Vector2(x,y)));
  add(m.mirror,[0,1.647,.143],new T.ShapeGeometry(glass));
  ribbon(k.g,panel(.623,.555,.081),panel(.704,.639,.014),m.steel);
  ribbon(k.g,panel(.704,.639,.014),panel(.718,.648,.005),m.bronze);
  const sinks=pair.map(d=>ellipse(d*.425,.348,.249,.151,32));
  plate(m.nero,rectangle(-.897,.897,.022,.647),.876,.068,sinks);
  box(m.marble,0,.924,.064,1.761,.105,.129);
  box(m.nero,0,.756,.584,1.725,.114,.044);
  box(m.nero,0,.168,.331,1.275,.059,.376);
  box(m.steel,0,.169,.536,1.29,.025,.039);
  for (const j of series(35)) {
    const x=(j-17)*.0465;
    add(m.steel,[x,.756,.609],new T.TorusGeometry(.038,.0034,4,12).scale(1,1.274,1));
  }
  for (const d of pair) {
    const x=d*.425;
    basin(k,f,x,.876,.348,.249,.151,.112);
    taps(k,frame(f,x,.877,.141));
    rod(m.steel,[d*.822,.029,.588],[d*.822,.828,.588],.03,.03,true);
    rod(m.steel,[d*.623,.172,.523],[d*.822,.093,.582],.024,.024,true);
    rod(m.steel,[d*.813,.617,.601],[d*.041,.617,.6],.024,.024,true);
    box(m.silk,x,.542,.627,.182,.225,.065,.019);
    monogram(k,frame(f,x,.499,.664),.056,m.gold);
    add(m.silk,[d*.282,.274,.371],new T.CylinderGeometry(.081,.081,.313,14).rotateX(pi/2));
    for (const r of [.042,.061]) add(m.sand,[d*.282,.274,.531],new T.TorusGeometry(r,.0037,4,12));
    box(m.marble,d*.908,1.257,.304,.086,2.718,.658);
    const u=d*.776;
    rod(m.steel,[u,1.692,.041],[u,1.692,.247],.029);
    drum(m.steel,u,1.733,.248,.021,.093);
    drum(m.light,u,1.861,.248,.061,.185,.067,14);
    drum(m.steel,u,1.962,.248,.067,.015);
    drum(m.steel,u,1.765,.248,.069,.014);
    source(u,1.82,.34);
    drum(m.enamel,d*.123,.948,.221,.031,.143,.031,10);
    drum(m.cream,d*.123,.953,.221,.032,.068);
    drum(m.enamel,d*.123,1.038,.221,.014,.042);
  }
  orchids(k,frame(f,0,.878,.204));
  box(m.iron,0,.892,.451,.319,.032,.145);
  box(m.silk,0,.947,.452,.27,.082,.126,.024);
  const close=frame(f,.759,1.446,.431,-.429);
  const hand=shop(k,close);
  hand.add(m.steel,[0,0,0],new T.TorusGeometry(.098,.008,5,20));
  hand.add(m.mirror,[0,0,.003],new T.CircleGeometry(.096,20));
  rod(m.steel,[.771,1.414,.409],[.811,1.401,.068],.018);
}

function shower(k:Kit,room:Face) {
  const {m}=k,{box,oval,rod,drum,skin}=shop(k,room);
  box(m.marble,.571,.038,.46,1.094,.076,1.119);
  box(m.marble,.134,1.351,.486,.17,2.796,1.244);
  box(m.marble,.624,1.372,1.061,1.172,2.753,.098);
  box(m.marble,.561,1.361,2.082,1.139,2.749,.097);
  box(m.iron,.733,.081,.405,.156,.013,.159);
  for (const i of series(5)) box(m.steel,.733+(i-2)*.027,.092,.405,.009,.012,.149);
  rod(m.steel,[.191,2.192,.409],[.622,2.192,.408],.031,.031,true);
  drum(m.steel,.61,2.156,.41,.143,.04,.154,18);
  drum(m.iron,.61,2.132,.41,.12,.012,.12,18);
  box(m.steel,.238,1.168,.424,.06,.198,.424,.023);
  for (const d of pair) box(m.steel,.292,1.137,.423+.118*d,.079,.074,.042,.021);
  rod(m.steel,[.305,1.28,.796],[.305,1.966,.796],.024);
  oval(m.steel,.316,1.87,.778,.029,.121,.046);
  for (const i of series(3)) {
    const z=.316+i*.165;
    drum(m.enamel,.286,1.515,z,.044,.199);
    drum(m.cream,.286,1.518,z,.045,.076);
    drum(m.enamel,.286,1.643,z,.018,.058);
    box(m.iron,.316,1.671,z,.117,.021,.02);
  }
  const door=shop(k,frame(room,1.111,0,.469,-pi/2));
  door.skin(m.clear,0,1.141,0,1.087,2.194);
  door.box(m.steel,0,2.238,.011,1.131,.033,.038);
  door.box(m.steel,.322,1.087,.051,.032,.424,.043);
  door.box(m.silk,-.051,1.024,.073,.372,.541,.065,.031);
  box(m.cream,.423,.233,1.568,.397,.403,.394,.147);
  oval(m.silk,.576,.375,1.571,.35,.129,.227,16);
  oval(m.cream,.589,.463,1.565,.33,.061,.219,16);
  box(m.cream,.167,.431,1.559,.167,.77,.455,.044);
  skin(m.mirror,.601,1.575,1.127,.876,.823);
}

export function bath(k:Kit,room:Face) {
  const {m}=k,{box,plate,drum,oval,source}=shop(k,room);
  for (const [x,w] of [[.694,1.488],[3.311,1.111]]) box(m.sage,x,1.364,-.168,w,2.746,.12);
  box(m.cream,2.1,2.447,-.167,1.481,.578,.124);
  for (const d of pair) {
    box(m.cream,2.1+d*.633,1.096,-.176,.083,2.203,.195);
    box(m.cream,2.1+d*.627,1.066,-.518,.056,2.109,.597);
    box(m.mirror,2.1+d*.627,1.129,-.519,.063,1.717,.428);
    box(m.steel,2.1+d*.596,1.011,-.733,.067,.041,.038);
  }
  tub(k,room);
  shower(k,room);
  vanity(k,room);
  const cove=shop(k,frame(room,2.076,0,.872));
  cove.plate(m.cream,rectangle(-1.978,1.971,-1.046,1.326),2.728,.243,[octagon(.934,.856,.362)]);
  cove.plate(m.light,octagon(1.03,.91,.331),2.694,.086,[octagon(.817,.746,.321)]);
  cove.plate(m.cream,octagon(.849,.761,.316),2.755,.119);
  drum(m.bronze,2.091,2.574,.884,.125,.134,.064,14);
  oval(m.light,2.091,2.497,.884,.239,.104,.236,16);
  drum(m.bronze,2.091,2.391,.884,.035,.025,.024);
  source(2.091,2.308,.884);
  plate(m.marble,rectangle(.033,4.077,-.15,2.161),.016,.04);
  cove.rim(m.nero,octagon(.821,.801,.289),octagon(.777,.746,.273),.019);
}
