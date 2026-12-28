import { pair, pi, river, terrace, type Fifteen } from './space-shanghai-bund-south-fifteen-kit';

const y = terrace+.054;

// Fold the two sides of each petal around a raised centre vein. A darker
// underside keeps the porcelain and brass distinct at long range.
function blossom(k: Fifteen, x: number, z: number) {
  const {m,drum}=k;
  drum(m.brass,x,y+3.912,z,.023,3.383,.021,8);
  drum(m.brass,x,y+2.338,z,.126,.289,.092,10);
  drum(m.globe,x,y+2.177,z,.169,.214,.205,10);
  for (let i=0;i<14;i++) {
    const a=pi*i/7, dx=Math.sin(a), dz=Math.cos(a), tall=!!(i%2);
    const p=(r: number, h: number, side=0) =>
      river(x+dx*r-dz*side,y+2.14+h,z+dz*r+dx*side);
    const end=p(tall?.329:.59,tall?.679:.298);
    const low=p(.088,-.011);
    const left=p(tall?.293:.401,tall?.317:.105,-.117);
    const right=p(tall?.293:.401,tall?.317:.105,.117);
    const mid=p(tall?.231:.396,tall?.281:.181);
    const under=p(tall?.31:.404,tall?.271:.059);
    m.linen.triangle(low,mid,left);
    m.linen.triangle(mid,end,left);
    m.linen.triangle(low,right,mid);
    m.linen.triangle(mid,right,end);
    m.globe.triangle(low,left,under);
    m.globe.triangle(under,left,end);
    m.globe.triangle(low,under,right);
    m.globe.triangle(under,end,right);
  }
}

function medallion(k: Fifteen, z: number) {
  const {m}=k;
  const p=(angle: number,r: number,h=0)=>river(Math.sin(angle)*r,y+.006+h,z+Math.cos(angle)*r);
  for (let i=0;i<32;i++) {
    const a=pi*i/16, b=pi*(i+1)/16;
    m.dark.quad(p(a,1.518),p(a,1.57),p(b,1.57),p(b,1.518));
    m.brass.quad(p(a,1.42),p(a,1.454),p(b,1.454),p(b,1.42));
  }
  for (let i=0;i<12;i++) {
    const a=i*pi/6, radius=i%2?1.294:1.043;
    const mid=p(a,.765), out=p(a,radius);
    const l=p(a-.206,.76), r=p(a+.206,.76), low=p(a,.184);
    m.textile.triangle(low,l,mid);
    m.textile.triangle(l,out,mid);
    m.ink.triangle(low,mid,r);
    m.ink.triangle(mid,out,r);
  }
}

function gallery(k: Fifteen) {
  const {m,box,drum,feet,lights}=k;
  for (const z of [-5.57,-10.761,-15.952]) {
    for (const t of pair) {
      const x=t*2.811;
      box(m.marble,x,y+.261,z,.79,.534,.812);
      drum(m.brass,x,y+.535,z,.374,.112,.336,12);
      drum(m.ivory,x,y+2.178,z,.289,3.229,.232,14);
      drum(m.brass,x,y+3.762,z,.267,.16,.323,12);
      box(m.marble,x,y+3.943,z,.789,.247,.814);
      box(m.brass,x-t*.279,y+2.051,z,.075,.921,.143);
      for (const i of [-1,0,1]) {
        const p=x-t*(.323+.071*Math.abs(i)), u=z+i*.142;
        m.brass.strut([x-t*.278,y+1.721,z],[p,y+1.985,u],.023);
        drum(m.globe,p,y+2.151,u,.059,.337,.071,6);
      }
      lights.push([x-t*.677,y+2.082,z,.92]);
      feet.push([x,y,z,.382,.39,.285]);
    }
    const arch=(i: number,d: number,v: number)=>
      river((2.812+d)*Math.cos(i*pi/14),y+4.04+(1.376+d)*Math.sin(i*pi/14),v);
    for (let i=0;i<14;i++) {
      const a=z-.203, b=z+.203;
      m.marble.quad(arch(i,-.034,a),arch(i,-.034,b),arch(i+1,-.034,b),arch(i+1,-.034,a));
      m.marble.quad(arch(i,.19,a),arch(i+1,.19,a),arch(i+1,.19,b),arch(i,.19,b));
      m.ivory.quad(arch(i,-.034,b),arch(i,.19,b),arch(i+1,.19,b),arch(i+1,-.034,b));
      m.ivory.quad(arch(i,-.034,a),arch(i+1,-.034,a),arch(i+1,.19,a),arch(i,.19,a));
      m.brass.strut(arch(i,.012,b+.013),arch(i+1,.012,b+.013),.034);
    }
  }
  // The inlaid floor carries the same magnolia motif as the pendant lights.
  for (const z of [-8.194,-13.375]) medallion(k,z);
  for (const t of pair) {
    box(m.dark,t*2.329,y+.003,-11.297,.081,.01,13.377);
    box(m.brass,t*2.226,y+.004,-11.297,.037,.013,13.378);
    // Lift faces only. The street hotel core and restaurant do not share
    // a public stair in this reconstruction.
    const u=t*5.814;
    box(m.dark,u,y+1.393,-19.66,2.547,2.798,.137);
    for (const a of pair) {
      box(m.slate,u+a*.428,y+1.181,-19.565,.829,2.345,.076);
      box(m.brass,u+a*.928,y+1.211,-19.553,.14,2.417,.178);
    }
    box(m.globe,u,y+2.431,-19.532,1.986,.041,.142);
    k.print(m.neon,river,'11',[u,y+2.602,-19.549],.242,.163);
  }
}

