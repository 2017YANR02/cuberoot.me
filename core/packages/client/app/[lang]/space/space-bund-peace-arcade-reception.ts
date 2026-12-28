import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localFace, onFace, planPoint, ribbon, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { back, pavementBorder, sideRoom } from './space-bund-peace-arcade-hall';
import { bays, flank, floorY, offset, sides, type Arcade } from './space-bund-peace-arcade-kit';

// Relief silhouettes against lacquer. The narrow standing panels and lower
// seated figures flank a botanical panel in the refurbished reception.
function ivoryPanel(a: Arcade, f: Face, seated: boolean) {
  const { g,m,panel,disc,cutout } = a;
  const gown = new THREE.Shape();
  const at = seated ? 1.761 : 2.299;
  panel(f,seated ? .228 : -.24,1.628,.094,.043,2.117,m.oxide);
  panel(f,seated ? -.295 : .295,1.628,.098,.019,2.123,m.brass);
  if (seated) {
    gown.moveTo(.19,at-.139).quadraticCurveTo(.281,1.414,.197,1.086)
      .lineTo(.073,.93).lineTo(-.244,.821)
      .quadraticCurveTo(-.303,1.309,-.178,1.386).lineTo(.011,1.433)
      .lineTo(.073,at-.154).closePath();
  } else {
    gown.moveTo(-.137,at-.111).quadraticCurveTo(-.253,2.157,-.171,1.918)
      .quadraticCurveTo(-.009,1.576,-.138,1.299).lineTo(-.197,.787)
      .quadraticCurveTo(.015,.699,.164,.795).lineTo(.071,1.411)
      .quadraticCurveTo(.057,1.648,-.033,1.829)
      .quadraticCurveTo(.093,2.047,-.027,at-.153).closePath();
  }
  onFace(g,f,new THREE.ShapeGeometry(gown,4).translate(0,0,.134),m.silk);
  const x = seated ? .109 : -.089, dir = seated ? -1 : 1;
  const stroke = (p: Point[], z: number, mat: THREE.Material) =>
    cutout(f,p.map(([u,v])=>[x+dir*u,at+v]),z,mat);
  // Profile, gathered hair and a small fan.
  stroke([[-.078,.047],[-.035,.104],[.047,.093],[.091,.047],[.097,.014],
    [.126,-.019],[.101,-.025],[.082,-.084],[.033,-.094],[.046,-.151],
    [-.078,-.157],[-.061,-.036]],.153,m.petal);
  disc(f,x-dir*.064,at+.076,.16,.084,.096,m.biscuit);
  disc(f,x-dir*.081,at+.168,.163,.048,.056,m.slab);
  stroke([[-.142,.059],[-.04,.147],[.079,.099],[.087,.034],[.032,.071],
    [-.064,.018],[-.101,-.093]],.171,m.biscuit);
  stroke([[.039,.027],[.083,.022],[.069,.009]],.178,m.wood);
  stroke([[-.059,-.16],[.004,-.132],[.102,-.257],[.173,-.094],[.212,-.128],
    [.129,-.374],[.073,-.406],[-.044,-.291]],.176,m.ivory);
  disc(f,x+dir*.191,at-.102,.187,.038,.052,m.petal);
  const fan = new THREE.CircleGeometry(.099,10,Math.PI*.19,.672*Math.PI);
  onFace(g,f,fan.translate(x+dir*.197,at-.072,.198),m.brass);
  for (const j of [-1,0,1]) {
    const from = f(x+dir*j*.028,at-.301,.188);
    const to = f(x+dir*(j*.087+.053),seated ? 1.146 : .83,.188);
    g.beam(from,to,.012,m.biscuit);
  }
}

// The two pairs of desks face one another across the high passage.
// Warm picture lights pick out the three pale reliefs behind each desk.
function reliefs(a: Arcade, f: Face) {
  const {m,panel,box,frame,cutout,glow} = a;
  for (const x of [-2.33,-1.164,0,1.164,2.33]) {
    frame(f,x,1.611,.036,1.134,2.482,.064,.067,m.dark);
    frame(f,x,3.104,.028,1.134,.438,.049,.063,m.dark);
    if (Math.abs(x)>2) continue;
    panel(f,x,1.633,.068,.826,2.211,m.dark,.324);
    frame(f,x,1.633,.086,.962,2.358,.083,.131,m.dark);
    frame(f,x,1.633,.126,.814,2.223,.018,.035,m.brass);
    if (x===0) {
      for (let i=0; i<9; ++i) {
        const v = 1.19+.103*i;
        const radius = .156+.071*Math.sin(i*.821);
        const petal = new THREE.CircleGeometry(1,9).scale(.051,radius,1).rotateZ(i%2 ? .8 : -.8);
        onFace(a.g,f,petal.translate(i%2 ? -.101 : .101,v,.131+i*.005),m.biscuit);
      }
      cutout(f,[[-.136,.884],[.136,.884],[.105,1.118],[.191,1.33],[-.191,1.33],[-.105,1.118]],.193,m.slab);
    } else {
      ivoryPanel(a,offset(f,x,0),x>0);
    }
    box(f,x,2.916,.118,.048,.077,.144,m.brass);
    box(f,x,2.901,.199,.384,.061,.089,m.brass);
    box(f,x,2.874,.219,.346,.038,.078,m.wick);
    glow(f(x,2.67,.418),.315);
  }
}

