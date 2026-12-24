import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { localFace, onFace, panel, type Face, type Point } from './space-shanghai-block';
import { drum, move, pool, tau, type Paint } from './space-bund-regent-kit';
import type { Vec3 } from './space-state';

export function lowSeat(g:CityGeometry,f:Face,y:number,w:number,m:Paint,dark=false,patio=false) {
  const soft=(size:Vec3,at:Vec3,r:number)=>onFace(g,f,new RoundedBoxGeometry(...size,1,r)
    .translate(at[0],at[1]+y,at[2]),dark?m.blue:m.cushion);
  for(const side of [-1,1]) {
    for(const z of [-.292,.31]) {
      panel(g,f,[.028,.337,.028],[side*(w/2-.066),y+.171,z],m.black);
    }
    panel(g,f,[.032,.047,.661],[side*(w/2-.067),y+.231,.008],m.frame);
    panel(g,f,[.079,.246,.604],[side*(w/2-.044),y+.493,-.054],dark?m.frame:m.cushion);
  }
  panel(g,f,[w-.039,.052,.763],[0,y+.277,0],m.black);
  soft([w-.102,.16,.666],[0,.369,.066],.039);
  soft([w,.531,.152],[0,.565,-.311],.049);
  if(!patio) return;
  if(dark) {
    panel(g,f,[w-.026,.396,.028],[0,y+.506,-.395],m.cane);
    panel(g,f,[w-.017,.019,.035],[0,y+.715,-.395],m.brass);
    for(const side of [-1,1]) {
      panel(g,f,[.018,.312,.608],[side*(w/2-.002),y+.45,-.061],m.cane);
      panel(g,f,[.027,.019,.617],[side*(w/2-.003),y+.613,-.061],m.brass);
    }
  } else {
    const pillow=new RoundedBoxGeometry(w-.232,.291,.159,1,.06);
    onFace(g,f,pillow.rotateX(-.173).translate(0,y+.563,-.151),m.fabric);
  }
}

function flowers(g:CityGeometry,f:Face,y:number,m:Paint,terrace=false) {
  drum(g,f(0,y+.074,0),.054,.149,m.clear,.067,10);
  drum(g,f(0,y+.057,0),.049,.096,m.green,.056,9);
  for(let j=0;j<6;j++) {
    const a=tau*j/6;
    const x=.043*Math.cos(a),z=.043*Math.sin(a);
    g.beam(f(x*.34,y+.064,z*.34),f(x,y+.192,z),.006,m.green);
    const geo=new THREE.IcosahedronGeometry(.034,0);
    geo.scale(1,.836,1).rotateY(a);
    const bloom=j===1||j===3;
    const top=y+.193+.012*(j%3);
    g.add(geo,bloom?m.rose:m.leaf,f(x,top,z));
    if(terrace&&bloom) {
      for(let k=0;k<5;k++) {
        const t=a+tau*k/5;
        const petal=new THREE.IcosahedronGeometry(.021,0);
        petal.scale(1,.71,.42).rotateX(.43).rotateY(t);
        g.add(petal,k===3?m.saffron:m.rose,f(x+.025*Math.sin(t),top+.015,z+.025*Math.cos(t)));
      }
    }
  }
}

function tea(g:CityGeometry,f:Face,y:number,m:Paint) {
  drum(g,f(0,y+.008,0),.079,.016,m.enamel,.086,12);
  drum(g,f(0,y+.051,0),.034,.074,m.enamel,.049,12);
  drum(g,f(0,y+.089,0),.044,.005,m.wood,.044,12);
  const ear=new THREE.TorusGeometry(.021,.004,4,8);
  onFace(g,f,ear.translate(.049,y+.057,0),m.enamel);
}

