import { Mesh } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { roof, upper } from './space-shanghai-long-museum-kit';
import { bearing, grade, origin } from './space-shanghai-long-shore-survey';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Deshaus, southeast elevation and the oblique view from the river:
// https://www.gooood.cn/long-museum-west-bund-deshaus.htm
// Sheet and glazing assembly, detail 2/4 on p.47:
// https://jzgc.cug.edu.cn/__local/9/14/2E/FDBBB677DBD92B4A6B0B604636C_4891D1AE_4ED073.pdf?e=.pdf
// The drawings specify 3 mm expanded aluminium. Keep the original sheets
// and glass. The folded returns and gaskets are fitted to the modelled bays.
const river = 73.1;
type Frame = { zinc: Members; dark: Members; black: Members };
type Section = [offset: number, depth: number][];
// The mesh mullion is 52 mm across with its nose 16 mm outside the wall.
// Keep the folded faces at least 6 mm off its two front corners.
const meshJoint: Section = [[-.062,-.042],[-.014,.044],[.014,.044],[.062,-.042]];
const glassJoint: Section = [[-.024,-.069],[-.015,-.048],[.015,-.048],[.024,-.069]];

function opening(m: Frame, a: number, b: number, floor: number, ceiling: number,
  curve: 'left' | 'right' | 'flat', glass = false) {
  const full = ceiling === roof;
  const crown = ceiling - (full ? .65 : .57);
  const rise = full ? 2.78 : 2.27;
  const reach = Math.min((b-a)*.945, full ? 4.76 : 4.04);
  const count = Math.round((b-a)/(glass ? 1.73 : 1.48));
  // Sweep the perimeter seal along the same twelve chords as the arch.
  // The lip slopes back into the host at the mesh or the glazing bar.
  const outer = river - .028; // Edge of the concrete reveal in museumEnclosure.
  const seat = river - (glass ? .071 : .044);
  const edges: [Vec3, Vec3][] = [];
  const add = (v: number, h: number, dv: number, dh: number) => {
    const scale = .034/Math.hypot(dv,dh);
    // Turn the last fold out to the jamb. The existing uprights end
    // 12 mm below the spring and stand forward of the cast opening.
    const jamb = !glass && dh === 0;
    const y = jamb ? h-.012 : h;
    edges.push([[jamb ? river+.016 : outer,y,v],[seat,y+dh*scale,v+dv*scale]]);
  };
  if (curve !== 'left') add(a,crown,0,-1);
  if (curve !== 'flat') {
    const sign = curve === 'left' ? 1 : -1;
    for (let i=0; i<=12; i++) {
      const theta = (sign > 0 ? i : 12-i)*Math.PI/24;
      const c = Math.cos(theta), s = Math.sin(theta);
      add((sign > 0 ? a : b)+sign*reach*(1-c),crown-rise*(1-s),sign*rise*c,-reach*s);
    }
  }
  if (curve !== 'right') add(b,crown,0,-1);
  // A narrow flat on the mesh trim keeps the spring visible at grazing
  // angles. The glass seal sits deeper and already has a visible backing.
  const nose = (p: Vec3, q: Vec3): Vec3 =>
    [p[0]+.002,p[1]+(q[1]-p[1])*.62,p[2]+(q[2]-p[2])*.62];
  for (let i=1; i<edges.length; i++) {
    const [p,q] = edges[i-1], [r,s] = edges[i];
    if (glass) m.black.quad(q,p,r,s);
    else {
      const u = nose(p,q), v = nose(r,s);
      m.dark.quad(u,p,r,v);
      m.zinc.quad(q,u,v,s);
    }
  }

  // Trim each corner of the folded joint to the seated edge. A single
  // head height leaves a wedge of daylight under the steeper chords.
  const head = (v: number) => {
    for (let i=1; i<edges.length; i++) {
      const [,y,x] = edges[i-1][1], [,h,z] = edges[i][1];
      if (v <= z) return y + (h-y)*(v-x)/(z-x);
    }
    return crown;
  };
  const profile = glass ? glassJoint : meshJoint;
  const lip = river + (glass ? -.038 : .05);
  for (let i=1; i<count; i++) {
    const center = a + (b-a)*i/count;
    const joint = profile.map(([offset, depth]): [Vec3, Vec3] => {
      const v = center+offset, u = river+depth;
      const base = floor+.071+.016*(lip-u)/(lip-seat);
      return [[u,base,v],[u,head(v),v]];
    });
    for (let j=1; j<joint.length; j++) {
      const [p,q] = joint[j-1], [r,s] = joint[j];
      (j === 2 ? m.black : m.zinc).quad(p,q,s,r);
    }
    m.zinc.quad(joint[0][1],joint[3][1],joint[2][1],joint[1][1]);
  }
  // Fold over the exposed edge at the foot of the vertical seams.
  const sill = (v: number): Vec3[] => [
    [seat,floor+.027,v],[lip,floor+.04,v],[lip,floor+.071,v],[seat,floor+.087,v],
  ];
  const left = sill(a+.026), right = sill(b-.026);
  for (let i=1; i<left.length; i++) m.zinc.quad(left[i-1],left[i],right[i],right[i-1]);
  m.zinc.quad(left[3],left[2],left[1],left[0]);
  m.zinc.quad(right[0],right[1],right[2],right[3]);
}

