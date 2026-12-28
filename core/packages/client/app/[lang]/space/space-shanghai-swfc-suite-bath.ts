import * as THREE from 'three';
import { both, oval, pi, type Studio } from './space-bund-regent-interiors-kit';
import { guestService } from './space-bund-regent-interiors-service';
import { plain, sheet } from './space-shanghai-swfc-suite-detail';

// A doubled guest towel draped over the outside of the bronze shower pull.
function towel(k: Studio) {
  const { m } = k;
  for (const side of both) {
    sheet(k,m.duvet,12,9,(u,v) => {
      const a=pi*.5*Math.min(1,v*4);
      const w=(u-.5)*.277*side;
      const tail=Math.max(0,v-.25);
      return [
        w*(1+.021*Math.cos(7*v)),
        .027*Math.cos(a)-tail*(side>0?.466:.561)+.006*v*Math.sin(13*u),
        side * (.026*Math.sin(a)+v*.012+v*(.006*Math.cos(w*76)+.004*Math.sin(w*98+v))),
      ];
    });
  }
}

function taps(k: Studio, x: number) {
  const { m } = k;
  plain(k,m.silver,x,.873,.159,.069,.02,.064);
  plain(k,m.silver,x,.96,.155,.042,.164,.035);
  plain(k,m.silver,x,1.019,.227,.049,.031,.151);
  plain(k,m.smoke,x,.999,.292,.039,.011,.027);
  plain(k,m.silver,x,1.078,.169,.041,.066,.043);
  plain(k,m.wenge,x,1.046,.155,.039,.009,.035);
}

function vanity(k: Studio) {
  const { m, place, slab, turn, disc, add, box } = k;
  const { water } = guestService(k);
  // Positive Z faces the bather. The marble slab has true basin cut-outs.
  const dx=.483;
  slab(m.shell,[[-.999,0],[.999,0],[.999,.666],[-.999,.666]],.8,.063,
    both.map(s=>oval(.258,.181,28,dx*s,.379)));
  plain(k,m.shell,0,.912,.038,1.998,.097,.068);
  plain(k,m.wenge,0,.725,.616,1.957,.143,.049);
  plain(k,m.wenge,0,.227,.335,1.952,.052,.581);
  for (const s of both) {
    const x=dx*s;
    for (const z of [.049,.615]) {
      plain(k,m.wenge,s*.952,.402,z,.051,.804,.056);
      plain(k,m.bronze,s*.952,.056,z,.055,.111,.059);
    }
    turn(m.satin,x,0,.379,[[.261,.864],[.255,.862],[.255,.813],[.259,.807],[.254,.779],[.235,.722],[.161,.681],[.08,.67],[.017,.669]],.701,28);
    disc(m.silver,x,.672,.379,.022,.007,.022,1,12);
    disc(m.silver,x,.559,.379,.025,.223,.025,1,9);
    k.tube(m.silver,[[x,.467,.379],[x,.409,.372],[x,.394,.298],[x,.416,.127],[x,.429,.015]],.021,9);
    taps(k,x);
    plain(k,m.walnut,x,.272,.35,.693,.035,.491);
    for (const j of both) {
      plain(k,m.wenge,x,.347,.349+j*.235,.691,.135,.026);
      plain(k,m.wenge,x+.329*j,.347,.35,.026,.131,.455);
    }
    // Two folds under the basin, a small washcloth and a pair of slippers.
    for (const j of [0,1])
      box(m.duvet,x,.33+j*.078,.355,.523,.081,.361,.031);
    for (const j of both)
      box(m.silk,x+j*.128,.446,.354,.227,.029,.313,.013);
    water(.211*s,.864,.172,.215);
    turn(m.glass,.112*s,.863,.241,[[.032,0],[.031,.089],[.027,.099],[.004,.099]],1,11);
    disc(m.silver,.112*s,.867,.241,.034,.004,.034,1,12);
  }
  // One optical plane shared by the two basins, surrounded by nickel returns.
  plain(k,m.washed,0,1.857,.048,1.795,1.762,.088);
  plain(k,m.silver,0,1.857,.093,1.709,1.679,.014);
  add(m.spa,new THREE.PlaneGeometry(1.526,1.611),0,1.857,.11);
  for (const s of both) {
    const x=s*.787;
    plain(k,m.smoke,x,1.857,.11,.117,1.655,.023);
    plain(k,m.bronze,x,1.857,.157,.009,1.655,.011);
    for (let i=0;i<3;i++) {
      const y=1.393+.242*i;
      plain(k,m.glow,x,y,.135,.097,.114,.043);
      for (const t of both) plain(k,m.silver,x,y+.06*t,.136,.102,.008,.045);
    }
  }
  plain(k,m.wenge,0,.874,.401,.189,.021,.122);
  box(m.satin,0,.896,.401,.108,.036,.066,.013);
  plain(k,m.bronze,.336,.985,.137,.068,.058,.039);
  plain(k,m.piano,.336,1.054,.137,.181,.083,.046);
  plain(k,m.grey,.336,1.054,.162,.158,.06,.005);
  for (const [i, digit] of ['bc','abdefg','acdfg','bc'].entries()) {
    const x=.286+.034*i;
    for (const [j,name] of ['a','g','d'].entries()) if(digit.includes(name))
      plain(k,m.piano,x,1.072-.018*j,.166,.016,.003,.001);
    for (const [j,name] of ['b','c','f','e'].entries()) if(digit.includes(name))
      plain(k,m.piano,x+(j<2?.009:-.009),1.063-.018*(j%2),.166,.003,.014,.001);
  }
  // Inlaid, dark mirror-TV screen and an upright tube of bath cream.
  plain(k,m.piano,-.423,1.524,.114,.402,.227,.004);
  place(.823,.863,.277,0,() => {
    disc(m.wenge,0,.017,0,.029,.033);
    disc(m.satin,0,.08,0,.026,.101,.026,1.442,12);
    plain(k,m.grey,0,.134,0,.074,.01,.018);
    plain(k,m.wenge,0,.074,.033,.032,.013,.003);
  });
}

