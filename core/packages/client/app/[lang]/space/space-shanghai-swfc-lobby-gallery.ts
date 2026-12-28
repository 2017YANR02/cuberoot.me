import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { removeCollinearCaps } from './space-shanghai-block';
import { shanghaiSignLetters } from './space-shanghai-signs';
import { landscape, whiteBloom } from './space-shanghai-swfc-lobby-art';
import { bounce, carpet, ceiling, foyer, panel, trim } from './space-shanghai-swfc-lobby-kit';

// Door leaves, reveals and stone thresholds are separate. The two lift
// cabins are closed at this floor, as are the doors at the gallery ends.
function lifts(k: Studio, font: Font) {
  const { m, add, place, rod, disc } = k;
  trim(k,m.wenge,0,1.72,13.533,6.413,3.44,.176);
  for (const s of both) {
    const x = s*1.464;
    trim(k,m.smoke,x,1.377,13.41,1.596,2.754,.094);
    trim(k,m.bronze,x,2.717,13.316,1.612,.073,.2);
    trim(k,m.silver,x,.011,13.28,1.645,.022,.327);
    for (const t of both) {
      trim(k,m.gold,x+t*.368,1.344,13.336,.73,2.644,.057);
      trim(k,m.bronze,x+t*.759,1.361,13.228,.075,2.722,.404);
      trim(k,m.silver,x+t*.704,1.341,13.303,.011,2.62,.014);
      trim(k,m.bronze,x+t*.042,1.339,13.305,.009,2.631,.016);
    }
    trim(k,m.smoke,x,2.971,13.417,.312,.126,.064);
    for (const t of both)
      rod(m.glow,[x+.045*t,2.947,13.377],[x,2.987,13.377],.009,.011,false);
    trim(k,m.bronze,x+s*.957,1.175,13.397,.161,.383,.106);
    for (const a of [-.065,.065]) {
      add(m.silver,new THREE.CylinderGeometry(.027,.027,.012,12).rotateX(pi/2),
        x+s*.957,1.175+a,13.339);
    }
    place(s*3.14,0,12,s*pi/2,() => {
      trim(k,m.walnut,0,1.7,-.069,3.15,3.4,.155);
      panel(k,m.smoke,0,1.758,.021,2.34,2.826,m.bronze);
      if (s<0) add(m.spa,new THREE.PlaneGeometry(2.254,2.72),0,1.77,.065);
      else landscape(k,0,1.767,.061,-1);
      trim(k,m.bronze,0,.097,.027,3.113,.194,.068);
      trim(k,m.glow,0,.218,.053,2.321,.018,.013);
    });
    bounce(k,x,2.21,12.53,.74);
    disc(m.smoke,s*2.59,3.292,13.135,.051,.039,.051,1,8);
  }

  // One floor numeral in cast brass, inset into the smoked oak between
  // the two express lifts. The shared sign font contains both glyphs.
  panel(k,m.walnut,0,1.702,13.403,1.034,3.201,m.bronze);
  const number = shanghaiSignLetters(font,'87',.29,.586);
  removeCollinearCaps(number);
  number.scale(1,1,.31).rotateY(pi);
  add(m.gold,number,0,1.665,13.375);
  trim(k,m.bronze,0,1.184,13.357,.158,.275,.047);
  trim(k,m.smoke,0,1.236,13.328,.092,.072,.016);
  trim(k,m.glow,0,1.112,13.33,.043,.018,.024);
}

