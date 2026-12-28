import * as THREE from 'three';
import { lobby, pair, seq, shift, tau, type Mat } from './space-bund-astor-kit';
import { onFace, ribbon, type Face } from './space-shanghai-block';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';
import { bridgePrint, flowerJar, palm } from './space-shanghai-astor-exhibit-objects';

function chair(k: ReadingKit, f: Face) {
  const {m,g,box,profile,disc}=k;
  for(const s of pair) {
    g.beam(f(.198*s,.006,.207),f(.163*s,.423,.159),.039,m.wood);
    g.beam(f(.208*s,.006,-.253),f(.165*s,.423,-.167),.04,m.wood);
    g.beam(f(.163*s,.396,-.158),f(.146*s,.665,-.218),.044,m.wood);
    box(f,.18*s,.376,0,.038,.062,.332,m.oak);
  }
  box(f,0,.363,.153,.342,.051,.038,m.wood);
  profile(f,[[.461,.193,.176],[.439,.241,.223],[.392,.24,.221],[.364,.214,.206]],m.leather,12);
  onFace(g,f,new THREE.CircleGeometry(1,12).rotateX(-Math.PI/2)
    .scale(.193,1,.176).translate(0,.461,0),m.leather);
  const back:Face=(x,y,v=0)=>f(x,.793+y*.986+v*.163,-.241-y*.163+v*.986);
  disc(back,0,0,0,.467,.572,.058,m.wood,14);
  const pad=new THREE.SphereGeometry(1,10,5).scale(.197,.244,.059);
  onFace(g,back,pad,m.leather);
  onFace(g,back,new THREE.RingGeometry(.202,.219,16).scale(1,1.23,1).translate(0,0,.031),m.oak);
  for(const i of seq(9)) {
    const t=tau*i/9;
    const stud=shift(back,.183*Math.cos(t),.222*Math.sin(t),.034);
    k.cutout(stud,[[0,-.012],[.012,0],[0,.012],[-.012,0]],0,m.bronze);
  }
  k.diamond(back(0,.282,0),.064,.041,m.wood);
}

function openBook(k: ReadingKit, f: Face) {
  const {m,box,print}=k;
  box(f,0,.01,0,.389,.02,.254,m.ink);
  for(const s of pair){
    const page:Face=(u,y,v=0)=>{
      const x=.094*s+u;
      const bow=.015*Math.sin(Math.abs(x)*15.917)+.025;
      return f(x,bow+v,-y);
    };
    box(page,0,0,-.009,.186,.232,.017,m.white,7);
    for (const i of seq(7)) {
      const w=i===6?.083:.128;
      print(page,(w-.128)*.5,-.085+i*.011,.003,w,.0025,m.ink);
    }
    for(const j of seq(8)) {
      const x=(j-3.5)*.017;
      const h=.027+.006*(j+1)+s*.018*Math.cos(j*1.38);
      print(page,x,.009+h/2,.003,.012,h,j%3?m.ink:m.red);
    }
  }
}

function libraryTable(k: ReadingKit, f: Face, id: number) {
  const {box,m,g}=k;
  const w=1.096, top=.757;
  box(f,0,.709,0,w,.077,w,m.wood);
  for(const s of pair) for (const v of pair) {
    const foot=shift(f,s*.424,0,v*.424);
    k.profile(foot,[[.693,.043],[.503,.048],[.463,.058],[.418,.039],[.099,.027],[.019,.041],[0,.03]],m.wood,6);
  }
  box(f,0,top-.006,0,w+.023,.014,w+.023,m.cloth,3,1,3);
  m.cloth.side=THREE.DoubleSide;
  const edge=w*.5+.012;
  for (const i of seq(4)) {
    const side=shift(f,0,0,0,i*Math.PI/2);
    const ring=(fall:number)=>seq(17).map(j=>{
      const t=j/8-1, q=t*t*t*t;
      const length=.191+q*.179+.012*Math.sin(j*.785398);
      const wave=.02+q*.043+.018*Math.sin(j*1.963495)*(1-q);
      return side(t*(edge+.063*fall),top-.002-fall*length,edge+wave*fall);
    });
    ribbon(g,ring(0),ring(.132),m.cloth);
    ribbon(g,ring(.132),ring(1),m.cloth);
    chair(k,shift(side,(id+i)%3?.024:-.026,0,.854+Math.cos(id*3+i)*.031,Math.PI+.041*Math.sin(id-i)));
  }
  flowerJar(k,shift(f,0,top+.001,-.088));
  if(id%2===0) openBook(k,shift(f,.146,top+.001,.274,-.104));
  else {
    const card=shift(f,.193,top+.001,.094,.178);
    box(card,0,.013,.012,.246,.026,.106,m.wood);
    bridgePrint(k,shift(card,0,.097,0),.224);
  }
}

