import { localFace, type Plan } from './space-shanghai-block';
import { branch, choir, crossing, indexes, nave, pi, rise, signs, spring, transom, type Workshop } from './space-shanghai-bund-francis-kit';

function chandelier(k:Workshop,x:number,z:number,y:number,top:number,scale:number,twoTiers:boolean) {
  const { m,shaft,panel }=k;
  const height=(u:number)=>y+scale*u;
  m.iron.strut([x,height(.562),z],[x,top+.052,z],.023);
  // Each lamp has a lower drop, bronze bowl, stem and pierced cup.
  const stem:Plan=[[0,0],[.123,.115],[.174,.233],[.107,.336],[.066,.358],
    [.063,.568],[.204,.667],[.185,.73],[.055,.812],[.042,twoTiers?1.276:.923]];
  shaft(m.bronze,x,z,stem.map(([r,u])=>[r*scale,height(u)]),twoTiers?7:5);
  if(twoTiers) shaft(m.gold,x,z,[[.125*scale,height(1.143)],[.176*scale,height(1.204)],[.096*scale,height(1.26)]],7);
  const tier=(n:number,r:number,h:number,start:number) => {
    const length=r*scale;
    for (const i of indexes(n)) {
      const a=2*pi*i/n+start;
      const f=localFace(x,z,a);
      const [u,,v]=f(length,y);
      // Curved sheet-metal arms and open tulip-shaped opal shades.
      const path:Plan=[[.07,-.126],[.27,-.177],[.63,-.153],[.89,-.046],[.943,.043],[1.049,.043],
        [1.036,-.083],[.709,-.199],[.4,-.233],[.064,-.204]];
      panel(m.bronze,f,path.map(([r,t])=>[r*length,height(h+t)]),0,0);
      shaft(m.bronze,u,v,[[.064*scale,height(h-.037)],[.112*scale,height(h+.081)]],5);
      shaft(m.lamp,u,v,[[.066*scale,height(h+.063)],[.076*scale,height(h+.198)],
        [.135*scale,height(h+.327)],[0,height(h+.337)]],5);
    }
  };
  tier(twoTiers?6:4,.576,.741,pi/8);
  if(twoTiers) tier(4,.301,1.232,pi/4);
}

export function lighting(k:Workshop) {
  // Ceilings are lath-and-plaster vaults hung below the roof trusses.
  // Every drop is calculated from the intrados, not the ridge height.
  for (const s of signs) {
    const x=s*3.18;
    for(const z of [-14.54,crossing,5.455,13.005]) {
      const radius=Math.min(Math.abs(x/nave),Math.abs((z-crossing)/branch));
      const top=spring+rise*Math.sqrt(1-radius*radius);
      chandelier(k,x,z,5.67,top,1,true);
    }
    for(const z of [-14.54,5.455,13.005]) chandelier(k,s*9.964,z,4.574,transom+2.616,.74,false);
    chandelier(k,s*9.965,crossing,6.061,spring+rise,.747,false);
  }
  chandelier(k,0,20.745,3.495,choir-.376,.754,true);
  chandelier(k,0,21.526,8.759,spring+rise,.88,true);
}
