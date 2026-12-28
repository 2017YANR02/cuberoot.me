import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark } from './space-shanghai-block';
import { sides, tau, type Fixture, type Lobby } from './space-shanghai-mandarin-lobby-kit';
import { blossoms, lamp, planter, settee, teaPot } from './space-shanghai-mandarin-lobby-seating';

const { sin, cos, PI } = Math;

// A pleated brass fan on the concierge and reception screens.
function fan(k: Lobby, f: Fixture, y: number, radius: number) {
  const { m,batch }=k;
  const end=(i: number, r: number) => {
    const a=(i/22-.5)*2.43;
    return f.p(r*radius*sin(a),y+r*radius*cos(a),.012*(i%2)+.01*r);
  };
  for(let i=0;i<22;i++) {
    const a=end(i,.406), b=end(i+1,.406), c=end(i+1,1), d=end(i,1);
    batch(i%2 ? m.brass : m.burl).quad(a,b,c,d);
    if(i%2===0) batch(m.brass).strut(end(i,0),a,.019);
  }
  batch(m.brass).strut(end(22,0),end(22,.406),.019);
}

// Each marble desk flares and folds like a ship's bow. Its rear edge
// leaves room for the staff member between the counter and the wood screen.
function desk(k: Lobby, f: Fixture) {
  const { m,batch }=k;
  k.contact(f,3.494,.898);
  const hull = [[-1.82,-.591],[1.756,-.591],[2.272,.187],[1.23,.575],
    [.04,.768],[-1.55,.545],[-2.24,.291]];
  function ring(y:number, scale:number, depth:number) {
    return hull.map(([x,z])=>f.p(x*scale,y,z*scale+depth));
  }
  const base=ring(.014,.837,-.091), toe=ring(.138,.837,-.091), rail=ring(.209,.871,-.066);
  const rim=ring(1.034,1,.004), top=ring(1.096,1.012,.004);
  for(let i=0;i<hull.length;i++) {
    const j=(i+1)%hull.length;
    batch(m.ebon).quad(base[i],toe[i],toe[j],base[j]);
    batch(m.amber).quad(toe[i],rail[i],rail[j],toe[j]);
    batch(m.ivory).quad(rail[i],rim[i],rim[j],rail[j]);
    batch(m.brass).quad(rim[i],top[i],top[j],rim[j]);
    batch(m.ivory).triangle(f.p(0,1.096,0),top[j],top[i]);
  }
  for(const s of sides) {
    const station=f.offset(.987*s,-.196,-.097*s);
    station.box(m.ebon,0,1.124,0,.237,.05,.219);
    station.box(m.nickel,0,1.227,0,.091,.234,.059);
    station.add(m.ebon,new THREE.BoxGeometry(.493,.308,.043).rotateX(-.117),0,1.395,-.037);
    station.add(m.indigo,new THREE.BoxGeometry(.464,.28,.005).rotateX(-.117),0,1.392,-.059);
    station.box(m.brass,0,1.394,-.009,.064,.028,.011);
    station.box(m.rosewood,0,1.108,.502,.398,.022,.268);
    station.box(m.linen,.023,1.121,.502,.324,.006,.227);
    station.rod(m.bronze,[.191,1.132,.401],[.195,1.132,.569],.013,6);
  }
  blossoms(k,f.offset(0,.13),1.096,1.465);
  const bell=f.offset(1.639,.173);
  bell.disc(m.ebon,0,1.116,0,.078,.04,.062);
  bell.add(m.brass,new THREE.SphereGeometry(.062,10,4,0,tau,0,PI/2),0,1.136,0);
  bell.disc(m.bronze,0,1.205,0,.016,.014,.01,8);
}

