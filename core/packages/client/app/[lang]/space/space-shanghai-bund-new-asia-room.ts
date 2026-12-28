import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import {
  bedroom, guestFloor, pair, pi, signs, type NewAsia,
} from './space-shanghai-bund-new-asia-kit';
import { chair, curtain, fitting, lamp, posy } from './space-shanghai-bund-new-asia-furniture';

// Sixth-floor king room across a pair of casements. Keep horizontal
// dimensions tied to the exterior masonry, including the centre mullion.
const f=bedroom, y=guestFloor, h=2.831, depth=9.01, rear=11.136;
const windowZ=-.403, half=pair/2, bedZ=-3.688;

function shell(k: NewAsia) {
  const {m,box,cylinder,lamps}=k;
  box(f,[pair,.136,rear-.154],[0,y-.068,-(rear+.154)/2],m.wood);
  box(f,[pair,.134,rear-.202],[0,y+h+.067,-(rear+.202)/2],m.cream);
  box(f,[pair,h,.145],[0,y+h/2,-rear],m.cream);
  for (const d of signs) {
    const x=d*(half-.071);
    box(f,[.142,h+.012,rear-.209],[x,y+h/2,-(rear+.209)/2],m.cream);
    box(f,[.044,.132,rear-.316],[d*(half-.156),y+.061,-(rear+.316)/2],m.wood);
    box(f,[.059,.041,8.289],[d*(half-.159),y+.817,-4.558],m.flax);
    box(f,[.236,.163,8.629],[d*(half-.236),y+h-.083,-4.59],m.cream);
    box(f,[.347,.072,8.586],[d*(half-.299),y+h-.034,-4.617],m.linen);
    box(f,[.074,.029,8.567],[d*(half-.441),y+h-.083,-4.613],m.brass);
    const centre=d*1.339;
    box(f,[1.811,.69,.221],[centre,y+.342,windowZ],m.cream);
    box(f,[1.802,.375,.246],[centre,y+h-.162,windowZ],m.cream);
    box(f,[1.875,.053,.386],[centre,y+.701,windowZ-.039],m.marble);
    box(f,[.983,h,.245],[d*2.714,y+h/2,windowZ],m.cream);
    curtain(k,f,1.012,2.668,[d*2.448,y+1.397,-.603],m.flax);
    curtain(k,f,.412,2.625,[d*1.843,y+1.375,-.671],m.linen);
    cylinder(f(d*1.637,y+h-.051,-1.783),.073,.051,m.lamp,10);
    lamps.push(f(d*1.672,y+h-.242,-1.776));
  }
  box(f,[.924,h,.259],[0,y+h/2,windowZ],m.cream);
  box(f,[6.333,.159,.246],[0,y+h-.064,-.872],m.cream);
  box(f,[6.041,.036,.096],[0,y+h-.088,-.744],m.shade);
  // Dark hallway, pale wainscot and a real connection through both sides
  // of the door lining. The open leaf folds against the entrance closet.
  box(f,[pair-.244,.027,1.995],[0,y+.006,-10.029],m.flax);
  for (const z of [-9.387,-10.705]) {
    box(f,[pair-.322,.012,.068],[0,y+.024,z],m.brass);
    box(f,[pair-.346,.011,.036],[0,y+.023,z-.085],m.linen);
  }
  for (const x of [-2.165,0,2.165]) {
    box(f,[1.999,h,.159],[x,y+h/2,-rear+.112],m.wood);
    box(f,[1.689,h-.423,.068],[x,y+h/2,-rear+.216],m.flax);
    box(f,[1.527,h-.579,.079],[x,y+h/2,-rear+.257],m.cream);
    box(f,[.164,1.081,.105],[x,y+1.665,-rear+.328],m.brass);
    box(f,[.122,.973,.087],[x,y+1.651,-rear+.381],m.shade);
    cylinder(f(x,y+h-.061,-10.024),.084,.063,m.lamp,10);
    lamps.push(f(x,y+1.626,-rear+.546));
  }
  // Internal doorway centred at -1.542 m.
  const left=-2.115, right=-.969, head=2.272;
  box(f,[half+left,h,.167],[(left-half)/2,y+h/2,-depth],m.cream);
  box(f,[half-right,h,.167],[(right+half)/2,y+h/2,-depth],m.cream);
  box(f,[right-left,h-head,.171],[(left+right)/2,y+(head+h)/2,-depth],m.cream);
  for (const x of [left,right]) box(f,[.106,head,.207],[x,y+head/2,-depth],m.wood);
  box(f,[1.242,.105,.209],[-1.542,y+head,-depth],m.wood);
  box(f,[.078,head-.063,1.031],[-1.021,y+head/2,-8.459],m.wood);
  box(f,[.023,1.78,.789],[-1.067,y+1.126,-8.475],m.flax);
  box(f,[.096,.237,.07],[-1.123,y+1.019,-8.104],m.brass);
  box(f,[.045,.033,.188],[-1.167,y+1.104,-8.161],m.brass);
  box(f,[.34,.399,.052],[-2.443,y+1.441,-9.119],m.onyx);
  const plate=fitting(f,-2.443,-9.152,pi);
  k.sign(plate,'6',[0,y+1.443,.001],.167,.195,m.shade,.013);
  // Entry wardrobe. Panel lines, two hanging knobs and a lit luggage shelf.
  box(f,[.531,2.551,1.76],[-2.914,y+1.279,-7.747],m.wood);
  for (const z of [-8.139,-7.361]) {
    box(f,[.083,2.319,.756],[-2.636,y+1.229,z],m.flax);
    box(f,[.041,.504,.032],[-2.567,y+1.187,z+(z<-7.8?.291:-.291)],m.brass);
  }
  box(f,[.612,.393,.816],[-2.891,y+.212,-6.314],m.wood);
  box(f,[.659,.088,.86],[-2.859,y+.443,-6.317],m.flax);
  for (const z of [-6.571,-6.321,-6.071]) box(f,[.608,.016,.037],[-2.861,y+.493,z],m.brass);
  lamps.push(f(-1.609,y+h-.217,-7.347));
  cylinder(f(-1.616,y+h-.042,-7.317),.081,.052,m.lamp,10);
}

