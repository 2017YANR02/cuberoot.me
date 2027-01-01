import type { Mesh } from 'three';
import { block } from './space-shanghai-block';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { avenue, avenueAxis, avenueSpans, canalBeds, dawnRedwoods, parkGrade } from './space-shanghai-huabin-botany-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export function avenueSurface(finish:ReturnType<typeof block>['finish']) {
  const asphalt=finish('Redwood walk',0x757677,.024,.926,.043);
  asphalt.userData.spaceShaderKey='xuhui-asphalt-v1';
  return asphalt;
}

export const dawnRedwoodWalk: ShanghaiSite = {
  key:avenue.key, ways:[], requires:[163798693],
  build(lots,material,font) {
    const {g,finish,group}=block('Dawn redwood avenue',avenue.origin,lots,material);
    const p=new Plot(material,font,0,0,'Dawn redwoods'),plants=new Plants(p);
    p.surface('fir','bark',0x574537,.03,.883,.008);
    const asphalt=avenueSurface(finish);
    for(const points of avenue.paving) botanySlab(g,points,parkGrade,asphalt);
    const chain=new Members(g,finish('Black chains',0x273039,.35,.48,.019));

    // A flared base, tall clear bole and two tiers of tapered sprays.
    // Vary the lower branch height along each row to open views into
    // the beds, with the high foliage turning inwards over the path.
    for(const [x,z,h,d] of dawnRedwoods) {
      const start=p.random()*.069+.197;
      const r=(4.82+1.139*p.random())*(z< -89.29 && x<0 ? .77 : 1);
      const a=p.random()*Math.PI;
      const tile=p.random()<.23 ? leaf.plane : leaf.camphor;
      p.taper('fir',[x,-.185,z],[x,1.02,z],d*1.42,d,7);
      p.taper('fir',[x,1.02,z],[x,h*.903,z],d,.127,7);
      for(let j=0;j<5;j++) {
        const t=a+j*Math.PI*.4, u=Math.sin(t), v=-Math.cos(t);
        const y=h*(start+j*.024), edge=r*(.695+p.random()*.219);
        if (j%2===0)
          p.taper('fir',[x,y,z],[x+u*edge*.854,y+h*.074,z+v*edge*.854],.117,.022,4);
        plants.spray(tile,'tree',x+u*edge,y-.391,z+v*edge,r*1.243,h*.331,t,r*.431,.17*p.random());
        plants.spray(tile,'tree',x+u*edge*.79,h*.469,z+v*edge*.79,r*1.106,h*.345,t,r*.464,-.103);
        plants.spray(tile,'tree',x+u*r*.413,h*.672,z+v*r*.413,r*.812,h*.324,t,r*.431,.054);
        plants.spray(tile,'tree',x+u*edge*1.223,y+.726,z+v*edge*1.223,r*1.099,h*.119,t,r*1.153,.09,[0,1,0]);
      }
    }

    // Low chains and spring planting end short of the cross paths.
    for (const side of [-1,1]) for (const [z,end] of avenueSpans) {
      const x=.35+side*3.07, n=Math.ceil((end-z)/4.46), step=(end-z)/n;
      for(let i=0;i<=n;i++) {
        const v=z+i*step;
        chain.strut([x,-.14,v],[x,.673,v],.046);
        if(i===n)break;
        chain.chain([[x,.608,v],[x,.349,v+step*.5],[x,.608,v+step]],.018);
        for (let j=0;j<3;j++) {
          const u=x+side*(.638+p.random()*.197),t=v+step*(j+.51)/3;
          plants.tuft(leaf.blade,u,-.087,t,1.92,.517,3,.174);
          if ((i+j)%3===1) plants.tuft(i%2 ? leaf.pink : leaf.gold,u,-.098,t,1.39,.709,3,.131);
        }
        plants.tuft(leaf.privet,x+side*2.45,-.112,v,3.64,.861,3,.19);
      }
    }
    for (const [side,start,end] of canalBeds) {
      for(let i=0,z=start+1;z<end;z+=1.64,i++) {
        const x=avenueAxis(z)+side*(3.9+.34*p.random());
        plants.tuft(leaf.blade,x,-.087,z,1.83,.525,3,.137);
        if (i%6<2) plants.tuft(i%2 ? leaf.pink : leaf.gold,x+side*.73,-.09,z,1.49,.696,3,.118);
        if (i%2===1) plants.tuft(leaf.privet,x+side*1.49,-.11,z,3.35,.981,4,.215);
      }
    }
    chain.flush();
    plants.flush();
    g.group.add(...p.finish().children);
    const result=group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(avenue.yaw);
    return result;
  },
};
