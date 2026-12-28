import { corners, roundedPlan, localFace } from './space-shanghai-block';
import { both, radial, sector, soffit, type Suite } from './space-shanghai-w-sky-suite-kit';

function whirlpool(k: Suite) {
  const { m, view, bar, coin, slab, box, rod, ring } = k;
  view(-.381,24.428,()=>{
    const plan = localFace(0,0,0);
    const outline = (w:number,d:number,power:number) => corners(roundedPlan(plan,w*.5,d*.5,power,32));
    const outside = outline(2.425,2.239,6), inside = outline(2.094,1.831,5);
    slab(m.nero,outside,.047,.139);
    slab(m.nero,outside,.183,.462,[inside]);
    slab(m.gold,outline(2.437,2.251,6),.621,.026,[outline(2.319,2.136,9)]);
    slab(m.shell,outline(2.469,2.266,6),.648,.112,[outline(2.053,1.786,5)]);
    // Real basin liner and lip around the reflecting water.
    slab(m.shell,outline(2.092,1.821,5),.184,.466,[outline(1.943,1.669,4.8)]);
    slab(m.bath,outline(1.966,1.681,4.8),.589,.008);
    for (const q of both) {
      bar(m.nero,q*.981,.698,.036,.084,.085,.416);
      for (const v of [-.48,.412]) {
        rod(m.silver,[q*.949,.62,v],[q*1.029,.62,v],.066);
        rod(m.nero,[q*.94,.62,v],[q*.952,.62,v],.036);
      }
      box(m.mink,q*.417,.736,-.856,.392,.124,.133,.058,-.268);
    }
    for(let i=0;i<3;++i) {
      const z=1.824-i*.254;
      const top=.211+.155*i;
      bar(m.nero,0,(top+.026)*.5,z,1.924,top-.023,.253);
      bar(m.gold,0,top-.035,z+.127,1.916,.026,.015);
      bar(m.wick,0,top-.073,z+.126,1.848,.013,.012);
    }
    for (const q of both) coin(m.silver,1.121,.819,q*.12,.048,.122,10);
    rod(m.gold,[1.122,.76,0],[1.122,1.019,0],.036);
    rod(m.gold,[1.124,1.016,0],[.908,1.016,0],.036);
    rod(m.gold,[.919,1.019,0],[.919,.976,0],.036);
    coin(m.gold,.962,.784,.891,.076,.053);
    coin(m.duvet,.962,.844,.891,.041,.086,10,.05);
    for (const x of [.736,.594,.451]) coin(m.mauve,x,.819,.999,.035,.123,9);
    for (const z of [.461,.711]) rod(m.duvet,[-1.101,.843,z],[-.689,.843,z],.17,.17,true);
    // A small screen on a swivelling stem remains below the view line.
    bar(m.piano,-1.114,.915,-.237,.043,.302,.056);
    k.place(-1.117,1.102,-.277,-1.26,()=>{
      bar(m.piano,0,0,0,.371,.235,.039);
      bar(m.silver,0,-.102,.024,.198,.009,.016);
      ring(m.gold,.159,-.092,.021,.007,.002,.007,true,7);
    });
  });
}

