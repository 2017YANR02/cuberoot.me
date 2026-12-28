import { localFace, type Face, type Plan } from './space-shanghai-block';
import { east, ground, north, south, type France } from './space-shanghai-expo-france-kit';

// The six surrounding water polygons belong to the river renderer. Only
// add the dry threshold, existing intervening causeways and stone kerbs.
export function threshold(k: France) {
  const { g, m, boundary, box, plate } = k;
  const fill = (points: Plan) => g.extrude({ points }, ground-.35, .35, m.pave.material);
  fill(boundary);
  // Stitch to the same surveyed vertices as the slab. A gap of just a
  // few centimetres here would prevent walking in from the park.
  fill([boundary[17],boundary[16],boundary[15],[5.78,38.6],[-11.84,38.6]]);
  fill([boundary[19],boundary[18],[-28.94,38.6],[-32.92,38.6]]);
  fill([boundary[7],[41.43,-17.1],[41.43,-11.62],boundary[8]]);
  fill([boundary[9],[41.43,23.01],[41.43,26.05],boundary[10]]);
  // One rising apron meets the 5 m park walk at the edge of the forecourt.
  const x0=-36.65, x1=43.04, z0=38.6, z1=42.99;
  m.pave.quad([x0,ground,z0],[x0,.025,z1],[x1,.025,z1],[x1,ground,z0], x0,z0,x1,z1);
  m.kerb.quad([x1,-.19,z0],[x1,ground,z0],[x0,ground,z0],[x0,-.19,z0]);
  for (const x of [x0,x1]) {
    m.kerb.quad([x,-.189,z0],[x,ground,z0],[x,.025,z1],[x,-.189,z1]);
  }
  plate(m.pave,41.43,46.98,-34.77,38.59,ground);
  fill([[-38.84,-34.6],[41.43,-34.78],[41.43,-38.8],[-38.84,-38.8]]);
  fill([[-40,-30.77],[-36.65,-30.87],[-34.24,-31],[-35.42,-26.84],[-43.79,-26.49],[-44.24,-30.65]]);
  fill([[-43.79,-26.49],[-37.61,38.64],[-40.38,38.64],[-46.73,-26.41]]);
  for (const [a,b] of [
    [[-43.81,-26.5],[-37.63,38.62]], [[-37.63,38.62],[-32.96,38.71]],
    [[-28.92,38.72],[-11.86,38.58]], [[5.82,38.44],[41.72,38.61]],
    [[41.72,38.61],[41.26,26.09]], [[41.4,23.01],[41.49,-11.6]],
    [[41.23,-17.12],[41.12,-28.56]], [[-36.87,-34.54],[41.3,-34.65]],
    [[-11.9,38.45],[-12.1,32.87]], [[5.84,38.47],[3.45,32.83]],
  ]) {
    m.kerb.strut([a[0],.22,a[1]],[b[0],.22,b[1]],.297,4,.224);
  }
  // Existing inlet to the east is visible in the gaps beneath the mesh.
  for (const x of [-33.19,-20.77,-13.6,9.82,21.27,35.41]) {
    box(m.dark,x,.248,39.382,.355,.132,.19);
    box(m.lamp,x,.307,39.342,.267,.039,.057);
  }
  // The current south sign sits on a low black beam over the water.
  box(m.recess,12.89,.412,35.66,16.08,.324,1.27);
  for (const x of [5.21,12.88,20.52]) box(m.dark,x,.131,35.66,.34,.41,.89);
  for (const [label,x,w] of [['罗',6.38,1.31],['艺术中心',11.82,6.59],['上海',18.77,2.94]] as const) {
    k.print(m.milk,south,label,x,1.255,35.732,w,1.34);
  }
  // The shared typeface lacks 丹. Make this one channel letter out of
  // the four strokes on the sign rather than substituting a missing glyph.
  const p = (x: number, y: number): [number,number,number] => [7.965+x,1.25+y,35.709];
  m.milk.chain([p(-.655,-.634),p(-.508,-.403),p(-.47,.541),p(.451,.541),
    p(.45,-.54),p(.358,-.6),p(.191,-.593)],.147,4,false,.168);
  m.milk.strut(p(-.69,-.031),p(.701,-.031),.131,4,.131);
  m.milk.strut(p(-.106,.386),p(.089,.178),.162);
  for (const x of [5.96,7.68,9.56,11.31,13.1,14.73,17.93,19.66]) {
    box(m.dark,x,.659,35.622,.126,.213,.091);
  }
}

