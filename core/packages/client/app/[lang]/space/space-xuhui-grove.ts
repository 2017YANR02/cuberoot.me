import type { Plot } from './space-xuhui-plot';
import { Plants, leaf } from './space-xuhui-botany';
import { gardenRooms } from './space-xuhui-garden';
import { troughs } from './space-xuhui-square';
import { offset, ring } from './space-xuhui-kit';
import { mix, plaza, polar } from './space-xuhui-survey';

export function pollards(p:Plot) {
  const plants=new Plants(p);
  const rand=(min:number,max:number)=>mix(min,max,p.random());
  p.paint('duff',0x7c5f41,0,.91);
  p.paint('root-barrier',0x625143,.12,.73);
  for(const [i,[x,z,w,d,n]] of gardenRooms.entries()){
    const y=plaza+.122;
    for(let j=0;j<n;j++){
      const u=x+rand(-.088,.088)*w+(w>d?(j-(n-1)/2)*w*.474:0);
      const v=z+rand(-.093,.093)*d+(w<=d?(j-(n-1)/2)*d*.482:0);
      const r=rand(.764,1.108);
      p.slab('duff',ring(u,v,r,19),y-.045,y+.021);
      p.band('root-barrier',u,v,r+.026,y+.036,.035,.071,24);
      const tall=i%5===0;
      const h=rand(6.576,9.57)+(tall?1.395:0);
      plants.tree(tall?'plane':(i+j)%4===1?'lime':(i+j)%4===3?'camphor':'plane',u,y+.019,v,h,
        h*rand(.225,.326),true,Math.abs(v-48)<17);
      for(let k=0;k<9;k++){
        const [a,b]=polar(u,v,r*rand(.96,1.212),k*2.4);
        plants.tuft(leaf.blade,a,y,b,.43,rand(.13,.26),2);
      }
    }
    if(i%4===0||i===1||i===9) {
      for(let k=0;k<14;k++) {
        const a=x+(k-6.5)*(w-1.04)/13,b=z+(d/2-.57)*(i%3===0?-1:1);
        plants.bush(a,y,b+rand(-.22,.21),rand(.42,.68),rand(.4,.724),i%4===0);
      }
    }
    for(let j=0;j<Math.round(w*d*.43);j++) {
      const a=x+(w-.542)*rand(-.5,.5),b=z+(d-.468)*rand(-.5,.5);
      plants.tuft(leaf.blade,a,y-.021,b,.146,rand(.078,.132),2);
    }
  }
  // Globe-shaped red and cream planters punctuate the square. Sprays
  // overlap at the rim and the centre has an extra upward-facing layer.
  for(const [x,z,a] of troughs){
    for(let i=0;i<12;i++)for(const side of [-1,1]){
      const [u,v]=offset(x,z,a,(i-5.5)*.213,side*.149+rand(-.064,.051));
      const height=rand(.189,.309);
      plants.tuft(leaf.pink,u,plaza+.483,v,.39,height,3,.249);
      if(side===1){
        const [s,t]=offset(x,z,a,(i-5.5)*.213,-.214);
        plants.spray(leaf.pink,'flower',s,plaza+.546,t,.332,.139,a,.413,rand(-.213,.213));
      }
    }
  }
  plants.flush();
}
