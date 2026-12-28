import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ends, pi, room, type Marquis, type RoomFrame } from './space-shanghai-expo-marquis-kit';

function tub(k: Marquis, f:RoomFrame) {
  const {m}=k;
  const {panel,rod,drum,box}=f;
  // Open shell, lip and sloped porcelain bowl around a real drain.
  const profile = [[.273,.066,.693],[.335,.136,.757],[.414,.558,.869],
    [.407,.624,.873],[.361,.632,.815],[.319,.559,.778],[.228,.216,.616],[.193,.19,.539]];
  function rim(i:number,j:number):Vec3 {
    const [rx,y,rz]=profile[j];
    const t=i*pi/16;
    return [Math.sin(t)*rx,y,Math.cos(t)*rz];
  }
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<32;i++)
    panel(m.bed,rim(i,j),rim(i+1,j),rim(i+1,j+1),rim(i,j+1));
  drum(m.bed,[0,.18,0],.195,.021,.194,32,2.793);
  drum(m.chrome,[0,.198,.263],.052,.012,.05,14);
  box(m.chrome,[0,.505,.768],[.122,.039,.028]);
  rod(m.chrome,[.21,.084,.923],[.21,.841,.923],.044,.044,true);
  rod(m.chrome,[.21,.825,.931],[.21,.825,.67],.041,.041,true);
  rod(m.chrome,[.21,.843,.67],[.21,.774,.67],.038,.038,true);
  drum(m.chrome,[.21,.087,.923],.079,.046);
  box(m.chrome,[.153,.671,.927],[.161,.027,.042]);
  // Towel draped over the side with a hem on both faces.
  box(m.bed,[.389,.633,-.256],[.154,.042,.313],.018);
  box(m.bed,[.439,.476,-.256],[.037,.302,.309],.017,0,.033);
  box(m.cloth,[.459,.363,-.255],[.008,.016,.293]);
  box(m.bed,[-.87,.086,.052],[.503,.023,1.164]);
}

function vanity(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,rod,add,drum}=f;
  box(m.walnut,[0,.684,-.031],[2.49,.311,.511]);
  box(m.black,[0,.883,-.028],[2.538,.097,.588]);
  box(m.walnut,[0,.176,-.077],[2.253,.061,.437]);
  box(m.glow,[0,.518,-.116],[1.985,.025,.077]);
  box(m.mullion,[0,1.818,-.278],[2.559,1.828,.069]);
  // One continuous exported plane uses the existing indoor mirror pass.
  f.panel(m.mirror,[-1.219,.939,-.207],[1.219,.939,-.207],
    [1.219,2.705,-.207],[-1.219,2.705,-.207]);
  for(const side of ends) {
    const c=side*.653;
    box(m.brass,[c,.721,.229],[.474,.027,.048]);
    box(m.glow,[c*1.842,1.791,-.193],[.038,1.676,.052]);
    const bowl=f.child([c,.934,.044]);
    bowl.add(m.bed,[0,.063,0],new THREE.CylinderGeometry(.202,.182,.126,24,1,true).scale(1,1,.823));
    bowl.add(m.bed,[0,.124,0],new THREE.TorusGeometry(.19,.013,5,24).rotateX(pi/2).scale(1,1,.823));
    const inner=new THREE.CylinderGeometry(.178,.103,.105,24,1,true).scale(1,1,.823);
    inner.scale(-1,1,1);
    inner.computeVertexNormals();
    bowl.add(m.bed,[0,.071,0],inner);
    bowl.drum(m.bed,[0,.02,0],.105,.009,.104,20,.819);
    bowl.drum(m.chrome,[0,.024,0],.021,.009,.024,12);
    rod(m.chrome,[c,.934,-.165],[c,1.188,-.165],.038,.038,true);
    rod(m.chrome,[c,1.18,-.165],[c,1.18,-.003],.032,.042);
    rod(m.chrome,[c,1.189,-.003],[c,1.146,-.003],.027,.033);
    rod(m.chrome,[c,1.182,-.133],[c+side*.088,1.182,-.133],.017);
    for(let j=0;j<3;j++) {
      const x=side*(.2+.265*j), r=j===0?.092:.115;
      add(m.bed,[x,.207+r,-.019],new THREE.CylinderGeometry(r,r,.396,12).rotateX(pi/2));
      add(m.cloth,[x,.207+r,.183],new THREE.TorusGeometry(r*.663,.006,4,12));
    }
    drum(m.walnut,[side*.115,1.041,.055],.045,.217,.046);
    drum(m.brass,[side*.115,1.171,.055],.031,.064);
    box(m.bed,[side*.115,1.052,.097],[.05,.069,.007]);
    drum(m.chrome,[side*1.051,1.012,.017],.058,.157,.056);
  }
  rod(m.chrome,[-1.117,1.588,-.185],[-1.064,1.588,.111],.027);
  add(m.brass,[-1.006,1.635,.114],new THREE.CylinderGeometry(.148,.148,.044,20).rotateX(pi/2));
  add(m.chrome,[-1.006,1.635,.141],new THREE.CylinderGeometry(.132,.132,.024,20).rotateX(pi/2));
}