// Genuine open bays are omitted from both the glazing and the bottom
// tracks. The sliding leaves are parked against the adjacent fixed panes.
function shopfront(k: France, f: Face, d: number, l: number, r: number, bays: number) {
  const { m, panel, pane } = k;
  pane(m.clear,f,l,r,.228,4.326,d);
  for (let i=0;i<=bays;i++) panel(m.dark,f,l+i*(r-l)/bays,2.264,d,.068,4.101,.133);
  for (const y of [.267,3.318,4.273]) panel(m.dark,f,(r+l)/2,y,d,r-l,.092,.123);
}
function portal(k: France, f: Face, d: number, u: number, w: number) {
  const { m, panel, pane } = k;
  panel(m.dark,f,u,3.298,d,w+.17,.211,.26);
  pane(m.clear,f,u-w/2,u+w/2,3.392,4.311,d);
  for (const side of [-1,1]) {
    const x=u+side*(w/2+.514);
    pane(m.glass,f,x-.695,x+.695,.251,3.206,d+.145);
    for (const y of [.297,3.172]) panel(m.frame,f,x,y,d+.14,1.39,.066,.071);
    panel(m.dark,f,x-side*.691,1.742,d+.146,.053,2.927,.073);
    panel(m.brass,f,x-side*.522,1.408,d+.221,.046,.68,.051);
    panel(m.milk,f,x,1.147,d+.148,1.314,.038,.01);
  }
  panel(m.recess,f,u,3.17,d+.097,.295,.091,.156);
}

export function foyer(k: France) {
  const { m, box, panel, plate, print } = k;
  // Tiled soffits only beneath the gallery ring. Keep a full-height stair
  // opening at the northeast lift bank, and the centre open to the sky.
  plate(m.sheet,-32.15,32.15,18,29.15,4.573,.233);
  plate(m.sheet,-32.15,-16.2,-14.4,18,4.573,.233);
  plate(m.sheet,19.2,32.15,-14.4,18,4.573,.233);
  plate(m.sheet,-32.15,19.2,-29.15,-14.4,4.573,.233);
  plate(m.sheet,19.2,32.15,-23.1,-14.4,4.573,.233);
  plate(m.sheet,27.95,32.15,-29.15,-23.1,4.573,.233);
  for (const [f,out,width,count] of [[south,23.52,61,15],[north,21,58,14],[east,25.3,30,8]] as const) {
    for (let i=0;i<count;i++) {
      const x=width*((i+.5)/count-.5);
      for (const j of [-2.744,2.749]) {
        panel(m.dark,f,x,4.322,out+j,.287,.062,.272);
        panel(m.lamp,f,x,4.281,out+j,.179,.037,.158);
      }
    }
  }
  // West of the main south opening is the information counter. The
  // opposite partition looks through to the coffee bar beside the door.
  shopfront(k,south,29.011,-32.17,-6.33,13);
  shopfront(k,south,29.011,-1.39,32.17,17);
  portal(k,south,29.011,-3.86,4.94);
  shopfront(k,south,18.544,-16.2,-7.14,5);
  shopfront(k,south,18.544,-.58,19.2,10);
  portal(k,south,18.544,-3.86,6.56);
  shopfront(k,east,31.942,-10,12.31,11);
  shopfront(k,east,31.942,16.58,19.11,2);
  portal(k,east,31.942,14.445,4.27);
  shopfront(k,east,.624,-28.957,-24.042,3);
  shopfront(k,east,.624,-20.687,-18.542,2);
  box(m.plaster,-12.283,2.26,23.81,.185,4.102,10.347);
  box(m.plaster,-23.584,2.259,17.122,16.98,4.099,.21);
  box(m.plaster,-24.416,2.269,-20.517,15.47,4.13,.198);
  // Reception with an accessible lower return, projecting terrazzo top,
  // modesty panel, terminals, brochure holder, and a suspended wordmark.
  box(m.dark,-8.724,.314,23.918,.939,.202,4.81);
  box(m.oak,-8.724,.763,23.918,1.032,.826,4.903);
  box(m.plinth,-8.724,1.206,23.918,1.154,.098,5.036);
  box(m.oak,-8.663,.568,20.777,.977,.711,1.287);
  box(m.plinth,-8.63,.967,20.779,1.151,.093,1.338);
  for (let i=0;i<37;i++) box(m.brass,-8.196,.789,21.603+i*.129,.042,.735,.025);
  box(m.lamp,-8.202,1.138,23.831,.049,.022,4.671);
  for (const z of [22.36,24.829]) {
    box(m.dark,-8.766,1.265,z,.266,.041,.313);
    box(m.frame,-8.744,1.404,z,.085,.274,.09);
    box(m.dark,-8.709,1.595,z,.06,.393,.596);
    box(m.sage,-8.746,1.595,z,.017,.349,.554);
    box(m.recess,-8.428,1.282,z+.26,.204,.07,.139);
    box(m.clear,-8.421,1.407,z-.44,.038,.307,.215);
    box(m.plaster,-8.447,1.402,z-.44,.022,.264,.188);
    k.drum(m.dark,-10.04,.754,z,.308,.113);
    k.drum(m.frame,-10.04,.464,z,.056,.491);
    k.drum(m.dark,-10.04,.241,z,.271,.061);
  }
  const desk = localFace(-12.179,23.959,-Math.PI/2);
  print(m.dark,desk,"Centre d'Art Rodin",0,2.866,.023,5.82,.437);
  print(m.dark,desk,'SHANGHAI',0,2.192,.026,2.179,.231);
  for (const z of [22.3,24.743]) {
    k.drum(m.brass,-8.746,3.741,z,.018,1.168,.018,8);
    k.drum(m.sage,-8.746,3.01,z,.176,.363,.284);
    k.drum(m.lamp,-8.746,2.824,z,.219,.022);
  }
  // South axial sightline to the courtyard stays clear all the way.
  for (const x of [-6.003,-1.717]) {
    box(m.brass,x,ground+.003,23.759,.044,.008,9.98);
    for (const z of [20.11,21.7,27.341]) {
      k.drum(m.dark,x,.236,z,.141,.049,.15,10);
      k.drum(m.frame,x,.692,z,.028,.914,.035,8);
      k.drum(m.recess,x,1.177,z,.053,.123,.053,8);
    }
    box(m.recess,x,1.16,20.899,.013,.058,1.539);
  }
  // Support the lettering outside the two mullions flanking the door.
  const signFront=29.011+.318;
  box(m.sage,-3.86,3.721,signFront-.121,6.997,.997,.242);
  print(m.milk,south,"Centre d'Art Rodin",-3.86,3.721,signFront+.012,5.959,.482);
  cafe(k);
}

