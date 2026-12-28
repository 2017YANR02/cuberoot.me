import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import { guestService } from './space-bund-regent-interiors-service';
import { furniture } from './space-bund-regent-interiors-furniture';
import { artwork, hotelTV, plain, roundChair, sheet, taskLamp } from './space-shanghai-swfc-suite-detail';

// The slipcover touches the floor in small waves. A single loft sweeps from
// the weighted hem up over the sloping arm and down to the inside of the seat.
function salonChair(k: Studio) {
  const { m, strip, tube } = k;
  const edge = (t: number, i: number): [number, number, number] => {
    const a = pi * (1.34 * t + .33), b = .5 - .5 * Math.cos(2*pi*t);
    const hem = .4 + .012*Math.sin(62*t) + .005*Math.sin(29*t);
    const h = .581 + .288*b + .051*Math.cos(6*pi*t)*(1-b);
    const r = [hem,.394,.383,.392,.363,.307,.277,.263][i];
    const y = [.017+.006*Math.cos(45*t),.106,.437,h-.047,h,h-.007,h-.034,.392][i];
    return [Math.sin(a)*r,y,Math.cos(a)*r];
  };
  for (let i=0; i<7; ++i) strip(m.grey,24,(t,high)=>edge(t,i+Number(high)));
  for (const t of [0,1]) strip(m.grey,3,(u,high) => {
    const i = Math.round(3*u);
    return edge(t, high===!!t ? i : 7-i);
  });
  const { cushion } = furniture(k);
  cushion(m.grey,0,.237,.04,.737,.439,.708,0,0,16);
  cushion(m.grey,0,.439,.072,.669,.137,.615,.051,0,16);
  tube(m.walnut,samples(20,t=>edge(t,4)),.0032,24);
}

function sofa(k: Studio) {
  const { m, place, box } = k;
  const { cushion } = furniture(k);
  box(m.wenge,0,.082,0,2.189,.164,.855,.031);
  box(m.linen,0,.199,0,2.314,.267,.915,.053);
  box(m.linen,0,.433,-.366,2.325,.763,.216,.058,-.046);
  for (const s of both) {
    box(m.linen,1.081*s,.372,.039,.184,.671,.852,.044);
    cushion(m.linen,.499*s,.373,.068,1.019,.218,.73,.012,0,18);
    place(.711*s,.683,-.131,-.211*s,()=>cushion(m.linen,0,0,0,.582,.552,.193,-.26,.096*s,16,m.grey));
  }
  place(-.025,.695,-.122,.047,()=>cushion(m.wenge,0,0,0,.591,.556,.166,-.224,-.106,18,m.smoke));
}

function coffeeTable(k: Studio) {
  const { m, place, turn, disc } = k;
  const { teaBowl, teaPot } = guestService(k);
  plain(k,m.wenge,0,.435,0,1.677,.067,.841);
  plain(k,m.piano,0,.4775,0,1.671,.019,.835);
  for (const s of both) for (const t of both) {
    const x=s*.784,z=t*.373;
    turn(m.wenge,x,0,z,[[.027,.01],[.044,.044],[.025,.08],[.028,.395],[.042,.415]],1,9);
    disc(m.bronze,x,.009,z,.026,.018,.026,1,9);
  }
  teaPot(-.467,.487,.021,-.176);
  teaBowl(-.272,.487,.112);
  teaBowl(-.303,.487,-.113);
  furniture(k).blooms(.021,.487,-.034,.122,18);
  // Catalogue, cloth spine and thin covers. The top volume is vermilion.
  for (let i=0; i<3; ++i) place(.469,.487+.04*i,.003,.051*Math.sin(i*4),()=> {
    const mat=[m.aqua,m.grey,m.cabernet][i];
    plain(k,m.silk,0,.0195,0,.365,.033,.262);
    plain(k,mat,-.184,.02,0,.013,.039,.272);
    for (const v of [.002,.038]) plain(k,mat,0,v,0,.382,.004,.275);
    plain(k,m.bronze,.033,.0407,-.041,.185,.0014,.008);
  });
}

