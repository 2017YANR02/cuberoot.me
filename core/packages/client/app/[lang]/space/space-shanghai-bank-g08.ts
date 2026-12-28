import { between, block, counterclockwise, front, sides, wall, type Face, type Plan } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { inset, up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// OSM contributors, way 865188855. The eight vertices trace the eaves.
// https://www.openstreetmap.org/way/865188855
// FEHORIZON Plaza, north panorama, lower right: two storeys, blue canopy,
// grey roof, alternating narrow lights, wide blinds and a dark floor band.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// Cool light on the southern frontage: https://www.fehorizon.com/whhj.jhtml
// No confirmed building name. Heights, roof pitch, reverse elevations and
// interior fittings are inferred. Dimensions are metres above block datum.
const way = 865188855;
const floor = .12, band = 3.31, upper = 3.79, eave = 6.89;

// Left and right limits as percentages of each face, looking from outside.
// Faces 4, 3 and 2 are the three visible runs in the panorama, west to east.
const openings: [number, number][][] = [
  [[5,16], [21,25], [33,45], [52,56], [61,65], [73,86], [91,95]],
  [[4,8], [13,23], [32,42], [47,51], [56,66], [74,78], [84,95]],
  [[14,26], [31,43], [50,54], [59,63], [67,78], [83,94]],
  [[6,9], [18,25], [29,32], [36,44], [53,61], [69,72], [77,85], [90,97]],
  [[5,9], [10,22], [23,34], [39,43], [50,54], [59,67], [70,73], [78,90]],
  [[6,17], [21,25], [32,36], [40,52], [58,70], [75,79], [83,95]],
  [[4,15], [23,27], [33,45], [51,55], [65,69], [75,86], [91,95]],
  [[9,19], [28,56], [71,81]],
];

function palette(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  return {
    base: new Members(g, finish('Bush hammered plinth', 0x898d8b, .05, .81, .024)),
    cladding: new Members(g, finish('Pearl grey panels', 0xc4c8c6, .16, .58, .04)),
    trim: new Members(g, finish('Graphite joinery', 0x35414a, .46, .35, .038)),
    roof: new Members(g, finish('Weathered sheet metal', 0x9ea6aa, .37, .6, .038)),
    glass: new Members(g, architecturalGlass(finish('Window glass', 0x6690a2, .2, .19))),
    shadow: new Members(g, finish('Unlit rooms', 0x263747, .09, .7, .038)),
    cool: new Members(g, finish('Daylight tubes', 0xa1d9ff, .04, .51, .89)),
    warm: new Members(g, finish('Entrance downlights', 0xffddab, .07, .46, 1.06)),
    blue: new Members(g, finish('Blue awning', 0x428eb6, .15, .54, .074)),
  };
}
type Finish = ReturnType<typeof palette>;

function windowBay(m: Finish, f: Face, l: number, r: number, low: number, high: number, seed: number) {
  const width = r-l, x = (l+r)/2, h = high-low, y = (low+high)/2;
  const wide = width > 1.48;
  // Opaque returns stop at the glass rebate. The rooms extend another
  // 1.3 m back from the glazing, so the blinds and desk edges have parallax.
  for (const u of [l+.038, r-.038]) solid(m.trim, f, [u,y,-.094], [.078,h,.27]);
  for (const v of [low+.052, high-.052]) solid(m.trim, f, [x,v,-.092], [width-.076,.106,.267]);
  solid(m.trim, f, [x,low+.695,-.059], [width-.08,.061,.171]);
  if (wide) solid(m.trim, f, [x,y,-.062], [.062,h-.18,.16]);
  m.glass.quad(f(r,low,-.115),f(r,high,-.115),f(l,high,-.115),f(l,low,-.115));

  const lamp = seed%13 === 1 ? m.warm : seed%7 < 4 ? m.cool : m.shadow;
  const back = -1.48;
  const left = l-.056, right = r+.056;
  lamp.quad(f(right,low,back),f(right,high,back),f(left,high,back),f(left,low,back));
  const lining = lamp===m.shadow ? m.shadow : m.blue;
  lining.quad(f(left,low,back),f(left,high,back),f(left,high,-.17),f(left,low,-.17));
  lining.quad(f(right,low,-.17),f(right,high,-.17),f(right,high,back),f(right,low,back));
  lamp.quad(f(left,high-.052,back),f(right,high-.052,back),f(right,high-.052,-.28),f(left,high-.052,-.28));
  const drop = [.16,.58,1.78,2.36,.74,1.31,.24,2.79,.35][seed%9] * (lamp===m.cool ? .61 : 1);
  const fabric = seed%4 === 0 ? m.cladding : m.roof;
  fabric.quad(f(r,high-drop,-.247),f(r,high,-.247),f(l,high,-.247),f(l,high-drop,-.247));
  m.trim.strut(f(l,high-drop,-.247),f(r,high-drop,-.247),.031);
  if (wide && seed%3 !== 0) {
    solid(m.base, f, [x,low+.73,-1.09], [width*.79,.065,.62]);
    solid(m.trim, f, [x,low+.38,-1.28], [width*.68,.72,.095]);
    solid(m.shadow, f, [x+width*.13,low+.968,-1.06], [.48,.414,.088]);
  }
}

function entry(m: Finish, f: Face, x: number, w: number) {
  const l = x-w/2, r = x+w/2;
  // Set the sliding pair inside the fixed sidelights. The centre panels
  // overlap their neighbours at the two tracks but never share a plane.
  for (let i=0; i<4; i++) {
    const a = l + w*i/4, b = a + w/4;
    const d = i===1 || i===2 ? -.21 : -.092;
    m.glass.quad(f(b,floor,d),f(b,band,d),f(a,band,d),f(a,floor,d));
    for (const u of [a+.028,b-.028]) solid(m.trim,f,[u,1.52,d],[.058,2.8,.106]);
    solid(m.roof,f,[(a+b)/2,1.095,d+.016],[b-a-.066,.044,.031]);
    solid(m.trim,f,[(a+b)/2,.19,d],[b-a-.06,.145,.096]);
  }
  solid(m.trim,f,[x,2.982,-.075],[w,.245,.411]);
  solid(m.warm,f,[x,2.852,-.042],[w*.8,.023,.073]);
  solid(m.base,f,[x,.677,-2.3],[w*.55,1.12,.65]);
  solid(m.cladding,f,[x,1.24,-2.29],[w*.57,.076,.73]);
  solid(m.warm,f,[x,1.153,-1.946],[w*.52,.037,.037]);
  for (const u of [l+.18,r-.18]) solid(m.cool,f,[u,1.6,-2.93],[.21,2.96,.087]);

  const reach = 2.92, half = w/2+.77;
  const left = x-half, right = x+half;
  const top = (u: number, d: number) => f(u,3.255-d*.099,d);
  m.blue.quad(top(left,reach),top(right,reach),top(right,0),top(left,0));
  m.trim.quad(f(left,3.18,0),f(right,3.18,0),f(right,2.89,reach),f(left,2.89,reach));
  solid(m.blue,f,[x,2.892,reach],[2*half+.04,.158,.084]);
  for (let i=0; i<=12; i++) {
    const u = left+2*half*i/12;
    m.blue.strut(top(u,-.04),top(u,reach),.078,4,.153);
    if (i%4 === 0) {
      m.trim.strut(f(u,3.72,.043),top(u,2.31),.037,6);
      solid(m.trim,f,[u,3.69,.023],[.16,.21,.24]);
    }
  }
  for (const u of [x-1.67,x+1.67]) solid(m.warm,f,[u,3.075,.84],[1.21,.052,.087]);
  for (let i=0; i<3; i++) {
    const d = reach+.49+i*.344;
    const h = floor-.003-i*.145;
    solid(m.base,f,[x,(h-.46)/2,(d+.12)/2],[2*half+.56,h+.46,d-.12]);
    solid(m.trim,f,[x,h-.03,d],[2*half+.54,.031,.029]);
  }
}

function elevation(m: Finish, f: Face, side: number, span: number) {
  const position = (percent: number) => span*(percent/100-.5);
  for (const [level,low,high] of [[0,floor,band],[1,upper,eave]]) {
    const panel = (from: number, to: number) => {
      const w = to-from;
      const mid = (high+low)/2;
      solid(m.cladding,f,[(to+from)/2,mid,-.105],[w,high-low,.21]);
      const parts = Math.ceil(w/1.47);
      for (let j=1; j<parts; j++) {
        solid(m.base,f,[from+w*j/parts,mid,.003],[.018,high-low,.012]);
      }
    };
    let edge = -span/2;
    for (const [i,[a,b]] of openings[side].entries()) {
      const entrance = side===3 && !level;
      if (entrance && i===4) continue;
      const l = position(a), r = position(entrance && i===3 ? 61 : b);
      panel(edge,l);
      if (entrance && i===3) entry(m,f,(l+r)/2,r-l);
      else windowBay(m,f,l,r,low,high,side*43+i*5+level*17);
      edge = r;
    }
    panel(edge,span/2);
  }
  // The steel trim returns around both folds, leaving a narrow dark drip.
  solid(m.trim,f,[0,(band+upper)/2,.018],[span+.019,upper-band,.125]);
  solid(m.roof,f,[0,upper-.024,.088],[span,.043,.062]);
  solid(m.trim,f,[-span/2,3.48,.013],[.149,6.753,.128]);
}

function roof(m: Finish, edge: Plan) {
  // The valleys connect the two re-entrant corners to the two outward
  // folds. Each strip spans the true depth of one wing of the roof.
  const high = 7.71, low = 7.26;
  for (const [a,b,c,d,n] of [[6,7,5,4,24],[7,0,4,3,20],[0,1,3,2,23]]) {
    const back = (s: number) => up(between(edge[a],edge[b],s/n),high);
    const lip = (s: number) => up(between(edge[c],edge[d],s/n),low);
    for (let j=0; j<n; j++) {
      const sheet = (j+3*a)%13 === 2 || (a===7 && j>12 && j<17) ? m.base : m.roof;
      sheet.quad(lip(j),lip(j+1),back(j+1),back(j));
      m.roof.strut(back(j),lip(j),.044,4,.067);
    }
    m.trim.strut(lip(0),lip(n),.127,4,.09);
    m.roof.strut(back(0),back(n),.096);
    if (a===7 || a===0) m.trim.strut(back(0),lip(0),.115);
  }
  for (const [a,b] of [[6,5],[1,2]]) m.trim.strut(up(edge[a],high),up(edge[b],low),.107);
  // Two small low vents in the aerial image, no full-height mechanical floor.
  for (const [i,u] of [[4,2.6],[3,2.16]]) {
    const f = front(edge[i],edge[i+1]);
    solid(m.trim,f,[u,7.445,-3.28],[1.14,.425,.764]);
    solid(m.roof,f,[u,7.69,-3.28],[1.32,.118,.937]);
    for (let j=0; j<3; j++) solid(m.base,f,[u,7.43+j*.08,-2.876],[.952,.032,.092]);
  }
}

export const bankG08: ShanghaiSite = {
  key: 'bankG08', ways: [way],
  build(lots, material) {
    const site = block('Yaohua riverside folded roof', [-3249,8690], lots, material);
    const { g, outline } = site;
    const edge = counterclockwise(outline(way));
    const m = palette(site);
    // Local ground is -.35. Embed both plinth and paving below it.
    g.extrude({ points: inset(edge,-.91) }, -.48, .264, m.base.material);
    g.extrude({ points: inset(edge,.255) }, -.46, floor+.46, m.trim.material);
    g.extrude({ points: inset(edge,3.64) }, .09, eave-.07, m.shadow.material);
    g.extrude({ points: inset(edge,.35) }, band, upper-band, m.trim.material);
    g.extrude({ points: edge }, eave, .214, m.trim.material);
    wall(g,edge,eave+.214,[7.71,7.71,7.26,7.26,7.26,7.26,7.71,7.71],m.trim.material);
    sides(inset(edge,.44), (a,b,i,w) => elevation(m,front(a,b),i,w));
    roof(m,edge);
    for (const part of Object.values(m)) part.flush();
    return site.group();
  },
};