// Deep white insert with a rounded lip set into a limestone platform.
// This local X axis is parallel to the long edge of the tub.
function bath(k: Studio) {
  const { m, slab, turn, disc, rod, tube, place } = k;
  const length=1.283;
  plain(k,m.wenge,0,.069,0,2*length,.138,1.079);
  slab(m.washed,[[-length,-.541],[length,-.541],[length,.541],[-length,.541]],
    .137,.425,[oval(.946,.447,40)]);
  turn(m.satin,0,0,0,[[.945,.485],[.961,.553],[.951,.583],[.929,.594],[.892,.589],
    [.864,.562],[.849,.508],[.813,.326],[.741,.217],[.624,.167],[.019,.154]],.473,40);
  // The water surface lies below the lip. A narrow overflow is visible above.
  disc(m.tea,0,.431,0,.837,.003,.394,1,36);
  plain(k,m.silver,0,.522,-.393,.087,.029,.026);
  plain(k,m.walnut,0,.591,-.449,1.197,.062,.086);
  tube(m.silver,[[-1.102,.559,.098],[-1.09,.68,.098],[-.996,.751,.098],
    [-.85,.734,.098],[-.814,.692,.098]],.015,14);
  for (const s of both) {
    rod(m.silver,[-1.068,.559,-.046+s*.056],[-1.068,.617,-.046+s*.056],.039);
    rod(m.silver,[-1.068,.611,-.046+s*.056],[-1.019,.611,-.046+s*.056],.012);
  }
  // Low stone step and wooden bath pail.
  plain(k,m.washed,-.728,.112,.697,.995,.223,.356);
  plain(k,m.shell,-.728,.244,.698,1.018,.046,.369);
  place(-.936,.267,.761,0,() => {
    turn(m.walnut,0,0,0,[[.093,0],[.105,.017],[.11,.13],[.102,.13],[.099,.027],[.012,.02]],1,18);
    for (const h of [.028,.105]) disc(m.bronze,0,h,0,.109,.006,.109,1,18);
    disc(m.washed,0,.138,0,.117,.016,.117,1,22);
    plain(k,m.walnut,0,.151,0,.169,.012,.026);
  });
  // Bath oils in the recessed corner at the other end.
  plain(k,m.wenge,1.092,.575,-.014,.258,.024,.529);
  for(let i=0;i<3;i++) {
    const z=.133*(i-1);
    disc(m.tea,1.084,.647,z,.038,.122);
    disc(m.silk,1.084,.654,z,.039,.06);
    disc(m.bronze,1.084,.719,z,.026,.029);
    plain(k,m.piano,1.084,.662,z+.039,.032,.01,.002);
  }
}

