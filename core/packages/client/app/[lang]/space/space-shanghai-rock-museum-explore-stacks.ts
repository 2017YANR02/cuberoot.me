import { pair, range } from './space-bund-rock-museum-kit';
import type { Face } from './space-shanghai-block';
import { face, type Library } from './space-shanghai-rock-museum-explore-kit';

// Roll, RAM Library, 2025. Align the eight book stacks on each long run
// with the seven glazed openings of Chipperfield's existing light well.
const first = 7.459;
const last = 22.464;
const base = .298;
const shelfPitch = .451;
const roof = 3.111;

// The colours and thicknesses suggest the mix of catalogues, monographs
// and journals seen in the photographs. They are not a library inventory.
function bookRow(k: Library, f: Face, l: number, r: number, y: number, seed: number) {
  const {m,quad} = k;
  const palette = [m.white,m.leaf,m.seat,m.navy,m.white,m.shadow,m.moss,m.white,m.garnet,
    m.leaf,m.seat,m.plum,m.white,m.ochre,m.shadow,m.leaf,m.navy,m.white,m.garnet];
  let u = l + .016;
  let volume = 0;
  while (u + .026 < r - .008) {
    // Small regular publisher series interrupt the more varied spines.
    const id = seed * 37 + volume;
    const series = (id + seed) % 25 < 4;
    const w = series ? .026 : .016 + ((id * 19 + volume * volume) % 31) * .001;
    const h = series ? .302 : .205 + ((id * 37 + volume * 13) % 139) * .00109;
    const l0 = u, r0 = Math.min(u+w,r-.008);
    const tilt = r - r0 < .13 && r - r0 > .065 && id % 7 === 0 ? .051 : 0;
    const z = series ? .379 : .322 + ((id * 23) % 71)*.001;
    const inside = z - Math.min(.285,.104+h*.43);
    const mat = series ? palette[seed % palette.length] : palette[(id*13 + volume*volume) % palette.length];
    const bl=f(l0,y,z), br=f(r0,y,z), tr=f(r0+tilt,y+h,z), tl=f(l0+tilt,y+h,z);
    const lt=f(l0+tilt,y+h,inside), rt=f(r0+tilt,y+h,inside);
    quad(mat,bl,br,tr,tl);
    quad(mat,f(l0,y,inside),bl,tl,lt);
    quad(mat,br,f(r0,y,inside),rt,tr);
    quad(m.leaf,tl,tr,rt,lt);
    const ink = mat===m.white || mat===m.leaf || mat===m.ochre ? m.seat : m.white;
    // Foil blocks and accession labels on the binding, without pseudo-text.
    const mark = (lo: number, hi: number, inset: number) => {
      const point = (x: number, t: number) => f(x + tilt*t, y+h*t, z+.0013);
      quad(ink, point(l0+inset,lo), point(r0-inset,lo), point(r0-inset,hi), point(l0+inset,hi));
    };
    if (volume%4!==1) mark(.067,.145,.003);
    if (id%5===0) mark(.764,.794,.002);
    if (id%3===1) mark(.39,.815,.39*(r0-l0));
    u = r0 + .00135 + tilt;
    volume++;
  }
}

function journals(k: Library, f: Face, x: number, w: number, y: number, seed: number) {
  const {m,box,sheet,print} = k;
  const covers = [m.seat,m.white,m.moss,m.garnet,m.navy,m.white,m.shadow,m.leaf];
  const n=w<.55?2:3;
  for (const i of range(n)) {
    if ((seed%4===1 && i===2) || (seed===9 && i!==1)) continue;
    const id = i + seed * 3, u=x+(i-(n-1)/2)*w/(n+.16);
    const width=.149+(id%5)*.011, h=.222+(id%4)*.018;
    const mat=covers[id%covers.length], ink=mat===m.white||mat===m.leaf?m.navy:m.white;
    box(f,u,y+h*.5,.273,width-.004,h-.003,.024,m.leaf);
    box(f,u,y+h*.5,.287,width,h,.003,mat);
    box(f,u-width*.5+.002,y+h*.5,.273,.005,h,.03,mat);
    sheet(f,u,y+h*.5,.289,width*.736,h*(.28+.054*(id%5)),covers[(id+5)%covers.length]);
    if (id%4===0) print(f,'RAM',u,y+h*.888,.291,width*.61,.024,ink);
    else {
      sheet(f,u-width*.093,y+h*.902,.291,width*.624,.011,ink);
      sheet(f,u-width*.186,y+h*.819,.291,width*.438,.005,ink);
    }
    sheet(f,u,y+.018,.291,width*.601,.0045,ink);
  }
}

