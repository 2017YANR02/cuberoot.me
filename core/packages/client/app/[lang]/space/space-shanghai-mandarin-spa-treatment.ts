import type { Vec3 } from './space-state';
import { localFace, roundedPlan } from './space-shanghai-block';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Spa } from './space-shanghai-mandarin-spa-kit';

// Use one continuous perimeter for the rolled top and gathered hem. The
// brocade follows the same folds so the ornaments never float off the bed.
const n = 68;
const outline = roundedPlan(localFace(0,0,0),.506,1.071,11,n);
const layers = [
  [.056,.781],[.619,.782],[.903,.779],[.974,.766],[1,.717],
  [1.004,.632],[1.011,.521],[1.023,.403],[1.032,.281],[1.056,.151],[1.078,.038],
];
function drape(u: number,v: number,relief = 0): Vec3 {
  const j=Math.min(layers.length-2,Math.floor(v)), dv=v-j;
  const a=u*n, p=(Math.floor(a)+n)%n, du=a-Math.floor(a);
  const b=outline[p],c=outline[(p+1)%n], x=b[0]+du*(c[0]-b[0]), z=b[1]+du*(c[1]-b[1]);
  const f=layers[j],g=layers[j+1];
  const gather=Math.max(0,(v-4)/6), roll=Math.sin(2*pi*(19*u+.061*v))+.496*Math.sin(2*pi*(31*u-.047*v));
  const r=f[0]+dv*(g[0]-f[0])+gather*.026*roll+relief;
  return [x*r,f[1]+dv*(g[1]-f[1])+gather**2*.014*roll,z*r];
}

function ritualTray(k: Spa) {
  const { m, box }=k;
  box(m.smoke,0,.011,0,.414,.022,.223,.009);
  for (const s of both) {
    box(m.bronze,0,.027,.108*s,.412,.018,.009);
    box(m.gilt,.201*s,.025,0,.012,.022,.205);
  }
  // Glazed oil burner with a separate shallow cup, plus three botanical dishes.
  k.turn(m.pearl,-.099,.021,0,[[.05,0],[.078,.026],[.079,.085],[.048,.118],
    [.042,.128],[.067,.158],[.063,.162],[.037,.144],[.008,.143]],1,14);
  k.disc(m.gilt,-.099,.169,0,.041,.006);
  for (let i=0;i<3;++i) {
    const x=.034+.053*i,z=.022*Math.sin(i*3.38+1.45);
    box(m.gilt,x,.046,z,.049,.033,.081);
    box([m.motif,m.runner,m.leaf][i],x,.066,z,.039,.017,.06);
  }
}

function couch(k: Spa) {
  const { m, box }=k;
  box(m.smoke,0,.346,0,.744,.692,1.869);
  box(m.cloth,0,.755,0,.123,.051,.201);
  k.patch(m.cloth,n,layers.length-1,(u,v)=>drape(u,v*(layers.length-1)));
  for (let j=0;j<3;++j) {
    for (let i=0;i<19;++i) {
      const a=(i+.373*(j%2))/19;
      const [x,,z]=drape(a,6);
      if (Math.abs(x)>.436 && z<-.24 && z>-.92) continue;
      k.patch(m.motif,12,1,(u,v)=>{
        const t=2*pi*u, r=(.048+.014*v)*(.852+.143*Math.cos(t*6));
        return drape(a+Math.cos(t)*r/6.146,5.63+1.535*j+r*Math.sin(t)*10,.008);
      },true);
    }
  }
  for (let i=0;i<3;++i) for (let j=0;j<5;++j) {
    k.patch(m.motif,12,1,(u,v)=>{
      const t=2*pi*u,r=(.055+.015*v)*(.88+.128*Math.cos(6*t));
      return [(i-1)*.283+.06*(j%2)+r*Math.cos(t),.785,-.234+j*.246+r*Math.sin(t)];
    });
  }
  // A shot-silk runner folds over the visible edge, under the ritual tray.
  const folds=[[.519,.446],[.517,.658],[.508,.747],[.477,.779],[.42,.789],[0,.79]];
  const fold=folds.concat(folds.slice(0,-1).reverse().map(([x,y])=>[-x,y]));
  k.patch(m.runner,fold.length-1,5,(u,v)=>{
    const [x,y]=fold[Math.round(u*(fold.length-1))];
    return [x*(1-.012*Math.cos(v*7)*Math.max(0,.74-y)),y+.0028*Math.cos(v*17),-.83+.462*v];
  });
  k.place(.013,.791,-.596,0,()=>ritualTray(k));
  k.turn(m.linen,0,0,-1.503,[[.17,.006],[.182,.027],[.189,.386],[.179,.416],[.016,.416]],1,18);
  k.disc(m.linen,0,.411,-1.503,.125,.011);
  k.ring(m.runner,0,.026,-1.503,.183,.006,.183,false,18);
}

export function treatment(k: Spa) {
  for (const x of [7.757,9.719]) k.place(x,0,13.243,0,()=>couch(k));
}
