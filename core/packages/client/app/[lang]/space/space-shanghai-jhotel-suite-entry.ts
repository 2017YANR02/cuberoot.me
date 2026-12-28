import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { guestService } from './space-bund-regent-interiors-service';
import { furniture } from './space-bund-regent-interiors-furniture';
import { magnolias, panelControls, patch, trim } from './space-shanghai-jhotel-suite-detail';

function robe(k: Studio, x: number, z: number) {
  const { m, tube, place } = k;
  place(x,0,z,-1.13,() => {
    tube(m.silver,[[0,1.789,0],[0,1.873,0],[.029,1.91,0],[.003,1.945,0],[-.035,1.934,0],[-.039,1.908,0]],.005);
    for (const s of both) k.rod(m.walnut,[0,1.825,0],[s*.213,1.759,0],.028);
    // A hanging waffle robe, pinned at the waist. Keep a narrow opening
    // along the lapels, with scalloped hems below the belt.
    patch(k,m.silk,32,12,(u,v) => {
      const a = (1-u)*pi*1.962 + .058;
      const tuck = Math.exp(-((v-.398)**2)*188);
      const r = 1 + .078*Math.sin(12*a+1.1*v)-.21*tuck;
      return [(.2+.042*v)*r*Math.sin(a),
        1.834-1.134*v-.063*Math.abs(Math.sin(a))+.009*Math.sin(14*a+v), (.065+.036*v)*r*Math.cos(a)];
    });
    for (const s of both) {
      const a = .149*s;
      tube(m.linen,[[a,1.81,.057],[.077*s,1.683,.075],[.017*s,1.521,.083],[0,1.373,.078]],.023,11);
      tube(m.silk,[[.163*s,1.749,0],[.223*s,1.667,-.004],[.235*s,1.47,.014],[.249*s,1.248,.043]],.056,12);
      tube(m.linen,[[.011*s,1.339,.086],[.021*s,1.257,.106],[.049*s,1.157,.114]],.016);
    }
    k.ring(m.linen,0,1.34,0,.201,.021,.083,false,24);
  });
}

export function dressingRoom(k: Studio) {
  const { m, place } = k;
  trim(k,m.walnut,7.852,1.427,6.017,2.421,2.849,.067);
  for (const y of [.074, 2.284, 2.608]) trim(k,m.walnut,7.862,y,5.752,2.431,.052,.526);
  trim(k,m.glow,7.857,2.253,5.537,2.23,.012,.023);
  for (const x of [6.695,8.076,9.046]) {
    trim(k,m.walnut,x,1.34,5.75,.054,2.62,.531);
    trim(k,m.gold,x,1.344,5.477,.019,2.611,.02);
  }
  k.rod(m.silver,[6.694,1.913,5.733],[8.09,1.913,5.733],.026);
  for (const x of [6.846,6.946,7.036]) place(x,0,5.738,-1.15,() => {
    k.tube(m.silver,[[0,1.798,0],[0,1.896,0],[.026,1.926,0],[-.017,1.948,0],[-.032,1.911,0]],.004,9);
    for (const s of both) k.rod(m.walnut,[0,1.825,0],[s*.209,1.741,0],.028);
    k.rod(m.walnut,[-.208,1.743,0],[.208,1.743,0],.012);
  });
  robe(k,7.349,5.729);
  robe(k,7.749,5.714);
  // Double drawers, travel case and folded handle on the luggage ledge.
  trim(k,m.walnut,8.557,.366,5.745,.889,.554,.471);
  for (const y of [.234, .508]) {
    trim(k,m.washed,8.55,y,5.491,.891,.253,.029);
    trim(k,m.silver,8.55,y+.044,5.463,.169,.012,.027);
  }
  trim(k,m.shell,8.556,.659,5.758,.909,.033,.523);
  for (let i=-4; i<=4; ++i) trim(k,m.smoke,8.552+.096*i,.682,5.746,.026,.01,.451);
  place(8.548,.684,5.75,.049,() => {
    k.box(m.washed,0,.153,0,.671,.298,.422,.059);
    trim(k,m.walnut,0,.161,0,.666,.029,.426);
    for (const s of both) {
      trim(k,m.walnut,s*.241,.149,0,.032,.298,.429);
      trim(k,m.silver,s*.241,.19,-.224,.058,.058,.029);
      trim(k,m.silver,s*.093,.151,-.235,.038,.027,.053);
    }
    k.rod(m.smoke,[-.101,.152,-.253],[.101,.152,-.253],.022);
  });
  trim(k,m.silver,9.066,1.271,4.74,.029,2.286,1.061);
  trim(k,m.mirror,9.047,1.271,4.74,.019,2.241,1.018);
  for (const s of both) trim(k,m.glow,9.027,1.271,4.74+s*.508,.019,2.193,.016);
  panelControls(k,8.306,1.174,4.061,0);
}

