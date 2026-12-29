import { Matrix4, type Mesh } from 'three';
import { between, block, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 八埭头滨江园, west building, north of Yangshupu Road. No unit number assumed.
// https://www.openstreetmap.org/way/1320332586 (30 levels, no measured height)
// https://sh.focus.cn/zixun/220f075bbda92926.html (white stone, long balcony recess)
// https://q0.itc.cn/q_70/images03/20250225/c47a86eff1594a658b76b5ae0c9e2eed.jpeg
// Swept end and roof cores: https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214184/439114
// Retain the local 96 m OSM-derived envelope. The terrace depth, residential
// entry on the courtyard side, equipment heights and lit rooms are estimates.
const way = 1320332586;
const first = 4.59, roof = 92.16, pitch = (roof-first)/29, belt = .68;

export const bankD02: ShanghaiSite = {
  key: 'bankD02',
  ways: [way],
  build(lots, material) {
    const footprint = lots.get('way/'+way)!.points;
    // The straight northeast wall (42.50 m) sets the local horizontal axis.
    // Positive v faces the river, positive u runs to the round projecting bay.
    const end = footprint[4], start = footprint[5];
    const yaw = Math.atan2(end[1]-start[1], end[0]-start[0]);
    const { g, finish, group } = block('Badaitou west residence', between(start,end,.5), lots, material);
    const stone = new Members(g,finish('White stone',0xe8e6df,.076,.56,.042));
    const ash = new Members(g,finish('Honed reveals',0xc7c6bf,.11,.62,.017));
    const zinc = new Members(g,finish('Brushed sills',0xa1aaae,.61,.31,.029));
    const iron = new Members(g,finish('Window frames',0x2c3741,.48,.41,.007));
    const glass = new Members(g,finish('Bay glass',0x516478,.37,.204,.015));
    const shade = new Members(g,finish('Shaded glazing',0x364759,.32,.243,.008));
    const blind = new Members(g,finish('Drawn curtains',0xb7a794,.14,.51,.39));
    const warm = new Members(g,finish('Warm rooms',0xffd394,.084,.374,1.69));
    const clear = new Members(g,architecturalGlass(finish('Balcony rail glass',0x7295a9,.2,.15,.021)));
    const box = (m: Members, x: number, z: number, y: number, w: number, d: number, h: number) =>
      g.box([w,h,d],[x,y+h*.5,z],m.material);
    const deck = (m: Members, points: Plan, y: number, height: number) =>
      g.extrude({points},y,height,m.material);
    const arc = (x: number,z: number,r: number,count: number): Plan =>
      Array.from({length:count+1},(_,i) => {
        const a = Math.PI*(i/count-.5);
        return [x+r*Math.cos(a),z+r*Math.sin(a)];
      });
    // OSM's three short segments at the southern tip describe the rounded
    // projecting room. The west end is a much broader bend into the loggia.
    const turn: Plan = [[-21.25,15.416],[-20.69,17.29],[-19.58,18.83],
      [-18.06,19.95],[-16.413,20.663],[-11.43,21.693],[-6.351,22.385]];
    const outline: Plan = [[-21.25,0],[21.25,0],[21.25,18.96],
      ...arc(24.29,20.35,1.39,8),...turn.slice().reverse()];
    const rails: Plan = [[-21.16,15.398],[-20.61,17.25],[-19.51,18.76],
      [-18.013,19.87],[-16.38,20.573],[-11.41,21.601],[-6.351,22.292],[9.27,21.96]];
    const nose: Plan = [[9.47,21.966],[24.29,21.655],
      ...arc(24.29,20.35,1.305,8).reverse().slice(1),[21.14,19.045]];
    const point = ([x,z]: Point,y: number): Vec3 => [x,y,z];
    // Runs are ordered left to right as seen by someone outside the building.
    const face = (m: Members, a: Point, b: Point, low: number, high: number) =>
      m.quad(point(a,low),point(b,low),point(b,high),point(a,high),0,low,length(a,b),high);
    // Miter the coping at each turn. Independent straight boxes would
    // overlap along their top faces at every chord of the curved balcony.
    function coping(m: Members, run: Plan, inner: number, outer: number, y: number, h: number) {
      const p = run.map((_,i)=>offsetPoint(run,i,outer));
      const q = run.map((_,i)=>offsetPoint(run,i,inner));
      for (let j=1; j<run.length; j++) {
        face(m,p[j-1],p[j],y,y+h);
        face(m,q[j],q[j-1],y,y+h);
        m.quad(point(p[j-1],y+h),point(p[j],y+h),point(q[j],y+h),point(q[j-1],y+h));
      }
      face(m,q[0],p[0],y,y+h);
      const last = p.length-1;
      face(m,p[last],q[last],y,y+h);
    }
    // Neighbouring panes share a room. The brighter panes stay inside the
    // recess and are dimmed in daylight by the standard Shanghai materials.
    function room(floor: number, bay: number, front = false) {
      const r = Math.abs(Math.sin(floor*3.174+bay*16.47)*2403.29)%1;
      return r<.085 ? warm : r<.177 ? blind : r<(front ? .745 : .44) ? shade : glass;
    }
    function mullion(p: Point, from = first+.11, to = roof+.21, w = .055) {
      iron.strut(point(p,from),point(p,to),w);
    }

    // Real floor edges, not painted lines. The inset parapet climbs the
    // broad western curve while the opposite end is enclosed around the tip.
    for (let i=0; i<=29; i++) deck(stone,outline,first+i*pitch,belt);
    for (let i=0; i<29; i++) {
      const y = first+i*pitch+belt, head = first+(i+1)*pitch;
      coping(iron,rails,-.031,.031,y+.747,.037);
      for (let j=1; j<rails.length; j++) {
        const a = rails[j-1], b = rails[j], n = Math.ceil(length(a,b)/1.72);
        face(clear,a,b,y-.017,y+.758);
        const clip = (s: number): Point => offsetPoint([between(a,b,s),b],0,.012);
        for (let s=0; s<n; s++) {
          face(zinc,clip(s/n),clip(s/n+.028/length(a,b)),y-.003,y+.752);
        }
      }
      for (let j=1; j<nose.length; j++) {
        const a = nose[j-1], b = nose[j], n = j===1 ? 9 : j===nose.length-1 ? 2 : 1;
        for (let q=0; q<n; q++) {
          const left = between(a,b,q/n), right = between(a,b,(q+1)/n);
          if (!i) mullion(left);
          face(j===1 ? room(i,20+Math.floor(q/3)) : glass,left,right,y-.006,head+.006);
        }
      }
    }
    // Full-height partition at the transition between shaded terraces and
    // the enclosed corner. Other returns finish behind the glass balustrade.
    box(stone,9.385,20.63,first+.18, .884,2.913,roof-first+.44);
    for (const [x,z,d] of [[-15.82,19.35,1.82],[-5.47,20.73,2.15],[3.16,20.70,2.1]])
      box(ash,x,z,first+.245,.225,d,roof-first+.17);
    const inner: Plan = [[-21.13,15.392],[-19.01,15.392],[-15.82,18.79],
      [-6.351,19.993],[9.26,19.668]];
    for (let j=1; j<inner.length; j++) {
      const a = inner[j-1], b = inner[j], n = Math.ceil(length(a,b)/1.46);
      for (let s=0; s<n; s++) {
        const p = between(a,b,s/n), q = between(a,b,(s+1)/n);
        mullion(p,first+.19,roof+.23,.092);
        for (let k=0; k<29; k++)
          face(room(k,j*7+Math.floor(s/2),true),p,q,first+k*pitch+belt-.004,first+(k+1)*pitch+.004);
      }
    }

    // The east wall reads as four different stacks of punched windows.
    // The back steps in at the two service bays. Recess glass and its
    // intermediate jambs independently of the continuous stone piers.
    function elevation(a: Point,b: Point,bays: [number,number,number][],seed: number) {
      const w = length(a,b), du = (b[0]-a[0])/w, dv = (b[1]-a[1])/w;
      const at = (u: number,d: number): Point => [a[0]+du*u-dv*d,a[1]+dv*u+du*d];
      const pier = (l: number,r: number) => {
        const p = at((l+r)/2,-.15);
        box(stone,...p,first+(du ? .15 : .17),du ? r-l : .382,du ? .382 : r-l,roof-first+.27);
      };
      let edge = 0;
      for (const [j,[l,r,panes]] of bays.entries()) {
        pier(edge,l);
        const inset = panes===1 ? -.272 : -.155;
        for (let q=0; q<panes; q++) {
          const from = l+(r-l)*q/panes, to = l+(r-l)*(q+1)/panes;
          const p = at(from,inset), t = at(to,inset);
          if (q) mullion(p);
          for (let i=0; i<29; i++) {
            const y = first+i*pitch;
            const finish = panes===1 ? shade : room(i,seed+j);
            if (finish===warm || finish===blind) {
              // Set the occupied rooms behind glass. Stop the curtain just
              // short of the outer pane, leaving the mullion in silhouette.
              face(clear,p,t,y+belt-.006,y+pitch+.007);
              face(finish,at(from,-.292),at(to,-.292),y+belt-.007,y+pitch+.006);
              if (finish===warm && q===0)
                face(blind,at(from,-.232),at(from+(to-from)*.37,-.232),y+belt-.004,y+pitch+.008);
            } else face(finish,p,t,y+belt-.006,y+pitch+.007);
            if (panes===1) for (const h of [.83,1.015,1.2])
              face(zinc,at(l-.021,-.153),at(r+.021,-.153),y+h,y+h+.071);
          }
        }
        edge=r;
      }
      pier(edge,w);
    }
    elevation([21.25,19.13],[21.25,.311],[[.6,5.32,4],[6.4,9.67,3],[10.89,13.98,3],[15.2,17.68,2]],41);
    elevation([-21.25,.311],[-21.25,15.51],[[1.14,3.52,2],[4.49,6.28,2],[7.36,8.25,1],[9.16,14.55,4]],61);
    elevation([21.219,0],[-21.219,0],[[1.15,4.05,2],[5.82,8.15,2],[9.03,10.14,1],
      [11.49,15.12,3],[16.32,19.23,2],[20.58,21.81,1],[23.18,26.14,2],
      [27.24,31.04,3],[32.26,33.43,1],[34.51,36.84,2],[38.31,41.41,2]],79);

    // Set the glazed base back beneath the first residential slab. The
    // covered doors address the paved garden side, away from the balconies.
    deck(ash,outline,-.39,.484);
    const base: Plan = [[-20.61,.64],[20.61,.64],[20.61,18.35],[9.41,19.784],
      [-6.41,20.62],[-15.81,19.3],[-20.61,15.02]];
    for (let j=0; j<base.length; j++) {
      if (j===1) continue;
      const p = base[j], q = base[(j+1)%base.length];
      const n = Math.ceil(length(p,q)/2.025);
      for (let i=0; i<n; i++) {
        const a = between(q,p,i/n), b = between(q,p,(i+1)/n);
        face(i%5===3 ? glass : shade,a,b,.082,first+.035);
        mullion(a,.049,first+.038,.097);
      }
      const inset = .045/length(p,q);
      zinc.strut(point(between(q,p,inset),3.51),point(between(p,q,inset),3.51),.074,4,.082);
    }
    for (const u of [-18.78,-11.42,-5.57,3.16,9.385,19.98]) {
      const v = u<-17 ? 18.09 : u<-10 ? 20.1 : u>18 ? 20.18 : 21.08;
      box(stone,u,v,.069,.662,.83,first);
    }
    for (const [z0,z1] of [[.64,5.11],[12.91,18.35]]) {
      const n = 4;
      for (let j=0; j<n; j++) {
        const z = z0+(z1-z0)*j/n;
        box(j===1 ? blind : glass,20.54,z+(z1-z0)/(2*n),.06,.16,(z1-z0)/n-.012,4.556);
        box(zinc,20.644,z,.048,.127,.074,4.576);
      }
    }
    for (const z of [5.1,12.92]) box(stone,20.033,z,.068,2.514,.69,4.568);
    const pad: Plan = [[18.54,4.29],[25.37,4.29],[26.37,5.29],[26.37,12.74],[25.37,13.74],[18.54,13.74]];
    deck(ash,pad,-.34,.452);
    box(zinc,26.646,9.015,-.189,.57,7.44,.207);
    for (const side of [-1,1]) {
      const z = 9.01+side*2.367;
      box(shade,19.11,z,.083,.128,2.428,3.09);
      box(zinc,19.199,z,.082,.09,.07,3.084);
      box(glass,19.193,9.01+side*.568,.074,.118,1.13,3.103);
      for (const s of [.045,1.126]) box(iron,19.276,9.01+side*s,.082,.131,.063,3.078);
      box(zinc,19.483,9.01+side*.146,.87,.049,.05,1.23);
      for (const h of [.946,1.977]) box(zinc,19.36,9.01+side*.146,h,.273,.044,.048);
      box(ash,24.968,9.01+side*3.61,.096,.325,.35,3.529);
    }
    box(iron,19.137,9.01,3.121,.234,7.32,.157);
    box(warm,19.042,9.01,3.276,.15,7.27,1.364);
    // Two stepped bands fold over the canopy's clipped corners.
    deck(zinc,pad,3.576,.112);
    deck(stone,pad.map(([x,z])=>[x-.034,9.015+(z-9.015)*.986]),3.679,.302);
    for (const z of [6.25,9.01,11.77]) box(warm,22.714,z,3.542,4.41,.084,.058);

    // Open head above the four east bays. The roof parapet turns around
    // the same prow as the windows. Keep the recessed equipment behind it.
    coping(stone,[...outline.slice(2),outline[0],outline[1]].reverse(),-.246,-.014,roof+.655,1.217);
    for (const v of [.41,4.21,8.48,12.61,18.51]) box(stone,21.19,v,roof+.63,.345,.817,1.211);
    box(stone,21.19,9.48,roof+1.796,.364,19.09,.257);
    const loop = [outline[outline.length-1],...outline,outline[0]];
    deck(ash,outline.map((_,i)=>offsetPoint(loop,i+1,.385)),roof+.659,.052);
    for (const x of [-10.66,9.63]) {
      box(ash,x,7.62,roof+.647,11.48,9.82,2.834);
      box(stone,x,7.62,roof+3.464,11.83,10.13,.376);
      box(iron,x,12.54,roof+1.02,8.02,.15,1.97);
      for (let j=0; j<9; j++) box(zinc,x,12.667,roof+1.06+j*.217,7.94,.153,.073);
      // Recessed comb of cooling fins on the street side of each headhouse.
      box(iron,x,2.641,roof+1.23,7.85,.256,1.976);
      for (let j=-4; j<=4; j++) box(ash,x+j*.837,2.47,roof+1.192,.148,.193,2.089);
    }
    // The two short open braces on the river parapet are visible from
    // above. Keep the diagonal members below the taller equipment roofs.
    for (const [a,b,v] of [[-15.19,-9.97,19.89],[12.67,21.14,21.04]]) {
      const low = roof+.813, high = roof+2.294;
      box(stone,(a+b)/2,v,low-.13,b-a+.24,.49,.237);
      box(stone,(a+b)/2,v,high-.083,b-a+.22,.28,.165);
      const n = Math.ceil((b-a)/2);
      for (let j=0; j<=n; j++) {
        const u = a+(b-a)*j/n;
        box(ash,u,v,low,.135,.164,high-low);
        if (j) zinc.strut([u-(b-a)/n+.052,j%2 ? low : high,v],[u-.052,j%2 ? high : low,v],.112);
      }
    }
    for (const m of [stone,ash,zinc,iron,glass,shade,blind,warm,clear]) m.flush();
    const result = group();
    const basis = new Matrix4().makeRotationY(-yaw);
    for (const mesh of result.children as Mesh[]) mesh.geometry.applyMatrix4(basis);
    return result;
  },
};