function shower(k: Studio) {
  const { m, add, place, pane, rod, disc, box, tube } = k;
  // Glass leaves on either side of a clear 0.98 m access. The hinged
  // central leaf is parked in the wet room rather than across the opening.
  place(2.461,0,0,-pi/2,() => {
    for (const [a,b] of [[6.222,7.078],[8.081,8.838]]) {
      pane(-(a+b)*.5,1.532,0,b-a,3.054);
      for(const h of [.015,3.048]) plain(k,m.bronze,-(a+b)*.5,h,0,b-a,.028,.021);
      for(const x of [a,b]) plain(k,m.silver,-x,1.536,0,.009,3.051,.012);
    }
    for(const h of [.421,2.196]) plain(k,m.bronze,-8.1,h,0,.063,.092,.046);
    for(const x of [-6.411,-6.956]) plain(k,m.bronze,x,1.349,.079,.021,.024,.15);
    plain(k,m.bronze,-6.683,1.349,.153,.579,.026,.022);
    place(-6.686,1.349,.157,0,() => towel(k));
  });
  place(2.025,0,8.076,0,() => {
    pane(0,1.359,0,.864,2.676);
    plain(k,m.silver,-.432,1.362,0,.009,2.675,.012);
    for(const s of both) {
      plain(k,m.bronze,-.342,1.163,.073*s,.021,.699,.026);
      plain(k,m.bronze,-.342,1.16+.338*s,0,.024,.026,.142);
    }
  });
  // Square rain head fed by a recessed spigot. Keep the spray plate thin
  // and model water outlets as shallow insets, not illuminated dots.
  disc(m.silver,1.738,3.047,7.427,.023,.106);
  box(m.silver,1.738,2.967,7.427,.421,.057,.425,.011);
  plain(k,m.smoke,1.738,2.938,7.427,.388,.009,.388);
  for(let i=-3;i<=3;++i)for(let j=-3;j<=3;++j)
    disc(m.silver,1.738+i*.052,2.931,7.427+j*.052,.005,.006,.005,1,5);
  plain(k,m.silver,1.797,.004,7.644,.633,.008,.051);
  for(let i=0;i<16;i++) plain(k,m.smoke,1.503+.039*i,.008,7.644,.022,.001,.026);
  // Hand shower, metal hose and mixing valves on the dry-side wall.
  plain(k,m.bronze,1.849,1.611,6.283,.126,.096,.115);
  rod(m.silver,[1.851,1.596,6.347],[1.743,1.745,6.428],.031);
  rod(m.smoke,[1.819,1.635,6.374],[1.749,1.74,6.424],.039);
  rod(m.silver,[1.743,1.745,6.428],[1.67,1.788,6.45],.029);
  add(m.silver,new THREE.CylinderGeometry(.052,.04,.049,12).rotateX(1.937),1.676,1.784,6.469);
  tube(m.silver,[[1.847,1.61,6.339],[1.831,1.169,6.406],[1.879,.799,6.391],
    [2.003,.691,6.357],[2.082,.798,6.318],[2.063,.948,6.279]],.008,16);
  for(let i=0;i<3;i++) {
    const x=1.531+.26*i;
    plain(k,m.bronze,x,.957,6.251,.143,.133,.064);
    rod(m.silver,[x,.957,6.275],[x,.957,6.332],.066);
    plain(k,m.silver,x,.988,6.333,.014,.081,.016);
  }
  // Large-format stone joints terminate at the glass. Low-contrast strips
  // also pick up the grazing light reflected from the adjoining mirror.
  for (let i=1;i<7;++i) {
    plain(k,m.grey,.133,.437*i,7.526,.012,.003,2.615);
    plain(k,m.grey,1.295,.437*i,6.223,2.328,.003,.013);
  }
}

// Two independent powder rooms have shallow glass basins, a wall controller
// and a compact washlet. The seat and the china meet along a dark gasket.
export function powder(k: Studio) {
  const { m, place, box, turn, disc, add } = k;
  place(-.479,0,.431,0,() => {
    turn(m.satin,0,0,0,[[.139,.002],[.154,.028],[.161,.163],[.183,.257],[.209,.346],
      [.21,.363],[.198,.379],[.052,.379]],1.482,20);
    box(m.satin,0,.222,-.241,.374,.417,.258,.079);
    disc(m.smoke,0,.392,.02,.197,.027,.305,1,20);
    disc(m.satin,0,.424,.033,.207,.063,.319,.984,22);
    box(m.satin,0,.487,-.259,.392,.133,.234,.05);
    plain(k,m.silver,0,1.023,-.397,.27,.128,.03);
    for(const s of both) plain(k,m.washed,.066*s,1.029,-.378,.102,.067,.016);
    plain(k,m.duvet,0,.006,.556,.631,.012,.496);
  });
  place(.436,0,0,0,() => {
    plain(k,m.washed,0,.72,.26,.774,.11,.515);
    for(const s of both) plain(k,m.washed,s*.36,.432,.25,.053,.469,.492);
    plain(k,m.washed,0,.235,.25,.69,.06,.491);
    box(m.duvet,0,.311,.224,.411,.088,.316,.026);
    // Open rectangular glass vessel.
    k.pane(0,.788,.271,.501,.344,true);
    for (const s of both) {
      k.pane(0,.842,.273+s*.17,.5,.11);
      plain(k,m.tea,0,.896,.273+s*.17,.503,.005,.005);
      place(.25*s,0,.273,pi/2,() => {
        k.pane(0,.842,0,.34,.11);
        plain(k,m.tea,0,.896,0,.347,.005,.005);
      });
    }
    disc(m.silver,0,.795,.269,.039,.012);
    plain(k,m.silver,0,.979,.136,.036,.028,.211);
    plain(k,m.silver,0,.965,.229,.033,.045,.035);
    plain(k,m.wenge,0,1.56,.026,.747,1.422,.043);
    plain(k,m.silver,0,1.56,.052,.709,1.375,.021);
    plain(k,m.bronze,-.423,1.657,.065,.082,.093,.126);
    for (const s of both) disc(m.glow,-.423,1.657+.133*s,.09,.044,.196);
  });
  add(m.silk,new THREE.CylinderGeometry(.049,.049,.111,12).rotateZ(pi/2),-.145,.619,.323);
  plain(k,m.silver,-.145,.619,.245,.111,.019,.15);
}

export function suiteBath(k: Studio) {
  k.place(3.524,0,6.23,0,() => vanity(k));
  k.place(.682,0,7.527,-pi/2,() => bath(k));
  shower(k);
  k.place(1.262,0,10.734,pi,() => powder(k));
}
