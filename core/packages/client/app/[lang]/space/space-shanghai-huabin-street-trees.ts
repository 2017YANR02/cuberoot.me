import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// Reuse the garden's Xuhui atlas, including the aerial-facing sprays.
// The street rows need taller clear stems over the cycle lanes.
export function streetTrees(plot: Plot) {
  plot.surface('bark-ridge','bark',0x63543d,.01,.9,.012);
  const plants = new Plants(plot);
  function tree([x,y,z]: Vec3, height: number, radius: number, branches: 5 | 6 | 7 = 7, park: boolean | 'quay' | 'bank' = false) {
    const rise=park==='quay'?height*.51:park?height*.426:Math.max(2.3,height*.32);
    const phase = 6.283 * plot.random(), split: Vec3 = [x,y+rise,z];
    const tile = plot.random() < .7 ? leaf.camphor : leaf.plane;
    if(park==='quay'||park==='bank'){
      // Carry the leader above the split into the crown. The longer faces
      // stay visible in distantFacade without an oversized stem at eye level.
      const young=park==='quay',base=young ? .411 : .538;
      plot.taper('bark-ridge',[x,y-.06,z],[x,y+height*.686,z],base,young ? .384 : .466,young ? 3 : 4);
      plot.taper('bark-ridge',[x,y-.064,z],[x,y+.274,z],base+.104,base*.44,7);
    }
    else if (park) plot.taper('bark-ridge',[x,y-.06,z],split,.082*height,.072*height,5);
    else plot.taper('bark-ridge',[x,y-.06,z],split,.035*height,.023*height,7);
    for (let i = 0; i < branches; i++) {
      const crown = i === branches - 1;
      const t = phase + i * 2.4, r = radius * (crown ? .1 : .53 + plot.random()*.227);
      const tip: Vec3 = [x + r*Math.sin(t),y + height*(.527 + i*.27/(branches-1)),z + r*Math.cos(t)];
      plot.taper('bark-ridge',split,tip,.014*height,.004*height,4);
      const normal: Vec3 = [.64*Math.sin(t),crown ? 1 : .51,.64*Math.cos(t)];
      for (let j = 0; j < 4; j++) {
        const w=radius*(1.29+.43*plot.random()),h=height*(.26+.13*plot.random());
        const lean=radius*(j===3 ? 1.12 : .31+plot.random()*.47),roll=(plot.random()-.5)*.45;
        // sparsePlanting keeps the first spray of each four. Cross two
        // retained sprays at the fork to connect the outer crown to the
        // stem even when the finer twigs are below the distant threshold.
        if((park==='quay'||park==='bank')&&i<2&&j===0)
          plants.spray(tile,'tree',x,split[1]-.061*height,z,w,h*1.15,phase+i*Math.PI/2,lean*.51,roll,normal);
        else plants.spray(tile,'tree',tip[0],tip[1]-radius*.32,tip[2],w,h,t+j*1.62,lean,roll,normal);
      }
    }
  }
  return { plants, tree };
}
