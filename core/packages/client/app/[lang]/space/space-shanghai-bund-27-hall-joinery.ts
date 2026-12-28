import { CylinderGeometry } from 'three';
import { localFace, onFace, type Face } from './space-shanghai-block';
import { east, PI, signs, west, type Kit } from './space-shanghai-bund-27-hall-kit';

// U-shaped handles on both faces of each swing leaf. The returning
// sections actually touch the two little collars on the lock stile.
function pull(k:Kit,f:Face,x:number,y:number,z:number,s:number,r=.013) {
  const {tube,panel,m}=k;
  for(const d of signs)panel(f,x,y+d*.164,z,.046,.065,.018,m.brass,true);
  tube([f(x,y-.164,z),f(x,y-.164,z+s*.046),f(x,y-.126,z+s*.078),
    f(x,y+.126,z+s*.078),f(x,y+.164,z+s*.046),f(x,y+.164,z)],r,m.brass,9,6);
}

export function entrance(k:Kit) {
  const {m,box,panel,rect,tube}=k, f=east(0,4.953);
  // The original vestibule slab ends at d=4.855. Keep its steel leaf
  // pockets and threshold. The swing leaves now fold towards the street.
  box(0,.278,4.85,2.11,.032,.186,m.bronze);
  box(0,3.749,4.856,4.77,.568,.23,m.wall);
  for(const s of signs) {
    // A deeper jamb behind each sidelight masks the width change from
    // the narrow stone passage to the timber screen in the inner hall.
    box(s*1.949,1.89,4.789,.857,3.28,.162,m.shade);
    box(s*2.181,1.9,4.941,.371,3.286,.119,m.wall);
    for(const x of [1.003,1.913]){
      box(s*x,1.925,4.945,.18,3.31,.208,m.wood);
      for(const u of [-.064,-.032,0,.032,.064])
        panel(f,s*x+u,1.626,.103,.018,2.12,.022,m.ebony);
      for(const [y,w,h,d] of [[.431,.232,.283,.124],[.618,.207,.091,.138],
             [2.641,.216,.077,.124],[2.704,.263,.065,.142],[3.456,.21,.078,.128]])
        panel(f,s*x,y,d-.034,w,h,.093,m.rail);
      for(const d of [-.056,0,.056]){
        const a=s*x+d;
        tube([f(a,3.327,.104),f(a,3.378,.132),f(a,3.361,.168),f(a,3.319,.145),f(a,3.346,.134)],.011,m.rail,7,4);
      }
    }
    const x=s*1.461;
    rect(f,x,1.593,.028,.752,2.249,m.glass);
    for(const h of [.394,2.728])box(x,h,4.963,.77,.192,.191,m.wood);
    for(const t of signs)box(x+t*.338,1.588,4.979,.054,2.113,.049,m.rail);
    // Open leaves overlap neither each other nor the jamb-mounted fittings.
    const door=localFace(s*.951,4.421,-PI/2+s*.101);
    rect(door,0,1.557,0,.812,2.058,m.glass);
    for(const t of signs) {
      panel(door,t*.425,1.538,0,.092,2.464,.073,m.wood,true);
      for(const a of signs)
        panel(door,t*.372,1.583,a*.038,.023,2.08,.014,m.rail,true);
      pull(k,door,.426,1.526,t*.039,t);
      for(const h of [.524,1.511,2.532])
        panel(door,-.46,h,t*.039,.048,.116,.022,m.brass,true);
    }
    for(const [y,h] of [[.428,.248],[2.674,.196]])panel(door,0,y,0,.78,h,.069,m.wood,true);
    for(const a of signs)panel(door,0,.416,.036*a,.746,.143,.009,m.bronze,true);
  }
  for(const [y,h,w,d] of [[2.817,.102,4.023,.223],[3.52,.087,4.092,.264],
    [3.608,.116,4.209,.31],[3.702,.069,4.294,.382]])box(0,y,4.929,w,h,d,m.wood);
  for(const [x,w] of [[0,1.836],[-1.453,.754],[1.453,.754]]) {
    rect(f,x,3.166,-.023,w,.614,m.screen);
    for(const y of [2.939,3.328])
      panel(f,x,y,.019,w,.022,.068,m.ebony);
    for(const s of signs)panel(f,x+s*(w/2-.103),3.154,.043,.017,.625,.046,m.bronze);
  }
  panel(f,0,2.791,.136,.16,.213,.084,m.rail);
  // The mat tucks into the threshold, with separate metal edging.
  box(0,.296,5.882,2.355,.026,1.681,m.mat);
  for(const s of signs)box(s*1.163,.311,5.882,.015,.008,1.677,m.bronze);
}

