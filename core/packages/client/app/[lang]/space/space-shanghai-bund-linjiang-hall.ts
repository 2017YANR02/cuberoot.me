import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { both, entrance, hall, inside, lifts, pi, rear, type Kit } from './space-shanghai-bund-linjiang-kit';
import { carvings, plant } from './space-shanghai-bund-linjiang-carving';

const wall = (u:number,d:number,yaw=0) => {
  const [x,,z]=inside(u,0,d);
  return localFace(x,z,pi*.75+yaw);
};

// The building's public notice uses two characters absent from the shared
// title font. Draw only those strokes at sign scale and leave the font intact.
function notice(k:Kit, f:Face, u:number, y:number, out:number, size:number, outside=false){
  const { m, rect, print }=k;
  const letters=outside?'三分局办税服务厅':'办税服务厅';
  const pitch=size*1.203,w=(letters.length+2.695)*pitch;
  rect(m.frame,f,u,y,out-.092,w*.91,2.235*size,.174);
  rect(m.sign,f,u,y,out,w,2.46*size,.057);
  const ink=out+.031;
  const emblem=u-w*.5+1.307*pitch;
  const seal=(x:number,v:number)=>f(emblem+x*size,y+v*size,ink+.001);
  for(const scale of [1,.56]){
    for(let i=0;i<14;i++){
      const a=pi*2*i/14,b=pi*2*(i+1)/14;
      m.bronze.quad(seal(scale*.891*Math.cos(a),.71*Math.sin(a)),
        seal(scale*.891*Math.cos(b),.71*Math.sin(b)),
        seal(scale*.891*Math.cos(b)-.058,.62*Math.sin(b)),
        seal(scale*.891*Math.cos(a)-.058,.62*Math.sin(a)));
    }
  }
  rect(m.bronze,f,emblem,y,ink+.008,.128*size,1.509*size,.011);
  [...letters].forEach((glyph,i)=>{
    const x=u+(i-(letters.length-1)*.5+.784)*pitch;
    if(glyph!=='办'&&glyph!=='税'){
      print(m.plaster,f,glyph,[x,y,ink],size*.88,size);
      return;
    }
    const stroke=(...pairs:number[])=>{
      for(let j=2;j<pairs.length;j+=2){
        const a=pairs[j-2],b=pairs[j-1],c=pairs[j],d=pairs[j+1];
        const n=.036/Math.hypot(c-a,d-b),dx=(d-b)*n,dy=-(c-a)*n;
        const q=(v:number,t:number)=>f(x+v*size,y+t*size,ink+.0008*j);
        m.plaster.quad(q(a+dx,b+dy),q(c+dx,d+dy),q(c-dx,d-dy),q(a-dx,b-dy));
      }
    };
    if(glyph==='办'){
      stroke(-.36,.219,.276,.219,.206,-.397,.151,-.442,.004,-.391);
      stroke(-.07,.468,-.086,.037,-.132,-.181,-.352,-.438);
      stroke(-.312,.069,-.432,-.188); stroke(.353,.063,.476,-.17);
    }else{
      stroke(-.451,.348,-.116,.421); stroke(-.293,.385,-.293,-.453);
      stroke(-.47,.145,-.108,.145); stroke(-.316,.126,-.482,-.213); stroke(-.288,.013,-.139,-.106);
      stroke(.013,.448,.111,.251); stroke(.359,.474,.236,.243);
      stroke(-.03,-.074,-.03,.215,.394,.215,.394,-.074,-.03,-.074);
      stroke(.088,-.091,.051,-.299,-.114,-.449); stroke(.253,-.078,.253,-.394,.431,-.394,.456,-.269);
    }
  });
}

