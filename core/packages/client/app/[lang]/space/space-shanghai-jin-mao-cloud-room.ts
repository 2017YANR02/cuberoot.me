import type { Face, Plan } from './space-shanghai-block';
import gallery from './space-shanghai-jinmao-gallery.json';
import { arc, at, bay, finish, glazed, height, outline, tau, tier, wing, type Cloud }
  from './space-shanghai-jin-mao-cloud-kit';

// The aluminium pairs, aprons and three outer rails remain in the host.
// Preserve the sloping returns, even when the lounge interior is unloaded.
export function windows(k: Cloud) {
  const { m, wire, beam } = k;
  for (let i=0;i<tier.base.length;i++) {
    const {point:sill,cells} = bay(i,-finish), top=bay(i,height).point;
    const head=bay(i,5.638).point, foot=bay(i,.182).point;
    if (!glazed.includes(i%14)) {
      wire(i%14===2 ? m.alloy : m.gunmetal).quad(sill(cells,.021),top(cells,.021),top(0,.021),sill(0,.021));
      continue;
    }
    wire(m.glass).quad(sill(0),top(0),top(cells),sill(cells),0,0,cells,height+finish);
    wire(m.gunmetal).quad(head(cells,.061),top(cells,.061),top(0,.061),head(0,.061));
    wire(m.alloy).quad(sill(cells,.118),foot(cells,.118),foot(0,.118),sill(0,.118));
    beam(m.gunmetal,foot(0,.098),foot(cells,.098),.19,4,.069);
    beam(m.chrome,foot(0,.194),foot(cells,.194),.024,4,.061);
    for (let j=0; j<=cells; j++) {
      const w = j === 0 || j === cells ? .117 : .062;
      beam(m.gunmetal,sill(j,.041),head(j,.041),w,4,w);
      beam(m.alloy,foot(j,.092),head(j,.092),.036,4,.053);
    }
    for (const h of [2.904,5.574]) {
      const p=bay(i,h).point;
      beam(m.alloy,p(0,.066),p(cells,.066),.111,4,.073);
      beam(m.chrome,p(0,.124),p(cells,.124),.029,4,.044);
    }
  }
}

function drum(k: Cloud) {
  const { m, slab, ring, beam, wire, spot } = k;
  // Only the gap between the old core and the setback needs structural
  // infill. Neither storey extends into the gallery or cuts the existing cap.
  const core=gallery.cap.xz as Plan;
  slab(m.gunmetal,arc(13.32,48),-.025,.114,core);
  slab(m.wood,outline(0,.9951),0,.032,core);
  ring(m.trim,13.394,.001,.042,.007);
  ring(m.gunmetal,13.52,.001,.166,.009);
  ring(m.trim,15.98,.002,.035,.007);
  ring(m.trim,16.099,.002,.021,.007);
  const p=(i:number,h:number,r:number)=>{
    return wing(i/14,r)(0,h);
  };
  for(let i=0;i<56;i++) {
    for(const [lo,hi,r,mat] of [
      [.001,.221,12.716,m.stone],
      [.221,2.846,12.654,i%7===3 ? m.alloy : m.wood],
      [2.846,4.766,12.562,m.gunmetal],
    ] as const) {
      wire(mat).quad(p(i,lo,r),p(i,hi,r),p(i+1,hi,r),p(i+1,lo,r),i*1.415,lo,(i+1)*1.415,hi);
    }
    beam(m.trim,p(i,.201,12.664),p(i,2.884,12.664),.041,4,.063);
    if(i%7===3) {
      for(const off of [.121,.217,.783,.879])
        beam(m.chrome,p(i+off,.214,12.663),p(i+off,2.84,12.663),.039,6);
    }
    if(i%2===0) spot(wing((i+.5)/14),0,14.531,4.414,.088);
  }
  ring(m.chrome,12.691,.223,.121,.027);
  ring(m.gunmetal,12.721,2.817,.193,.111);
  ring(m.amber,12.743,2.887,.151,.042);
  ring(m.wood,12.64,3.93,.221,2.039);
  ring(m.trim,12.773,3.569,.069,.049);
  ring(m.chrome,12.722,4.379,.167,.132);
  // A stepped cove at the back gradually opens to the double-height bays.
  slab(m.wood,arc(15.142),4.561,.147,arc(12.54));
  ring(m.chrome,15.118,4.534,.123,.23);
  ring(m.amber,15.177,4.661,.105,.048);
  slab(m.gunmetal,arc(16.08),5.191,.158,arc(12.54));
  ring(m.wood,15.084,4.808,.137,.524);
  ring(m.trim,16.068,5.048,.107,.086);
  ring(m.felt,15.973,5.574,.106,.927);
  ring(m.amber,16.055,5.782,.213,.056);
  slab(m.felt,outline(5.763),5.982,.107,arc(15.831));
  // The upper floor's underside covers the perimeter. A narrow closure
  // over the core gap prevents the ceiling plenum from leaking daylight.
  slab(m.gunmetal,arc(13.308,48),6.191,.089,core);
}

