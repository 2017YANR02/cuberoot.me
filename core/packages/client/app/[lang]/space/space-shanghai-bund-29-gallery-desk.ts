import * as THREE from 'three';
import { move, pair, seq } from './space-bund-indochine-kit';
import { wordmark, type Face, type Point } from './space-shanghai-block';
import { deskD, screenD, type Gallery } from './space-shanghai-bund-29-gallery-kit';
import { veins } from './space-shanghai-bund-29-gallery-marble';
import { flowers } from './space-shanghai-bund-29-gallery-plants';

function screen(k:Gallery,f:Face) {
  const {m,g,box,strip,font,course}=k;
  box(f,0,1.64,0,5.062,3.28,.277,m.dark);
  box(f,0,1.584,.151,3.782,2.968,.086,m.stone);
  veins(k,f,[0,1.584,.194],3.782,2.968,24763);
  box(f,0,.069,.012,5.148,.138,.342,m.timber);
  for(const sign of pair) {
    strip(f,sign*1.909,1.585,.177,.039,2.967,.043,m.roll,'y');
    for(const i of seq(3)) {
      strip(f,sign*2.215,.605+i*.98,.146,.548,.968,.022,m.timber);
    }
  }
  for(const h of [1.097,2.075])strip(f,0,h,.196,3.775,.007,.004,m.quartz,'x');
  for(const s of pair) {
    const side=move(f,0,s*.131,s<0?Math.PI:0);
    course(side,0,3.045,0,5.23,[[0,-.131],[0,.06],[.037,.063],[.074,.102],[.099,.108],
      [.114,.137],[.138,.132],[.167,.15],[.196,.194],[.243,.207],[.251,-.126]],m.timber);
  }
  box(f,0,3.311,0,5.35,.047,.713,m.dark);
  const back=move(f,0,0,Math.PI);
  for(const i of seq(7))k.frame(back,(i-3)*.704,1.607,.139,.648,2.744,.047,.022,m.timber);
  // Match the three-dimensional emblem to the crown's existing strokes,
  // in non-emissive finishes. Small lettering is cast from the shared font.
  const z=.196;
  wordmark(g,f,font,'ank',[.178,2.382,z],.76,.365,m.violet,
    {depth:.037,weight:.004,spacing:-.012,curveSegments:3});
  strip(f,-.491,2.426,z+.014,.079,.451,.036,m.coral);
  const widths=[.741,.772,.752,.688,.584,.45,.544,.647,.711,.733,.696,.607,.449];
  for(const [i,width] of widths.entries()) {
    strip(f,-.472+.184*width,2.217+i*.035,.215,.368*width,.028,.044,i<8?m.coral:m.flame);
  }
  wordmark(g,f,font,'上海分行私人银行中心',[0,1.824,z],2.951,.249,m.gilt,
    {depth:.026,weight:0,spacing:.028,curveSegments:2});
}

function crystal(k:Gallery,f:Face,y:number) {
  const {m,box,strip,place}=k;
  box(f,0,y+.027,0,.406,.054,.166,m.gilt);
  strip(f,0,y+.029,.085,.359,.031,.006,m.steel);
  box(f,0,y+.241,0,.014,.395,.038,m.steel);
  const facets:Point[][]=[
    [[0,0],[.196,.116],[.196,.213],[.083,.151],[.083,.205],[0,.159]],
    [[0,.419],[.196,.304],[.196,.219],[.084,.28],[.084,.222],[0,.262]],
    [[0,.159],[.196,.263],[.196,.321],[0,.218]],
  ];
  for(const sign of pair)for(const [j,points] of facets.entries()) {
    const shape=new THREE.Shape(points.map(([u,v])=>new THREE.Vector2(sign*u,v)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:j===2?.014:.029,bevelEnabled:false});
    place(f,geo,[0,y+.059,j===2?.02:-.011],(sign<0)===(j===2)?m.plum:m.violet);
  }
  strip(f,0,y+.258,.019,.009,.401,.008,m.steel);
}

