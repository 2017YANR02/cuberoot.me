import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { type Museum, type Skin } from './space-shanghai-expo-pingpong-kit';
import { cutout, racket, vitrine } from './space-shanghai-expo-pingpong-casework';
import { sign } from './space-shanghai-expo-pingpong-type';

function evolution(s:Museum) {
  const {m,plane}=s;
  const f=localFace(-12.795,-25.806,0);
  vitrine(s,f,9.183,m.smoke,m.ice,.68);
  // Rackets are grouped by construction. The change from long net handles
  // to modern rubber blades can be read directly from the silhouettes.
  const faces=[m.brown,m.oak,m.oak,m.white,m.oak,m.brown,m.oak,m.red,m.wine,m.gold,m.oak,m.green,m.red,m.red];
  for(let j=0;j<faces.length;j++) {
    const u=(j-6.5)*.546+.432, h=2.074+.359*Math.sin(j*.529);
    const d=(j<2?.304:j<7?.237:.199);
    const tall=j<2?.322:j<6?.201:.141;
    const y=h-(j<2?.473:.273);
    plane(m.mint,f,u,(h+.288+.871)/2,.034,.466,h+.288-.871);
    plane(m.matte,f,u,(h+.346+3.313)/2,.031,.46,3.313-h-.346);
    racket(s,f,[u,h,.111],d,tall,faces[j],j<2);
    plane(m.slate,f,u,y-.112,.083,.173,.055);
  }
  sign(s,f,'Racket',[-3.785,2.716,.16],1.09,.264,m.white);
  sign(s,f,'Wood',[-3.785,2.235,.161],.817,.168,m.mint);
  sign(s,f,'Rubber',[-3.785,1.873,.161],.817,.168,m.mint);
  const balls=localFace(-19.514,-20.408,-Math.PI/2);
  vitrine(s,balls,5.71,m.matte,m.opal,.817);
  sign(s,balls,'Celluloid',[0,2.851,.063],2.492,.297,m.white);
  for(let i=0;i<9;i++) {
    const u=(i-4)*.512;
    const h=.671+.483*(.5+.5*Math.sin(5.74*i));
    s.cylinder(m.steel,balls(u,.78+h/2,.41),.019,h,6);
    s.cylinder(m.chrome,balls(u,.776+h,.41),.072,.025,10);
    s.orb([m.oak,m.white,m.brown,m.gold,m.white][i%5],balls(u,.866+h,.41),.082,.082,.082,10);
    plane(m.dark,balls,u,.951,.659,.183,.078);
  }
}

function exchange(s:Museum) {
  const {m,g,plane,quad,beam}=s;
  const f=localFace(3.428,-20.487,Math.PI/2);
  // The warm-coloured diplomacy display opposite the wooden paddle sequence.
  plane(m.brown,f,0,2.302,.015,9.426,4.037);
  plane(m.oak,f,0,2.711,.032,8.683,2.159);
  sign(s,f,'Ping Pong Diplomacy',[-1.988,3.306,.073],3.776,.261,m.white);
  sign(s,f,'1971',[-2.106,2.466,.074],1.818,.543,m.white);
  const plinth=(u:number,v:number,d:number)=>f(u,v,d);
  for(let j=0;j<3;j++) {
    const x=.716+j*1.286;
    plane(m.brown,f,x,2.735,.055,1.202,1.746);
    plane(m.stone,f,x,2.735,.067,1.114,1.624);
    // Three-dimensional objects stand in for the adjacent photo archive.
    racket(s,f,[x,2.854,.076],.481,.38,j===1?m.red:m.blue,false,j*.21-.21);
    plane(m.dark,f,x,2.088,.087,.477,.056);
  }
  const light=localFace(3.426,-20.487,Math.PI/2);
  plane(m.dais,light,0,.476,.857,7.678,.508);
  plane(m.opal,light,0,.744,.824,7.653,.041);
  quad(m.oak,f(-3.848,.756,.033),f(3.848,.756,.033),f(3.848,.756,.895),f(-3.848,.756,.895));
  quad(m.clear,f(-3.847,1.421,.033),f(3.847,1.421,.033),f(3.847,1.421,.895),f(-3.847,1.421,.895));
  plane(m.clear,f,0,1.097,.89,7.664,.647);
  for(const u of [-3.855,-1.286,1.286,3.855]) {
    quad(m.clear,f(u,.771,.033),f(u,.771,.895),f(u,1.419,.895),f(u,1.419,.033));
    beam(m.slate,f(u,.743,.894),f(u,1.441,.894),.017);
  }
  for(const j of [-1,0,1]) {
    const point=plinth(j*2.556,.774,.425);
    s.box(m.white,...point,.697,.036,1.917);
    if(j===1) {
      const bowl: Plan=[[.109,0],[.113,.047],[.185,.072],[.282,.148],[.33,.239],[.306,.247],[.261,.166],[.171,.104],[.087,.072]];
      const body=new THREE.LatheGeometry(bowl.map(([r,y])=>new THREE.Vector2(r,y)),20);
      g.add(body,m.white,f(j*2.556,.792,.425));
      g.add(new THREE.TorusGeometry(.315,.009,4,18).rotateX(Math.PI/2),m.gold,f(j*2.556,1.026,.425));
    } else {
      const x=2.556*j;
      racket(s,f,[x,1.125,.316],.272,.221,j<0?m.wine:m.brown,false,j*.507);
      s.cylinder(m.gold,f(x,1.009,.241),.018,.415,8);
    }
    plane(m.matte,f,j*2.556,.845,.783,.327,.089);
  }
}