function frame(k: Cloud, f: Face) {
  const { m, beam, turn, spot, box } = k;
  for (const s of [-1,1]) {
    const x=6.694*s, z=20.618;
    turn(m.stone,f,x,z,[[0,.481],[.206,.481],[.257,.44]],12);
    turn(m.chrome,f,x,z,[[.249,.417],[.317,.42],[.414,.305],[5.446,.305],[5.51,.447],[5.864,.447]],14);
    for(const h of [.419,1.16,4.797,5.412]) {
      turn(m.trim,f,x,z,[[h,.325],[h+.034,.325]],12,0);
    }
    for (const dir of [-1,1]) {
      const a=f(x,.365,z+.121*dir), b=f(x,5.846,z+4.266*dir);
      beam(m.alloy,a,b,.528,4,.462);
      beam(m.chrome,f(x-s*.275,.399,z+.156*dir),f(x-s*.275,5.84,z+4.261*dir),.038,4,.456);
      // Convex polished returns tie each diagonal into the upright.
      const q=Array.from({length:9},(_,j)=>{
        const a=j*tau/32;
        return f(x-s*.112,1.615-.517*Math.cos(a),z+dir*(.281+.604*Math.sin(a)));
      });
      k.wire(m.chrome).chain(q,.191,8);
      const y=5.598, v=z+4.107*dir;
      box(m.gunmetal,f,[x,y,v],[.838,.447,.826]);
      for (const h of [-.128,.128])
        beam(m.chrome,f(x-s*.434,y+h,v-.283),f(x-s*.434,y+h,v+.283),.038,6);
    }
    box(m.wood,f,[x,5.632,20.511],[.689,.46,9.829]);
    beam(m.amber,f(x-s*.365,5.494,16.171),f(x-s*.365,5.494,25.025),.044,4,.063);
    // A shallow vaulted field joins the two steel trusses. Only the thin
    // underside is modelled, running above the sightline to the city.
    for(let j=0;j<6;j++) {
      const v=16.075+j*1.633;
      const a=(t:number,d:number)=>f(s*t,5.817-.385*(t/6.447)**2,v+d);
      for(let n=0;n<4;n++) {
        const l=6.447*n/4, r=6.447*(n+1)/4;
        const p=a(l,.039), q=a(r,.039), u=a(r,1.625), w=a(l,1.625);
        if (s>0) k.wire(m.gunmetal).quad(p,q,u,w);
        else k.wire(m.gunmetal).quad(w,u,q,p);
        beam(m.alloy,a(l,0),a(r,0),.056,4,.082);
      }
      if (j%2===0) {
        spot(f,s*3.106,v+.771,5.729,.121);
        spot(f,s*5.897,v+.771,5.493,.091);
      }
    }
  }
  beam(m.chrome,f(0,5.782,16.078),f(0,5.782,25.889),.092,4,.098);
  beam(m.amber,f(0,5.721,16.197),f(0,5.721,25.639),.054,4,.027);
}

