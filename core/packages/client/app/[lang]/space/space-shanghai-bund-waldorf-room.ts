import * as T from 'three';
import { wordmark, type Plan } from './space-shanghai-block';
import {
  axis, datum, floor, frame, pair, pi, rectangle, river, room, series, shop, type Kit,
} from './space-shanghai-bund-waldorf-kit';
import { joinery, panelFrame, seat } from './space-shanghai-bund-waldorf-furniture';
import { bath } from './space-shanghai-bund-waldorf-bath';
import { chandelier, king } from './space-shanghai-bund-waldorf-linen';

const suite=frame(datum,river-room.length,floor(room.row),axis-room.u);
const length=room.length, half=room.width/2;
const opening=-1.037;

function shell(k:Kit) {
  const {m}=k,{plate,box,rod,drum}=shop(k,suite);
  // Floor, crown mouldings, high central sill and deeper side seats at
  // the actual open bay. No screen or skyline image behind the glass.
  plate(m.marble,rectangle(-2.512,0,-4.904,4.904),0,.194);
  plate(m.marble,rectangle(0,4.218,-half,half),0,.194);
  plate(m.rug,rectangle(4.218,length-.209,-half,half),0,.194);
  box(m.cream,5.398,2.862,0,10.83,.15,2*half);
  for (const d of pair) {
    box(m.sage,length*.5,1.432,d*(half-.063),length-.046,2.986,.126);
    box(m.cream,7.334,.103,d*2.131,6.593,.208,.062);
    box(m.cream,7.342,.207,d*2.097,6.603,.036,.069);
    for (const [y,w,h] of [[2.342,.177,.051],[2.461,.268,.251],[2.591,.304,.046],[2.673,.405,.131],[2.759,.497,.068]]) {
      box(m.cream,7.095,y,d*(2.196-w*.5),6.585,h,w);
      box(m.cream,7.094+3.19*d-d*w*.5,y-.006,0,w,h,4.332-w*1.09);
    }
    box(m.cream,length-.376,1.42,d*1.987,.743,2.854,.352);
    box(m.cream,length-.351,1.445,d*1.802,.382,2.879,.022);
    box(m.cream,length-.741,1.349,d*1.984,.06,2.737,.411);
  }
  box(m.cream,length-.473,2.692,0,1.091,.259,4.385);
  box(m.cream,length-.478,2.553,0,1.084,.048,4.371);
  for (const i of series(5)) drum(m.light,length-.597,2.526,(i-2)*.788,.042,.025,.038);
  box(m.cream,length-.458,.356,0,.131,.717,1.84);
  box(m.cream,length-.503,.091,0,.073,.18,1.89);
  const sill=frame(suite,length-.532,0,0,pi/2);
  panelFrame(k,sill,0,.442,.003,1.592,.377,.022,.029,m.cream);
  const ceiling:Plan=[[4.574,-1.466],[4.874,-1.764],[9.424,-1.764],[9.726,-1.466],
    [9.726,1.466],[9.424,1.764],[4.874,1.764],[4.574,1.466]];
  for (const [i,[x,z]] of ceiling.entries()) {
    const [a,b]=ceiling[(i+1)%ceiling.length];
    rod(m.cream,[x,2.741,z],[a,2.741,b],.044,.036);
  }
  box(m.cream,3.737,2.443,opening,.29,.433,1.973);
  box(m.iron,3.906,2.466,opening,.046,.143,1.169);
  for (const j of series(25)) {
    const f=frame(suite,3.938,2.472,opening+(j-12)*.045,-pi/2);
    shop(k,f).add(m.cream,[0,0,0],new T.TorusGeometry(.049,.003,4,10).scale(.542,1.317,1));
  }
}

