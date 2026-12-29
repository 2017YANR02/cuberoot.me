import * as THREE from 'three';
import { block, localFace, onFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { shipyardKit } from './space-shanghai-mifa-hall-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// SH1862 01, north entrance. The owner's close view of the two plaques
// shows board-marked concrete turning the corner behind them. The widths
// of the board impressions and the matching west jamb are estimates.
export const mifaEdge: ShanghaiSite = {
  key: 'mifaEdge',
  ways: [],
  requires: [166110060],
  build(lots, material, font) {
    const { box, pipe, group } = shipyardKit(lots, material, font);
    const cast = (name: string, colour: number, light: number) => {
      const finish = exteriorFinish(material(colour, .02, .89, light), 'dash');
      finish.name = 'MIFA north jamb ' + name;
      return finish;
    };
    const pale = cast('dry cement', 0xbab4a7, .132);
    const grey = cast('shutter marks', 0xafa99e, .124);
    const worn = cast('aggregate', 0xa39f96, .117);
    const joint = cast('recesses', 0x787671, .087);
    const tones = [grey, pale, grey, grey, worn, grey, pale, grey];

    // Metres from the same 104 datum as the door, east then west.
    // Keep the 360 mm plinth and the two projecting bond courses exposed.
    const front = -1.8;
    for (const [x, s] of [[66.3462763242-.06, 1], [74.9530153159+.06, -1]]) {
      for (const side of [false, true]) {
        const width = side ? 1.202 : 1.074;
        const span = (mat: typeof grey, a: number, b: number, low: number, high: number,
          back: number, face: number) => {
          const u = (a+b)/2, d = (back+face)/2, z = (low+high)/2;
          if (side) box(mat, x+s*d, front+u, z, face-back, b-a, high-low);
          else box(mat, x-s*u, front-d, z, b-a, face-back, high-low);
        };
        // The returns stop short of the steel mullions. The relief is
        // shallower than either original plaque, even along the arris.
        const panels = side ? [[.021, 4.064]] : [[.356, 1.164], [1.466, 4.079]];
        for (const [lo, hi] of panels) {
          span(joint, .008, width, lo, hi, -.006, .006);
          for (let i=0; i<8; i++) {
            const a = .014 + i*(width-.014)/8, b = a+(width-.014)/8-.003;
            const seed = i + (side ? 3 : 0) + (s>0 ? 0 : 2);
            const face = .011 + .001*(seed%3);
            span(tones[seed%8], a, b, lo+.001, hi-.001, .002, face);
            // Short vertical streaks and air pockets in the cast surface.
            for (let j=0; j<3; j++) {
              const phase = seed*19 + j*13 + Math.floor(lo*100);
              const u = a+.02+j*.039 + .01*Math.sin(phase);
              const h = lo+(hi-lo)*(.1+.8*((phase*17)%41)/41);
              const len = Math.min(.123, (hi-lo)*.055) * (1+.7*Math.sin(phase*7));
              span(j ? worn : pale, u, u+.0025+.001*(phase%5), h, h+len, face-.002, face+.0014);
              if (j !== seed%3) continue;
              const p = h-.025, diameter = .005+.0013*(phase%5);
              if (side) pipe(joint, [x+s*(face-.002),front+u,p], [x+s*(face+.001),front+u,p], diameter);
              else pipe(joint, [x-s*u,front-face+.002,p], [x-s*u,front-face-.001,p], diameter);
            }
          }
        }
      }
      // A rough narrow arris joins the boards between the existing bands.
      for (const [lo,hi] of [[.354,1.166],[1.464,4.081]]) {
        box(worn, x-s*.002, front+.002, (lo+hi)/2, .032, .032, hi-lo);
      }
    }
    const result = group();
    result.name = 'MIFA 1862 north entrance concrete reveals';
    return result;
  },
};

// The west end sits above the public greenway. The original sill is at
// +3.105 m but the paving under the sign camera was missing entirely.
// https://www.credaward.com/project/178528/ (DLC, plates 6, 25)
// https://www.architonic.com/de/pr/shipyard-1862/5106177/
// Use the existing ramp's surveyed edge, not a second copy of that path.
// The grading between the two levels and the stone courses are estimates.
const yardAngle = Math.PI - 3.14059812383;
const apronLength = 30.38 + 14.85;
const pavingHeight = .014;

// SH1862 03, outer north corner of the concrete sill as the local datum.
// A row is [inland distance, greenway edge, greenway level, paving edge].
// Positive X goes towards the shops. Leave the existing running surface
// exposed. The grass shoulder broadens as the greenway falls away.
const apronRows = [
  [-.52, -10.868, -.05, -10.704],
  [1.37, -10.815, -.211, -10.51],
  [8.94, -10.598, -.878, -9.46],
  [19.35, -10.298, -1.795, -8.125],
  [29.244, -10.014, -2.666, -7.176],
  [41.136, -9.725, -3.525, -6.309],
  [apronLength, -9.568, -3.525, -6.175],
];

export const mifaWestApron: ShanghaiSite = {
  key: 'mifaWestApron', ways: [], requires: mifaEdge.requires,
  build(lots, material) {
    const { g, finish, group } = block('MIFA 1862 west forecourt', [917.44354, 751.80035], lots, material);
    g.group.position.y = 3;
    g.group.rotation.y = yardAngle;
    // The streamed canopy and this complete, permanent support are
    // collected together by BundWalk. Do not index the decorative details.
    g.group.userData.spacePudongSite = 'mifaWestCanopy';
    const paving = exteriorFinish(finish('granite', 0xffffff, .025, .813, .113), 'terrace');
    paving.vertexColors = true;
    const deck = new Members(g, paving);
    const coping = new Members(g, exteriorFinish(finish('stone edging', 0x8d8679, .04, .78, .071), 'cladding'));
    const lawn = new Members(g, exteriorFinish(finish('sloping lawn', 0x69834c, 0, .96, .026), 'tarmac'));
    const point = (x: number, z: number, y=pavingHeight): Vec3 => [x,y,z];
    const colours: number[] = [];
    function course(a: Vec3, b: Vec3, c: Vec3, d: Vec3, shade: number) {
      const colour = new THREE.Color(shade);
      deck.quad(a,b,c,d);
      for (let i=0; i<6; i++) colours.push(colour.r,colour.g,colour.b);
    }
    for (let i=1; i<apronRows.length; i++) {
      const [z,x,y,w] = apronRows[i-1], [z1,x1,y1,w1] = apronRows[i];
      // The white inlay, two drain joints and the pale strip underneath
      // the canopy replace bands of stone. No second surface over the floor.
      const lanes = [
        [w,w1,0x86827e], [w+.18,w1+.18,0xc8c8c2], [w+.32,w1+.32,0x99938e],
        [-2.178,-2.178,0x595853], [-2.135,-2.135,0xb6b2a7],
        [-.277,-.277,0x6f6d68], [-.233,-.233,0xb0aa9e], [.004,.004,0],
      ];
      for (let j=1; j<lanes.length; j++) {
        const [a,b,col] = lanes[j-1], [c,d] = lanes[j];
        course(point(a,z),point(b,z1),point(d,z1),point(c,z),col);
      }
      // The old northQuays ramp retains its entire width. Terminate
      // the sloping planting against a short vertical kerb, not in midair.
      const toe = point(x+.003,z,y-.009), toe1 = point(x1+.003,z1,y1-.009);
      const shoulder = point(w,z,y*.112), shoulder1 = point(w1,z1,y1*.112);
      lawn.quad(toe,toe1,shoulder1,shoulder);
      coping.quad(shoulder,shoulder1,point(w1,z1),point(w,z));
    }

    // Join the north threshold to the original SH1862 06 path. The
    // canopy is set 355 mm outside the corner of the foundation.
    const [z,x,y,w] = apronRows[0];
    course(point(.004,z),point(.004,-.001),point(.354,-.001),point(.354,z),0xb0aa9e);
    coping.quad(point(x+.003,z,-.132),point(x+.003,z,y-.009),point(w,z,y*.112),point(w,z,-.132));
    coping.quad(point(w,z,-.132),point(w,z),point(.354,z),point(.354,z,-.132));
    const [u,l,h,r] = apronRows[apronRows.length-1];
    // Turn the dark plinth back onto the existing southern foundation.
    const foot = -3.86;
    coping.quad(point(l,u,foot),point(r,u,foot),point(r,u,h*.112),point(l,u,h-.009));
    coping.quad(point(r,u,foot),point(.356,u,foot),point(.356,u),point(r,u));
    coping.quad(point(.356,u,foot),point(.356,u-.08,foot),point(.356,u-.08),point(.356,u));
    deck.flush(geometry => {
      const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
      for (let i=0; i<p.count; i++) uv.setXY(i, p.getX(i)*.906/.782, p.getZ(i)*.608/.391);
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    });
    coping.flush();
    lawn.flush();
    return group();
  },
};

type YardBlock = ReturnType<typeof block>;

// The owner's close-up confirms the bilingual heading, publication date
// and attribution. Keep the original raised black lettering and marble.
// Only the fine ink and mineral veins need an alpha layer. Never reuse the
// photographed QR code or the photograph itself as texture data.
function preservationInk() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 590;
  const c = canvas.getContext('2d');
  if (!c) return;
  let seed = 1862;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i=0; i<58; i++) {
    let x = random()*1120-65, y = random()*690-65;
    const a = i%4 === 3 ? 1.84 : .23;
    c.beginPath();
    c.moveTo(x,y);
    const n = 8+Math.floor(random()*32);
    for (let j=0; j<n; j++) {
      const turn = a+.39*Math.sin(j*.416+i)+.86*(random()-.5);
      x += 9*Math.cos(turn);
      y += 9*Math.sin(turn);
      c.lineTo(x,y);
    }
    c.lineWidth = 1+random()*2;
    c.strokeStyle = 'rgba(91,80,65,.145)';
    c.stroke();
    c.lineWidth *= 3.1;
    c.strokeStyle = 'rgba(138,128,109,.082)';
    c.stroke();
  }
  c.fillStyle = '#242627';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 16px sans-serif';
  c.fillText('Cultural Relics Preservation Site of Pudong New Area',512,171,714);
  c.font = '600 19px sans-serif';
  c.fillText('浦东新区文化体育和旅游局',512,481);
  c.fillText('二〇一七年一月二十五日公布',512,509);
  c.fillText('浦东新区文物保护管理所立',512,537);

  // Only the visible circular bronze motif, no conjectural lettering.
  c.translate(512,36);
  c.strokeStyle = '#94734d';
  for (const r of [28,25,20]) {
    c.beginPath(); c.arc(0,0,r,0,Math.PI*2);
    c.lineWidth = 1.5; c.stroke();
  }
  c.lineWidth = 2.6;
  for (let i=0; i<12; i++) {
    c.beginPath(); c.moveTo(19,0); c.quadraticCurveTo(18,9,6,11); c.stroke();
    c.rotate(Math.PI/6);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function northPlaques({ g, finish }: YardBlock, iron: Members) {
  const jamb = 66.3462763242-.06;
  const number = localFace(-jamb+.441,-1.8,Math.PI);
  const plaque = localFace(-jamb,-1.154,Math.PI/2);
  const ink = finish('engraved lettering',0xffffff,.04,.79,.132);
  if (ink instanceof THREE.MeshStandardMaterial) {
    ink.transparent = true;
    ink.depthWrite = false;
    ink.opacity = 0;
    ink.onBeforeRender = (_renderer,_scene,camera) => {
      if (Math.hypot(camera.position.x-965,camera.position.y-4.95,camera.position.z-752) > 31) return;
      ink.onBeforeRender = () => {};
      const map = preservationInk();
      if (!map) return;
      ink.map = map;
      ink.opacity = 1;
      ink.needsUpdate = true;
      ink.addEventListener('dispose', () => map.dispose());
    };
    onFace(g,plaque,new THREE.PlaneGeometry(.978,.563).translate(0,1.911,.03265),ink);
  }
  // Pressed-in rule with a small reverse corner at each fixing.
  const outline = (path: THREE.Path, a: number, b: number, r: number) => {
    path.moveTo(-a+r,-b);
    path.lineTo(a-r,-b); path.quadraticCurveTo(a-r,-b+r,a,-b+r);
    path.lineTo(a,b-r); path.quadraticCurveTo(a-r,b-r,a-r,b);
    path.lineTo(-a+r,b); path.quadraticCurveTo(-a+r,b-r,-a,b-r);
    path.lineTo(-a,-b+r); path.quadraticCurveTo(-a+r,-b+r,-a+r,-b);
    path.closePath();
  };
  const rule = new THREE.Shape(), cut = new THREE.Path();
  outline(rule,.369,.224,.019);
  outline(cut,.3666,.2216,.019);
  rule.holes.push(cut);
  onFace(g,number,new THREE.ShapeGeometry(rule,4).translate(0,2.016,.0456),iron.material);
  for (const s of [-1,1]) {
    for (const h of [1.884,2.148]) {
      g.beam(number(s*.395,h,.029),number(s*.398,h,.029),.009,iron.material,.009,true);
    }
    g.beam(number(s*.267,1.771,.029),number(s*.267,1.768,.029),.011,iron.material,.011,true);
    for (const h of [1.668,2.154]) {
      g.beam(plaque(s*.451,h,.041),plaque(s*.451,h,.0435),.018,iron.material,.018,true);
    }
  }
  return ink;
}

// The taller west arch spans five main bays. The lower arch has three.
// Its primary piers and K braces are visible behind the lighter canopy
// beams in the architect's front elevation and the owner's oblique view.
// https://kkaa.co.jp/project/mifa-1862-shipyard/?language=en
function westPortal(site: YardBlock, wall: Face, iron: Members, steel: Members, stone: Members) {
  const { g, finish } = site;
  const lamp = finish('pendant globe',0xffedcb,.034,.55,.843);
  // The lower edge of the original tapered web is 227 mm higher at
  // the toe. Seat a flange and the glazing studs on that same cantilever.
  for (const [start,span,bays,rafters] of [[-1.8,30.38,5,15],[28.58,14.85,3,7]]) {
    for (let i=0; i<=rafters; i++) {
      if (start>0 && i===0) continue;
      const u = start+span*i/rafters;
      iron.strut(wall(u,4.985,.124),wall(u,5.212,2.264),.123,4,.027);
      panel(g,wall,[.119,.063,.047],[u,5.244,2.248],iron.material);
      for (const d of [.321,2.19]) {
        steel.strut(wall(u,5.291,d),wall(u,5.363,d),.061,6);
        panel(g,wall,[.05,.012,.05],[u,5.364,d],steel.material);
      }
    }
    const width = span/bays;
    for (let i=0; i<=bays; i++) {
      const u = start+width*i;
      if (i<bays) {
        const a = u+.066, b = u+width-.066;
        iron.strut(wall(a,4.42,-.578),wall(b,4.42,-.578),.27,4,.142);
        iron.strut(wall(a,4.905,-.571),wall(b,4.905,-.571),.29,4,.257);
        steel.strut(wall(a,3.498,-.579),wall(b,3.498,-.579),.096,4,.036);
      }
      if (start>0 && i===0) continue;
      // Exposed steel posts, with the concrete mullion behind.
      panel(g,wall,[.335,4.112,.293],[u,2.16,-.531],stone.material);
      panel(g,wall,[.146,5.125,.112],[u,2.665,-.201],iron.material);
      panel(g,wall,[.281,.283,.17],[u,.246,-.207],iron.material);
      panel(g,wall,[.214,.087,.398],[u,4.794,-.305],iron.material);
      for (const h of [1.295,3.209]) {
        steel.strut(wall(u-.165,h,-.378),wall(u+.165,h,-.378),.018,4,.014);
      }
    }
  }
  // Concrete panel under the first hanger and the open lattice at the
  // roof break. The transparent original shopfront remains in place.
  panel(g,wall,[1.832,4.538,.133],[-.698,2.379,-.637],stone.material);
  for (const side of [-1,1]) {
    iron.strut(wall(.157,2.332,-.558),wall(-1.575,2.332+side*2.017,-.558),.031,4,.061);
    stone.strut(wall(28.477,2.167,-.441),wall(26.38,2.167+side*1.956,-.441),.172,4,.239);
  }
  panel(g,wall,[.232,4.056,.26],[26.36,2.136,-.494],stone.material);
  // One suspended globe in the west bay, visible above the 1862 cabinet.
  steel.strut(wall(7.296,2.69,-.236),wall(7.296,5.279,-.236),.016);
  g.add(new THREE.SphereGeometry(.169,12,8),lamp,wall(7.296,2.578,-.236));
}

export const mifaFacadeDetail: ShanghaiSite = {
  key: 'mifaFacadeDetail', ways: [], requires: mifaEdge.requires,
  build(lots, material) {
    const site = block('MIFA 1862 entrance fixtures',[1031.18531,753.48724],lots,material);
    site.g.group.position.y = 3;
    site.g.group.rotation.y = yardAngle;
    const iron = new Members(site.g,site.finish('charcoal flanges',0x303337,.35,.46,.078));
    const steel = new Members(site.g,site.finish('glazing hardware',0xa3ada9,.56,.34,.068));
    const stone = new Members(site.g,exteriorFinish(site.finish('retained piers',0xb6af9f,.016,.84,.126),'cladding'));
    const ink = northPlaques(site,iron);
    westPortal(site,localFace(-113.385,0,Math.PI/2),iron,steel,stone);
    iron.flush();
    steel.flush();
    stone.flush();
    const group = site.group();
    for (const child of group.children) {
      if (child instanceof THREE.Mesh && child.material===ink) child.castShadow = false;
    }
    return group;
  },
};
