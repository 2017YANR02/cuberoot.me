import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import { bay, both, type Gallery } from './space-shanghai-bund01-studio';
import { turnGlass } from './space-shanghai-bund01-glass';

function coffee(k: Gallery, f: Face, x: number, y: number, z: number) {
  const { m } = k;
  turnGlass(k,f,m.chalk,x,y,z,[
    [.001,0],[.047,0],[.077,.007],[.077,.013],[.061,.011],[.037,.005],
    [.026,.009],[.028,.019],[.038,.033],[.041,.071],[.037,.071],[.036,.063],
  ],14);
  onFace(k.g,f,new THREE.TorusGeometry(.019,.0046,5,12,Math.PI * 1.22)
    .rotateZ(-Math.PI * .61).translate(x + .039,y + .046,z),m.chalk);
  onFace(k.g,f,new THREE.CircleGeometry(.036,14).rotateX(-Math.PI / 2)
    .translate(x,y + .063,z),m.walnut);
  onFace(k.g,f,new THREE.RingGeometry(.026,.033,14).rotateX(-Math.PI / 2)
    .translate(x,y + .0636,z),m.timber[0]);
}

function stool(k: Gallery, x: number, z: number) {
  const { m, edge } = k;
  const f = edge(x,z,Math.PI / 2);
  turnGlass(k,f,m.iron,0,0,0,[
    [.001,0],[.182,0],[.203,.009],[.198,.017],[.079,.032],[.032,.059],
    [.025,.088],[.025,.552],[.057,.576],[.104,.598],
  ],14);
  turnGlass(k,f,m.walnut,0,.596,0,[
    [.003,0],[.184,0],[.201,.012],[.199,.039],[.177,.043],[.004,.038],
  ],16);
  onFace(k.g,f,new THREE.TorusGeometry(.147,.01,5,14).rotateX(Math.PI / 2)
    .translate(0,.215,0),m.nickel);
  k.g.beam(f(-.147,.215), f(.147,.215), .014, m.nickel);
}

function readingCounter(k: Gallery) {
  const { m, box, edge } = k;
  const f = edge(38.582,5.882,Math.PI / 2);
  const w = 8.089, h = .963;
  box(m.iron,0,.046,-.161,w - .122,.091,.321,f);
  box(m.lacquer,0,.462,-.328,w,.854,.035,f);
  box(m.iron,0,h - .088,0,w,.069,.727,f);
  box(m.walnut,0,h - .029,0,w + .039,.059,.749,f);
  box(m.brass,0,h - .068,.366,w - .017,.008,.012,f);
  for (const y of [.112,.492]) box(m.walnut,0,y,-.151,w,.036,.357,f);
  const rhythm = (w - .038) / 14;
  for (const j of bay(15)) {
    const x = (j - 7) * rhythm;
    box(m.iron,x,.488,-.152,.027,.804,.373,f);
    if (j === 14) continue;
    for (const row of bay(2)) {
      if ((j + row) % 4 === 2) continue;
      const y = row * .38 + .13;
      const palette = [m.pale,m.walnut,m.ink,m.stone,m.mist,m.gold,m.lacquer,m.clay];
      // The vertical cubbies continue down from the steel window rhythm.
      // Leave a few bays open for bags and landscape-format catalogues.
      if ((row + 2 * j) % 5 === 0) {
        for (const i of bay(3)) {
          box(palette[(j + i) % palette.length], x + .226 + .011 * i, y + .017 + .034 * i,
            -.116,.32,.032,.214,f);
          box(m.pale,x + .228 + .011 * i, y + .017 + .034 * i,-.005,.304,.021,.014,f);
        }
        continue;
      }
      for (const i of bay(5 + (j + row) % 3)) {
        const h = .194 + .077 * (1 + Math.cos(1.793 * i + .391 * j)) / 2;
        const u = x + .055 + .053 * i, d = -.103 + .014 * Math.cos(j * .629 + i * .491);
        const cover = palette[(j + 5 * i + row) % palette.length];
        box(cover, u,y + h / 2,d,.048,h,.182,f);
        if (i % 2 === 0) box(m.trim,u,y + h - .049,d + .093,.032,.021,.006,f);
      }
    }
  }
  for (const [i,x] of [-3.231,-1.68,-.504,.976,2.091,3.176].entries()) {
    stool(k,37.697 + .068 * Math.cos(i),5.882 + x);
    if (i === 1 || i === 4) {
      coffee(k,f,x + .225,h,.085);
      box(m.pale,x - .036,h + .009,.137,.299,.018,.216,f);
      box(m.ink,x - .036,h + .02,.137,.303,.005,.222,f);
      box(m.trim,x - .036,h + .023,.089,.137,.003,.021,f);
    }
  }
}