function foyer(k:Kit) {
  const {m}=k, {box,drum,source,plate}=shop(k,suite);
  box(m.sage,-2.452,1.286,0,.134,2.816,9.731);
  box(m.cream,-1.237,2.61,0,2.498,.177,9.774);
  box(m.cream,.011,2.37,opening,.173,.678,1.292);
  for (const [a,b] of [[-4.833,opening-.586],[opening+.586,4.833]]) box(m.cream,-.016,1.31,(a+b)/2,.132,2.786,b-a);
  for (const d of pair) {
    box(m.cream,-1.236,1.255,d*4.851,2.521,2.796,.116);
    box(m.oak,-1.123,.106,d*4.774,2.493,.226,.064);
    box(m.oak,-.018,1.046,opening+d*.587,.271,2.121,.086);
    box(m.oak,-.108,1.037,opening+d*.639,.091,2.218,.106);
    box(m.bronze,-.157,1.244,opening+d*.641,.028,1.691,.017);
  }
  box(m.oak,-.112,2.122,opening,.139,.141,1.41);
  // Walnut room door hinged open clear of the through line.
  const leaf=frame(suite,.601,0,opening-.555);
  const door=shop(k,leaf);
  door.box(m.oak,0,1.024,0,1.104,2.036,.071);
  for (const sign of pair) {
    for (const [y,h] of [[.425,.591],[.91,.203],[1.49,.864]]) {
      panelFrame(k,leaf,0,y,sign*.041,.797,h,.029,.029,m.oak);
      panelFrame(k,leaf,0,y,sign*.061,.751,h-.048,.009,.022,m.bronze);
    }
    door.box(m.steel,.45,.956,sign*.052,.061,.194,.023);
    door.box(m.gold,.395,.975,sign*.112,.136,.027,.034);
  }
  const roomPlate=frame(suite,-.105,1.521,opening+.935,pi/2);
  shop(k,roomPlate).box(m.iron,0,0,0,.278,.173,.043);
  wordmark(k.g,roomPlate,k.font,'1707',[0,.001,.023],.193,.066,m.gold,{depth:.004,weight:0,curveSegments:2});
  const wall=frame(suite,-2.372,0,opening,-pi/2);
  const p=shop(k,wall);
  for (const pos of [-2.279,.057,2.59,4.891]) {
    panelFrame(k,wall,pos,1.398,.001,1.364,1.673,.063,.077,m.oak);
    p.skin(m.painted,pos,1.397,.024,1.237,1.557);
    p.box(m.bronze,pos,2.257,.12,.602,.07,.158);
    p.box(m.line,pos,2.223,.136,.591,.021,.105);
  }
  const {standard}=joinery(k,wall);
  for (const d of pair) standard(d*1.142,0,.263,1.777,.188);
  plate(m.rug,rectangle(-2.038,-.414,-4.725,4.725),.014,.018);
  for (const i of series(4)) {
    drum(m.light,-1.245,2.49,(i-1.5)*2.455,.078,.084);
    source(-1.239,2.407,(i-1.5)*2.455);
  }
  for (const x of [.694,2.092,3.487]) {
    const s=shop(k,frame(suite,x,0,-1.009));
    s.rim(m.nero,rectangle(-.635,.635,-.603,.603),rectangle(-.591,.591,-.557,.557),.008);
    s.rim(m.nero,[[-.529,0],[0,-.529],[.529,0],[0,.529]],[[-.497,0],[0,-.497],[.497,0],[0,.497]],.009);
    drum(m.light,x,2.355,-.948,.046,.028);
  }
  box(m.cream,1.877,2.486,-1.162,3.789,.232,2.14);
  for (const d of pair) box(m.cream,3.846,1.143,opening+d*.572,.168,2.294,.123);
  box(m.cream,3.847,2.196,opening,.171,.112,1.233);
  box(m.sage,3.783,1.142,-1.923,.196,2.305,.551);
  box(m.sage,3.789,1.142,-.315,.18,2.298,.35);
  box(m.steel,3.919,1.243,-1.857,.046,.109,.097);
  // The mirrored wardrobe and console face the double door of the bath.
  box(m.cream,2.378,1.171,-1.938,2.397,2.385,.396);
  for (const i of series(3)) {
    const x=1.562+i*.787;
    panelFrame(k,suite,x,1.182,-1.704,.719,2.103,.031,.061,m.cream);
    box(m.mirror,x,1.19,-1.715,.63,2.035,.029);
    box(m.steel,x+.253,1.087,-1.654,.017,.206,.018);
  }
}

