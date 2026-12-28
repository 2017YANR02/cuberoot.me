import { axisPitch, directions, elevation, grade, sideBay, sideSill, type Kit } from './space-bund-yokohama-kit';
import { doorPlates } from './space-bund-yokohama-signs';

// Three paired gates under a straight lintel. Only their bronze cresting
// arches. The inner, glazed second doors sit behind the ironwork in shadow.
function gate(k: Kit, x: number, centre: boolean) {
  const { m, box, span, bar, pane, rim, ring, medal, bead, carve } = k;
  const y = grade + 2.692;
  const w = 2.774;
  span(x,w+.18,grade-.211,grade,-1.769,.392,m.ash);
  span(x,w,centre ? 3.778 : grade,6.518,-1.895,-1.633,m.reveal);
  pane(x,5.639,-1.616,w-.14,.885,m.inner);
  if (centre) {
    // Retain the transom and its jambs. The two teak leaves, including
    // their clear upper lights, open into the throat of bund24Hall.
    pane(x,4.467,-1.604,w-.18,1.288,m.inner);
    box(x,4.446,-1.58,.146,1.321,.19,m.teak);
    for (const s of directions) span(x+s*1.2725,.175,.208,5.122,-1.64,-1.476,m.teak);
  } else {
    pane(x,2.701,-1.604,w-.18,4.82,m.reveal);
    rim(x,2.665,-1.64,w-.054,4.914,.175,.164,m.teak);
    box(x,2.726,-1.58,.146,4.761,.19,m.teak);
  }
  box(x,5.128,-1.548,w,.102,.201,m.teak);
  box(x,3.828,-1.566,w-.351,.103,.171,m.teak);
  span(x,w+.225,6.383,6.475,-1.808,.013,m.vault);
  for (const p of directions) {
    span(x+p*1.381,.094,grade-.033,6.42,-1.788,-.041,m.vault);
    span(x+p*1.311,.059,grade-.04,6.406,-1.632,-.134,m.alloy);
  }
  for (const s of directions) {
    span(x+s*1.355,.149,grade-.05,5.643,-.079,.163,m.alloy);
    if (!centre) {
      const panelX = x+s*.649;
      box(panelX,.794,-1.56,1.2,1.117,.14,m.teak);
      rim(panelX,.797,-1.496,.958,.881,.046,.05,m.teak);
      box(panelX,1.311,-1.506,1.193,.103,.134,m.teak);
      box(x+s*.09,1.856,-1.519,.061,1.082,.12,m.teak);
      span(x+s*.093,.033,1.516,2.224,-1.467,-1.37,m.brass);
    }
    for (const t of [1.9,3.409,4.804]) {
      box(x+s*1.367,t,.156,.151,.284,.059,m.edge);
      for (let i=-1;i<=1;i++) box(x+s*1.367,t+.069*i,.193,.138,.025,.033,m.iron);
    }
  }
  for (const s of directions) {
    // Fold the original ironwork against the two returns. Moving the
    // centre stile with a leaf leaves the pavement and lintel intact.
    const leaf = centre ? elevation(k.g,(u,h,z=0)=>k.face(s*(1.313-z),h,s*u-1.165)) : k;
    const { box, rim, bar, pane, ring, medal, bead, carve, wire } = leaf;
    if (centre && s>0) box(x,y,.167,.094,5.392,.147,m.iron);
    const u = x+s*.647;
    rim(u,y,.058,1.28,5.371,.103,.136,m.iron);
    rim(u,y,.179,1.178,5.194,.026,.033,m.alloy);
    for (const t of directions) {
      const cy = y + 1.935*t;
      box(u,y+t*1.32,.119,1.105,.123,.137,m.iron);
      box(u,y+t*1.32,.206,1.072,.031,.041,m.alloy);
      for (const sign of directions) bar([u-.57,cy-.555*sign,.087],[u+.57,cy+.555*sign,.087],.049,m.alloy);
      ring(u,cy,.109,.512,.512,.099,.123,m.reveal,24);
      ring(u,cy,.219,.466,.466,.028,.042,m.alloy,24);
      medal(u,cy,.183,.182,.182,.107,m.iron,14);
      medal(u,cy,.246,.123,.123,.046,m.alloy,16);
      medal(u,cy,.269,.078,.078,.027,m.iron,12);
      // A fine cast leaf at each diagonal and the small drop on each sash.
      for (let j=0;j<16;j++) {
        const a = Math.PI*(j+.5)/8;
        pane(u+.47*Math.cos(a),cy+.47*Math.sin(a),.264,.031,.031,m.edge);
      }
    }
    for (let i=-3;i<=3;i++) {
      box(u+.134*i,y,.101,.027,2.603,.038,m.iron);
      box(u+.134*i,y+.936,.119,.045,.155,.057,m.alloy);
    }
    box(u,y+1.024,.134,1.158,.029,.032,m.iron);
    for (let i=-1;i<=1;i++) {
      const a=u+i*.268;
      wire([[a-.083,4.181],[a-.078,4.082],[a-.052,4.033],[a,4.019],
        [a+.052,4.033],[a+.078,4.082],[a+.083,4.181]],.102,.024,.048,m.alloy);
    }
    // The oval repoussé panels are solid. The grilles above and below remain open.
    ring(u,y,.115,.495,.819,.089,.128,m.alloy,24);
    medal(u,y,.202,.445,.771,.117,m.reveal,24);
    ring(u,y,.247,.415,.708,.033,.066,m.iron,24);
    for (const p of directions) for (const t of directions) {
      const leaf: [number,number][] = [[.01,.045],[.018,.327],[.061,.436],[.106,.468],[.118,.326],
        [.198,.362],[.259,.357],[.225,.291],[.124,.223],[.334,.237],[.393,.179],[.316,.128],[.152,.143]];
      carve(leaf.map(([a,b])=>[u+p*a,y+t*b]),.253,.082,m.iron);
      const tendril: [number,number][] = [[.019,.013],[.108,.048],[.19,.097],[.32,.105],[.404,.16],
        [.393,.237],[.321,.289],[.254,.287],[.236,.242],[.268,.221]];
      wire(tendril.map(([a,b])=>[u+p*a,y+t*b]),.331,.031,.038,m.alloy);
      wire([[u+p*.066,y+t*.082],[u+p*.11,y+t*.204],[u+p*.098,y+t*.297],
        [u+p*.059,y+t*.387]],.328,.027,.021,m.alloy);
      wire([[u+p*.012,y+t*.514],[u+p*.142,y+t*.447],[u+p*.267,y+t*.39],
        [u+p*.327,y+t*.311],[u+p*.34,y+t*.239]],.278,.04,.045,m.iron);
    }
    box(u,y,.283,1.03,.076,.051,m.iron);
    ring(u,y,.325,.096,.096,.031,.058,m.alloy,12);
    bead(u,y,.372,.054,.054,.039,m.iron,8);
    for (const t of directions) {
      medal(u,y+t*.542,.311,.037,.037,.043,m.edge,8);
      box(u+.493*t,y,.218,.096,.546,.112,m.alloy);
    }
  }
  if (!centre) box(x,y,.167,.094,5.392,.147,m.iron);
  box(x,5.706,.072,2.858,.245,.225,m.alloy);
  box(x,5.815,.157,2.744,.044,.105,m.edge);
  for (let i=-12;i<=12;i++) box(x+i*.105,5.701,.189,.031,.169,.028,m.iron);
  // Shallow broken curves over the two leaves, with a cast scroll and finial.
  for (const s of directions) {
    const run: [number,number][] = [[0,6.08],[.29,6.061],[.53,6.008],[.82,5.907],[1.04,5.853],[1.33,5.823]];
    carve([...run,...run.slice().reverse().map(([u,v])=>[u,v-.052])].map(([u,v])=>[x+s*u,v]),.014,.139,m.alloy);
    ring(x+s*.354,5.918,.074,.132,.11,.044,.096,m.alloy,14);
    bead(x+s*.367,5.926,.147,.038,.032,.039,m.edge,8);
    bar([x+s*.421,5.964,.131],[x+s*.75,5.824,.131],.047,m.alloy);
    span(x+s*1.373,.098,5.803,6.084,-.013,.151,m.alloy);
    bead(x+s*1.373,6.105,.081,.059,.055,.054,m.edge,8);
  }
  span(x,.219,5.584,6.042,.084,.232,m.alloy);
  carve([[x-.085,6.022],[x-.066,6.328],[x,6.369],[x+.066,6.328],[x+.085,6.022]],.037,.147,m.alloy);
  medal(x,5.703,.249,.092,.092,.038,m.edge,10);
}

