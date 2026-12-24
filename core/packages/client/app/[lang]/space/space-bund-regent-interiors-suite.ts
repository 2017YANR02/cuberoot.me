import { amenities } from './space-bund-regent-interiors-amenities';
import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import type { GuestFixtures } from './space-bund-regent-interiors-guest';
import type { Salon } from './space-bund-regent-interiors-salon';

// Coordinates picked on the published 1080-pixel CCD plan. Register the
// 100-pixel bays with the 4.8 m mullion rhythm used by the tower exterior.
const plan = (points: Plan): Plan => points.map(([x,z]) => [4+(x-540)*.048,-1+(z-287)*.048]);
const perimeter = plan([
  [288,60],[133,66],[113,72],[98,86],[90,105],[86,129],[66,221],[67,330],
  [34,330],[24,354],[19,378],[21,395],[30,410],[42,426],[57,437],[76,451],[100,458],
  [196,446],[198,461],[294,461],[390,461],[490,461],[590,461],[690,461],[788,461],
]);
const plate = [...perimeter,...plan([[788,293],[390,293],[390,256],[288,256]])];
const height = 3.55;

export function penthouse(k: Studio, f: Furniture, guest: GuestFixtures, salon: Salon) {
  const { m, place, box, tone, disc, turn, ring, rod, ball, deck, span, coving, pane } = k;
  const { drape, shutter, glazing, armchair, books, lamp, pedestal, blooms, fruit, spotlight, teaCup,
    wineGlass, candles, diningChair, bottle } = f;
  const { grandPiano, curvedSofa, floorLamp, starPendant, pleatedPendant, placeSetting } = salon;
  const { washTray, towelRoll } = amenities(k);
  const { kingBed, shower, tub, robes, toilet, minibar } = guest;
  const h = height;

  function partition(a: Point, b: Point, mat = m.washed, d = .137) {
    span(a,b,w => {
      box(mat,0,h/2,0,w,h,d);
      box(m.wenge,0,.067,0,w,.132,d+.021);
      box(m.gold,0,.137,0,w,.009,d+.026);
      box(m.bronze,0,h-.044,0,w,.078,d+.018);
    });
  }
  function opening(a: Point, b: Point, wainscot = m.wenge) {
    span(a,b,w => {
      box(wainscot,0,h-.374,0,w,.75,.199);
      box(m.bronze,0,h-.746,0,w,.032,.223);
      for (const s of both) {
        box(wainscot,s*(w*.5-.051),1.423,0,.11,2.848,.216);
        box(m.gold,s*(w*.5-.117),1.404,0,.015,2.802,.157);
      }
    });
  }
  function column(x: number, z: number, mat = m.shell, d = .322) {
    disc(mat,x,h/2,z,d,h,d,1,32);
    disc(m.bronze,x,.076,z,d+.014,.152,d+.014,1,32);
    disc(m.gold,x,.159,z,d+.018,.015,d+.018,1,32);
    disc(m.washed,x,h-.096,z,d+.038,.193,d+.038,1,32);
  }

  function envelope() {
    deck(m.oak,plate,0,true,.389);
    deck(m.plaster,plate,h,false,.59);
    for (let i=1; i<perimeter.length; ++i) {
      const a = perimeter[i-1], b = perimeter[i];
      span(a,b,w => {
        glazing(w,h,w>6.2?4:w>3.05?2:1,m.bronze,i===1);
        box(m.bronze,0,1.093,0,w,.041,.091);
        box(m.gold,0,1.116,0,w,.006,.094);
        box(m.smoke,0,4.101,0,w+.018,1.103,.152);
        box(m.bronze,0,4.135,0,w,.036,.18);
        box(m.wenge,0,h-.075,-.057,w,.15,.126);
        if (w>3.09) {
          for (const s of both) {
            const u = s*(w*.5-.217);
            drape(u,-.176,.426,h-.078,i>=21 ? m.grey : m.silk,6);
            if (i>=21 && i<=23) shutter(s*(w*.5-.177),-.263,.356,h-.066,m.wenge);
          }
        }
      });
    }
    partition([-8.096,-11.896],[-8.096,-2.488],m.shell);
    partition([-8.096,-2.488],[-3.192,-2.488],m.wenge);
    partition([-3.192,-2.488],[-3.192,-.712],m.wenge);
    partition([15.904,-.712],[15.904,7.352],m.wenge);
    partition([11.152,-.712],[15.904,-.712],m.walnut);
  }

  function master() {
    // The headboard and the double stone vanity share a thick central spine.
    partition([-12.259,-11.664],[-12.259,-6.135],m.maple,.234);
    opening([-12.259,-6.135],[-12.259,-4.699],m.walnut);
    partition([-17.854,-4.508],[-15.512,-4.508],m.wenge);
    opening([-15.512,-4.508],[-13.648,-4.508]);
    partition([-13.648,-4.508],[-8.094,-4.508],m.wenge);
    partition([-13.636,-4.479],[-13.636,-2.487],m.maple);
    partition([-13.636,-2.488],[-8.1,-2.488],m.maple);
    place(-12.397,0,-8.065,pi/2,() => {
      for (let i = -4; i<=4; ++i) {
        tone(1-.018*Math.abs(i),() => box(m.maple,.383*i,h/2,.018,.375,h-.145,.039));
        box(m.gold,.383*i-.19,h/2,.026,.011,h-.177,.038);
      }
      kingBed(true,m.grey);
    });
    disc(m.pearl,-15.292,.018,-8.022,2.328,.036,2.399,1,48);
    curvedSofa(-15.139,-8.076,pi/2,1.09,.889,m.boucle,m.grey);
    armchair(-16.427,-9.717,-.664,m.boucle,.989,m.linen);
    pedestal(-16.164,-8.117,.407,.389,m.wenge);
    pedestal(-15.964,-7.572,.272,.545,m.shell);
    books(-16.181,.394,-8.141,2);
    fruit(-15.896,.552,-7.58);
    wineGlass(-16.099,.554,-7.56);
    shutter(-12.902,-11.454,.564,h-.166,m.maple);
    drape(-14.96,-11.291,.347,h-.159,m.silk,6);
    column(-12.744,-11.156,m.shale,.234);
    // Travelling bar beside the bedroom entrance, with a cylindrical case.
    place(-13.177,0,-5.133,0,() => {
      disc(m.wenge,0,.489,0,.77,.973,.478,1,32);
      disc(m.gold,0,.967,0,.79,.03,.49,1,32);
      disc(m.shell,0,1.006,0,.812,.059,.521,1,32);
      turn(m.glass,-.251,1.045,0,[[.321,0],[.321,.763]]);
      for (const level of [1.076,1.45,1.817]) {
        disc(m.mirror,-.251,level,0,.317,.027);
        ring(m.gold,-.251,level,0,.321,.018);
      }
      for (let i=0;i<5;++i) {
        const a = i*2*pi/5;
        wineGlass(-.251+.211*Math.cos(a),1.468,.21*Math.sin(a));
        bottle(-.255+.191*Math.sin(a),1.095,.19*Math.cos(a),.241,i%2?m.bronze:m.tea);
      }
      blooms(.389,1.037,-.081,.139,26);
    });
    coving(-14.858,-7.969,h-.04,4.65,6.6,m.washed,.113,.084);
    for (const z of [-10.55,-6.22]) spotlight(-13.844,h,z);
  }

  function vanity(x: number) {
    // Cut the two bowls through the stone. The drop, rolled edge, brass
    // controls and silver wastes remain visible from seated eye height.
    const hole = (t: number): Point => {
      const a = t*2*pi;
      const curve = (v: number) => Math.abs(v)<1e-6 ? 0 : Math.sign(v)*Math.pow(Math.abs(v),.39);
      return [.341*curve(Math.cos(a)),.146*curve(Math.sin(a))];
    };
    place(x,0,0,0,() => {
      box(m.shell,0,.712,.555,1.292,.112,.621,.015);
      const rim = samples<Point>(32,t => {
        const [u,v] = hole(t);
        return [u,.596+v];
      }).slice(0,-1);
      k.slab(m.shell,[[-.644,.25],[.644,.25],[.644,.862],[-.644,.862]],.766,.129,[rim]);
      k.strip(m.satin,32,(t,high) => {
        const [u,v] = hole(t);
        return [u*(high?1:.839),high?.894:.769,.596+v*(high?1:.721)];
      });
      box(m.satin,0,.765,.596,.639,.01,.246);
      disc(m.shale,0,.771,.61,.038,.007);
      disc(m.gold,0,.778,.61,.031,.009);
      box(m.bronze,0,1.001,.375,.053,.221,.056,.01);
      box(m.gold,0,1.11,.476,.053,.022,.245,.008);
      box(m.bronze,0,1.087,.582,.047,.031,.033,.007);
      for (const s of both) {
        disc(m.bronze,.127*s,.918,.372,.034,.048);
        disc(m.gold,.127*s,.952,.372,.043,.021);
        box(m.gold,.156*s,.964,.372,.08,.013,.019,.005);
      }
      ring(m.gold,0,1.771,.35,.463,.039,.463,true,48);
      ring(m.wick,0,1.771,.372,.423,.013,.423,true,48);
      // Both front faces are on x=-1131.23 after the hotel translation.
      k.add(m.spa,new THREE.CircleGeometry(.413,56),0,1.771,.38);
      rod(m.bronze,[0,2.247,.355],[0,h,.355],.021);
      washTray(-.499,.896,.475,pi/2);
      box(m.silk,.481,.928,.546,.208,.064,.236,.029);
      box(m.duvet,.469,.985,.553,.195,.058,.223,.028);
      for (let i=0;i<3;++i) towelRoll((i-1)*.178,.566,.531,.078,.357);
      box(m.shale,0,.463,.55,1.053,.051,.484);
      box(m.glow,0,.61,.396,.877,.022,.019);
    });
  }

  function spa() {
    box(m.terrazzo,-10.161,.012,-8.134,4.041,.024,7.043);
    partition([-9.494,-10.302],[-8.146,-10.302],m.shell);
    partition([-9.491,-10.305],[-9.491,-9.95],m.shell);
    place(-9.968,.025,-11.037,0,() => tub(m.shell,false));
    // Private screen between the stone bath and the outside curtain wall.
    place(-9.062,.024,-11.527,.251,() => {
      pane(0,.99,0,1.229,1.97);
      for (const x of [-.62,.62]) box(m.bronze,x,.992,0,.024,1.986,.039);
      for (const y of [.037,.775,1.978]) box(m.bronze,0,y,0,1.261,.026,.042);
      for (const x of [-.053,.053]) box(m.bronze,x,1.698,0,.023,.573,.027);
      box(m.bronze,0,1.425,0,.122,.024,.03);
    });
    pedestal(-10.027,-10.257,.193,.49,m.wenge);
    candles(-10.014,.493,-10.26,.116);
    armchair(-11.285,-10.899,-.49,m.boucle,.935);
    // Two separate circular mirrors frame a recessed seated dressing table.
    place(-12.11,0,-8.084,-pi/2,() => {
      box(m.shale,0,h/2,.024,3.828,h,.097);
      for (const a of both) {
        const x = a * 1.198;
        box(m.shell,x,h/2,.156,1.318,h,.266);
        vanity(x);
      }
      box(m.mirror,0,1.884,.084,1.038,3.236,.023);
      box(m.shell,0,.79,.379,1.082,.091,.614,.021);
      for (const s of both) {
        box(m.bronze,s*.432,1.933,.111,.022,1.226,.021);
        ball(m.glow,s*.435,2.004,.193,.091,.187,.101,12);
      }
      diningChair(0,.877,pi,m.boucle);
      bottle(.311,.839,.406,.206,m.bronze);
      turn(m.wenge,-.342,.838,.386,[[.055,0],[.091,.033],[.073,.213],[.032,.248],[.034,.284]]);
      for (let i=0; i<7; ++i) {
        const a = i*2.399963;
        const u=-.342+.199*Math.cos(a), v=1.35+.163*Math.sin(a*3), w=.38+.123*Math.sin(a);
        rod(m.walnut,[-.342,1.089,.385],[u,v,w],.006);
        for (let j=0;j<3;++j) {
          const x=u+.097*Math.sin(j*3.41), y=v+.085+j*.039;
          rod(m.walnut,[u,v,w],[x,y,w+.034],.004);
          ball(m.linen,x,y,w+.031,.012,.017,.012,6);
        }
      }
    });
    place(-8.775,.027,-8.551,pi/2,() => shower(m.shell));
    partition([-9.491,-7.806],[-8.125,-7.806],m.shell);
    // Cedar sauna with two tiers and guards around the stone heater.
    place(-8.84,.019,-6.733,pi/2,() => {
      box(m.maple,0,1.287,-.505,2.047,2.574,.124);
      box(m.walnut,0,2.56,.084,2.021,.087,1.098);
      box(m.walnut,0,.021,.089,2.061,.042,1.133);
      for (let i=0;i<14;++i) box(m.maple,0,.054,-.392+.074*i,2.003,.027,.061);
      box(m.glow,0,.847,-.396,1.917,.037,.026);
      box(m.wick,0,2.431,-.321,1.884,.036,.059);
      for (const u of [-.976,.976]) {
        box(m.maple,u,1.301,.073,.066,2.481,1.063);
        box(m.bronze,u,1.301,.66,.064,2.533,.047);
      }
      for (let i=0;i<17;++i) box(m.walnut,0,.079+i*.147,-.431,2.021,.008,.021);
      box(m.walnut,0,.32,-.304,1.993,.611,.298);
      for (let i=0; i<5; ++i) {
        box(m.maple,0,.639,-.369+i*.062,1.992,.055,.054,.012);
        box(m.maple,.353,.339,.027+i*.069,1.266,.047,.061,.012);
      }
      for (const x of [-.21,.876]) box(m.walnut,x,.213,.167,.061,.291,.33);
      for (const y of [1.026,1.187,1.348]) box(m.maple,0,y,-.367,1.876,.131,.073,.016);
      for (const x of [-.863,.863]) box(m.walnut,x,1.187,-.401,.056,.471,.047);
      for (let i=0;i<2;i++) box(m.duvet,.59,.703+.078*i,-.232,.387,.082,.236,.039);
      box(m.smoke,-.717,.272,.172,.416,.512,.42,.067);
      for (let i=0;i<10;++i)
        ball(m.shale,-.719+.125*Math.cos(i*2.4),.532+.028*Math.sin(4*i),.18+.119*Math.sin(i*2.4),.064,.048,.079,7);
      for (const u of [-.92,-.491]) box(m.walnut,u,.349,.388,.041,.572,.047);
      for (const y of [.196,.375,.557]) box(m.maple,-.728,y,.402,.505,.051,.027);
      disc(m.maple,.23,.767,-.233,.088,.189,.088,1.292);
      ring(m.gold,.23,.819,-.233,.109,.007);
      rod(m.walnut,[.259,.835,-.211],[.391,1.021,-.148],.021);
      pane(0,1.298,.652,2.02,2.551);
      box(m.gold,.276,1.173,.697,.024,.451,.047);
      for (const y of [.972,1.382]) box(m.gold,.276,y,.669,.018,.021,.081);
      box(m.bronze,0,2.571,.652,2.017,.044,.042);
      box(m.glow,0,2.46,-.308,1.943,.017,.029);
    });
    partition([-9.491,-5.64],[-8.145,-5.64],m.shell);
    place(-8.648,.024,-5.017,pi/2,toilet);
    place(-9.503,0,-5.067,pi/2,() => {
      box(m.frost,0,1.247,0,1.119,2.434,.031);
      box(m.bronze,.404,1.132,.032,.024,.297,.048);
      for (const x of [-.555,.555]) box(m.wenge,x,1.27,0,.032,2.54,.066);
      box(m.bronze,0,2.476,0,1.128,.041,.046);
    });
    place(-11.878,0,-4.374,0,robes);
    place(-9.464,0,-4.374,0,robes);
    for (const z of [-10.242,-8.106,-6.211]) spotlight(-10.29,h,z);
  }

  function privateLounge() {
    partition([-18.623,-4.173],[-15.54,-4.173],m.lacquer);
    partition([-17.844,-4.481],[-17.844,-4.131],m.wenge);
    partition([-13.664,-2.489],[-13.664,-.189],m.maple);
    partition([-18.62,-.861],[-16.263,-.861],m.shale);
    partition([-16.263,-.86],[-16.263,.818],m.shale);
    partition([-18.636,.768],[-16.243,.768],m.wenge);
    place(-17.973,.01,-.043,-pi/2,toilet);
    partition([-14.121,-.091],[-9.116,-.091],m.wenge);
    opening([-16.292,-.079],[-14.12,-.079]);
    disc(m.pearl,-16.556,.019,-2.626,1.613,.037,1.574,1,48);
    curvedSofa(-16.929,-3.541,0,1.326,.819,m.linen,m.cabernet);
    armchair(-17.451,-1.62,-2.28,m.boucle,.954,m.linen);
    pedestal(-16.491,-2.424,.414,.481,m.wenge,m.piano);
    books(-16.59,.481,-2.471,2);
    blooms(-16.349,.482,-2.466,.082,18);
    floorLamp(-18.142,-3.763);
    for (let i=0;i<4;i++) box(m.gold,-18.389+.847*i,1.711,-4.087,.013,3.385,.023);
    spotlight(-16.431,h,-3.021);
    box(m.maple,-11.331,.821,-1.911,3.154,1.631,.784,.047);
    box(m.shell,-11.338,1.651,-1.912,3.221,.055,.812);
    blooms(-11.313,1.68,-1.932,.202,37);
  }

  function livingRoom() {
    // The plan puts the piano on the round west end. Neither seating group
    // intersects the circular column next to the southern glazing.
    place(-19.548,.018,3.155,-.321,() => grandPiano(true));
    disc(m.rug,-12.689,.021,3.213,5.25,.041,3.119,1,72);
    curvedSofa(-15.942,3.069,-pi/2,1.824,1.104,m.boucle,m.grey);
    curvedSofa(-9.757,3.265,pi/2,1.473,1.018,m.boucle,m.ochre);
    for (const [x,z,yaw] of [[-13.742,5.327,-2.695],[-11.702,5.878,2.966],[-7.58,2.445,1.021]])
      armchair(x,z,yaw,m.boucle,1.056,m.grey);
    column(-12.721,5.643,m.shell,.304);
    column(-7.937,6.345,m.shell,.338);
    pedestal(-13.529,3.011,.79,.371,m.shell,m.walnut,.693);
    pedestal(-11.626,3.323,.511,.397,m.wenge,m.walnut,.458);
    books(-13.817,.377,3.275,3);
    books(-13.691,.377,2.712,2);
    blooms(-13.397,.376,3.02,.221,66);
    candles(-13.161,.377,2.636,.214);
    fruit(-11.704,.401,3.351);
    teaCup(-11.447,.401,3.203);
    for (const [x,z] of [[-14.443,2.053],[-10.912,5.469],[-8.876,2.013],[-15.89,5.088]]) {
      pedestal(x,z,.271,.551);
      candles(x,.552,z,.166);
    }
    floorLamp(-17.434,5.489);
    floorLamp(-8.923,4.936);
    place(-12.72,0,.837,.128,() => {
      disc(m.wenge,0,.386,0,1.14,.764,.44,1,34);
      disc(m.shell,0,.79,0,1.192,.06,.466,1,34);
      books(.692,.826,.084,3);
      blooms(-.628,.824,.04,.167,28);
      box(m.piano,0,1.583,-.211,2.692,1.473,.076,.035);
      box(m.ink,0,1.583,-.169,2.616,1.398,.008);
      box(m.smoke,0,.871,.161,1.475,.079,.095,.036);
    });
    starPendant(-12.808,3.109,h);
    for (const r of [5.446,5.553,5.642]) ring(r===5.553?m.glow:m.washed,-12.678,h-.071,3.153,r,.043,r*.584,false,72);
    for (const x of [-18.493,-15.991,-12.676,-9.511]) for (const z of [1.933,4.812]) spotlight(x,h,z);
  }

  function dining() {
    // Folded shade and breakfast china on the circular private dining table.
    const x = -5.209, z = 5.272;
    pedestal(x,z,1.019,.776,m.shell,m.wenge);
    pleatedPendant(x,2.117,z,h);
    for (let i=0;i<6;++i) {
      const a = pi*i/3;
      const u = Math.cos(a), v = Math.sin(a);
      armchair(x+1.349*u,z+1.349*v,a+pi/2,m.grey,.816);
      placeSetting(x+.772*u,.779,z+.772*v,a-pi/2);
    }
    blooms(x,.778,z,.156,31);
    candles(x+.321,.782,z+.041,.176);
    candles(x-.332,.782,z+.075,.16);
    column(-7.896,.898,m.shale,.219);
    partition([-8.112,-.027],[-6.161,-.027],m.maple);
    partition([-6.126,-.041],[-6.126,1.097],m.wenge);
    partition([-6.126,1.082],[-7.652,1.082],m.shale);
    place(-6.894,0,1.226,0,minibar);
    opening([-5.871,-.654],[-3.625,-.654]);
    partition([-5.871,-.671],[-6.24,-.671],m.wenge);
    partition([-3.625,-.671],[-3.143,-.671],m.wenge);
    place(-4.706,0,-2.376,0,() => {
      box(m.lacquer,0,1.497,0,1.772,2.994,.071);
      pedestal(0,.427,.476,.889,m.shell,m.wenge,.302);
      blooms(0,.892,.427,.294,69);
    });
  }

  function receptionHall() {
    const columns = [-3.2,1.6,6.4,11.2];
    const threshold = (x: number) => {
      partition([x,-.712],[x,1.738],m.wenge,.182);
      opening([x,1.739],[x,4.937]);
      partition([x,4.94],[x,7.353],m.wenge,.182);
    };
    for (const x of [-3.192,11.156]) threshold(x);
    for (let i=0; i<3; ++i) {
      const x = - .8 + i*4.8;
      partition([x-2.4,-.712],[x+2.4,-.712],m.wenge,.189);
      if (i===1) {
        box(m.shell,x,1.727,-.589,4.178,3.354,.067);
        for (const a of both) box(m.gold,x+1.815*a,1.64,-.541,.015,3.267,.024);
      } else for (const side of both) {
        box(m.walnut,x+.729*side,1.53,-.573,1.447,3.055,.093);
        box(m.maple,x+.729*side,1.537,-.516,1.293,2.859,.033);
        box(m.gold,x+.146*side,1.398,-.473,.021,.73,.04);
      }
      box(m.glow,x,.151,-.55,4.295,.017,.02);
    }
    for (const x of columns) {
      column(x,.061,m.shell,.287);
      column(x,6.849,m.shell,.281);
      box(m.bronze,x+.139,1.887,.368,.046,1.636,.054);
      for (const y of [1.381,2.381]) box(m.glow,x+.139,y,.4,.035,.426,.027);
    }
    box(m.pearl,3.957,.017,3.947,12.33,.034,5.426);
    for (const s of both) {
      const z = 3.924+s*1.768;
      for (const x of [-.547,.957,2.461,3.965,5.464,6.967,8.471,9.971])
        armchair(x,z,s===1?pi:0,m.linen,.969,m.grey);
      for (const x of [.209,3.22,6.224,9.214]) {
        box(m.wenge,x,.298,z,.512,.491,.671,.065);
        box(m.shell,x,.557,z,.544,.054,.69,.024);
        lamp(x,.586,z);
      }
    }
    for (const x of [1.813,3.318,4.824,6.331]) armchair(x,.548,0,m.grey,.87);
    pedestal(2.529,.471,.282,.532);
    pedestal(5.57,.471,.282,.532);
    armchair(10.293,3.374,pi/2,m.linen,.914,m.grey);
    armchair(10.293,4.444,pi/2,m.linen,.914,m.grey);
    coving(3.986,3.353,h-.08,12.307,6.168,m.washed,.21,.159);
    coving(3.986,3.353,h-.058,12.049,5.905,m.glow,.048,.116);
    coving(3.986,3.353,h-.065,11.901,5.738,m.bronze,.021,.129);
    for (const s of both) {
      box(m.shale,4,h-.022,3.422+s*2.511,10.892,.039,.102);
      for (let i=0;i<7;i++) spotlight(-1.124+i*1.696,h,3.422+s*1.919,.728);
    }
    // Pantry and sanitary room behind the recessed east door.
    partition([11.238,1.65],[14.048,1.65],m.walnut);
    partition([14.048,1.65],[14.048,6.07],m.shale);
    partition([14.048,-.703],[14.048,.216],m.shale);
    partition([12.476,-.706],[12.476,1.613],m.walnut);
    for (const x of [11.924,13.267]) {
      place(x,0,1.224,pi,toilet);
      box(m.shell,x,.779,-.333,.872,.234,.48,.026);
      box(m.mirror,x,1.643,-.633,.847,1.163,.018);
    }
    place(13.922,0,3.724,pi/2,minibar);
    place(12.688,0,6.924,pi,() => {
      box(m.wenge,0,.542,0,2.485,1.071,.44,.049);
      box(m.shell,0,1.081,0,2.51,.051,.453);
      blooms(-.553,1.111,0,.179,32);
      books(.443,1.111,0,3);
    });
  }

  place(0,42.7,0,0,() => {
    envelope();
    master();
    spa();
    privateLounge();
    livingRoom();
    dining();
    receptionHall();
  });
}
