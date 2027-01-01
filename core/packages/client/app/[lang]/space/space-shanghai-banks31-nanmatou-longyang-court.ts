import {
  longyangAxis, longyangCourtKey, platformApron, platformLots, platformTrees,
} from './space-shanghai-banks31-nanmatou-longyang-plan';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const longyangCourtSite: ShanghaiSite={
  key:longyangCourtKey,ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(longyangAxis)(16,10),'Longyang Road grove');
    const {slab,box,line,lamp,bed,bedEdge,tree,plants}=parkEdge(p,longyangAxis);
    p.surface('bay','asphalt',0x666963,.047,.79,.034);
    for (const [i,ring] of platformLots.entries()) slab(i?'flags':'bay',ring,platformApron);
    // The island has a sheltered boarding edge, a short off-lane bay
    // and an open return towards the opposite stop. Cut the paving
    // diagonally where the branch turns towards Shibo Avenue.
    bed([[15.302,9.346],[33.861,8.863],[37.287,10.835],[19.142,13.45],[15.048,12.782]]);
    bedEdge([[15.634,9.861],[32.896,9.467]],.842);
    for (const v of [8.327,11.838]) box('chalk',8.515,v,-.606,11.572,.118,.021);
    box('chalk',14.422,10.078,-.604,.101,3.593,.022);
    for (let i=0;i<6;i++) box('chalk',39.624+i*1.049,8.503,-.601,.45,3.151,.023);
    for (const [x,v] of [[5.112,12.95],[11.483,13.531],[45.183,11.8],
      [-3.385,10.837],[-3.477,-10.836],[43.778,17.574],[55.192,17.235]]) {
      box('ink',x,v,-.603,.919,.437,.095);
      for (let j=-4;j<=4;j++) box('curb',x+.093*j,v,-.545,.049,.389,.053);
    }

    const groves: Plan[]=[
      // Southwest of the loop the path splits at the foot of the turf
      // roof. Keep its western edge open to the ramp and service road.
      [[-41.193,-14.874],[-34.16,-13.654],[-17.073,-15.063],[-5.047,-17.571],
        [-4.518,-5.843],[-21.395,2.127],[-31.587,-1.81],[-42.417,.681]],
      [[-42.607,3.652],[-32.223,.812],[-26.471,3.348],[-40.38,10.543],[-43.278,11.506]],
      [[-19.537,4.491],[-4.525,-2.527],[-4.084,10.219],[-3.541,15.614],
        [-7.29,14.207],[-18.771,6.887]],
      [[22.028,30.06],[38.628,26.447],[42.417,31.171],[34.745,48.944],[20.81,34.747]],
      [[39.324,48.287],[45.754,32.171],[41.124,23.421],[53.933,19.742],[65.377,23.531],
        [69.926,26.677],[57.426,42.296],[41.646,58.782],[39.463,54.537]],
      // The north grove follows the outer radius of the turning loop.
      // The wedge nearest the overhead road stays low and grassed.
      [[4.414,-18.92],[22.683,-22.147],[40.733,-28.747],[42.231,-18.554],
        [38.536,-5.438],[5.072,-5.768]],
      [[45.927,-32.972],[55.051,-35.317],[74.249,-22.553],[81.683,-16.636],
        [85.374,-10.037],[88.434,-.517],[85.813,7.874],[79.333,18.467],[60.57,9.144],
        [48.739,-1.763],[41.884,-5.71],[45.592,-17.816]],
    ];
    for (const ring of groves) bed(ring);
    for (const edge of [
      [[-40.945,-13.419],[-28.125,-12.571],[-16.115,-14.152],[-6.347,-16.199]],
      [[-18.715,4.978],[-5.404,-1.121]],[[22.826,30.971],[38.224,27.432]],
      [[45.054,23.451],[53.821,20.837],[65.184,24.332]],
      [[6.011,-6.424],[37.849,-6.337]],[[44.537,-5.832],[61.733,8.659],[78.446,17.133]],
      [[78.856,16.928],[85.181,7.181],[87.267,-.318],[84.622,-9.138]],
    ] as Plan[]) bedEdge(edge,1.168,true);

    for (const [u,v,h,r] of platformTrees) tree(u,v,h,r);
    for (const [u,v,a] of [
      [4.215,3.044,-1.373],[36.527,3.916,-1.872],[25.34,13.673,1.573],
      [-43.213,2.446,3.071],[-35.224,-14.838,-1.571],[-4.33,-17.908,-1.206],
      [-3.111,2.27,-.127],[9.948,19.918,-1.446],[38.984,18.613,-1.664],
      [60.839,19.941,-.852],[56.999,44.138,.753],[40.755,61.441,.78],
      [28.639,-4.024,1.48],[63.161,12.719,2.027],[82.321,12.339,.484],
      [88.272,-7.74,-.292],[78.254,-21.174,-1.058],[43.891,-23.27,-2.771],
    ]) lamp(u,v,a,5.741);
    // Set small sections of lighter jointing into the broad pavement
    // at the park entrance, away from the rounded curb at the bay.
    for (let i=0;i<7;i++) {
      const u=1.771+1.76*i, v=20.235+.145*i;
      line('curb',[[u,v],[u,21.631+1.126*i]],-.598,.036,.017);
    }
    plants.flush();
    return p.finish();
  },
};
