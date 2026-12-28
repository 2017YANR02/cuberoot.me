import { corners, localFace, type Plan } from './space-shanghai-block';
import { box, facing, glassLine, library, lobby, north, pane, pi, range, shopRise, signs, type Jiayu } from './space-shanghai-bund-marina-centre-kit';
import { casework, chair } from './space-shanghai-bund-marina-centre-furniture';
import { vault } from './space-shanghai-bund-marina-centre-library';

const first = -30.76, last = -27.52, turn = -25.52;
const centre = 17.683;
const hole: Plan = [[15.662,first],[19.704,first],[19.704,turn],[15.662,turn]];

// The photographed stair stringer has a colourful floral infill on the
// first flight only. Build the foliage from small two-tone leaves, keeping
// the landing and the clear space over all six flights unobstructed.
function stairPainting({m}: Jiayu) {
  const f = localFace(centre-2.023,first,pi/2);
  const y = lobby+.018;
  m.brass.triangle(f(.019,y),f(3.24,y),f(3.24,y+1.412));
  pane(m.brass,f,3.24,5.239,y,y+1.412);
  for (const i of range(13)) {
    const a = .868+i*.338, h = Math.min(1.06,a*.34)*(.765+.223*Math.sin(i*2.69));
    const u = a+.095*Math.cos(i*4.2), d = .006+.002*i;
    m.pine.quad(f(a-.016,y,d),f(a+.016,y,d),f(u+.009,y+h,d),f(u-.009,y+h,d));
    for (const s of signs) {
      m.hedge.triangle(f(a,y,d+.001),f(a+s*.079,y+.075,d+.001),f(a+s*.228,y+h*.72,d+.001));
    }
    for (const j of range(5)) {
      const t = j*pi*.4+i*.61;
      const p = (k: number,r: number) => f(u+.115*r*Math.cos(t+k),y+h+.089*r*Math.sin(t+k),d+.003);
      (j%2 ? m.marine : m.pine).quad(f(u,y+h,d+.003),p(-.55,.656),p(0,1),p(.55,.649));
    }
    pane(m.cloth,f,u-.026,u+.026,y+h-.028,y+h+.028,d+.004);
  }
}

// The retail itinerary uses its own split levels at the north-east corner.
// Cut the well out of all three plates. Nine 160 mm rises per flight let
// the shared walking mesh follow the stair without invisible ramps.
function stair(k: Jiayu) {
  const {m, slab, shell} = k;
  stairPainting(k);
  box(m.walnut,18.44,lobby+.003,-31.24,9.941,.016,16.414);
  const wing: Plan = [[13.386,-37.65],[23.416,-37.65],[23.686,-22.74],[13.386,-22.74]];
  for (const i of [1,2]) {
    const top = lobby+i*shopRise;
    slab(m.walnut,wing,top-.226,top,[hole]);
    m.mahogany.strut([13.424,top+1.038,-37.569],[23.408,top+1.038,-37.569],.059);
    pane(m.glass,facing,13.449,23.409,top+.019,top+1.014,-37.569);
  }
  slab(m.marble,corners(shell),library-.34,library,[hole]);
  // Glass at the northern corner, timber handrails, dark balusters and a
  // brighter continuous nosing make the two opposing flights legible.
  for (const i of [0,1,2]) {
    const low = lobby+i*shopRise, mid = low+shopRise/2;
    box(m.walnut,centre,mid-.098,(turn+last)/2,4.04,.196,turn-last);
    for (const s of signs) {
      const x = centre+s*1.01;
      const h = s<0 ? low : mid, z = s<0 ? first : last;
      const tread = (j: number) => z-j*s*.36;
      for (const j of range(9)) {
        const y = h+(j+1)*.16, dz = tread(j+.5);
        box(m.walnut,x,y-.047,dz,2.008,.094,.359);
        box(m.brass,x,y-.004,tread(j+.097),1.921,.012,.028);
        for (const q of signs) {
          const u = x+q*.926;
          m.dark.strut([u,y-.031,dz],[u,y+.996,dz],.033);
          // A pair of narrow diamonds surrounds the centre of each
          // wrought-iron baluster. Keep the corners open in silhouette.
          const ym = y+(j%2===0 ? .403 : .621);
          for (const side of signs) {
            const tip = dz+side*.064;
            for (const d of signs) {
              const y0 = ym+d*.099;
              const l = u-d*.011, r = u+d*.011;
              m.dark.quad([l,y0,dz],[l,ym,tip-.014],[l,ym,tip+.014],[l,y0,dz+.013]);
              m.dark.quad([r,y0,dz],[r,y0,dz+.013],[r,ym,tip+.014],[r,ym,tip-.014]);
            }
          }
        }
      }
      for (const q of signs) {
        const u = x+q*.926;
        m.mahogany.strut([u,h+1.072,tread(0)],[u,h+2.512,tread(9)],.082);
        m.dark.strut([u,h-.072,tread(0)],[u,h+1.368,tread(9)],.163,4,.193);
      }
    }
    const y = mid+1.072;
    m.mahogany.chain([[centre-1.936,y,last],[centre-1.936,y,turn-.076],
      [centre+1.936,y,turn-.076],[centre+1.936,y,last]],.075);
    for (const j of range(13)) {
      const x = centre+(j-6)*.32;
      m.dark.strut([x,mid,turn-.076],[x,y,turn-.076],.038);
    }
    const guard = low+shopRise+1.055;
    m.mahogany.chain([[15.565,guard,first],[15.565,guard,turn+.082],
      [19.804,guard,turn+.082],[19.804,guard,first]],.081);
    for (const x of [15.565,19.804]) {
      for (const j of range(14)) {
        const a = first+j*.404;
        m.dark.strut([x,guard-1.068,a],[x,guard,a],.033);
      }
    }
    pane(m.glass,facing,15.565,19.804,guard-1.048,guard-.021,turn+.082);
    if (i===2) {
      pane(m.glass,facing,15.639,centre-.077,library+.01,guard-.021,first-.045);
      box(m.mahogany,16.627,guard,first-.045,2.086,.076,.071);
    }
  }
}

