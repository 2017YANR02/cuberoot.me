import { avenueTree } from './space-shanghai-avenue';
import { between, length, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { along, heading, pavement, sides, type Road, type Streets } from './space-shanghai-pudong-finance-street-kit';

type Species = 'camphor' | 'maple' | 'privet';
const tau=Math.PI*2;
const noise=(seed:number)=>.5+.5*Math.sin(seed*13.774+Math.sin(seed*65.22)*12.734);

function root(k:Streets,centre:Point,y:number,h:number,seed:number) {
  // Low buttresses disappear into the soil inside the grille. Their raised
  // ridges and the adjacent furrows are visible at a pedestrian's eye level.
  const radius=Math.min(.254,h*.022);
  const ring=(i:number,d:number,v:number)=>k.p(along(centre,i*tau/8+seed,d*radius),y+v);
  for(let i=0;i<8;i++) {
    const w=1.12+.42*(i%2)+.09*noise(seed+i);
    const next=1.12+.42*((i+1)%2)+.09*noise(seed+(i+1)%8);
    k.m.bark.quad(ring(i,w,-.037),ring(i+1,next,-.037),ring(i+1,.892,.52),ring(i,.892,.52));
  }
}

export function tree(k:Streets,centre:Point,grade:number,r:number,angle:number,species:Species='camphor',youth=false) {
  const [x,z]=centre;
  const seed=Math.round(x*131+z*59),f=noise(seed*.37);
  const crown=r*(1.422+.286*f),trunk=(youth?2.852:3.547)+.584*noise(seed+37);
  const [u,,v]=k.p(centre,grade);
  const kind=species==='camphor'?6:species==='maple'?0:1;
  avenueTree(k.g,[u,grade,v,trunk,crown,r,.837*r,angle,kind,seed],k.m.bark.material,k.m[species].material);
  root(k,centre,grade,trunk+crown,seed*.084);
  // The lower forks have a shorter reach than the clear crown. Stagger
  // their attachment heights and split the shoots before the distal fan.
  if(!youth)for(let j=0;j<3;j++){
    const a=angle+seed*.153+j*tau/3+.582*noise(seed+j);
    const start=k.p(centre,grade+trunk-.79+j*.317);
    const elbow=along(centre,a,r*(.225+.189*noise(seed-j)));
    const h=grade+trunk+crown*(.009+j*.047+.069*noise(seed*1.727+j));
    k.m.bark.strut(start,k.p(elbow,h),.11-j*.013,4);
    for(const d of sides) {
      const az=a+(.349+.465*noise(seed+j*2+d))*d;
      const tip=along(elbow,az,r*(.181+.139*noise(seed+j+d)));
      const H=h+r*(.143+.234*noise(seed*j+d));
      k.m.bark.strut(k.p(elbow,h),k.p(tip,H),.057,3);
      spray(k,k.m[species],tip,H-.067*r,r*.57,r*.436,az-1.571,.32*r,.073*r);
      spray(k,k.m[species],tip,H-.045*r,r*.372,r*.324,az-d*.697,.218*r,.109*r*d);
    }
  }
}

function spray(k:Streets,m:Members,q:Point,y:number,w:number,h:number,a:number,lean:number,roll:number) {
  const u=w*.5;
  // Use the first branch in the packed tree_small_02 atlas, the same cut as
  // the neighbouring park. Keep metre-independent UVs on every folded fan.
  m.quad(k.p(along(q,a,-u),y),k.p(along(q,a,-u,lean),y+h-roll),
    k.p(along(q,a,u,lean),y+h+roll),k.p(along(q,a,u),y),.002,.995,.445,.005);
}

function flower(k:Streets,point:Point,y:number,r:number,angle:number,gold:boolean) {
  const b=gold?k.m.gold:k.m.bloom;
  const c=k.p(point,y-r*.51);
  k.m.shrub.triangle(k.p(along(point,angle,-.011),y-r*3.54),
    k.p(along(point,angle,.011),y-r*3.54),c);
  const tip=(a:number):Vec3=>k.p(along(point,a,r),y+r*.345*Math.cos(a*2.112));
  for(let i=0;i<5;i++) {
    const a=angle+i*tau/5;
    b.triangle(c,tip(a-.639),tip(a+.638));
  }
}

// The bank side of Dongcheng and both sides of the ring use low hedges.
// A wavy ridge carries individual leaves and blossoms. There is no box-shaped
// green cap, and open ends expose the planting soil rather than a hollow shell.
export function hedge(k:Streets,a:Point,b:Point,y:number,w:number,h:number,flowers=false,close=false) {
  const l=length(a,b),yaw=heading(a,b);
  const n=Math.max(2,Math.round(l/(close?.315:.646)));
  const seed=a[0]+.417*a[1];
  const {m,p}=k;
  let last:Vec3[]=[];
  for(let i=0;i<=n;i++){
    const t=i/n,c=between(a,b,t),u=noise(seed+i);
    const r=w*(i===0||i===n?.26:.358+.061*u);
    const H=h*(i===0||i===n?.341:.571+.165*u);
    const ridge=[p(along(c,yaw,0,-r),y-.019),p(along(c,yaw,0,-r*.742),y+H*.66),
      p(along(c,yaw,0,r*.31*Math.sin(seed+i)),y+H),p(along(c,yaw,0,r*.747),y+H*.746),
      p(along(c,yaw,0,r),y-.019)];
    if(i)for(let j=0;j<4;j++)m.shrub.quad(last[j],last[j+1],ridge[j+1],ridge[j]);
    if(i===0)for(let j=1;j<4;j++)m.shrub.triangle(ridge[0],ridge[j+1],ridge[j]);
    if(i===n)for(let j=1;j<4;j++)m.shrub.triangle(ridge[0],ridge[j],ridge[j+1]);
    last=ridge;
    if(i===n)break;
    const base=between(a,b,(i+.5)/n),s=seed+i*2.397;
    const rows=w>2.95?5:w>1.28?4:2;
    for(let j=0;j<rows;j++){
      const d=(j+.5)/rows-.5,sgn=d>0?1:-1;
      const phase=noise(s*1.57+j),angle=yaw+sgn*(phase-.5)*.68;
      const q=along(base,yaw,(phase-.5)*l/n*.273,d*w*.887);
      const leaf=(i+j)%5===1?m.maple:phase>.4?m.camphor:m.privet;
      const width=l/n*(1.412+phase*.337),lateral=Math.min(.737,.428*w/rows);
      // Fold each adjacent pair in opposite directions, keeping the
      // near-side sprays rooted inside their granite frame.
      spray(k,leaf,q,y+h*.069,width,h*(.693+.377*phase),angle,
        sgn*lateral*(.744+.263*u),.151*h*Math.sin(i+j));
      spray(k,leaf,q,y+h*.219,width*.895,h*(.616+.307*u),angle+.86,
        -sgn*lateral*(.621+.631*phase),-.096*h);
    }
    if(flowers)for(let j=0;j<(close?3:2);j++){
      const q=along(base,yaw,l/n*(noise(s+j)-.5),w*(noise(s+j*.513)-.5)*.632);
      flower(k,q,y+h*(.883+.119*noise(i+j*11)),.063+u*.042,s+j*2.056,Math.floor(i/6)%4===3);
    }
  }
}

// Bed extents are offsets from the same centreline as the kerbs. Keeping
// successive sides mitered avoids daylight gaps under low, oblique views.
export function bed(k:Streets,r:Road,a:number,b:number,d:number,w:number,h=.604,blooms=false,y=.191) {
  const pts=r.split(a,b),outline=(width:number,shrink:number)=>{
    const stations=[a+shrink,...pts.slice(1,-1).filter(s=>s>a+shrink+.02&&s<b-shrink-.02),b-shrink];
    return [...stations.map(s=>r.at(s,d-width/2)),...stations.slice().reverse().map(s=>r.at(s,d+width/2))];
  };
  k.slab(k.m.seam,outline(w,0),-.371,y-.062);
  k.slab(k.m.kerb,outline(w+.022,.014),y-.071,y);
  k.slab(k.m.soil,outline(w-.216,.117),y-.069,y+.008);
  if(h<.1)return;
  const mids=[a+.284,...pts.slice(1,-1).filter(s=>s>a+.629&&s<b-.629),b-.284];
  for(let i=1;i<mids.length;i++)hedge(k,r.at(mids[i-1],d),r.at(mids[i],d),y+.016,w-.162,h,blooms);
}

export function grate(k:Streets,point:Point,a:number,y=pavement,size=1.214) {
  // Four separate steel panels leave the flared trunk unobstructed.
  const {m,box}=k;
  box(m.soil,point,a,(y-.345)*.5,size+.026,y+.365,size+.026);
  for(let j=0;j<4;j++){
    const t=a+j*Math.PI*.5;
    const q=along(point,t,0,size*.472);
    k.flat(m.frame,along(q,t,-size*.452),along(q,t,size*.454),.079,y+.023);
    for(let i=0;i<7;i++){
      const u=(i-3)*size*.121;
      const d=Math.max(.057,Math.sqrt(Math.max(0,(size*.264)**2-u*u)));
      k.flat(m.dark,along(point,t,u,Math.max(Math.abs(u)+.024,d)),along(point,t,u,size*.455),.074,y+.019);
    }
  }
}

export function avenue(k:Streets,r:Road,d:number,stations:number[],radius:number,species:Species='camphor',y=pavement) {
  for(const s of stations){
    const point=r.at(s,d),a=r.angle(s);
    grate(k,point,a,y,Math.min(1.217,Math.max(.97,radius*.322)));
    tree(k,point,y+.021,radius*(.923+.138*noise(s+point[0])),a,species,radius<3.031);
  }
}

export function grove(k:Streets,r:Road,d:number,stations:number[],radius:number,y=.207) {
  for(const s of stations)tree(k,r.at(s,d),y,radius*(.899+.185*noise(s)),r.angle(s),s%3<1?'maple':'camphor');
}

// Railing-mounted flower boxes, as documented by the city's greening
// service. The rails return to the pavement at each access gap.
export function boxes(k:Streets,r:Road,a:number,b:number,d:number,y:number) {
  const {m,p,box}=k;
  const count=Math.max(1,Math.round((b-a)/2.437));
  for(let i=0;i<=count;i++) {
    const s=a+(b-a)*i/count,q=r.at(s,d);
    const t=r.angle(s);
    box(m.dark,q,t,y+.512,.088,1.046,.094);
    box(m.silver,q,t,y+1.046,.127,.072,.124);
    box(m.frame,q,t,y+.074,.174,.161,.179);
    if(i===count)break;
    const end=r.at(s+(b-a)/count,d),c=between(q,end,.5);
    const l=length(q,end),angle=heading(q,end);
    for(const h of [.199,.747,.986])m.frame.strut(p(q,y+h),p(end,y+h),.054,5);
    for(let j=1;j<8;j++){
      const f=between(q,end,j/8);
      m.dark.strut(p(f,y+.208),p(f,y+.746),.029);
    }
    const centre=along(c,angle,0,-.132);
    box(m.dark,centre,angle,y+.842,l-.265,.281,.318);
    box(m.frame,centre,angle,y+.977,l-.184,.049,.372);
    box(m.soil,centre,angle,y+1.006,l-.241,.022,.316);
    hedge(k,along(centre,angle,-l*.5+.167),along(centre,angle,l*.5-.167),y+1.02,.441,.274,true,true);
  }
}