function cushion(k: ReadingKit,f: Face,x:number,y:number,z:number,w:number,h:number,d:number,m:Mat) {
  const pillow=new THREE.SphereGeometry(1,12,6);
  const p=pillow.getAttribute('position');
  const round=(x:number)=>Math.abs(x)<.00001?0:Math.sign(x)*Math.abs(x)**.483;
  for(let i=0;i<p.count;i++)p.setXYZ(i,round(p.getX(i))*w*.5,round(p.getY(i))*h*.5,round(p.getZ(i))*d*.5);
  onFace(k.g,f,pillow.translate(x,y,z),m);
}

function wingback(k: ReadingKit, f: Face, double = false) {
  const {m,box}=k;
  const w=double?1.789:.808;
  for (const s of pair) {
    for (const t of pair) {
      box(f,s*(w/2-.095),.133,t*.273,.073,.265,.078,m.wood);
    }
    cushion(k,f,s*(w/2-.071),.536,-.032,.195,.353,.718,m.pine);
    k.cyl(f,s*(w/2-.077),.421,.267,.051,.362,m.wood,.057,8);
  }
  box(f,0,.237,0,w-.023,.167,.627,m.wood);
  cushion(k,f,0,.723,-.257,w-.066,.804,.263,m.pine);
  for(const x of (double?[-.38,.38]:[0])) {
    cushion(k,f,x,.386,.074,double?.756:.572,.207,.636,m.pine);
  }
  const top=seq(9).map(i=>f((i/8-.5)*(w-.061),.907+.204*Math.sin(i*Math.PI/8),-.36));
  k.tube(top,.039,m.wood,10,5);
  for (const n of [0,1,2]) for(const i of seq(double?8:3)) {
    const x=(i/(double?7:2)-.5)*(w-.396)+n%2*.033;
    k.diamond(f(x,.61+n*.123,-.124),.017,.021,m.leather);
  }
}

export function readingSeats(k: ReadingKit) {
  for(const [i,[x,z,a]] of [[7.49,-11.341,.107],[11.83,-10.932,-.145],
    [11.674,-4.216,.071],[8.169,-3.452,-.073]].entries()) {
    libraryTable(k,lobby(x,z,a),i);
  }
  wingback(k,lobby(1.542,-11.072,-Math.PI/2),true);
  wingback(k,lobby(2.951,-9.499,Math.PI-.156));
  wingback(k,lobby(2.872,-12.58,.218));
  const at=lobby(2.862,-11.048);
  k.profile(at,[[.482,.232],[.403,.118],[.326,.082],[.203,.058],[.115,.098],[.056,.201],[0,.206]],k.m.wood,12);
  k.cyl(at,0,.486,0,.417,.051,k.m.leather,.427,18);
  openBook(k,shift(at,.026,.514,.092,.26));
  flowerJar(k,shift(at,-.076,.516,-.164));
  palm(k,lobby(1.532,-8.147),.98);
  palm(k,lobby(13.472,-6.474),.816);
}