function service(k: Gallery) {
  const { m, box, edge, pane } = k;
  const f = edge(29.539,4.346,-Math.PI / 2);
  const w = 5.281;
  box(m.iron,0,.071,-.052,w - .144,.142,.681,f);
  box(m.lacquer,0,.508,-.026,w,.81,.732,f);
  box(m.stone,0,.935,0,w + .049,.071,.823,f);
  for (const i of bay(7)) {
    const x = (i - 3) * .742;
    box(m.iron,x,.529,.354,.731,.71,.031,f);
    box(m.brass,x,.815,.376,.234,.015,.023,f);
  }
  // Compact double-group espresso machine with a drip tray, portafilter
  // handles and a small stack of cups on its warming rack.
  const e = edge(29.527,4.986,-Math.PI / 2);
  box(m.iron,0,1.019,0,.822,.097,.491,e);
  box(m.nickel,0,1.226,-.138,.794,.357,.173,e);
  box(m.nickel,0,1.375,0,.852,.185,.466,e);
  box(m.lacquer,0,1.378,.235,.787,.102,.018,e);
  box(m.trim,0,1.472,0,.743,.017,.319,e);
  for (const s of both) {
    box(m.nickel,s * .393,1.181,0,.053,.278,.424,e);
    box(m.lacquer,s * .188,1.237,.106,.118,.103,.106,e);
    box(m.nickel,s * .188,1.179,.104,.056,.034,.062,e);
    box(m.iron,s * .238,1.215,.213,.198,.022,.049,e);
    pane(m.opal,e,s * .206,1.38,.246,.086,.021);
    coffee(k,e,s * .25,1.481,.019);
  }
  for (const i of bay(13)) box(m.nickel,(i - 6) * .049,1.077,.087,.036,.017,.249,e);
  box(m.nickel,1.435,1.042,-.025,.371,.132,.318,f);
  turnGlass(k,f,m.iron,1.435,1.103,-.017,[
    [.102,0],[.11,.037],[.107,.145],[.064,.201],[.047,.226],[.026,.23],
  ],14);
  turnGlass(k,f,m.clear,1.435,1.319,-.017,[
    [.046,0],[.118,.117],[.118,.189],
  ],14);
  turnGlass(k,f,m.lacquer,1.435,1.506,-.017,[[.111,0],[.122,.013],[.001,.018]],14);
  box(m.iron,-1.763,.993,.091,.245,.045,.156,f);
  box(m.nickel,-1.763,1.084,.067,.061,.164,.066,f);
  box(m.lacquer,-1.763,1.182,.066,.375,.263,.039,f);
  pane(m.stone,f,-1.763,1.182,.087,.341,.224);
  for (const y of [1.527,1.947]) {
    box(m.walnut,.202,y,-.292,2.189,.043,.191,f);
    for (const s of both) box(m.brass,.202 + .87 * s,y - .051,-.302,.025,.091,.142,f);
  }
}

export function museumCafe(k: Gallery) {
  readingCounter(k);
  service(k);
}
