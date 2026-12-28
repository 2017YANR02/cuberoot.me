import type * as THREE from 'three';
import { block, front, sides, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { member } from './space-shanghai-walkway';

// Two existing rows behind the East Basin. OSM contributors, huangpu.json.
// Keep each surveyed perimeter and the map's fallback roof elevation. The
// four levels, casements, air conditioners and colours are interpretations.
// Do not place corners or windows on the narrow party walls between units.
const residential = [1371845598,1371845601,1371845602,1371845603,1371845604,
  1371845605,1371845606,1371845607,1371845608];
export const huishanCourt: ShanghaiSite = {
  key:'huishanCourt', ways:residential,
  build(lots,material){
    const {g,finish,group,outline}=block('Huishan residential lanes',[850,-30],lots,material);
    const masonry=[finish('render',0xb9af9a,.053,.84,.102),finish('warm brick',0x9a745c,.035,.79,.123)];
    const sills=finish('precast sills',0xd0c5b2,.052,.684,.112);
    const shadow=finish('slate',0x46484a,.24,.654,.051);
    const frames=finish('bronzed frames',0x564d43,.47,.44,.05);
    const panes=[finish('evening reflections',0x32495b,.58,.22,.108),finish('cream curtains',0xf7c582,.12,.41,.93),
      finish('kitchen lights',0xe5ece7,.127,.358,.62),finish('shaded rooms',0x99744f,.13,.39,.41)];
    for(const id of residential){
      const lot=lots.get('way/'+id)!;
      const ring=outline(id),h=lot.height!;
      if(lot.minHeight!==0||h!==12||ring.length!==4)throw Error('Check Huishan row house '+id);
      const centre:Point=[0,0];
      ring.forEach(p=>{centre[0]+=p[0]/4;centre[1]+=p[1]/4;});
      g.extrude({points:ring},0,h-.33,masonry[id%2]);
      g.extrude({points:ring},h-.33,.183,shadow);
      sides(ring,(a,b,i,w)=>{
        const f=front(a,b);
        const box=(u:number,y:number,d:number,width:number,height:number,thickness:number,m:THREE.Material)=>
          member(g,m,f(u-width/2,y,d),f(u+width/2,y,d),thickness,height);
        box(0,h-.073,-.102,w,.146,.228,sills);
        if(w<17)return;
        const num=Math.floor(w/3.11),pitch=(w-1.2)/num;
        for(let level=0;level<4;level++){
          const y=level*2.91+1.55;
          box(0,y+1.18,.047,w-.068,.099,.147,sills);
          for(let j=0;j<num;j++){
            const u=(j+.5-num/2)*pitch;
            const seed=(id%997*173+i*67+level*131+j*19)%151;
            const m=panes[seed<81?0:seed<111?1:seed<125?2:3];
            const width=j%3===1?1.54:2.04,door=level===0&&j===1;
            const h0=door?2.41:1.58, mid=door?1.21:y;
            box(u,mid,.035,width+.19,h0+.116,.089,frames);
            box(u,mid,.091,width,h0,.044,m);
            box(u+.18,mid,.13,.068,h0,.062,frames);
            box(u,mid+.44,.13,width,.073,.061,frames);
            if(door){
              box(u,2.636,.364,width+.62,.14,.821,sills);
              box(u+.32,1.16,.201,.051,.71,.16,shadow);
            }else{
              box(u,mid-h0/2-.061,.148,width+.24,.119,.32,sills);
              if(seed%4===0){
                box(u-.49,mid-.35,.134,.89,.884,.04,masonry[0]);
                for(let slat=0;slat<4;slat++)box(u-.49,mid-.04-.17*slat,.167,.857,.025,.038,frames);
              }
              if(seed%5===0){
                box(u+.47,mid-1.141,.22,.804,.492,.472,sills);
                for(let k=0;k<4;k++)box(u+.47,mid-.993-k*.094,.466,.681,.033,.032,shadow);
              }
            }
          }
        }
      });
      for(const s of [-1,1]){
        const x=centre[0]+2.1*s,z=centre[1]+s*2.71;
        g.box([1.02,.739,.91],[x,h+.21,z],masonry[(id+1)%2]);
        g.box([1.186,.156,1.087],[x,h+.615,z],sills);
      }
    }
    return group();
  },
};