// Wrap the two intersecting host mullions with one mitred corner. The
// clear upper corner is recessed, the screened corners stand proud.
function corner(m: Frame, v: number, side: 1 | -1, glass = false) {
  const section: Section = glass
    ? [[-.074,.012],[-.022,.012],[-.012,.022],[-.012,.074]]
    : [[-.058,-.009],[-.026,-.035],[.027,-.035],[.044,-.019],[.044,.09],[.019,.107]];
  if (side < 0) section.reverse();
  const at = (i: number, y: number): Vec3 => [river+section[i][0],y,v+side*section[i][1]];
  const low = (glass ? upper : 0)+.069, high = roof-.654;
  for (let i=1; i<section.length; i++) {
    const trim = i === section.length/2 ? m.black : m.zinc;
    trim.quad(at(i-1,low),at(i-1,high),at(i,high),at(i,low));
  }
}

// Continue the museum's board joints along the blind wall beside the
// bridge. Cut the cross joints at each vertical so no strips coincide.
function blindWall(mark: Members) {
  const a = 8.34, b = 14.94, pitch = (b-a)/5;
  const at = (v: number, y: number): Vec3 => [river+.004,y,v];
  for (let i=0; i<5; i++) {
    const v = a+i*pitch;
    if (i) mark.quad(at(v-.004,.01),at(v-.004,12.12),at(v+.004,12.12),at(v+.004,.01));
    for (let j=1; j<=4; j++) {
      const h = .01+j*2.44;
      mark.quad(at(v+.004,h-.004),at(v+.004,h+.004),at(v+pitch-.004,h+.004),at(v+pitch-.004,h-.004));
    }
    // Paired form ties at pedestrian height. The diameter matches the
    // 48 mm marks on the concrete returns in museumEnclosure.
    for (let j=0; j<5; j++) for (const s of [.211,.791]) {
      const x = v+s*pitch, y = .314+j*1.22;
      const arc = (n: number) => at(x+.024*Math.cos(n*Math.PI/3),y-.024*Math.sin(n*Math.PI/3));
      mark.quad(arc(0),arc(1),arc(2),arc(3));
      mark.quad(arc(0),arc(3),arc(4),arc(5));
    }
  }
}

// The two small panes and closed service hatch below the skywalk follow
// the southeast photo. The wall is solid in the base model. The rail
// sockets are fitted to the host members, not measured fittings.
function bridgePanels(m: Frame) {
  type Rim = [Vec3, Vec3, Vec3, Vec3];
  const rim = (d: number, a: number, b: number, y: number, h: number): Rim =>
    [[river+d,y,a],[river+d,h,a],[river+d,h,b],[river+d,y,b]];
  function flange(part: Members, back: Rim, front: Rim) {
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      part.quad(back[i],back[j],front[j],front[i]);
    }
  }
  function plate(part: Members, d: number, face: number, a: number, b: number, y: number, h: number) {
    const front = rim(face,a,b,y,h);
    flange(part,rim(d,a,b,y,h),front);
    part.quad(...front);
  }
  for (const center of [16.16,16.94]) {
    const back = rim(-.003,center-.361,center+.361,3.88,5.408);
    const edge = rim(.074,center-.338,center+.338,3.905,5.375);
    const inset = rim(.008,center-.298,center+.298,3.952,5.328);
    flange(m.zinc,back,edge);
    flange(m.dark,edge,inset);
    m.black.quad(...inset);
  }
  plate(m.zinc,-.004,.106,15.79,17.31,3.82,3.89);
  plate(m.black,-.012,.032,16.02,17.8,.055,2.14);
  for (const side of [-1,1]) {
    const v = 16.9+side*.425, pull = 16.9+side*.094;
    plate(m.zinc,.027,.059,v-.415,v+.415,.086,2.098);
    plate(m.dark,.053,.104,pull-.024,pull+.024,.922,1.24);
  }
  // A short receiver closes the open end of the handrail and its light.
  // The first post begins 77 mm from the wall. Stop well before it.
  for (const v of [15,18.2]) {
    const back = rim(-.033,v-.059,v+.059,upper+1.05,upper+1.188);
    const edge = rim(.052,v-.059,v+.059,upper+1.05,upper+1.188);
    const socket = rim(.052,v-.046,v+.046,upper+1.067,upper+1.168);
    const end = rim(-.012,v-.046,v+.046,upper+1.067,upper+1.168);
    flange(m.zinc,back,edge);
    flange(m.zinc,edge,socket);
    flange(m.dark,socket,end);
    m.dark.quad(...end);
    m.dark.quad(back[3],back[2],back[1],back[0]);
  }
}

export const xuhuiLongFacade: ShanghaiSite = {
  key: 'xuhuiLongFacade', ways: [], requires: ['relation/9653742'],
  build(lots, material) {
    const { g, finish, group } = block('Long Museum river elevation',origin,lots,material);
    const m = {
      zinc: new Members(g,finish('Folded aluminium',0xb3bfc5,.46,.445,.069)),
      dark: new Members(g,finish('Form joints and reveals',0x727978,.068,.69,.042)),
      black: new Members(g,finish('Glazing seals',0x323d43,.36,.417,.074)),
    };
    opening(m,0,8.3,0,roof,'flat');
    opening(m,18.2,24.54,0,upper,'right');
    opening(m,18.2,24.54,upper,roof,'right');
    opening(m,25.26,33.2,0,upper,'left');
    opening(m,25.26,49.4,upper,roof,'left',true);
    opening(m,71.3,85.7,0,roof,'flat');
    corner(m,0,1);
    corner(m,49.4,-1,true);
    corner(m,71.3,1);
    corner(m,85.7,-1);
    blindWall(m.dark);
    bridgePanels(m);
    for (const batch of Object.values(m)) batch.flush(geo=>geo.rotateY(-bearing).translate(0,grade,0));
    const result = group();
    // Only the folded metal projects far enough to cast a distinct shadow.
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.castShadow = mesh.material === m.zinc.material;
    return result;
  },
};