function counter(a: Arcade, f: Face, service: string) {
  const {g,m,box} = a;
  const outline = (w: number, d: number): Plan => {
    const cross: Plan = [[-w+.176,-d],[w-.176,-d],[w,-d+.161],[w,d-.166],
      [w-.17,d],[-w+.17,d],[-w,d-.166],[-w,-d+.161]];
    return cross.map(([x,z])=>planPoint(f,x,z));
  };
  g.extrude({points:outline(2.022,.404)},floorY,.087,m.iron);
  g.extrude({points:outline(2.057,.437)},.121,.042,m.oxide);
  wall(g,outline(2.053,.43),.159,1.093,m.nero,outline(2.179,.561));
  g.extrude({points:outline(2.217,.587)},1.082,.092,m.nero);
  box(f,0,1.092,.59,4.082,.014,.021,m.brass);
  for (let j=0; j<22; ++j) {
    const x = 4.063*((j+.5)/22-.5);
    for (const s of sides) {
      g.beam(f(x,1.158,.593),f(x+s*.091,1.101,.593),.013,m.petal);
      g.beam(f(x,1.113,.595),f(x+s*.092,1.161,.595),.012,m.biscuit);
    }
  }
  for (const s of sides) {
    for (let i=0; i<8; ++i) {
      const x = s*(1.419+i*.066), h = .305+.009*i;
      const y = .169+h, d = .434+h*.142;
      ribbon(g,[f(x-.012,.17,.439),f(x-.009,y,d)],
        [f(x+.012,.17,.439),f(x+.009,y,d)],m.dark);
    }
    box(f,s*1.158,1.209,-.155,.396,.061,.288,m.dark);
    box(f,s*1.156,1.245,-.159,.355,.019,.218,m.silk);
  }
  box(f,-.746,1.201,.382,.432,.048,.141,m.brass);
  box(f,-.746,1.274,.397,.365,.104,.038,m.dark);
  a.text(f,service,-.746,1.276,.419,.289,.052,m.brass,.204);
}

function shadedLamp(a: Arcade, f: Face, x: number, ribbed: boolean) {
  const {m,cylinder,bead,glow} = a;
  const at = (y: number) => f(x,y,.258);
  cylinder(at(1.197),.139,.048,m.brass,.125);
  cylinder(at(1.236),.098,.045,m.iron,.055);
  cylinder(at(1.411),.034,.324,m.brass,.021);
  if (ribbed) {
    cylinder(at(1.659),.141,.211,m.wick,.146,16);
    bead(at(1.765),.151,.096,m.wick,12);
    for (let i=0; i<12; ++i) {
      const t = 2*Math.PI*i/12;
      const u = x+.154*Math.cos(t), v = .258+.154*Math.sin(t);
      a.g.beam(f(u,1.507,v),f(u,1.752,v),.012,m.silk);
      a.g.beam(f(u,1.752,v),at(1.875),.009,m.brass);
    }
    for (const side of sides) {
      a.g.beam(f(x+side*.075,1.332,.258),f(x+side*.082,1.566,.258),.014,m.brass);
      a.g.beam(at(1.246),f(x+side*.075,1.332,.258),.013,m.brass);
    }
  } else {
    bead(at(1.32),.113,.095,m.opal,12);
    cylinder(at(1.392),.078,.136,m.silk,.041);
    cylinder(at(1.636),.184,.241,m.opal,.119,16);
    cylinder(at(1.519),.19,.013,m.brass,.19,16);
    cylinder(at(1.755),.121,.018,m.brass);
  }
  bead(at(ribbed ? 1.884 : 1.792),.024,.036,m.brass);
  glow(f(x,1.569,.319),.165);
}

