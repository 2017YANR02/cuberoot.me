import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { detail, fabric } from './space-shanghai-river-wing-room-detail';
import { riverWingRoomBay } from './space-shanghai-river-wing-room-window';

function riverWindow(k: Studio) {
  const { m, box, pane, disc, place } = k;
  const { bar, frame } = detail(k);
  const { width, height, midY, floor } = riverWingRoomBay;
  // Both existing nickel mullions, their stone sill and upper cross-member
  // remain part of the original building. Line the return up to those parts.
  pane(0, midY-floor, 0, width, height);
  for (const s of both) {
    box(m.washed, s*1.234, 1.52, .576, .047, 1.724, 1.132);
    box(m.linen, s*1.678, 1.46, 1.076, .865, 2.92, .086);
    bar(m.plaster, s*1.679, .076, 1.133, .855, .152, .039);
    // A slim, recessed track at the head, plus the exposed jamb paint.
    bar(m.gold, s*1.207, 1.52, .056, .018, 1.682, .018);
    bar(m.satin, s*1.216, 1.52, .033, .031, 1.692, .045);
  }
  box(m.plaster, 0, 2.378, .569, 2.449, .117, 1.114);
  box(m.linen, 0, 2.657, 1.076, 2.50, .531, .086);
  box(m.washed, 0, .323, 1.076, 2.512, .646, .086);
  box(m.shell, 0, .674, .588, 2.462, .087, 1.139);
  bar(m.gold, 0, .686, 1.157, 2.465, .009, .006);
  bar(m.plaster, 0, .076, 1.133, 2.504, .152, .039);
  bar(m.satin, 0, .157, 1.133, 4.21, .013, .049);
  frame(m.plaster, 0, 1.522, 1.132, 2.567, 1.725, .057, .037);
  frame(m.gold, 0, 1.522, 1.154, 2.544, 1.702, .009, .011);
  for (const s of both) place(s*1.25, 2.343, 1.156, 0, () => {
    k.add(m.gold, new THREE.TorusGeometry(.027,.005,5,12));
    k.ball(m.satin,0,0,.006,.019,.019,.007,7);
  });
  for (const z of [1.195, 1.32]) bar(m.bronze, 0, 2.504, z, 3.504, .026, .022);
  // Two tracks. The thin folds stop short of the old window frames and
  // the heavier curtains open up slightly at their weighted hems.
  for (const s of both) for (const sheer of [true, false]) {
    const x0 = sheer ? .947 : 1.036, w = sheer ? .442 : .665;
    const z0 = sheer ? 1.194 : 1.318;
    const n = sheer ? 7 : 9;
    const cut = (u: number, v: number): [number, number, number] => {
      const t = s < 0 ? 1-u : u;
      const phase = 2*pi*(t*n + .068*Math.sin(v*6.2+3*t));
      const drift = .037*v*v*(t-.66)+.017*Math.sin(v*5.9+t*3) + .012*Math.sin(phase);
      return [s*(x0+w*t+drift),2.503-v*(2.478+.009*Math.sin(phase+.3)),
        z0 + (sheer?.022:.052)*Math.cos(phase)+.007*Math.cos(phase*2)+.015*v*v];
    };
    fabric(k, sheer ? m.silk : m.grey, n*6, 10, cut);
    if (!sheer) {
      for (const line of [.033,.935,.949]) fabric(k, m.washed, n*6, 1,(u,v)=>{
        const [x,y,z] = cut(u,line+v*.0038);return [x,y,z+.004];
      });
    }
  }
  box(m.plaster, 0, 2.722, 1.281, 4.22, .396, .37);
  for (const [y,d,h] of [[2.508,.056,.031],[2.543,.078,.028],[2.598,.032,.071]]) {
    bar(m.satin,0,y,1.477,4.223,h,d);
  }
  for(const s of both) disc(m.bronze, s*1.705, 2.49, 1.32, .012, .037, .012, 1, 8);
}

