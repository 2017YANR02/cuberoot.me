import { localFace, type Face } from './space-shanghai-block';
import { pairs, seq } from './space-shanghai-bund-port-kit';
import type { Vec3 } from './space-state';
import { pi, type Hall } from './space-shanghai-sipg-hall-kit';
import { axis } from './space-shanghai-sipg-hall-survey';

const top = .769;
const radius = 1.296;

// The warm timber table and pale high-backed armchairs are visible in
// both SHMTU's 2016 photograph and the district's June 2023 meeting.
export function table(room: Hall) {
  const { m, box, patch } = room;
  for (const x of [-3.45, -1.154, 1.154, 3.45]) {
    box(m.dark, [x, .04, axis], [.364, .08, 1.922]);
    box(m.chestnut, [x, .367, axis], [.229, .583, 1.724]);
    for (const side of pairs) box(m.gilt, [x + side*.117, .359, axis], [.012, .517, 1.614]);
  }
  box(m.dark, [0, .596, axis], [8.822, .125, 2.24]);
  box(m.chestnut, [0, .69, axis], [9.178, .075, 2.561]);
  box(m.dark, [0, .739, axis], [9.203, .035, 2.586]);
  // The deep centre boards and the two writing rails have different
  // widths. The slight roundover at the edges catches the window light.
  const seam = [-radius, -.651, 0, .651, radius];
  for (const i of seq(4)) {
    const z = axis + seam[i] + .002, width = seam[i+1] - seam[i] - .004;
    const face = (x: number, y: number, d: number): Vec3 => [x, top + y, z + d];
    patch(m.chestnut, 40, 4, (u, v) => face(9.184*(u - .5), 0, width*(1-v)));
    for (const side of pairs) {
      const w = side > 0 ? width : 0;
      const bevel = side === 1 && i === 3 || side === -1 && i === 0 ? .009 : .0016;
      m.chestnut.quad(face(-side*4.598,-.016,w + side*bevel), face(side*4.598,-.016,w + side*bevel),
        face(side*4.592,0,w), face(-side*4.592,0,w));
      m.chestnut.quad(face(side*4.598,-.016,w), face(side*4.598,-.016,width-w),
        face(side*4.592,0,width-w), face(side*4.592,0,w));
    }
  }
  for (const side of pairs) {
    for (const i of seq(8)) {
      const x = (i - 3.5)*1.084;
      const yaw = side > 0 ? 0 : pi;
      const shift = .044*Math.sin(2.328*i + 1.19*side);
      chair(room, localFace(x, axis + side*(radius + .361 + shift), yaw + shift*1.76));
      setting(room, localFace(x, axis + side*radius, yaw), i + side);
    }
    for (const k of pairs) {
      chair(room, localFace(side*5.012, axis + k*.611, -side*pi/2 + k*.048));
    }
  }
}

function chair({ m, box, patch }: Hall, f: Face) {
  // Upholstery curves between the solid rails. The rear posts continue
  // below the bent arms to the floor, unlike the office chairs on L18.
  const cushion = (u: number, v: number, seam = 0): Vec3 => {
    const x = u*2 - 1, z = 1 - 2*v;
    const taper = 1 - .086*z*z;
    const crown = .032 * (1 - x*x) * (1 - z*z);
    return f(x*.279*taper, .474 + crown + seam, .246*z);
  };
  patch(m.chair, 6, 5, (u, v) => cushion(u,v));
  for (const side of [0,1]) {
    patch(m.chair, 6, 1, (u,v) => cushion(side ? 1-u : u, side, -.081*(1-v)));
    patch(m.chair, 5, 1, (u,v) => cushion(side, side ? u : 1-u, -.081*(1-v)));
  }
  box(m.dark, [0,.389,0], [.518,.035,.477], f);
  const back = (u: number, v: number, rear: boolean): Vec3 => {
    const x = u*2 - 1;
    return f(x*(.235 + .054*v), .467 + v*(.669 + .026*x*x),
      .235 + .118*v - .034*x*x + (rear ? .046 : -.042*Math.sin(v*pi)*(1-x*x)));
  };
  patch(m.chair, 6, 5, (u,v) => back(1-u,v,false));
  patch(m.chair, 6, 4, (u,v) => back(u,v,true));
  const crown = (u: number, v: number) => {
    const x = u*2 - 1, angle = v*2*pi;
    return f(x*.324,1.151+.026*x*x+.04*Math.cos(angle),.375-.034*x*x-.046*Math.sin(angle));
  };
  patch(m.chestnut,8,8,crown);
  for (const side of [0,1]) {
    const p = f((side*2-1)*.324,1.177,.341);
    for (const i of seq(8)) {
      m.chestnut.triangle(p,crown(side,(i+side)/8),crown(side,(i+1-side)/8));
    }
  }
  for (const k of pairs) {
    const at = (x: number, h: number, z: number) => f(k*x,h,z);
    m.chestnut.strut(at(.263,0,-.226), at(.248,.42,-.2), .048,4,.046);
    m.chestnut.chain([at(.268,0,.259),at(.257,.438,.222),at(.308,1.18,.344)],.043,4,false,.068);
    m.chestnut.strut(at(.247,.369,-.218),at(.259,.369,.235),.053,4,.042);
    const path = [at(.268,.398,-.142), at(.29,.495,-.128), at(.301,.603,-.17),
      at(.303,.654,-.218), at(.303,.697,-.226), at(.303,.704,.106), at(.297,.731,.294)];
    m.chestnut.chain(path,.052,4,false,.041);
    box(m.chestnut,[k*.303,.706,-.206],[.056,.041,.109],f);
    m.chair.strut(at(.246,.472,.23),at(.294,1.135,.339),.037);
  }
  m.chestnut.strut(f(-.27,.376,-.232), f(.27,.376,-.232), .046,4,.062);
}

