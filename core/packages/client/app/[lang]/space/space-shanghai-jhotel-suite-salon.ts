import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { carpet, magnolias, patch, tablet, trim } from './space-shanghai-jhotel-suite-detail';

function sectional(k: Studio) {
  const { m, place, box } = k;
  const { cushion } = furniture(k);
  // Continuous corner seat with two long bolsters and a sloped, bound back.
  function bank(length: number, end: boolean) {
    const h = length/2;
    trim(k, m.walnut, 0, .072, -.004, length-.11, .143, .681);
    box(m.boucle, 0, .212, 0, length-.005, .144, .888, .066);
    box(m.boucle, 0, .354, .069, length-.009, .199, .768, .084);
    // Carry the return backrest over the long seat to meet the other
    // bolster. Their two upholstery layers stop at different depths.
    const back = end ? 0 : .676, front = end ? 0 : .592;
    box(m.boucle, -back/2, .57, -.341, length+back-.001, .625, .221, .069, -.081);
    box(m.boucle, -front/2, .671, -.218, length+front-.039, .421, .162, .073, -.124);
    trim(k, m.linen, -front/2, .865, -.221, length+front-.066, .008, .014);
    const side = end ? -1 : 1;
    box(m.boucle, (h-.089)*side, .525, .081, .177, .634, .728, .078, .033);
    cushion(m.linen, side*(h-.351), .668, .055, .444, .488, .166, -.326, -.236*side, 15, m.silk);
    cushion(m.boucle, side*(h-.666), .651, -.021, .459, .456, .171, -.192, .076*side, 14);
  }
  place(3.654,.014,7.198,pi,() => bank(2.741,true));
  place(2.739,.014,6.023,-pi/2,() => bank(1.451,false));
  place(2.844,.014,7.046,-2.372,() => {
    cushion(m.grey, 0, .68, .027, .542, .525, .203, -.237, -.156, 15, m.linen);
    // Embroidered sprays on the corner cushion.
    for (let i=0; i<5; ++i) {
      const r = .041+i*.027;
      patch(k, i%2 ? m.bronze : m.linen, 32, 1, (u,v) => {
        const a = 5.7*u+.43;
        const radius = (r + .0048*v) * (1+.132*Math.cos(5*a));
        const y = radius*Math.sin(a);
        return [radius*Math.cos(a), .68+y, .136-.236*y-.012*r];
      });
    }
  });
}