function rug(k: NewAsia) {
  const {m,box}=k;
  const w=3.737, d=3.363;
  box(f,[w,.019,d],[1.015,y+.008,bedZ],m.flax);
  for (let i=-4;i<=4;i++) {
    for (const n of [-1,0,1]) {
      const x=1.015+i*.422+n*.048;
      box(f,[n?.012:.025,.004,d-.012],[x,y+.019,bedZ],n?m.cream:m.wood);
      if (Math.abs(i)<=3) {
        const z=bedZ+.421*i+n*.048;
        box(f,[w-.013,.004,n?.012:.025],[1.015,y+.022,z],n?m.cream:m.wood);
      }
    }
  }
}

// Linen drapes over the two long mattress edges and the foot. A sampled
// folded surface gives the hem its own silhouette and keeps its inner
// corners apart; no material or duplicate mesh is needed for creases.
function duvet(k: NewAsia, bed: Face) {
  const geo=new THREE.PlaneGeometry(1,1,23,17).rotateX(-pi/2);
  const p=geo.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const a=p.getX(i)*2, b=p.getZ(i)+.5;
    const edge=Math.max(0,(Math.abs(a)-.733)/.267);
    const end=Math.max(0,(b-.789)/.211);
    const fold=Math.sin(36.5*a+.231*Math.sin(12.3*b))*.009+Math.cos(11.1*b-.543*a)*.013;
    const top=.677+fold+.035*Math.exp(-((b-.082)**2)*498);
    const drop=.461*(1-(1-edge**1.42)*(1-end**1.42));
    const width=1.303*a-Math.sign(a)*.249*edge**1.527;
    const z=.329+b*2.217-.312*end**1.68;
    p.setXYZ(i,width+.027*edge*Math.cos(32*b),y+top-drop,z+.022*end*Math.cos(18*a));
  }
  onFace(k.g,bed,geo,k.m.linen);
}