function setting(room: Hall, f: Face, n: number) {
  const { m, box } = room;
  const paper = -.029 + .015*Math.sin(1.5*n);
  const folio = n%3 ? m.blue : m.dark;
  box(folio, [paper,top+.008,-.215], [.35,.016,.382], f);
  box(m.paper, [paper-.017,top+.019,-.222],[.257,.009,.332],f);
  box(m.paper, [paper-.013,top+.026,-.219],[.245,.006,.319],f);
  box(m.dark, [paper-.012,top+.03,-.353], [.124,.002,.006], f);
  // No attendee names or confidential documents are reproduced.
  const cover = n%3 !== 0;
  if (cover) {
    box(folio, [paper+.134,top+.021,-.226], [.017,.013,.353], f);
    m.black.strut(f(paper+.148, top+.024,-.311), f(paper+.149,top+.024,-.153), .011, 6);
    m.nickel.strut(f(paper+.148,top+.024,-.337), f(paper+.148,top+.024,-.311), .012, 6);
  }
  const card = (u: number, d: number) => f(u+.014,top+(d===0 ? .084 : 0),-.553 + d);
  for (const side of pairs) {
    m.paper.quad(card(-.112,.048*side),card(.112,.048*side),card(.112,0),card(-.112,0));
  }
  box(m.cinnabar,[.014,top+.006,-.505],[.222,.008,.008],f);
  microphone(room, f);
  cup(room, f, .347, top, -.199);
}

function microphone({ m, box }: Hall, f: Face) {
  const x = -.226, d = -.549;
  const station = (i: number, h: number, r: number) => {
    const a = i*pi/5;
    return f(x + .061*r*Math.cos(a), top+h, d + .104*r*Math.sin(a));
  };
  for (let i=0; i<10; ++i) {
    m.black.quad(station(i,.001,1), station(i,.027,1), station(i+1,.027,1), station(i+1,.001,1));
    m.pewter.quad(station(i,.027,1), station(i,.058,.672), station(i+1,.058,.672), station(i+1,.027,1));
    m.pewter.triangle(station(i,.058,.672), f(x,top+.058,d), station(i+1,.058,.672));
  }
  box(m.black,[x,top+.062,d+.039],[.054,.012,.027],f);
  box(m.cinnabar,[x,top+.069,d+.044],[.012,.003,.004],f);
  const wire = [f(x,top+.05,d-.022),f(x+.01,top+.135,d-.011),
    f(x+.048,top+.198,d+.037), f(x+.091,top+.221,d+.127), f(x+.118,top+.218,d+.194)];
  m.nickel.chain(wire,.0085,6);
  m.black.strut(wire[3], wire[4], .022, 7);
  m.black.strut(wire[4], f(x+.123,top+.216,d+.205), .019, 6);
}

export function cup({ m, round, drum }: Hall, f: Face, x: number, y: number, z: number) {
  // Carved tea tray with a flared porcelain saucer, separate lid and handle.
  const at = (u: number, h: number, v: number) => f(x+u, y+h, z+v);
  drum(m.dark, at(0,.006,0), .099, .012, 12, .104);
  round(m.china, at(0,.012,0), [[.044,0],[.072,.002],[.088,.01],[.087,.014],
    [.071,.008],[.037,.006],[.025,.002]], 12);
  round(m.china, at(0,.016,0), [[.036,0],[.036,.006],[.047,.011],[.05,.019],
    [.05,.108],[.052,.115],[.048,.116]], 12);
  round(m.china, at(0,.131,0), [[.048,0],[.056,.002],[.055,.006],[.042,.009],
    [.016,.012],[.009,.019],[.013,.026],[.009,.03]], 12);
  drum(m.china, at(0,.16,0), .0095,.003, 10);
  const handle = [[.046,.109],[.068,.111],[.079,.1],[.08,.079],[.069,.058],[.05,.051]];
  m.china.chain(handle.map(([a,b]) => at(a,b,0)), .013, 5);
}
