import { localFace, type Face } from './space-shanghai-block';
import { pairs, seq } from './space-shanghai-bund-port-kit';
import type { Vec3 } from './space-state';
import { pi, type Hall } from './space-shanghai-sipg-hall-kit';
import { axis, back, head, jamb } from './space-shanghai-sipg-hall-survey';

export function framedWorks(room: Hall) {
  const { m, box, text, survey: { half } } = room;
  // The horizontal scroll at the long wall is readable in SHMTU's photo.
  // Set it in the existing Shanghai typeface without copying the signature.
  const plaque = localFace(0, jamb+.111, 0);
  box(m.dark,[0,2.36,.036],[2.151,.977,.072],plaque);
  box(m.gilt,[0,2.36,.077],[2.084,.911,.02],plaque);
  box(m.paper,[0,2.36,.09],[2.043,.873,.012],plaque);
  box(m.plaster,[0,2.37,.098],[1.798,.64,.008],plaque);
  text(m.black,plaque,'上港集团',[0,2.405,.104],1.437,.31);
  box(m.cinnabar,[.516,2.149,.105],[.055,.055,.007],plaque);
  // Slatted screen on the short wall. The recessed, dark centre is
  // visible between the fins on either side of the hanging scroll.
  const f = localFace(half-.112,axis,pi/2);
  box(m.dark,[0,1.747,.011],[7.23,3.466,.038],f);
  box(m.black,[0,1.87,.036],[2.972,1.203,.021],f);
  for (const j of seq(81)) {
    const x = (j-40)*.088;
    box(m.elm,[x,1.754,.084],[.046,3.424,.081],f);
  }
  for (const y of [.098,1.359,head-.097]) box(m.chestnut,[0,y,.131],[7.103,.061,.036],f);
  box(m.dark,[0,1.922,.172],[1.214,2.674,.081],f);
  box(m.gilt,[0,1.922,.219],[1.16,2.609,.02],f);
  box(m.paper,[0,1.922,.238],[1.121,2.581,.024],f);
  box(m.plaster,[0,1.96,.255],[.968,2.219,.011],f);
  brushwork(room,f);
  freighter(room);
  tree(room,half-.936,-1.147);
}

// The vertical inscription is illegible in the two reference photos.
// Use an original ink harbour scene and a short, legible place name.
function brushwork({ m, box, text }: Hall, f: Face) {
  for (const [j, letter] of [...'上海港'].entries()) {
    text(m.black, f, letter, [.297, 2.721 - .189*j, .263], .158, .148, .003);
  }
  box(m.cinnabar,[.297,2.161,.266],[.073,.082,.009],f);
  const stroke = (mat: typeof m.black, pts: number[][], q: number) => {
    const ink = (x: number, y: number) => f(x, y, .263 + .0013*q);
    for (let i = 1; i < pts.length; ++i) {
      const [a,b,h] = pts[i-1], [c,d,w] = pts[i];
      const l = Math.hypot(c-a,d-b), t = (d-b)/l, s = (a-c)/l;
      mat.quad(ink(a+t*h,b+s*h),ink(c+t*w,d+s*w),ink(c-t*w,d-s*w),ink(a-t*h,b-s*h));
    }
  };
  for (const i of seq(21)) {
    const x = .286*Math.sin(i*7.61), y = 1.132 + i*.021;
    const w = .046 + .091*(1 + Math.sin(i*4.27))*.5;
    stroke(i%5 ? m.grey : m.black, [[x-w,y,.001],[x,y-.007,.005],[x+w,y+.004,.001]],1);
  }
  for (const [x,y,k] of [[-.279,1.571,1],[-.053,1.59,.682],[.112,1.603,.481]]) {
    const at = (u: number, h: number, w: number) => [x + u*k, y + h*k, w*k];
    stroke(m.black,[at(-.064,0,.021),at(-.042,.347,.013),at(.038,.746,.005)],2);
    stroke(m.grey,[at(.108,.014,.011),at(.066,.349,.017),at(.038,.745,.007)],3);
    stroke(m.black,[at(-.148,.438,.016),at(.013,.464,.027),at(.371,.684,.003)],4);
    stroke(m.black,[at(-.12,.444,.004),at(.038,.747,.006),at(.362,.683,.002)],5);
    stroke(m.grey,[at(.252,.611,.004),at(.25,.209,.002)],4);
    stroke(m.black,[at(.214,.207,.012),at(.291,.207,.015)],5);
  }
  stroke(m.black,[[-.324,1.606,.002],[.022,1.594,.017],[.384,1.627,.004]],7);
  stroke(m.grey,[[-.197,1.596,.049],[.221,1.554,.031],[.358,1.622,.001]],6);
  for (const [x,y] of [[-.21,2.755],[-.301,2.612],[-.068,2.528]]) {
    stroke(m.black,[[x-.064,y,.001],[x-.025,y-.006,.009],[x,y-.034,.006],
      [x+.029,y-.013,.008],[x+.081,y-.006,.001]],6);
  }
}