function minibar(k: Studio) {
  const { m, place } = k;
  place(5.133,0,8.928,-pi/2,() => {
    trim(k,m.walnut,0,1.331,-.233,1.572,2.655,.059);
    trim(k,m.walnut,0,.461,.033,1.574,.819,.531);
    trim(k,m.smoke,0,.056,.034,1.45,.096,.47);
    trim(k,m.shell,0,.909,.039,1.612,.059,.558);
    trim(k,m.walnut,0,1.959,.022,1.592,.064,.543);
    trim(k,m.glow,0,1.919,.197,1.552,.026,.041);
    for (const s of both) {
      trim(k,m.washed,s*.386,.469,.308,.757,.786,.025);
      trim(k,m.bronze,s*.064,.73,.329,.023,.169,.021);
      trim(k,m.walnut,s*.782,1.338,.023,.038,2.621,.527);
      trim(k,m.silver,s*.781,1.348,.29,.018,2.604,.013);
    }
    trim(k,m.walnut,0,2.297,.04,1.57,.591,.502);
    trim(k,m.washed,0,2.318,.291,1.481,.437,.016);
    const f = furniture(k);
    const service = guestService(k);
    service.espresso(-.453,.94,-.003);
    place(.013,.94,.017,-.089,() => {
      trim(k,m.smoke,0,.011,0,.432,.022,.339);
      service.teaPot(-.016,.025,-.05,.281);
      for (const s of both) service.teaBowl(.114*s,.025,.083);
    });
    for (let i=0; i<3; ++i) f.bottle(.333+.133*i,.94,-.069,.26+.019*i,[m.aqua,m.satin,m.ochre][i]);
    f.teaCup(.444,.94,.123);
    f.teaCup(.592,.94,.136);
    place(.212,1.447,-.064,0,() => {
      k.pane(0,0,0,1.074,.257,true);
      trim(k,m.aqua,0,0,.129,1.077,.012,.008);
      trim(k,m.bronze,0,0,-.129,1.078,.016,.018);
      for (let j=0; j<3; ++j) f.wineGlass(.104+.144*j,0,0);
      for (let j=0; j<2; ++j) f.teaCup(-.4+.202*j,0,.042);
    });
  });
}

function inlay(k: Studio) {
  // A shallow relief on the entry wall. Petals and stamens follow the
  // curved brass stem rather than a printed panel or a photograph.
  const { m } = k;
  k.place(6.256,1.576,10.112,pi,() => {
    trim(k,m.gold,0,0,0,1.397,1.883,.066);
    trim(k,m.walnut,0,0,.037,1.365,1.852,.029);
    for (let i=0; i<16; ++i) {
      const u = i / 15;
      trim(k,i%3 ? m.aqua : m.grey,(u-.5)*1.243,0,.061,.078,1.778,.018+.006*Math.sin(7*u));
    }
    k.tube(m.gold,[[-.541,-.876,.11],[-.36,-.532,.11],[.107,-.104,.11],[.203,.366,.11],[.509,.783,.11]],.012,24);
    for (const [cx,cy,r] of [[-.317,-.474,.222],[.084,-.134,.29],[.217,.319,.263],[.426,.642,.146]]) {
      for (let j=0; j<7; ++j) {
        const a = j*2.4;
        patch(k,j%2 ? m.silk : m.linen,6,2,(u,v) => {
          const b = (.03 + Math.sin(pi*u)) * (.5-v) * .672;
          const d = .054+u*(.724+.214*Math.cos(j*5.65));
          return [cx+r*(d*Math.cos(a)-b*Math.sin(a)),cy+r*(d*Math.sin(a)+b*Math.cos(a)),
            .122+.032*Math.sin(pi*u)+.021*b+.005*j];
        });
      }
      k.ball(m.gold,cx,cy,.165,r*.171,r*.144,.025,8);
    }
  });
}

export function vestibule(k: Studio) {
  const { m } = k;
  minibar(k);
  inlay(k);
  // The entry door stays shut on the hotel corridor side. There is no
  // invented route into other rooms or the tower's lift lobby.
  k.place(7.661,0,9.321,pi/2,() => {
    trim(k,m.bronze,0,1.179,0,1.279,2.347,.099);
    trim(k,m.walnut,0,1.152,.054,1.159,2.283,.041);
    trim(k,m.washed,0,1.141,.082,1.016,2.116,.029);
    trim(k,m.smoke,-.428,1.027,.114,.11,.336,.031);
    trim(k,m.silver,-.431,1.032,.148,.047,.047,.061);
    trim(k,m.silver,-.377,1.032,.183,.155,.023,.02);
    trim(k,m.aqua,-.429,1.141,.134,.064,.009,.006);
    k.rod(m.silver,[0,1.559,.089],[0,1.559,.123],.042);
    k.rod(m.piano,[0,1.559,.12],[0,1.559,.127],.019);
    panelControls(k,-.781,1.178,-.026,0);
  });
  trim(k,m.walnut,7.535,.432,8.188,.268,.861,.498);
  trim(k,m.shell,7.51,.872,8.188,.328,.031,.522);
  magnolias(k,7.493,.891,8.163,.445,4);
}