function fittings(k:Gallery,f:Face,h:number) {
  const {m,box,strip,pane,place,g,font}=k;
  // Gold table card, folded around a rear foot.
  const label=move(f,.04,.299);
  box(label,0,h+.004,0,.387,.008,.109,m.gilt);
  box(label,0,h+.09,.018,.386,.17,.009,m.gilt);
  wordmark(g,label,font,'Private Banking',[.042,h+.111,.023],.273,.034,m.dark,
    {weight:0,depth:.0026,spacing:0,curveSegments:2});
  for(const s of pair) {
    k.relief(label,[[-.14,h+.084],[-.14+s*.032,h+.102],[-.14+s*.032,h+.137],
      [-.14,h+.155]],.022,.004,s>0?m.violet:m.plum);
  }
  strip(label,.04,h+.055,.023,.186,.005,.004,m.dark,'x');
  // Black tissue dispenser with two folded leaves and a ceramic tray.
  const tissue=move(f,-.881,.267);
  box(tissue,0,h+.052,0,.364,.104,.213,m.leather);
  box(tissue,0,h+.106,0,.377,.01,.219,m.welt);
  place(tissue,new THREE.CircleGeometry(1,16).scale(.11,.034,1).rotateX(-Math.PI/2),
    [0,h+.112,0],m.metal);
  for(const s of pair)place(tissue,new THREE.PlaneGeometry(.1,.046)
    .rotateX(-.61).rotateZ(s*.198),[s*.026,h+.129,.003*s],m.shade);
  box(f,-1.148,h+.014,-.179,.151,.028,.112,m.white);
  pane(f,-1.148,h+.021,-.121,.076,.007,m.metal);
  crystal(k,move(f,1.049,.254),h);
  for(const s of pair)flowers(k,move(f,s*1.592,.201),h,s);
}

function joinery(k:Gallery,f:Face) {
  const {m,box,strip,course,frame,beam}=k;
  const h=1.075;
  box(f,0,.491,.288,3.429,.982,.097,m.dark);
  strip(f,0,.113,.357,3.5,.209,.07,m.timber);
  for(const s of pair) {
    box(f,1.683*s,.498,-.029,.079,.996,.631,m.dark);
    strip(f,1.677*s,.523,.332,.112,.847,.108,m.timber);
    for(const j of seq(4))strip(f,s*1.676,.728+j*.055,.387,.131,.034,.034,m.roll);
    frame(f,.825*s,.554,.338,1.524,.593,.044,.021,m.timber);
  }
  course(f,0,.923,0,3.607,[[0,-.371],[0,.367],[.037,.374],[.046,.394],
    [.078,.408],[.103,.469],[.129,.469],[.129,-.419]],m.timber);
  box(f,0,1.059,0,3.7,.032,.971,m.roll);
  box(f,0,1.075,0,3.66,.006,.918,m.stone);
  veins(k,f,[0,1.078,0],3.66,.918,37422,true);
  // Work surface and two storage pedestals face the staff side.
  const inner=move(f,0,0,Math.PI);
  box(inner,0,.733,.117,3.298,.071,.666,m.timber);
  for(const s of pair) {
    box(inner,s*1.353,.346,.097,.572,.691,.584,m.dark);
    for(const i of seq(3)) {
      const y=.167+.204*i,x=1.353*s;
      strip(inner,x,y,.398,.534,.186,.039,m.timber);
      for(const sign of pair)beam(inner,[x+sign*.072,y,.411],[x+sign*.072,y,.445],.013,m.gilt,true);
      beam(inner,[x-.084,y,.444],[x+.084,y,.444],.013,m.gilt,true);
    }
  }
  fittings(k,f,h+.003);
}

export function reception(k:Gallery,f:Face) {
  screen(k,move(f,0,screenD));
  joinery(k,move(f,0,deskD));
}