export function roomShell(k: Studio) {
  const { box, m, place } = k;
  const { bar, down, print } = detail(k);
  // Finished carpet, marble and threshold are the collision surfaces. Their
  // tops are coplanar, with the transition seam under the pocket-door rail.
  k.add(m.pearl, new THREE.BoxGeometry(4.23, .108, 5.804, 18, 1, 25), 0, -.054, 3.996);
  k.add(m.shell, new THREE.BoxGeometry(4.229, .114, 3.392, 18, 1, 15), 0, -.057, 8.594);
  bar(m.bronze,-.938,.002,6.9,2.33,.005,.021);
  k.add(m.plaster, new THREE.BoxGeometry(4.234, .092, 5.818, 16, 1, 22), 0, 2.966, 3.998);
  k.add(m.plaster, new THREE.BoxGeometry(4.25, .09, 3.444, 16, 1, 13), 0, 2.505, 8.586);
  for (const s of both) {
    k.add(m.linen, new THREE.BoxGeometry(.082, 2.92, 5.807, 1, 13, 25), s*2.151, 1.46, 4.005);
    bar(m.plaster, s*2.096, .07, 4.012,.036,.14,5.78);
    bar(m.satin, s*2.093, .145, 4.012,.049,.012,5.78);
    for(const [w,y,h] of [[.062,2.655,.026],[.078,2.734,.144],[.093,2.823,.035],
       [.153,2.858,.038],[.212,2.893,.037],[.255,2.914,.015]]) {
      bar(m.plaster,s*(2.11-w/2),y,4.096,w,h,5.493);
    }
    bar(m.washed,s*2.064,2.705,4.127,.022,.009,5.326);
  }
  // Lower beam at the wardrobe. Leave the actual route open below it.
  box(m.plaster, 0, 2.692, 6.765, 4.238,.464,.377);
  bar(m.satin,0,2.48,6.559,4.209,.041,.076);
  bar(m.plaster,0,2.527,6.56,4.209,.052,.039);
  for (let i=0;i<7;++i) bar(m.smoke,-1.033,2.567+i*.018,6.57,1.213,.008,.018);
  for (const s of both) bar(m.washed,-1.033,2.62+s*.067,6.554,1.25,.015,.042);
  place(2.105,1.675,2.18,pi/2,()=>print(.834,.681,m.tea,true));
  place(-2.105,1.72,4.79,-pi/2,()=>print(1.09,.55,m.walnut));
  riverWindow(k);
  down(-.97,6.253,2.92,.048);
  down(1.42,6.253,2.92,.048);
}

function robe(k: Studio) {
  const { m, tube, rod } = k;
  // The two sleeves are draped tubes. Folded lapels cross over the tied belt.
  k.turn(m.silk,0,.1,0,[[.203,0],[.198,.049],[.164,.539],[.146,.643],[.199,.988],[.156,1.071],[.073,1.104]],.53,17);
  for(const s of both) {
    tube(m.silk,[[s*.135,1.134,0],[s*.204,1.048,-.006],[s*.225,.826,.034],[s*.205,.642,.114]],.065,9);
    tube(m.washed,[[s*.061,1.208,.01],[s*.078,1.114,.086],[-s*.012,.891,.105],[-s*.104,.71,.056]],.022,9);
    rod(m.satin,[s*.075,.723,.07],[s*.128,.429,.145],.029,.018,false);
  }
  k.disc(m.silk,0,.712,0,.176,.064,.092,1,17);
  k.ball(m.washed,0,.713,.106,.068,.041,.033,9);
  tube(m.silver,[[0,1.198,0],[0,1.287,0],[0,1.318,-.022],[0,1.289,-.053]],.006,7);
}

