import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { signs, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// The western welding hall has an exposed travelling-crane frame beyond
// the sheeted part of the roof. Keep the four legged piers clear of the
// doors. See the south-west corner and the 2009 aerial in the museum's
// "Industrial Heritage" photographs, p. 91.
// https://www.shanghaimuseum.net/mu/asset1/20150521/1e031b1d-8f28-4191-8b77-472692ebaf2d.pdf#page=91
export function footprintFrame(k: Yard, depth: number, steel: Members, zinc: Members, dark: Members) {
  const {box,foundation}=k;
  const edge=1.557, span=depth-2*edge, height=30.271;
  const start=1.667, bay=6.304;
  const leg=(x:number, z:number, outside:number, tall:boolean) => {
    const h=tall ? height : 26.552;
    const half=tall ? 1.158 : .814, side=tall ? .941 : .744;
    const top=tall ? 20.613 : 18.49;
    const foot=tall ? 5.812 : 4.186;
    const c=(i:number,y:number):Vec3=>[x+(i===1||i===2 ? half : -half),y,z+(i>=2 ? side : -side)];
    // Welded plate around the arched inspection opening at the base.
    foundation(dark,x,.422,z,2*half+.426,2*side+.433);
    if(tall) {
      for(const s of signs) {
        box(steel,x+s*.889,3.078,z,.565,5.478,side*2+.051);
        box(zinc,x+s*.889,3.011,z+outside*(side+.074),.558,5.163,.066);
      }
      box(steel,x,5.229,z,2*half+.163,1.226,2*side+.162);
      for(let i=0;i<=4;i++) {
        const y=.544+i*1.216;
        for(const s of signs) {
          box(steel,x+s*.895,y,z,.651,.115,2*side+.334);
          box(steel,x+s*(half+.113),y,z,.103,.121,2*side+.341);
        }
      }
      for(const s of signs) {
        const p=(angle:number):Vec3=>[x+.591*Math.cos(angle),4.164+.515*Math.sin(angle),z+s*(side+.094)];
        for(let n=0;n<9;n++)steel.strut(p(n*Math.PI/9),p((n+1)*Math.PI/9),.103);
      }
      box(dark,x,4.509,z,1.242,.249,1.864);
    }
    // The diagonals reverse on alternate storeys. Intermediate beams
    // meet on the upright centre lines, avoiding duplicate coplanar rails.
    const levels=tall ? [foot,9.211,12.543,15.884,19.238,top,23.916,27.314,h]
      : [.418,foot,8.231,12.357,16.362,top,22.334,h];
    for(let j=0;j<4;j++) {
      const next=(j+1)%4;
      steel.strut(c(j,tall ? foot-.327 : .248),c(j,h+.204),tall ? .338 : .299,tall ? 6 : 4);
      for(let n=1;n<levels.length;n++) {
        const lo=levels[n-1],hi=levels[n];
        const rev=(n+j)%2===0;
        if(Math.abs(hi-top)>.01) {
          steel.strut(c(rev ? j : next,lo),c(rev ? next : j,hi),tall ? .191 : .17);
          steel.strut(c(j,hi),c(next,hi),.172);
        }
      }
    }
    box(steel,x,top-.66,z,half*2+.62,1.491,side*2+.48);
    box(zinc,x,top-.648,z+outside*(side+.211),half*2+.487,1.248,.183);
    for(let i=-2;i<=2;i++)box(steel,x+i*half*.557,top-.651,z+outside*(side+.31),.121,1.412,.199);
    for(const y of [top-1.319,top+.083,h-.085])box(steel,x,y,z,half*2+.769,.154,side*2+.69);
  };

  for(const s of signs) {
    const z=(s<0 ? edge : depth-edge);
    for(let i=0;i<4;i++)leg(start+bay*i,z,s,true);
    for(const x of [34.87,47.871,73.823,86.742,99.731,112.738,123.017])leg(x,z,s,false);
    for(const t of signs) {
      const a=z+.798*t;
      steel.strut([.32,19.072,a],[123.591,19.072,a],.437,4,.621);
      steel.strut([20.134,26.553,a],[123.613,26.553,a],.248,4,.394);
      zinc.strut([20.234,26.867,a],[123.933,26.867,a],.182);
    }
    // Narrow lateral trusses across the open slots on the two long sides.
    for(const [a,b,n] of [[20.521,47.879,6],[60.838,123.031,13]]) {
      for(let i=0;i<=n;i++) {
        const x=a+(b-a)*i/n;
        const inner=s<0 ? 11.63 : depth-11.63;
        const left=(v:number,y:number):Vec3=>[x,y,z+(inner-z)*v];
        steel.strut(left(0,26.583),left(1,26.583),.182);
        steel.strut(left(0,28.501),left(1,28.501),.118);
        for(let j=0;j<5;j++) {
          const rev=(i+j)%2===0;
          steel.strut(left(j/5,rev ? 26.583 : 28.501),left((j+1)/5,rev ? 28.501 : 26.583),.123);
        }
        if(i<n) {
          const u=a+(b-a)*(i+1)/n;
          steel.strut([x,28.501,z],[u,28.501,z],.154);
          steel.strut([x,26.583,z],[u,28.501,z],.127);
          zinc.strut([x,26.577,inner],[u,26.577,z],.098);
        }
      }
    }
  }

  // A shallow, double-layer space frame over the old loading apron.
  // The top is slightly pitched at the centre, also visible in the snow
  // photograph of the original bay. Both chords span the full end.
  const nx=6,nz=15;
  const joint=(i:number,j:number,upper:boolean): Vec3=>{
    const ridge=1-Math.abs(2*j/nz-1);
    return [start+3*bay*i/nx,upper ? 36.424+1.738*ridge : height+.898*ridge,edge+span*j/nz];
  };
  for(let i=0;i<=nx;i++) {
    for(let j=0;j<=nz;j++) {
      const a=joint(i,j,false),b=joint(i,j,true);
      if(i<nx) {
        const c=joint(i+1,j,false),e=joint(i+1,j,true);
        steel.strut(a,c,j===0||j===nz ? .268 : .127);
        zinc.strut(b,e,.127);
        if(j===0||j===nz||j%3===1)steel.strut((i+j)%2===0 ? a : b,(i+j)%2===0 ? e : c,.112);
      }
      if(j<nz) {
        const c=joint(i,j+1,false),e=joint(i,j+1,true);
        steel.strut(a,c,i===0||i===nx ? .201 : .144);
        steel.strut(b,e,i===0||i===nx ? .16 : .127);
        const mid=joint(i,j+.5,true);
        const w=i===0||i===nx ? .131 : .103;
        zinc.strut(a,mid,w);
        zinc.strut(mid,c,w);
        if(i===0||i===nx)steel.strut(a,e,.091);
        if(i<nx) {
          const d=joint(i+1,j+1,false);
          steel.strut(a,d,.091);
          if((i+j)%2===0) zinc.strut(b,joint(i+1,j+1,true),.096);
        }
      }
      if(j===0||j===nz) {
        steel.strut(a,b,.179);
        if(i%2===0)box(steel,a[0],height-.131,a[2],.521,.376,.553);
      }
    }
  }
}