function figure(s:Museum,f:Face,u:number,y:number,front:number,i:number,shade:Skin) {
  // Shallow two-tone profile cameos suggest the engraved copper wall. These
  // neutral silhouettes do not identify or attribute any individual.
  const direction=i%3===0?-1:1;
  const oval:Plan=[[-.092,.014],[-.074,.1],[-.026,.129],[.053,.111],[.086,.065],
    [.071,-.023],[.029,-.072],[-.043,-.066]];
  const silhouette=(pts:Plan,mat:Skin,z:number)=>cutout(s,f,mat,pts.map(([x,v])=>[u+x*direction,y+v]),front+z);
  silhouette(oval,shade,.014);
  silhouette([[-.119,-.132],[-.079,-.082],[-.024,-.058],[.053,-.062],[.104,-.096],[.121,-.132]],shade,.015);
  if(i%3) silhouette([[-.091,.047],[-.044,.13],[.052,.108],[.087,.066],[.036,.085],[-.039,.04]],s.m.dark,.019);
}

function honours(s:Museum) {
  const {m,plane,quad}=s;
  // Two curved walls meet across a narrow passage. The inner one breaks
  // into individually offset plaques, the outer one into polished blocks.
  const curve=(x:number,z:number,r:number,dir:number):Face=>(u,y,out=0)=>{
    const t=u/r;
    return [x+dir*(r-(r-out)*Math.cos(t)),y,z-dir*(r-out)*Math.sin(t)];
  };
  const portraits=curve(-5.124,-5.262,8.13,1);
  const award=curve(3.142,-5.649,8.812,-1);
  const billboard=(f:Face,width:number)=>{
    for(let j=0;j<20;j++)plane(m.dark,f,(j-9.5)*width/20,2.217,-.081,width/20,4.006);
    for(const j of [-1,1]) {
      const u=j*width/2;
      quad(m.dark,f(u,.219,-.081),f(u,4.21,-.081),f(u,4.21,-1.797),f(u,.219,-1.797));
    }
  };
  billboard(portraits,7.665);
  billboard(award,8.294);
  for(let row=0;row<8;row++) {
    const y=.509+row*.453;
    for(let col=0;col<16;col++) {
      const u=(col-7.5)*.469, k=col*7+row*13;
      const depth=.088+.055*Math.sin(k*57.7);
      const featured=row>1&&row<7&&(k%4===0||k%4===3);
      const mat=featured?m.amber:(k%3===0?m.oak:m.brown);
      plane(mat,portraits,u,y,depth,.461,.444);
      for(const j of [-1,1]) {
        const v=u+.23*j;
        quad(m.brown,portraits(v,y-.219,-.075),portraits(v,y+.219,-.075),
          portraits(v,y+.219,depth),portraits(v,y-.219,depth));
      }
      quad(m.oak,portraits(u-.23,y+.223,-.065),portraits(u+.23,y+.223,-.065),
        portraits(u+.23,y+.223,depth),portraits(u-.23,y+.223,depth));
      if(featured)figure(s,portraits,u,y,depth,k,m.brown);
    }
    for(let col=0;col<17;col++) {
      const u=(col-8)*.474;
      plane((col+row)%3===0?m.oak:m.brown,award,u,y,.014,.469,.447);
      if(row>1&&row<7&&col%2===1) {
        plane([m.red,m.green,m.blue,m.white][(col+row)%4],award,u-.117,y+.086,.055,.139,.097);
        plane(m.white,award,u+.066,y+.086,.056,.162,.034);
        plane(m.oak,award,u-.019,y-.058,.055,.327,.019);
      }
    }
  }
  sign(s,portraits,'ITTF Hall of Fame',[0,3.963,.179],3.155,.221,m.opal);
  sign(s,award,'The ITTF Merit Award',[0,3.944,.117],3.61,.226,m.opal);
  for(const j of [-1,1]) {
    const f=localFace(-.932,j===1?-13.954:7.268,j===1?0:Math.PI);
    const offset=j===1?-2.421:2.421;
    for(let k=0;k<3;k++) {
      const u=offset+(k%2-.5)*.971;
      const y=1.23+k*.787;
      plane(m.slate,f,u,y,.019,1.873,.671);
      plane(k%2?m.wine:m.red,f,u,y,.04,1.316,.532);
      plane(m.ice,f,u+.953,y,.04,.372,.523);
    }
  }
}

export function internationalGallery(s:Museum) {
  evolution(s);
  exchange(s);
  honours(s);
}
