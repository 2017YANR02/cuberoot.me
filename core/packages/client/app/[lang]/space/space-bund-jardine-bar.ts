import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { type Face, type Plan } from './space-shanghai-block';
import { level8, level9, seq, shifted, signs, type Kit } from './space-bund-jardine-kit';
import { jardineLampLayout } from './space-bund-jardine-finish';

const {bar,restaurant}=jardineLampLayout;

function votive(k:Kit,f:Face,x:number,y:number,z:number) {
  k.box(f,x,y+.015,z,.134,.03,.134,k.m.bronze);
  k.box(f,x,y+.086,z,.103,.129,.103,k.m.lamp);
}

function bottle(k:Kit,f:Face,x:number,y:number,z:number) {
  const {m,turn,cyl}=k;
  turn(f,x,z,[[.042,y],[.041,y+.168],[.018,y+.204],[.015,y+.289]],m.green,7);
  cyl(f,x,y+.104,z,.043,.088,m.fabric,.043,7);
  cyl(f,x,y+.285,z,.016,.032,m.brass,.016,7);
}

function wine(k:Kit,f:Face,x:number,y:number,z:number){
  const {m,turn,cyl}=k;
  turn(f,x,z,[[.035,y],[.005,y+.009],[.005,y+.092],[.042,y+.113],[.045,y+.144],[.039,y+.194]],m.clear,8);
  cyl(f,x,y+.12,z,.031,.028,m.alcove,.042,8);
}

// Wicker sofas face one another across a low glazed table. The ottoman,
// two loose back cushions and the thinner side arms have distinct profiles.
function lounge(k:Kit,f:Face,flowers=false) {
  const {m,box,cyl,quad,g}=k;
  for(const s of signs) {
    const seat=shifted(f,0,-s*.947,s<0?Math.PI:0);
    box(seat,0,.062,0,1.614,.118,.59,m.iron);
    box(seat,0,.211,0,1.717,.237,.731,m.fabric);
    box(seat,0,.473,-.357,1.718,.627,.113,m.fabric);
    const a=seat(0,0),b=seat(1,0);
    const heading=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.atan2(b[2]-a[2],b[0]-a[0]));
    for(const side of signs){
      box(seat,side*.81,.442,0,.113,.352,.76,m.fabric);
      box(seat,side*.374,.391,.063,.739,.127,.614,m.linen);
      const pad=new RoundedBoxGeometry(.727,.481,.139,1,.046).rotateX(-.196);
      g.add(pad,m.linen,seat(.372*side,.627,-.191),heading);
    }
  }
  box(f,0,.056,0,1.179,.114,.472,m.iron);
  box(f,0,.267,0,1.34,.343,.58,flowers?m.fabric:m.wood);
  quad(f,m.clear,[-.716,.454,.345],[.716,.454,.345],[.716,.454,-.345],[-.716,.454,-.345]);
  votive(k,f,jardineLampLayout.votive,.455,0);
  if(flowers){
    bottle(k,f,-.36,.455,-.014);
    wine(k,f,-.232,.455,.153);
    wine(k,f,-.218,.455,-.15);
    cyl(f,.499,.521,0,.072,.142,m.clear,.06,7);
    for(const j of seq(6)){
      const a=j*Math.PI/3,x=.503+.065*Math.cos(a),z=.051*Math.sin(a);
      g.add(new THREE.IcosahedronGeometry(.042),m.red,f(x,.666+.019*Math.sin(2*a),z));
    }
    cyl(f,.502,.619,0,.04,.097,m.green,.069,6);
  }
}

function chair(k:Kit,f:Face){
  const {m,g,box,quad}=k;
  box(f,0,.457,0,.461,.064,.455,m.linen);
  for(const side of signs)for(const s of signs)
    g.beam(f(side*.21,0,s*.211),f(side*.172,.441,s*.16),.027,m.iron);
  // Narrow opening underneath the curved tub back.
  for(const side of signs)g.beam(f(side*.211,.451,-.122),f(side*.226,.683,-.173),.031,m.iron);
  for(const j of seq(4)){
    const x=(j-2)*.123,z=-.251+x*x*1.68;
    const r=x+.123,t=-.251+r*r*1.68;
    quad(f,m.fabric,[x,.593,z],[r,.593,t],[r,.837,t-.048],[x,.837,z-.048]);
    quad(f,m.fabric,[r,.593,t-.014],[x,.593,z-.014],[x,.837,z-.062],[r,.837,t-.062]);
  }
}

