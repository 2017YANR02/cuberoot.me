import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { type Museum } from './space-shanghai-expo-pingpong-kit';
import { carpet } from './space-shanghai-expo-pingpong-hall';
import { kiosk, vitrine, yearCase } from './space-shanghai-expo-pingpong-casework';
import { sign } from './space-shanghai-expo-pingpong-type';

function london(s:Museum) {
  const {m,g,beam,cylinder,box,plane}=s;
  const x=-12.538,z=-8.431;
  const base=carpet+.193, top=base+.76;
  cylinder(m.opal,[x,carpet+.082,z],2.376,.153,52);
  cylinder(m.wine,[x,base-.026,z],2.427,.053,52);
  box(m.blue,x,top-.028,z,2.74,.056,1.525);
  // The curved silver structure under the London table is visible from
  // both sides. It spans the coloured ring supports on the front.
  for(const j of [-1,1]) {
    const z0=z+j*.581;
    const p=(t:number,y:number)=>[x+t,y,z0] as [number,number,number];
    for(let i=0;i<16;i++){
      const arc=(k:number,out:number)=>{
        const a=Math.PI*k/16;
        return p((1.002+out)*Math.cos(a),base+(.62+out)*Math.sin(a));
      };
      const front=arc(i,.074), next=arc(i+1,.074), lower=arc(i,0), end=arc(i+1,0);
      s.quad(m.chrome,front,next,end,lower);
      s.quad(m.steel,front,next,[next[0],next[1],next[2]-j*.163],[front[0],front[1],front[2]-j*.163]);
    }
    beam(m.steel,p(-1.038,top-.092),p(1.038,top-.092),.093,.153);
    box(m.white,x,top+.002,z+j*.7525,2.74,.004,.02);
    box(m.white,x+1.36*j,top+.002,z,.02,.004,1.482);
    box(m.dark,x,top+.069,z+.863*j,.034,.181,.026);
    box(m.dark,x,top-.046,z+.803*j,.047,.026,.179);
  }
  box(m.white,x,top+.002,z,2.695,.004,.003);
  // A transparent sheet carries the fine net cords and the white head tape.
  const net=localFace(x,z,-Math.PI/2);
  plane(m.clear,net,0,top+.07625,0,1.751,.1525);
  plane(m.white,net,0,top+.151,.003,1.744,.011);
  for(let i=1;i<7;i++)plane(m.slate,net,0,top+i*.021,.002,1.737,.0021);
  for(let j=-36;j<=36;j++)plane(m.slate,net,j*.023,top+.0765,.003,.0021,.147);
  for(const [i,mat] of [m.blue,m.gold,m.dark,m.green,m.red].entries()) {
    const ring=new THREE.TorusGeometry(.164,.018,5,24);
    g.add(ring,mat,[x+(i-2)*.182,base+.376-(i%2)*.161,z+.625+(i%2)*.026]);
  }
  sign(s,localFace(x,z+.765,0),'London 2012',[0,top-.026,.003],.455,.04,m.white);
  kiosk(s,x+1.089,z+1.596,-.446,m.blue);
}

function archive(s:Museum) {
  const {m,plane,quad}=s;
  const wall=localFace(-19.52,-8.636,-Math.PI/2);
  vitrine(s,wall,8.81,m.matte,m.ice,1.039);
  const palette=[m.wine,m.blue,m.steel,m.slate,m.brown];
  const shades=[m.red,m.blue,m.green];
  for(let i=0;i<9;i++) {
    const u=(i-4)*.922;
    for(let j=0;j<3;j++){
      const y=2.136+j*.403;
      plane(palette[(j+2*i)%5],wall,u,y,.034,.899,.394);
      if((i+j)%2)plane(m.white,wall,u,y-.089,.047,.457,.016);
    }
  }
  for(let j=-1;j<=1;j++) {
    const u=2.51*j, colour=shades[j+1];
    // Folded match jerseys under individual low glass covers.
    const p=(a:number,b:number,d:number)=>wall(u+a,b,d);
    quad(m.white,p(-.688,.798,.097),p(.688,.798,.097),p(.688,.798,.926),p(-.688,.798,.926));
    quad(m.slate,p(-.659,.868,.133),p(.659,.868,.133),p(.659,.868,.901),p(-.659,.868,.901));
    quad(m.steel,p(-.659,.86,.901),p(.659,.86,.901),p(.659,.799,.901),p(-.659,.799,.901));
    quad(m.clear,p(-.664,.892,.917),p(.664,.892,.917),p(.664,1.401,.917),p(-.664,1.401,.917));
    quad(m.clear,p(-.664,1.401,.112),p(.664,1.401,.112),p(.664,1.401,.917),p(-.664,1.401,.917));
    for(const a of [-1,1]){
      quad(m.clear,p(a*.664,.895,.117),p(a*.664,.895,.917),p(a*.664,1.401,.917),p(a*.664,1.401,.117));
      quad(colour,p(a*.193,.933,.317),p(a*.451,.933,.442),p(a*.37,.933,.571),p(a*.17,.933,.486));
      quad(m.gold,p(a*.225,.948,.314),p(a*.427,.947,.424),p(a*.413,.947,.445),p(a*.211,.947,.337));
    }
    quad(colour,p(-.21,.936,.297),p(.21,.936,.297),p(.201,.912,.798),p(-.201,.912,.798));
    s.beam(m.white,p(-.073,.953,.313),p(.071,.953,.313),.026,.021);
    s.beam(m.gold,p(.055,.952,.438),p(.12,.952,.438),.01,.038);
    plane(m.opal,wall,u,1.637,.075,.654,.043);
  }
  sign(s,wall,'1988',[0,3.629,1.065],1.172,.24,m.white);
  yearCase(s,localFace(-5.783,-8.978,Math.PI/2),'2012',5.486,m.wine);
}

export function olympicGallery(s:Museum) {
  london(s);
  archive(s);
}