function sideboard(k: Studio) {
  const { m, box, disc, add, place } = k;
  add(m.washed,new THREE.BoxGeometry(2.557,3.1,.055,9,12,1),.627,1.55,.036);
  plain(k,m.wenge,0,.064,.291,3.818,.127,.48);
  plain(k,m.walnut,-.134,.322,.306,3.512,.41,.537);
  for (const s of both) {
    const p = -1.246 + .361*s;
    plain(k,m.walnut,p,1.565,.077,.711,3.067,.103);
    for (const i of both) plain(k,m.walnut,p+.341*i,1.553,.307,.026,3.085,.379);
    plain(k,m.walnut,p,1.491,.331,.671,.028,.37);
    for (const [y,h] of [[.56,1.008],[2.235,1.464],[3.038,.133]]) {
      plain(k,m.wenge,p,y,.503,.692,h,.052);
      plain(k,m.walnut,p,y,.538,.677,h-.021,.021);
    }
    plain(k,m.bronze,p,1.073,.453,.702,.014,.206);
    plain(k,m.glow,p,1.476,.431,.637,.017,.032);
    k.turn(m.satin,p,1.08,.396,[[.063,0],[.086,.012],[.099,.08],[.066,.149],[.035,.195],[.024,.173]],1,14);
  }
  for (const y of [.24,.471])
    box(m.walnut,.036,y,.562,1.304,.218,.062,.012);
  plain(k,m.bronze,.036,.407,.597,.653,.012,.012);
  plain(k,m.wenge,.036,.611,.32,1.311,.057,.563);
  hotelTV(k,.036,.6395,.339,0);
  plain(k,m.wenge,1.258,.389,.319,1.181,.315,.556);
  place(1.334,1.555,.074,0,() => artwork(k,.599,1.221,'seal'));
  // Paper lantern, small loudspeakers and tilted two-colour CD head unit.
  disc(m.wenge,1.702,.65,.385,.094,.21,.094,1,14);
  disc(m.glow,1.702,.872,.385,.095,.232,.095,1,16);
  for (const h of [.76,.99]) disc(m.bronze,1.702,h,.385,.099,.011,.099,1,16);
  disc(m.silver,1.194,.559,.333,.134,.012,.067,1,16);
  disc(m.silver,1.194,.625,.333,.008,.136);
  add(m.silver,new THREE.CylinderGeometry(.176,.171,.028,24).scale(1,1,.681).rotateX(.851),
    1.194,.739,.333);
  add(m.piano,new THREE.CylinderGeometry(.094,.096,.008,18).scale(1,1,.719).rotateX(.851),
    1.194,.79,.316);
  for (const [x,floor] of [[.816,.5465],[-.583,.6395]]) {
    disc(m.silver,x,floor+.006,.486,.063,.012,.05,1,12);
    disc(m.silver,x,floor+.089,.486,.008,.163);
    box(m.piano,x,floor+.173,.486,.119,.161,.101,.029);
    add(m.smoke,new THREE.CylinderGeometry(.031,.031,.004,12).rotateX(pi/2),x,floor+.158,.537);
    disc(m.silver,x,floor+.263,.486,.029,.023);
  }
}