function lamp(k: Kit, x: number) {
  const { m, span, lathe, bead, bar } = k;
  const z = .656;
  span(x,1.043,-.139,1.277,.191,1.041,m.rough);
  span(x,1.074,1.264,1.339,.18,1.068,m.carved);
  lathe(x,z,[[.322,1.327],[.322,1.369],[.239,1.4],[.209,1.457],[.124,1.482],[.09,1.574],
    [.127,1.623],[.128,1.655],[.091,1.694],[.086,1.766],[.107,1.784],[.109,1.83],[.065,1.84],
    [.095,2.931],[.138,2.95],[.138,3.011],[.107,3.043],[.132,3.243],[.161,3.491],
    [.225,3.568],[.266,3.573],[.321,3.673],[.321,3.691],[.152,3.712],[.096,3.779]],m.iron,16);
  for (let i=0;i<6;i++) {
    const a = i*Math.PI/3, c = Math.cos(a), s = Math.sin(a);
    bar([x+c*.098,3.03,z+s*.098],[x+c*.165,3.221,z+s*.165],.042,m.alloy);
    bar([x+c*.165,3.22,z+s*.165],[x+c*.196,3.567,z+s*.196],.049,m.iron);
  }
  bead(x,3.89,z,.146,.171,.146,m.lamp,16);
  lathe(x,z,[[.095,4.012],[.163,4.033],[.159,4.061],[.11,4.076],[.059,4.129],[.021,4.13],
    [.029,4.158],[.01,4.211]],m.iron,14);
}