function crystalCase(k: Studio) {
  const { m, place } = k;
  const f = furniture(k);
  place(3.284, 0, 4.249, 0, () => {
    // Transparent edges, an etched backing and polished fittings. The
    // central span stays clear of shelving behind the TV.
    trim(k, m.smoke, 0, .086, 0, 2.518, .161, .375);
    trim(k, m.silver, 0, .172, 0, 2.548, .023, .395);
    trim(k, m.aqua, 0, 1.148, -.178, 2.522, 1.921, .02);
    trim(k, m.smoke, 0, 1.101, .014, 1.253, .733, .055);
    trim(k, m.smoke, 0, 1.105, .046, 1.228, .694, .011);
    trim(k, m.silver, 0, .746, .055, .052, .005, .008);
    trim(k, m.smoke, 0, .708, 0, .566, .054, .116);
    for (const x of [-1.253, -.682, .682, 1.253]) {
      place(x, 0, 0, pi/2, () => k.pane(0, 1.142, 0, .371, 1.916));
      trim(k, m.aqua, x, 1.145, .185, .012, 1.922, .015);
      trim(k, m.silver, x, 1.145, -.17, .015, 1.932, .022);
    }
    for (const y of [.194, .685, 1.485, 1.79, 2.105]) {
      k.pane(0,y,0,2.525,.379,true);
      trim(k, m.aqua, 0, y, .191, 2.527, .012, .014);
      for (const x of [-1.248, -.682, .682, 1.248])
        trim(k, m.silver, x, y, .157, .036, .023, .05);
    }
    for (const s of both) {
      k.pane(.973*s,1.064,0,.564,.369,true);
      trim(k, m.aqua, .973*s,1.064,.19,.566,.012,.013);
    }
    f.books(-.268,.195,.023,3);
    f.books(.945,.687,.023,5);
    f.books(-.951,1.066,.009,2);
    k.turn(m.satin,.398,.196,.004,[[.082,0],[.106,.044],[.091,.221],[.042,.284],[.041,.346],[.029,.346]],1,15);
    k.ring(m.gold,.398,.499,.004,.044,.006,.044,false,16);
    for (const s of both) {
      const x = -.968 + .091*s, h = s===1 ? .427 : .319;
      k.turn(s>0 ? m.ochre : m.aqua, x,.194,.008,[[.064,0],[.077,.034],[.066,.119],
        [.031,.56*h],[.023,h],[.014,h]],1,16);
    }
    k.turn(m.crystal,-.971,.688,.006,[[.067,0],[.092,.093],[.05,.229],[.055,.28],[.041,.281]],1,12);
    k.disc(m.smoke,.963,1.082,.006,.091,.029);
    k.rod(m.silver,[.963,1.091,.006],[.963,1.239,.006],.012);
    k.disc(m.aqua,.956,1.277,.002,.056,.091);
    k.ring(m.gold,.969,1.294,.012,.145,.006,.145,true,23);
    k.ring(m.silver,.969,1.294,.007,.101,.007,.101,true,22);
    k.turn(m.aqua,.018,1.798,.009,[[.051,0],[.103,.006],[.208,.078],[.216,.108],
      [.195,.117],[.156,.084],[.011,.019]],.615,22);
    k.ball(m.ochre,-.031,1.887,.023,.038,.027,.032,7);
    for (const [x,h] of [[-.946,1.486],[.948,1.487],[-.937,1.791],[.963,1.796]]) {
      k.turn(x<0 ? m.silk : m.crystal,x,h,0,[[.062,0],[.107,.057],[.116,.122],[.085,.17],
        [.042,.183],[.041,.217],[.031,.217]],1,15);
    }
  });
}

function welcomeTable(k: Studio) {
  const { m, place, disc } = k;
  const f = furniture(k);
  place(3.942, .014, 5.875, 0, () => {
    disc(m.walnut, 0,.026,0,.341,.049,.341,.971,32);
    disc(m.shale,0,.198,0,.263,.342,.263,.851,32);
    disc(m.silver,0,.373,0,.531,.031,.531,1.078,40);
    disc(m.satin,0,.396,0,.567,.024,.567,1,40);
    k.ring(m.silver,0,.401,0,.573,.013,.573,false,40);
    f.fruit(.001,.409,-.046);
    f.bottle(-.231,.409,.057,.314,m.cabernet,m.silk);
    f.wineGlass(-.327,.409,-.115);
    f.wineGlass(-.165,.409,-.219,true);
    place(.229,.409,-.204,.205,() => {
      trim(k,m.silk,0,.008,0,.172,.015,.239);
      for (let i=0; i<3; ++i) trim(k, m.silver, .039*i-.039,.021,0,.014,.008,.163);
      trim(k,m.silver,.04,.021,-.076,.032,.008,.046);
      for (const s of both) trim(k,m.gold,.039*s,.026,.035,.012,.002,.041);
    });
    k.box(m.smoke, .282,.429,.106,.051,.036,.176,.012);
    for (let i=0; i<6; ++i) trim(k,m.silver,.282,.449,.049+.024*i,.03,.005,.009);
  });
  place(5.263,.014,5.722,1.256,() => {
    f.armchair(0,0,0,m.boucle,1.084,m.grey);
    k.strip(m.silver,20,(t,high) => {
      const a = 3.677*(t-.5);
      return [.494*Math.sin(a), .592+.167*Math.sin(pi*t)+(high?.009:0), -.494*Math.cos(a)];
    });
  });
  place(4.954,.014,4.932,0,() => {
    f.pedestal(0,0,.26,.584,m.glass,m.smoke);
    magnolias(k,0,.586,0,.307);
  });
  place(5.408,.014,7.158,0,() => {
    f.pedestal(0,0,.295,.585,m.shale,m.silver);
    for (let i=0; i<8; ++i) k.ball(m.crystal,0,.625+i*.049,0,.078-i*.003,.031,.078-i*.003,9);
    disc(m.gold,0,.823,0,.009,.463);
    k.turn(m.glow,0,.989,0,[[.233,.002],[.236,.015],[.183,.268],[.177,.269],[.221,.026]],1,24);
    disc(m.wick,0,1.01,0,.166,.009,.166,1,20);
    disc(m.smoke,0,1.261,0,.023,.022);
  });
}