function arrangement(a: Arcade, f: Face) {
  const {g,m,cylinder} = a;
  cylinder(f(0,1.38,.062),.118,.413,m.dark,.133,12);
  cylinder(f(0,1.567,.062),.136,.014,m.brass);
  for (let i=0; i<19; ++i) {
    const phi = 2.4*i, r = .268*Math.sqrt(i/19);
    const dx = r*Math.cos(phi), dz = r*Math.sin(phi);
    const y = 2.126-.366*r+.057*Math.sin(i*3.73);
    const p = f(dx,y,.062+dz);
    g.beam(f(.112*dx,1.499,.062+dz*.117),p,.012,m.leaf);
    a.bead(p,.061,.046,i%3 ? m.petal : m.silk,6);
    if (i%2===0) {
      const leaf = new THREE.CircleGeometry(1,8).scale(.061,.174,1).rotateZ(.681).rotateY(phi);
      g.add(leaf,m.lime,f(dx,1.769,.066+dz));
    }
  }
}

function stanchions(a: Arcade, z: number) {
  const {g,m,cylinder} = a;
  for (const s of sides) {
    const v = z+s*.874;
    for (const x of [4.388,6.329]) {
      cylinder([x,.101,v],.206,.076,m.iron,.141);
      cylinder([x,.176,v],.096,.124,m.brass,.037);
      cylinder([x,.605,v],.039,.798,m.iron);
      for (const y of [.245,.933]) cylinder([x,y,v],.051,.05,m.brass);
      g.add(new THREE.SphereGeometry(.067,12,7),m.brass,[x,1.028,v]);
    }
    const rope = new THREE.QuadraticBezierCurve3(new THREE.Vector3(4.388,.928,v),
      new THREE.Vector3(5.348,.494,v),new THREE.Vector3(6.329,.928,v));
    g.add(new THREE.TubeGeometry(rope,9,.031,5),m.black);
  }
}

function reception(a: Arcade, s: number) {
  const {m,box,deck} = a;
  for (const z of bays) {
    const f = flank(s,7.526,z);
    const ribbed = s<0 && z>15;
    deck(f,0,floorY+.009,2.192,4.839,2.913,m.carpet,.335);
    for (const sign of sides) {
      deck(f,sign*2.323,floorY+.012,2.185,.024,2.77,m.biscuit);
      deck(f,0,floorY+.012,2.185+sign*1.359,4.593,.026,m.biscuit);
    }
    reliefs(a,flank(s,back,z));
    counter(a,f,s>0 ? 'Reception' : 'Concierge');
    for (const sign of sides) shadedLamp(a,f,sign*1.718,ribbed);
    if (s>0) {
      arrangement(a,f);
      stanchions(a,z);
    }
  }
  const pilaster = flank(s,back,14.95);
  box(pilaster,0,1.952,.116,.521,3.645,.255,m.ivory);
  box(pilaster,0,.225,.137,.613,.331,.313,m.iron);
  for (const dx of [-.117,.117]) box(pilaster,dx,1.947,.25,.028,3.116,.036,m.iron);
}

function trolley(a: Arcade, x: number, z: number, turn: number) {
  const {g,m,box,cylinder} = a;
  const f = localFace(x,z,turn);
  box(f,0,.239,0,.679,.085,1.073,m.dark);
  box(f,0,.273,0,.702,.043,1.101,m.brass);
  const hood = new THREE.Shape().moveTo(-.331,.278).lineTo(-.331,1.368)
    .absarc(0,1.368,.331,Math.PI,0,true).lineTo(.331,.278).closePath();
  const cover = new THREE.ExtrudeGeometry(hood,{bevelEnabled:false,depth:.964,curveSegments:6});
  onFace(g,f,cover.translate(0,0,-.482),m.black);
  for (const s of sides) {
    for (const dir of sides) {
      const wheel = new THREE.CylinderGeometry(.089,.089,.058,10).rotateZ(Math.PI/2);
      onFace(g,f,wheel.translate(.264*s,.137,.414*dir),m.iron);
      box(f,s*.259,.197,.411*dir,.056,.109,.036,m.brass);
    }
    box(f,s*.336,.811,0,.019,.958,.024,m.dark);
  }
  box(f,0,1.697,0,.026,.021,.974,m.brass);
  cylinder(f(0,1.754,0),.043,.102,m.brass,.019);
  a.bead(f(0,1.821,0),.039,.043,m.brass);
}