// Shallow, hand-built interpretation of the red-bottomed cargo vessel in
// the framed picture presented to the visitors. Its display location is inferred.
function freighter({ m, box, bounce }: Hall) {
  const f = localFace(-2.87,back+.102,0);
  box(m.dark,[0,1.683,.05],[3.076,1.44,.081],f);
  box(m.gilt,[0,1.683,.098],[3.002,1.376,.022],f);
  box(m.paper,[0,1.683,.113],[2.961,1.34,.012],f);
  box(m.sky,[0,1.683,.124],[2.724,1.114,.011],f);
  for (const i of seq(29)) {
    const x = 1.135*Math.cos(2.386*i), y = 1.169+.05*(i%5);
    const w = .046 + .103*(1+Math.sin(i*1.392))*.5;
    m.paper.triangle(f(x-w,y,.131),f(x+w,y,.131),f(x+.009,y+.017,.131));
  }
  const hull = [[-1.232,1.776,1.588,1.564],[-1.037,1.741,1.478,1.41],
    [.879,1.654,1.414,1.353],[1.073,1.677,1.417,1.382],[1.231,1.759,1.585,1.548]];
  for (let i=1; i<hull.length; ++i) {
    const [x,h,a,b] = hull[i-1], [u,v,c,d] = hull[i];
    m.blue.quad(f(x,a,.151),f(u,c,.151),f(u,v,.151),f(x,h,.151));
    m.cinnabar.quad(f(x,b,.15),f(u,d,.15),f(u,c,.15),f(x,a,.15));
    m.paper.strut(f(x,h,.157),f(u,v,.157),.014);
  }
  box(m.paper,[-.987,1.841,.145],[.199,.225,.022],f);
  box(m.black,[-1.081,1.997,.146],[.055,.107,.027],f);
  box(m.cinnabar,[-1.081,1.979,.165],[.061,.058,.016],f);
  for (const y of [1.822,1.901,1.954]) {
    box(m.paper,[-.985,y,.167],[.266,.031,.028],f);
    box(m.blue,[-.985,y-.017,.189],[.221,.019,.013],f);
  }
  for (const i of seq(4)) {
    const x = -.686+.452*i, y = 1.737-.021*i;
    box(m.paper,[x,y+.119,.162],[.042,.255,.02],f);
    m.paper.strut(f(x,y+.175,.171),f(x+.292,y+.326,.171),.024);
    m.blue.strut(f(x,y+.236,.163),f(x+.283,y+.324,.163),.006);
    box(m.dark,[x+.225,y-.003,.148],[.349,.029,.018],f);
  }
  for (const i of seq(9)) {
    const x = -.796+.204*i;
    box(m.nickel,[x,1.6-.01*i,.161],[.028,.015,.012],f);
  }
  for (const s of pairs) bounce(f(s*.828,2.547,.495),.32);
}

function tree({ m, drum }: Hall, x: number, z: number) {
  drum(m.dark,[x,.039,z],.321,.078,16);
  drum(m.china,[x,.257,z],.211,.429,16,.318);
  drum(m.blue,[x,.448,z],.318,.026,16,.322);
  drum(m.dark,[x,.469,z],.283,.011,16);
  for (const j of seq(9)) {
    const a = j*2.4, h = 1.259 + .13*j;
    const stem = (t: number): Vec3 => [x+.32*Math.cos(a)*t, .47 + t*(h-.47), z+.32*Math.sin(a)*t];
    m.dark.strut(stem(0),stem(1),.021,5);
    for (const k of seq(8)) {
      const [p,y,q] = stem(.664 + .047*k);
      const angle = a + k*1.932, c = Math.cos(angle), s = Math.sin(angle);
      const width = .052+.016*Math.sin(a*k);
      const leaf = (t: number, side: number): Vec3 => {
        const r = t*(.271+.034*Math.sin(3*j)), w = side*width*Math.sin(pi*t);
        return [p + c*r - s*w, y+.14*Math.sin(t*pi*.92) - .097*t - .024*Math.abs(side), q + s*r + c*w];
      };
      const mat = (j+k)%4===0 ? m.sprout : m.leaf;
      for (const side of pairs) {
        mat.triangle(leaf(0,0),leaf(.323,side),leaf(.323,0));
        mat.quad(leaf(.323,0),leaf(.323,side),leaf(.704,side),leaf(.704,0));
        mat.triangle(leaf(.704,0),leaf(.704,side),leaf(1,0));
      }
    }
  }
}
