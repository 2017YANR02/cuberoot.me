import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { riverFinish } from './space-bund-river-finish';
import { block, localFace, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { smoothShoulders } from './space-shanghai-loft';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Yaohua Park at the Dezhou Road approach. The former nursery has a
// broad, dark canopy by the wharf, a narrow taller row behind it, a bare
// patch north of the amenities and a break in the trees at the entrance.
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214334/439043
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214334/439044
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123420004Q3&pos=0_0&z=1
// https://www.meet-in-shanghai.net/cn/news/you-can-watch-the-scenery-and-rest-and-200-tents-will-grow-on-the-east-bank-of-the-river-886345/
const origin: Point = [-3000, 9670];
const north = -35.8, south = 48.2, tau = Math.PI * 2;
// OSM 298135192 east boundary, 1038601338 west walk. The wharf, wall
// and sloping verge west of this walk are all part of the crane site.
const shore = (z: number) => z < -32.1 ? -44.2 + (z+32.1)*63.3/219
  : z < 29.9 ? -44.2 + (z+32.1)*14.7/62 : -29.5 + (z-29.9)*.6/31.3;
const limit = (z: number) => 66.8 + (z-89.3)*59.8/376.1;
const run = (z: number) => -3.925 + (z+47.675)*4/69;

export const bankAA02: ShanghaiSite = {
  key: 'bankAA02', ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Yaohua Park Dezhou entrance grove', origin, lots, material);
    const foliage = (name:string, tint:number, glow:number) =>
      new Members(g, huangpuParkFinish(finish(name,tint,.012,.88,glow),'shrub'));
    const m = {
      pine: foliage('Deep green understorey', 0x32583a, .023),
      crown: foliage('Broadleaf canopy', 0x527536, .032),
      buds: foliage('New growth', 0x859a42, .039),
      spray: new Members(g, plantMaterial(finish('Outer branches', 0xdbe8b3, .01, .91, .019))),
      turf: new Members(g, riverFinish(finish('Grass hummocks',0x759145,.016,.93,.025),'grass')),
      dark: new Members(g, finish('Bark and charcoal cycleway',0x383334,.14,.69,.015)),
      trim: new Members(g, finish('Warm grey granite',0xb1ada5,.047,.72,.025)),
      run: new Members(g, exteriorFinish(finish('Jogging surface',0x974e43,.015,.88,.017),'tarmac')),
      light: new Members(g, finish('Shielded path lights',0xffddaa,.07,.36,1.54)),
    };
    let seed = 298135192;
    const pick = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const sway = () => pick()*2-1;
    const offset = ([x,y,z]: Vec3, a: number, r: number, lift: number): Vec3 =>
      [x+Math.cos(a)*r, y+lift, z+Math.sin(a)*r];

    // A separate, textured spray at the outer edge of a fork. The UV
    // range addresses the shared branch atlas used by the Pudong parks.
    function spray(at: Vec3, a: number, r: number, lift: number, turn = sway()) {
      const tip = offset(at, a, r, lift);
      const side = a+Math.PI/2, w = Math.hypot(r,lift)*.328, roll = turn*w*.63;
      m.spray.quad(offset(at,side,-w,-roll), offset(tip,side,-w,-roll),
        offset(tip,side,w,roll), offset(at,side,w,roll), .002,.995,.445,.005);
    }

    // Overlapping, independently leaning heads grow out of the forked
    // trunk. Two staggered, broken rings support the visible leaves.
    function head(at: Vec3, r: number, h: number, a: number, tone: Members, n: number) {
      const base = offset(at, a, -.16*r, -.81*h), peak = offset(at, a+.62, .23*r, h*.896);
      const lower: Vec3[] = [], upper: Vec3[] = [];
      for (let i=0; i<n; i++) {
        const angle = a+tau*(i+sway()*.117)/n;
        lower.push(offset(at,angle,r*(.885+sway()*.166),h*(-.217+sway()*.162)));
        upper.push(offset(at,angle+.26,r*(.768+sway()*.146),h*(.635+sway()*.144)));
      }
      for (let i=0; i<n; i++) {
        const j=(i+1)%n;
        m.pine.triangle(base,lower[i],lower[j]);
        const green = pick()<.2 ? m.pine : tone;
        green.quad(lower[i],upper[i],upper[j],lower[j]);
        (pick()<.123 ? m.buds : tone).triangle(peak,upper[j],upper[i]);
        const angle = a+tau*i/n;
        const start = offset(at,angle,r*.685, h*(i%2===0 ? -.26 : .17));
        spray(start, angle+sway()*.23, r*(.706+.2*pick()), h*(i%2===0 ? .37+.31*sway() : .87+.33*sway()));
        if (at[0]<-20 && i%3===0) {
          const side=angle+.47;
          spray(offset(at,side,.63*r,-.19*h), side-.32, r*.54, h*1.13, Math.cos(side));
        }
      }
    }

    // Keep the existing trees beside the pavilion and leave the forecourt
    // open. Reserve by trunk and canopy width before generating any mesh.
    const occupied = [
      [5.075,-5.845,2.89],[6.315,2.665,3.02],[9.725,14.535,2.26],
      [31.945,7.965,3.24],[23.485,-20.335,3.06],[-11.725,-14.315,3.42],[-18.225,18.545,3.07],
    ];
    function tree(x:number, z:number, height:number, spread:number, slim=false, gold=false) {
      const edge = Math.min(x-shore(z)-1.4,limit(z)-x-.7);
      const r = Math.min(spread, edge/1.405, (z-north)/1.56, (south-z)/1.56);
      if (r < 1.38 || occupied.some(([u,v,b])=>Math.hypot(u-x,v-z)<.593*(r+b))) return;
      occupied.push([x,z,r]);
      const a = pick()*tau, h = Math.min(height, r*(slim?6.3:3.73));
      const root:Vec3=[x,-.48,z], fork = offset(root,a,.087*r,.365*h+.35);
      const axis = offset(fork,a+.41,.09*r,.32*h);
      const girth = h*(slim?.024:.033);
      m.dark.strut(root,fork,girth,5);
      m.dark.strut(fork,axis,girth*.682);
      const top = gold ? m.buds : slim || pick()<.228 ? m.pine : m.crown;
      head(axis,r*(slim?.87:.76),h*.325,a,top,6);
      for(let j=0;j<3;j++) {
        const turn = a+j*2.094+sway()*.31;
        const join = offset(fork,a+.41,r*j*.021,h*j*.064);
        const end = offset(join,turn,r*(.49+sway()*.057),h*(.14+.058*pick()));
        m.dark.strut(join,end,girth*(.37+.14*pick()));
        head(end,r*(.59+.064*sway()),h*(slim?.223:.182+.027*sway()),turn,
          j===0 && !gold ? m.pine : top,5);
      }
    }

    // The riverside broadleaf belt ends before the open entry square.
    // The second line is inset, preserving a notch beside the old crane.
    const row = (setback:number, stations:number[], h:number, r:number) => {
      for (const z of stations) {
        const x=shore(z)+setback+1.17*sway();
        tree(x,z,h+sway()*1.51,r+sway()*.59);
      }
    };
    row(6.3,[-30.8,-23.22,-16.45,-9.18,-2.3,4.58,11.48,17.55],9.6,4.31);
    row(13.15,[-31.75,-25.41,-19.15,-12.6,-5.88,1.86,8.18,15.64,21.21],11.15,4.48);
    row(19.81,[-30.48,-21.83,-14.65,-7.32,-.56,5.62,12.24,19.74],10.1,4.11);
    for (let i=0;i<12;i++) {
      const z=-31.84+i*4.02;
      tree(run(z)-12.3+.36*sway(),z,13.37+1.38*sway(),2.59+.24*sway(),true);
    }
    for(const z of [-30.02,-22.44,-15.09,-8.23,-1.21,5.79,12.36,19.27]) {
      tree(run(z)-5.81+.69*sway(),z,8.74+sway(),3.72+.44*sway());
    }

    // A lower bank of trees follows the cycle lane. The gap north of the
    // pavilion and the grass directly south of the cross-path remain open.
    for (const [x,z,h,r] of [
      [4.6,-31.2,7.81,3.4],[4.9,-23.21,9.12,3.72],[28.51,-30.43,9.73,3.95],
      [34.18,-24.21,10.7,4.38],[29.20,-17.28,8.21,3.71],[36.33,-13.11,9.84,3.87],
      [29.85,-8.23,8.62,3.45],[36.84,-5.24,9.68,3.82],[31.22,.33,9.51,3.21],
      [39.34,2.51,8.02,3.36],[38.58,11.27,8.8,3.87],[31.94,16.92,8.08,3.43],
      [41.09,19.69,6.22,2.63],
      [-12.78,40.36,9.02,4.23],[-5.11,43.84,9.87,3.19],[10.45,39.11,8.95,3.81],
      [17.21,43.12,8.61,3.28],[22.35,37.65,9.33,3.82],[28.18,43.45,10.55,3.89],
      [30.64,36.61,9.36,3.92],[38.05,37.83,9.07,3.42],[40.77,44.08,9.98,3.44],
      [54.75,36.99,8.02,3.08],[53.47,44.78,7.89,2.92],
    ]) tree(x,z,h,r,false,(x===34.18 || x===30.64 || x===4.9));

    // Smaller roadside specimens in the narrow strip between the cycle
    // track and the edge of the park. Keep the Dezhou crossing clear.
    for (const z of [-30.89,-22.56,-14.39,-6.12,2.93,11.38,19.64]) {
      tree(limit(z)-(z > -18 && z < 0 ? 2.84 : 3.18),z,7.27+sway(),1.75,true);
    }
    for (const [x,z] of [[-36.27,-17.26],[-29.35,-10.68],[-25.47,.82],[-20.02,-28.19],
      [-18.43,10.67],[-13.92,17.72],[34.64,-31.29],[29.46,12.29]]) {
      tree(x,z,6.56+.91*sway(),2.852+.39*sway());
    }

    // Low undulations run out under the existing park turf. Vary the
    // grass under the actual crowns to keep contact shade in distant views.
    function lawn(z0:number,z1:number,from:(z:number)=>number,to:(z:number)=>number,rows:number,cols:number) {
      const grid: Vec3[][] = [];
      for(let j=0;j<=rows;j++) {
        const line:Vec3[]=[];
        const v=j/rows, z=z0+(z1-z0)*v;
        for(let k=0;k<=cols;k++) {
          const u=k/cols, x=from(z)+(to(z)-from(z))*u;
          const t=Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
          const rise=.31+.25*Math.sin(z*.186+x*.23)+.097*Math.sin(z*.39-x*.21);
          const rim = k===0 || j===0 || k===cols || j===rows;
          line.push([x+(rim?0:sway()*.43),-.122+t*(.36+rise),z+(rim?0:sway()*.44)]);
        }
        grid.push(line);
      }
      function grass(a:Vec3,b:Vec3,c:Vec3) {
        const x=(a[0]+b[0]+c[0])/3+.46, z=(a[2]+b[2]+c[2])/3-.61;
        let shade=1;
        for (const [u,v,r] of occupied) shade=Math.min(shade,((u-x)**2+(v-z)**2)/(r*r));
        const cover=shade<.30 ? m.pine : shade<.81 ? m.crown : m.turf;
        cover.triangle(a,b,c);
      }
      for(let j=1;j<=rows;j++) for(let k=1;k<=cols;k++) {
        const a=grid[j-1][k-1], b=grid[j][k-1], c=grid[j][k], d=grid[j-1][k];
        grass(a,b,c);
        grass(a,c,d);
      }
    }
    lawn(-35.74,22.51,z=>shore(z)+1.56,z=>run(z)-2.31,26,15);
    const cycle = (z:number) => z < -15.675 ? 44.075+(z+15.675)*5/29
      : z < 7.325 ? 44.075+(z+15.675)*2/23 : 46.075+(z-7.325)*2/13;
    lawn(-35.74,20.67,z=>26.14+.132*(z+35.8),z=>cycle(z)-2.76,22,6);
    lawn(34.24,48.15,()=>8.9,()=>44.63,6,12);

    // Shrub groups fringing the mass of trees. Each flared low clump
    // is rooted in the park surface, including where it meets a mound.
    function shrub(x:number,z:number,r:number,h:number) {
      const a=pick()*tau;
      const peak:Vec3=[x+.17*r,h,z-.21*r], skirt:Vec3[]=[], rim:Vec3[]=[];
      for(let i=0;i<6;i++) {
        const angle=a+i*tau/6;
        skirt.push(offset([x,-.39,z],angle,r*(1+.16*sway()),0));
        rim.push(offset([x,h*.64,z],angle+.26,r*(.692+.14*sway()),h*.16*sway()));
      }
      const tone=pick()<.27?m.buds:m.crown;
      for(let i=0;i<6;i++) {
        const j=(i+1)%6;
        m.pine.quad(skirt[i],rim[i],rim[j],skirt[j]);
        tone.triangle(peak,rim[j],rim[i]);
        if(i%2===0) spray(rim[i],a+i*tau/6,r*.351,h*.614);
      }
    }
    for(let i=0;i<23;i++) {
      const z=-31.71+2.24*i;
      if(i===8||i===9||i===16)continue;
      shrub(shore(z)+3.76+.34*sway(),z,1.5+.38*sway(),.86+.41*pick());
    }
    for(let i=0;i<12;i++) {
      const z=-29.3+i*3.48;
      shrub(run(z)-4.56+sway()*.22,z,1.81+.36*sway(),.76+.59*pick());
    }
    for (const [x,z] of [[32,17.5],[30.8,36.7],[-12.84,40.2]]) {
      for(let i=0;i<7;i++) {
        const a=tau*i/7;
        shrub(x+1.88*Math.cos(a),z+1.16*Math.sin(a),1.31,.65+.3*pick());
      }
    }

    // Match the ends of the existing path meshes in the entrance block.
    // Cut the southern joint on a line of constant world Z = 9718.2.
    function continuation(x:number,z:number,slope:number,end:number,half:number,level:number,
      material:Members,inset:number,border:number,lift:number) {
      const at=(u:number,h:number,finish:boolean):Vec3=>finish ? [end+u,h,south]
        : [x+u/Math.hypot(1,slope),h,z-u*slope/Math.hypot(1,slope)];
      function strip(l:number,r:number,y:number,batch:Members) {
        batch.quad(at(l,y,false),at(l,y,true),at(r,y,true),at(r,y,false));
        batch.quad(at(l,-.4,false),at(l,-.4,true),at(l,y,true),at(l,y,false));
        batch.quad(at(r,y,false),at(r,y,true),at(r,-.4,true),at(r,-.4,false));
      }
      strip(-half,half,level,material);
      for(const s of [-1,1]) strip(s*inset-border/2,s*inset+border/2,level+lift,m.trim);
    }
    continuation(2.875,34.325,.8/5,5,1.825,.07,m.run,1.66,.081,.012);
    continuation(49.075,37.325,0,48,2.36,.053,m.dark,2.18,.093,.011);

    // Low warm lights on the inside of the promenade, with single heads
    // on the garden side. The wall lights stay with the wharf model.
    for(const z of [-30.8,-16.65,-2.23,11.38,22.02,39.59]) {
      const x=shore(z)+1.62;
      g.box([.173,1.13,.173],[x,.24,z],m.dark.material);
      g.box([.145,.093,.169],[x-.032,.708,z],m.light.material);
      g.box([.257,.054,.228],[x-.02,.826,z],m.dark.material);
    }
    for (const [x,z,d] of [[-5.61,-23.32,1],[-21.86,23.87,-1],[38.76,-23.59,1],[45.29,34.82,-1]]) {
      m.dark.strut([x,-.48,z],[x,4.49,z],.113,7);
      m.dark.strut([x,4.41,z],[x+d*.57,4.41,z],.078);
      g.box([.492,.15,.346],[x+d*.57,4.364,z],m.dark.material);
      g.box([.426,.038,.278],[x+d*.57,4.28,z],m.light.material);
    }

    // Entrance map beside the cycle lane in the August 2020 panorama.
    const sign=localFace(44.21,19.95,-.61);
    solid(m.trim,sign,[0,1.047,0],[.927,2.827,.112]);
    solid(m.dark,sign,[0,1.276,.08],[.85,2.143,.052]);
    solid(m.trim,sign,[0,2.199,.119],[.8,.257,.03]);
    solid(m.trim,sign,[.192,.89,.119],[.343,1.17,.03]);
    for (const y of [.46,.59,.741,.805,1.171,1.262,1.734,1.907]) {
      solid(m.trim,sign,[-.194,y,.12],[y>1.49?.337:.258,.022,.033]);
    }
    m.dark.chain([sign(.129,.38,.151),sign(.23,.66,.151),sign(.157,.938,.151),sign(.247,1.373,.151)],.029);

    for (const batch of [m.pine,m.crown,m.buds,m.turf]) batch.flush(smoothShoulders);
    for (const batch of [m.spray,m.dark,m.trim,m.run,m.light]) batch.flush();
    return group();
  },
};
