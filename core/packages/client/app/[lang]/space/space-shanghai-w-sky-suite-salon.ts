import type { Material } from 'three';
import { both, soffit, type Suite } from './space-shanghai-w-sky-suite-kit';

const pi = Math.PI;

// Wire bases share a pinched waist, with the ribs splayed in opposite
// directions at the two sprung rings.
function wire(k: Suite, h: number, r: number, r0: number) {
  const { m, rod, ring } = k;
  ring(m.piano,0,.018,0,r0,.012,r0,false,16);
  ring(m.piano,0,h-.004,0,r,.014,r,false,16);
  for (let i=0; i<14; ++i) {
    const t = i*pi/7;
    const a = r*.551*Math.cos(t), b = r*.551*Math.sin(t);
    rod(m.piano,[r0*Math.cos(t-.27),.016,r0*Math.sin(t-.27)],[a,h*.513,b],.009,.008,false);
    rod(m.piano,[a,h*.513,b],[r*Math.cos(t+.22),h,r*Math.sin(t+.22)],.009,.008,false);
  }
}

export function chair(k: Suite, paint: Material) {
  const { m, turn, ball, box } = k;
  wire(k,.321,.349,.343);
  turn(paint,0,.004,0,[[.273,.314],[.428,.369],[.49,.556],[.491,.784],[.461,.868],
    [.382,.857],[.346,.731],[.298,.491],[.292,.349]],.981,18,3.52,pi-1.76);
  ball(paint,0,.399,.034,.427,.118,.407,12);
  box(m.pattern,.041,.628,-.207,.424,.419,.137,.067,-.216,.194);
}

function settle(k: Suite) {
  const { m, box, bar, place, rod } = k;
  for (const x of [-1.163,1.163]) for (const z of [-.29,.29]) {
    rod(m.piano,[x,.18,z],[x*1.058,.009,z*1.19],.052,.035,false);
  }
  box(m.mauve,0,.245,0,2.737,.195,.893,.047);
  box(m.mauve,0,.51,-.398,2.756,.666,.238,.082,-.085);
  for (const side of both) {
    box(m.mauve,side*1.304,.454,.023,.214,.539,.901,.077);
    box(m.mauve,side*.593,.393,.067,1.187,.212,.756,.079);
    bar(m.mink,side*.593,.398,.445,1.125,.009,.009);
    for (let i=0; i<2; ++i) {
      const fill = i ? m.pattern : m.duvet;
      place(side*(.648+i*.359),.684+i*.029,-.103+i*.116,side*(.034+i*.343),()=>{
        box(fill,0,0,0,.447,.469,.186,.087,-.253,side*(.099-i*.214));
        if (!i) {
          for (let j=-3;j<=3;++j) {
            // Narrow woven stripes sit on the sloped front of the cushion.
            const x=j*.046;
            rod(m.mauve,[x,-.144,.138],[x,.147,.061],.009,.005,false);
          }
        }
      });
    }
  }
}

function drinks(k: Suite, x:number, z:number, y:number) {
  const { m, place, bar, coin, turn, ball } = k;
  place(x,y,z,.17,()=>{
    bar(m.gold,0,.019,0,.363,.032,.212);
    for (const sign of both) {
      const u = sign*.107;
      coin(m.shell,u,.042,.014,.064,.014);
      turn(m.duvet,u,.049,.014,[[.036,0],[.051,.083],[.046,.08],[.038,.024]],1,10);
      coin(m.walnut,u,.108,.014,.041,.008,10);
      k.ring(m.gold,u+sign*.056,.093,.015,.023,.006,.024,true,10);
    }
    coin(m.gold,.01,.054,-.037,.017,.026,8);
    ball(m.mauve,.01,.083,-.037,.021,.022,.022,6);
  });
}

