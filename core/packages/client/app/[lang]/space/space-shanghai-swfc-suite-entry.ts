import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { robeSkirt } from './space-bund-regent-interiors-linen';
import { guestService } from './space-bund-regent-interiors-service';
import { furniture } from './space-bund-regent-interiors-furniture';
import { powder } from './space-shanghai-swfc-suite-bath';
import { artwork, plain } from './space-shanghai-swfc-suite-detail';

function robe(k: Studio, phase: number) {
  const { m, box, rod, tube } = k;
  robeSkirt(k,phase);
  box(m.duvet,0,1.697,0,.383,.415,.173,.077);
  for(const s of both) {
    box(m.silk,.215*s,1.634,.037,.153,.467,.186,.062,-.148,.123*s);
    box(m.duvet,.234*s,1.443,.065,.153,.077,.191,.027,-.148,.123*s);
    tube(m.silk,[[s*.069,1.916,0],[s*.085,1.842,.076],[-s*.016,1.686,.092],
      [s>0?-.088:-.017,s>0?1.578:1.676,.104]],.026,10);
    rod(m.walnut,[0,1.951,0],[s*.191,1.854,0],.026);
  }
  k.ring(m.duvet,0,1.558,0,.19,.036,.112,false,17);
  box(m.silk,.013,1.551,.112,.091,.087,.058,.025);
  tube(m.silk,[[.011,1.54,.126],[.012,1.282,.135],[-.024,1.137,.134]],.019,7);
  tube(m.silk,[[.011,1.536,.141],[.054,1.412,.15],[.063,1.201,.12]],.018,6);
  tube(m.bronze,[[0,1.912,0],[0,1.986,0],[.031,2.009,0],[0,2.038,0],
    [-.029,2.016,0]],.006,7);
}

function slippers(k: Studio) {
  for(const s of both) k.place(s*.089,0,.035*s,.139*s,() => {
    k.disc(k.m.silk,0,.016,0,.068,.026,.147,1,14);
    // Open heel and arched padded instep.
    k.strip(k.m.duvet,12,(t,high)=>[
      -.064*Math.cos(t*pi), .022+.062*Math.sin(pi*t), -.109+(high?.107:0),
    ]);
  });
}

function wardrobe(k: Studio) {
  const { m, place, rod, box, tube } = k;
  // Wardrobe returns, clothes rail and a partially opened sliding door.
  place(4.223,0,10.73,pi,() => {
    plain(k,m.wenge,0,.098,.321,3.238,.196,.622);
    plain(k,m.walnut,0,2.882,.297,3.238,.413,.588);
    for (const a of [-1.597,-.67,.489,1.588])
      plain(k,m.wenge,a,1.424,.323,.041,2.572,.635);
    plain(k,m.washed,-.099,1.42,.059,1.118,2.547,.04);
    plain(k,m.glow,-.099,2.638,.497,1.114,.026,.041);
    rod(m.silver,[-.679,2.224,.34],[.51,2.224,.34],.026);
    for (let i=0;i<6;i++) {
      const u=-.386+.104*i;
      place(u,2.224,.34,1.225,() => {
        tube(m.bronze,[[0,-.052,.002],[0,.003,.028],[0,.022,0],[0,0,-.022]],.005,6);
        for(const s of both)
          rod(m.walnut,[0,-.053,0],[.216*s,-.121,0],.019,.024,false);
        rod(m.walnut,[-.216,-.121,0],[.216,-.121,0],.01);
      });
    }
    // Carry-on safe, folded linen, narrow leather-faced drawers.
    for (let i=0;i<3;i++) {
      const v=.271+.234*i;
      plain(k,m.walnut,.999,v,.344,.962,.225,.573);
      plain(k,m.bronze,.999,v+.042,.649,.144,.021,.033);
    }
    for(const h of [.839,1.306,1.681,2.064,2.449])
      plain(k,m.wenge,1.034,h,.334,1.049,.035,.581);
    box(m.smoke,.972,1.025,.298,.608,.329,.483,.018);
    plain(k,m.piano,.976,1.026,.544,.519,.27,.018);
    plain(k,m.silver,.994,1.075,.559,.164,.081,.026);
    for (let i=0;i<4;i++) for(let j=0;j<3;j++)
      plain(k,m.smoke,.947+i*.029,1.088-.017*j,.574,.019,.011,.005);
    for(let i=0;i<3;i++) box(m.duvet,.966,1.369+i*.084,.326,.517,.084,.336,.025);
    plain(k,m.walnut,-1.043,1.431,.682,1.043,2.529,.043);
    plain(k,m.bronze,-.623,1.437,.722,.022,.631,.043);
    place(-.085,.196,.328,0,() => slippers(k));
  });
  // The robe hangs from a peg opposite the mirror, clearly seen in it.
  place(3.421,0,8.677,pi,() => {
    rod(m.bronze,[0,2.007,-.172],[0,2.007,.021],.032);
    robe(k,.71);
    place(0,0,.235,0,() => slippers(k));
  });
  box(m.duvet,3.573,.01,7.461,1.406,.019,.639,.007);
  for (const s of both) plain(k,m.washed,3.573+s*.621,.0205,7.461,.008,.002,.592);
}

