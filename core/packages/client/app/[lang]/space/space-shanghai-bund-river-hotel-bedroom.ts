import * as THREE from 'three';
import { onFace } from './space-shanghai-block';
import { pair, pi, suite as y, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { flower, loungeSeat, shade, turn } from './space-shanghai-bund-river-hotel-decor';

function bedding(k: RiverHotel) {
  const {g,m,round,box,shadow}=k;
  const f=turn(k.river,-3.588,-3.648,-pi/2);
  box(f,[3.26,2.685,.095],[0,y+1.336,.043],m.wood);
  box(f,[3.107,2.562,.055],[0,y+1.304,.099],m.drape);
  for (const d of pair) {
    const arc=new THREE.RingGeometry(1.45,1.459,24,1,pi*.208,pi*.593);
    onFace(g,f,arc.translate(d*.283,y+.852+d*.223,.131+d*.002),m.gold);
  }
  box(f,[1.991,.577,.132],[0,y+.836,.189],m.wood);
  box(f,[1.867,.398,2.031],[0,y+.194,1.145],m.wood);
  round(f,[1.932,.218,2.076],[0,y+.439,1.186],m.silk,.072);
  // Roll the top sheet over the foot and both edges, then turn the
  // coverlet back below the pillows. Keep the fabric folds continuous.
  const cloth=new THREE.PlaneGeometry(1,1,16,16);
  const p=cloth.attributes.position;
  for(let j=0;j<p.count;j++) {
    const u=p.getX(j)*2, v=.5-p.getY(j);
    const x=Math.sin(1.604*u)*1.034;
    const z=.705+Math.sin(1.643*v)*1.589;
    const welt=Math.exp(-Math.pow((v-.082)/.063,2));
    const ripple=.009*Math.sin(14*x+4*z)*Math.cos(7*z-3*x)+.047*welt;
    const drop=Math.min(1,Math.pow(u,16)+Math.pow(v,15));
    p.setXYZ(j,x+.012*u*drop*Math.sin(15*z),y+.634+ripple-.467*drop,z-.008*drop*Math.cos(12*x));
  }
  onFace(g,f,cloth,m.silk);
  for (const d of pair) {
    round(f,[.921,.465,.178],[d*.46,y+.784,.344],m.silk,.079,.218);
    round(f,[.836,.376,.156],[d*.446,y+.704,.537],m.silk,.061,.295);
    const x=d*1.294;
    box(f,[.541,.573,.53],[x,y+.286,.397],m.wood);
    box(f,[.553,.022,.541],[x,y+.584,.394],m.nero);
    box(f,[.508,.139,.035],[x,y+.473,.668],m.teak);
    box(f,[.134,.021,.037],[x,y+.456,.695],m.gold);
    shade(k,f(x,y+.59,.341),.577);
    if(d<0) flower(k,f,[x+.057,y+.596,.561],.068);
    else {
      box(f,[.159,.049,.143],[x-.049,y+.612,.549],m.nero);
      round(f,[.194,.047,.064],[x-.04,y+.664,.55],m.nero,.019);
    }
    shadow(f(x,y,.403),.454);
  }
  shadow(f(0,y,1.172),1.283,1.2);
}

function readingNook(k: RiverHotel) {
  const {g,m,round,box,disc,river:f}=k;
  const w=-k.riverWidth/8;
  box(f,[3.511,.118,.256],[w,y+2.687,-.556],m.teak);
  box(f,[3.332,.192,.085],[w,y+2.523,-.491],m.silk);
  box(f,[3.179,.036,.035],[w,y+2.59,-.702],m.bulb);
  for(const s of pair) {
    const drape=new THREE.PlaneGeometry(1,1,17,6);
    const p=drape.attributes.position;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), h=.5+p.getY(i);
      const scallop=Math.sin(2*pi*4*x+.124*Math.sin(h*pi));
      p.setXYZ(i,w+s*1.407-x*(.518-.164*h),y+.053+2.573*h,-.628+.089*scallop+.044*h);
    }
    onFace(g,f,drape,m.drape);
  }
  const arm=turn(f,-.603,-1.439,1.066);
  loungeSeat(k,arm,y,.791,m.drape);
  round(arm,[.775,.38,.183],[0,y+1.104,.387],m.drape,.076,.129);
  round(arm,[.534,.194,.16],[0,y+.562,.213],m.silk,.069,.131);
  for (const s of pair) box(arm,[.052,.346,.062],[.34*s,y+.951,.477],m.wood);
  const ottoman=f(-1.489,y,-1.511);
  disc(f(-1.489,y+.287,-1.511),.271,.069,m.wood);
  disc(f(-1.489,y+.359,-1.511),.309,.117,m.drape,18,.281);
  for(let i=0;i<4;i++) {
    const a=pi*i*.5+pi*.25;
    const x=Math.cos(a),z=Math.sin(a);
    g.beam(f(-1.489+x*.237,y,-1.511+z*.237),f(-1.489+x*.144,y+.3,-1.511+z*.144),.031,m.wood);
  }
  k.shadow(ottoman,.387);
  box(f,[.479,.055,.423],[-3.132,y+.722,-1.041],m.wood);
  box(f,[.317,.717,.058],[-3.132,y+.359,-.917],m.wood);
  shade(k,f(-3.173,y+.747,-1.011),.785);
  loungeSeat(k,turn(f,-3.042,-1.599,-1.161),y,.622);
}

export function bedroom(k: RiverHotel) {
  const {river:f,m,box}=k;
  bedding(k);
  readingNook(k);
  const tv=turn(f,-.126,-3.64,pi/2);
  box(tv,[2.361,1.712,.123],[0,y+.861,.039],m.wood);
  box(tv,[2.253,.956,.052],[0,y+1.241,.125],m.nero);
  box(tv,[2.121,.873,.046],[0,y+1.241,.14],m.night);
  box(tv,[2.384,.039,.236],[0,y+.718,.089],m.teak);
  for (let i=-3;i<=3;i++) box(tv,[.304,.663,.055],[i*.332,y+.343,.115],m.wood);
  // Flush wardrobes in the dressing recess beside the interconnecting opening.
  box(f,[3.649,2.767,.148],[-1.853,y+1.377,-7.962],m.ivory);
  box(f,[1.704,2.611,.59],[-2.684,y+1.304,-7.608],m.wood);
  for(const s of pair) {
    const x=-2.684+s*.385;
    box(f,[.742,2.443,.061],[x,y+1.29,-7.304],m.teal);
    box(f,[.022,.288,.05],[-2.684+s*.079,y+1.038,-7.24],m.gold);
  }
  box(f,[1.027,1.414,.46],[-1.224,y+.705,-7.662],m.wood);
  box(f,[1.038,.038,.483],[-1.224,y+1.413,-7.666],m.nero);
  for(const s of pair) {
    box(f,[.48,1.287,.038],[-1.224+s*.251,y+.706,-7.412],m.wood);
    box(f,[.032,.116,.032],[-1.224+s*.057,y+.931,-7.382],m.gold);
  }
  flower(k,f,[-1.355,y+1.431,-7.676],.132);
}