function walls(k: Studio) {
  const { m, place, rod } = k;
  for (const s of both) {
    // The timber passage passes the lounge, opening into a recessed
    // lift vestibule at its centre. Tall fabric fields on the core side.
    place(7.57*s,0,10.462,pi,() => {
      trim(k,m.washed,0,foyer/2,-.085,8.91,foyer,.185);
      for (let i=-2;i<=2;++i) {
        const x=i*1.747;
        panel(k,i===0 ? m.linen : m.plaster,x,2.06,.013,1.629,3.523);
        trim(k,m.shell,x,.148,.035,1.731,.296,.091);
      }
      for (const t of both) {
        const x=t*2.586;
        trim(k,m.bronze,x,2.05,.084,.103,1.227,.121);
        for (const dy of [-.27,.27]) {
          rod(m.gold,[x,2.05+dy,.1],[x,2.05+dy,.239],.026);
          trim(k,m.glow,x,2.05+dy,.245,.073,.469,.083);
          trim(k,m.glass,x,2.05+dy,.302,.138,.492,.012);
          trim(k,m.gold,x,2.05+dy-.24,.241,.128,.024,.138);
        }
      }
    });
    place(s*11.835,0,8.31,s*pi/2,() => {
      panel(k,m.wenge,0,1.934,.01,3.623,3.741);
      for (const t of both) {
        panel(k,m.walnut,t*.474,1.523,.072,.878,2.896,m.wenge);
        rod(m.bronze,[t*.105,.833,.208],[t*.105,1.868,.208],.034);
        for (const y of [1.019,1.657]) rod(m.bronze,[t*.105,y,.107],[t*.105,y,.215],.026);
        for (let i=0;i<=9;++i) trim(k,m.bronze,t*(1.051+i*.069),1.646,.052,.017,2.93,.054);
      }
      trim(k,m.glow,0,3.078,.097,1.873,.023,.037);
    });
    for (const a of [4.92,7.74,10.58]) {
      const x=s*a;
      trim(k,m.washed,x,(ceiling+carpet)/2,5.921,1.621,ceiling-carpet,.67);
      trim(k,m.shell,x,carpet/2,6.138,1.625,carpet,.237);
      panel(k,s>0 ? m.grey : m.walnut,x,2.107,6.261,1.456,3.438);
      place(x,carpet,5.579,pi,() => {
        panel(k,m.grey,0,2.127,0,1.472,3.878);
        trim(k,m.shell,0,.118,.037,1.621,.236,.119);
      });
      for (const t of both) trim(k,m.bronze,x+t*.778,2.195,6.275,.014,3.547,.022);
    }
  }
  // A slim fascia hides the exposed edges of the raised floor in the
  // gaps between the display piers.
  trim(k,m.washed,0,.148,6.069,23.86,.309,.024);
}

function casework(k: Studio, x: number, ornament: number) {
  const { m, place, disc, turn, add, ball } = k;
  place(x,0,6.393,0,() => {
    trim(k,m.wenge,0,1.653,.004,1.166,3.306,.179);
    k.box(m.walnut,0,1.816,.106,.98,2.83,.033);
    for (const s of both) {
      trim(k,m.piano,s*.537,1.686,.196,.082,3.247,.373);
      trim(k,m.bronze,s*.48,1.843,.273,.018,2.773,.038);
      trim(k,m.gold,s*.408,1.848,.208,.013,2.537,.018);
      disc(m.wick,s*.26,3.159,.259,.041,.012,.041,1,10);
    }
    for (const y of [.48,3.22]) trim(k,m.piano,0,y,.231,1.135,.101,.365);
    for (const y of [1.051,1.894,2.52]) {
      trim(k,m.silver,0,y,.266,.927,.018,.295);
      trim(k,m.bronze,0,y-.021,.411,.955,.027,.024);
    }
    k.pane(0,1.839,.428,.956,2.646);
    // Fired vessels, boxes and miniature sculptures occupy the private
    // niches. Their silhouettes differ between the three vitrines.
    const a = .62+.07*ornament;
    for (const s of both) {
      const lift = a*(s<0 ? .91 : 1.12);
      turn(s>0 ? m.satin : m.ochre,s*.154,1.064,.279,[
        [.053,0],[.071,.015],[.115,.228*lift],[.118,.422*lift],
        [.099,.48*lift],[.054,.522*lift],[.049,.583*lift],[.06,.61*lift],[.041,.613*lift]
      ],.92,13);
      disc(m.gold,s*.154,1.079+.425*lift,.279,.117,.016,.111,1,12);
    }
    trim(k,m.wenge,0,1.927,.277,.455,.034,.199);
    if (ornament===1) {
      turn(m.satin,0,1.944,.28,[[.072,0],[.092,.039],[.144,.223],[.138,.293],[.083,.362],[.071,.382],[.018,.413]],.79,18);
      disc(m.gold,0,2.342,.28,.053,.023);
    } else {
      add(m.bronze,new THREE.TorusGeometry(.171,.043,7,27).scale(1.22,1,.81).rotateY(ornament*.24),0,2.167,.28);
      ball(m.satin,0,2.151,.28,.067,.113,.057,8,0,-.39);
      trim(k,m.gold,0,1.993,.28,.019,.109,.02);
    }
    for (let i=0;i<3;i++) {
      const w=.512-i*.055;
      trim(k,i===1?m.ochre:m.walnut,0,2.573+i*.086,.28,w,.086,.193);
      trim(k,m.gold,0,2.582+i*.086,.38,w-.017,.008,.011);
    }
  });
  bounce(k,x,2.81,6.863,.69);
  bounce(k,x,1.744,6.99,.48);
  bounce(k,x,.787,8.979,.94);
  bounce(k,x,2.173,7.839,.32);
}

