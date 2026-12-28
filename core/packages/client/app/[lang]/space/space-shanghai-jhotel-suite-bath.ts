import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { carpet, magnolias, panelControls, patch, trim } from './space-shanghai-jhotel-suite-detail';

// The J Hotel bath is a pair of white magnolia petals, with a V-shaped
// valley down the middle and a high lip at both ends. Sweep once around
// the foot, the lip and the inside of the vessel to the waste fitting.
function magnoliaBath(k: Studio) {
  const { m, place, disc, tube } = k;
  place(9.253, 0, 2.767, 0, () => {
    const profile = [
      [.253, .566, .007], [.296, .622, .019], [.322, .663, .067],
      [.416, .851, .441], [.435, .901, .5], [.443, .908, .535],
      [.436, .904, .548], [.415, .886, .55], [.4, .865, .529],
      [.392, .844, .456], [.302, .648, .16], [.269, .588, .105],
      [.196, .429, .087], [.015, .029, .082],
    ];
    function shell(t: number, i: number): Vec3 {
      const [w, d, base] = profile[i];
      const a = t * 2*pi, f = Math.sin(a), h = Math.abs(f);
      const high = .171*Math.pow(h,.713) - .036*Math.exp(-37*h);
      const strength = Math.max(0, Math.min(1, (base-.142)/.338));
      const ridge = Math.exp(-60*h);
      return [(w - .009*ridge*strength)*Math.cos(a),
        base + high*strength, d*f];
    }
    patch(k,m.satin,64,profile.length-1,(t,v) => shell(t,Math.round(v*(profile.length-1))));
    for (const a of [0, .5]) patch(k,m.grey,1,6,(u,v) => {
      const [x,y,z] = shell(a,Math.round(v*6));
      return [x+(a ? -.003 : .003),y,z+.007*(u-.5)];
    });
    disc(m.shale, 0,.012,0,.264,.019,.601,1,28);
    disc(m.silver, 0,.086,0,.032,.008,.032,1,16);
    disc(m.smoke,0,.089,0,.023,.004);
    disc(m.silver,0,.092,0,.021,.004);
    trim(k,m.silver,.348,.403,0,.017,.011,.081);
    // Free-standing filler, hand shower, diverter and return hose.
    disc(m.silver,.532,.014,.388,.081,.026);
    disc(m.silver,.532,.412,.388,.029,.81);
    tube(m.silver,[[.532,.813,.388],[.529,.91,.388],[.462,.941,.388],
      [.281,.939,.388],[.255,.902,.388]],.019,15);
    disc(m.smoke,.255,.901,.388,.017,.006);
    k.rod(m.silver,[.532,.781,.394],[.532,.781,.516],.041);
    k.rod(m.silver,[.519,.782,.509],[.593,.863,.509],.012);
    k.rod(m.silver,[.532,.751,.388],[.536,.751,.257],.036);
    k.rod(m.silver,[.524,.68,.248],[.565,.894,.224],.026);
    k.rod(m.satin,[.557,.896,.224],[.536,.901,.224],.052);
    tube(m.silver,[[.523,.686,.249],[.546,.27,.161],[.607,.154,.147],
      [.618,.321,.299],[.581,.67,.381],[.533,.726,.389]],.008,19);
  });
  // Polished towel trolley and two folded towels at the foot of the bath.
  place(8.446,0,3.577,0,() => {
    for (const s of both) for (const j of both) {
      k.rod(m.silver,[s*.278,.007,j*.165],[s*.278,.789,j*.165],.018);
      k.ball(m.smoke,s*.278,.022,j*.165,.024,.023,.024,6);
    }
    for (const y of [.134,.419,.768]) {
      trim(k,m.smoke,0,y,0,.581,.035,.361);
      trim(k,m.silver,0,y+.022,0,.572,.011,.352);
    }
    for (const y of [.162,.447]) for (const s of both) {
      const x = s*.123;
      k.rod(m.silk,[x,y+.097,-.147],[x,y+.097,.147],.186);
      for (const r of [.042,.073]) k.ring(m.linen,x,y+.097,-.148,r,.003,r,true,14);
    }
    k.box(m.silk,-.129,.832,0,.251,.071,.289,.028);
    trim(k,m.linen,-.129,.832,-.143,.236,.008,.011);
    furniture(k).bottle(.151,.796,0,.164,m.ochre,m.silk);
  });
  carpet(k,8.468,2.628,.468,1.341,k.m.silk);
}

