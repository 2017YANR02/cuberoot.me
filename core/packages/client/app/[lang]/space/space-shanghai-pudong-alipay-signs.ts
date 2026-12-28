import type { Plan, Point } from './space-shanghai-block';
import type { Alipay, Draft, Paint } from './space-shanghai-pudong-alipay-kit';

// The Shanghai subset has no 付. Set all three characters to the same
// stroke weight as hand-cut channel letters, including the projecting hook.
const inscription: Plan[][] = [
  [
    [[.43,.98],[.43,.84],[.02,.84],[.02,.72],[.43,.72],[.43,.58],[.12,.58],[.12,.47],[.72,.47],
      [.62,.365],[.515,.28],[.424,.343],[.32,.451],[.177,.451],[.31,.31],[.407,.216],[.22,.133],[.012,.095],
      [.012,-.005],[.246,.04],[.503,.15],[.743,.043],[.97,-.005],[.97,.104],[.762,.149],[.61,.216],
      [.75,.333],[.872,.487],[.872,.58],[.565,.58],[.565,.72],[.979,.72],[.979,.84],[.565,.84],[.565,.98]],
  ],
  [
    [[.209,.993],[.139,.818],[.013,.691],[.013,.518],[.14,.628],[.14,.01],[.27,.01],[.27,.782],[.353,.993]],
    [[.726,.99],[.726,.809],[.324,.809],[.324,.687],[.726,.687],[.726,.157],[.699,.122],[.566,.122],
      [.606,.008],[.797,.008],[.853,.085],[.853,.687],[.972,.687],[.972,.809],[.853,.809],[.853,.99]],
    [[.344,.577],[.438,.614],[.568,.336],[.463,.299]],
  ],
  [
    [[.012,.71],[.138,.71],[.138,.823],[.87,.823],[.87,.71],[.992,.71],[.992,.929],[.566,.929],[.544,1.013],
      [.414,1.013],[.436,.929],[.012,.929]],
    [[.158,.677],[.158,.567],[.438,.567],[.438,.411],[.192,.411],[.192,.302],[.438,.302],[.438,.134],
      [.038,.134],[.038,.015],[.959,.015],[.959,.134],[.572,.134],[.572,.302],[.81,.302],[.81,.411],
      [.572,.411],[.572,.567],[.85,.567],[.85,.677]],
    [[.694,.254],[.792,.283],[.843,.165],[.751,.141]],
  ],
];

function tile(k: Alipay, f: Draft, x: number, y: number, z: number, side: number, invert: boolean) {
  const { m } = k;
  const outline: Plan = [];
  for (let i = 0; i < 4; i++) {
    const x0 = i === 0 || i === 3 ? .345 : -.345, y0 = i < 2 ? .345 : -.345;
    for (let j = 0; j <= 4; j++) {
      const t = (i + j/4)*Math.PI/2;
      outline.push([x0 + .155*Math.cos(t), y0 + .155*Math.sin(t)]);
    }
  }
  const face = (paint: Paint, points: Plan, off: number, thick: number) =>
    f.relief(paint,points.map(([u,v]) => [x+u*side,y+v*side]),z+off*side,side*thick);
  const mark = invert ? m.sea : m.opal;
  face(invert ? m.opal : m.cyan,outline,0,.044);
  face(mark,[[-.013,.371],[-.013,.267],[-.316,.267],[-.316,.216],[-.013,.216],[-.013,.135],[-.249,.135],
    [-.249,.091],[.115,.091],[.092,.029],[.061,-.03],[.152,-.072],[.197,.015],[.234,.135],
    [.105,.135],[.105,.216],[.36,.216],[.36,.267],[.105,.267],[.105,.371]],.043,.009);
  // The two flowing strokes meet at the lower cross. The narrow return
  // sits behind the broad stroke so their edges do not lie in one plane.
  const loop: Plan = [[.146,-.062],[.083,-.167],[.017,-.239],[-.073,-.301],[-.153,-.334],[-.246,-.344],
    [-.335,-.326],[-.402,-.289],[-.437,-.23],[-.438,-.18],[-.414,-.123],[-.372,-.087],
    [-.315,-.065],[-.253,-.06],[-.132,-.079],[-.027,-.109],[.139,-.153],[.5,-.318],[.5,-.185],
    [.178,-.091],[-.028,-.033],[-.19,.004],[-.274,.004],[-.361,-.014],[-.428,-.06],[-.472,-.131],
    [-.478,-.205],[-.461,-.27],[-.417,-.332],[-.338,-.379],[-.247,-.395],[-.132,-.385],
    [-.02,-.34],[.086,-.26],[.173,-.161],[.201,-.111]];
  // Separate the loop and diagonal at the crossing for robust triangulation.
  face(mark,[...loop.slice(0,14), ...loop.slice(21)],.044,.006);
  face(mark,[...loop.slice(13,22)],.0445,.009);
}

