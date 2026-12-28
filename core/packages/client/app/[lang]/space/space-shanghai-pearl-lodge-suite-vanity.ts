import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Room } from './space-shanghai-pearl-lodge-suite-craft';

function mirrorWall(k:Room) {
  const {m,box,trim,add,coin,ring,rod}=k;
  const w=1.46,h=2.632;
  // The wall is tangent to the eastern tube. Its tiled field is a mosaic
  // of separate mirror squares, each catching the light at a small angle.
  box(m.bronze,0,h*.5+.017,-.035,w,h,.076);
  for(const s of both)trim(m.silver,s*(w/2-.006),1.335,.008,.016,2.621,.046);
  const step=(w-.032)/14;
  for(let j=0;j<25;j++)for(let i=0;i<14;i++){
    const t=(i*3+11*j+i*j*3)%13;
    const panel=new THREE.PlaneGeometry(step-.0023,.1023);
    panel.rotateX(.038*Math.sin(3.947*t));
    panel.rotateY(.061*Math.cos(2.713*i+j));
    const surface=t<3?m.frost:t===8?m.silver:m.mirror;
    k.tone(.67+.035*t,()=>add(surface,panel,step*(i-6.5),.087+j*.105,.012));
  }
  // Edge-lit round mirror with a shallow silver-backed return.
  coin(m.silver,.094,1.622,.049,.378,.058,56);
  coin(m.glow,.094,1.622,.079,.363,.014,56);
  coin(m.mirror,.094,1.622,.088,.327,.008,56);
  ring(m.silver,.094,1.622,.092,.327,.004,.327,true,48);
  // Folding magnifier, with pins through the two articulated links.
  coin(m.silver,-.599,1.539,.052,.065,.062,20);
  rod(m.silver,[-.6,1.539,.081],[-.514,1.539,.208],.018);
  rod(m.silver,[-.514,1.539,.208],[-.429,1.539,.146],.017);
  for(const [x,z] of [[-.514,.208],[-.429,.146]])k.disc(m.silver,x,1.539,z,.014,.046);
  k.place(-.425,1.597,.154,-.371,()=>{
    coin(m.silver,0,0,0,.106,.024,28);
    coin(m.mirror,0,0,.014,.098,.006,28);
    ring(m.silver,0,0,.016,.099,.005,.099,true,26);
  });
}

function basin(k:Room) {
  const {m,turn,disc,rod,tube,box,trim,ring}=k;
  // Polished cylindrical pedestal and white rolled rim. The top returns
  // right down into the bowl so the drain and tap can be seen from above.
  const x=.093,z=.366;
  turn(m.silver,x,.018,z,[[.215,0],[.238,.028],[.269,.051],[.272,.786],[.266,.818],
    [.26,.83],[.228,.831],[.209,.809]],1,40);
  disc(m.bronze,x,.048,z,.247,.024,.247,1,36);
  ring(m.silver,x,.837,z,.259,.009,.259,false,36);
  turn(m.satin,x,0,z,[[.247,.839],[.249,.848],[.239,.854],[.219,.852],[.206,.837],
    [.188,.797],[.171,.748],[.122,.713],[.073,.697],[.026,.691]],1,42);
  disc(m.piano,x,.686,z,.032,.011);
  disc(m.silver,x,.693,z,.025,.007);
  rod(m.silver,[x,.389,.026],[x,.378,.199],.042);
  tube(m.silver,[[x,.817,.105],[x,1.084,.105],[x,1.131,.122],
    [x,1.146,.162],[x,1.146,.28],[x,1.114,.313]],.016,24);
  disc(m.silver,x,1.111,.314,.022,.022);
  disc(m.piano,x,1.099,.314,.016,.004);
  rod(m.silver,[x,.96,.104],[x+.087,.96,.104],.029);
  rod(m.silver,[x+.081,.959,.103],[x+.07,1.052,.118],.012);

  // Towel and small service shelf below the magnifier.
  trim(m.shell,-.402,.955,.144,.453,.027,.24);
  for(const s of both)trim(m.silver,-.401+s*.167,.927,.091,.022,.063,.151);
  for(let n=0;n<2;n++){
    const x=-.537+n*.096,z=.133;
    const mat=n?m.washed:m.aqua;
    disc(mat,x,1.034,z,.035,.133);
    disc(m.gold,x,1.104,z,.021,.014,.021,.78);
    disc(m.piano,x,1.122,z,.011,.023);
    trim(m.silver,x,1.136,z+.019,.018,.008,.052);
    trim(m.satin,x,1.029,z+.035,.041,.049,.004);
  }
  box(m.washed,-.284,1,.135,.119,.061,.129,.011);
  trim(m.gold,-.284,1.032,.137,.091,.003,.013);
  rod(m.silver,[-.538,.793,.18],[-.243,.793,.18],.018);
  for(const side of both)rod(m.silver,[-.39+.145*side,.792,.178],[-.39+.145*side,.824,.022],.015);
  k.net(m.duvet,14,18,(u,v)=>{
    const a=v*pi;
    return [-.49+.197*u,.792+.019*Math.sin(a)-.306*Math.cos(a)**6,
      .183-.028*Math.cos(a)+.003*Math.sin(19*u)];
  },true);
  trim(m.linen,-.391,.527,.215,.196,.016,.005);
}

function wc(k:Room) {
  const {m,trim,disc,ring,box,rod,coin,skin}=k;
  const h=.018;
  // Concealed cistern at the short end, inboard of the glazing.
  trim(m.washed,0,.574,.05,1.126,1.117,.102);
  trim(m.shell,0,1.142,.079,1.149,.034,.151);
  trim(m.silver,0,.926,.108,.198,.132,.016);
  coin(m.frost,-.039,.932,.119,.042,.009,20);
  coin(m.mirror,.047,.932,.119,.027,.009,16);
  trim(m.satin,0,.327,.147,.274,.234,.113);
  k.place(0,h,.431,0,()=>{
    skin(m.satin,[[.131,.065,.14,-.048],[.14,.118,.18,-.041],[.19,.15,.231,-.028],
      [.269,.162,.27,-.024],[.346,.185,.304,-.012],[.382,.193,.313,-.007],
      [.396,.184,.303,-.003],[.394,.146,.227],[.325,.109,.173],[.225,.069,.098]],.751,32);
    disc(m.frost,0,.222,0,.072,.013,.119,.984,22);
    ring(m.satin,0,.408,.02,.161,.024,.234,false,26);
    disc(m.satin,0,.441,.021,.187,.027,.272,.969,32);
    box(m.washed,0,.442,-.26,.342,.096,.124,.029);
  });
  for(const s of both)trim(m.silver,s*.097,.455,.218,.036,.029,.048);
  rod(m.silver,[-.519,.607,.246],[-.424,.607,.246],.017);
  rod(m.silver,[-.424,.607,.246],[-.424,.607,.406],.015);
  coin(m.duvet,-.424,.607,.326,.057,.113,18);
  coin(m.linen,-.424,.607,.384,.019,.006,12);
  trim(m.duvet,-.368,.549,.324,.003,.12,.112);
  box(m.silver,.37,.182,.246,.177,.333,.168,.039);
  trim(m.bronze,.37,.352,.247,.17,.016,.159);
  trim(m.silver,.371,.063,.335,.078,.018,.043);
}

export function vanity(k:Room) {
  const a=.9628,r=4.714;
  k.place(9.1-r*Math.sin(a),0,r*Math.cos(a),a,()=>{
    mirrorWall(k);
    basin(k);
  });
  k.place(4.224,0,1.86,0,()=>wc(k));
}
