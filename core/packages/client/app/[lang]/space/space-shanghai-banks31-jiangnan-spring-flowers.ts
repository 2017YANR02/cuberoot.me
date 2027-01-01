import { DoubleSide } from 'three';
import { flowerwallFinish } from './space-bund-flowerwall-finish';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { foliage, sprays } from './space-shanghai-banks31-jiangnan-foliage';
import { signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { springAngle, springOrigin, springRows } from './space-shanghai-banks31-jiangnan-spring-plan';

// Each planting row has a single dominant flower. The lower cover
// supplies the distant colour, with distinct, cupped petals, stems
// and lance-shaped leaves visible at the front of the beds.
// https://www.shanghai.gov.cn/nw17239/20260323/69575193a5964e5bbecbb3907b284faa.html
function bloom(x: number, z: number, h: number, petals: Members, stems: Members, random: () => number) {
  const yaw=random()*Math.PI*2, shift=.057*random()+.018;
  const u=x+Math.cos(yaw)*shift, v=z+Math.sin(yaw)*shift;
  const r=.056+.022*random();
  const at=(a:number,b:number,c:number): Vec3=>[u+b*r*Math.cos(a+yaw),h+c*r,v+b*r*Math.sin(a+yaw)];
  const foot:Vec3=[x,.061,z];
  stems.quad([x-.012,.053,z],[u-.012,h,v],[u+.012,h,v],[x+.012,.053,z]);
  for (const s of signs) {
    const a=s*1.089;
    stems.triangle(foot,at(a,1.936,-.647),at(a-.464,.831,-2.434));
  }
  const base=at(0,0,-.364);
  const throat=(i:number)=>at(i*Math.PI*.4,.918,.348);
  const rim=(i:number)=>at(i*Math.PI*.4,1.053,(i%5)%2 ? 1.818 : 1.369);
  for (let j=0;j<5;j++) {
    petals.triangle(base,throat(j+1),throat(j));
    petals.quad(throat(j),throat(j+1),rim(j+1),rim(j));
  }
}

export const springFlowers: ShanghaiSite = {
  key:'jiangnanSpringFlowers', ways:[], requires:[441870147,793731902],
  build(lots,material) {
    const k=yard('Jiangnan Tulip Garden',springOrigin,lots,material);
    const {build}=k.axes([0,0],[Math.cos(springAngle),Math.sin(springAngle)]);
    const {paint}=k;
    const soil=paint('Compost',0x584234,.047,.981,.037);
    const stems=paint('Tulip stems',0x365937,.027,.841,.083);
    const shoots=paint('Leaves',foliage.sun,.017,.934,foliage.light);
    const shades=[
      paint('Rose',0xe57292,.017,.782,.133),
      paint('Cream',0xeadab8,.031,.716,.145),
      paint('Tangerine',0xe56a35,.022,.763,.134),
      paint('Carmine',0xb73645,.018,.732,.107),
      paint('Lemon',0xdec64f,.036,.791,.138),
      paint('Magenta',0xc54476,.042,.763,.118),
    ];
    const burgundy=paint('Rose underplanting',0xe45081,.02,.867,.026);
    const umber=paint('Orange underplanting',0xed6b3a,.014,.86,.024);
    const tan=paint('Yellow underplanting',0xf0d688,.029,.835,.022);
    for (const m of [burgundy,umber,tan]) {
      flowerwallFinish(m.material,'bloom');
      m.material.side=DoubleSide;
    }
    for (const m of [...shades,stems,soil]) {
      bedding(m.material);
      m.material.side=DoubleSide;
    }
    let seed=419689;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

    for (const [i,row] of springRows.entries()) {
      const {back,front,x,span,width}=row;
      const colour=[1,0,3,4,2,1,5,2,4,0,3,1,5,4,0,2,1,3][i];
      const mass=shades[colour];
      const undertone=[burgundy,tan,umber,burgundy,tan,burgundy][colour];
      k.foundation(soil,x,.056,(front+back)/2,width,span);
      const count=Math.ceil(span/1.96);
      const edge=width/2;
      const slice=(j:number):Vec3[]=>{
        const end=j===0||j===count;
        return [-edge,-2.806,-2.479,-1.381,-.732,0,.732,1.381,2.479,2.806,edge].map((w,n)=>{
          const side=n<2||n>8;
          const u=x+w+(n===0||n===10 ? 0 : .127*(random()-.5));
          const low=side||end;
          const y=(low ? .056 : .148)+random()*(low ? .058 : .173);
          return [u,y,back+span*j/count+(end ? 0 : .438*(random()-.5))];
        });
      };
      let last=slice(0);
      for (let j=1;j<=count;j++) {
        const next=slice(j);
        for (let m=0;m<10;m++) {
          // Reuse the city's resolved flower and leaf detail. One
          // continuous metre grid spans the folds of each planted strip.
          const bed=m===0||m===9 ? stems : undertone;
          const part=(a:Vec3,b:Vec3,c:Vec3)=>bed.triangle(a,b,c,
            a[0],a[2]+84,b[0],b[2]+84,c[0],c[2]+84);
          part(last[m],next[m],next[m+1]);
          part(last[m],next[m+1],last[m+1]);
        }
        last=next;
        const z=back+span*(j-.5)/count;
        // Folded petals break up the broad middle swath. The central
        // point sits inside the soil, so a low eye sees no floating cards.
        for (const n of [-1,0,1]) {
          const u=x+1.861*n+(random()-.5)*.749;
          const v=z+(random()-.5)*.791;
          const yaw=random()*Math.PI*2;
          const point=(i:number,y:number,r:number):Vec3=>[
            u+r*Math.cos(yaw+Math.PI*i/4),y,v+r*Math.sin(yaw+Math.PI*i/4),
          ];
          for (let j=0;j<3;j++) {
            const a=j*8/3;
            const l=point(a-.86,.284,.164),m=point(a,.373+.096*random(),.229);
            const r=point(a+.766,.361,.15),foot:Vec3=[u,.068,v];
            mass.triangle(foot,l,m);
            mass.triangle(foot,m,r);
          }
        }
        for (const s of signs) {
          const u=x+s*2.853;
          sprays(k.g,shoots.material,u,.192,z,1.217,.291,4);
          // Stagger the clumps on opposing edges of every planted bed.
          const bunch=(i+j+s+1)%3===1 ? [-.467,.417] : [.118];
          for (const v of bunch)
            bloom(u+(random()-.5)*.563,z+v+random()*.18,.36+random()*.174,mass,stems,random);
        }
      }
      for (const z of [back+.361,front-.361]) {
        for (let j=-3;j<=3;j++)
          bloom(x+j*.731+.17*random(),z+.228*random(),.399+random()*.162,mass,stems,random);
      }
    }
    return build();
  },
};