function garden(k: Fifteen) {
  const {m,box}=k;
  for (const t of pair) for (const r of [5.26,12.43,17.918,24.08,31.86]) {
    const x=t*r, z=-3.287;
    box(m.stone,x,terrace+.251,z,3.006,.501,.763);
    box(m.trim,x,terrace+.512,z,3.103,.114,.81);
    box(m.leaves,x,terrace+.659,z,2.881,.342,.648);
    for (let i=0;i<24;i++) {
      const u=x-1.293+i*.112, a=i*2.4;
      const leaf=(d: number,b: number,h: number)=>
        river(u+d*Math.sin(a)-b*Math.cos(a),terrace+h,z+d*Math.cos(a)+b*Math.sin(a));
      m.leaves.triangle(leaf(0,0,.707),leaf(.213,-.118,.939),leaf(.22,.111,.923));
      m.leaves.triangle(leaf(.213,-.118,.939),leaf(.364,0,1.166+.187*Math.cos(a)),leaf(.22,.111,.923));
    }
  }
}

export function dining(k: Fifteen) {
  const {m,box,drum,lights,feet,floor,print}=k;
  floor(m.marble,-9.965,9.965,-19.98,-4.4,y,.068,.633);
  box(m.wood,0,y+2.312,-19.813,19.92,4.647,.19);
  for (const x of [-8.58,-6.65,-4.72,-2.79,2.79,4.72,6.65,8.58]) {
    box(m.brass,x,y+2.317,-19.698,.063,4.637,.064);
    box(m.line,x,y+2.236,-19.625,.037,2.637,.041);
  }
  print(m.neon,river,'UNIVERSAL BUND BAY',[0,y+2.67,-19.691],4.813,.388);
  box(m.dark,0,y+.55,-17.833,4.747,1.1,.934);
  box(m.brass,0,y+1.104,-17.833,4.839,.085,1.087);
  for (const z of [-8.139,-13.431]) {
    box(m.patina,0,y+5.598,z,20.041,.142,.154);
    box(m.line,0,y+5.516,z,19.711,.037,.112);
    for (const t of pair) {
      const x=t*5.769;
      drum(m.brass,x,y+.051,z,.577,.103,.514);
      drum(m.frame,x,y+.386,z,.227,.708,.121);
      drum(m.linen,x,y+.76,z,1.143,.101,1.143,24);
      drum(m.marble,x,y+.839,z,.582,.051,.58,18);
      feet.push([x,y,z,.49,.49,.52]);
      for (let i=0;i<6;i++) {
        const a=pi*i/3, dx=Math.sin(a), dz=Math.cos(a);
        const u=x+1.417*dx, v=z+1.417*dz;
        drum(m.wood,u,y+.21,v,.211,.423,.229,8);
        box(m.ink,u,y+.449,v,.538,.123,.512,-a);
        box(m.ink,u+dx*.244,y+.698,v+dz*.244,.538,.501,.079,-a);
        box(m.brass,u+dx*.244,y+.95,v+dz*.244,.549,.036,.088,-a);
        drum(m.ivory,x+dx*.86,y+.826,z+dz*.86,.157,.026,.167,12);
        const cutlery=river(x+dx*.86+.213*dz,y+.825,z+dz*.86-.213*dx);
        box(m.brass,...cutlery,.024,.018,.258,-a);
      }
      drum(m.brass,x,y+.987,z,.115,.251,.084);
      for (let i=0;i<7;i++) {
        const a=i*2*pi/7, dx=Math.sin(a), dz=Math.cos(a);
        const tip=river(x+.127*dx,y+1.254+.067*(i%2),z+.127*dz);
        m.leaves.strut(river(x,y+1.078,z),tip,.011);
        for (let j=0;j<6;j++) {
          const side=(n: number)=>river(tip[0]+.077*Math.sin(n*pi/3),tip[1]+.073,tip[2]+.077*Math.cos(n*pi/3));
          const leaf=i%2 ? m.linen : m.clay;
          leaf.triangle(tip,side(j+1),side(j));
          leaf.triangle(side(j),side(j+1),river(tip[0],tip[1]+.046,tip[2]));
        }
      }
      blossom(k,x,z);
      lights.push([x,y+1.927,z,1.86]);
    }
  }
  gallery(k);
  garden(k);
}