function shower(k: Studio) {
  const { m, place, pane, disc, rod } = k;
  // The shower is entered from the make-up table side. The outer sheet has
  // a continuous blossom drawing; the doorway remains physically open.
  trim(k,m.shell,9.228,.027,.688,1.476,.05,1.795);
  trim(k,m.silver,9.262,.054,-.207,1.413,.011,.033);
  trim(k,m.smoke,9.277,.054,.161,.651,.006,.061);
  for (let i=-8; i<=8; ++i) trim(k,m.silver,9.277+i*.037,.058,.162,.018,.003,.051);
  trim(k,m.plaster,8.501,1.461,.686,.108,2.918,1.788);
  trim(k,m.plaster,9.239,.248,1.239,1.351,.395,.548);
  trim(k,m.satin,9.239,.457,1.239,1.374,.031,.554);
  pane(9.237,1.418,1.592,1.459,2.727);
  pane(8.809,1.418,-.228,.603,2.727);
  for (const z of [-.228,1.592]) {
    trim(k,m.silver,9.23,2.794,z,1.469,.022,.022);
    trim(k,m.silver,8.532,1.411,z,.021,2.748,.021);
  }
  place(9.923,0,.17,pi/2,() => {
    pane(0,1.307,0,.798,2.491);
    trim(k,m.silver,.39,1.304,0,.011,2.489,.019);
    for (const h of [.321,2.236]) trim(k,m.silver,-.396,h,0,.086,.087,.074);
    trim(k,m.silver,.32,1.03,.041,.018,.472,.021);
    for (const s of both) trim(k,m.silver,.32,1.03+.226*s,.019,.026,.02,.067);
  });
  // The paired arcs open from one stem. Keep the stroke within the sheet.
  for (const [x,y,w,bend] of [
    [8.781,2.494,.1,-.027],[9.224,2.517,.17,-.051],[9.691,2.353,.182,.022],
    [9.829,1.981,.162,.136],[9.957,1.651,.127,.093],[9.852,1.054,.169,-.036],
    [9.489,.726,.147,-.058],[9.064,.596,.102,.029],
  ]) {
    const dx = x - 8.613, dy = y - 1.437, d = Math.hypot(dx,dy);
    for (const side of both) {
      const line = samples<Vec3>(11, t => {
        const f = Math.sin(pi*t), off = side*w*Math.pow(f,.73) + bend*f;
        return [8.613+t*dx-dy*off/d, 1.437+t*dy+dx*off/d, 1.597];
      });
      k.tube(side > 0 ? m.crystal : m.satin,line,side > 0 ? .0065 : .004,13);
    }
  }
  // Recessed rain plate, pressure controls, rail and hose.
  trim(k,m.silver,9.236,2.881,.477,.433,.069,.451);
  trim(k,m.smoke,9.236,2.842,.477,.392,.013,.413);
  for (let i=-3; i<=3; ++i) for (let j=-3; j<=3; ++j)
    disc(m.silver,9.236+.049*i,2.832,.477+.05*j,.006,.008,.006,1,5);
  trim(k,m.silver,8.579,1.079,.466,.039,.153,.326);
  for (const z of [.377,.553]) {
    rod(m.silver,[8.602,1.076,z],[8.653,1.076,z],.065);
    trim(k,m.smoke,8.681,1.076,z,.063,.016,.015);
  }
  rod(m.silver,[8.657,1.193,.838],[8.657,2.274,.838],.024);
  for (const h of [1.217,2.251]) rod(m.silver,[8.546,h,.838],[8.659,h,.838],.036);
  rod(m.silver,[8.699,1.779,.836],[8.847,2.012,.837],.031);
  rod(m.silver,[8.803,2.03,.838],[8.853,1.997,.838],.107);
  rod(m.smoke,[8.853,1.997,.838],[8.862,1.991,.838],.094);
  k.tube(m.silver,[[8.699,1.779,.837],[8.788,.968,.911],[8.849,.532,.681],
    [8.751,.736,.487],[8.627,1.022,.466]],.009,24);
  for (const [i,z] of [.913,1.025,1.136].entries()) {
    if (i===0) trim(k,m.silver,8.674,1.476,1.026,.247,.02,.411);
    furniture(k).bottle(8.677,1.49,z,.168+.028*i,i===1 ? m.satin : m.ochre);
  }
}

