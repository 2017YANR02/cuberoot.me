import { sofaThrow } from './space-bund-regent-interiors-linen';
import { guestService } from './space-bund-regent-interiors-service';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import type { GuestFixtures } from './space-bund-regent-interiors-guest';

export function riverRooms(k: Studio, f: Furniture, fixtures: GuestFixtures) {
  const { m, box, ball, disc, rod, tube, place, tone, ring, pane } = k;
  const { books, blooms, candles, fruit, armchair, sofa, pedestal, spotlight,
    drape, shutter, lamp } = f;
  const { teaTable } = guestService(k);
  const { kingBed, bathScreen, shower, tub, toilet, robes, minibar } = fixtures;

  // The front glass is set back from the outside rail. Leave the lines of
  // sight at bed and bath height unobstructed, right through to Pudong.
  function room(rose: boolean) {
    const stone = rose ? m.ruby : m.jade;
    const curtain = rose ? m.cabernet : m.grey;
    const h = 2.902;
    box(m.oak,0,-.006,4.067,4.673,.012,6.57);
    box(m.shell,0,-.006,-1.036,4.673,.012,3.636);
    box(m.terrazzo,0,.006,-.316,2.082,.012,2.126);
    box(m.plaster,0,2.967,2.235,4.664,.13,10.223);
    box(m.washed,0,1.45,-2.847,4.703,2.9,.099);
    box(m.walnut,-1.719,1.249,-2.776,1.019,2.498,.078);
    box(m.maple,-1.718,1.249,-2.732,.886,2.336,.019);
    box(m.gold,-1.339,1.101,-2.699,.131,.024,.044);
    for (const side of both) {
      const x = side * 2.315;
      box(m.smoke,x,h-.11,2.242,.123,.22,10.18);
      box(m.gold,x,h-.224,2.242,.098,.01,10.179);
      box(m.wenge,x,.05,2.242,.106,.099,10.18);
      for (let i = 0; i < 10; ++i) box(m.grey,x,1.388,-2.29+i,.06,2.542,.008);
      box(m.washed,side*1.198,1.446,.599,.129,2.877,.407,.055);
      box(m.bronze,side*1.211,1.448,.809,.047,2.887,.033);
      box(m.washed,side*2.174,1.29,.588,.197,2.572,.356,.051);
      // The folded screens sit flat alongside the opening to the vanity.
      for (let j=0;j<3;++j) {
        box(m.maple,side*(2.113+.048*j),1.306,.597,.036,2.533,.436);
        box(m.bronze,side*(2.113+.048*j),1.306,.817,.036,2.533,.008);
      }
      for(const y of [.315,1.36,2.301]) disc(m.gold,side*2.129,y,.833,.016,.082);
      box(m.smoke,side*2.11,1.155,.837,.029,.214,.038,.008);
      for (const z of [-1.1,2.294,4.95,6.3]) spotlight(side*1.53,h,z,.7);
    }
    box(m.smoke,0,2.776,.612,4.651,.25,.402);
    box(m.ink,0,2.663,.82,4.485,.142,.039);
    for (let i = 0; i < 4; ++i) box(m.shale,0,2.613+.027*i,.843,4.445,.01,.023);
    box(m.glow,0,2.69,.37,4.149,.015,.016);
    box(m.smoke,0,h-.09,7.278,4.655,.182,.16);
    for (const z of [1.091,5.06]) {
      disc(m.linen,0,h-.012,z,.058,.024);
      disc(m.plaster,0,h-.023,z,.047,.018);
    }
    // Paired sliding leaves stack in front of the sidelights. Leave
    // an actual opening between them so the timber deck is reachable.
    for (const y of [.022,2.747]) {
      box(m.smoke,0,y,7.352,4.668,.043,.159);
      for (const z of [7.307,7.404]) box(m.bronze,0,y+.024,z,4.657,.011,.012);
    }
    for (const side of both) {
      for (const j of [0,1]) {
        const x=side*(1.749-.436*j),z=7.408-.098*j;
        pane(x,1.399,z,1.137,2.652);
        for (const end of both) {
          const u=x+end*.562;
          box(m.smoke,u,1.392,z,.037,2.683,.058);
          box(m.bronze,u,1.392,z-.032,.013,2.683,.011);
          for (const y of [.083,2.697]) box(m.smoke,x+end*.286,y,z,.568,.053,.064);
        }
      }
      const pull=.754*side;
      for (const z of [7.219,7.398]) {
        rod(m.bronze,[pull,.91,z],[pull,1.344,z],.023);
        for (const y of [.945,1.312]) box(m.gold,pull,y,(7.31+z)*.5,.028,.022,.092);
      }
      shutter(2.091*side,7.151,.424,2.77);
      drape(1.806*side,7.041,.317,2.79,curtain,5);
      drape(1.639*side,7.202,.186,2.791,m.silk,4);
    }
    place(0,0,.813,0,() => kingBed(false, rose ? m.cabernet : m.olive));
    bathScreen(stone);

    // The dressing area spans the room behind the headboard. Each wet room
    // has a separate door and a brass rail. Leave the entrance passage open.
    place(1.563,0,-2.182,0,() => shower(stone));
    box(stone,.805,1.401,-2.182,.09,2.808,1.371);
    box(stone,2.301,1.401,-2.182,.069,2.808,1.371);
    place(-.346,0,-2.404,0,toilet);
    box(m.washed,-1.106,1.414,-2.132,.123,2.827,1.338);
    box(m.mirror,.747,1.352,-2.101,.018,2.434,1.139);
    box(stone,.479,.78,-2.181,.521,.13,.953);
    box(m.satin,.416,.862,-2.182,.445,.147,.4,.06);
    box(m.shell,.417,.936,-2.182,.337,.003,.322);
    box(m.bronze,.589,.991,-2.18,.063,.127,.032);
    box(m.gold,.519,1.057,-2.18,.194,.024,.037);
    lamp(.503,.851,-2.514,'night');
    pane(-.112,1.326,-1.461,1.775,2.651);
    box(m.frost,-.112,1.28,-1.472,1.762,2.139,.015);
    for (const y of [.197,2.36]) box(m.bronze,-.112,y,-1.459,1.774,.018,.033);
    for (const u of [-1.004,.012,.777]) box(m.bronze,u,1.325,-1.457,.029,2.643,.035);
    box(m.smoke,-.108,2.648,-1.46,1.778,.038,.032);
    box(m.bronze,.137,1.21,-1.408,.024,.342,.031);
    for (const y of [1.051,1.368]) box(m.bronze,.137,y,-1.431,.024,.017,.063);
    // End both cupboards before the cross-passage. A person turning past
    // the vanity needs space to go around the nightstands on either side.
    place(-2.381,0,-.588,-pi/2,robes);
    box(m.maple,2.044,1.346,-.662,.522,2.69,1.521);
    box(m.mirror,1.778,1.393,-.662,.022,2.303,1.281);

    place(-2.317,0,3.048,-pi/2,minibar);
    box(m.washed,2.249,1.342,3.673,.168,2.662,2.632,.08);
    box(m.piano,2.148,1.374,3.673,.073,.914,1.628,.022);
    box(m.panorama,2.107,1.374,3.673,.019,.854,1.574);
    box(m.glow,2.097,.94,3.663,.006,.004,.017);
    box(m.shale,-2.261,.603,5.679,.087,1.169,2.125);
    box(m.washed,-2.132,1.944,5.717,.367,1.515,2.142,.083);
    box(m.glow,-2.045,1.184,5.716,.056,.014,1.973);
    box(m.shale,-1.794,.013,5.74,1.029,.026,2.035);
    place(-1.752,.027,5.75,-pi/2,() => tub(m.satin,!rose));
    disc(rose ? m.pearl : m.river,.415,.015,5.169,1.554,.03,1.631,1,45);
    sofa(.436,3.813,0,1.846,m.boucle,rose ? [m.cabernet,m.ochre] : [m.silk,m.olive]);
    if (!rose) place(.436,0,3.813,0,() => sofaThrow(k));
    armchair(1.399,5.928,2.41,rose ? m.ochre : m.blossom,1.074,rose ? m.linen : m.blossom);
    pedestal(.246,5.218,.53,.68,m.glass,m.wenge,.518);
    place(.29,.68,5.136,0,() => teaTable(rose));
    fruit(-.103,.681,5.375);
    box(m.gold,.551,.741,5.47,.153,.122,.117,.015);
    box(m.ink,.551,.804,5.47,.104,.004,.021);
    k.strip(m.silk,12,(u,hi) => [.552+.084*(u-.5), .804+(hi?.041+.017*Math.sin(5*u):0),
      5.47+.009*Math.cos(14*u)+(hi?.021:0)]);
    k.strip(m.silk,12,(u,hi) => [.552-.084*(u-.5), .804+(hi?.041+.017*Math.sin(5-5*u):0),
      5.469+.009*Math.cos(14-14*u)+(hi?.021:0)]);
    if (rose) {
      pedestal(-.879,6.736,.232,.613,m.shell);
      books(-.879,.615,6.736,2);
      candles(-.888,.695,6.743,.157);
    } else {
      // Small celebration arrangement in front of one pane, as seen in the
      // October 2026 stay, clear of the central view across the river.
      disc(m.wenge,-1.056,.281,6.86,.168,.553,.15,.73);
      blooms(-1.056,.557,6.86,.096,17);
      for (let i = 0; i < 5; ++i) {
        const a = i * pi * .4;
        const x = -1.056 + .168 * Math.cos(a);
        const y = 1.251 + .174 * Math.sin(a);
        const z = 6.817 + .121 * Math.sin(2*a);
        rod(m.gold, [-1.056,.673,6.86], [x,y,z],.004);
        ball([m.gold,m.silver,m.linen,m.bronze,m.satin][i],x,y,z,.149,.168,.149,14,.09,-.219*Math.cos(a));
      }
      ring(m.linen,-1.056,.914,6.853,.042,.012,.029,true);
      tube(m.silk,[[-1.069,.898,6.831],[-1.108,.846,6.833],[-1.076,.805,6.817]],.009);
    }
  }

  place(0,39.15,0,0,() => {
    for (const x of [1.668,6.4,11.132]) {
      tone(.95, () => box(m.washed,x,1.511,2.229,x===6.4?.136:.124,3.04,10.248));
    }
    place(4,0,0,0,() => room(false));
    place(8.8,0,0,0,() => room(true));
  });
}