function counter(k: Studio) {
  const { m, place, rod, disc, turn } = k;
  [4.92,7.74,10.58].forEach((x,i) => casework(k,x,i));
  place(7.747,0,7.945,0,() => {
    trim(k,m.wenge,0,.076,0,6.037,.152,.651);
    trim(k,m.piano,0,.522,0,6.207,.782,.722);
    trim(k,m.bronze,0,.158,.366,6.195,.018,.011);
    k.box(m.wenge,0,.954,0,6.28,.093,.878,.021);
    trim(k,m.piano,0,1.007,0,6.309,.023,.888);
    trim(k,m.bronze,0,.929,.433,6.267,.015,.022);
    for (let i=-3;i<=3;i++) k.box(m.wenge,i*.848,.537,.364,.793,.688,.019);
    for (const x of [-1.436,.345,2.134]) {
      trim(k,m.smoke,x,1.031,.163,.611,.024,.291);
      trim(k,m.satin,x-.115,1.047,.158,.222,.008,.216);
      trim(k,m.bronze,x+.054,1.059,.183,.017,.016,.159);
      trim(k,m.piano,x,1.116,-.276,.397,.196,.042,-.168);
      trim(k,m.smoke,x+.5,1.071,-.01,.069,.107,.049);
      for (const s of both) rod(m.gold,[x+.504,1.07,-.012],[x+.53+s*.031,1.237,-.035],.008);
    }
    turn(m.bronze,-2.48,1.015,0,[[.076,0],[.099,.02],[.112,.171],[.063,.277],[.052,.304]],1,18);
    for (let i=0;i<9;i++) {
      const t=i*2.38,h=1.472+.033*(i%4);
      const x=-2.48+.134*Math.sin(t), z=.143*Math.cos(t);
      rod(m.leaf,[-2.48,1.241,0],[x,h,z],.007,.007,false);
      whiteBloom(k,x,h,z,.073,t);
    }
    disc(m.bronze,2.873,1.031,.161,.067,.024);
    k.ball(m.gold,2.873,1.071,.161,.054,.04,.054,9);
  });
}

// Bell trolley left at the core wall. Polished hoops are bent over the
// luggage platform and the running wheels touch the timber boards.
function trolley(k: Studio) {
  const { m, place, rod, disc, tube, ball, add } = k;
  place(-7.44,0,9.936,.12,() => {
    for (const s of both) {
      for (const t of both) {
        add(m.piano,new THREE.CylinderGeometry(.068,.068,.051,10).rotateX(pi/2),s*.483,.068,t*.249);
        trim(k,m.silver,s*.483,.127,t*.249,.036,.104,.04);
      }
      tube(m.gold,[[-.538,.195,s*.292],[-.538,1.502,s*.292],[-.483,1.797,s*.292],[-.313,1.954,s*.292],
        [0,2.015,s*.292],[.313,1.954,s*.292],[.483,1.797,s*.292],[.538,1.502,s*.292],[.538,.195,s*.292]],.021,21);
      rod(m.gold,[s*.526,1.453,-.294],[s*.526,1.453,.294],.026);
      rod(m.silver,[-.513,1.713,s*.292],[.513,1.713,s*.292],.02);
      disc(m.bronze,s*.03,2.032,s*.288,.035,.063);
    }
    rod(m.gold,[0,2,-.297],[0,2,.297],.021);
    ball(m.gold,0,2.06,0,.053,.067,.053,9);
    k.box(m.bronze,0,.187,0,1.184,.076,.717,.026);
    trim(k,m.rug,0,.236,0,1.121,.027,.662);
    k.box(m.ochre,.108,.489,.002,.624,.48,.344,.034);
    for (const s of both) trim(k,m.wenge,.108+.217*s,.494,.001,.035,.482,.349);
    trim(k,m.bronze,.108,.748,0,.189,.043,.033);
  });
}

export function gallery(k: Studio, font: Font) {
  lifts(k,font);
  walls(k);
  counter(k);
  trolley(k);
}