export function entrance(k: Studio) {
  const { m, box, place, rod, disc } = k;
  const { bar, frame, switchPlate, down } = detail(k);
  const wall = -.312;
  // Bathroom perimeter and the sliding door's clear 0.96 m opening.
  box(m.shell, .884,1.23,6.927,2.493,2.46,.094);
  box(m.linen,.879,1.23,6.858,2.482,2.46,.054);
  bar(m.plaster,.877,.075,6.814,2.46,.15,.047);
  box(m.shell, 2.153,1.23,8.612,.086,2.46,3.392);
  box(m.shell,.906,1.23,10.326,2.524,2.46,.092);
  for(const [z0,z1] of [[6.876,8.142],[9.181,10.338]]) {
    box(m.shell,wall,1.23,(z0+z1)/2,.117,2.46,z1-z0);
    bar(m.washed,wall-.072,1.229,(z0+z1)/2,.034,2.458,z1-z0-.008);
    bar(m.plaster,wall-.096,.068,(z0+z1)/2,.024,.136,z1-z0-.013);
  }
  box(m.plaster,wall,2.315,8.657,.158,.31,1.044);
  for(const s of both) {
    bar(m.plaster,wall,1.09,8.662+s*.524,.198,2.18,.083);
    bar(m.gold,wall-.103,1.074,8.662+s*.528,.009,2.148,.012);
  }
  bar(m.washed,wall,2.168,8.662,.212,.053,1.12);
  bar(m.bronze,wall,.002,8.662,.125,.005,.967);
  // A slim leading edge and recessed pull stay visible inside the pocket.
  bar(m.linen,wall,1.069,8.212,.046,2.135,.064);
  bar(m.bronze,wall-.026,1.012,8.211,.013,.126,.024);
  place(-.405,1.229,7.89,pi/2,()=>switchPlate(0,0,0,3,true));
  // Entry door, sight port, routed panel moulding, lever and safety latch.
  box(m.washed,-1.289,1.23,10.337,1.852,2.46,.102);
  place(-.992,0,10.265,pi,()=>{
    bar(m.walnut,0,1.09,0,1.065,2.182,.049);
    frame(m.wenge,0,1.104,.032,1.117,2.26,.06,.076);
    for(const [h,y] of [[.702,.465],[1.07,1.457]]) {
      frame(m.ochre,0,y,.028,.827,h,.013,.013);
      frame(m.wenge,0,y,.03,.786,h-.044,.026,.025);
    }
    bar(m.gold,.387,1.013,.061,.094,.281,.027);
    rod(m.gold,[.387,1.014,.063],[.387,1.014,.119],.032);
    rod(m.gold,[.387,1.014,.119],[.234,1.014,.119],.026);
    rod(m.bronze,[0,1.483,.023],[0,1.483,.052],.034);
    rod(m.piano,[0,1.483,.052],[0,1.483,.056],.017);
    bar(m.bronze,.449,1.536,.054,.164,.025,.043);
    bar(m.gold,.487,1.531,.083,.041,.096,.028);
    bar(m.silver,-.303,2.035,.061,.247,.06,.073);
    rod(m.silver,[-.365,2.055,.102],[-.275,2.184,.102],.015);
  });
  // One shutter is closed. A recessed open bay carries a robe, hanging
  // rail, electronic safe and luggage shelf at the opposite side.
  box(m.washed,-2.151,1.23,8.595,.083,2.46,3.402);
  place(-2.103,0,8.618,-pi/2,()=>{
    for(const x of [-1.608,-.375,.647,1.612]) bar(m.walnut,x,1.209,.261,.035,2.42,.525);
    for(const h of [.071,2.399]) bar(m.walnut,0,h,.269,3.216,.076,.544);
    for(let i=0;i<2;++i) {
      const x=-1.304+.605*i;
      box(m.washed,x,1.211,.515,.596,2.284,.042);
      frame(m.plaster,x,1.218,.543,.501,2.095,.027,.022);
      frame(m.ochre,x,1.218,.552,.429,2.011,.007,.006);
      const u=-1.003+(i-.5)*.131;
      rod(m.gold,[u,.929,.566],[u,1.116,.566],.019);
      for(const y of [.929,1.116])rod(m.gold,[u,y,.535],[u,y,.566],.018);
    }
    bar(m.wenge,.139,1.192,.014,.989,2.301,.027);
    bar(m.walnut,.14,2.086,.265,.979,.035,.509);
    bar(m.wick,.14,2.064,.392,.767,.012,.013);
    rod(m.gold,[-.371,1.936,.262],[.65,1.936,.262],.023);
    place(.219,.632,.274,0,()=>robe(k));
    for(let i=0;i<2;++i) place(-.174-.079*i,1.727,.271,pi/2,()=>{
      rod(m.ochre,[-.189,.051,0],[.184,.051,0],.011);
      for(const s of both) rod(m.walnut,[0,.146,0],[s*.187,.051,0],.027,.017,false);
      k.tube(m.gold,[[0,.146,0],[0,.216,0],[.028,.23,0],[.041,.203,0]],.005,7);
    });
    bar(m.walnut,.137,.601,.26,.988,.033,.503);
    bar(m.walnut,.126,.144,.232,.618,.07,.368);
    box(m.smoke,.126,.345,.235,.639,.332,.382,.026);
    frame(m.piano,.126,.344,.43,.582,.299,.018,.011);
    bar(m.tea,.12,.387,.44,.116,.036,.009);
    for(let i=0;i<3;++i)for(let j=0;j<3;++j)bar(m.silver,.077+i*.042,.292+.027*j,.444,.033,.016,.011);
    k.add(m.bronze,new THREE.CylinderGeometry(.057,.062,.044,12).rotateX(pi/2),.294,.342,.459);
    bar(m.walnut,1.129,.499,.255,.929,.046,.512);
    for(let j=0;j<6;++j)bar(m.gold,.776+j*.141,.525,.255,.026,.008,.473);
    bar(m.walnut,1.129,1.11,.037,.928,1.082,.06);
    for (let i=0;i<6;i++)bar(m.ochre,.77+i*.143,1.095,.077,.031,.947,.024);
    for (const x of [.782,1.487]) bar(m.walnut,x,.3,.424,.052,.381,.058);
    box(m.walnut,1.13,2.233,.211,.92,.038,.42);
    for (const s of both) place(1.126+s*.143,.113,.257,-.152,()=>{
      box(m.silk,0,.018,0,.114,.036,.256,.018);
      box(m.duvet,0,.049,-.053,.122,.061,.118,.028);
    });
  });
  for(const z of [7.46,9.567]) down(-.99,z,2.46);
  disc(m.plaster,-.974,2.433,8.73,.077,.048);
  disc(m.smoke,-.974,2.408,8.73,.051,.008);
}