function cornerBay(k: Kit, s: number) {
  const { m, half, box, span, pane, carve, rim } = k;
  const x = sideBay*s;
  const inner = 7.822, halfOpening = .787;
  const wall = (l: number, r: number, lo: number, hi: number, z: number, mat: typeof m.stone) =>
    span(s*(l+r)/2,r-l,lo,hi,-.492,z,mat);
  wall(inner-.03,half,-.221,1.21,.067,m.rough);
  wall(inner-.049,half+.035,1.177,1.281,.136,m.carved);
  // Return the coursing onto the flank, with continuous shadow beds all
  // the way to the arris. The backing is cut away at the basement light.
  wall(inner-.01,sideBay-halfOpening,1.21,8.193,-.033,m.ash);
  wall(sideBay+halfOpening,half-.027,1.21,8.193,-.033,m.ash);
  wall(sideBay-halfOpening-.003,sideBay+halfOpening+.003,4.795,8.193,-.032,m.ash);
  wall(sideBay-.822,sideBay+.822,1.209,4.854,-.357,m.vault);
  // Broad bed joints and a flat seven-stone arch over the opening.
  for (let i=0;i<9;i++) {
    const a = 1.277+i*.589;
    if (i<6) {
      wall(inner,sideBay-halfOpening,a,a+.538,.021,m.rough);
      wall(sideBay+halfOpening,half,a,a+.538,.021,m.rough);
    } else wall(inner,half,a,a+.538,.021,m.rough);
  }
  for (const t of directions) {
    const outer = s*(s===t ? half : inner);
    carve([[outer,6.561],[x+t*1.63,6.561],[x+t*1.912,7.102],[outer,7.102]],-.345,.365,m.rough);
    carve([[outer,7.15],[x+t*1.943,7.15],[x+t*2.098,7.47],[outer,7.47]],-.339,.361,m.rough);
  }
  for (let i=-3;i<=3;i++) {
    const a = i-.465, b = i+.465;
    carve([[x+a*.461,6.561],[x+b*.461,6.561],[x+b*.593,7.47],[x+a*.593,7.47]],-.327,.373,m.rough);
  }
  wall(inner,half,7.481,7.917,.022,m.rough);
  wall(inner-.048,half+.07,7.894,8.027,.172,m.ash);
  wall(inner-.05,half+.149,8.011,8.152,.261,m.carved);
  wall(inner-.064,half+.1,8.139,sideSill,.15,m.rough);
  pane(x,2.947,-.292,1.641,3.602,m.glass[0]);
  rim(x,2.939,-.308,1.683,3.475,.128,.194,m.iron);
  for (const p of directions) box(x+p*.345,2.957,-.148,.047,3.233,.061,m.iron);
  for (let i=-1;i<=1;i++) box(x,2.927+.787*i,-.161,1.486,.06,.078,m.iron);
  rim(x,2.936,-.05,2.362,3.811,.368,.221,m.carved);
  rim(x,2.936,.158,2.233,3.711,.067,.068,m.rough);
  box(x,4.986,.068,2.454,.372,.325,m.rough);
  box(x,5.208,.121,2.666,.094,.356,m.carved);
  box(x,5.282,.094,2.523,.052,.319,m.rough);
  box(x,1.247,.139,2.614,.112,.224,m.carved);
  box(x,5.077,.268,.534,.028,.088,m.light);
}

