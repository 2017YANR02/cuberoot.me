import * as THREE from 'three';
import {both, type Atelier, type Mat, pi} from './space-shanghai-bund-33-hall-kit';
import { shade, bouquet } from './space-shanghai-bund-33-hall-fittings';

export function chair(k:Atelier,x:number,z:number,yaw:number,cloth:Mat=k.m.aqua,wide=false,foot=.017) {
  const {m,thread,bar,place,add}=k;
  const w=wide?.365:.278,d=wide?.334:.275;
  place(x,foot,z,yaw,()=>{
    for(const s of both)for(const t of both) {
      thread(m.walnut,[s*w*.865,0,t*d*.847],[s*w*.798,.392,t*d*.773],.048);
      bar(m.gold,s*w*.864,.044,t*d*.846,.056,.077,.057);
    }
    bar(m.walnut,0,.389,0,w*1.856,.078,d*1.874);
    add(cloth,new THREE.CylinderGeometry(w*.966,w,.144,10).scale(1,1,d/w),0,.468);
    for(const s of both) {
      thread(m.walnut,[s*w*.705,.403,-d*.656],[s*w*.664,1.08,-d*.996],.045);
      if(wide) {
        thread(m.walnut,[s*w*.918,.393,d*.55],[s*w*.94,.697,d*.546],.043);
        thread(m.walnut,[s*w*.94,.697,d*.59],[s*w*.79,.755,-d*.873],.053);
        bar(cloth,s*w*.875,.741,-d*.132,.074,.061,d*1.322);
      }
    }
    const rim=new THREE.CylinderGeometry(1,1,.068,13).rotateX(pi/2);
    add(m.walnut,rim.scale(w*1.019,.318,1).rotateX(-.145),0,.859,-d*.882-.018);
    const pad=new THREE.CircleGeometry(1,13).scale(w*.898,.278,1).rotateX(-.145);
    add(cloth,pad,0,.859,-d*.882+.018);
    for(const s of both)k.mark(m.gold,s*.114,.895,-d*.88+.019,.015,.017,.014);
  });
}

export function sofa(k:Atelier,x:number,z:number,yaw:number,cloth:Mat) {
  const {m,bar,place,box}=k;
  place(x,.017,z,yaw,()=>{
    for(const s of both)for(const t of both)bar(m.walnut,s*1.018,.109,t*.323,.076,.218,.079);
    bar(m.wenge,0,.233,0,2.286,.166,.878);
    box(cloth,0,.688,-.364,2.249,.825,.219,.088,-.12);
    for(const s of both) {
      box(cloth,.486*s,.422,.089,.967,.269,.731,.101);
      box(cloth,1.064*s,.546,.025,.226,.576,.907,.097);
      box(m.ochre,s*.766,.719,-.056,.382,.437,.161,.073,-.336,s*.21);
      bar(m.gold,1.064*s,.319,.477,.177,.041,.041);
    }
    for(let j=-4;j<=4;j++)k.mark(m.gold,.226*j,.836,-.266,.018,.017,.019);
  });
}

export function table(k:Atelier,x:number,z:number,height:number,r:number,depth:number,flowers=false,foot=.017) {
  const {m,disc,turn,place,thread}=k;
  place(x,foot,z,0,()=>{
    disc(m.walnut,0,height-.039,0,r,.07,depth,1,16);
    disc(m.gold,0,height-.01,0,r+.008,.019,depth+.008,1,16);
    disc(m.shale,0,height+.003,0,r-.019,.017,depth-.019,1,18);
    turn(m.walnut,0,0,0,[[.176,.018],[.19,.077],[.084,.151],[.114,height*.61],
      [.093,height*.749],[.214,height-.068]],1.02,9);
    for(const s of both)for(const t of both)thread(m.walnut,[s*.227,.018,t*.213],[0,.147,0],.068);
    if(flowers)bouquet(k,0,height+.012,0,1.14);
  });
}

export function writingDesk(k:Atelier,x:number,z:number,angle:number,dual=false) {
  const {place,m,bar,oblong,trim}=k;
  place(x,.017,z,angle,()=>{
    oblong(m.walnut,0,.774,0,1.709,.841,.074,.105);
    oblong(m.gold,0,.811,0,1.685,.817,.018,.093);
    oblong(m.wenge,0,.824,0,1.64,.772,.023,.088);
    bar(m.lacquer,0,.841,.037,.819,.015,.493);
    trim(m.gold,0,.642,.359,1.421,.179,.015,.017);
    bar(m.maple,0,.655,0,1.483,.208,.689);
    for(const s of both) {
      for(const t of both) {
        k.turn(m.walnut,s*.689,0,t*.297,[[.027,0],[.046,.075],[.043,.444],[.062,.55],[.062,.734]],1,6);
        bar(m.gold,s*.689,.042,t*.297,.066,.061,.066);
      }
      bar(m.gold,s*.347,.64,.357,.106,.029,.039);
    }
    shade(k,-.601,.837,-.109);
    bar(m.silk,.488,.861,.116,.212,.049,.251);
    bar(m.aqua,.488,.891,.116,.221,.014,.261);
    bar(m.gold,.488,.904,.132,.102,.009,.021);
    k.thread(m.wenge,[.21,.856,.163],[.309,.856,.01],.012);
    chair(k,0,-.778,0,m.ochre,false,0);
    if(dual)for(const s of both)chair(k,s*.379,.822,pi+s*.089,m.aqua,false,0);
    else chair(k,0,.791,pi,m.aqua,false,0);
  });
}