export function doors(k:Kit,f:Face,y:number,w:number,h:number) {
  const {panel,rect,frame,m}=k;
  rect(f,0,y+h/2,.022,w,h,m.ebony,.52);
  for(const s of signs) {
    const x=s*w*.247;
    panel(f,x,y+h/2,.059,w*.49,h-.023,.081,m.wood);
    for(const low of [false,true]){
      const height=low?h*.283:h*.502, cy=y+(low?.234:.68)*h;
      frame(f,x,cy,.109,w*.385,height,.022,.025,m.ebony);
      frame(f,x,cy,.117,w*.385-.05,height-.05,.014,.021,m.rail);
    }
    panel(f,s*(w*.5+.078),y+h/2,.088,.155,h+.15,.213,m.wood);
    for(const q of [.034,.136])panel(f,s*(w*.5+q),y+h/2,.201,.031,h,.026,m.rail);
    panel(f,s*(w*.5+.081),y+.132,.116,.214,.264,.252,m.ebony);
    panel(f,s*(w*.5+.074),y+h-.013,.119,.237,.152,.253,m.wood);
    pull(k,f,s*.101,y+1.075,.107,1);
    // Small articulated overhead closers, visible in the lift lobby.
    panel(f,s*w*.393,y+h-.098,.121,.186,.062,.064,m.copper);
    k.g.beam(f(s*w*.38,y+h-.076,.147),f(s*w*.301,y+h+.024,.174),.015,m.bronze);
  }
  for(const [v,d,t,a] of [[.046,.212,.09,.314],[.179,.232,.186,.373],[.31,.281,.077,.464],[.376,.35,.059,.543]])
    panel(f,0,y+h+v,d*.49,w+a,t,d,m.wood);
}

// Close-up, May 2024. A bronze fan of eight stops sits above the
// moulded black marble surround, with a mechanical hand on a stepped hub.
// https://www.dealmoon.com/guide/996467
function indicator(k:Kit,f:Face) {
  const {quad,rect,panel,word,m,tube}=k;
  const y=2.989;
  const p=(angle:number,r:number,h:number)=>f(r*Math.sin(angle),y+r*Math.cos(angle),h);
  const arc=(r:number,t:number,z:number,n:number,depth=0)=>{
    for(let i=0;i<n;i++){
      const u=PI*(i/n-.5),v=PI*((i+1)/n-.5);
      quad(m.brass,p(u,r,z),p(v,r,z),p(v,r+t,z),p(u,r+t,z));
      if(depth)quad(m.bronze,p(u,r+t,z),p(v,r+t,z),p(v,r+t,z-depth),p(u,r+t,z-depth));
    }
  };
  const radius=.348;
  for(let i=0;i<18;i++){
    const a=PI*(i/18-.5),b=a+PI/18;
    quad(m.iron,p(a,.024,.324),p(b,.024,.324),p(b,radius,.324),p(a,radius,.324));
  }
  arc(.127,.022,.337,20);
  arc(.25,.013,.352,28);
  arc(.271,.066,.346,28);
  arc(.341,.013,.358,28,.092);
  for(let i=0;i<11;i++) {
    const a=PI*((i+.5)/11-.5),da=.091;
    tube([p(a-da,.119,.339),p(a-da,.206,.339),p(a,.237,.339),
      p(a+da,.206,.339),p(a+da,.119,.339)],.0075,m.brass,8,4);
    k.g.beam(p(a,.044,.341),p(a,.171,.341),.016,m.bronze);
  }
  for(let i=1;i<=8;i++) {
    const a=PI*((i-.5)/8-.5);
    const dial:Face=(x,v,d=0)=>f(Math.sin(a)*.304+x*Math.cos(a)+v*Math.sin(a),
      y+Math.cos(a)*.304-x*Math.sin(a)+v*Math.cos(a),.354+d);
    word(dial,''+i,0,0,0,.03,.043,m.iron);
  }
  panel(f,0,y-.051,.321,.711,.083,.16,m.bronze);
  rect(f,0,y-.049,.405,.503,.026,m.black);
  k.g.beam(p(1.108,.02,.417),p(1.108,.301,.417),.018,m.brass);
  for(const [r,z,mat] of [[.052,.408,m.brass],[.033,.424,m.copper],[.016,.44,m.brass]] as const){
    onFace(k.g,f,new CylinderGeometry(r,r,.017,12).rotateX(PI/2).translate(0,y,z),mat);
  }
}

export function liftBank(k:Kit) {
  const {m,panel,rect,frame}=k;
  for(const [i,x] of [-4.238,-6.477].entries()) {
    const f=west(x,12.825);
    rect(f,0,1.49,.032,1.477,2.45,m.black,.52);
    for(const s of signs) {
      panel(f,s*.32,1.471,.049,.627,2.372,.021,i?m.wood:m.bronze);
      if(i) {
        frame(f,s*.32,1.457,.083,.554,2.11,.039,.041,m.ebony);
        pull(k,f,s*.083,1.508,.081,1);
      }else for(const offset of [.069,.085,.57])rect(f,s*offset,1.483,.065,.007,2.364,m.copper);
      panel(f,s*.769,1.524,.146,.231,2.47,.281,m.black);
      panel(f,s*.778,.48,.166,.291,.388,.317,m.black);
      for(const [u,v,w] of [[.648,.251,.037],[.697,.301,.018],[.756,.298,.029],[.856,.287,.051]])
        panel(f,s*u,1.632,v,w,2.096,.049,m.black);
    }
    for(const [y,h,w,d] of [[2.665,.087,1.342,.28],[2.748,.094,1.774,.303],
      [2.823,.06,1.833,.36],[2.969,.228,1.765,.264],[3.109,.066,1.824,.303],[3.19,.097,1.913,.35]])
      panel(f,0,y,d*.48,w,h,d,m.black);
    panel(f,0,.302,.191,1.372,.037,.362,m.bronze);
    if(!i)indicator(k,f);
  }
  const mid=west(-5.358,12.825);
  panel(mid,0,1.511,.033,.145,.476,.091,m.copper);
  panel(mid,0,1.513,.082,.119,.432,.012,m.bronze);
  for(const s of signs){
    const y=1.514+s*.075;
    panel(mid,0,y,.091,.065,.07,.029,m.black);
    panel(mid,0,y,.108,.043,.046,.009,m.brass);
  }
}