function reveals(k: Cloud) {
  const {m, beam} = k;
  for (let i=0;i<tier.base.length;i++) {
    if (!glazed.includes(i%14)) continue;
    const {point:p,cells}=bay(i,5.507);
    beam(m.gunmetal,p(.055,.221),p(cells-.055,.221),.396,4,.439);
    beam(m.trim,p(.068,.418),p(cells-.068,.418),.056,4,.173);
    beam(m.amber,p(.104,.262),p(cells-.104,.262),.094,4,.467);
    // The short return panels carry the anti-glare diagonals, leaving
    // the broad low-level view panels and the upper bar outlook open.
    if (i%14===5 || i%14===13) {
      const lo=bay(i,2.962).point, hi=bay(i,5.361).point;
      for (const [a,b] of [[0,3],[3,7]]) {
        beam(m.chrome,lo(a,.146),hi(b,.146),.046,8);
        beam(m.alloy,lo(b,.205),hi(a,.205),.047,8);
      }
    }
  }
}

function lifts(k: Cloud) {
  const { m, box, label, spot, turn, beam } = k;
  const f=wing(2.5,13.115);
  box(m.wood,f,[0,1.695,0],[6.47,3.39,.469]);
  box(m.stone,f,[0,.101,.192],[6.54,.201,.389]);
  for(const s of [-1,1]) {
    const a=1.385*s;
    box(m.gunmetal,f,[a,1.235,.274],[2.272,2.47,.313]);
    box(m.stone,f,[a,.03,.537],[1.846,.06,.588]);
    box(m.chrome,f,[a,.057,.678],[1.816,.018,.128]);
    for (const n of [-1,1]) {
      const x=a+n*.411;
      box(m.alloy,f,[x,1.225,.436],[.816,2.35,.052]);
      box(m.trim,f,[x,1.184,.468],[.074,2.181,.02]);
      box(m.chrome,f,[a+n*.881,1.229,.463],[.092,2.46,.321]);
      box(m.chrome,f,[a+n*1.063,1.221,.479],[.079,2.443,.161]);
    }
    box(m.chrome,f,[a,2.449,.468],[1.833,.072,.316]);
    box(m.stone,f,[a,2.614,.284],[.481,.205,.184]);
    label(f,'87',[a,2.618,.383],.239,.122,m.amber);
    const x=a+s*1.313;
    box(m.chrome,f,[x,1.143,.244],[.173,.392,.06]);
    beam(m.light,f(x,1.147,.267),f(x,1.147,.296),.063,10);
    turn(m.light,f,x,.298,[[1.106,.018],[1.171,.018]],8);
    spot(f,a,.788,2.837);
  }
  box(m.gunmetal,f,[0,2.914,.484],[6.661,.163,1.217]);
  box(m.amber,f,[0,2.956,1.11],[6.551,.038,.027]);
  box(m.gunmetal,f,[0,3.209,.535],[6.678,.536,1.121]);
  box(m.trim,f,[0,3.489,.534],[6.744,.042,1.167]);
  label(f,'CLOUD 9',[0,3.213,1.112],2.386,.266,m.light);
  const podium=at(f,-3.516,3.737,.31);
  turn(m.stone,podium,0,0,[[0,.702,.395],[.117,.688,.387]],16);
  turn(m.wood,podium,0,0,[[.101,.641,.367],[.297,.572,.327],[.897,.684,.417]],16);
  turn(m.trim,podium,0,0,[[.89,.726,.44],[.925,.726,.44]],16,0);
  turn(m.stone,podium,0,0,[[.92,.769,.464],[.983,.769,.464]],16);
  box(m.cloth,podium,[.167,.994,.093],[.276,.019,.186]);
  box(m.gunmetal,podium,[-.239,1.102,-.042],[.409,.235,.044]);
  box(m.chrome,podium,[-.239,.999,-.042],[.296,.028,.192]);
}

export function lounge(k: Cloud) {
  drum(k);
  lifts(k);
  reveals(k);
  for (let i=0;i<4;i++) frame(k,wing(i));
}