function medallion(k:Kit) {
  const { m,rect }=k;
  const u=-2.793,d=4.949;
  function rim(material:Members,edge:number,inner:number,angle:number,n:number,h:number){
    const v=(j:number,r:number)=>inside(u+r*Math.cos(angle+pi*2*j/n),h,d+r*Math.sin(angle+pi*2*j/n));
    for(let i=0;i<n;i++)material.quad(v(i,edge),v(i+1,edge),v(i+1,inner),v(i,inner));
  }
  rim(m.vein,2.054,1.813,pi*.25,4,.004);
  rim(m.vein,1.449,1.289,pi*.25,4,.005);
  rim(m.rust,1.273,.884,0,4,.007);
  rim(m.marble,.861,.679,0,28,.009);
  rim(m.rust,.685,.159,0,28,.011);
  rect(m.marble,wall(u,d,pi*.25),0,hall+.008,0,.466,.012,.466);
}

function lobbyCeiling(k:Kit){
  const { m,rect,round }=k;
  const p=(material:Members,u:number,h:number,d:number,w:number,t:number,l:number)=>
    rect(material,entrance,u,hall+h,-d,w,t,l);
  p(m.plaster,0,4.268,rear/2,14.55,.178,rear+.098);
  p(m.plaster,-5.898,4.051,rear/2,2.756,.284,rear+.033);
  p(m.plaster,3.916,4.051,rear/2,6.787,.284,rear+.042);
  for(const [d,l] of [[1.076,2.16],[10.751,10.017]])p(m.plaster,-2,4.051,d,5.067,.285,l);
  // Layered central recess, flush louvres and an independent lit ring at
  // the bearing column, as photographed looking back towards the doors.
  for(const s of both){
    p(m.plaster,-2+s*2.458,4.061,3.952,.16,.136,3.603);
    p(m.lamp,-2+s*2.385,4.111,3.952,.046,.027,3.579);
    p(m.plaster,-2,4.061,3.952+s*1.711,4.764,.14,.167);
    p(m.lamp,-2,4.111,3.952+s*1.649,4.724,.032,.039);
  }
  for(const u of [-5.094,-3.235,-.986,2.691,5.177]){
    for(const d of [1.474,3.713,5.98,8.195,10.46,12.643,14.833]){
      const lift=d===3.713&&u> -4 &&u<.1?.269:0;
      round(m.steel,inside(u,3.905+lift,d),.117,.038,.125,8);
      round(m.lamp,inside(u,3.878+lift,d),.089,.028,.079,8);
    }
  }
  for(const u of [-5.734,4.269]){
    for(const d of [2.674,7.114,11.585]){
      p(m.steel,u,3.891,d,.489,.04,.658);
      for(let i=0;i<7;i++)p(m.frame,u,3.868,d-.247+i*.083,.412,.017,.034);
    }
  }
  p(m.plaster,4.464,3.218,(rear+lifts)*.5,5.763,.146,lifts-rear+.03);
  p(m.plaster,4.466,3.503,rear,5.759,.792,.201);
  for(const u of [2.366,6.56]) {
    p(m.plaster,u,3.1,(rear+lifts)*.5,1.531,.154,lifts-rear);
    p(m.lamp,u+(u>4?-.767:.767),3.062,(rear+lifts)*.5,.048,.068,lifts-rear-.193);
  }
  for(let i=0;i<3;i++)round(m.lamp,inside(4.514,3.132,16.931+i*2.01),.112,.04,.104,8);
}

function striped(k:Kit,f:Face,width:number,h:number){
  const {m,rect}=k;
  rect(m.marble,f,0,hall+h/2,-.096,width,h,.192);
  rect(m.vein,f,0,hall+.072,.007,width-.021,.144,.033);
  for(let t=.777;t<h-.119;t+=.847)rect(m.vein,f,0,hall+t,.011,width-.013,.105,.028);
}