function place(g:CityGeometry,f:Face,y:number,m:Paint,wine:boolean) {
  drum(g,f(0,y+.014,0),.119,.023,m.enamel,.139,14);
  drum(g,f(0,y+.029,0),.081,.012,m.marble,.098,12);
  panel(g,f,[.074,.016,.153],[.013,y+.043,0],m.fabric);
  for(const side of [-1,1]) {
    panel(g,f,[.009,.008,.159],[side*.168,y+.009,.036],m.nickel);
    panel(g,f,[.022,.008,.069],[side*.168,y+.01,-.067],m.nickel);
  }
  const at=move(f,.132,-.158);
  if(!wine) return tea(g,at,y,m);
  drum(g,at(0,y+.003,0),.038,.006,m.clear,.038,10);
  drum(g,at(0,y+.047,0),.004,.089,m.clear,.004,6);
  drum(g,at(0,y+.113,0),.018,.051,m.rose,.048,10);
  g.add(new THREE.CylinderGeometry(.038,.05,.071,10,1,true),m.clear,at(0,y+.175,0));
}

export function candle(g:CityGeometry,f:Face,y:number,m:Paint,size=1) {
  const lamp=(r:number,dy:number,h:number,mat:THREE.Material)=>{
    drum(g,f(0,y+dy*size,0),r*size,h*size,mat,r*size,8);
  };
  lamp(.079,.017,.033,m.brass);
  lamp(.062,.081,.137,m.light);
  lamp(.066,.16,.033,m.gold);
  lamp(.009,.202,.061,m.brass);
  pool(m,f(0,y+.193*size,0),.096*size,.974*size);
}

// Table setting visible in guest photographs of the Harmonia terrace.
// The polished cruets share a stand. Napkin edges, forks and chopsticks
// are separate silhouettes at the height of a seated guest.
function terraceSetting(g:CityGeometry,f:Face,y:number,m:Paint) {
  const mat=new THREE.CylinderGeometry(.203,.2,.007,18).scale(1.16,1,.81);
  onFace(g,f,mat.translate(0,y+.005,0),m.silk);
  panel(g,f,[.104,.026,.174],[0,y+.021,0],m.cushion);
  panel(g,f,[.107,.015,.131],[.001,y+.039,-.019],m.fabric);
  panel(g,f,[.101,.004,.011],[.001,y+.047,.042],m.nickel);
  for(const side of [-1,1]) {
    const x=.105*side;
    panel(g,f,[.013,.008,.131],[x,y+.014,-.033],m.nickel);
    if(side===1) panel(g,f,[.018,.006,.071],[x,y+.015,.061],m.nickel);
    else {
      panel(g,f,[.022,.008,.023],[x,y+.014,.039],m.nickel);
      for(let j=-1;j<=1;j++) panel(g,f,[.003,.004,.037],[x+.009*j,y+.015,.067],m.nickel);
    }
  }
  panel(g,f,[.051,.016,.012],[.164,y+.016,.059],m.enamel);
  for(const x of [.157,.171]) panel(g,f,[.007,.007,.221],[x,y+.027,0],m.black);
}

function cruets(g:CityGeometry,f:Face,y:number,m:Paint) {
  const stand=(x:number,z:number,dy:number,r:number,h:number,mat:THREE.Material,top=r)=>{
    drum(g,f(x,y+dy,z),r,h,mat,top,10);
  };
  stand(0,-.063,.009,.063,.022,m.nickel);
  stand(0,-.063,.052,.018,.077,m.brass,.011);
  stand(0,-.063,.108,.034,.046,m.nickel,.025);
  stand(0,-.063,.163,.012,.079,m.brass,.009);
  stand(0,-.063,.209,.019,.012,m.nickel);
  for(const x of [-.043,.043]) {
    stand(x,.027,.036,.024,.063,x<0?m.marble:m.wood);
    stand(x,.027,.073,.026,.012,m.nickel,.019);
  }
  panel(g,f,[.105,.039,.083],[.024,y+.024,.142],m.blue);
  for(let i=-2;i<=2;i++) {
    panel(g,f,[.094,.047,.009],[.024,y+.057+(i%2)*.007,.141+i*.012],i%2?m.enamel:m.trim);
  }
}