function placeSetting(k:Kit,f:Face) {
  const {m,rect,section,quad}=k;
  const table:Face=(u,v,d=0)=>f(u,.773+d,-v);
  section(table,seq(12).map(i=>[.139*Math.sin(i*Math.PI/6),.139*Math.cos(i*Math.PI/6)]),.008,0,m.edge);
  quad(table,m.linen,[-.049,-.103,.01],[.051,-.103,.01],[.044,.084,.018],[-.038,.097,.027]);
  quad(table,m.linen,[-.038,.097,.027],[.044,.084,.018],[.042,.114,.01],[-.036,.114,.01]);
  for(const s of signs)rect(table,s*.19,-.037,.005,.011,.149,m.steel);
  rect(table,-.19,.059,.006,.027,.045,m.steel);
  rect(table,.19,.072,.006,.018,.074,m.steel);
}

function dinner(k:Kit,f:Face,set=false) {
  const {m,box}=k;
  box(f,0,.713,0,1.159,.119,.888,m.fabric);
  box(f,0,.334,0,.086,.675,.086,m.iron);
  box(f,0,.036,0,.58,.064,.528,m.iron);
  votive(k,f,0,.774,0);
  for(const s of signs){
    const angle=s>0?Math.PI:0;
    chair(k,shifted(f,0,s*.657,angle));
    if(set)placeSetting(k,shifted(f,0,s*.252,angle));
  }
}

// The two glasshouses cover the inner half of each eighth-floor terrace.
function glasshouse(k:Kit,f:Face){
  const {m,box,quad,g,rect}=k;
  const l=5.339,r=2.881,h=2.254;
  const arch:Plan=seq(7).map(i=>{
    const a=Math.PI*(i/6-.5);
    return [Math.sin(a)*r,h+Math.cos(a)*.894];
  });
  for(const s of signs) {
    for(const j of seq(5)) {
      const z=(j-2)*l*.4;
      quad(f,m.clear,[s*r,.114,z-1.054],[s*r,.114,z+1.054],[s*r,h,z+1.054],[s*r,h,z-1.054]);
    }
    for(const y of [.081,2.277])box(f,r*s,y,0,.098,.13,2*l,m.iron);
    box(f,0,h,s*l,r*2,.09,.099,m.iron);
    k.section(f,arch,s*l,0,m.clear);
    for(const sign of signs){
      rect(f,sign*1.883,1.12,s*l,1.932,2.226,m.clear);
      box(f,sign*.912,1.125,s*l,.078,2.262,.081,m.iron);
    }
  }
  for(const j of seq(6)){
    const z=(j/5-.5)*2*l;
    for(const s of signs)box(f,s*r,1.117,z,.084,2.251,.094,m.iron);
    for(let i=0;i<arch.length-1;i++){
      const [x,y]=arch[i],[u,v]=arch[i+1];
      g.beam(f(x,y,z),f(u,v,z),.086,m.iron);
      if(!j)quad(f,m.clear,[x,y,l],[u,v,l],[u,v,-l],[x,y,-l]);
      // White shades follow the crown of the two curved roofs. Leave
      // the riverward bays of the dining rooms open to the sky.
      if(j<3){
        const a=z+.041,b=z+l*.4-.041;
        quad(f,m.fabric,[x,y+.057,b],[u,v+.057,b],[u,v+.057,a],[x,y+.057,a]);
        quad(f,m.fabric,[x,y+.049,a],[u,v+.049,a],[u,v+.049,b],[x,y+.049,b]);
      }
    }
  }
  for(const s of signs)for(const j of seq(4)){
    dinner(k,shifted(f,s*restaurant.aisle,(j-1.5)*restaurant.row),s===1?j!==2:j===1||j===2);
  }
  for(const j of [-3.21,0,3.21]){
    box(f,0,2.853,j,.021,.588,.021,m.iron);
    box(f,0,2.589,j,.213,.151,.213,m.lamp);
  }
}

function highTable(k:Kit,f:Face,steel:boolean) {
  const {m,box,cyl,turn,g}=k;
  cyl(f,0,1.054,0,.413,.059,steel?m.steel:m.wood,.413,12);
  turn(f,0,0,[[.259,0],[.245,.035],[.044,.092],[.039,1.052]],m.steel,8);
  votive(k,f,0,1.084,0);
  for(const s of signs){
    const seat=shifted(f,s*.672,-s*.124,s*Math.PI/2+.119);
    turn(seat,0,0,[[.189,0],[.181,.043],[.042,.072],[.03,.729]],m.iron,7);
    cyl(seat,0,.734,0,.208,.071,m.linen,.214,8);
    box(seat,0,.93,-.182,.367,.136,.069,m.iron);
    for(const d of signs)g.beam(seat(d*.122,.741,-.136),seat(d*.126,.929,-.167),.033,m.iron);
    box(seat,0,.302,.097,.295,.026,.192,m.steel);
  }
}