function vanity(k: Suite) {
  const { m, bar, coin, pane, rod, ring, box, view, turn } = k;
  // The basin island backs on to the glazed shower. Top and bottom guides
  // close the edge without obstructing the access lane on the bedroom side.
  view(-.394,20.728,()=>{
    bar(m.nero,.011,soffit/2,0,.116,soffit,2.587);
    for (const side of both) {
      bar(m.gold,.093,1.597,side*1.255,.069,3.197,.029);
      bar(m.wick,.107,1.676,side*1.167,.028,1.311,.029);
    }
    bar(m.walnut,.364,.387,0,.599,.27,2.574);
    bar(m.gold,.669,.466,0,.013,.017,2.566);
    box(m.shell,.379,.824,0,.653,.136,2.63,.037);
    for (const s of both) {
      const z=s*.608;
      bar(m.gold,.087,1.765,z,.046,1.461,.983);
      bar(m.mirror,.114,1.768,z,.015,1.426,.939);
      bar(m.wick,.121,2.497,z,.021,.027,.977);
      turn(m.duvet,.398,.896,z,[[.157,0],[.194,.102],[.175,.114],[.152,.034],[.015,.023]],1.394,17);
      coin(m.silver,.398,.918,z,.032,.008,8);
      k.tube(m.gold,[[.181,.897,z],[.181,1.051,z],[.206,1.128,z],[.277,1.16,z],[.362,1.149,z]],.017,8);
      for (const q of both) coin(m.gold,.178,.936,z+q*.124,.022,.091,9);
      rod(m.gold,[.702,.688,z-.198],[.702,.688,z+.198],.018);
      box(m.duvet,.718,.542,z,.034,.303,.231,.013);
      coin(m.shell,.418,.968,s*.983,.052,.146,10,.041);
      ring(m.gold,.418,1.044,s*.983,.052,.004,.052,false,10);
    }
    for (const z of [-.09,.005,.101]) {
      coin(m.mauve,.238,.967,z,.039,.146,8);
      coin(m.gold,.238,1.069,z,.018,.061,8);
    }
    // Wall-mounted rain heads opposite the basin run.
    for(const s of both) {
      const z=.681*s;
      const x=-1.911+s*.065;
      rod(m.gold,[x,.871,z],[x,2.576,z],.026);
      rod(m.gold,[x-.14,2.573,z],[x+.66,2.573,z],.041);
      coin(m.silver,x+.66,2.54,z,.197,.053,16);
      coin(m.piano,x+.66,2.508,z,.176,.011,16);
      for (let i=0;i<9;++i) coin(m.silver,x+.66+.128*Math.cos(.698*i),2.497,
        z+.128*Math.sin(.698*i),.009,.011,6);
      rod(m.gold,[x-.116,1.042,z],[x+.058,1.042,z],.089);
      bar(m.silver,x+.058,1.087,z,.045,.129,.038);
      rod(m.piano,[x+.173,.064,z-.223],[x+.173,.064,z+.223],.021,.021,false);
    }
    pane(-1.019,1.56,1.311,1.991,3.034);
    pane(-1.589,1.56,-1.301,1.078,3.034);
    bar(m.gold,-1.046,1.587,-1.301,.031,3.117,.037);
    bar(m.silver,-1.037,1.165,-1.254,.022,.573,.038);
  });
}

function sauna(k: Suite) {
  const { m, bar, view, span, rod, box, pane, coin, ball, slab } = k;
  // The two rooms at the short radius have their own openings from the
  // main bathroom. The sauna retains its timber benches and heater.
  span(radial(-.379,16.133),radial(-.379,18.731),w=>bar(m.tin,0,soffit/2,0,w,soffit,.106));
  slab(m.walnut,sector(-.492,-.383,16.147,18.567,4),.01,.052);
  slab(m.walnut,sector(-.493,-.383,16.147,18.567,4),2.422,.156);
  view(-.438,17.38,()=>{
    bar(m.walnut,-.821,1.269,0,.069,2.38,2.349);
    bar(m.wick,-.745,2.286,0,.028,.028,2.338);
    for(let i=0;i<15;++i) bar(m.gold,-.777,.194+i*.136,.017,.023,.016,2.285);
    for (const [x,h] of [[-.554,.84],[-.102,.479]]) {
      for(let i=0;i<6;++i) bar(m.oak,x-.19+i*.071,h,.046,.064,.062,1.932);
      for(const z of [-.77,.803]) bar(m.walnut,x,h*.501,z,.369,h,.061);
    }
    for (let i=0;i<4;++i) bar(m.oak,-.698,1.092+.079*i,.038,.059,.067,1.917);
    for (let i=0;i<2;++i) box(m.duvet,-.482,.921+i*.101,.483,.326,.101,.441,.044);
    coin(m.nero,.561,.342,.413,.227,.531,16,.196);
    for (let j=0;j<8;++j) ball(j%2?m.mink:m.piano,.549+.153*Math.cos(j*2.422),.641,
      .409+.146*Math.sin(j*2.422),.068,.049,.061,6);
    pane(-.461,1.262,-1.237,1.057,2.318);
    bar(m.gold,.068,1.237,-1.239,.041,2.419,.066);
    bar(m.walnut,.008,1.04,-1.302,.047,.517,.066);
  });
  view(-.322,17.335,()=>{
    bar(m.walnut,0,1.266,.919,1.471,2.482,.274);
    bar(m.shell,0,.688,.779,.496,1.193,.142);
    box(m.shell,0,.273,.394,.481,.454,.768,.127);
    box(m.duvet,0,.525,.386,.501,.065,.738,.028);
    bar(m.gold,0,1.074,.699,.183,.094,.029);
    bar(m.nero,0,2.504,.92,1.466,.096,.391);
    rod(m.gold,[.427,.742,.586],[.427,.742,.244],.019);
    rod(m.duvet,[.427,.742,.516],[.427,.742,.384],.129);
    pane(-.519,1.573,-1.307,.792,3.061);
    bar(m.gold,-.126,1.547,-1.31,.035,3.049,.034);
  });
}

export function spa(k: Suite) {
  k.slab(k.m.shell,sector(-k.end+.007,-.266,16.133,25.772,10),.001,.033);
  whirlpool(k);
  vanity(k);
  sauna(k);
}