function tables(k: Suite) {
  const { m, bar, place, rod, turn, coin, ball } = k;
  bar(m.piano,0,.131,0,1.158,.234,1.054);
  bar(m.nero,0,.307,0,1.512,.234,1.431);
  for (const [x0,z0,x1,z1] of [[-.752,-.52,-.14,-.227],[-.14,-.227,.471,.714],
    [.65,-.712,.205,.164],[-.307,-.295,-.754,.379]]) {
    rod(m.mink,[x0,.425,z0],[x1,.425,z1],.003,.004,false);
  }
  place(.418,.426,.292,.26,()=>{
    bar(m.fuchsia,0,.019,0,.339,.037,.241);
    bar(m.duvet,0,.057,-.018,.296,.036,.221);
    bar(m.gold,.11,.078,-.019,.032,.008,.205);
  });
  drinks(k,-.327,.366,.426);
  // Bell jar with an independent rim, neck, handle and gilded citrus.
  coin(m.silver,-.11,.439,-.254,.157,.028,16);
  turn(m.glass,-.11,.456,-.254,[[.145,0],[.145,.188],[.119,.24],[.073,.278],[.016,.293]],1,16);
  ball(m.gold,-.11,.765,-.254,.026,.029,.026,8);
  for (let i=0;i<4;++i) ball(m.gold,-.11+.054*Math.sin(i*2.12),.514+(i===3?.07:0),
    -.254+.051*Math.cos(i*2.12),.049,.046,.045,7);
}

function salon(k: Suite) {
  const { m, bar, view, place, turn, coin, box } = k;
  view(.241,21.36,()=>{
    bar(m.sand,0,.008,.031,8.493,.016,4.239);
    for (const sign of both) {
      bar(m.mink,0,.017,sign*2.032+.031,8.327,.003,.011);
      bar(m.mink,sign*4.16,.017,.031,.012,.003,4.06);
      place(sign*3.639,.016,.017,sign*pi/2,()=>settle(k));
      place(sign*1.899,.016,.011,.056*sign,()=>tables(k));
      place(sign*1.778,.016,-1.589,sign*.241,()=>chair(k,m.mink));
      for (const side of both) place(sign*1.926+side*.644,.016,1.375+side*.193,0,()=>{
        wire(k,.369,.241,.19);
        coin(m.mink,0,.399,0,.271,.116,18,.254);
        k.ball(m.mink,0,.446,0,.269,.048,.267,12);
      });
    }
  });
  for (const a of [-.024,.121,.376]) view(a,24.785,()=>{
    coin(m.piano,0,.561,0,.326,.033,21);
    for (const s of both) bar(m.piano,s*.233,.273,0,.019,.538,.039);
    bar(m.piano,0,.023,0,.489,.034,.238);
    turn(m.gold,.589,.01,.062,[[.151,0],[.19,.04],[.213,.273],[.186,.354],[.134,.384],[.108,.381]],1,13);
    coin(m.piano,.589,.387,.062,.109,.012);
  });
  // Globe lamp in the corner beside the window seat.
  view(.466,23.485,()=>{
    coin(m.gold,0,.026,0,.26,.049,15);
    coin(m.gold,0,.727,0,.023,1.361,9);
    turn(m.piano,0,1.411,0,[[.341,0],[.334,.108],[.267,.205],[.132,.291],[.019,.312]],1,18);
    coin(m.wick,0,1.402,0,.329,.016,16);
    box(m.fuchsia,.29,.303,-.751,.492,.597,.491,.068);
  });
}