function daybed(k: Studio) {
  const { m, place, box, rod, disc, turn } = k;
  const { cushion } = furniture(k);
  plain(k,m.wenge,10.787,.144,.973,2.002,.288,.814);
  box(m.washed,10.787,.342,.973,2.047,.145,.846,.061);
  // Buttons indent the upholstery and pull the seams into shallow diamonds.
  sheet(k,m.washed,52,22,(u,v) => {
    const ax = 9*u+.5, ay = 4*v+.5, x=ax+.5*Math.floor(ay+.5);
    const r = (x-Math.round(x))**2 + (ay-Math.round(ay))**2;
    const cover = Math.min(1,12*u,12*(1-u),7*v,7*(1-v));
    return [9.786+u*2.002,.403+cover*(.065-.052*Math.exp(-15*r)),.571+.792*v];
  });
  for (let j=0;j<4;j++) for(let i=0;i<8;i++) {
    const u=(i+1-(j%2)*.5)/9;
    disc(m.grey,9.786+u*2.002,.42,.571+.792*(j+.5)/4,.009,.021,.009,1,7);
  }
  place(11.614,.759,.973,pi/2,() => {
    for (const s of both)
      cushion(m.washed, .168*s, .002*s, .052*s, .499,.643,.196,-.297,.074*s,14);
  });
  place(11.454,0,1.996,pi*.381,()=>roundChair(k));
  place(10.67,0,1.947,0,() => {
    turn(m.wenge,0,0,0,[[.257,.004],[.265,.033],[.224,.062],[.055,.104],[.03,.164],
      [.03,.529],[.126,.584],[.313,.606],[.422,.617],[.422,.651],[.339,.658]],1,22);
    disc(m.piano,0,.657,0,.403,.012,.403,1,28);
    turn(m.piano,.131,.663,-.131,[[.062,0],[.052,.034],[.116,.058],[.127,.112],[.119,.112],[.094,.063]],1,16);
    for(let i=0;i<6;i++) {
      const a=pi*.4*i, x=.131+.067*Math.cos(a),z=-.131+.067*Math.sin(a);
      const y=i===5?.814:.773;
      k.ball(i%3===0?m.ochre:m.cabernet,x,y,z,.043,.046,.043,9);
      rod(m.wenge,[x,y+.036,z],[x+.007,y+.063,z],.004);
      k.ball(m.leaf,x+.012,y+.051,z,.016,.006,.007,6,.07,.3);
    }
    plain(k,m.washed,-.118,.669,.154,.309,.012,.155);
    const { teaBowl } = guestService(k);
    for (const s of both) {
      const x = -.118+.071*s;
      disc(m.satin,x,.681,.154,.059,.012,.059,1.13,13);
      teaBowl(x,.687,.154);
    }
  });
  plain(k,m.bronze,11.823,1.465,1.334,.111,.035,.127);
  for(const i of both)
    disc(m.glow,11.783,1.464+.104*i,1.334,.048,.167);
}

// The long salon table is seen in the return view behind the sofa.
function salonDesk(k: Studio) {
  const { m, place, box, rod } = k;
  place(10.657,0,5.183,pi/2,() => {
    plain(k,m.wenge,0,.711,0,2.947,.087,.79);
    plain(k,m.piano,0,.761,0,2.953,.013,.795);
    for(const i of both) for(const j of both) {
      plain(k,m.wenge,i*1.407,.364,.322*j,.071,.693,.071);
      plain(k,m.bronze,i*1.407,.017,.322*j,.072,.034,.072);
    }
    taskLamp(k,1.089,.7675,.171,-1);
    place(0,.1675,-.396,0,() => guestService(k).nightstand(.297));
    furniture(k).books(-.967,.7675,-.061,2);
    plain(k,m.walnut,-.259,.776,0,.546,.017,.385);
    plain(k,m.silk,-.259,.786,-.006,.274,.003,.187);
    rod(m.bronze,[-.417,.793,-.09],[-.447,.793,.061],.01);
    for (const s of both) place(.67*s,0,-.784,.101*s,() => {
      for (const i of both) for(const j of both)
        rod(m.wenge,[i*.234,0,j*.211],[i*.193,.418,j*.171],.032,.032,false);
      box(m.grey,0,.431,0,.523,.123,.486,.057);
      box(m.grey,0,.628,-.208,.522,.467,.089,.04,-.149);
    });
  });
  place(11.868,1.928,5.668,pi/2,() => artwork(k,1.716,1.486,'river'));
}

export function suiteSalon(k: Studio) {
  k.place(6.104,0,2.443,-pi/2,() => sideboard(k));
  k.place(8.423,0,3.882,pi,() => sofa(k));
  for (const s of both)
    k.place(8.43+.661*s,0,1.416+.055*s,.455*s,() => salonChair(k));
  k.place(8.384,0,2.647,0,() => coffeeTable(k));
  k.place(9.844,0,2.925,1.263,() => roundChair(k));
  daybed(k);
  salonDesk(k);
}