function cafe(k: France) {
  const { m, box, drum, print } = k;
  box(m.teal,13.181,2.256,23.751,.221,4.093,10.418);
  box(m.oak,10.755,.736,23.744,.949,1.05,6.241);
  box(m.plinth,10.755,1.283,23.744,1.071,.079,6.34);
  box(m.dark,12.571,.722,23.74,.979,1.013,6.722);
  for (const y of [1.28,1.78,2.32,2.87]) box(m.oak,12.673,y,23.742,.737,.064,6.85);
  for (let j=0;j<11;j++) {
    const z=20.937+j*.538;
    box(j%3===0?m.rose:m.plinth,12.539,1.987,z,.202,.35,.284);
    drum(j%2===0?m.sage:m.plaster,12.566,2.52,z,.101,.324,.118,8);
    if (j%2===0) drum(m.plaster,10.62,1.406,z,.064,.163,.048,10);
  }
  box(m.frame,10.81,1.631,24.964,.482,.605,.758);
  box(m.dark,10.561,1.537,24.964,.047,.397,.672);
  box(m.milk,10.518,1.745,24.964,.068,.05,.538);
  for (const x of [3.223,6.99]) for (const z of [20.895,26.569]) {
    drum(m.dark,x,.246,z,.34,.069);
    drum(m.frame,x,.614,z,.049,.733);
    drum(m.oak,x,.973,z,.577,.069,.584,20);
    drum(m.plaster,x+.221,1.054,z,.079,.107,.066,10);
    drum(m.brass,x+.221,1.008,z,.115,.018);
    for (const side of [-1,1]) {
      const u=x+.98*side;
      drum(m.teal,u,.682,z,.314,.108,.304);
      for (const dx of [-1,1]) for (const dz of [-1,1]) {
        m.oak.strut([u+dx*.228,.209,z+dz*.227],[u+dx*.164,.672,z+dz*.164],.045);
      }
      for (const dz of [-.214,.214]) m.oak.strut([u+side*.179,.669,z+dz],[u+side*.259,1.074,z+dz],.041);
      // Bentwood backs and green woven inserts are visible through
      // the glass from the courtyard as well as from the coffee counter.
      const back = (a:number): [number,number,number] =>
        [u+side*(.259+.019*Math.sin(a)),1.074+.241*Math.sin(a),z+.214*Math.cos(a)];
      for (let i=0;i<10;i++) {
        const p=back(i*Math.PI/10),q=back((i+1)*Math.PI/10);
        m.oak.strut(p,q,.036);
        m.teal.triangle([u+side*.259,1.074,z],p,q);
      }
      m.teal.quad([u+side*.218,.828,z-.166],back(Math.PI),back(0),[u+side*.218,.828,z+.166]);
      for (const j of [-2,-1,0,1,2]) {
        const a=z+j*.066;
        m.plinth.strut([u+side*.236,.963,a],[u+side*.274,1.19,a],.009);
      }
    }
    drum(m.frame,x,3.443,z,.015,1.783,.015,7);
    drum(m.oak,x,2.498,z,.094,.199,.343);
    drum(m.lamp,x,2.393,z,.249,.018);
  }
  print(m.plaster,south,'CAFE',6.444,3.686,29.128,2.57,.522);
}