function dining(k: Suite) {
  const { m, view, bar, coin, place, rod, ring, turn, ball } = k;
  view(-.385,22.29,()=>{
    coin(m.nero,0,.043,0,.509,.082,24);
    coin(m.gold,0,.399,0,.23,.639,20,.36);
    coin(m.nero,0,.752,0,1.115,.088,38);
    ring(m.gold,0,.743,0,1.117,.01,1.117,false,38);
    for (let i=0;i<6;++i) place(0,0,0,i*pi/3,()=>{
      place(0,0,1.439,pi,()=>{
        for (const x of both) for (const z of both) {
          rod(m.piano,[x*.198,.426,z*.188],[x*.237,.006,z*.245],.029,.022,false);
        }
        coin(m.mauve,0,.452,0,.303,.127,16);
        turn(m.mink,0,0,0,[[.258,.466],[.289,.671],[.324,.829],[.289,.842],[.242,.689],[.231,.472]],
          1,10,2.614,pi-1.307);
      });
      coin(m.gold,0,.804,.836,.18,.014,14);
      coin(m.duvet,0,.823,.836,.148,.021,16,.111);
      bar(m.mink,0,.846,.852,.132,.024,.196);
      for (const s of both) {
        bar(m.silver,s*.221,.813,.839,.014,.012,.201);
        bar(m.silver,s*.221,.815,.726,.029,.009,.064);
      }
      coin(m.glass,-.205,.862,.586,.006,.116,7);
      coin(m.silver,-.205,.804,.586,.037,.011,9);
      turn(m.glass,-.205,.907,.586,[[.006,0],[.058,.052],[.041,.124]],1,10);
    });
    turn(m.gold,0,.796,0,[[.101,0],[.161,.131],[.081,.279],[.091,.303]],1,14);
    for (let i=0;i<9;++i) {
      const a=i*2.399;
      const x=.121*Math.cos(a), z=.148*Math.sin(a);
      rod(m.leaf,[x*.27,1.047,z*.22],[x,1.215+i*.015,z],.009,.008,false);
      ball(m.pattern,x,1.217+i*.015,z,.059,.06,.058,7);
    }
    coin(m.gold,0,soffit-.016,0,.194,.029,16);
    for (let i=0; i<7; ++i) {
      const a=i*2.37,h=2.014+i*.107,x=.417*Math.cos(a),z=.417*Math.sin(a);
      rod(m.piano,[x*.196,soffit-.022,z*.196],[x,h+.139,z],.014);
      coin(m.gold,x,h+.126,z,.052,.131,9);
      ball(m.wick,x,h,z,.106,.124,.106,9);
    }
  });
}

