import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { bundBank, bundBays, bundDeckY, bundEastX, bundLampPiers, bundRailX, bundServicePier } from './space-bund-promenade-grade';
import type { PromenadeMesh } from './space-bund-promenade-mesh';
import type { PromenadeMaterials } from './space-bund-promenade-materials';

type Pier = typeof bundLampPiers[number];
const halfWidth = (p: Pier) => p===bundServicePier ? .74 : .72;

export function riverRail(g: PromenadeMesh, m: PromenadeMaterials) {
  // The tapered stone blocks support the lights as well as the rail. Their
  // tops are level even on the approach from the lower park. An access panel
  // is visible on the block opposite the Oriental Pearl (lamp 11030404).
  function pedestal(p: Pier) {
    const half = halfWidth(p), sin = Math.sin(p.angle);
    const at = (u: number,h: number,v: number): Vec3 => {
      const z=p.z+u*sin;
      return [bundEastX(z)-.91+v,p.y-1.2+h,z];
    };
    const front = (l:number,r:number,b:number,t:number,material: Material, v=-.36) =>
      g.quad(material,at(l,b,v),at(r,b,v),at(r,t,v),at(l,t,v));
    const ring = (w:number,h:number,a:number,b:number) =>
      [at(-w,h,a),at(w,h,a),at(w,h,b),at(-w,h,b)];
    const band = (lower:Vec3[], upper:Vec3[], material:Material, from=0) => {
      for (let i=from; i<4; ++i) {
        const j=(i+1)%4;
        g.quad(material,lower[i],lower[j],upper[j],upper[i]);
      }
    };
    const base=ring(half,-.047,-.36,.88), waist=ring(half,.72,-.36,.54);
    const crown=ring(half,1.155,-.36,.341), cap=ring(half+.016,1.172,-.374,.359);
    const top=ring(half+.016,1.2,-.374,.359);
    band(base,waist,m.stone,1);
    band(waist,crown,m.stone,1);
    band(crown,cap,m.dark);
    band(cap,top,m.trim);
    g.quad(m.trim,top[0],top[1],top[2],top[3]);

    const joint = (b:number,t:number) => {
      front(-half,-.004,b,t,m.stone);
      front(-.004,.004,b,t,m.dark);
      front(.004,half,b,t,m.stone);
    };
    if (p!==bundServicePier) {
      joint(-.047,.712);
      front(-half,half,.712,.72,m.dark);
      joint(.72,1.155);
      return;
    }
    front(-half,-.51,-.047,.735,m.stone);
    front(.51,half,-.047,.735,m.stone);
    front(-.51,.51,-.047,.084,m.stone);
    front(-.51,.51,.084,.735,m.joint,-.353);
    joint(.735,1.155);
    for(const side of [-1,1]) {
      const u=side*.254;
      front(u-.248,u+.248,.093,.727,m.stone,-.362);
      for(const h of [.194,.626]) front(side*.48-.016,side*.48+.016,h-.036,h+.036,m.rail,-.369);
    }
    front(.055,.098,.393,.465,m.rail,-.368);
    front(.071,.083,.415,.444,m.joint,-.372);
  }

  // The folded support carries the neck under the round cap. The web
  // rakes 30 degrees inwards and seats on a raised stainless base plate.
  function stanchion(z: number) {
    const x=bundRailX(z), y=bundDeckY(z);
    const slope=(bundRailX(z+.01)-bundRailX(z-.01))/.02;
    const scale=1/Math.hypot(1,slope),span=.031*scale;
    const edge=(t:number) => {
      const at=(d:number,h:number):Vec3=>[x+t*slope-d,y+h,z+t];
      return [at(.39,.212),at(.23,.212),at(.803,1.025),at(.822,1.105),at(.907,1.105),at(.917,1.025)];
    };
    const a=edge(-span), b=edge(span);
    for (let i=1; i<a.length; ++i) {
      const j=(i+1)%a.length;
      g.quad(i===3 ? m.rail : m.strut,a[i],a[j],b[j],b[i]);
    }
    g.quad(m.strut,b[0],b[1],b[2],b[5]);
    g.quad(m.strut,a[5],a[2],a[1],a[0]);
    g.quad(m.rail,b[5],b[2],b[3],b[4]);
    g.quad(m.rail,a[4],a[3],a[2],a[5]);
    const foot=(h:number) => {
      const p=(d:number,t:number):Vec3=>[x+slope*t*scale-d,y+h,z+t*scale];
      return [p(.428,-.081),p(.428,.081),p(.193,.081),p(.193,-.081)];
    };
    const base=foot(.188),top=foot(.218);
    g.quad(m.rail,top[0],top[1],top[2],top[3]);
    for(let i=0;i<4;++i) {
      const j=(i+1)%4;
      g.quad(m.rail,base[i],base[j],top[j],top[i]);
    }
  }

  const bends=[...bundBank,...bundBays].map(p=>p[1]).sort((a,b)=>a-b);
  const reach=(p:Pier)=>halfWidth(p)*Math.sin(p.angle)-.045;
  const rail = (start:Pier|undefined,end:Pier|undefined) => {
    const a=start ? start.z+reach(start) : bundBank[0][1];
    const b=end ? end.z-reach(end) : bundBank[bundBank.length-1][1];
    const nodes=[a,...bends.filter(z=>z>a+.004 && z<b-.004),b];
    const line = (d:number,h:number) => {
      // The north ramp rises across the width of the level capstones.
      // Seat both ends below their tops even on the uphill side.
      const path=nodes.map((z):Vec3=>{
        const pier=z===a?start:z===b?end:undefined;
        const base=pier ? Math.min(bundDeckY(z),pier.y-1.205) : bundDeckY(z);
        return [bundRailX(z)-d,base+h,z];
      });
      // The retained quay turns across the rail at the Memorial. At the
      // south slip it continues straight, so turn the steel into its face.
      if (!start) path.unshift([bundRailX(a)-d+.028,bundDeckY(a)+h,a-.114]);
      if (!end) {
        const x=bundRailX(b),y=bundDeckY(b)+h;
        path.push([x-.776*d,y,b+.144*d],[x-.422*d,y,b+.224*d],[x-.073,y,b+.172]);
      }
      return path;
    };
    g.tube(m.rail,line(.865,1.135),.065,10);
    for (const h of [.296,.428,.56,.692,.824,.956])
      g.tube(m.wire,line(.31+.555*(h-.195)/.94,h),.013,4);
    const near=line(.906,1.069), far=line(.865,1.061);
    const lip=line(.906,1.106), back=line(.865,1.106);
    for (let i=1; i<near.length; ++i) {
      g.quad(m.strut,lip[i-1],near[i-1],near[i],lip[i]);
      g.quad(m.glow,near[i-1],far[i-1],far[i],near[i]);
      g.quad(m.strut,far[i-1],back[i-1],back[i],far[i]);
    }
    if (start && end) {
      for(const t of [.058,.125,.192,.259,.324,.403,.5,.597,.676,.741,.808,.875,.942])
        stanchion(a+(b-a)*t);
    } else {
      if(!end) stanchion(b-.095);
      for (let i=1; i<nodes.length; ++i) {
        const lo=nodes[i-1], hi=nodes[i];
        const n=Math.ceil(Math.hypot(hi-lo,bundRailX(hi)-bundRailX(lo))/1.46);
        for (let k=0; k<n; ++k) stanchion(lo+(k+.5)*(hi-lo)/n);
      }
    }
  };

  bundLampPiers.forEach((p,i) => {
    rail(bundLampPiers[i-1],p);
    pedestal(p);
  });
  rail(bundLampPiers[bundLampPiers.length-1],undefined);
}
