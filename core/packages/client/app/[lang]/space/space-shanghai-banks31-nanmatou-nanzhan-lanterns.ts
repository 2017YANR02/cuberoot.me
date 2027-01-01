import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { rimBin, rimFixtures, rimLights, stoneY } from './space-shanghai-banks31-nanmatou-nanzhan-rim-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const rimLanterns:ShanghaiSite={
  key:rimLights,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(6.3,131.12),'Nanzhan riverfront lanterns');
    const {point,box,plants}=parkEdge(p,nanzhanAxis);
    const floor=stoneY,h=floor+4.103;
    for (const [i,{u,v,pot}] of rimFixtures.entries()) {
      const [x,z]=point(u,v);
      if (!pot) {
        // One slim black mast, a flared base with two rings and a tall,
        // narrow light head. Its two shaded sides face the river and park.
        p.taper('ink',[x,floor-.046,z],[x,floor+.721,z],.286,.125,8);
        p.taper('ink',[x,floor+.719,z],[x,h-.94,z],.127,.088,7);
        box('liner',u,v,floor+.035,.346,.311,.114);
        box('zinc',u,v,floor+.214,.267,.258,.026);
        box('zinc',u,v,h-.95,.156,.173,.067);
        box('ink',u,v,h-.442,.139,.181,.907);
        for (const side of [-1,1]) {
          box('honey',u+side*.07,v,h-.475,.024,.054,.641);
          box('honey',u,v+side*.092,h-.483,.087,.036,.785);
          box('light',u,v+side*.113,h-.467,.048,.014,.698);
          box('ink',u,v+side*.104,h-.361,.141,.039,.035);
        }
        box('ink',u,v,h,.184,.22,.076);
        box('zinc',u,v,h+.049,.149,.184,.029);
      } else {
        // Square, banded, white flower tubs on two exposed feet. The
        // planted top varies without varying the bases' clear envelope.
        for (const end of [-1,1]) box('liner',u+end*.196,v,floor+.137,.056,.334,.291);
        box('ink',u,v,floor+.037,.488,.433,.083);
        box('precast',u,v,floor+.478,.584,.582,.487);
        for (let k=0;k<4;k++) box('chalk',u,v,floor+.307+.126*k,.636,.638,.092);
        box('ink',u,v,floor+.714,.553,.543,.037);
        for (let k=0;k<4;k++) {
          const a=i+k*2.435,d=.133+p.random()*.084;
          const cx=x+d*Math.cos(a),cz=z+d*Math.sin(a);
          plants.tuft(k%2?leaf.privet:leaf.spiraea,cx,floor+.712,cz,.455,
            .312+p.random()*.103,4,.091);
          plants.tuft(k%3?leaf.poppy:leaf.gold,cx,floor+.73,cz,.489,
            .371+p.random()*.196,3,.081);
        }
      }
    }
    // Waste basket node 9406472316. A small lateral shift puts both
    // openings on dry stone, clear of the mapped two-metre footway.
    const [a,b]=rimBin;
    box('ink',a,b,floor+.068,.817,.512,.145);
    for (const side of [-1,1]) {
      const u=a+side*.208;
      box('liner',u,b,floor+.561,.407,.508,.878);
      for (let j=-2;j<=2;j++) box('zinc',u+j*.072,b-.258,floor+.527,.028,.038,.704);
      box('ink',u,b-.032,floor+.978,.299,.422,.082);
      box('zinc',u,b+.046,floor+1.109,.416,.397,.055);
      box('zinc',u,b+.216,floor+1.021,.395,.06,.195);
      box(side===1?'honey':'zinc',u,b-.263,floor+.804,.183,.022,.095);
    }
    plants.flush();
    return p.finish();
  },
};