export function alipaySign(k: Alipay, f: Draft, x: number, y: number, z: number, side: number,
  mode: 'crown' | 'lobby' | 'plinth') {
  const ink = mode === 'plinth' ? k.m.ink : k.m.opal;
  tile(k,f,x-.879*side,y,z,side,mode === 'lobby');
  const left = x-.258*side;
  for (const [i, strokes] of inscription.entries()) {
    for (const path of strokes) {
      const points: Plan = path.map(([u,v]) => [left + (.56*i + u*.505)*side,y + (-.121+.528*v)*side]);
      f.relief(ink,points,z,.038*side);
    }
  }
  f.label(ink,'ALIPAY',x+.56*side,y-.327*side,z,side*1.659,.214*side,.032*side);
}

// Perforated light wall at the reception desk. Plot the Pacific-centred
// coastline on the shallow blue metal panel with a regular aperture pitch.
const continents: Plan[] = [
  [[0,12],[4,7],[9,7],[11,3],[17,1],[23,2],[26,0],[32,1],[35,4],[41,4],[39,7],[34,5],[31,9],[32,12],[27,12],[24,16],[22,15],[20,11],[16,12],[12,9],[7,11],[5,14]],
  [[1,13],[7,12],[12,15],[11,19],[7,25],[4,23],[4,19],[0,18]],
  [[19,16],[22,16],[27,19],[33,19],[32,21],[25,20],[21,19]],
  [[26,22],[32,21],[34,19],[36,21],[37,25],[32,26],[31,25],[26,26]],
  [[49,5],[56,3],[61,3],[65,1],[71,1],[71,4],[76,4],[74,8],[69,11],[65,12],[67,15],[63,14],[60,13],[58,10],[56,7],[50,8]],
  [[66,14],[69,14],[73,16],[78,17],[77,21],[73,25],[71,27],[69,24],[69,21],[66,18]],
  [[72,1],[83,1],[82,4],[76,6]],
  [[86,2],[92,2],[92,10],[84,10],[81,8],[84,5]],
  [[83,11],[92,11],[92,22],[87,25],[85,21],[85,18],[81,16]],
];
function onLand([x,y]: Point) {
  return continents.some(points => {
    let land = false;
    points.forEach(([a,b], i) => {
      const [c,d] = points[(i+1)%points.length];
      if ((b>y) !== (d>y) && x < (c-a)*(y-b)/(d-b)+a) land = !land;
    });
    return land;
  });
}
export function lightMap(k: Alipay, f: Draft) {
  const { m } = k;
  f.box(m.sea,0,1.52,0,11.03,3.04,.195);
  f.box(m.metal,0,.052,.098,11.006,.092,.036);
  for (let row = 0; row < 27; row++) for (let col = 0; col < 92; col++) {
    const x = (col - 45.5)*.117, y = 2.93 - row*.102;
    if (x < -1.64 && x > -4.31 && y > 1.584 && y < 2.57) continue;
    if (onLand([col+.5,row+.5])) f.panel(m.edge,x-.038,x+.038,y-.038,y+.038,.104);
  }
  alipaySign(k,f,-2.965,2.091,.112,.902,'lobby');
}