// The southern return of the reception includes a small sofa, a
// coffee table, two vitrines and a sheer curtain in front of the window.
function lounge(a: Arcade) {
  const {g,m,panel,frame,box,deck,bead,cylinder,glow} = a;
  const z = 23.604;
  const rug = localFace(6.462,z,0);
  deck(rug,0,floorY+.008,0,5.801,2.977,m.carpet,.391);
  pavementBorder(a,rug,6.017,3.104,.038,m.line);
  const settee = flank(1,8.261,z);
  box(settee,0,.328,.018,2.149,.204,.77,m.dark);
  onFace(g,settee,new RoundedBoxGeometry(2.198,.704,.223,2,.087).translate(0,.637,-.312),m.silk);
  for (const s of sides) {
    for (const d of sides) box(settee,.971*s,.155,.291*d,.09,.231,.091,m.dark);
    onFace(g,settee,new RoundedBoxGeometry(.949,.132,.632,1,.051).translate(.496*s,.469,.051),m.silk);
    onFace(g,settee,new RoundedBoxGeometry(.171,.391,.763,2,.078).translate(1.014*s,.548,.043),m.silk);
    const cushion = new RoundedBoxGeometry(.433,.37,.186,2,.084).rotateZ(-.276*s).rotateX(-.228);
    onFace(g,settee,cushion.translate(.686*s,.732,-.038),m.red);
  }
  for (let i=-4; i<=4; ++i)
    for (const y of [.601,.77,.916]) a.disc(settee,.177*i,y,-.196,.012,.012,m.biscuit,8);
  const foot = localFace(6.64,z,0);
  cylinder(foot(0,.467,0),.614,.073,m.dark,.614,24);
  cylinder(foot(0,.507,0),.579,.012,m.nero,.579,24);
  for (const s of sides) {
    for (const d of sides) {
      const post = foot(s*.307,.261,d*.307);
      cylinder(post,.028,.386,m.brass);
    }
  }
  cylinder(foot(0,.589,0),.113,.167,m.iron,.076);
  for (let i=0; i<7; ++i)
    bead(foot(.096*Math.sin(i),.697+.029*Math.cos(i*3),.09*Math.cos(i)),.069,.065,m.rose,6);
  const hutch = flank(1,back,z);
  for (const s of sides) {
    const cabinet = offset(hutch,s*.786,0);
    box(cabinet,0,1.308,.218,1.438,2.111,.424,m.dark);
    for (const leg of sides) {
      box(cabinet,.582*leg,.158,.246,.086,.219,.373,m.dark);
      box(cabinet,.582*leg,.073,.246,.09,.042,.382,m.oxide);
    }
    box(cabinet,0,.296,.409,1.438,.031,.059,m.oxide);
    frame(cabinet,0,1.436,.551,1.302,1.62,.054,.31,m.dark);
    frame(cabinet,0,1.436,.706,1.271,1.59,.023,.039,m.brass);
    panel(cabinet,0,1.426,.711,1.232,1.543,m.glass);
    for (let j=0; j<3; ++j) {
      const h = .736+.456*j;
      box(cabinet,0,h,.531,1.181,.039,.147,m.wood);
      if (j===1) {
        for (const x of [-.406,0,.406]) {
          bead(cabinet(x,h+.112,.549),.094,.096,m.slab);
          cylinder(cabinet(x,h+.232,.549),.048,.093,m.slab,.031,8);
        }
      } else {
        for (const side of sides) {
          cylinder(cabinet(.274*side,h+.133,.561),.056,.233,m.ivory,.104);
          cylinder(cabinet(.274*side,h+.244,.561),.109,.022,m.brass);
        }
      }
    }
    for (const p of [-.296,0,.296]) {
      bead(cabinet(p,2.491,.242),.114,.124,m.petal);
      cylinder(cabinet(p,2.622,.242),.054,.092,m.petal,.044);
    }
    box(cabinet,0,2.183,.605,1.171,.027,.051,m.wick);
    glow(cabinet(0,1.887,.661),.164);
  }
  const window = localFace(6.467,25.222,Math.PI);
  for (let i=0;i<45;++i) {
    const p = (j: number, y: number) =>
      window((j/45-.5)*6.364,y,.05+.036*Math.cos(j*2.72+.119*y));
    ribbon(g,[p(i,3.563),p(i+1,3.563)],[p(i,.075),p(i+1,.075)],m.silk);
  }
  for (const s of sides) {
    for (let j=0; j<7; ++j)
      cylinder(window(s*(2.422+.101*j),1.811,.181),.092,3.477,m.red,.087,8);
  }
  glow(window(0,1.861,.645),1.157);
}

export function receptionRooms(a: Arcade) {
  for (const s of sides) {
    sideRoom(a,s);
    reception(a,s);
  }
  trolley(a,-4.086,14.043,-.19);
  trolley(a,-3.876,15.574,.107);
  lounge(a);
}
