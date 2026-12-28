import type { Face, Plan } from './space-shanghai-block';
import { at, axisX, both, depth, half, lanePlan, pitch, yaw, type Hall } from './space-shanghai-bund-communications-hall-kit';

export const east=-4.21, south=-10.72, north=3.79;
export const left=lanePlan(-half,0), right=lanePlan(half,0);
export const outline:Plan=[
  [south,.244],[east,.244],[east,9.034],[-north,9.034],[-north,7.781],[north,7.781],
  [north,17.39],[right[0],17.39],right,lanePlan(half,depth),lanePlan(-half,depth),
  left,[left[0],18.46],[south,18.46],
];

function terrazzo(k:Hall) {
  const { foyer, hall, m, quad }=k;
  // Two opposed russet elbows frame each ochre square. Pitch follows the
  // rear column grid, with a short fan of cut tiles at the change of axis.
  function field(f:Face,lo:number,hi:number,a:number,b:number,n:number,rows:number,skew=0) {
    const w=(hi-lo)/n;
    const v=(x:number,j:number)=>a+(b-a+skew*(x-lo))*j/rows;
    for(let i=0;i<n;i++) {
      const l=lo+i*w+.002, r=lo+(i+1)*w-.002;
      for(let j=0;j<rows;j++) {
        const u=i%5,vv=j%6;
        const red=(u===0&&vv<=2)||(u<=2&&vv===2)||(u===4&&vv>=3)||(u>=2&&vv===3);
        const finish=red ? m.clay : ((i+1)%5===0 || j%6===0 || (i+j)%9===3) ? m.gold : m.sand;
        quad(at(f,l,.002,v(l,j)+.002),at(f,r,.002,v(r,j)+.002),
          at(f,r,.002,v(r,j+1)-.002),at(f,l,.002,v(l,j+1)-.002),finish);
      }
    }
  }
  field(hall,-half,half,0,depth,32,12*Math.round(depth/pitch));
  field(foyer,south,east,.244,9.034,19,25);
  field(foyer,-north,north,7.781,9.034,22,4);
  field(foyer,south,north,9.034,17.39,42,24);
  field(foyer,south,right[0],17.39,18.46,27,3);
  field(foyer,left[0],right[0],18.46,left[1],32,3,Math.tan(yaw));
}

function returningBands(k:Hall) {
  const { hall,foyer,tile,m,quad }=k;
  const centre=3.86, start=-1.85;
  // Carry the three dark inlays from the column bases round the curved
  // return in the marble. End them at the wall, not under the courtyard.
  for(const x of [-2.07,0,2.07]) {
    const radius=centre-x, broad=x===0?.167:.134;
    for(const [shift,w,mat] of [[0,broad,m.green],[broad*.5+.026,.018,m.green]] as const) {
      const r=radius-shift;
      tile(hall,x+shift,.009,(depth+start)/2,w,depth-start,mat);
      function pt(i:number,delta:number) {
        const a=i*Math.PI/40;
        return at(hall,centre-(r+delta)*Math.cos(a),.009,start-(r+delta)*Math.sin(a));
      }
      for(let i=0;i<20;i++) quad(pt(i,w/2),pt(i+1,w/2),pt(i+1,-w/2),pt(i,-w/2),mat);
      const end=(north-.1-axisX+(start-r)*Math.sin(yaw))/Math.cos(yaw);
      tile(hall,(centre+end)/2,.009,start-r,end-centre,w,mat);
    }
  }
  for(const s of both) {
    for(const [off,w] of [[2.409,.115],[2.59,.034]]) {
      tile(foyer,-7.46+s*off,.008,4.77,w,8.64,m.green);
      tile(foyer,-7.46,.008,4.77+s*off,2*off-w,w,m.green);
    }
    tile(foyer,s*1.268,.013,10.64,.093,5.727,m.black);
    tile(foyer,s*1.414,.013,10.64,.028,5.727,m.black);
  }
  tile(foyer,0,.013,13.616,2.88,.141,m.black);
  tile(foyer,0,.013,13.759,2.88,.038,m.black);
}

export function floors(k:Hall) {
  const {slab,foyer,m}=k;
  slab(foyer,outline,-.178,.171,m.bevel);
  slab(foyer,outline,4.531,.115,m.lime);
  terrazzo(k);
  returningBands(k);
}
