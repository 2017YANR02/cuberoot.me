import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

export function salon(k: Studio, f: Furniture) {
  const { m, place, box, ball, rod, disc, turn, tube, ring, strip, add } = k;
  const { cushion } = f;

  function soundboard() {
    // Brass plate, bridges, dampers and paired treble courses. Shorten each
    // course towards the concave side of the rim. Stay below the raised lid.
    box(m.gold,0,.954,.416,1.276,.019,.151,.009);
    box(m.cabernet,0,.97,.344,1.284,.017,.023);
    box(m.wenge,0,.953,.263,1.247,.021,.027);
    for (let i=0;i<34;++i) {
      const x=(i-16.5)*.037;
      const length=x<.01 ? 1.333-.171*x : .606+.49*(.63-x);
      const far=x<.01 ? x+.087 : x-.073;
      for (const offset of i<10?[0]:[-.004,.004]) {
        rod(i<10?m.bronze:m.silver,[x+offset,.97,.388],[far+offset,.965,.388-length],.0026,.0024,false);
      }
      disc(m.smoke,x,.97,.413,.008,.015,.008,1,6);
      box(m.gold,x,.968,.39-length,.016,.014,.024);
      if (i<27) box(m.piano,x,.983,.222,.026,.021,.087);
    }
    for (const x of [-.579,-.26,.108,.45]) {
      const z=x<0?-.992:-.27;
      rod(m.gold,[x,.993,.33],[x+.014,.989,z],.028,.032,false);
      disc(m.bronze,x,.989,.12,.027,.017);
      disc(m.silver,x,1.002,.12,.014,.011,.014,1,8);
    }
    for (const a of [-.513,-.38,-.179,-.024]) {
      disc(m.wenge,a,.949,-.781,.045,.009);
      ring(m.gold,a,.958,-.781,.048,.007,.048,false,14);
    }
    rod(m.gold,[-.638,.98,-.983],[.018,.992,-.916],.039,.031,false);
    rod(m.gold,[.018,.992,-.916],[.147,.989,-.299],.039,.031,false);
    rod(m.gold,[.147,.989,-.299],[.591,.979,-.248],.039,.031,false);
  }

  function musicDesk(finish: THREE.Material) {
    // A pierced, scalloped music desk leaves the harp visible through it.
    const rim=new THREE.Shape();
    rim.moveTo(-.341,0);
    rim.lineTo(-.341,.244);
    rim.quadraticCurveTo(-.341,.294,-.303,.288);
    rim.bezierCurveTo(-.186,.266,-.123,.312,0,.312);
    rim.bezierCurveTo(.123,.312,.186,.266,.303,.288);
    rim.quadraticCurveTo(.341,.294,.341,.244);
    rim.lineTo(.341,0);
    rim.closePath();
    for (const s of both) {
      for (let i=0;i<4;++i) {
        const x=.045+i*.074;
        const cut=new THREE.Path();
        cut.absellipse(s*x,.149,.026,.116-.009*i,s*.109,s*.109+2*pi,false,-.15*s);
        rim.holes.push(cut);
      }
    }
    const panel=new THREE.ExtrudeGeometry(rim,{depth:.018,bevelEnabled:false,curveSegments:6});
    add(finish,panel.rotateX(-.202),0,.927,.594);
    box(m.bronze,0,.919,.621,.722,.021,.094,.008);
    box(finish,0,.934,.639,.694,.011,.069);
    box(m.gold,0,.94,.669,.693,.006,.006);
    for (const s of both) {
      rod(m.bronze,[s*.293,.939,.59],[s*.293,1.104,.552],.011);
      rod(m.bronze,[s*.293,1.104,.552],[s*.293,.959,.433],.011);
      box(m.gold,s*.292,.922,.681,.067,.018,.009);
    }
  }

  // Both salons have a grand. The dark one in the stair atrium has its
  // keyboard facing out. The penthouse's white case turns to the corner.
  function grandPiano(white: boolean) {
    const finish = white ? m.satin : m.piano;
    const profile = new THREE.Shape();
    profile.moveTo(-.729, -.558);
    profile.lineTo(-.729, 1.045);
    profile.bezierCurveTo(-.728,1.363,-.048,1.349,.057,1.064);
    profile.bezierCurveTo(.192,.718,.131,.543,.486,.384);
    profile.bezierCurveTo(.713,.278,.731,.178,.731,-.016);
    profile.lineTo(.731,-.558);
    profile.closePath();
    const board = (h: number, size = 1) =>
      new THREE.ExtrudeGeometry(profile, { depth: h, bevelEnabled: false, curveSegments: 9 })
        .rotateX(-pi/2).scale(size,1,size);
    add(finish,board(.263),0,.656,0);
    add(m.gold,board(.011,.975),0,.92,0);
    add(m.walnut,board(.01,.917),0,.933,0);
    soundboard();
    add(finish,board(.032,1.008).translate(.733,.001,0).rotateZ(.459),-.733,.994,0);
    rod(m.walnut,[.607,.951,.166],[.565,1.647,.178],.024);
    box(finish,0,.683,.683,1.488,.082,.306,.024);
    for (const s of both) box(finish,.696*s,.761,.689,.096,.16,.307,.034);
    box(m.ink,0,.74,.692,1.302,.042,.293);
    for (let i=0; i<52; ++i) {
      const x = (i - 25.5)*.0246;
      box(m.satin,x,.765,.696,.0233,.027,.246);
      if (i !== 51 && i%7 !== 1 && i%7 !== 4)
        box(m.piano,x+.0123,.789,.642,.0148,.036,.152);
    }
    box(m.cabernet,0,.805,.568,1.295,.018,.014);
    box(finish,0,.863,.558,1.296,.104,.032,.013);
    box(m.gold,0,.903,.579,1.284,.005,.006);
    box(m.bronze,0,.847,.579,.112,.014,.004);
    musicDesk(finish);
    for (const x of [-.621,.621]) {
      box(finish,x,.381,.684,.099,.574,.097,.023);
      disc(m.gold,x,.112,.684,.055,.072);
      ball(m.bronze,x,.047,.684,.046,.046,.033,8);
    }
    disc(finish,-.378,.374,-1.018,.058,.578,.058,1.27,10);
    disc(m.gold,-.378,.099,-1.018,.062,.089);
    ball(m.bronze,-.378,.046,-1.018,.045,.046,.033,8);
    box(finish,0,.144,.424,.267,.055,.141,.016);
    for (const s of both) rod(m.gold,[s*.103,.148,.386],[s*.133,.666,.339],.021);
    for (const s of [-1,0,1]) box(m.gold,s*.051,.105,.544,.029,.023,.14,.009,-.115);
    box(finish,0,.404,1.179,.61,.114,.357,.041);
    box(white ? m.linen : m.wenge,0,.48,1.179,.653,.087,.389,.042);
    for(const s of both) {
      disc(m.gold,.289*s,.373,1.179,.025,.027);
      for(const j of [-1,0,1]) ball(m.bronze,.172*j,.522,1.179+.083*s,.009,.003,.009,6);
    }
    for (const a of both) for (const b of both)
      box(finish,.257*a,.181,1.179+.127*b,.048,.355,.048);
  }

  function curvedSofa(x: number, z: number, heading: number, radius: number, halfAngle: number,
    mat = m.boucle, accent = m.ochre) {
    place(x,0,z,heading,() => {
      const r = radius;
      const theta = (u: number) => halfAngle * u;
      const trim = (a: number, y: number, out: number): Vec3 =>
        [(r+out)*Math.sin(a),y,r-(r+out)*Math.cos(a)];
      const arc = (fabric: THREE.Material, section: [number,number][], inset = 0) =>
        turn(fabric,0,0,r,section.map(([offset,y]) => [r+offset,y]),1,30,2*(halfAngle-inset),pi-halfAngle+inset);
      arc(m.wenge,[[.283,.032],[.283,.157],[-.287,.157],[-.287,.032],[.283,.032]],.038);
      arc(m.gold,[[.335,.137],[.335,.152],[-.334,.152],[-.334,.137],[.335,.137]],.017);
      arc(mat,[[.419,.12],[.481,.196],[.481,.292],[-.443,.292],[-.481,.24],[-.463,.166],[-.413,.122],[.419,.12]]);
      arc(mat,[[.363,.272],[.371,.377],[.316,.443],[-.328,.452],[-.434,.429],
        [-.473,.392],[-.481,.337],[-.454,.278],[.363,.272]]);
      arc(mat,[[.465,.213],[.5,.694],[.489,.809],[.442,.873],[.379,.89],[.319,.876],
        [.271,.826],[.213,.441],[.217,.32],[.465,.213]]);
      tube(mat,samples(32,t => trim(theta(2*t-1),.426,-.43)),.011,38);
      tube(mat,samples(32,t => trim(theta(2*t-1),.88,.429)),.009,38);
      for (const s of both) {
        const a = theta(s);
        const [x,,z] = trim(a,.331,0);
        place(x,0,z,a,() => {
          const arm = new RoundedBoxGeometry(.248,.751,.978,2,.103);
          const p = arm.getAttribute('position');
          for (let i=0;i<p.count;++i) {
            const progress = (p.getZ(i)+.489)/.978;
            p.setY(i,(p.getY(i)+.3755)*(1-.247*progress*progress));
          }
          add(mat,arm,0,.129,.002);
          box(mat,-.031*s,.307,.012,.243,.284,.912,.09);
        });
        for (let i = 0; i < 2; ++i) {
          const angle = s * Math.max(.115,halfAngle-(.384+.466*i)/r);
          const [u,,v] = trim(angle,.643,.052);
          place(u,0,v,angle-.147*s,() => cushion(i ? m.linen : accent,0,.663,.004,.471,.439,.176,-.231,-.193*s+.25*i));
        }
      }
    });
  }

  function pleatedPendant(x: number, bottom: number, z: number, ceiling: number) {
    place(x,bottom,z,0,() => {
      rod(m.bronze,[0,.468,0],[0,ceiling-bottom,0],.029);
      disc(m.bronze,0,ceiling-bottom-.021,0,.153,.042);
      disc(m.gold,0,.68,0,.267,.047);
      const profile = (t: number, high: boolean, offset: number): Vec3 => {
        const a = pi*2*t, pleat = Math.cos(15*a);
        const radius = high ? .26+.012*pleat+offset : .856+.093*pleat+offset;
        const edge = .076*Math.sin(15*a/2)**2;
        return [radius*Math.cos(a),high?.688:edge,radius*Math.sin(a)];
      };
      strip(m.wenge,150,(t,high) => profile(1-t,high,0));
      strip(m.gold,150,(t,high) => profile(t,high,-.013));
      tube(m.gold,samples(150,t => profile(t,false,-.008)).slice(0,-1),.009,180,true);
      disc(m.glow,0,.128,0,.623,.026,.623,1,48);
      for (let i=0; i<17; ++i) {
        const a = i*2.399963, r = .155*Math.sqrt(i);
        disc(m.wick,r*Math.cos(a),.107,r*Math.sin(a),.024,.015,.024,1,8);
      }
    });
  }

  function starPendant(x: number, z: number, ceiling: number) {
    rod(m.bronze,[x,ceiling-.709,z],[x,ceiling,z],.026);
    disc(m.wenge,x,ceiling-.079,z,.125,.153);
    disc(m.bronze,x,ceiling-.709,z,.103,.159);
    for (let i=0;i<9;i++) {
      place(x,ceiling-.703,z,i*2*pi/9,() => {
        const r = i%2 ? 1.312 : .94;
        rod(m.bronze,[0,.031,0],[r,-.093,0],.017);
        ball(m.gold,r,-.085,0,.17,.041,.093,14,0,.193);
        ball(m.glow,r,-.117,0,.123,.035,.066,12,0,.198);
      });
    }
  }

  function floorLamp(x: number, z: number) {
    disc(m.bronze,x,.024,z,.203,.047);
    disc(m.gold,x,.643,z,.021,1.233);
    for(let i=0; i<5; ++i) {
      const y = .176+i*.223;
      ball(m.satin,x,y,z,.127,.126,.127,12);
      ball(m.bronze,x,y,z+.12,.022,.022,.007,8);
    }
    disc(m.glow,x,1.345,z,.363,.324,.363,.321,30);
    ring(m.gold,x,1.184,z,.364,.009);
    disc(m.wenge,x,1.523,z,.053,.033);
  }

  function placeSetting(x: number, y: number, z: number, angle: number,
    course: 'formal' | 'breakfast' | 'waffle' | 'dimSum' = 'formal') {
    place(x,y,z,angle,() => {
      const formal=course==='formal';
      disc(m.satin,0,.011,0,.127,.021,.127,1.174,20);
      disc(m.washed,0,.023,0,.098,.007,.098,1,16);
      if (formal) {
        ring(m.gold,0,.022,0,.149,.002,.149,false,22);
        disc(m.satin,0,.031,0,.083,.015,.083,1.272,16);
        ring(m.aqua,0,.039,0,.096,.002,.096,false,20);
      }
      if(formal || course==='breakfast') {
        const h=formal?.051:.039;
        box(m.silk,0,h,.002,.087,.027,.196,.014);
        box(m.gold,0,h+.016,.019,.093,.004,.026);
        if (formal) {
          box(m.linen,-.011,h+.015,-.027,.063,.004,.121);
          box(m.silk,.008,h+.018,-.031,.055,.003,.114);
          ball(m.gold,0,h+.024,.019,.011,.006,.011,8);
        }
      }
      if(course!=='dimSum') {
        for (const s of both) {
          box(m.silver,.172*s,.006,.031,.012,.009,.202);
          if (formal && s<0) {
            box(m.silver,-.172,.011,-.061,.028,.008,.028);
            for(let i=0;i<4;++i) box(m.silver,-.184+.008*i,.013,-.094,.004,.005,.044);
          } else box(m.silver,.172*s,.011,-.076,formal?.018:.029,.007,.066);
        }
      }
      if (formal) {
        f.wineGlass(.147,0,-.174);
        f.wineGlass(.237,0,-.136,true);
        box(m.silver,.209,.006,.021,.01,.009,.154);
        ball(m.silver,.209,.012,-.075,.019,.006,.036,9,.046);
      }
    });
  }

  return { grandPiano, curvedSofa, pleatedPendant, starPendant, floorLamp, placeSetting };
}
export type Salon = ReturnType<typeof salon>;