function king(k: NewAsia) {
  const {m,box,soft,cylinder,pane,lamps}=k;
  const bed=fitting(f,3.074,bedZ,pi/2);
  box(bed,[3.262,2.139,.087],[0,y+1.416,-.027],m.flax);
  for (const d of signs) {
    box(bed,[.059,2.236,.082],[d*1.652,y+1.416,.016],m.marble);
    box(bed,[3.346,.052,.099],[0,y+1.412+d*1.117,.022],m.marble);
  }
  soft(bed,[2.467,1.042,.18],[0,y+.713,.131],m.cream,.086);
  for (let j=0;j<3;j++) for (let i=0;i<10;i++) {
    const u=(i-4.5)*.227+(j%2?-.058:.043);
    const stud=new THREE.CircleGeometry(.018,7).translate(u,y+.752+.188*j,.224);
    onFace(k.g,bed,stud,m.flax);
  }
  box(bed,[1.929,.218,1.966],[0,y+.183,1.195],m.wood);
  soft(bed,[2.049,.273,2.043],[0,y+.414,1.201],m.linen,.104);
  duvet(k,bed);
  for (const d of signs) {
    soft(bed,[.904,.539,.216],[d*.485,y+.902,.458],m.linen,.105,-.228);
    soft(bed,[.875,.461,.198],[d*.479,y+.855,.635],m.cream,.096,-.24);
    soft(bed,[.669,.234,.158],[d*.465,y+.753,.782],m.blue,.069,-.118);
    const u=d*1.482;
    box(bed,[.507,.358,.451],[u,y+.267,.398],m.wood);
    box(bed,[.446,.176,.041],[u,y+.324,.647],m.flax);
    box(bed,[.126,.021,.046],[u,y+.346,.682],m.brass);
    box(bed,[.562,.058,.513],[u,y+.476,.406],m.onyx);
    lamp(k,bed(u,y+.505,.391),.687);
    const neck=u-d*.191;
    cylinder(bed(neck,y+.768,.129),.017,.556,m.brass,8);
    box(bed,[.041,.034,.24],[neck,y+1.04,.233],m.brass);
    cylinder(bed(neck,y+.994,.342),.054,.104,m.iron,10,.037);
    cylinder(bed(neck,y+.939,.342),.047,.014,m.lamp,10);
    lamps.push(bed(neck,y+.893,.343));
  }
  soft(bed,[1.69,.306,.434],[0,y+.326,2.572],m.blue,.061);
  for (const u of [-.749,.749]) for (const v of [2.462,2.693]) {
    box(bed,[.043,.188,.041],[u,y+.103,v],m.wood);
  }
  for (const z of [-1.532,-5.837]) {
    const art=fitting(f,3.08,z,pi/2);
    for (const level of [1.288,1.961]) {
      box(art,[.458,.537,.053],[0,y+level,.019],m.wood);
      pane(art,.411,.486,[0,y+level,.049],m.linen);
      pane(art,.313,.296,[0,y+level,.054],m.flax);
      // Repeated fan motif in four letterpress colours.
      const tint=z>-3 ? m.wood:m.iron, sun=level>1.5 ? m.linen:m.brass;
      onFace(k.g,art,new THREE.CircleGeometry(.074,18).translate(0,y+level+.024,.058),sun);
      for (let i=-4;i<=4;i++) {
        const blade=new THREE.Shape();
        blade.moveTo(-.002,.012).lineTo(-.016,.108).lineTo(0,.137)
          .lineTo(.016,.108).lineTo(.002,.012);
        const fan=new THREE.ShapeGeometry(blade).rotateZ(i*.319);
        onFace(k.g,art,fan.translate(0,y+level-.059,.063),i%2?tint:m.brass);
      }
      pane(art,.202,.008,[0,y+level-.087,.061],tint);
      pane(art,.132,.006,[0,y+level-.104,.061],tint);
    }
  }
}

function desk(k: NewAsia) {
  const {m,g,box,pane,soft,lamps,cylinder}=k;
  const tv=fitting(f,-3.111,bedZ,-pi/2);
  box(tv,[2.23,.662,.456],[0,y+.362,.216],m.wood);
  for (const d of signs) {
    for (const level of [.225,.501]) {
      box(tv,[1.057,.246,.033],[d*.541,y+level,.458],m.cream);
      box(tv,[.106,.041,.047],[d*.541,y+level,.486],m.brass);
    }
  }
  box(tv,[2.278,.072,.536],[0,y+.732,.239],m.onyx);
  box(tv,[1.456,.859,.077],[0,y+1.275,.274],m.iron);
  pane(tv,1.396,.793,[0,y+1.28,.317],m.night);
  box(tv,[.29,.099,.15],[0,y+.809,.242],m.iron);
  box(tv,[.127,.023,.023],[0,y+.86,.321],m.fascia);
  for (const x of [-1.168,1.168]) {
    box(tv,[.043,2.277,.067],[x,y+1.427,.009],m.flax);
  }
  const mirror=fitting(f,-3.085,-1.474,-pi/2);
  g.add(new THREE.TorusGeometry(.273,.023,5,26).rotateY(pi/2),m.brass,mirror(0,y+1.628,.048));
  onFace(g,mirror,new THREE.CircleGeometry(.262,24).translate(0,y+1.628,.034),m.silver);
  cylinder(f(-2.431,y+.396,-1.511),.126,.771,m.wood,16,.089);
  cylinder(f(-2.431,y+.041,-1.511),.283,.06,m.brass,16);
  cylinder(f(-2.431,y+.777,-1.511),.52,.079,m.wood,25);
  cylinder(f(-2.431,y+.803,-1.511),.533,.012,m.brass,25);
  posy(k,f(-2.649,y+.826,-1.421),.792);
  lamp(k,f(-1.981,y+.829,-1.584),.561);
  chair(k,fitting(f,-1.659,-1.643,pi/2+.23),y,m.cream,.604);
  chair(k,fitting(f,1.648,-1.404,pi-.419),y,m.ochre,.856);
  soft(f,[.476,.302,.149],[1.642,y+.612,-1.536],m.ochre,.056);
  cylinder(f(.584,y+.286,-1.211),.085,.538,m.brass,12);
  cylinder(f(.584,y+.526,-1.211),.365,.065,m.marble,22);
  posy(k,f(.593,y+.559,-1.269),1.178);
  for (const z of [-2.134,-5.36]) {
    box(f,[.113,.391,.061],[-3.102,y+1.724,z],m.brass);
    box(f,[.181,.024,.037],[-3.038,y+1.814,z],m.brass);
    cylinder(f(-2.982,y+1.92,z),.118,.244,m.shade,12,.096);
    lamps.push(f(-2.798,y+1.84,z));
  }
}