function lifts(k: Lobby) {
  const { m,frame }=k;
  const f=frame(7.42,40.076,PI/2);
  f.box(m.limestone,0,4.465,-2.712,12.61,8.93,5.424);
  f.box(m.rosewood,0,2.274,.071,12.594,4.548,.142);
  f.box(m.bronze,0,4.611,.222,12.634,.163,.553);
  f.box(m.amber,0,4.501,.407,12.58,.064,.142);
  for(const x of [-4.04,0,4.04]) {
    const bay=f.offset(x,.163);
    bay.box(m.ebon,0,1.69,.031,2.654,3.38,.061);
    for(const s of sides) {
      bay.box(m.bronze,s*1.268,1.682,.177,.138,3.365,.354);
      bay.box(m.brass,s*1.023,1.437,.167,.094,2.881,.296);
      bay.box(m.nickel,s*.49,1.427,.092,.962,2.827,.121);
      bay.box(m.bronze,s*.819,1.427,.156,.023,2.825,.011);
    }
    bay.box(m.brass,0,2.901,.161,2.13,.082,.298);
    bay.box(m.glow,0,3.141,.099,.387,.031,.031);
    bay.box(m.bronze,1.536,1.182,.041,.192,.47,.054);
    for(const s of sides) {
      bay.add(m.glow,new THREE.CylinderGeometry(.027,.027,.016,9).rotateX(PI/2),1.536,1.183+.084*s,.076);
    }
  }
}

function luggage(k: Lobby) {
  const { frame,m }=k;
  const f=frame(8.68,-5.019, .184);
  f.box(m.bronze,0,.21,0,1.365,.134,.739);
  f.box(m.ruby,0,.293,0,1.324,.052,.722);
  for (const s of sides) {
    for (const t of sides) {
      f.add(m.ebon,new THREE.CylinderGeometry(.097,.097,.051,12).rotateX(PI/2),s*.526,.103,t*.266);
      f.box(m.brass,s*.526,.158,t*.3,.101,.125,.027);
      f.rod(m.brass,[s*.644,.26,t*.32],[s*.644,1.505,t*.32],.037,7);
      for(let i=0;i<6;i++) {
        const r=(j:number) => {
          const a=j*PI/12;
          return f.p(s*(.16+.484*cos(a)),1.505+.401*sin(a),t*(.13+.19*cos(a)));
        };
        k.batch(m.brass).strut(r(i),r(i+1),.036,6);
      }
    }
    f.rod(m.brass,[-.169,1.906,.13*s],[.169,1.906,.13*s],.036,6);
    f.rod(m.brass,[s*.16,1.906,-.141],[s*.16,1.906,.141],.036,6);
    f.rod(m.brass,[s*.644,1.239,-.309],[s*.644,1.239,.309],.034,6);
  }
  for(const s of sides) {
    const item=f.offset(s*.276,.016,.07*s), h=s>0 ? .654 : .809;
    item.box(s>0 ? m.burl : m.indigo,0,.32+h/2,0,.454,h,.438);
    for(const t of sides) {
      item.box(m.bronze,t*.133,.32+h/2,0,.032,h+.015,.45);
      item.box(m.nickel,t*.078,.342+h,0,.014,.053,.028);
    }
    item.box(m.ebon,0,.371+h,0,.182,.029,.034);
  }
}

export function reception(k: Lobby) {
  const { m,frame }=k;
  const screen=frame(11.227,12.411,PI/2);
  screen.box(m.rosewood,0,2.109,0,12.841,4.217,.384);
  screen.box(m.brass,0,4.221,0,12.912,.104,.424);
  screen.box(m.rosewood,0,4.372,.781,12.84,.22,2.09);
  screen.box(m.amber,0,4.25,1.612,12.79,.05,.098);
  for (let i=-22;i<=22;i++) {
    const x=.276*i;
    screen.box(i%4 ? m.burl : m.brass,x,2.11,.22,.045,4.22,.067);
  }
  for(const side of sides) {
    const x=side*2.821;
    desk(k,screen.offset(x,2.471));
    screen.box(m.limestone,x,2.047,.274,4.646,3.851,.088);
    fan(k,screen.offset(x,.319),1.514,1.501);
  }
  for (const d of [5.514,19.824,31.152]) planter(k,frame(9.861,d),1.25);
  lifts(k);
  luggage(k);
  // A short concierge station at the turn from the covered drive.
  const concierge=frame(7.037,-13.479,PI);
  concierge.box(m.rosewood,0,.509,0,3.429,1.018,1.001);
  concierge.box(m.brass,0,.208,0,3.45,.033,1.026);
  concierge.box(m.ivory,0,1.044,0,3.548,.105,1.084);
  fan(k,concierge.offset(0,.506),.31,.481);
  lamp(k,concierge.offset(-1.378,-.071),1.096);
  blossoms(k,concierge.offset(1.249,.074),1.096,1.241);
  for(const [x,d] of [[2.528,-11.045],[9.25,-1.06],[2.357,1.406],[10.093,30.432]]) {
    planter(k,frame(x,d),.92);
  }
}

