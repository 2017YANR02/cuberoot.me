import * as THREE from 'three';
import { between, block, front, length, offsetPoint, panel, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yangshupu Road / Qinhuangdao Road, C&D retail wing. The corner view
// shows level access, a clear splay and street trees along both returns.
// https://www.quanhuaoffice.com/images/ypq/jianfa06.jpg
// Estimate the paving grid and tree beds against the shop bays. The outer
// arris follows the building side of roads 49202200 and 1101727291.
export const eastEdge: ShanghaiSite = {
  key: 'puyuehuiCornerWalk',
  ways: [],
  requires: [1318770896],
  build(lots,material) {
    const { g, outline, finish, group } = block('Puyuehui retail approach',[1230,4],lots,material);
    const stone = finish('pale granite',0xb7afa0,.04,.86,.051);
    const course = finish('grey granite',0x878782,.05,.78,.038);
    const dark = finish('bedding',0x504c46,.02,.96,.012);
    const bark = finish('tree stems',0x685446,.01,.91,.027);
    const shade = finish('inner leaves',0x365336,.01,.94,.034);
    const leaf = finish('leaf tips',0x668246,.01,.87,.047);
    const fascia = finish('shop soffit inset',0xffdfa3,.09,.53,1.43);
    const retail = finish('warm display glass',0xe5ab67,.31,.24,.61);
    const wall = outline(1318770896).slice(1,5);
    const inside = wall.map((_,i) => offsetPoint(wall,i,.114));
    const kerb: Point[] = [[4.1,-34.85],[-29.6,-30.25],[-31.26,-12.67],[-10.45,22.23]];
    g.extrude({points:[...inside,...kerb.slice().reverse()]},-.421,.245,dark);
    const pavers = [new Members(g,stone), new Members(g,course)];
    for (let i=0;i<3;i++) {
      const n = [22,10,26][i], rows = [14,12,6][i];
      // Rise from the existing door rail (-.805 world) to the curb
      // (-.595). The two adjoining grids share each radial joint.
      const at = (u:number,t:number,y=-.154+.209*t): Vec3 => {
        const [x,z] = between(between(inside[i],inside[i+1],u),between(kerb[i],kerb[i+1],u),t);
        return [x,y,z];
      };
      for (let r=0;r<rows;r++) for (let col=0;col<n;col++) {
        const lo = (col+.006)/n, hi = (col+.994)/n;
        const a = (r+.007)/rows, b = (r+.993)/rows;
        const top = [at(lo,a),at(lo,b),at(hi,b),at(hi,a)];
        const slab = pavers[r===rows-1 || r===0 || col%6===0 ? 1 : 0];
        slab.quad(top[0],top[1],top[2],top[3]);
        const foot = top.map(([x,,z]): Vec3 => [x,-.205,z]);
        slab.quad(foot[3],foot[2],foot[1],foot[0]);
        for (let k=0;k<4;k++) {
          const p=top[k], q=top[(k+1)%4];
          slab.quad(q,p,foot[k],foot[(k+1)%4]);
        }
      }
      // Recessed under the overhanging dark shop cornice, above doors.
      const face = front(wall[i+1],wall[i]), span = length(wall[i],wall[i+1]);
      const bays = Math.round(span/1.55), pitch = span/bays;
      const entry = i===0 ? 11 : i===2 ? 6 : -2;
      // The photograph shows warm interiors behind only some of the
      // panes. Sit inside the existing jambs and below the transom of
      // eastQuay. Keep the dark plinth, door pulls and piers exposed.
      const pier = (j:number) => i!==1 && j>0 && j<bays && j%5===0 && Math.abs(j-entry-1)>1;
      for (let j=0;j<bays;j++) {
        const x = (j+.5)*pitch-span/2;
        panel(g,face,[pitch-.16,.049,.056],[x,3.647,.332],fascia);
        const doorway = j===entry || j===entry+1;
        const lit = doorway || (i===1 ? j>1 && j<5 : i===0 ? j<4 || j===10 || j===13 : j<4 || (j>11 && j<15));
        if (!lit) continue;
        const left = pier(j) ? .256 : .042, right = pier(j+1) ? .256 : .042;
        const w = pitch-left-right, centre = x+(left-right)/2;
        const sill = doorway ? -.144 : .068;
        panel(g,face,[w,2.58-sill,.025],[centre,(2.58+sill)/2,.069],retail);
        if (!doorway) panel(g,face,[w,.865,.023],[centre,3.112,.068],retail);
      }
      // A broken line of light returns around the splayed corner above
      // the shops. The lamp seats overlap the noses of the existing fins.
      const sign = i===0 ? 1 : -1;
      for (const row of [1,5,9]) {
        const width = i===1 ? span-.12 : span*(row===5 ? .35 : .21);
        const u = i===1 ? 0 : sign*(span/2-width/2-.055);
        panel(g,face,[width,.042,.028],[u,4.186+row*.623,.373],fascia);
      }
    }
    for (const m of pavers) m.flush();

    function tree(i:number, u:number, t:number, seed:number) {
      const [x,z] = between(between(inside[i],inside[i+1],u),between(kerb[i],kerb[i+1],u),t);
      const face = front(kerb[i+1],kerb[i]);
      const centre = face(0,0);
      const local = (s:number,y:number,d=0): Vec3 => {
        const p = face(s,y,d);
        return [x+p[0]-centre[0],y,z+p[2]-centre[2]];
      };
      panel(g,local,[2.62,.561,1.31],[0,-.15,0],course);
      panel(g,local,[2.37,.087,1.08],[0,.115,0],dark);
      const tuft = (pos:Vec3, w:number,h:number, angle:number, small=false) => {
        const geo = new THREE.IcosahedronGeometry(1,small ? 0 : 1)
          .scale(w,h,w*.87).rotateY(angle);
        g.add(geo,Math.sin(angle)>.16 ? leaf : shade,pos);
      };
      for (let j=0;j<9;j++) {
        tuft(local((j-4)*.257,.244,.23*Math.cos(j*2.83)),.36,.255+.037*Math.sin(j),seed+j,true);
      }
      const fork = local(.048,2.05+.18*Math.sin(seed));
      g.beam(local(0,-.283),fork,.179,bark,.179,true);
      for (let j=0;j<7;j++) {
        const a = seed+j*2.4, h = 2.86+.285*j+.11*Math.sin(seed);
        const r = 1.08-.086*j, s = r*Math.sin(a), d = r*Math.cos(a);
        const joint = local(s*.61,h*.79,d*.52);
        g.beam(fork,joint,.085,bark,.085,true);
        g.beam(joint,local(s,h,d),.052,bark,.052,true);
        tuft(local(s,h,d),.775+.11*Math.cos(a),.97,a);
        tuft(local(s*1.32,h+.29,d*1.22),.62,.731,a+.78,true);
      }
    }
    tree(0,.21,.76,1.88);
    tree(0,.76,.65,3.13);
    tree(2,.129,.645,4.71);
    tree(2,.57,.616,2.56);
    tree(2,.862,.601,5.36);
    return group();
  },
};