function bookTable(k: Jiayu, x: number, z: number, y: number) {
  const {m,cylinder} = k;
  box(m.mahogany,x,y+.396,z,1.584,.766,3.242);
  box(m.walnut,x,y+.827,z,1.694,.125,3.414);
  for (const s of signs) {
    for (const j of range(5)) {
      const t = z+(j-2)*.662;
      const height = .079+.151*Math.abs(Math.sin(x*j+z+s));
      box(m.plaster,x+s*.443,y+.889+height/2,t,.491,height,.428);
      const color = [m.marine,m.pine,m.crimson,m.cloth,m.walnut][j];
      box(color,x+s*.445,y+.899+height,t,.503,.024,.446);
      box(color,x+s*.691,y+.895+height/2,t,.029,height+.014,.437);
    }
  }
  m.brass.strut([x,y+.875,z],[x,y+2.094,z],.049,6);
  cylinder(m.lamp,x,y+2.142,z,.468,.431,.452,16);
  for (const s of signs) cylinder(m.mahogany,x,y+2.142+s*.219,z,.473,.026,.473,16);
}

function entranceShop(k: Jiayu) {
  const {m} = k;
  const low = lobby, high = library-.34;
  // The west portal opens directly into the office lobby. Its clear centre
  // line connects the basin entrance to the stairs without leaving the site.
  const partition = (a: number,b: number,y=low) =>
    box(m.mahogany,13.378,(y+high)/2,(a+b)/2,.229,high-y,b-a);
  partition(north,-35.71);
  partition(-33.251,-22.764);
  partition(-35.71,-33.251,low+2.56);
  box(m.walnut,18.51,(high+low)/2,-22.72,10.472,high-low,.197);
  for (let i=0;i<3;i++) {
    const y = lobby+i*shopRise;
    box(m.mahogany,23.146,y+.217,-29.531,.437,.422,7.884);
    for (let j=0;j<3;j++) {
      casework(k,localFace(22.991,-32.176+j*2.648,pi/2),0,y+.408,2.498,1.949,5,33+i*6+j,false,i===0);
    }
    for (const x of [14.615,21.764]) {
      box(m.walnut,x,y+.511,-24.42,1.193,1.012,.993);
      box(m.cloth,x,y+1.072,-24.42,1.207,.119,1.015);
    }
    for (const x of [14.82,21.38]) {
      box(m.mahogany,x,y+2.607,-30.157,.076,.111,12.413);
      box(m.lamp,x,y+2.538,-30.157,.039,.034,12.146);
      for (const j of range(5)) {
        const t = -35.171+j*2.37;
        box(m.dark,x,y+2.51,t,.242,.094,.232);
        box(m.lamp,x,y+2.455,t,.122,.028,.121);
      }
    }
  }
  for (const z of [-31.752,-29.492,-27.231,-24.972]) {
    casework(k,localFace(13.927,z,-pi/2),0,lobby+.285,2.121,2.022,4,84);
    box(m.mahogany,13.71,lobby+.146,z,.482,.298,2.118);
  }
  // Suspended pin lights above the transparent display island.
  box(m.brass,20.981,low+.389,-34.231,1.314,.746,2.41);
  box(m.glass,20.981,low+1.021,-34.231,1.292,.549,2.373);
  box(m.mahogany,20.981,low+2.57,-34.231,1.142,.082,2.245);
  for (const j of range(10)) {
    const x = 20.981+Math.cos(j*2.331)*.451, z = -34.231+Math.sin(j*2.59)*.912;
    const y = low+1.354+.095*j;
    m.brass.strut([x,low+2.542,z],[x,y,z],.017);
    box(m.lamp,x,y,z,.079,.133,.079);
  }
  for (const x of [14.619,21.609]) {
    bookTable(k,x,-34.312,library);
    for (const h of [low+shopRise,low+2*shopRise]) {
      box(m.walnut,x,h+.43,-34.335,1.232,.826,2.476);
      box(m.brass,x,h+.841,-34.335,1.162,.044,2.377);
      for (let j=0;j<5;j++) box([m.pine,m.white,m.crimson,m.cloth,m.marine][j],x,h+.936,
        -35.279+.456*j,.418,.176,.361);
    }
  }
}