function teaBar(k: Lobby, font: Font) {
  const { m, frame }=k;
  const back=frame(-.364,19.35,PI/2);
  const counter=back.offset(0,2.199);
  k.contact(counter,10.234,1.036);
  counter.box(m.rosewood,0,.515,0,10.263,1.031,1.001);
  counter.box(m.ivory,0,.596,.534,10.412,.853,.132);
  counter.box(m.brass,0,.157,.535,10.48,.062,.182);
  counter.box(m.amber,0,.996,.571,10.456,.042,.129);
  counter.box(m.limestone,0,1.08,.031,10.67,.14,1.37);
  counter.box(m.brass,0,1.106,.719,10.65,.026,.016);
  for(let i=-6;i<=6;i++) {
    const x=i*.764;
    counter.box(m.brass,x,.58,.609,.017,.777,.022);
    if(i%2===0) teaPot(k,counter.offset(x,.076),1.15,i%4===0);
  }
  // Natural wood shelves and individual porcelain vessels in front of
  // the second mosaic are visible from the tea seating and garden door.
  back.box(m.rosewood,0,.505,.34,12.379,1.01,.531);
  back.box(m.ivory,0,1.032,.363,12.451,.091,.611);
  for(const s of sides) {
    const bay=back.offset(s*4.636,.135);
    for(const x of [-1.382,1.382]) bay.box(m.brass,x,2.083,0,.044,2.086,.051);
    for(const h of [1.66,2.338,3.024]) {
      bay.box(m.rosewood,0,h,0,2.92,.061,.339);
      bay.box(m.amber,0,h-.033,.142,2.801,.019,.024);
      for(let i=-3;i<=3;i++) {
        const x=.384*i;
        if(i===0 || i===2) teaPot(k,bay.offset(x,.021),h+.031,i===0);
        else {
          bay.disc(i%2 ? m.chalk : m.mint,x,h+.133,.051,.077,.204,.078,9);
          bay.disc(m.brass,x,h+.241,.051,.085,.019,.071,9);
        }
      }
    }
    blossoms(k,counter.offset(4.693*s,.371),1.15,1.49);
    lamp(k,counter.offset(3.849*s,.261),1.15);
  }
  const label='RIVIERA LOUNGE';
  if ([...label].every(c=>font.data.glyphs[c])) {
    wordmark(k.g,back.p,font,label,[0,4.783,.112],4.194,.284,m.brass,{depth:.036,weight:0,spacing:.096,curveSegments:2});
  }
}

export function riviera(k: Lobby, font: Font) {
  teaBar(k,font);
  for(const [x,d,yaw,style] of [
    [-8.382,7.264,0,3], [-8.709,15.57,-1.382,1], [-8.73,29.62,1.537,2],
    [-8.15,37.32,.082,4], [-4.617,45.491,PI,0], [2.688,44.31,1.571,5],
    [-3.284,8.719,-PI/2,6],
  ]) settee(k,k.frame(x,d,yaw),style);
  for (const [x,d] of [[-10.665,3.126],[-11.26,12.093],[-12.278,20.184],[-12.054,26.324],
    [-10.487,33.53],[-8.176,47.452],[-1.986,12.091],[-1.834,27.413],[5.97,47.75]]) {
    planter(k,k.frame(x,d),1.257);
  }
  for(const [x,d] of [[-10.43,10.659],[-10.834,33.033],[-6.01,41.522],[5.416,41.501]])
    lamp(k,k.frame(x,d),.01,true);
}