export function salon(k: Studio) {
  carpet(k, 3.826, 6.135, 3.921, 3.111);
  sectional(k);
  crystalCase(k);
  welcomeTable(k);
}

export function writingNook(k: Studio) {
  const { m, place, box } = k;
  // Match the last pressure plate and leave a walkable strip behind the
  // pulled-out chair. The narrow jade rim catches light at the desk edge.
  place(.871, 0, 8.294, -pi/2-.157, () => {
    trim(k, m.linen, 0,.704,0,2.338,.087,.576);
    trim(k, m.aqua, 0,.751,0,2.362,.011,.593);
    k.pane(0,.758,0,2.363,.594,true);
    for (const s of both) {
      for (const j of both) trim(k, m.silver,1.117*s,.336,.254*j,.028,.666,.032);
      trim(k, m.silver, 1.117*s,.019,0,.034,.037,.537);
      trim(k, m.silver, .914*s,.604,0,.43,.114,.558);
      trim(k, m.washed, .914*s,.606,.286,.417,.099,.025);
      trim(k, m.smoke, .914*s,.616,.302,.149,.01,.009);
    }
    trim(k, m.walnut, 0,.761,.044,.646,.005,.399);
    trim(k, m.silk, -.024,.767,.058,.218,.006,.299);
    k.rod(m.smoke,[.10,.772,-.004],[.148,.772,.157],.01);
    k.rod(m.gold,[.128,.773,.093],[.132,.773,.108],.012);
    tablet(k,.664,.758,-.102,.121);
    const f = furniture(k);
    f.teaCup(.408,.762,.085);
    guestService(k).water(.948,.758,-.067,.223);
    k.disc(m.silver,-.943,.778,-.113,.104,.037);
    k.tube(m.silver,[[-.943,.79,-.113],[-1.02,1.056,-.114],[-.935,1.273,-.112],
      [-.73,1.378,-.112],[-.471,1.409,-.112]],.012,16);
    box(m.silver,-.373,1.403,-.112,.267,.043,.064,.02);
    trim(k,m.glow,-.375,1.381,-.112,.219,.009,.043);
    // Brushed nickel chair with a curved back shell and upholstered roll.
    place(.029,0,.662,pi-.137,() => {
      for (const s of both) for (const j of both) {
        k.rod(m.silver,[.246*s,.006,.253*j],[.221*s,.452,.187*j],.022);
        k.rod(m.smoke,[.246*s,.003,.253*j],[.245*s,.026,.25*j],.025);
      }
      box(m.boucle,0,.446,0,.564,.122,.529,.06);
      k.rod(m.silver,[-.256,.393,.176],[.256,.393,.176],.019);
      for (const s of both) k.rod(m.silver,[s*.218,.393,-.201],[s*.22,.807,-.24],.019);
      const wrap = new THREE.CylinderGeometry(.359,.323,.348,19,1,true,-1.14,2.28);
      k.add(m.boucle,wrap.rotateY(pi),0,.711,.042);
      k.strip(m.grey,19,(u,up) => {
        const a = 2.28*(u-.5), r = up?.318:.294;
        return [r*Math.sin(a),up?.883:.544,.04-r*Math.cos(a)];
      });
      for (const y of [.541,.885]) k.strip(m.silver,19,(u,outer) => {
        const a = 2.28*(u-.5), r = y>.6 ? (outer?.36:.316) : (outer?.326:.291);
        return [r*Math.sin(a),y,.04-r*Math.cos(a)];
      });
    });
  });
}