function basin(k: Studio, x: number, z: number, reflected: boolean) {
  const { m, place, disc, rod } = k;
  place(x,0,z,0,() => {
    // Real recess in each suspended marble basin. The tap and waste are
    // centred on the bowl rather than placed over a closed countertop.
    const rim = Array.from({ length: 32 }, (_, i): Point => {
      const a = i*pi/16;
      const soften = (v: number) => Math.abs(v)<1e-6 ? 0 : Math.sign(v)*Math.abs(v)**.358;
      return [.234*soften(Math.cos(a)), .041+.169*soften(Math.sin(a))];
    });
    k.slab(m.shell,[[-.43,-.26],[.43,-.26],[.43,.302],[-.43,.302]],.773,.052,[rim]);
    patch(k,m.satin,32,6,(t,u) => {
      const [a,b] = rim[Math.round(32*t)%32];
      const v = 1 - .993*u;
      return [a*v,.825-.115*Math.pow(u,.42),.041+(b-.041)*v];
    });
    k.box(m.satin,0,.679,.044,.497,.062,.371,.031);
    disc(m.silver,0,.718,.044,.032,.011);
    disc(m.smoke,0,.725,.044,.024,.004);
    disc(m.silver,0,.728,.044,.021,.006);
    rod(m.silver,[0,.591,.04],[0,.665,.04],.04);
    k.tube(m.silver,[[0,.608,.039],[0,.475,.041],[0,.436,.011],[0,.45,-.032],
      [0,.515,-.047],[0,.528,-.274]],.016,16);
    trim(k,m.silver,0,.937,-.17,.042,.224,.039);
    trim(k,m.silver,0,1.036,-.067,.039,.029,.232);
    trim(k,m.smoke,0,1.021,.031,.028,.017,.021);
    trim(k,m.silver,.051,.951,-.172,.099,.023,.022);
    if (reflected) k.add(m.vanity,new THREE.PlaneGeometry(.607,1.244),0,1.634,-.216);
    else trim(k,m.mirror,0,1.628,-.217,.608,1.239,.019);
    for (const s of both) {
      trim(k,m.silver,s*.318,1.632,-.215,.026,1.294,.041);
      trim(k,m.glow,s*.297,1.632,-.203,.013,1.244,.009);
      trim(k,m.silver,0,1.633+s*.64,-.215,.639,.019,.041);
      trim(k,m.glow,0,1.633+s*.611,-.205,.582,.017,.009);
    }
    trim(k,m.smoke,-.309,.834,-.04,.092,.018,.122);
    k.box(m.satin,-.309,.861,-.04,.071,.034,.087,.013);
    if (reflected) furniture(k).bottle(.319,.828,-.144,.152,m.ochre);
    else magnolias(k,.324,.829,.092,.218,2);
  });
}

function washroom(k: Studio) {
  const { m, place, box } = k;
  // Pair of front-facing mirrors on a single plane for the runtime pass.
  place(8.19,0,.696,pi/2,() => {
    for (const s of both) basin(k,.436*s,0,true);
    for (const x of [-.842, 0, .842]) {
      trim(k,m.silver,x,.698,-.024,.023,.147,.411);
      trim(k,m.silver,x,1.746,-.235,.016,1.87,.028);
    }
    trim(k,m.silver,0,2.682,-.235,1.739,.036,.03);
    for (const y of [.872,.956]) box(m.silk,0,y,.125,.234,.082,.146,.035);
    trim(k,m.linen,0,.961,.199,.189,.009,.007);
    magnolias(k,-.768,.828,.123,.334,2);
  });
  carpet(k,7.508,.721,.54,1.65,m.silk);
  trim(k,m.shell,7.332,.799,-1.656,1.147,.057,.446);
  trim(k,m.silver,7.332,.735,-1.649,1.144,.079,.434);
  trim(k,m.silver,7.332,1.503,-1.861,.698,1.906,.037);
  trim(k,m.mirror,7.332,1.503,-1.831,.629,1.825,.02);
  trim(k,m.glow,7.332,.623,-1.803,.645,.021,.021);
  for (const s of both) {
    trim(k,m.glow,7.332+s*.325,1.503,-1.823,.022,1.861,.019);
    trim(k,m.glow,7.332,1.503+s*.923,-1.823,.639,.021,.019);
    for (const a of both) trim(k,m.silver,7.332+s*.196,.204,-1.185+a*.176,.023,.403,.023);
  }
  box(m.boucle,7.332,.438,-1.185,.458,.112,.436,.048);
  panelControls(k,7.977,1.017,-1.866,0);
  furniture(k).bottle(7.768,.833,-1.733,.146,m.aqua);
}

function toilet(k: Studio, x: number, z: number) {
  const { m } = k;
  k.place(x,0,z,0,() => {
    k.turn(m.satin,0,.001,.066,[[.148,.005],[.149,.037],[.123,.177],[.133,.242],
      [.176,.287],[.192,.353],[.191,.391],[.17,.398],[.156,.363],[.127,.272]],1.549,21);
    k.box(m.satin,0,.248,-.126,.362,.382,.241,.091);
    k.disc(m.smoke,0,.396,.077,.18,.016,.288,1,24);
    k.disc(m.satin,0,.421,.076,.193,.041,.296,.988,24);
    k.ball(m.satin,0,.443,.073,.189,.025,.286,18);
    trim(k,m.silver,0,.447,-.189,.243,.016,.031);
    trim(k,m.smoke,0,.92,-.248,.247,.142,.021);
    for (const s of both) trim(k,m.silver,.055*s,.925,-.236,.101,.086,.013);
    k.rod(m.silver,[.365,.656,-.26],[.365,.656,-.096],.019);
    k.rod(m.silver,[.365,.656,-.099],[.538,.656,-.099],.016);
    k.rod(m.silk,[.382,.656,-.099],[.512,.656,-.099],.105);
    trim(k,m.silk,.447,.61,-.047,.127,.095,.003);
  });
}

export function bathrooms(k: Studio) {
  shower(k);
  magnoliaBath(k);
  washroom(k);
  toilet(k,5.433,-1.644);
  toilet(k,8.46,6.397);
  basin(k,7.224,6.408,false);
  panelControls(k,8.943,1.019,6.176,0);
}
