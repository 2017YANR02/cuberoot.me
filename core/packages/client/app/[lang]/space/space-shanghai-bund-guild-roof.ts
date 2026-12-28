import type { Members } from './space-shanghai-tower-members';
import { sides, type Kit, type V, type Sign } from './space-shanghai-bund-guild-kit';

type Slope = {
  ridge:number; peak:number; end:number; eave:number;
  left:number; right:number; hip?:number; rise?:number; cove?:number;
};
export const backRidge = -17.95, backEave = 5.54, backTop = 10.19;
export const backRun = [-25.63, -10.53] as const;
export function section(t:number, peak:number, eave:number, cove=.24) {
  return eave+(peak-eave)*(1-t)*(1-cove*t);
}

// The convex rolls and concave troughs are one continuous clay surface.
// Lift the last two metres of a projecting canopy with its fascia and drips.
function slope(k:Kit, p:Slope) {
  const { m }=k;
  const {ridge,peak,end,eave,left,right,rise=0,hip=0,cove}=p;
  const sign=end>ridge ? 1 : -1;
  const steps=rise ? [0,.27,.48,.70,.87,1] : [0,.25,.53,.79,1];
  const count=Math.round((right-left)/(rise?.219:.254));
  const xy = (t:number, v:number, dy=0):V => {
    const bend=Math.max(0,(t-.48)/.52);
    const z=left+(right-left)*v+hip*(1-bend)*(1-2*v);
    const lift=rise*Math.max(0,(Math.abs(2*v-1)-.52)/.48)**2.55 *t*t;
    return [ridge+(end-ridge)*t+sign*.19*lift,section(t,peak,eave,cove)+lift+dy,z];
  };
  function skin(o:Members,a:V,b:V,c:V,d:V,reverse=false) {
    if ((sign>0)!==reverse) o.quad(a,b,c,d);
    else o.quad(d,c,b,a);
  }
  const rib=[0,.205,.5,.795,1];
  const level=[.058,.012,-.007,.012,.058];
  for(let i=0;i<count;i++) {
    const pt=(t:number,j:number) => xy(t,(i+rib[j])/count,level[j]);
    for(let j=1;j<steps.length;j++) {
      const a=steps[j-1], b=steps[j];
      for(let h=1;h<rib.length;h++) {
        const tile=h===1||h===4 ? m.roll : m.tile;
        skin(tile,pt(a,h-1),pt(a,h),pt(b,h),pt(b,h-1));
      }
    }
    const tip=xy(1,(i+.5)/count,-.122);
    tip[0]+=sign*.039;
    for(let h=1;h<rib.length;h++) {
      if(sign>0) m.roll.triangle(pt(1,h-1),pt(1,h),tip);
      else m.roll.triangle(tip,pt(1,h),pt(1,h-1));
    }
  }
  const bays=rise ? 22 : 7;
  for(let i=0;i<bays;i++){
    const a=i/bays, b=(i+1)/bays;
    for(let j=1;j<steps.length;j++) {
      const t=steps[j-1], u=steps[j];
      const soffit=rise||end>0?m.wood:m.plaster;
      skin(soffit,xy(t,a,-.147),xy(t,b,-.147),xy(u,b,-.147),xy(u,a,-.147),true);
    }
    const r=xy(1,a,.01),s=xy(1,b,.01),u=xy(1,a,-.25),v=xy(1,b,-.25);
    skin(end>23?m.roll:m.red,r,s,v,u);
    if(rise) {
      if (a<.23||b>.77) m.lit.strut(xy(.976,a,-.223),xy(.976,b,-.223),.018);
      for(const v of [a,(a+b)*.5]) m.red.strut(xy(.715,v,-.171),xy(.987,v,-.199),.059,4,.071);
    }
  }
  return xy;
}

