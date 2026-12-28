import * as THREE from 'three';
import type { Vec3 } from './space-state';
import {
  localFace, onFace, panel, planPoint, ribbon, roundedPlan, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { atHeight, loop } from './space-shanghai-white-magnolia-kit';
import { axis, both, soffit, ul, type Sky } from './space-shanghai-magnolia-high-kit';

function lobbyRing(r: number, y: number) {
  return loop(roundedPlan(axis, r, r, 4.6, 96).map(p => atHeight(p, y)));
}

function downlight({ g, m }: Sky, [x,z]: Point, y: number) {
  g.add(new THREE.CircleGeometry(.059, 10).rotateX(Math.PI / 2), m.cove, [x, y - .009, z]);
}

function gallery(k: Sky) {
  const { g, m } = k;
  // The gallery stops short of every window. The notch closes squarely on
  // the lift thresholds, so neither a guard nor a pane crosses the doors.
  const radius = 17.33, span = 3.04;
  const annulus = roundedPlan(axis, radius, 15.61, 5.1, 112);
  const outer = annulus.filter(([x,z]) => x > -16 || Math.abs(z) > span + .18);
  const mid = outer.findIndex(([x,z]) => x < -16 && z < 0);
  const rim: Plan = [[-radius, -span], ...outer.slice(mid), ...outer.slice(0,mid), [-radius, span]];
  const edge = (y: number, f = 1): Vec3[] => rim.map(([x,z]) => [x * f,y,z * f]);

  g.extrude({ points: rim }, ul - .635, .612, m.plaster);
  g.extrude({ points: rim }, ul - .026, .026, m.tawny);
  wall(g, rim, ul, ul + 1.124, m.glass, rim, false);
  for (const [top, width] of [[ul + 1.117,.034], [ul + .064,.085], [ul - .514,.028]]) {
    const inner = top > ul+1 ? .999 : .997;
    const a = edge(top,1.001), b = edge(top,inner);
    ribbon(g, edge(top - width,1.001), a, m.silver);
    ribbon(g, a, b, m.silver);
    ribbon(g, b, edge(top - width,inner), m.silver);
  }
  for (let i = 0; i < rim.length; i += 2) {
    const p = rim[i];
    g.beam(atHeight(p, ul - .02), atHeight(p, ul + 1.1), .019, m.silver);
    g.box([.048,.187,.048], atHeight(p, ul + .132), m.silver);
  }

  // The three coves make nested soft squares and turn over the corner bar.
  for (const [r, y] of [[13.21, soffit - .153], [14.92, soffit - .116], [16.63, soffit - .079]]) {
    ribbon(g, lobbyRing(r,y), lobbyRing(r + .145,y), m.cove);
    ribbon(g, lobbyRing(r + .145,y), lobbyRing(r + .145,soffit), m.brass);
    ribbon(g, lobbyRing(r,soffit), lobbyRing(r,y), m.plaster);
  }
  for (const p of roundedPlan(axis, 20.17, 20.17, 5, 56)) {
    if (p[0] < -19 && Math.abs(p[1]) < span) continue;
    downlight(k,p,soffit);
  }
  for (const p of roundedPlan(axis, 15.24, 14.11, 5.1, 40)) downlight(k,p,ul - .635);
  ribbon(g, lobbyRing(17.72,.008), lobbyRing(10.66,.008), m.tawny);
  ribbon(g, lobbyRing(17.752,.011), lobbyRing(17.701,.011), m.brass);
  shuttlePair(k, radius, span);
}

// L1 and L2 travel just between L and UL. Show one cabin at each landing
// in the static scene. The open front of each car is physically unobstructed.
function shuttlePair(k: Sky, radius: number, span: number) {
  const { g, m, line, sign } = k;
  const shaft = localFace(-radius,0,-Math.PI / 2);
  const depth = 2.64;
  const casing = [
    planPoint(shaft,-span,.018), planPoint(shaft,-span,-depth),
    planPoint(shaft,span,-depth), planPoint(shaft,span,.018),
  ];
  wall(g, casing, .061, soffit, m.glass, casing, false);
  for (const u of [-span, 0, span]) {
    for (const z of [-depth, -.081]) {
      panel(g, shaft, [.14, soffit, .138], [u, soffit / 2, z], m.frame);
      panel(g, shaft, [.071, soffit - .06, .028], [u, soffit / 2, z - .077], m.silver);
    }
    for (const y of [.10, 3.15, ul - .29, ul + 3.18, soffit - .08]) {
      panel(g,shaft,[.098, .118, depth - .032],[u,y,-depth / 2],m.frame);
    }
  }
  for (const h of [.054, 3.147, ul - .27, ul + 3.146, soffit - .079]) {
    panel(g,shaft,[2 * span, .142, .071],[0,h,-depth - .035],m.silver);
  }

  for (const s of both) {
    const u = s * span / 2, y = s < 0 ? 0 : ul;
    const f: Face = (v, h, d = 0) => shaft(v + u, h, d);
    // Landing surrounds, paired telescoping doors and position indicator.
    for (const h of [0, ul]) {
      const head = h === 0 ? ul - .024 : soffit;
      const top = h + 2.46;
      panel(g, f, [span - .116, head - top, .146], [0, (head + top) / 2, -.065], m.column);
      panel(g, f, [span - .12, .038, .30], [0, h + .012, -.11], m.silver);
      for (const sign of both) {
        panel(g, f, [.792,2.472,.18], [sign * 1.059,h+1.229,-.078], m.column);
        panel(g, f, [.044,2.47,.051], [sign * .655,h+1.233,.027], m.frame);
        if (y !== h) panel(g, f, [.643,2.437,.072], [sign * .326,h+1.236,-.081],m.frame);
      }
      panel(g, f, [.564,.268,.029],[0,h + 2.757,.031],m.joint);
      sign(f, y === 0 ? 'L' : 'UL', [0,h + 2.752,.049], y === 0 ? .068 : .159,.119,m.cove);
      sign(f, s < 0 ? 'L1' : 'L2', [.932,h+2.156,.022],.196,.143,m.frame);
      panel(g, f, [.108,.32,.044],[.907,h+1.171,.034],m.joint);
      panel(g, f, [.055,.053,.021],[.907,h+1.149,.066],m.cove);
    }
    for (const edge of both) {
      const x = 1.19 * edge;
      panel(g,f,[.075,soffit,.071],[edge * 1.337,soffit/2,-1.33],m.silver);
      panel(g,f,[.043,2.49,1.96],[x,y+1.27,-1.18],m.glass);
      for (const d of [-.214,-2.22]) panel(g,f,[.085,2.548,.082], [x,y+1.28,d],m.silver);
      panel(g,f,[.548,2.47,.091],[edge * .919,y+1.246,-.214],m.frame);
      line(f(x*.925,y+.947,-.31),f(x*.925,y+.947,-2.118),.045,m.brass);
      for (const d of [-.47,-2.08]) line(f(x,y+.947,d),f(x*.925,y+.947,d),.042,m.brass);
    }
    panel(g,f,[2.399,2.44,.046],[0,y+1.257,-2.22],m.glass);
    panel(g,f,[2.467,.136,2.218],[0,y-.04,-1.185],m.frame);
    panel(g,f,[2.354,.041,2.052],[0,y+.029,-1.185],m.floor);
    panel(g,f,[2.477,.155,2.214],[0,y+2.532,-1.186],m.silver);
    panel(g,f,[1.937,.03,1.489],[0,y+2.447,-1.175],m.cove);
    line(f(-1.128,y+.947,-2.117),f(1.128,y+.947,-2.117),.047,m.brass);
    panel(g,f,[.234,.597,.049],[.854,y+1.29,-.276],m.joint);
    for (let i = 0; i < 2; i++) panel(g,f,[.103,.071,.016],[.854,y+1.213 + i*.167,-.307],m.cove);
  }
}

// The through-lobby follows the long axis of the published core plan. Three
// double-deck shuttle doors on each side face one another. Beyond the central
// spine the two levels serve separate banks of local high-rise lifts.
function core(k: Sky) {
  const { g, m, sign, rod } = k;
  const half = 2.075, width = 10.093, zEnd = 12.26;
  for (const s of both) {
    const x = s * (half + width / 2);
    g.box([width,soffit + .045,2*zEnd],[x,soffit/2,0],m.plaster);
    for (const h of [0,ul]) {
      for (const end of both) {
        const face = localFace(x, end * zEnd, end > 0 ? 0 : Math.PI);
        panel(g,face,[width,.125,.048],[0,h+.064,.022],m.joint);
        panel(g,face,[width,.056,.039],[0,h+3.26,.018],m.brass);
        for (let i=-3;i<=3;i++) panel(g,face,[.016,3.11,.015],[i*1.357,h+1.68,.012],m.brass);
        const dir = -s * end, u = dir * 4.15;
        sign(face,h === 0 ? 'L' : 'UL',[u,h+1.78,.038],h===0?.345:.692,.513,m.frame);
        const text = end > 0 ? 'G / UG' : h === 0 ? '38-53' : '55-67';
        sign(face,text,[u,h+1.223,.039],.628,.145,m.frame);
      }
      const long = localFace(s*(width+half),0,-s*Math.PI/2);
      panel(g,long,[2*zEnd,.115,.06],[0,h+.068,.029],m.joint);
      panel(g,long,[2*zEnd,.107,.051],[0,h+3.23,.025],m.cove);
      for (let i=-8;i<=8;i++) panel(g,long,[.016,3.063,.013],[1.441*i,h+1.65,.012],m.brass);
      for (const j of [-1,1]) {
        const u = j * 7.905;
        panel(g,long,[1.535,2.765,.057],[u,h+1.368,.027],m.frame);
        panel(g,long,[1.407,2.704,.041],[u,h+1.347,.063],m.column);
        panel(g,long,[.175,.042,.109],[u+.419,h+1.046,.124],m.brass);
        panel(g,long,[.52,.085,.055],[u,h+2.983,.031],m.silver);
      }
      for (const d of both) {
        const count = d < 0 && s < 0 ? 4 : 3;
        for (let i=0;i<count;i++) {
          const z = d * (1.024 + (i+.5)*10.86/count);
          const face = localFace(s*half,z,s*Math.PI/2);
          panel(g,face,[2.09,3.044,.16],[0,h+1.519,.067],m.joint);
          for (const side of both) {
            panel(g,face,[.853,2.728,.03],[.439*side,h+1.37,.157],m.frame);
            panel(g,face,[.05,2.966,.112],[.926*side,h+1.475,.175],m.column);
          }
          panel(g,face,[1.9,.073,.189],[0,h+2.756,.137],m.silver);
          panel(g,face,[.214,.067,.021],[0,h+2.908,.159],m.cove);
          panel(g,face,[.173,.389,.061],[1.234,h+1.231,.044],m.joint);
          panel(g,face,[.128,.11,.009],[1.234,h+1.324,.08],m.blue);
          panel(g,face,[.072,.044,.013],[1.234,h+1.148,.082],m.cove);
        }
      }
    }
  }
  // Inclined PORT screens next to the incoming shuttle bank.
  for (const y of [0, ul]) {
    const f = localFace(1.529,9.818,-.53);
    panel(g,f,[.427,.052,.394],[0,y+.032,0],m.silver);
    panel(g,f,[.055,1.111,.064],[0,y+.598,0],m.silver);
    const screen = (w: number,h: number,d: number,mat: THREE.Material) =>
      onFace(g,f,new THREE.BoxGeometry(w,h,.022).translate(0,0,d).rotateX(-.566)
        .translate(0,y+1.319,0),mat);
    screen(.396,.524,0,m.silver);
    screen(.373,.506,.016,m.joint);
    screen(.311,.381,.029,m.peacock);
    for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
      onFace(g,f,new THREE.BoxGeometry(.053,.046,.019).translate((i-1)*.086,(1-j)*.087,.044)
        .rotateX(-.566).translate(0,y+1.319,0),m.column);
    }
  }
  g.box([4.17,soffit,.844],[0,soffit/2,0],m.tawny);
  for (const y of [0,ul]) {
    for (const d of both) {
      const face = localFace(0, .422*d,d>0?0:Math.PI);
      sign(face,y===0?'L':'UL',[0,y+1.685,.02],y===0?.449:.887,.682,m.plaster);
      for (const side of both) {
        panel(g,face,[.053,3.081,.019],[side*1.802,y+1.683,.012],m.cove);
        const x = side*1.644, z=d*11.718;
        rod(x,z,y+.01,y+.699,.175,m.brass,14);
        rod(x,z,y+.698,y+.723,.143,m.joint,14);
      }
    }
    g.box([4.188,.128,2*zEnd],[0,y+3.326,0],m.ceiling);
    g.box([4.1,.022,2*zEnd],[0,y+.001,0],m.tawny);
    for (const d of both) {
      g.box([.118,.057,2*zEnd],[d*1.861,y+3.24,0],m.cove);
      for (const z of [1.581,4.771,8.102,11.515]) {
        g.box([4.12,.017,.621],[0,y+.016,z*d],m.joint);
        g.box([4.103,.047,.148],[0,y+3.249,z*d],m.cove);
      }
    }
  }
}

export function transferHall(k: Sky) {
  gallery(k);
  core(k);
}
