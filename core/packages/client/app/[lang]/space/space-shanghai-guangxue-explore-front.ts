import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { wordmark, type Face } from './space-shanghai-block';
import { facing, signs, type TeaRoom } from './space-shanghai-guangxue-explore-kit';

// 2026 shopfront, reading west to east along Hong Kong Road. The
// masonry piers, wall lights, lintels and upper brickwork stay in the
// inherited shell. The glass and door hardware are all in this group.
export function street(room: TeaRoom, font: Font) {
  const { m, g, shop: f, huqiu, flank, box, rect } = room;
  function glazing(edge: Face, l: number, r: number, count: number, sill: number) {
    const w=r-l, pitch=w/count;
    box(edge,(l+r)/2,sill/2-.013,-.154,w-.004,sill+.046,.394,m.ledge);
    box(edge,(l+r)/2,sill+.018,-.135,w-.018,.044,.178,m.steel);
    box(edge,(l+r)/2,3.006,-.131,w-.003,.149,.235,m.steel);
    box(edge,(l+r)/2,3.071,-.362,w-.011,.055,.498,m.ledge);
    for (let i=0; i<=count; i++) {
      const x=l+i*pitch;
      const end = i===0 || i===count;
      box(edge,x+(end ? (i===0 ? .026 : -.026) : 0),(sill+2.945)/2,-.152,
        end ? .054 : .065,2.945-sill,.139,m.steel);
      if (i===count) break;
      rect(edge,x+.03,x+pitch-.03,sill+.035,2.946,-.133,m.glass);
    }
  }
  const start=flank*.378, end=flank-.731;
  glazing(huqiu,start,end,3,.347);
  glazing(f,.72,4.422,2,.269);
  glazing(f,4.873,9.433,3,.287);
  glazing(f,12.667,17.969,3,.279);
  const center=(start+end)/2;
  wordmark(g,huqiu,font,'BASAO',[center,1.718,-.125],.409,.079,m.ivory,
    {depth:.004,weight:0,curveSegments:2,spacing:.032});
  wordmark(g,huqiu,font,'tea',[center,1.626,-.124],.158,.052,m.ivory,
    {depth:.004,weight:0,curveSegments:2,slant:.079});
  wordmark(g,f,font,'BASAO',[13.192,1.93,-.124],.424,.077,m.ivory,
    {depth:.004,weight:0,curveSegments:2,spacing:.043});
  wordmark(g,f,font,'tea',[13.471,1.95,-.124],.12,.033,m.ivory,
    {depth:.004,weight:0,curveSegments:2,slant:.106});

  // Small bronze inscription at the reveal of the pointed doorway.
  // The doorway itself remains a closed part of the original west wing.
  box(huqiu,3.583,1.363,.055,.274,.012,.014,m.bronze);
  wordmark(g,huqiu,font,'BASAO',[3.583,1.397,.061],.213,.045,m.bronze,
    {depth:.007,weight:0,curveSegments:2,spacing:.029});

  // Keep a low, deep sill inside the Huqiu window. The inner face
  // follows the street skew, beneath the suspended tableware shelves.
  box(huqiu,center,.219,-.435,end-start-.044,.197,.415,m.plaster);
  box(huqiu,center,.343,-.422,end-start-.026,.049,.468,m.ledge);
  box(huqiu,start+.109,1.608,-.492,.205,2.545,.576,m.dark);
  box(huqiu,end-.126,1.646,-.514,.261,2.643,.488,m.dark);
  for (const [a,b] of [[.72,4.422],[4.873,9.433],[12.667,17.969]]) {
    box(f,(a+b)/2,.244,-.486,b-a-.055,.228,.315,m.ledge);
    box(f,(a+b)/2,.363,-.476,b-a-.028,.026,.348,m.plaster);
  }
  entry(room);
  plantedBench(room,1.222,4.887,7.733,9.813);
  plantedBench(room,12.286,13.968,16.605,18.181);
}

