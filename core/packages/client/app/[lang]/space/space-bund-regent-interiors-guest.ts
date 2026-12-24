import { amenities } from './space-bund-regent-interiors-amenities';
import { guestService } from './space-bund-regent-interiors-service';
import { bedLinen, bathSheet, robeSkirt } from './space-bund-regent-interiors-linen';
import { both, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';

// Guest and penthouse amenities. The local origin is the head of the bed,
// the centre of the tub or the back of the cabinet respectively.
export function guestFixtures(k: Studio, f: Furniture) {
  const { m, box, disc, ball, ring, tube, turn, place, rod, pane } = k;
  const { pump, washTray, wardrobe, bathBridge } = amenities(k);
  const { nightstand, water, espresso, gull } = guestService(k);
  const { lamp, bottle, books, wineGlass } = f;

  function kingBed(suite: boolean, accent = m.olive) {
    box(m.wenge, 0, .122, 1.19, 1.91, .221, 1.996, .047);
    box(m.walnut, 0, .218, 1.198, 2.066, .178, 2.118, .066);
    box(m.silk, 0, .352, 1.18, 2.091, .252, 2.149, .061);
    box(m.duvet, 0, .461, 1.19, 2.047, .341, 2.115, .103);
    box(m.silk, 0, .625, 1.184, 2.033, .107, 2.132, .05);
    box(m.wenge, 0, .668, .077, 2.223, 1.301, .146, .034);
    box(accent, 0, .696, .121, 2.154, 1.208, .147, .072);
    // Keep both passages to the washbasins clear. The suite has room
    // for wider end tables under the larger dome shades.
    const tableWidth = suite ? .534 : .416;
    for (const s of both) {
      const u = (1.079 + tableWidth/2) * s;
      box(m.gold, s * 1.072, .73, .18, .017, 1.142, .021);
      box(m.wenge, u, .296, .256, tableWidth-.008, .556, .534, .033);
      box(m.shale, u, .583, .256, tableWidth, .033, .54, .014);
      box(m.gold, u, .444, .527, tableWidth-.077, .009, .008);
      box(m.gold, u, .482, .542, .212, .016, .039);
      box(m.smoke, u, .771, .012, .346, .128, .037, .013);
      for (let index = 0; index < 4; index++)
        box(index === 0 ? m.gold : m.bronze, u + .074 * (index - 1.5), .771, .034, .063, .08, .008);
      lamp(u + s * .027, .601, .184, suite ? 'dome' : 'night');
      if (s < 0) {
        nightstand(u);
      } else {
        water(u + .067, .601, .399, .179);
        disc(m.satin, u - .059, .607, .407, .064, .011);
        turn(m.glass, u - .059, .613, .407, [[.029,0],[.031,.004],[.034,.083]], 1, 12);
      }
    }
    bedLinen(k, accent);
  }

  function tub(stone = m.satin, tray = true) {
    // Freestanding oval stone shell. Outer and inner radii meet on a rolled
    // lip. Both basins stay hollow, with the floor and waste visible inside.
    disc(m.shale, 0, .032, 0, .548, .064, .264);
    turn(stone, 0, 0, 0, [[.52,.047],[.584,.066],[.637,.095],[.72,.171],
      [.797,.31],[.864,.51],[.876,.595],[.87,.609],[.817,.613],[.801,.597],
      [.779,.464],[.722,.29],[.645,.186],[.538,.145],[.461,.135],[.007,.133]], .482, 56);
    disc(m.bronze, 0, .138, 0, .044, .013);
    disc(m.gold, 0, .146, 0, .038, .006);
    tube(m.gold, [[.588,.008,-.386],[.588,.67,-.386],[.588,.734,-.341],[.588,.738,-.156],[.588,.71,-.128]], .022, 20);
    disc(m.gold, .588, .428, -.386, .036, .072);
    rod(m.bronze, [.586,.462,-.388],[.692,.499,-.388], .015);
    if (tray) bathBridge();
    bathSheet(k);
  }

  function shower(stone = m.jade) {
    box(stone, 0, 1.393, -.573, 1.421, 2.79, .075);
    box(stone, 0, .022, .037, 1.422, .044, 1.148);
    box(m.bronze, 0, .045, -.387, .928, .006, .042);
    box(m.ink, 0, .049, -.386, .897, .003, .01);
    rod(m.gold, [-.269,.892,-.439],[-.269,2.114,-.439],.026);
    for (const y of [1.025,2.013])
      rod(m.bronze, [-.269,y,-.543],[-.269,y,-.433],.032);
    disc(m.bronze, 0, 2.512, .055, .017, .461);
    disc(m.gold, 0, 2.281, .055, .189, .033);
    disc(m.smoke, 0, 2.26, .055, .17, .011);
    for (let i=0;i<21;++i) {
      const r=.031*Math.sqrt(i), a=i*2.399963;
      disc(m.silver,r*Math.cos(a),2.252,.055+r*Math.sin(a),.006,.006,.006,1,5);
    }
    box(m.glow,0,2.328,-.478,1.281,.021,.076);
    box(m.bronze,0,2.359,-.476,1.293,.051,.083);
    box(m.wick,.332,1.031,-.379,.503,.011,.017);
    box(m.bronze, -.269, .873, -.495, .172, .138, .096, .016);
    tube(m.bronze, [[-.287,.83,-.453],[-.327,.422,-.395],[-.25,.225,-.229],
      [.012,.201,-.257],[.05,.471,-.347],[-.202,1.586,-.369]], .012, 28);
    rod(m.gold, [-.204,1.568,-.36],[-.222,1.773,-.326],.029);
    ball(m.gold, -.218,1.787,-.326,.067,.076,.026,12,.21);
    box(stone, .332, 1.06, -.441, .584, .05, .18, .019);
    for (let i = 0; i < 3; ++i) {
      const x = .149 + .15 * i;
      pump(x, 1.085, -.431, .224-i*.01, i===1?m.bronze:m.piano);
    }
    pane(0, 1.328, .65, 1.324, 2.645);
    for (const side of both) box(m.smoke, .676 * side, 1.336, .65, .021, 2.671, .033);
    box(m.bronze, 0, 2.648, .65, 1.35, .033, .037);
    box(m.bronze, -.49, 1.129, .71, .024, .424, .029);
    for (const y of [.928,1.327]) box(m.bronze, -.49, y, .68, .025, .022, .07);
  }
  function toilet() {
    disc(m.satin, 0, .172, .038, .163, .324, .248, 1.122);
    box(m.satin, 0, .289, -.132, .376, .32, .309, .076);
    turn(m.satin, 0, 0, .038, [[.177,.285],[.202,.398],[.191,.428],[.148,.428],
      [.138,.411],[.11,.29],[.04,.233],[.004,.233]], 1.37, 24);
    ring(m.silk, 0,.437,.047,.172,.021,.24);
    ball(m.satin, 0,.666,-.178,.19,.242,.028,18,-.172);
    box(m.gold, 0, .448, -.211, .229, .027, .034);
  }
  function robes() {
    box(m.wenge, 0, .093, .288, 1.29, .176, .578);
    box(m.maple, 0, 1.432, .02, 1.29, 2.513, .04);
    box(m.glow, 0, 2.639, .384, 1.274, .02, .048);
    for (const side of both) box(m.wenge, side * .642,1.411,.282,.042,2.682,.588);
    rod(m.gold, [-.606,2.24,.31],[.612,2.24,.31], .027);
    for (const y of [.266, .702, 1.079, 1.514, 1.942]) {
      box(m.wenge, -.402,y,.288,.438,.039,.539);
      box(m.glow, -.398,y-.022,.368,.383,.008,.015);
    }
    rod(m.bronze, [-.253,.228,.437],[-.253,2.243,.437],.023);
    for (const x of [-.477,-.326]) {
      box(m.silk, x,.334,.321,.121,.049,.292,.021);
      box(m.duvet, x,.364,.266,.115,.071,.157,.032);
      ring(m.gold, x,.402,.251,.022,.002,.022,false,10);
    }
    wardrobe();
    for (const x of [.035,.363]) {
      place(x, 0, .292, .749, () => {
        tube(m.gold, [[0,2.068,0],[0,2.184,0],[0,2.267,.012],[0,2.251,.045]], .009, 9);
        for (const s of both) rod(m.walnut, [0,2.115,0],[.24*s,2.006,0],.031);
        box(m.duvet, 0,1.767,0,.403,.499,.149,.069);
        robeSkirt(k,13*x);
        for (const s of both) {
          box(m.silk, s*.202,1.721,-.005,.118,.547,.16,.059,0,.143*s);
          box(m.duvet,s*.237,1.458,-.005,.124,.049,.166,.021,0,.143*s);
          box(m.silk, s*.047,1.809,.099,.062,.494,.036,.018,0,-.343*s);
          rod(m.linen,[s*.095,2.04,.117],[-s*.06,1.573,.117],.006);
          box(m.linen,s*.239,1.491,.076,.116,.008,.007,0,0,.143*s);
        }
        box(m.linen, 0,1.538,.088,.448,.056,.044,.019);
        box(m.silk, .037,1.427,.12,.052,.289,.033,.014,0,.12);
        box(m.silk,-.018,1.449,.131,.047,.256,.031,.014,0,-.23);
        ball(m.duvet,.016,1.548,.137,.046,.034,.024,8,.25,.12);
        ring(m.silk,.053,1.56,.133,.034,.01,.019,true,12);
        ring(m.silk,-.031,1.57,.131,.034,.01,.019,true,12);
      });
    }
  }
  function minibar() {
    // A recessed drinks cabinet over two flush, under-counter refrigerator
    // doors, a rail of stemware and an open tea and coffee presentation box.
    box(m.wenge, 0,.08,.294,2.002,.158,.51);
    box(m.washed, 0,.521,.291,2.1,.783,.59,.048);
    box(m.shell, 0,.919,.312,2.113,.056,.635,.021);
    for (const s of both) {
      box(m.linen,.512*s,.541,.598,1.008,.663,.028,.011);
      box(m.bronze,.095*s,.577,.644,.015,.319,.021);
      for (const y of [.43,.719]) box(m.gold,.095*s,y,.623,.013,.014,.038);
      for (let i = 0; i < 4; ++i)
        box(m.smoke,(.398+.059*i)*s,.233,.614,.036,.009,.004);
    }
    box(m.maple, -.285,1.572,.045,1.478,1.263,.089);
    for (const x of [-1.002,.423]) box(m.washed,x,1.572,.18,.069,1.284,.38,.021);
    box(m.washed, -.288,2.182,.193,1.476,.062,.39);
    box(m.wick, -.288,2.145,.294,1.35,.014,.014);
    box(m.bronze, -.276,1.705,.172,1.346,.016,.298);
    box(m.mirror, -.273,1.388,.098,1.32,.536,.014);
    for (let i = 0; i < 6; ++i) {
      const x = -.849 + .203*i;
      bottle(x, 1.72, .185, .304 + .041 * Math.sin(5*i), [m.tea,m.bronze,m.piano][i%3]);
      if (i < 4) wineGlass(x, .948, .218);
    }
    box(m.gold,-.268,1.805,.314,1.337,.017,.018);
    for (const x of [-.84,-.715,-.597]) water(x,.948,.442,.237);
    place(-.173,.948,.431,0,() => {
      box(m.wenge,0,.042,0,.342,.084,.289,.012);
      box(m.ink,0,.085,0,.313,.008,.268);
      box(m.wenge,0,.182,-.147,.341,.217,.019,.009);
      box(m.bronze,0,.179,-.135,.301,.201,.006);
      box(m.silk,0,.179,-.131,.291,.19,.003);
      box(m.gold,0,.044,.148,.058,.026,.012);
      gull(0,.196,-.128,.061);
      box(m.gold,0,.159,-.128,.099,.003,.002);
      for (const s of both) {
        box(m.gold,.153*s,.092,0,.005,.013,.261);
        box(m.bronze,.125*s,.09,-.137,.033,.009,.019);
      }
      box(m.walnut,-.033,.094,0,.009,.016,.268);
      for (let i = 0; i < 3; ++i) {
        const y = -.077 + .081*i;
        const mat = [m.ochre,m.aqua,m.cabernet][i];
        disc(mat,-.091,.108,y,.022,.035,.022,1.448,12);
        disc(m.silver,-.091,.127,y,.034,.005,.034,1,12);
        disc(mat,-.091,.131,y,.027,.003,.027,1,12);
        ring(m.gold,-.091,.133,y,.012,.001,.012,false,10);
        box(mat,.054,.108,y,.109,.063,.01,0,-.307);
        box(m.silk,.053,.119,y+.005,.069,.028,.006,0,-.307);
      }
    });
    espresso(.71,.948,.247);
    lamp(.238,.949,.208,'reed');
  }
  function bathScreen(stone = m.jade) {
    box(stone,0,.746,.415,2.09,.113,.642,.017);
    box(stone,0,.872,.616,2.09,.222,.242);
    box(stone,0,.852,.133,2.089,.156,.094);
    box(stone,0,.864,.338,.077,.129,.318);
    box(stone,0,1.171,.666,2.083,.402,.066);
    for (const s of both) {
      box(stone,s*.952,.864,.338,.184,.132,.318);
      box(stone,s*.45,.807,.337,.828,.028,.326);
    }
    box(m.wenge,0,.357,.463,2.014,.112,.524,.032);
    box(m.wick,0,.297,.241,1.941,.013,.011);
    box(m.wenge,0,.72,.737,2.068,1.427,.097,.019);
    box(m.gold,0,1.357,.624,2.074,.009,.02);
    for (const s of both) {
      const x = s * .543;
      box(m.gold,x,1.127,.429,.077,.023,.254,.009);
      box(m.bronze,x,1.046,.553,.089,.146,.076,.012);
      box(m.bronze,x,1.112,.319,.061,.018,.035);
      box(m.gold,x,1.158,.559,.029,.044,.047);
      box(m.gold,x-.062*s,1.184,.558,.152,.013,.036,.006);
      disc(m.shale,x,.823,.382,.045,.006);
      disc(m.gold,x,.829,.382,.034,.009);
      ring(m.bronze,x,.825,.382,.044,.0025,.044,false,12);
      box(m.wenge,x,1.882,.673,.588,1.382,.088,.039);
      box(m.wick,x,1.882,.629,.555,1.346,.026,.013);
      box(m.vanity,x,1.882,.611,.51,1.297,.022,.011);
      box(m.inkWash,x,1.882,.717,.551,1.337,.015,.007);
      box(m.gold,x,2.712,.673,.022,.301,.022);
      disc(m.bronze,x,2.569,.673,.038,.108);
      box(m.silk,s*.588,.462,.423,.422,.096,.318,.04);
      box(m.duvet,s*.59,.546,.424,.436,.082,.326,.035);
    }
    for (const x of [-.926,.926]) {
      disc(m.bronze,x,.942,.326,.08,.024);
      disc(m.silk,x,.968,.326,.052,.027);
    }
    washTray(0,.983,.559,Math.PI);
    for (const s of both) {
      disc(m.washed,1.092*s,1.441,.633,.082,2.871);
      box(m.bronze,1.054*s,1.787,.502,.077,.439,.143,.021);
      disc(m.glow,1.054*s,1.787,.431,.066,.482);
      for (const y of [1.532,2.043]) disc(m.gold,1.054*s,y,.431,.072,.038);
      for (const v of both) rod(m.gold,[1.054*s+.054*v,1.54,.391],[1.054*s+.054*v,2.036,.391],.009);
      for (let i = 0; i < 3; ++i) {
        disc(m.bronze,1.095*s,1.94+.25*i,.634,.086,.063);
        disc(m.glow,1.095*s,2.064+.25*i,.634,.081,.151);
      }
    }
    books(0,.417,.421,1);
  }
  return { kingBed, tub, shower, toilet, robes, minibar, bathScreen };
}
export type GuestFixtures = ReturnType<typeof guestFixtures>;