function pantry(k: Suite) {
  const { m, bar, spot, place, coin, turn, box, rod, span } = k;
  span([-8.758,8.391],[-6.019,7.424],width => {
    bar(m.walnut,0,1.58,0,width,3.16,.188);
    bar(m.gold,0,3.184,0,width,.067,.171);
    bar(m.nero,0,.446,.454,width-.011,.892,.694);
    bar(m.shell,0,.923,.446,width+.042,.068,.73);
    for (let i=-2;i<=2;++i) {
      bar(m.walnut,i*.518,.473,.829,.5,.734,.036);
      bar(m.gold,i*.518,.768,.868,.213,.019,.036);
    }
    for (const y of [1.712,2.228,2.739]) {
      bar(m.gold,0,y,.211,width-.038,.034,.315);
      bar(m.wick,0,y-.023,.193,width-.072,.013,.043);
      for (let i=0;i<7;++i) {
        const x= .248*i-.73;
        coin(i%2 ? m.leaf : m.gold,x,y+.143,.212,.066,.246,9);
        coin(m.piano,x,y+.311,.212,.031,.093,8);
      }
    }
    bar(m.piano,-.734,1.224,.438,.514,.547,.416);
    coin(m.gold,-.734,1.525,.469,.142,.066,11);
    bar(m.silver,-.734,1.406,.697,.444,.156,.155);
    bar(m.silver,-.734,1.012,.684,.426,.039,.211);
    for (const s of both) coin(m.duvet,-.734+s*.083,1.089,.711,.053,.107,9,.036);
    for (let i=0;i<4;++i) coin(m.duvet,.444+i*.17,1.016,.511,.061,.115,9,.038);
  });
  // Powder room tucked behind the back bar with a sliding door in its return.
  bar(m.walnut,-3.407,1.671,8.109,2.621,3.34,.121);
  bar(m.walnut,-4.692,1.671,9.645,.123,3.34,3.111);
  bar(m.walnut,-2.16,1.671,8.532,.115,3.34,.754);
  bar(m.walnut,-2.16,1.671,10.194,.115,3.34,.762);
  bar(m.walnut,-2.16,2.883,9.358,.113,.976,.948);
  bar(m.gold,-2.081,1.11,8.837,.052,.557,.048);
  bar(m.shell,-3.43,.016,9.192,2.402,.032,2.106);
  bar(m.nero,-3.42,.841,8.496,2.369,.112,.582);
  coin(m.shell,-3.519,.978,8.57,.203,.165,18,.157);
  rod(m.silver,[-3.243,.878,8.454],[-3.243,1.177,8.454],.032);
  rod(m.silver,[-3.25,1.151,8.454],[-3.452,1.151,8.466],.026);
  bar(m.silver,-3.47,1.858,8.201,1.459,1.323,.044);
  box(m.duvet,-3.498,.326,10.267,.431,.654,.298,.06);
  box(m.duvet,-3.498,.311,9.973,.444,.356,.666,.11);
  box(m.shell,-3.498,.501,9.938,.452,.048,.558,.018);
  spot(-3.55,9.24);

  // Long faceted island opposite a recessed illuminated back bar.
  place(-2.649,0,6.201,-.116,()=>{
    bar(m.nero,0,.492,0,4.359,.984,.727);
    bar(m.gold,0,.112,-.385,4.376,.123,.047);
    for (let i=0; i<11; ++i) {
      place(.394*(i-5),.557,-.382,i%2?.18:-.18,()=>{
        bar(i%3?m.gold:m.tin,0,0,0,.401,.747,.034);
      });
    }
    bar(m.shell,0,1.028,0,4.612,.108,.918);
    for (let i=-1;i<=1;++i) {
      const x=i*1.099;
      coin(m.piano,x,.023,-.969,.242,.041,14);
      coin(m.gold,x,.384,-.969,.035,.732,10);
      k.ring(m.gold,x,.249,-.969,.174,.014,.174,false,12);
      coin(m.mauve,x,.759,-.969,.242,.123,17);
      coin(m.gold,x,soffit-.02,0,.094,.033,11);
      coin(m.gold,x,2.756,0,.012,1.214,8);
      turn(m.piano,x,2.108,0,[[.227,.02],[.167,.194],[.039,.276]],1,11);
      coin(m.wick,x,2.119,0,.207,.016,12);
    }
    drinks(k,-1.539,.035,1.084);
    coin(m.gold,1.64,1.218,.074,.118,.268,14,.079);
    for (const s of both) coin(m.leaf,1.638+s*.046,1.407,.076,.025,.168,8);
    for (const x of [.488,.695]) {
      coin(m.glass,x,1.151,.077,.057,.139,10,.04);
      coin(m.gold,x,1.146,.077,.04,.112,10,.039);
    }
  });
  bar(m.nero,-3.391,.464,7.801,2.64,.921,.481);
  bar(m.shell,-3.391,.964,7.781,2.724,.079,.531);
  for (const h of [1.587,2.146,2.71]) {
    bar(m.gold,-3.396,h,7.889,2.408,.042,.283);
    bar(m.wick,-3.396,h-.031,7.897,2.346,.016,.043);
    for (let j=-3;j<=3;++j) {
      const x=-3.402+j*.293;
      coin(j%2?m.leaf:m.piano,x,h+.186,7.858,.071,.323,9);
      coin(j%2?m.piano:m.gold,x,h+.364,7.858,.038,.077,8);
      coin(m.duvet,x,h+.179,7.858,.072,.094,9);
    }
  }
}

export function gathering(k: Suite) {
  salon(k);
  dining(k);
  pantry(k);
}