function washroom(k: NewAsia) {
  const {m,box,pane,cylinder,lamps}=k;
  const z=-7.579;
  box(f,[3.767,.048,2.546],[1.272,y+.009,z],m.marble);
  box(f,[.117,h,2.709],[-.619,y+h/2,z],m.cream);
  box(f,[2.491,h,.128],[1.956,y+h/2,-6.282],m.marble);
  box(f,[1.343,.596,.125],[.067,y+h-.295,-6.282],m.cream);
  for (const x of [-.53,.688]) box(f,[.068,2.274,.206],[x,y+1.135,-6.282],m.brass);
  box(f,[1.289,.083,.197],[.081,y+2.252,-6.282],m.brass);
  pane(f,.522,2.159,[.579,y+1.135,-6.165],m.glass);
  box(f,[.033,2.155,.058],[.318,y+1.132,-6.154],m.brass);
  box(f,[1.922,.569,.551],[.466,y+.477,-8.618],m.wood);
  box(f,[2.022,.111,.633],[.47,y+.812,-8.609],m.marble);
  cylinder(f(.476,y+.907,-8.55),.204,.129,m.linen,21,.239);
  cylinder(f(.476,y+.976,-8.55),.195,.006,m.flax,21);
  cylinder(f(.47,y+.988,-8.796),.021,.249,m.brass,9);
  box(f,[.044,.049,.179],[.47,y+1.106,-8.721],m.brass);
  box(f,[1.718,1.009,.075],[.477,y+1.748,-8.851],m.brass);
  pane(f,1.604,.926,[.477,y+1.747,-8.798],m.silver);
  for (const x of [-.437,1.38]) {
    box(f,[.068,.925,.12],[x,y+1.75,-8.766],m.shade);
    lamps.push(f(x,y+1.633,-8.432));
  }
  for (let j=0;j<3;j++) k.soft(f,[.429,.083,.277],[1.128,y+.92+.087*j,-8.589],m.linen,.038);
  box(f,[.433,.027,.269],[-.189,y+.879,-8.553],m.wood);
  for (const d of signs) {
    const x=-.192+.085*d;
    cylinder(f(x,y+.977,-8.541),.053,.172,d<0?m.cream:m.fascia,8,.045);
    cylinder(f(x,y+1.081,-8.541),.021,.037,m.brass,7);
    box(f,[.021,.014,.079],[x,y+1.101,-8.519],m.brass);
  }
  // Clear shower screen with an open south end, sill and brass fittings.
  box(f,[.069,.069,1.668],[1.798,y+.061,-8.056],m.brass);
  pane(fitting(f,1.795,-8.061,pi/2),1.627,2.142,[0,y+1.127,0],m.glass);
  for (const v of [-8.832,-7.239]) box(f,[.047,2.174,.047],[1.795,y+1.129,v],m.brass);
  box(f,[.056,.046,1.693],[1.796,y+2.211,-8.039],m.brass);
  box(f,[.434,.078,.096],[2.469,y+.88,-8.798],m.brass);
  for (const d of signs) {
    box(f,[.038,.042,.127],[2.468+.149*d,y+.889,-8.728],m.brass);
    box(f,[.036,.119,.033],[2.468+.149*d,y+.926,-8.659],m.brass);
  }
  box(f,[.128,.026,.126],[2.481,y+.038,-8.407],m.roof);
  cylinder(f(2.476,y+1.509,-8.833),.022,1.348,m.brass,8);
  box(f,[.041,.039,.493],[2.481,y+2.168,-8.627],m.brass);
  cylinder(f(2.488,y+2.133,-8.365),.141,.044,m.brass,16);
  cylinder(f(2.448,y+h-.059,-7.599),.084,.056,m.lamp,12);
  lamps.push(f(2.402,y+2.312,-7.732));
}

export function room(k: NewAsia) {
  shell(k);
  rug(k);
  king(k);
  desk(k);
  washroom(k);
}