function endWall(k:Kit, p:Slope, half:number, base:number) {
  const {m,box}=k;
  // Infill the actual triangular returns up to the roof instead of
  // covering the rising trusses with a horizontal false ceiling.
  for(const side of sides){
    const outer=side*(half-.005), inner=side*(half-.27);
    const at=(t:number,z:number):V=>[p.ridge+(p.end-p.ridge)*t,section(t,p.peak,p.eave,p.cove)-.073,z];
    const edge:V[]=[];
    for(let j=0;j<=4;j++){
      const t=j/4;
      const q=at(t,side*half); q[1]+=.115; edge.push(q);
      if(!j) continue;
      for(const z of [outer,inner]){
        const a=at((j-1)/4,z), b=at(t,z);
        const o=z===outer?m.brick:m.plaster;
        if ((z===outer)===(side*(p.end-p.ridge)>0)) o.quad([b[0],base,z],b,a,[a[0],base,z]);
        else o.quad([a[0],base,z],a,b,[b[0],base,z]);
      }
    }
    m.eaves.chain(edge,.18);
    const e=at(1,side*(half-.125));
    box(m.pale,e[0],(base+e[1])*.5,e[2],.22,e[1]-base,.292);
  }
}

function ridgePanel(k:Kit,x:number,y:number,width:number,pierced:boolean) {
  const {m,box,line}=k;
  box(m.eaves,x,y+.093,0,.31,.235,width*2+.12);
  box(m.roll,x,y+.215,0,.235,.063,width*2+.08);
  if (pierced) {
    box(m.roll,x,y+.56,0,.156,.097,width*2);
    box(m.eaves,x,y+.372,0,.24,.38,1.02);
    for(const side of sides) {
      const edge=width-.133, n=Math.round((edge-.54)/.16);
      for(let i=0;i<n;i++){
        const za=side*(.52+(edge-.52)*i/n), zb=side*(.52+(edge-.52)*(i+1)/n);
        for(const dir of sides) line(m.pale,x+dir*.024,y+.218,za,y+.536,zb,.024);
        line(m.pale,x,y+.218,zb,y+.536,za,.024);
      }
      for(const dir of sides) {
        const a=x+dir*.127;
        for(let j=0;j<6;j++){
          const z=side*(.036+.071*j), angle=j*Math.PI/3;
          line(m.dark,a,y+.376+.083*Math.sin(angle),z,y+.376+.083*Math.sin(angle+Math.PI/3),z+side*.071,.055);
        }
      }
    }
  }
  for(const side of sides) {
    const p=side*width, h=y+(pierced?.5:.23);
    const neck:V[]=[[x,h-.21,p-side*.18],[x,h+.008,p],[x,h+.256,p+side*.067],[x,h+.314,p+side*.018]];
    m.eaves.chain(neck,.148,6);
    m.roll.chain([[x,h+.054,p],[x,h+.045,p-side*.139],[x,h+.121,p-side*.253],[x,h+.147,p-side*.177]],.082,5);
    if (pierced) box(m.eaves,x,y+.404,p,.206,.44,.165);
  }
}

type Pair = [number,number];
function main(k:Kit, crest:Pair, near:Pair, far:Pair, width:number, inset:number, base:number) {
  const [ridge,peak] = crest;
  const back: Slope={ridge,peak,end:far[0],eave:far[1],left:-width,right:width};
  const face: Slope={ridge,peak,end:near[0],eave:near[1],left:-width,right:width};
  slope(k,back);
  if(inset) {
    slope(k,{...face,right:-inset});
    slope(k,{...face,left:inset});
  } else slope(k,face);
  endWall(k,back,width-.072,base);
  endWall(k,face,width-.072,base);
  ridgePanel(k,ridge,peak,width-.048,false);
}

