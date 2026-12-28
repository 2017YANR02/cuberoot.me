import { block, localFace, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// CCTN plan and photographs. The existing Tower A model owns both the
// ribbed light well at (-3067,8926) and the west approach. Keep them intact.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://www.archdaily.com/zh/971856/shang-hai-jun-kang-jin-rong-yan-chang-cctn-design
// https://images.adsttc.com/media/images/618d/49e4/f91c/81d2/1a00/00b2/medium_jpg/0%E4%B8%80%E6%A5%BC%E5%B9%B3%E9%9D%A2.jpg?1636649391
// Retain the five open lobby axes. The existing uncut grade precludes
// another basement. Estimate the stone thickness, margins and plant sizes.
const tau = 2*Math.PI;
const well: Point = [-7,-3];
const grade = -.16;
function ring(t: number,r: number,y: number): Vec3 {
  return [well[0]+Math.cos(t)*r,y,well[1]+Math.sin(t)*r];
}
export const bankAJ10: ShanghaiSite = {
  key:'bankAJ10', ways:[], requires:['relation/14895239'],
  build(lots,material) {
    const {g,finish,group} = block('Junkang shared courtyard',[-3060,8929],lots,material);
    const ash = new Members(g,exteriorFinish(finish('Honed grey paving',0xb8b3a5,.025,.79,.07),'court'));
    const trim = new Members(g,exteriorFinish(finish('Pale granite',0xd6d1c3,.04,.73,.075),'terrace'));
    const slate = new Members(g,exteriorFinish(finish('Basalt border',0x737675,.09,.65,.028),'ashlar'));
    const bronze = new Members(g,finish('Seat runners and fittings',0x534f43,.54,.47,.029));
    const seat = new Members(g,exteriorFinish(finish('Bench slats',0xa67a50,.036,.67,.035),'timber'));
    const lamp = new Members(g,finish('Recessed footlights',0xffdeb1,.09,.35,1.82));
    const bed = new Members(g,bedding(finish('Evergreen cushions',0x49753d,.008,.93,.027)));
    const leaves = new Members(g,plantMaterial(finish('Deciduous sprays',0xb7cb92,.006,.87,.023)));
    const rim: Plan = Array.from({length:120},(_,i)=>[34*Math.cos(i*tau/120),34*Math.sin(i*tau/120)]);
    g.extrude({points:rim},-.465,grade+.465,ash.material);
    // A recessed joint takes up chord differences in the five sector cuts.
    for (let i=0;i<rim.length;i++) {
      const [x,z]=rim[i], [u,v]=rim[(i+1)%rim.length];
      slate.quad([x*.998,-.178,z*.998],[u*.998,-.178,v*.998],[u*1.005,-.178,v*1.005],[x*1.005,-.178,z*1.005]);
    }

    // Three concentric stone risers meet the existing top edge at local .30.
    // Interrupt them at the west landing and omit lights beneath the path.
    function section(m: Members,a: number,b: number,r: number,h: number,s: number,k: number) {
      m.quad(ring(a,r,h),ring(b,r,h),ring(b,s,k),ring(a,s,k),a*r,0,b*r,Math.hypot(r-s,h-k));
    }
    const n=112;
    for (let i=0;i<n;i++) {
      const a=tau*i/n,b=tau*(i+1)/n;
      if (i>=39 && i<=52) continue;
      for (let k=0;k<3;k++) {
        const r=12.84+k*.416, h=.278-k*.146;
        section((i+k)%9===2 ? ash : trim,a,b,r,h,r+.416,h);
        section(slate,a,b,r+.416,h,r+.416,h-.147);
        if (k===0 && i%3===1) section(lamp,a+.004,b-.004,r+.428,h-.038,r+.428,h-.082);
      }
      section(slate,a,b,14.15,-.14,14.39,-.14);
      section(trim,a,b,14.43,-.144,14.52,-.144);
      section(slate,a,b,16.45,-.14,16.54,-.14);
      if (i%4===0) section(slate,a,a+.004,14.55,-.142,16.42,-.142);
    }

    // Return both ends into the landing and keep a dark reveal at the
    // edge of each lobby approach where it meets the lighter courtyard.
    for (const i of [39,53]) {
      const a=tau*i/n;
      for (let k=0;k<3;k++) {
        const r=12.84+k*.416, h=.278-k*.146;
        const p=ring(a,r,grade), q=ring(a,r,h), u=ring(a,r+.416,h), v=ring(a,r+.416,grade);
        if (i===39) slate.quad(p,v,u,q);
        else slate.quad(p,q,u,v);
      }
    }
    for(const [a,reach] of [[-2.14,20.1],[-1.21,23.21],[.135,28.37],[1.2,26.57]]) {
      for (const side of [-1,1]) {
        const trimLine = (r:number,t:number,h=-.139) => ring(a+(side*2.33+t)/r,r,h);
        slate.quad(trimLine(16.62,-.044),trimLine(16.62,.044),trimLine(reach,.044),trimLine(reach,-.044));
        for(let d=17.35;d<reach-.55;d+=2.43) {
          lamp.quad(trimLine(d,-.037,-.129),trimLine(d,.037,-.129),trimLine(d+.43,.037,-.129),trimLine(d+.43,-.037,-.129));
        }
      }
    }
    // The plan shows narrow planted aprons at the *sides* of each entry.
    // Turn the curved seat and the downlight toward the walking surface.
    function island(x: number,z: number,angle: number,w: number,d: number,h: number) {
      const f=localFace(x,z,angle);
      const oval=(i:number,scale:number,y:number) => f(w*scale*Math.cos(tau*i/16),y,d*scale*Math.sin(tau*i/16));
      for (let i=0;i<16;i++) {
        const j=i+1;
        slate.quad(oval(i,1,-.25),oval(i,1,.18),oval(j,1,.18),oval(j,1,-.25));
        trim.quad(oval(i,.87,.18),oval(j,.87,.18),oval(j,1,.18),oval(i,1,.18));
        bed.triangle(f(0,.42,0),oval(j,.89,.18),oval(i,.89,.18));
        if (i>0 && i<7) {
          for(let k=0;k<3;k++) {
            const r=1.025+.085*k;
            seat.quad(oval(i,r,.315),oval(j,r,.315),oval(j,r+.072,.315),oval(i,r+.072,.315));
            seat.quad(oval(i,r+.072,.26),oval(i,r+.072,.315),oval(j,r+.072,.315),oval(j,r+.072,.26));
          }
          if(i%2) bronze.strut(oval(i,1.12,-.174),oval(i,1.12,.28),.11);
          lamp.strut(oval(i,1.014,.044),oval(j,1.014,.044),.046);
        }
      }
      for(let k=0;k<13;k++) {
        const a=tau*k/13, dx=Math.cos(a)*w*.59, dz=Math.sin(a)*d*.54;
        const top=f(dx,.56+.111*Math.sin(k*2.7),dz);
        const tip=(i:number) => f(dx+.49*Math.cos(i*tau/5),.29,dz+.39*Math.sin(i*tau/5));
        for(let j=0;j<5;j++) {
          bed.triangle(top,tip(j+1),tip(j));
          bed.triangle(tip(j),tip(j+1),f(dx,.13,dz));
        }
      }
      tree(g,f(0,.14,0),h,w*.73,bronze.material,leaves.material);
    }
    island(-20.1,-18.9,-.92,3.21,1.54,6.13);
    island(-11.9,-21.4,-.34,2.73,1.29,5.26);
    island(9.9,-20.6,.53,3.82,1.46,6.89);
    island(18.1,9.4,1.87,3.46,1.64,6.25);
    island(-13.2,18.4,3.56,3.07,1.46,5.58);

    for (const a of [-1.86,-1.28,-.34,.14,.82,1.49,1.97,2.22]) {
      const p=(r:number,h:number)=>ring(a,r,h);
      bronze.strut(p(17.56,-.21),p(17.56,.42),.122,6);
      lamp.strut(p(17.56,.42),p(17.56,.565),.132,6);
      bronze.strut(p(17.56,.564),p(17.56,.611),.156,6);
    }
    for (const m of [ash,trim,slate,bronze,seat,lamp,bed]) m.flush();
    return group();
  },
};