function counter(k:Kit,f:Face){
  const {m,box,lip}=k;
  box(f,0,.51,0,6.029,1.013,.762,m.wood);
  box(f,0,1.046,0,6.234,.097,.901,m.bronze);
  box(f,0,.977,-.411,5.992,.026,.022,m.lamp);
  const front=shifted(f,0,0,Math.PI);
  box(f,0,.036,-.394,5.99,.058,.061,m.wood);
  for(const i of seq(37))
    lip(front,(i-18)*.161,.505,.4145,.019,.921,.037,m.chestnut,'post');
  box(f,0,.481,1.569,4.784,.953,.52,m.wood);
  box(f,0,.988,1.56,4.977,.072,.609,m.steel);
  for(const j of [-2.13,-2,-1.7,-1.59,-1.442,1.52,1.68,1.817,2.091]){
    bottle(k,f,j,1.028,1.573);
  }
  for(const x of [-2.52,-.78,1.937])votive(k,f,x,1.095,0);
  wine(k,f,1.54,1.095,-.082);
  wine(k,f,1.372,1.095,.011);
}

// Lightweight cover at the rear of the upper deck. The panels fold to
// the sides to leave the line of sight and the stair approach unobstructed.
function canopy(k:Kit,f:Face) {
  const {g,m,box,quad,rect}=k;
  const a=-9.061,b=-14.68,r=6.976;
  for(const s of signs){
    for(const [z,y] of [[a,2.559],[b,2.843]]){
      box(f,s*r,y/2,z,.118,y,.133,m.iron);
      box(f,s*r,y-.291,z,.147,.181,.184,m.alcove);
    }
    for(const x of [0,.174,.343]){
      const gable=shifted(f,s*(r-x),a-.454,s*(Math.PI/2-.141));
      rect(gable,0,1.238,0,.764,2.401,m.clear);
      for(const t of signs)box(gable,t*.37,1.263,0,.064,2.468,.091,m.iron);
      box(gable,0,.079,0,.721,.087,.064,m.steel);
    }
  }
  for(const [z,y] of [[a,2.574],[b,2.858]]){
    box(f,0,y,z,r*2+.309,.167,.138,m.iron);
    box(f,0,y-.094,z,r*2-.268,.038,.047,m.alcove);
  }
  for(const j of seq(7)){
    const x=(j-3)*r/3;
    g.beam(f(x,2.559,a),f(x,2.843,b),.092,m.steel);
  }
  const lip=r+.136;
  quad(f,m.fabric,[-lip,2.591,a],[lip,2.591,a],[lip,2.875,b],[-lip,2.875,b]);
  quad(f,m.fabric,[-lip,2.558,a],[-lip,2.842,b],[lip,2.842,b],[lip,2.558,a]);
  for(const s of signs)for(const x of bar.tables){
    box(f,s*x,2.548,-bar.rows[1],.079,.154,.074,m.iron);
    box(f,s*x,2.46,-bar.rows[1],.222,.109,.212,m.lamp);
  }
}

export function skyBar(k:Kit,front:Face) {
  const lower=shifted(front,0,0,0,level8),upper=shifted(front,0,0,0,level9);
  for(const s of signs){
    glasshouse(k,shifted(lower,s*restaurant.hall[0],-restaurant.hall[1]));
    for(const i of seq(3))
      lounge(k,shifted(lower,s*(restaurant.sofa[0]+i*restaurant.spacing),-restaurant.sofa[1]),i===1);
    for(const x of restaurant.tables){
      dinner(k,shifted(lower,s*x,-restaurant.rows[0]));
      dinner(k,shifted(lower,s*x,-restaurant.rows[1],s*.092));
    }
    lounge(k,shifted(upper,s*bar.sofa[0],-bar.sofa[1],s*Math.PI/2),true);
    for(const z of bar.rows)for(const x of bar.tables){
      const table=shifted(upper,s*x,-z),covered=z===bar.rows[1];
      highTable(k,table,covered||x===bar.tables[1]);
      if(x===bar.tables[0]&&covered===(s>0)){
        wine(k,table,.219,1.084,.082);
        wine(k,table,-.179,1.084,-.134);
      }
    }
  }
  counter(k,shifted(upper,0,-bar.counter));
  canopy(k,upper);
}
