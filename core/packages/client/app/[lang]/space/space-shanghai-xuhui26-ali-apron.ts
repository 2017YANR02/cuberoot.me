import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior } from './space-shanghai-west-campus-detail';
import { aliDeck, aliNorthTurn, aliToe } from './space-shanghai-xuhui26-grade';
import type { Vec3 } from './space-state';

export const xuhuiAliApron: ShanghaiSite = {
  key: 'xuhuiAliApron', ways: [], requires: [863990764],
  build(lots, material) {
    const { x, z, halfWidth: w, halfDepth: d, top, shoulder: fall, west, east } = aliDeck;
    const { finish, complete } = exterior('Art Tower perimeter', [x,z], 0, lots, material);
    const slab = finish('sloped granite',0xa5aba7,.035,.78,.011,'pavers');
    const point = (u:number,h:number,v:number): Vec3 => [u,h-.12,v];
    const face = (a:Vec3,b:Vec3,c:Vec3,d:Vec3,reverse:boolean) => {
      if (reverse) slab.quad(a,d,c,b);
      else slab.quad(a,b,c,d);
    };
    const close = (a: Vec3,b: Vec3,reverse: boolean) => {
      // Take the toe down to the original ground mesh under the road.
      face(a,b,point(b[0],-1.04,b[2]),point(a[0],-1.04,a[2]),reverse);
    };
    for (const side of ['north','east','south','west'] as const) {
      const row = aliToe[side], alongZ = side==='east' || side==='west';
      const reverse = side==='west' || side==='south';
      const sign = side==='east' || side==='south' ? 1 : -1;
      const pt = (q:number,h:number,offset=0) => alongZ
        ? point(sign*(w+offset),h,q) : point(q,h,sign*(d+offset));
      for (let i=1; i<row.length; i++) {
        const [a,l] = row[i-1], [b,r] = row[i];
        // The forecourt carries this part of the apron to the circle.
        if (side==='south' && a>=west-fall && b<=east+fall) continue;
        const start = pt(a,l,fall), end = pt(b,r,fall);
        face(pt(a,top),pt(b,top),end,start,reverse);
        close(start,end,reverse);
      }
    }
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const row = sx<0 ? aliToe.west : aliToe.east;
      const height = row[sz<0 ? 0 : row.length-1][1];
      const start = point(sx*(w+fall),height,sz*d);
      const adjacent = sz<0 ? aliToe.north : aliToe.south;
      const end = point(sx*w,adjacent[sx<0 ? 0 : adjacent.length-1][1],sz*(d+fall));
      const corner = point(sx*(w+fall),height,sz*(d+fall));
      const reverse = sx*sz>0;
      close(start,corner,!reverse);
      const vertex = point(sx*w,top,sz*d);
      if (sx>0 && sz<0) {
        slab.triangle(vertex,start,corner);
        let previous = end;
        for (let i=1; i<aliNorthTurn.length; i++) {
          const [u,h] = aliNorthTurn[i];
          const next = point(u,h,-d-fall);
          slab.triangle(vertex,next,previous);
          close(next,previous,true);
          previous = next;
        }
      } else {
        face(vertex,start,corner,end,reverse);
        close(corner,end,!reverse);
      }
    }
    return complete();
  },
};
