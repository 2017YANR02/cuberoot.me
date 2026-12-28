import * as THREE from 'three';
import labels from './space-shanghai-inscriptions.json';
import { onFace, wordmark, type Plan, type Point } from './space-shanghai-block';
import { directions, type FaceKit, type Kit, type Mat } from './space-bund-yokohama-kit';

// The front and south corner both carry the round bank seal. Each side of its
// central cut-out is a single connected channel letter, clear of the other.
function seal(k: FaceKit, x: number, y: number, z: number, r: number, depth: number, ink: Mat) {
  k.ring(x, y, z, r, r, .144 * r, depth, ink, r > .3 ? 36 : 14);
  const path: Plan = [[.055,.544],[.555,.544],[.555,.075],[.237,.075],[.237,-.075],[.555,-.075],
    [.555,-.544],[.055,-.544],[.055,-.386],[.403,-.386],[.403,-.228],[.081,-.228],[.081,.228],
    [.403,.228],[.403,.386],[.055,.386]];
  for (const s of directions) k.carve(path.map(([a,b]) => [x + s * a * r, y + b * r]), z, depth, ink);
}

function latin(k: FaceKit, x: number, y: number, z: number, h: number, depth: number, ink: Mat) {
  // The unusual square-ended C and two counters in B use the photographed
  // proportions of the channel letters. Coordinates are in cap heights.
  const curve = (cx: number, cy: number, r: number, left: boolean): Plan =>
    Array.from({ length: 13 }, (_, i): Point => {
      const t = Math.PI * (i / 12 - .5);
      return [cx + (left ? -1 : 1) * Math.cos(t) * r, cy + Math.sin(t) * r];
    });
  const place = (u: number, p: Plan): Plan => p.map(([a,b]) => [x + (a+u)*h, y + b*h]);
  k.box(x-1.643*h,y,z+depth/2,.206*h,h,depth,ink);
  for (const u of [-1.335,.897]) {
    k.carve(place(u, [[.854,-.5],...curve(.5,0,.5,true),[.854,.5],[.854,.312],
      ...curve(.5,0,.312,true).reverse(),[.854,-.312]]), z, depth, ink);
  }
  const mark = (p: Plan) => new THREE.Shape(place(-.24,p).map(([a,b]) => new THREE.Vector2(a,b)));
  const outer = mark([[0,-.5],[.581,-.5],[.699,-.489],[.795,-.45],[.868,-.382],[.901,-.284],
    [.901,-.173],[.869,-.085],[.786,.001],[.844,.072],[.873,.161],[.873,.256],[.84,.349],
    [.773,.433],[.681,.482],[.563,.5],[0,.5]]);
  for (const t of directions) outer.holes.push(mark([[.19,t*.211-.119],
    ...curve(t > 0 ? .562 : .584, t*.211,.119,false),[.19,t*.211+.119]]));
  k.relief(outer, z, depth, ink);
}

export function bankName(k: Kit) {
  const { m, g, font, face, box } = k;
  const z = .288;
  const y = 26.454;
  latin(k, -6.43, y, z, 1.023, .181, m.sign);
  seal(k, -3.082, y, z, .969, .176, m.red);
  wordmark(g,face,font,'中国工商银行',[3.153,y+.057,z],9.31,1.236,m.sign,{depth:.191,weight:.017,spacing:.145});
  box(3.79,25.652,z+.076,10.36,.103,.151,m.red);
  for (let i=0;i<10;i++) box(-1.18+1.091*i,25.649,.217,.044,.042,.199,m.iron);
  // Keep every bracket behind a stroke. A continuous fixing bar across
  // the counters would make the open forms look filled in from the river.
  for (const x of [-8.11,-7.704,-6.58,-5.41,-3.984,-2.181,-.803,.248,2.363,3.972,5.44,7.201])
    box(x,y,.22,.051,.093,.21,m.iron);
}

export function cornerSign(k: Kit, side: FaceKit, x: number) {
  seal(side,x,23.89,.273,.684,.109,k.m.red);
  latin(side,x,22.618,.274,.632,.114,k.m.sign);
  for (const s of directions) side.box(x+.626*s,23.89,.172,.054,.151,.336,k.m.iron);
  for (const dx of [-1.643,-1.241,-.147,.991]) side.box(x+.632*dx,22.618,.143,.043,.071,.347,k.m.iron);
}