function entry({ m, shop: f, box, rect, post }: TeaRoom) {
  const x=11.05, width=2.322;
  const door=facing(f,x,-.207,0);
  box(door,0,3.023,0,width,.143,.273,m.steel);
  box(door,0,3.049,-.245,width-.024,.089,.389,m.dark);
  box(door,0,.056,.341,width-.015,.132,.768,m.basalt);
  box(door,0,.124,.335,width-.052,.016,.752,m.dark);
  box(door,0,.128,-.013,width-.061,.026,.102,m.bronze);
  for (const s of signs) {
    box(door,s*1.125,1.544,0,.071,2.839,.168,m.steel);
    box(door,s*1.042,2.927,-.013,.124,.041,.112,m.bronze);
    const leaf=facing(door,s*1.08,0,s*1.386);
    const u=-s*.54;
    rect(leaf,u-.514,u+.514,.191,2.888,0,m.glass);
    for (const side of signs) {
      box(leaf,u+side*.519,1.518,0,.04,2.753,.061,m.steel);
      // The tall twin bronze pulls are visible through the door.
      box(leaf,-s*1.015,1.612,side*.085,.031,2.354,.038,m.bronze);
      for (const y of [.573,2.652]) box(leaf,-s*1.015,y,side*.05,.032,.031,.075,m.bronze);
    }
    for (const y of [.174,2.887]) box(leaf,u,y,0,1.047,.058,.09,m.steel);
    for (const y of [.233,2.819]) post(leaf,0,y,0,.017,.178,m.bronze,8);
  }
}

function plantedBench(room: TeaRoom, a: number, b: number, c: number, d: number) {
  const { m, shop: f, box, rect } = room;
  // Each seat is between two raised planters, with a narrow green
  // strip behind the sitter and a setback for feet under the slats.
  const mid=(b+c)/2;
  box(f,mid,.389,.595,c-b,.075,.488,m.wood);
  for (let i=0; i<6; i++) box(f,mid,.439,.385+i*.082,c-b-.017,.038,.074,m.walnut);
  for (const x of [b+.169,c-.169]) {
    box(f,x,.189,.596,.095,.368,.453,m.walnut);
    box(f,x,.027,.586,.114,.048,.529,m.steel);
  }
  box(f,mid,.467,.198,c-b-.004,.302,.245,m.walnut);
  for (const [l,r] of [[a,b],[c,d]]) {
    box(f,(l+r)/2,.049,.451,r-l-.094,.086,.658,m.steel);
    box(f,(l+r)/2,.439,.447,r-l-.018,.73,.757,m.wood);
    const n=Math.ceil((r-l)/.087);
    for (let i=0; i<n; i++) {
      const x=l+(r-l)*(i+.5)/n;
      rect(f,x-.004,x+.004,.081,.803,.829,m.steel);
    }
    box(f,(l+r)/2,.808,.447,r-l+.004,.027,.76,m.bronze);
    box(f,(l+r)/2,.823,.443,r-l-.072,.013,.685,m.walnut);
    const amount=Math.ceil((r-l)*5);
    for (let i=0; i<amount; i++) {
      const x=l+(i+.5)*(r-l)/amount;
      const seed=Math.floor(x*840);
      shrub(room,x,.824,.405+.134*Math.sin(seed),.273+.157*Math.cos(seed*.231),seed);
    }
  }
  for (let j=0; j<13; j++) {
    const x=b+(c-b)*(j+.5)/13;
    shrub(room,x,.613,.223,.238+Math.sin(4.223*x)*.083,j+147);
  }
}

// Broad-leaved shrubs, modelled as folded pairs of blades on separate
// stems. Vary both the radial spread and the height along the benches.
function shrub({ m, shop: f, quad, g }: TeaRoom, x: number, h: number, z: number, height: number, seed: number) {
  const cx=x+.038*Math.cos(seed), cy=h+height*.79;
  g.beam(f(x,h,z),f(cx,cy,z),.019,m.walnut,.014);
  for (let i=0; i<19; i++) {
    const a=seed+i*2.399963, c=Math.cos(a), s=Math.sin(a);
    const r=.061+.141*((i*7+seed)%11)/11;
    const y=cy-height*.311+height*i/37;
    const w=.021+.021*((i+seed)%5)/4, tip=.073*Math.sin(a*2.117)+.059;
    const start: Vec3=f(cx,cy-.068,z), end: Vec3=f(cx+c*r,y+tip,z+s*r);
    const mid=f(cx+c*r*.588,y+tip*.611+.017,z+s*r*.588);
    const left=f(cx+c*r*.566-s*w,y+tip*.497,z+s*r*.566+c*w);
    const right=f(cx+c*r*.534+s*w,y+tip*.44,z+s*r*.534-c*w);
    const mat=i%4===1 || i%7===2 ? m.sage : m.leaf;
    quad(mat,start,left,mid); quad(mat,mid,left,end);
    quad(mat,start,mid,right); quad(mat,mid,end,right);
  }
}