function tv(k:Kit) {
  const {m}=k;
  const f=frame(suite,6.875,0,-2.14);
  const {box,rod,add,oval}=shop(k,f);
  box(m.cream,0,1.208,.039,1.919,2.413,.127);
  for (const d of pair) {
    box(m.cream,d*.941,1.207,.127,.073,2.442,.039);
    box(m.cream,d*.566,1.21,.119,.032,2.451,.031);
  }
  box(m.enamel,0,1.572,.173,1.361,.797,.103,.021);
  box(m.iron,0,1.573,.233,1.315,.758,.022);
  box(m.enamel,0,1.018,.158,1.164,.229,.067);
  box(m.oak,0,.394,.342,1.811,.684,.625,.041);
  box(m.nero,0,.083,.339,1.694,.166,.574);
  box(m.oak,0,.736,.34,1.872,.044,.712,.017);
  box(m.marble,0,.769,.348,1.809,.032,.662,.014);
  for (const j of series(4)) {
    const x=(j-1.5)*.411;
    panelFrame(k,f,x,.431,.658,.39,.559,.033,.029,m.oak);
    oval(m.steel,x+(j%2?-.14:.14),.562,.688,.017,.017,.021);
  }
  box(m.silk,.629,.908,.371,.288,.241,.16,.018);
  add(m.sea,[.631,1.021,.399],new T.TorusGeometry(.068,.006,4,12,pi));
  box(m.sand,.339,.864,.348,.211,.162,.162);
  box(m.sea,.341,.864,.347,.027,.17,.169);
  box(m.enamel,.031,.797,.537,.066,.025,.172,.009);
  for (const d of pair) {
    const x=d*1.632;
    panelFrame(k,f,x,1.556,.041,.735,1.163,.027,.068,m.steel);
    panelFrame(k,f,x,1.556,.047,.683,1.114,.024,.05,m.oak);
    box(m.silk,x,1.556,.021,.647,1.075,.024);
    // Hanging bird cage and two small brush-like silhouettes.
    const ink=shop(k,frame(f,x,1.535,.044));
    ink.rod(m.nero,[-.072,-.196,0],[-.07,.435,0],.004);
    ink.add(m.iron,[-.071,-.241,.001],new T.TorusGeometry(.063,.0037,4,12).scale(1,1.487,1));
    for (let i=-2;i<=2;i++) ink.box(m.nero,-.071+i*.024,-.25,.003,.003,.123,.006);
    ink.box(m.iron,-.07,-.323,.006,.091,.026,.011);
    for (let j=0;j<2;j++) {
      const a=.117-.179*j, y=.015+.251*j;
      ink.oval(m.nero,a,y,.006,.034,.015,.004,7);
      ink.rod(m.nero,[a-.016,y,.006],[a-.045,y+.028,.007],.009);
      ink.rod(m.nero,[a+.018,y,.006],[a+.041,y-.043,.008],.008);
    }
    rod(m.steel,[x,2.251,.02],[x,2.262,.197],.019);
    box(m.steel,x,2.252,.202,.419,.036,.039);
    box(m.light,x,2.236,.209,.399,.016,.023);
  }
  for (const d of pair) {
    const x=-1.665+d*.317;
    rod(m.oak,[x,.006,.104],[x,.532,.564],.043);
    rod(m.oak,[x,.006,.503],[x,.526,.087],.038);
  }
  for (const z of [.087,.564]) box(m.oak,-1.665,.537,z,.779,.049,.051);
  for (const j of series(4)) box(m.iron,-1.909+j*.164,.539,.327,.059,.013,.486);
}

function curtains(k:Kit) {
  const {m}=k;
  const {add,box}=shop(k,suite);
  for (const d of pair) {
    for (const [j,mat] of [m.cream,m.sand].entries()) {
      const cloth=new T.PlaneGeometry(1,1,36,7);
      const p=cloth.attributes.position;
      for (let i=0;i<p.count;i++) {
        const t=p.getX(i)+.5,v=.5-p.getY(i);
        const pleat=2*pi*(t*5+.049*Math.sin(v*2.183+t));
        const x=10.545-.13*j+.067*Math.cos(pleat)+.027*Math.sin(pi*v);
        const y=2.616-2.601*v+.009*Math.cos(pleat)*v;
        const z=d*(1.501+.041*j+.496*t+.061*Math.sin(pi*v)+.023*Math.sin(pleat));
        p.setXYZ(i,x,y,z);
      }
      const idx=cloth.index!.array;
      if (d<0) for (let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]];
      cloth.computeVertexNormals();
      add(mat,[0,0,0],cloth);
    }
    box(m.cream,10.512,2.504,d*1.816,.413,.063,.582);
  }
}