// Small enamel lettering uses planar inlays. Bevels at this scale would
// introduce sub-millimetre triangles through the Blender weld.
export function doorPlates(k: Kit) {
  const {m, font, g, face, box, pane, medal} = k;
  const print = (s: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) => {
    const geo = new THREE.ShapeGeometry(font.generateShapes(s,1),h<.051?1:2);
    geo.computeBoundingBox();
    const dim = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/dim.x,h/dim.y,1).translate(x,y,z);
    onFace(g,face,geo,mat);
  };
  const x = 7.423;
  box(x,3.341,.433,.345,.279,.054,m.brass);
  print('24',x,3.357,.465,.208,.129,m.reveal);
  box(x,2.557,.432,.767,1.243,.069,m.brass);
  seal(k,x,3.053,.471,.056,.01,m.red);
  print(labels.icbc0,x,2.938,.473,.173,.046,m.white);
  print('中国工商银行',x,2.85,.474,.346,.058,m.white);
  for (const [h,w] of [[2.775,.284],[2.718,.437],[2.665,.291],[2.619,.253],[2.551,.23]])
    pane(x,h,.475,w,.011,m.white);
  for (const [j,w] of [.172,.153,.098,.179,.148,.177,.093,.224,.175,.202].entries())
    pane(x-.237+w/2,2.481-j*.046,.475,w,.012,m.white);
  // Irregular scalloped petals printed across the corner of the bronze plaque.
  const blossom = (u: number,v: number,r: number,z: number) => {
    for (let i=0;i<3;i++) {
      const petal = Array.from({length:29},(_,j): Point=>{
        const t = j*Math.PI/14+i*.431;
        const d = r*(1-.235*i)*(.912+.116*Math.sin(t*5)+.051*Math.sin(9*t));
        return [u+d*Math.cos(t),v+d*.89*Math.sin(t)];
      });
      k.wire(petal,z+i*.002,.008,.0014,m.white);
    }
  };
  blossom(x+.137,2.121,.161,.473);
  blossom(x+.277,2.269,.096,.48);
  k.wire([[x+.252,2.245],[x+.298,2.312],[x+.322,2.359],[x+.354,2.37]],.482,.008,.0015,m.white);
  for (const s of directions) {
    k.bar([x+.127,2.161,.481],[x+.057+.04*s,2.241,.48],.009,m.white);
  }
  box(x,1.777,.429,.762,.292,.065,m.white);
  print('EXCHANGE',x-.103,1.811,.468,.419,.049,m.iron);
  print(labels.bundCurrencyExchange,x-.102,1.737,.468,.281,.058,m.iron);
  for (const s of directions) {
    k.bar([x+.217,1.823,.47],[x+.217+.084*s,1.892,.47],.024,m.green);
    pane(x+.217,1.775+.026*s,.473,.179,.019,m.green);
    const u=x+.217-s*.09, y=1.775+.026*s;
    k.carve([[u,y],[u+.033*s,y-.047],[u+.033*s,y+.047]],.469,.009,m.green);
  }
  pane(x+.217,1.762,.475,.024,.154,m.green);
  box(x,1.461,.423,.755,.317,.067,m.iron);
  print(labels.bundFxBranch,x,1.502,.464,.567,.066,m.white);
  print('Foreign Exchange Services',x,1.418,.464,.621,.053,m.white);
  box(x,1.158,.42,.394,.254,.054,m.white);
  pane(x,1.084,.453,.381,.026,m.green);
  medal(x-.121,1.19,.456,.041,.041,.012,m.green,12);
  k.ring(x-.121,1.19,.462,.03,.027,.007,.003,m.white,10);
  pane(x-.121,1.184,.469,.039,.008,m.white);
  print(labels.bundDepositInsurance,x+.05,1.19,.457,.197,.046,m.iron);
  box(-x,2.783,.427,.228,.219,.051,m.iron);
  box(-x,2.172,.435,.781,.682,.067,m.alloy);
  seal(k,-x,2.368,.474,.068,.009,m.red);
  print(labels.icbc0,-x,2.217,.475,.233,.077,m.white);
  print('中国工商银行',-x,2.068,.475,.515,.079,m.white);
  blossom(-x+.244,2.216,.114,.48);
  // The small pale preservation plaque at the northeast corner. Keep
  // the compressed body copy and the code as relief, not guessed text.
  const badge=12.874;
  box(badge,2.303,.055,.618,.509,.067,m.ash);
  box(badge,2.303,.094,.581,.473,.032,m.carved);
  print('优秀历史建筑',badge,2.471,.117,.373,.046,m.iron);
  pane(badge,2.391,.118,.164,.012,m.ash);
  for (const [dy,w] of [[.126,.369],[.047,.467],[.018,.486],[-.009,.421],[-.048,.469],
    [-.072,.487],[-.097,.375],[-.172,.29]]) pane(badge,2.303+dy,.116,w,.008,m.ash);
  pane(badge+.226,2.144,.118,.046,.052,m.vault);
}
