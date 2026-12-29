import { CylinderGeometry, Vector3 } from 'three';
import { block, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// East of the Huishan lock. OSM 870436407, 1370139921 and 656626152/3.
// Esri World Imagery shows the fork round the control room, the break
// between groves and the tapering planted strip towards the river.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439104
// Adjacent tiles 214189/439104 and 214189–214190/439105 cover the cycle side.
// The landscape team's photos 19, 04 and 21 show grouped trees, stepping
// stones, clipped hedging and a clear lawn. Photo 25 shows the forked
// lantern arms visible behind the circular marina lights.
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// Hongkou describes separate front and underside washes in blue and
// yellow-green. Tree positions and dimensions, bed profiles, lamp spacing,
// colour and brightness are estimates. Keep the original lock and bankN01
// tree wells, light rails and promenade planting untouched.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
const anchor: Point = [961, 205];
const at = (x: number, y: number, z: number): Vec3 => [x-anchor[0], y, z-anchor[1]];
const vary = (n: number) => Math.abs(Math.sin(6.238*n+5.73)*4539.12)%1;

export const bankAB09: ShanghaiSite = {
  key: 'bankAB09', ways: [], requires: [1322937147],
  build(lots, material) {
    const { g, group, finish } = block('Huishan east garden', anchor, lots, material);
    const leaves = (name: string, color: number, glow: number) =>
      new Members(g,bedding(finish(name,color,.02,.89,glow)));
    const shade = leaves('upper canopy',0x305334,.16);
    const leaf = leaves('new foliage',0x547642,.29);
    const blue = leaves('blue uplight',0x2d6973,.72);
    const jade = leaves('river wash',0x358371,.78);
    const lime = leaves('lit tips',0x91a947,.64);
    const bark = new Members(g,finish('forked trunks',0x785438,.035,.82,.23));
    const dark = finish('patinated metal',0x464539,.4,.51,.14);
    const pale = finish('buff stone',0xb9ae91,.07,.79,.23);
    const lamp = finish('path lantern glass',0xffcf87,.08,.38,2.25);

    // Scalloped horizontal sections. The brightest facets are low and
    // face the river. Leave open seams of shadow between adjacent crowns.
    function spray(x: number, y: number, z: number, rx: number, ry: number, rz: number,
      wash: Members, seed: number, n = 8) {
      const ring = (h: number, r: number, shift: number) => Array.from({length:n}, (_,i) => {
        const a = seed + (i+shift)*2*Math.PI/n;
        const reach = r*(.82+.22*vary(a+seed));
        return at(x+rx*reach*Math.cos(a),y+ry*(h+.2*vary(a)-.1),z+rz*reach*Math.sin(a));
      });
      const base=at(x-.09*rx,y-ry,z), tip=at(x+.18*rx,y+ry,z+.03*rz);
      const low=ring(-.6,.72,0), mid=ring(-.04,1,.16), high=ring(.61,.77,-.03);
      for (let i=0; i<n; i++) {
        const j=(i+1)%n, sun=mid[i][2]+mid[j][2]>2*base[2]-.33*rz;
        const face=sun ? wash : shade;
        (vary(i+seed)<.19 ? leaf : wash).triangle(base,low[i],low[j]);
        face.quad(low[i],mid[i],mid[j],low[j]);
        (sun && vary(seed-i)>.42 ? face : leaf).quad(mid[i],high[i],high[j],mid[j]);
        (vary(3*i+seed)>.29 ? shade : leaf).triangle(high[i],tip,high[j]);
      }
    }

    function drum(x: number, z: number, y: number, h: number, r: number, m: typeof dark) {
      g.add(new CylinderGeometry(r,r,h,10),m,at(x,y,z));
    }

    // Two rods of unequal thickness can leave a split elbow. Share the
    // middle section and taper both spans around the same five vertices.
    function bough(start: Vec3, bend: Vec3, end: Vec3) {
      const first=new Vector3(...start), last=new Vector3(...end);
      const middle=new Vector3(...bend);
      const across=new Vector3(0,1,0).cross(last.clone().sub(first)).normalize();
      const ring=(p: Vector3, axis: Vector3, radius: number) => {
        const up=axis.cross(across).normalize();
        return Array.from({length:5},(_,i) => {
          const a=i*2*Math.PI/5;
          return p.clone().addScaledVector(across,radius*Math.cos(a))
            .addScaledVector(up,radius*Math.sin(a)).toArray() as Vec3;
        });
      };
      const a=ring(first,middle.clone().sub(first),.088);
      const b=ring(middle,last.clone().sub(first),.065);
      const c=ring(last,last.clone().sub(middle),.034);
      for (let i=0; i<5; i++) {
        const j=(i+1)%5;
        bark.quad(a[i],a[j],b[j],b[i]);
        bark.quad(b[i],b[j],c[j],c[i]);
      }
    }

    // Open soil below -.35, granite deck at +.025, park grass at -.10.
    // Forks begin above eye height. The control room glazing stays clear
    // to the west. The eastern trees stop short of the next garden.
    function tree(x: number, z: number, h: number, r: number, pit=false) {
      if (pit) {
        drum(x,z,-.065,.37,1.26,pale);
        drum(x,z,.106,.089,1.121,shade.material);
      }
      const kink=at(x+.21,h*.33,z-.12), fork=at(x-.13,h*.59,z+.14);
      bark.strut(at(x,-.49,z),kink,.32,8);
      bark.strut(at(x+.19,h*.31,z-.12),fork,.219,7);
      const tint = vary(x)<.45 ? blue : jade;
      spray(x,h*.814,z,r*.61,h*.19,r*.56,tint,z);
      for (let i=0; i<7; i++) {
        const a=x+i*2.4, d=r*(.37+vary(a)*.26);
        const u=x+d*Math.cos(a), v=z+d*Math.sin(a);
        const top=h*(.626+.181*vary(a-z));
        const seat=at(u,top,v);
        const bend=at(.58*x+.42*u,top-.96,.58*z+.42*v);
        bough(i%2 ? kink : fork,bend,seat);
        const width=r*(.404+.134*vary(u+v));
        const wash=vary(a+2)<.27 ? lime : i%3===1 ? jade : tint;
        spray(u,top,v,width,width*(.78+.41*vary(v)),width*.94,wash,a);
      }
    }
    // Behind the pavilion and on the inland side of the fork, between
    // the existing circular wells and two older rows of trees.
    tree(954.39,193.83,10.86,3.31,true);
    tree(961.45,193.58,9.48,2.91,true);
    tree(974.21,203.41,8.54,3.29,true);
    tree(978.26,194.77,11.48,3.86);
    tree(985.02,193.84,9.75,3.21);
    tree(992.32,193.53,11.16,3.23);
    tree(998.93,194.76,9.56,3.17);

    // The southern beds taper at the bend, leaving both arms of path
    // 1370139921 open. The dark area on the existing map ends north of it.
    const lawn: Plan = [[940.26,224.65],[948.37,222.59],[954.74,223.65],[962.98,222.04],
      [969.74,216.81],[977.88,212.37],[983.58,211.84],[985.59,211.61],
      [992.55,210.88],[1003.7,208.36],[1003.55,216.44],[996.28,216.78],
      [991.77,215.91],[986.14,216.43],[985.52,217.71],[980.38,217.67],
      [977.97,220.22],[975.25,223.41],[971.48,225.6],[965.9,226.26],
      [947.07,226.07],[940.18,225.77]];
    g.extrude({points:lawn.map(([x,z])=>[x-anchor[0],z-anchor[1]])},-.469,.496,leaf.material);
    tree(967.28,222.47,8.42,3.66);
    tree(973.64,218.19,9.95,3.53);
    tree(979.52,214.74,7.56,3.12);
    tree(988.45,213.78,8.83,3.23);
    tree(995.34,213.37,9.24,3.64);
    tree(1000.72,211.86,7.61,2.75);

    // Restrict the lower hedge to the lawn side of the existing planted
    // promenade. A gap between beds contains the square stepping stones.
    for (let i=0; i<7; i++) {
      g.box([1.138,.484,.731],at(984.64,-.198,212.31+i*.807),pale);
    }
    for (const [x,z,u,v,n] of [[942.03,225.11,953.21,224.83,11],[956.08,225.08,969.6,225.18,13],
      [970.24,224.94,977.94,219.06,9],[979.09,216.93,982.95,215.68,4],
      [986.55,215.43,992.45,214.93,6],[995.41,215.45,1002.61,215.62,7]]) {
      for (let i=0; i<n; i++) {
        const t=i/(n-1), h=x<956 ? .26+.053*vary(z+i) : .43+.17*vary(z+i);
        spray(x+(u-x)*t,h*.75,z+(v-z)*t,.85,h,.56,i%5===0 ? lime : leaf,x+i,6);
      }
    }
    // Warm path lights behind the lawn are separate from the cool canopy
    // wash and the much lower continuous lights along the lock railings.
    for (const [x,z] of [[964.04,222.47],[974.02,209.17],[982.78,212.67],[993.02,211.31],[1000.42,204.34]]) {
      drum(x,z,-.035,.83,.216,dark);
      drum(x,z,1.605,3.05,.081,dark);
      drum(x,z,3.02,.188,.105,pale);
      for (const side of [-1,1]) {
        const arm=(u: number,y: number) => at(x+side*u,y,z-.16*u*side);
        g.beam(arm(.018,3.065),arm(.407,3.866),.075,dark);
        g.beam(arm(.39,3.814),arm(.451,4.167),.073,dark);
        g.beam(arm(.414,3.861),arm(.443,4.106),.042,lamp,.097);
      }
      g.beam(at(x-.49,4.133,z+.078),at(x+.49,4.133,z-.078),.179,lamp,.123);
      g.beam(at(x-.508,4.225,z+.081),at(x+.508,4.225,z-.081),.195,dark,.073);
    }
    // Three-point timber stays on the younger trees along the red lane.
    for (const [x,z] of [[978.26,194.77],[985.02,193.84],[992.32,193.53],[998.93,194.76]]) {
      drum(x+.132,z-.079,1.936,.172,.234,dark);
      for (let i=0; i<3; i++) {
        const a=x+i*2*Math.PI/3;
        bark.strut(at(x+1.196*Math.cos(a),-.47,z+1.196*Math.sin(a)),at(x+.132,1.986,z-.079),.093,5);
      }
    }
    for (const [x,z] of [[941.16,224.89],[951.09,223.49],[960.86,223.04],[969.42,217.72],
      [977.85,212.88],[986.41,212.21],[994.06,211.33],[1002.4,209.55]]) {
      const h=x<956 ? .289 : .683;
      g.box([.252,h+.46,.252],at(x,(h-.46)/2,z),dark);
      g.box([.239,.244,.239],at(x,h+.107,z),lamp);
      g.box([.325,.094,.325],at(x,h+.259,z),pale);
    }
    for (const layer of [shade,leaf,blue,jade,lime,bark]) layer.flush();
    return group();
  },
};