function wetRooms(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,rod,drum,panel}=f;
  const front=9.067, back=room.length-.074;
  box(m.limestone,[-.843,1.37,(front+back)/2],[.105,2.57,back-front]);
  box(m.limestone,[-.868,1.401,back-.082],[2.548,2.722,.154]);
  box(m.limestone,[.372,1.374,(front+back)/2],[.087,2.642,back-front]);
  const frameless = (x:number,z:number,l:number,d:number) => {
    panel(m.clear,[x,.115,z],[x+l,.115,z+d],[x+l,2.476,z+d],[x,2.476,z]);
    for(const h of [.128,2.463])rod(m.mullion,[x,h,z],[x+l,h,z+d],.032);
    rod(m.brass,[x+l,.986,z+d-.036],[x+l,1.462,z+d-.036],.026);
  };
  for(const [start,stop] of [[-2.147,-.878],[-.787,.352]]) {
    frameless(start,front,.285,0);
    frameless(stop-.016,front,-.081,.867);
    rod(m.mullion,[start,.117,front],[start,2.495,front],.036);
    rod(m.mullion,[stop,.117,front],[stop,2.495,front],.036);
    box(m.chrome,[(start+stop)/2,.104,front],[stop-start,.041,.068]);
  }
  // Rain head, rail, mixer, looped hand-shower hose, shelf and drain.
  const x=-1.532;
  rod(m.chrome,[x,2.363,10.501],[x,2.363,9.891],.033);
  drum(m.chrome,[x,2.308,9.892],.192,.082,.192,18);
  drum(m.mullion,[x,2.258,9.892],.163,.022,.164,18);
  for(let i=0;i<12;i++)
    drum(m.chrome,[x+.122*Math.sin(i*pi/6),2.241,9.892+.122*Math.cos(i*pi/6)],.011,.012,.011,6);
  rod(m.chrome,[x+.296,.913,10.468],[x+.296,2.167,10.468],.036,.036,true);
  rod(m.chrome,[x+.285,1.601,10.444],[x+.295,1.96,10.339],.052,.052,true);
  box(m.black,[x,1.16,10.488],[.513,.195,.096]);
  for(const a of ends)rod(m.chrome,[x+a*.146,1.163,10.439],[x+a*.146,1.163,10.364],.069,.069,true);
  const hose=(i:number):Vec3=>[x+.14+.161*i/12,1.132+.47*i/12-.825*Math.sin(pi*i/12),10.364-.181*Math.sin(pi*i/12)];
  for(let j=0;j<12;j++)rod(m.chrome,hose(j),hose(j+1),.014);
  box(m.chrome,[x,.084,10.394],[.812,.019,.112]);
  for(let i=0;i<8;i++)box(m.mullion,[x-.312+i*.088,.096,10.394],[.031,.01,.071]);
  box(m.walnut,[-2.032,1.12,9.852],[.232,.062,.803]);
  for(let i=0;i<3;i++) {
    drum(m.walnut,[-2.015,1.257,9.68+.16*i],.052,.218);
    drum(m.brass,[-2.015,1.381,9.68+.16*i],.036,.037);
  }
  // Wall-hung WC, hinged cover and separate flush controls.
  box(m.bed,[-.216,.362,10.271],[.388,.285,.418],.105);
  drum(m.bed,[-.216,.412,10.106],.207,.18,.14,18,1.44);
  drum(m.bed,[-.216,.537,10.123],.218,.061,.218,18,1.45);
  box(m.chrome,[-.216,1.121,10.534],[.264,.19,.027]);
  for(const i of ends)box(m.mullion,[-.216+i*.057,1.121,10.513],[.085,.104,.02]);
}

export function bathroom(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box}=f;
  box(m.limestone,[0,.063,8.294],[4.331,.024,4.838]);
  box(m.oak,[0,2.803,8.304],[4.321,.227,4.851]);
  box(m.limestone,[-2.139,1.374,8.29],[.071,2.645,4.838]);
  // Paired sliding panels stack to one side of the foot of the bed.
  for (let i=0;i<2;i++) {
    const z=5.963+.083*i, x=-1.45+i*.395;
    box(m.walnut,[x,1.355,z],[1.291,2.567,.058]);
    box(m.brass,[x+.612,1.198,z-.032],[.018,.669,.043]);
  }
  box(m.mullion,[0,2.656,5.986],[4.338,.094,.221]);
  box(m.brass,[0,.085,5.986],[4.299,.017,.036]);
  box(m.walnut,[1.893,1.401,9.618],[.526,2.658,2.13]);
  for(let i=0;i<4;i++)
    box(m.cloth,[1.618,1.43,8.854+i*.515],[.032,2.46,.496]);
  for(const j of ends)box(m.brass,[1.57,1.176,9.577+j*.071],[.04,.491,.026]);
  for(const z of [6.558,8.493,9.754])for(const x of [-1.334,.893]) {
    box(m.chrome,[x,2.685,z],[.121,.026,.12]);
    box(m.glow,[x,2.668,z],[.093,.011,.092]);
  }
  tub(k,f.child([-.39,0,7.264]));
  vanity(k,f.child([-1.816,0,7.666],pi/2));
  wetRooms(k,f);
}