export function entrance(k: Kit) {
  const { m, span, box, rim, ring, medal } = k;
  const x = axisPitch / 2;
  const jamb = k.half-.16;
  for (const s of directions)
    span(s*(jamb+1.185)/2,jamb-1.185,-.228,8.631,-2.778,-1.862,m.vault);
  span(0,2.37,3.779,8.631,-2.778,-1.862,m.vault);
  span(0,15.534,6.43,7.893,-1.927,.148,m.rough);
  span(0,15.631,6.581,6.773,-.25,.283,m.carved);
  span(0,15.571,6.761,7.06,-.214,.312,m.rough);
  span(0,15.328,7.034,7.073,-.175,.377,m.carved);
  span(0,15.586,7.061,7.581,-.169,.294,m.rough);
  span(0,15.635,7.558,7.672,-.211,.351,m.carved);
  span(0,15.771,7.659,7.888,-.205,.291,m.rough);
  for (const s of directions) {
    cornerBay(k,s);
    const u = x*s;
    span(s*7.22,1.231,-.164,7.571,-1.903,.297,m.rough);
    span(s*6.72,.283,-.118,6.866,-1.924,.359,m.carved);
    span(s*7.666,.324,-.149,7.751,-.418,.386,m.carved);
    span(s*7.343,.717,-.131,7.047,-.409,.405,m.rough);
    span(u,2.139,-.118,6.538,-1.929,.285,m.rough);
    span(u,2.29,-.106,1.353,-1.889,.381,m.rough);
    span(u,2.198,1.321,1.483,-1.91,.34,m.carved);
    rim(u,3.774,.271,1.872,4.319,.062,.049,m.carved);
    span(u,2.174,6.083,6.151,-1.921,.346,m.carved);
    span(u,2.211,6.141,6.347,-1.916,.335,m.rough);
    span(u,2.329,6.328,6.511,-1.909,.405,m.carved);
    box(u,7.324,.325,1.721,.523,.087,m.carved);
    for (const p of directions) for(let i=0;i<2;i++)
      ring(u+p*(.367+i*.194),7.324,.368+i*.008,.134,.125,.034,.026,m.rough,10);
    ring(u,7.324,.358,.284,.284,.058,.089,m.rough);
    medal(u,7.324,.401,.179,.179,.105,m.carved);
    lamp(k,u);
  }
  for (const i of [-1,0,1]) gate(k,i*axisPitch,i===0);
  doorPlates(k);
}