function minibar(k: Studio) {
  const { m, place, box, disc } = k;
  const { espresso, water } = guestService(k);
  place(7.038,0,7.061,pi,() => {
    plain(k,m.wenge,0,.117,.337,1.601,.208,.584);
    for (const s of both) {
      plain(k,m.walnut,.391*s,.519,.341,.77,.717,.582);
      plain(k,m.bronze,.391*s,.791,.649,.181,.014,.028);
      plain(k,m.walnut,.786*s,1.511,.337,.08,3.02,.663);
    }
    plain(k,m.washed,0,1.541,.086,1.556,1.291,.11);
    plain(k,m.shell,0,.914,.344,1.563,.071,.632);
    plain(k,m.walnut,0,2.6,.293,1.522,.968,.573);
    plain(k,m.glow,0,2.086,.519,1.487,.034,.064);
    plain(k,m.bronze,0,1.688,.219,1.499,.022,.279);
    espresso(-.423,.95,.316);
    water(.069,.9495,.283,.219);
    water(.171,.9495,.283,.219);
    box(m.wenge,.41,.972,.48,.401,.044,.238,.009);
    for(const s of both) {
      const x=.414+.089*s;
      disc(m.satin,x,1.045,.488,.042,.104,.042,1.17,13);
      k.ring(m.satin,x+.047,1.049,.481,.026,.004,.031,true,10);
      disc(m.walnut,x,1.097,.488,.043,.004,.043,1,12);
    }
    for(let i=0;i<6;i++) {
      const x=-.491+i*.203;
      plain(k,m.wenge,x,1.783,.256,.161,.168,.136);
      plain(k,i%2 ? m.cabernet:m.aqua,x,1.791,.329,.117,.09,.016);
      plain(k,m.silk,x,1.801,.339,.068,.007,.004);
    }
  });
}

function luggage(k: Studio) {
  const { m, box, rod, disc } = k;
  for (const side of both) {
    rod(m.bronze,[-.579,.01,side*.235],[.552,.482,side*.235],.032);
    rod(m.bronze,[.579,.01,side*.235],[-.552,.482,side*.235],.032);
    plain(k,m.wenge,.556*side,.474,0,.056,.038,.536);
    rod(m.wenge,[-.56,.471,.234*side],[.56,.471,.234*side],.024);
    plain(k,m.bronze,.017*side,.251,.256*side,.047,.039,.043);
  }
  for(let i=-2;i<=2;i++) plain(k,m.walnut,.185*i,.488,0,.074,.033,.505);
  box(m.cabernet,0,.632,0,.864,.261,.526,.049);
  box(m.wenge,0,.672,0,.865,.017,.53,.007);
  for(const s of both) {
    plain(k,m.walnut,.284*s,.765,0,.048,.009,.459);
    for(const j of both)
      plain(k,m.walnut,.284*s,.634,.263*j,.049,.224,.012);
    plain(k,m.bronze,.236*s,.686,.271,.063,.068,.017);
    plain(k,m.bronze,.127*s,.65,.295,.029,.039,.085);
    disc(m.smoke,.422*s,.574,-.185,.047,.056,.047,1,12);
  }
  rod(m.wenge,[-.127,.648,.331],[.127,.648,.331],.027);
}

export function suiteEntry(k: Studio) {
  const { m, place, box, add } = k;
  wardrobe(k);
  minibar(k);
  place(10.924,0,10.733,pi,() => powder(k));
  place(7.148,0,10.325,pi,() => luggage(k));
  // Closed entry door with magnetic lock, peep hole and drop seal.
  place(8.813,0,10.734,pi,() => {
    plain(k,m.wenge,0,1.297,.055,1.298,2.594,.098);
    plain(k,m.walnut,0,1.277,.117,1.183,2.549,.027);
    plain(k,m.bronze,0,.042,.137,1.185,.083,.019);
    plain(k,m.bronze,-.478,1.104,.154,.099,.294,.035);
    plain(k,m.piano,-.478,1.183,.174,.082,.09,.011);
    box(m.silver,-.415,1.05,.224,.18,.031,.04,.01);
    plain(k,m.silver,-.479,1.051,.19,.039,.035,.079);
    add(m.bronze,new THREE.CylinderGeometry(.018,.02,.02,12).rotateX(pi/2),0,1.532,.138);
    plain(k,m.washed,.874,1.129,.031,.181,.191,.047);
    for(const i of [-1,0,1])
      plain(k,m.silver,.874,1.13+.052*i,.06,.139,.043,.015);
  });
  // Display recess off the gallery. Thin carved legs support a bronze tray.
  place(10.735,0,7.249,0,() => {
    for(const s of both) for(const t of both)
      plain(k,m.wenge,.831*s,.366,.29+t*.167,.046,.731,.042);
    plain(k,m.walnut,0,.763,.288,1.802,.067,.451);
    plain(k,m.bronze,.41,.804,.281,.557,.016,.245);
    furniture(k).blooms(.41,.812,.281,.115,12);
    k.turn(m.aqua,-.594,.797,.283,[[.093,0],[.143,.039],[.165,.231],[.144,.34],[.061,.438],
      [.054,.492],[.046,.496],[.048,.393]],1,18);
    place(-.192,1.811,0,0,() => artwork(k,1.214,.911,'ink'));
  });
}