export function table(g:CityGeometry,position:Point,y:number,m:Paint,kind:'tea'|'breakfast'|'dinner'|'brunch',side=1,heading=0) {
  const [x,z]=position,teaTime=kind==='tea',supper=kind==='dinner',brunch=kind==='brunch';
  const height=teaTime?.591:.746,dy=y+height;
  const f=localFace(x,z,heading);
  drum(g,f(0,y+.028,0),.247,.038,m.black,.192,12);
  drum(g,f(0,y+height/2,0),.072,height-.048,m.frame,.049,10);
  if(brunch) {
    drum(g,f(0,dy-.022,0),.607,.039,m.black,.613,34);
    drum(g,f(0,dy-.044,0),.602,.009,m.brass,.602,34);
    cruets(g,f,dy,m);
  } else if(teaTime) {
    drum(g,f(0,dy-.025,0),.473,.047,m.black,.47,30);
    flowers(g,f,dy,m);
  } else {
    const top=new RoundedBoxGeometry(1.141,.057,.889,1,.019);
    onFace(g,f,top.translate(0,dy-.028,0),supper?m.marble:m.black);
    const ring=new RoundedBoxGeometry(1.146,.033,.899,1,.014);
    onFace(g,f,ring.translate(0,dy-.043,0),m.brass);
    candle(g,move(f,0,-.162),dy,m);
    flowers(g,move(f,0,.122),dy,m,kind==='breakfast');
  }
  for(const s of [-1,1]) {
    const spin=s*Math.PI/2+heading,dist=teaTime?.982:1.033;
    const [sx,,sz]=f(s*dist,y);
    const seat=localFace(sx,sz,spin+side*.072);
    lowSeat(g,seat,y,.783,m,!teaTime&&!brunch,brunch||kind==='breakfast');
    const [px,,pz]=f(s*(brunch?.393:.31),y);
    if(brunch) terraceSetting(g,localFace(px,pz,spin),dy,m);
    else if(!teaTime) place(g,localFace(px,pz,spin),dy,m,supper);
    else if(s===side) tea(g,move(f,s*.278,.048),dy,m);
  }
}

// A cantilever support leaves the centre clear. The small upper cap is
// separated from the stitched textile canopy by a real ventilation gap.
export function parasol(g:CityGeometry,centre:Point,y:number,m:Paint,hand:number,cream=false) {
  const [x,z]=centre;
  const f=localFace(x,z,hand>0?0:Math.PI);
  const rib=(i:number,r:number,h:number): Vec3=>f(r*Math.cos(tau*i/8),y+h,r*Math.sin(tau*i/8));
  const reach=cream?1.395:1.617;
  panel(g,f,[.648,.103,.64],[1.852,y+.053,0],m.frame);
  drum(g,f(1.852,y+1.417,0),.047,2.827,m.brass,.043,10);
  g.beam(f(1.852,y+2.737,0),f(0,y+3.153,0),.059,m.brass);
  g.beam(f(1.852,y+2.367,0),f(1.186,y+2.883,0),.04,m.frame);
  for(let j=0;j<8;j++) {
    const edge=rib(j,reach,2.389);
    g.beam(f(0,y+2.922,0),edge,.023,m.brass);
    g.beam(rib(j,.198,2.952),rib(j,.481,2.887),.032,m.brass);
    g.beam(edge,rib(j+1,reach,2.389),.033,m.frame,.048);
  }
  for(const [a,b,h,dy] of [[.31,reach+.009,.443,2.634],[.051,.504,.15,2.97]]) {
    const geo=new THREE.CylinderGeometry(a,b,h,8,1,true);
    geo.rotateY(Math.PI/2);
    const inside=geo.clone();
    const ix=inside.index!;
    for(let j=0;j<ix.count;j+=3) {
      const u=ix.getX(j);
      ix.setX(j,ix.getX(j+2));ix.setX(j+2,u);
    }
    inside.computeVertexNormals();
    g.add(geo,cream?m.cushion:m.blue,f(0,y+dy,0));
    g.add(inside,cream?m.cushion:m.dark,f(0,y+dy-.008,0));
  }
  drum(g,f(0,y+2.99,0),.051,.289,m.brass);
}