function liftLobby(k:Kit){
  const { m,rect,pane,print }=k;
  const middle=(rear+lifts)*.5;
  const blank=wall(4.454,lifts);
  striped(k,blank,5.671,3.213);
  const right=wall(7.194,middle,pi/2);
  striped(k,right,lifts-rear+.065,3.148);
  rect(m.steel,right,.789,hall+1.12,.031,1.174,1.926,.06);
  for(let i=0;i<23;i++)rect(m.frame,right,.789,hall+.25+i*.078,.071,1.08,.043,.036);
  rect(m.vein,blank,0,hall+1.297,.038,2.021,2.594,.127);
  rect(m.plaster,blank,0,hall+1.224,.128,1.804,2.448,.079);
  rect(m.frame,blank,0,hall+1.212,.179,.017,2.406,.023);
  for(const sign of both){
    rect(m.steel,blank,sign*.112,hall+1.079,.23,.034,.229,.098);
    rect(m.sign,blank,sign*1.749,hall+1.516,.082,.833,1.119,.054);
    for(let i=0;i<6;i++)pane(m.plaster,blank,sign*1.749-.312,sign*1.749+.312,hall+1.563+i*.07,hall+1.583+i*.07,.12);
  }
  const face=wall(1.695,middle,-pi/2);
  striped(k,face,lifts-rear+.018,3.141);
  for(const [j,x] of [[2,-1.581],[3,1.578]]) {
    k.footprint('ground',1.93,middle+x,.45,1.974,.412,.31);
    rect(m.vein,face,x,hall+1.367,.061,2.11,2.732,.134);
    rect(m.bronze,face,x,hall+1.292,.135,1.839,2.584,.035);
    rect(m.frame,face,x,hall+1.169,.165,1.543,2.338,.03);
    for(const s of both){
      rect(m.steel,face,x+s*.366,hall+1.149,.202,.713,2.298,.036);
      rect(m.steel,face,x+s*.85,hall+1.288,.276,.149,2.575,.28);
    }
    rect(m.steel,face,x,hall+2.453,.297,1.734,.271,.257);
    rect(m.plaster,face,x,hall+2.469,.432,.359,.165,.019);
    print(m.black,face,String(j),[x,hall+2.47,.445],.092,.125);
    rect(m.grey,face,x,hall+.01,.418,1.863,.021,.444);
    const call=x-1.291;
    rect(m.black,face,call,hall+1.298,.067,.195,.633,.076);
    print(m.rust,face,'1',[call,hall+1.473,.114],.06,.085);
    for(const dy of [.047,-.047])rect(m.steel,face,call,hall+1.16+dy,.112,.078,.064,.025);
  }
  rect(m.steel,face,0,hall+1.901,.091,.881,.612,.076);
  rect(m.sign,face,0,hall+1.901,.144,.806,.538,.031);
  for(const u of [-.214,.214])for(const h of [-.102,.102]){
    pane(h<0?m.jade:m.plaster,face,u-.158,u+.158,hall+1.85+h,hall+1.943+h,.166);
  }
  k.round(m.rust,inside(3.104,.267,lifts-.338),.104,.535,.107,8);
  k.round(m.frame,inside(3.104,.576,lifts-.338),.032,.096,.059,8);
}

function desk(k:Kit){
  const {m,rect,pane}=k;
  const f=wall(6.9,7.47,pi/2);
  k.footprint('ground',6.026,7.47,.695,3.453,.579,.51);
  rect(m.cedar,f,0,hall+.538,.874,3.481,1.076,.704);
  rect(m.vein,f,0,hall+1.094,.87,3.613,.085,.867);
  rect(m.steel,f,0,hall+.103,1.237,3.39,.081,.022);
  for(const h of [.708,.756])rect(m.bronze,f,0,hall+h,1.233,3.422,.02,.021);
  for(const x of [-1.665,0,1.665])rect(m.steel,f,x,hall+1.788,.484,.068,1.367,.078);
  pane(m.smoke,f,-1.654,1.654,hall+1.166,hall+2.426,.479);
  rect(m.steel,f,0,hall+2.458,.483,3.388,.086,.091);
  rect(m.black,f,.76,hall+1.39,.728,.513,.312,.049);
  rect(m.steel,f,.76,hall+1.191,.716,.057,.13,.074);
  // Green self-service cabinet beside the glazed door.
  const atm=wall(6.861,2.167,pi/2);
  k.footprint('ground',6.534,2.167,.735,.801,.522,.471);
  rect(m.jade,atm,0,hall+1.038,.238,.834,2.076,.57);
  rect(m.plaster,atm,0,hall+.881,.591,.712,1.682,.239);
  rect(m.black,atm,0,hall+1.361,.734,.608,.399,.068);
  rect(m.smoke,atm,0,hall+1.353,.771,.497,.297,.019);
  rect(m.steel,atm,.091,hall+1.055,.746,.249,.062,.082);
  rect(m.jade,atm,0,hall+.095,.649,.737,.167,.223);
  rect(m.lamp,atm,0,hall+1.859,.526,.573,.034,.046);
}