// The western face of the stage and the eastern face of the front hall
// project from the lower wings. Both photographed crests have pierced panels.
function hood(k:Kit, dir:Sign, crest:Pair, end:Pair, wing:Pair, w:number, h:number, rise:number) {
  const {m}=k;
  const [ridge,peak]=crest, hip=w-h;
  const front=slope(k,{ridge,peak,end:end[0],eave:end[1],left:-w,right:w,hip,rise,cove:.58});
  const rear=slope(k,{ridge,peak,end:wing[0],eave:wing[1],left:-h,right:h,cove:.22});
  ridgePanel(k,ridge,peak+.08,h,true);
  for(const side of sides){
    const v=(side+1)/2;
    const frontEdge=[0,.27,.48,.70,.87,1].map(t=>front(t,v,.119));
    const last=frontEdge[frontEdge.length-1];
    const outer:V=[last[0]+dir*.142,last[1]+.194,last[2]+side*.085];
    frontEdge.push(outer);
    m.eaves.chain(frontEdge,.175,6);
    m.roll.chain(frontEdge.map(([x,y,z])=>[x,y+.092,z]),.067,6);
    m.eaves.strut(outer,[outer[0]-dir*.106,outer[1]+.039,outer[2]+side*.094],.05);
    // Half-gable above the hip. As the projecting corner rises, the return
    // tiles fan backwards over the wing instead of closing the eave vertically.
    const at=(u:number,q:number,offset=0):V=>{
      const t=.48+q*.52, a=front(t,v), b=wing[0]+dir*1.51*q;
      const y=section(t,peak,end[1],.58);
      const heel=Math.min(wing[1]-.307,y+.086);
      return [a[0]+(b-a[0])*u,y+(heel-y)*u+(a[1]-y)*(1-u)**3+offset,a[2]];
    };
    const board=[front(.48,v),front(.27,v),front(0,v),rear(.25,v),rear(.53,v),rear(.79,v),rear(1,v)];
    const seam=section(.48,peak,end[1],.58)-.132;
    for(let j=1;j<board.length;j++){
      const a=board[j-1], b=board[j];
      m.dark.quad(a,b,[b[0],seam,b[2]],[a[0],seam,a[2]]);
    }
    const qs=[0,.22/.52,.39/.52,1], cells=20;
    for(let i=0;i<cells;i++) {
      const u=i/cells, next=(i+1)/cells;
      const points=[u,(u+next)*.5,next];
      for(let j=1;j<qs.length;j++) {
        const qa=qs[j-1],qb=qs[j];
        for(let p=0;p<=1;p++){
          const left=points[p],right=points[p+1], lift=p?0:.062;
          const a=at(left,qa,lift),b=at(right,qa,.062-lift);
          const c=at(right,qb,.062-lift),d=at(left,qb,lift);
          const o=p?m.tile:m.roll;
          if(dir===side)o.quad(a,b,c,d);
          else o.quad(d,c,b,a);
        }
        const a=at(u,qa,-.135), b=at(next,qa,-.135);
        const c=at(next,qb,-.135),d=at(u,qb,-.135);
        if(dir===side)m.wood.quad(d,c,b,a);
        else m.wood.quad(a,b,c,d);
      }
      m.dark.quad(at(u,1,.057),at(next,1,.057),at(next,1,-.153),at(u,1,-.153));
      if(i<10) m.lit.strut(at(u,1,-.157),at(next,1,-.157),.018);
    }
    const edge=[0,.25,.53,.79,1].map(t=>rear(t,v,.096));
    m.eaves.chain(edge,.127);
    const roll=front(.48,v,.105);
    m.roll.strut(roll,[roll[0]-.102*dir,roll[1]+.236,roll[2]+side*.052],.122,6);
    m.roll.strut([roll[0]-.102*dir,roll[1]+.206,roll[2]+side*.052],
      [roll[0]+dir*.04,roll[1]+.219,roll[2]+side*.06],.096,6);
  }
}

export function roofs(k:Kit) {
  main(k,[backRidge,backTop],[backRun[1],backEave],[backRun[0],backEave],7.21,0,5.12);
  main(k,[-6.02,7.19],[-2.37,5.12],[-8.83,5.37],7.06,2.67,4.84);
  main(k,[19.74,8.31],[14.82,6.21],[24.39,5.39],7.624,3.095,5.048);
  hood(k,1,[-4.58,8.07],[-.42,5.51],[-6.02,7.19],4.04,2.67,1.61);
  hood(k,-1,[16.14,9.37],[12.26,6.98],[19.74,8.31],5.09,3.095,1.62);
  // Lower, shallow connector between the two roof systems.
  for(const dir of sides) slope(k,{ridge:-9.68,peak:5.766,end:-9.68+dir*.91,eave:5.38,left:-6.97,right:6.97});
}
