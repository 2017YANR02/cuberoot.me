import * as THREE from 'three';
import { office as y, pi, signs, type Kit } from './space-shanghai-new-shanghai-kit';

// The 3907 tea room: a narrow wooden table, scarlet runner, dark blue
// cushions on four horseshoe chairs and a small clay tea service.
export function teaRoom(k: Kit) {
  const { m,g,box,drum,ring } = k;
  const x=-1.881, z=15.437, h=y+.811;
  box(m.maple,x,h-.059,z,1.071,.113,2.519);
  box(m.red,x,h+.004,z,.336,.014,2.53);
  for(const s of signs) {
    box(m.red,x,y+.51,z+s*1.268,.331,.614,.014);
    box(m.maple,x+s*.417,y+.696,z,.072,.166,2.311);
    box(m.maple,x,y+.682,z+s*1.144,.882,.155,.051);
    box(m.maple,x,y+.215,z+s*1.159,.82,.069,.043);
    for (const t of signs) {
      box(m.maple,x+s*.424,y+.376,z+t*1.159,.091,.757,.091);
    }
  }
  for (const s of signs) for (const t of signs) {
    const u=x+s*.956, v=z+.639*t;
    box(m.maple,u,y+.434,v,.528,.068,.551);
    box(m.navy,u,y+.482,v,.497,.043,.512);
    ring(m.brass,u,y+.509,v,.118,.019,16);
    for(const side of signs) {
      m.maple.strut([u+s*.223,y,v+side*.239],[u+s*.15,y+.925,v+side*.211],.04,6);
      m.maple.strut([u-s*.221,y,v+side*.236],[u-s*.209,y+.679,v+side*.282],.04,6);
      m.maple.strut([u-s*.217,y+.184,v+side*.222],[u+s*.221,y+.184,v+side*.222],.03);
    }
    box(m.maple,u+.215*s,y+.72,v,.033,.517,.151);
    m.maple.strut([u+s*.215,y+.961,v],[u+s*.275,y+1.038,v],.064,4,.104);
    ring(m.brass,u+.191*s,y+.824,v,.066,.014,12,'x',s>0);
    const a = (l: number)=>Math.sin(l*pi/6);
    const b = (l: number)=>Math.cos(l*pi/6);
    const back = [-3,-2,-1,0,1,2,3].map((i):[number,number,number]=>
      [u+s*(b(i)*.393-.118),y+.679+b(i)*.359,v+a(i)*.309]);
    m.maple.chain(back,.051,6);
    for(const side of signs) {
      m.maple.strut([u-s*.118,y+.679,v+side*.309],[u-s*.282,y+.677,v+side*.26],.051,6);
    }
  }
  const tray = z+.143;
  box(m.walnut,x,h+.047,tray,.664,.064,1.161);
  for (let j=0;j<11;j++) box(m.ink,x,h+.082,tray+(j-5)*.095,.597,.008,.046);
  for(const s of signs) for(const t of signs) {
    const u=x+s*.201, v=tray+t*.357;
    drum(m.white,u,h+.092,v,.083,.012,.078,10);
    g.add(new THREE.CylinderGeometry(.061,.036,.078,16,1,true),m.white.material,[u,h+.137,v]);
    ring(m.white,u,h+.176,v,.061,.008,16);
    drum(m.umber,u,h+.166,v,.055,.011,.053,16);
  }
  g.add(new THREE.SphereGeometry(.124,14,7).scale(1,.738,1),m.umber.material,[x,h+.177,tray]);
  drum(m.umber,x,h+.267,tray,.056,.031,.086,12);
  drum(m.black,x,h+.295,tray,.024,.032,.027,8);
  m.umber.strut([x-.084,h+.166,tray],[x-.193,h+.256,tray],.051,8);
  g.add(new THREE.TorusGeometry(.065,.013,5,12),m.umber.material,[x+.112,h+.184,tray]);
  drum(m.black,x,h+.095,z-.899,.161,.155,.114,14);
  drum(m.umber,x,h+.176,z-.899,.146,.013,.141,14);
  for(const s of signs) {
    drum(m.navy,x+s*.125,h+.123,z+.921,.074,.241,.074,10);
    drum(m.brass,x+s*.125,h+.247,z+.921,.077,.027,.077,10);
  }
}