function cabinet(k: Library, f: Face, l: number, r: number, id: number, periodicals: boolean) {
  const {box,m} = k;
  const w=r-l, x=(r+l)/2;
  box(f,x,(roof+base)/2,.024,w-.008,roof-base,.023,m.shadow);
  for(const s of pair) box(f,x+(w-.011)*s/2,(roof+base)/2,.218,.01,roof-base,.414,m.metal);
  for(let row=0; row<6; row++) {
    const y=base+row*shelfPitch;
    box(f,x,y,.215,w-.019,.015,.409,m.metal);
    if (row===5) break;
    if (periodicals) {
      if(row===0 || row>3)continue;
      box(f,x,y+.02,.335,w-.055,.032,.011,m.tube);
      journals(k,f,x,w-.029,y+.0075,id*3+row);
    } else {
      bookRow(k,f,l+.01,r-.01,y+.0075,id*5+row);
    }
  }
}

// Recesses stay open to the atrium. A folded sill and lit head frame the
// existing glazing. The shelves sit entirely outside the glass plane.
function reveal(k: Library, f: Face, l: number, r: number) {
  const {m,box} = k;
  const w=r-l,x=(l+r)/2;
  box(f,x,base,.213,w,.015,.406,m.metal);
  box(f,x,2.555,.214,w,.017,.408,m.metal);
  box(f,x,2.812,.021,w,.496,.019,m.shadow);
  box(f,x,roof-.012,.215,w,.019,.404,m.metal);
}

export function libraryStacks(k: Library) {
  const {m,box} = k;
  for(const s of pair) {
    const f = face(2.079*s,0,-s*Math.PI/2);
    const bound = (a:number,b:number):[number, number] => s>0 ? [a,b] : [-b,-a];
    const width=last-first;
    box(f,s*(last+first)/2,base/2,.216,width,base-.002,.435,m.shadow);
    for(const i of range(8)) {
      const left=i===0 ? first : 9.626+1.966*(i-1);
      const right=i===7 ? last : 8.456+1.966*i;
      cabinet(k,f,...bound(left,right),i+(s>0?8:0),false);
      if(i<7)reveal(k,f,...bound(right,right+1.17));
    }
    for (const i of range(8)) {
      const d=first+(i+.5)*width/8;
      box(f,s*d,base/2,.436,width/8-.009,base-.018,.012,m.metal);
    }
  }
  // Short returns face the vestibule and periodicals lounge. The end
  // glass in the existing gable starts 540 mm above the terrazzo.
  for (const s of pair) {
    const f=face(0,s===1?7.899:22.024,s===1?0:Math.PI);
    const width=2.067;
    box(f,0,base/2,.216,width*2,base-.002,.432,m.shadow);
    for(const [i,[l,r]] of [[-width,-1.578],[-.348,.348],[1.578,width]].entries())
      cabinet(k,f,l,r,i+(s===1?7:0),true);
    for (const h of pair) {
      reveal(k,f,h*.963-.615,h*.963+.615);
      box(f,h*.963,.417,.015,1.215,.214,.026,m.metal);
      box(f,h*.963,2.559,.022,1.229,.033,.045,m.tube);
    }
  }
}