export function linjiangHall(k:Kit){
  const {m,rect,round,pane}=k;
  striped(k,wall(-7.205,rear/2,-pi/2),rear+.032,4.008);
  striped(k,wall(7.205,rear/2,pi/2),rear+.053,4.016);
  const back=wall(-2.816,rear);
  striped(k,back,8.996,4.01);
  // Inset four-leaf departmental doors and a deep brown marble architrave.
  rect(m.vein,back,0,hall+1.411,.132,4.202,2.822,.274);
  rect(m.vein,back,0,hall+2.833,.177,4.4,.152,.407);
  rect(m.bronze,back,0,hall+2.706,.308,4.077,.065,.11);
  rect(m.cedar,back,0,hall+1.259,.301,3.453,2.518,.173);
  for(let j=0;j<4;j++){
    const u=(j-1.5)*.827;
    rect(m.smoke,back,u,hall+1.246,.397,.665,2.126,.024);
    rect(m.steel,back,u,hall+1.679,.431,.691,.043,.048);
    rect(m.bronze,back,u+(j%2?-.232:.232),hall+1.187,.487,.037,.63,.063);
  }
  notice(k,back,0,hall+3.298,.129,.267);
  notice(k,entrance,0,hall+1.763,.055,.239,true);
  round(m.marble,inside(0,2.061,1.167),.576,4.122,.576,20);
  k.footprint('ground',0,1.167,.691,.691,.681,.541);
  for(const y of [.096,.914,3.154])round(m.vein,inside(0,y,1.167),.595,.085,.595,20);
  for(const d of [5.684,12.351]){
    const f=wall(1.044,d);
    k.footprint('ground',1.044,d,1.295,1.218,.649,.47);
    rect(m.marble,f,0,hall+1.969,0,1.205,3.938,1.151);
    rect(m.vein,f,0,hall+.069,0,1.33,.138,1.282);
    rect(m.plaster,f,0,hall+3.811,0,1.444,.171,1.367);
    rect(m.lamp,f,0,hall+3.723,0,1.383,.014,1.322);
    for(const s of both) {
      rect(m.vein,f,0,hall+1.908,s*.58,.216,3.626,.023);
      rect(m.vein,f,s*.606,hall+1.908,0,.024,3.625,.192);
    }
  }
  medallion(k);
  lobbyCeiling(k);
  liftLobby(k);
  desk(k);
  carvings(k);
  const display=wall(-6.742,12.616,-pi/2);
  rect(m.vein,display,0,hall+1.821,.08,2.369,3.258,.172);
  rect(m.bronze,display,0,hall+1.839,.177,1.928,2.954,.078);
  rect(m.sign,display,0,hall+1.798,.241,1.73,2.721,.053);
  for(let i=0;i<8;i++)pane(m.plaster,display,-.52,.52,hall+1.167+i*.173,hall+1.201+i*.173,.276);
  for(const s of both)plant(k,entrance(s*.924,hall,.518),.99);
  for(const [i,[u,d]] of [[-.193,5.407],[1.935,4.873],[.134,11.183],[5.412,10.065],[-5.689,1.759],[5.932,1.122]].entries()){
    k.footprint('ground',u,d,.18,.18,.54,.425);
    plant(k,inside(u,0,d),.89+i%3*.083,true,i%2===0);
  }
  const [x,,z]=inside(0,0,1.167);
  k.g.add(new THREE.TorusGeometry(.963,.06,5,28).rotateX(pi*.5),m.lamp.material,[x,hall+3.874,z]);
}