function gallery(k: Jiayu) {
  const {m} = k;
  const y = library;
  vault(k,localFace(0,-20.118,pi/2),-19.716,15.705,2.358,1.919,10);
  box(m.plaster,-.824,y+2.227,-22.297,28.382,4.454,.533);
  box(m.plaster,-15.702,y+2.198,-20.13,.233,4.396,4.068);
  for (const s of signs) {
    for (const d of [1.359,1.478]) box(m.granite,1.718,y+.005,-20.118+s*d,34.915,.009,.061);
  }
  for (const j of range(8)) {
    const x = -14.36+j*3.537;
    casework(k,localFace(x,-21.859,0),0,y+.382,2.153,1.895,4,61+j,true);
    box(m.plaster,x,y+.197,-22.061,2.285,.417,.501);
    const u = x+1.568;
    box(m.plaster,u,y+1.202,-21.934,.384,2.406,.304);
    box(m.brass,u,y+1.609,-21.716,.067,.495,.088);
    k.cylinder(m.lamp,u,y+1.936,-21.694,.097,.248,.135,8);
  }
  for (const [x,w] of [[-15.254,4.831],[-7.9,5.799],[7.174,4.268],[13.317,3.54]]) {
    box(m.plaster,x,y+2.24,-17.96,w,4.48,.376);
  }
  for (const x of [-11.83,0,10.428]) {
    box(m.plaster,x,y+3.813,-17.971,2.851,1.295,.398);
    for (const s of signs) box(m.marble,x+s*1.093,y+1.556,-18.132,.091,3.114,.112);
  }
  // Small framed paper cut-outs for the rotating gallery. Each print
  // is built from the same timber, mat board and coloured paper stock.
  for (const [j,x] of [-14.165,-9.246,-6.633,-2.989,3.036,6.369,8.095,13.248].entries()) {
    const f = localFace(x,Math.abs(x)<4 ? -17.851 : -18.159,pi);
    const ink = [m.marine,m.pine,m.crimson][j%3], h = y+1.479;
    box(m.mahogany,0,h,.016,1.02,1.311,.071,f);
    pane(m.plaster,f,-.467,.467,h-.611,h+.611,.057);
    pane(m.cloth,f,-.364,.364,h-.471,h+.471,.061);
    for (const i of range(5)) {
      const u = -.364+i*.147;
      const v = h-.105+.146*Math.sin(i+j);
      pane(ink,f,u,u+.145,h-.471,v,.066);
    }
    const u = .105*Math.cos(j*2.1);
    m.white.triangle(f(u-.222,h-.019,.07),f(u+.151,h-.019,.07),f(u,h+.359,.07));
    m.brass.strut(f(-.272,h+.748,.112),f(.272,h+.748,.112),.043);
    m.brass.strut(f(0,h+.748,-.031),f(0,h+.748,.112),.034);
    box(m.lamp,0,h+.719,.116,.439,.019,.047,f);
  }
  // General books on the west, cafe to the east, the tall library cut out
  // between them. Every smaller room has its own ceiling below the next bay.
  k.slab(m.plaster,[[-20.938,-39.399],[23.394,-39.399],[23.677,-22.599],
    [21.559,-22.599],[21.616,-18.032],[-20.938,-18.032]],y+4.392,y+4.614);
  box(m.plaster,-11.838,y+4.506,-9.032,13.75,.226,18.017);
  box(m.plaster,10.233,y+4.504,-9.82,10.394,.229,16.371);
  box(m.mahogany,-18.223,y+2.197,-10.066,.626,4.392,15.031);
  pane(m.glass,localFace(-18.011,-1.311,pi/2),-1.292,1.299,y,y+4.391);
  box(m.walnut,-18.01,y+2.197,-1.328,.205,4.391,.155);
  // Low cabinets under the western run of windows, with the reading
  // tables and books visible from the promenade through the clear glass.
  box(m.walnut,-11.822,y+.351,-.381,12.397,.702,.424);
  box(m.mahogany,-11.826,y+.724,-.381,12.396,.069,.503);
  for (const j of range(6)) {
    const x = -17.586+j*2.298;
    box(m.walnut,x,y+2.312,-.276,.133,4.155,.211);
    box(m.lamp,x+.91,y+4.327,-1.345,1.638,.057,.074);
  }
  for (const i of range(5)) {
    const z = -15.868+i*2.822;
    casework(k,localFace(-5.526,z,pi/2),0,y+.389,2.674,3.226,7,86+i,false,true);
    casework(k,localFace(-17.635,z,-pi/2),0,y+.389,2.674,3.226,7,101+i);
  }
  for (const x of [-17.781,-5.381]) box(m.mahogany,x,y+.193,-10.224,.443,.388,13.995);
  for (const x of [-14.071,-9.229]) for (const z of [-11.942,-5.539]) bookTable(k,x,z,y);
  // Partitions behind the public rooms close the edge of the plate.
  box(m.plaster,-15.629,y+2.204,-30.65,.435,4.408,17.464);
  box(m.plaster,-1.152,y+2.204,-37.843,28.635,4.408,.287);
  box(m.walnut,-1.197,y+2.161,-22.623,28.685,4.314,.137);
  box(m.plaster,13.219,y+2.195,-31.007,.188,4.39,16.894);
  for (const z of [-29.188,-26.862,-24.536]) {
    casework(k,localFace(13.68,z,-pi/2),0,y+.381,2.194,3.479,7,121);
    box(m.walnut,13.484,y+.191,z,.42,.388,2.189);
  }
  for (const x of [-16.219,-6.627]) {
    box(m.walnut,x,y+4.356,-9.783,.147,.104,15.831);
    for (const j of range(6)) box(m.lamp,x,y+4.291,-15.989+2.543*j,.098,.031,.19);
  }
  box(m.plaster,21.044,y+2.186,-17.73,.213,4.372,9.476);
  box(m.plaster,18.076,y+4.522,-15.843,5.881,.254,4.507);
  box(m.walnut,18.076,y+2.194,-13.655,5.876,4.387,.255);
}

