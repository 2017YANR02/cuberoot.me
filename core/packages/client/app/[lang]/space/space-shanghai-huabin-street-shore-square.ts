import { avenuePavement } from './space-shanghai-huabin-street-avenue-road';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { lodgeSquare, lodgeSquareKey } from './space-shanghai-huabin-street-shore-square-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Use the same ground triangles to plant the sloping pockets. The tall
// trees are in the independently streamed strip on the river bank.
function planting(p:Plot) {
  const plants=new Plants(p);
  for(const {finish,face:[a,b,c]} of lodgeSquare){
    if(finish!=='grass')continue;
    const area=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))*.5;
    const count=Math.floor(area/3.77+p.random());
    for(let i=0;i<count;i++){
      const r=Math.sqrt(p.random()),s=p.random();
      const u=.091+.727*(1-r),v=.091+.727*r*s,w=1-u-v;
      const at=(n:number)=>u*a[n]+v*b[n]+w*c[n];
      const x=at(0),y=at(1),z=at(2),shade=p.random();
      if(shade<.19)plants.bush(x,y,z,.69+.453*p.random(),.427+.467*p.random(),shade<.047);
      else plants.tuft(shade<.38?leaf.silver:leaf.blade,x,y,z,.551+p.random()*.416,.21+p.random()*.283);
    }
  }
  plants.flush();
}

function edging(p:Plot) {
  // An internal edge of the turf has an oppositely directed partner.
  // Keep only boundaries between turf and paving for the slim kerb.
  const edges=new Map<string,[Vec3,Vec3,Vec3]>();
  for(const {finish,face} of lodgeSquare)if(finish==='grass')for(let i=0;i<3;i++){
    const a=face[i],b=face[(i+1)%3],c=face[(i+2)%3];
    if(!edges.delete(b.join()+':'+a.join()))edges.set(a.join()+':'+b.join(),[a,b,c]);
  }
  for(const [a,b,c] of edges.values()) {
    const x=b[0]-a[0],z=b[2]-a[2],r=Math.hypot(x,z);
    const lift=(c[1]-a[1])-((c[0]-a[0])*x+(c[2]-a[2])*z)*(b[1]-a[1])/(r*r);
    const normal=(z*(c[0]-a[0])-x*(c[2]-a[2]))/r;
    const depth=Math.min(.092/r,.14),h=lift*r*depth/normal;
    const top=([u,y,v]:Vec3):Vec3=>[u,y+.008,v];
    const side=([u,y,v]:Vec3):Vec3=>[u+depth*z,y+.008+h,v-depth*x];
    p.quad('edge',top(a),top(b),side(b),side(a));
  }
}

export function stationPavement(p:Plot) {
  avenuePavement(p);
  p.surface('grass','turf',0x738848,.014,.957,.01);
  p.surface('plaza','pavers',0xabaeaa,.022,.898,.026);
}

export const huabinLongtengLodgeSquare:ShanghaiSite={
  key:lodgeSquareKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Chunshen Port station square');
    stationPavement(p);
    p.surface('stone','pavers',0xb5ad9d,.017,.87,.028);
    for(const {finish,face} of lodgeSquare)p.tri(finish,...face);
    edging(p);
    planting(p);
    return p.finish();
  },
};