function desk(k:Kit) {
  const {m}=k;
  const f=frame(suite,9.039,0,-1.241,-pi/2);
  const {box,rod,drum}=shop(k,f);
  box(m.oak,0,.719,0,1.623,.09,.755,.042);
  box(m.nero,0,.774,0,1.614,.024,.746,.011);
  for (const d of pair) {
    for (const sign of pair) {
      const x=d*.721,z=sign*.273;
      rod(m.oak,[x,.736,z],[x*.927,.39,z*.856],.061);
      rod(m.oak,[x*.927,.39,z*.856],[x*.969,.051,z*.944],.039);
      drum(m.bronze,x*.969,.054,z*.944,.026,.093,.031);
    }
    box(m.oak,0,.653,d*.289,1.509,.082,.042);
  }
  box(m.iron,0,.793,0,.527,.012,.336);
  box(m.silk,.129,.803,0,.234,.008,.314);
  rod(m.steel,[-.021,.807,.102],[-.167,.808,.143],.009);
  box(m.enamel,.594,.812,.191,.277,.051,.172,.019);
  joinery(k,f).cup(-.489,.786,-.127);
  seat(k,frame(f,0,.006,.711,pi),m.sand);
  drum(m.enamel,.523,.174,-.107,.114,.341,.089,14);
  drum(m.steel,.523,.342,-.107,.116,.018,.116,14);
  const floorLamp=shop(k,suite);
  const x=8.48,z=-1.924;
  floorLamp.drum(m.bronze,x,.031,z,.151,.057,.179,14);
  floorLamp.drum(m.iron,x,.746,z,.017,1.488,.024,10);
  floorLamp.rod(m.steel,[x,1.233,z],[x+.237,1.252,z+.251],.021,.021,true);
  floorLamp.drum(m.steel,x+.237,1.361,z+.251,.019,.284,.023);
  floorLamp.drum(m.light,x+.237,1.626,z+.251,.129,.276,.204,18);
  floorLamp.drum(m.bronze,x+.237,1.486,z+.251,.207,.013,.208,18);
  floorLamp.oval(m.gold,x,1.492,z,.032,.039,.031);
  floorLamp.source(x+.237,1.448,z+.251);
}

function readingCorner(k:Kit) {
  const {m}=k,{box,rod}=shop(k,suite);
  const armchair=frame(suite,9.851,0,1.035,1.689);
  seat(k,armchair,m.sand,true);
  const p=shop(k,armchair);
  for (const d of pair) {
    p.box(m.sand,d*.387,.504,.073,.109,.438,.614,.054,.158);
    p.box(m.bronze,d*.427,.531,.063,.011,.175,.42);
  }
  p.box(m.sand,0,.804,-.329,.769,.658,.202,.097,-.201);
  p.box(m.sea,0,.687,-.129,.49,.302,.132,.053,-.204);
  panelFrame(k,armchair,0,.694,-.047,.37,.187,.016,.013,m.bronze);
  box(m.sand,9.059,.279,1.033,.659,.458,.716,.091);
  box(m.painted,9.061,.472,1.031,.684,.172,.724,.072);
  const {standard}=joinery(k,suite);
  standard(10.018,0,1.807,1.742,.232);
  for (const q of pair) for (const d of pair) {
    rod(m.oak,[9.339+q*.173,.019,1.853+d*.167],[9.341+q*.162,.603,1.85+d*.155],.039);
  }
  shop(k,suite).drum(m.oak,9.341,.604,1.854,.273,.051,.277,14);
}

export function guestRoom(k:Kit) {
  shell(k);
  foyer(k);
  bath(k,suite);
  tv(k);
  king(k,suite);
  chandelier(k,frame(suite,6.909,0,-.612));
  curtains(k);
  desk(k);
  readingCorner(k);
}