function coffee(k: Jiayu) {
  const {m,cylinder,name} = k;
  const y = library;
  box(m.walnut,10.174,y+.008,-9.918,10.044,.023,16.193);
  box(m.mahogany,15.286,y+2.201,-10.949,.375,4.402,14.274);
  for (let i=0;i<3;i++) {
    const z = -3.628-i*2.552;
    casework(k,localFace(5.504,z,-pi/2),0,y+.249,2.446,3.23,7,54+i);
  }
  box(m.walnut,5.309,y+.124,-6.18,.479,.248,7.512);
  // Drawn curtains are gathered near the sill, revealing the harbour
  // through the original clear bays between the two steel columns.
  for (const x of [5.788,8.706,11.731,14.326]) {
    for (const i of range(7)) {
      const a = x+(i-3)*.069, b = x+(i-3)*.024;
      const z = glassLine-.249-(i%2)*.063;
      m.cloth.strut([a,y+.038,z],[b,y+1.282,z],.076,4,.073);
      m.cloth.strut([b,y+1.282,z],[a,y+4.353,z],.077,4,.077);
    }
    box(m.brass,x,y+1.273,glassLine-.283,.218,.121,.203);
  }
  for (const x of [7.455,10.147,13.093]) {
    const z = -3.668;
    box(m.mahogany,x,y+.086,z,.551,.13,.554);
    cylinder(m.walnut,x,y+.411,z,.154,.643,.087,8);
    box(m.walnut,x,y+.774,z,.873,.081,.747);
    box(m.brass,x,y+.817,z,.77,.014,.693);
    box(m.walnut,x,y+.831,z,.731,.016,.657);
    cylinder(m.white,x+.114,y+.846,z,.111,.017,.12,10);
    cylinder(m.plaster,x+.114,y+.91,z,.068,.113,.084,10);
    cylinder(m.mahogany,x+.114,y+.967,z,.069,.006,.071,10);
    for (const d of signs) chair(k,x+d*.728,y+.018,z,d*pi/2);
  }
  for (const x of [6.946,8.019]) {
    box(m.mahogany,x,y+.164,-7.827,1.062,.283,1.246);
    box(m.hide,x,y+.392,-7.836,1.059,.244,1.267);
    box(m.hide,x,y+.731,-8.344,1.049,.731,.264);
    for (const s of signs) box(m.hide,x+s*.444,y+.55,-7.821,.159,.614,1.203);
    for (const j of range(4)) box(m.brass,x-.288+j*.186,y+.817,-8.201,.021,.02,.027);
  }
  box(m.marble,7.49,y+.427,-6.211,1.978,.083,.723);
  for (const s of signs) box(m.mahogany,7.491+s*.797,y+.241,-6.211,.098,.416,.58);
  for (const z of [-5.118,-8.742,-12.431,-16.13]) {
    box(m.mahogany,10.11,y+4.371,z,9.861,.069,.151);
    for (const x of [6.64,9.785,13.372]) cylinder(m.lamp,x,y+4.321,z,.077,.04,.077,8);
  }
  box(m.mahogany,7.076,y+1.931,-14.142,3.775,3.866,.215);
  name(facing,'COFFEE',[7.111,y+2.684,-14.022],2.706,.344,.026,m.brass);
  box(m.walnut,7.144,y+.551,-12.756,3.519,1.075,1.159);
  box(m.marble,7.144,y+1.129,-12.756,3.614,.119,1.234);
  box(m.steel,7.519,y+1.437,-12.826,.957,.497,.467);
  box(m.dark,7.519,y+1.381,-12.574,.698,.258,.153);
  for (const x of [6.159,6.388,6.621]) cylinder(m.white,x,y+1.293,-12.622,.064,.201,.081,10);
  for (const i of range(22)) {
    const x = 5.517+i*.156;
    box(m.brass,x,y+.558,-12.166,.032,.923,.041);
  }
  for (const x of [5.964,7.201,8.39]) {
    m.brass.strut([x,y+4.384,-12.375],[x,y+2.409,-12.375],.024);
    cylinder(m.brass,x,y+2.281,-12.375,.219,.266,.104,10);
    cylinder(m.lamp,x,y+2.149,-12.375,.199,.031,.199,10);
  }
}

export function bookstore(k: Jiayu) {
  stair(k);
  entranceShop(k);
  gallery(k);
  coffee(k);
}
