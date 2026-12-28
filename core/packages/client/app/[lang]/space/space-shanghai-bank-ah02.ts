import { DoubleSide } from 'three';
import { block, between, length, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Houtan Park, between the inner purification channel and the river bend.
// OSM ways 71118319 and 406951617, clipped to 8220..8290 in the city grid.
// https://www.openstreetmap.org/way/406951617
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214313/439036
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214313/439037
// https://www.turenscape.com/en/news/detail/327.html
// https://sh.people.com.cn/n2/2020/1021/c134768-34364041.html
// The aerial shows three riverside copses, two sunny openings and a path
// bending round the pond. Deck sections and planting heights are estimated.
const river: Plan = [
  [-31.045255,0],[-34.1,13.5],[-33.4,21.1],[-29.7,28.6],[-25.3,32.3],
  [-19.3,35.5],[-4.9,39.9],[-1.6,57.2],[-6.1,70],
];
const pond: Plan = [[12.069,0],[14.4,7.1],[9.3,21.4],[8.6,38.9]];
const left: Plan = [
  [4.4,0],[7.52,8.9],[6.91,11.7],[4.02,19.7],[4.27,28.3],[4.12,36.7],
  [4.44,41.23],[6.78,44.073],[10.25,45.76],[20.12,48.31],[25.05,48.84],
  [32.35,48.53],[41.12,46.94],
];
const right: Plan = [
  [8.2,0],[11.55,8.9],[10.83,11.7],[7.92,19.7],[8.07,28.3],[7.92,36.7],
  [8.32,39.54],[9.29,40.55],[11.61,42.01],[20.68,44.42],[25.07,45.02],
  [31.87,44.74],[40.46,43.12],
];
const at = ([x,z]:Point, y:number): Vec3 => [x,y,z];
const tau = Math.PI*2;

export const bankAH02: ShanghaiSite = {
  key: 'bankAH02', ways: [],
  build(lots,material) {
    const { g, group, finish } = block('Houtan wetland river bend',[-3450,8220],lots,material);
    const ground = -1.002-g.group.position.y, deck = -.16-g.group.position.y;
    const iron = new Members(g,finish('Pale steel balustrade',0xb6b5a6,.54,.363,.16));
    const oak = new Members(g,finish('Weathered walkway boards',0xb4936d,.014,.815,.091));
    const bark = new Members(g,finish('Bark and shadow joints',0x5e4935,.01,.914,.021));
    const rock = new Members(g,finish('River cobbles',0x8e8771,.008,.9,.027));
    const green = (name:string,color:number) => {
      const m = bedding(finish(name,color,.009,.896,.026));
      m.side = DoubleSide;
      return new Members(g,m);
    };
    const deep = green('Wet woodland shade',0x224737);
    const mid = green('Leafy shoots',0x467441);
    const sun = green('Willow tips',0x8aab4c);
    const straw = green('Bronze sedges',0xb59b56);
    const silk = green('Reed panicles',0xf0dba3);
    let seed = 406951617;
    const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const sign = () => rand()*2-1;

    // The deck approaches from AH01 and turns east at the pond outlet.
    // Follow each mitre with the boards so the open joints radiate round
    // the bend. There is a barrier only on the pond side.
    const balustrade: Plan = [];
    for (let i=1;i<left.length;i++) {
      const a = left[i-1], b = left[i], c = right[i-1], d = right[i];
      const p = (t:number,s:number) => between(between(a,b,t),between(c,d,t),s);
      const support = deck-.041;
      bark.quad(at(a,support),at(b,support),at(d,support),at(c,support));
      bark.quad(at(a,ground),at(b,ground),at(b,support),at(a,support));
      bark.quad(at(c,support),at(d,support),at(d,ground),at(c,ground));
      if (i===left.length-1) bark.quad(at(b,ground),at(d,ground),at(d,support),at(b,support));
      const panels = Math.round((length(a,b)+length(c,d))/.682);
      for (let k=0;k<panels;k++) {
        const x = p(k/panels,0), y = p(k/panels,1);
        const u = p((k+.968)/panels,0), v = p((k+.968)/panels,1);
        const mat = rand()<.142 ? rock : oak;
        mat.quad(at(x,deck),at(u,deck),at(v,deck),at(y,deck));
        mat.quad(at(x,deck),at(y,deck),at(y,support-.006),at(x,support-.006));
      }
      const r = p(0,1-.17/length(a,c)), s = p(1,1-.17/length(b,d));
      balustrade.push(r);
      if (i===left.length-1) balustrade.push(s);
      const posts = Math.ceil(length(r,s)/2.146);
      for (let k=0;k<posts;k++) {
        const foot = between(r,s,i===1 && k===0 ? .25/s[1] : k/posts);
        iron.strut(at(foot,support-.016),at(foot,deck+1.052),.067);
      }
    }
    const end = balustrade[balustrade.length-1];
    iron.strut(at(end,deck-.057),at(end,deck+1.052),.067);
    for (const h of [.308,.613,.825,1.04]) {
      const rail = balustrade.map(p=>at(p,deck+h));
      const half = h>1 ? .0395 : .009;
      const p = (i:number,j:number):Vec3 => {
        const [x,y,z] = rail[i];
        const [u,,v] = rail[Math.min(i+1,rail.length-1)];
        const [a,,b] = rail[Math.max(0,i-1)];
        const offset = j%4<2 ? -half : half, norm = Math.hypot(u-a,v-b);
        return [x+(i ? offset*(v-b)/norm : offset),y+((j+3)%4<2 ? half : -half),z-(i ? offset*(u-a)/norm : 0)];
      };
      for (let i=1;i<rail.length;i++) {
        for (let j=0;j<4;j++) iron.quad(p(i-1,j),p(i,j),p(i,j+1),p(i-1,j+1));
      }
    }

    // Return the final 8.5 m of
    // decking to just above the park foot surface, leaving the posts
    // vertical and the bottom of the foundation on city ground.
    for (const part of [iron,oak,bark,rock]) part.flush(geometry => {
      const p = geometry.getAttribute('position');
      for (let i=0;i<p.count;i++) {
        const x = p.getX(i), y = p.getY(i);
        if (x>32 && y>ground+.01) {
          const d = x-32-.17*(47-p.getZ(i));
          p.setY(i,y-.566*Math.min(1,Math.max(0,d/8.6)));
        }
      }
      geometry.computeVertexNormals();
    });

    // Raise the riparian fringe above the underlying park mesh (-.75 m)
    // with a shallow crossfall to the river (-.50 m). Retain the mudflat
    // opening before the narrow spit. Neither bank extends onto the water.
    function margin(path:Plan, side:number) {
      const line = (i:number,x:number,y:number):Vec3 => [path[i][0]+side*x,y,path[i][1]];
      for (let i=1;i<path.length;i++) {
        const u = i-1;
        const bed = (m:Members,x:number,y:number,w:number,h:number) => {
          const a=line(u,x,y),b=line(i,x,y),c=line(i,w,h),d=line(u,w,h);
          if (side>0) m.quad(a,b,c,d); else m.quad(d,c,b,a);
        };
        bed(rock,.083,ground,.083,.163);
        bed(rock,.083,.163,.742,.27);
        bed(mid,.742,.27,side===1 ? 2.85 : 1.71,-.063);
        bed(mid,side===1 ? 2.85 : 1.71,-.063,side===1 ? 2.85 : 1.71,ground);
      }
    }
    margin(river,1);
    margin(pond,-1);

    // Continue AH01's willow berm down to the park surface, using its
    // cross section at the cut and a buried toe at the south end.
    const berm: Plan = [
      [-31.043,-.318],[-29.37223,.0418],[-26.245255,.619604],[-18.645255,.17029],
      [1.55,.126],[4.15,.178],[8.294,.104],[12.045,-.319],
    ];
    for (let j=1;j<berm.length;j++) {
      const slope = (i:number,t:number):Vec3 => {
        const [x,y] = berm[i];
        return [x+t*(x>0 ? 1.69 : -1.754),y+(ground-y)*t,7.831*t];
      };
      (j===1 || j===6 ? bark : j===4 ? deep : mid).quad(
        slope(j-1,0),slope(j-1,1),slope(j,1),slope(j,0));
    }

    // Lobes follow their own branch tips. Offset the ridges, split the
    // outer silhouette, and layer the lit and shaded faces on each lobe.
    const shift = (p:Vec3,a:number,r:number,h:number):Vec3 =>
      [p[0]+r*Math.cos(a),p[1]+h,p[2]+r*Math.sin(a)];
    function tuft(base:Vec3, r:number, h:number, tint:number, hanging:boolean, count:number) {
      const theta = rand()*tau;
      const top = shift(base,theta,r*.267,h);
      const crown:Vec3[] = [], skirt:Vec3[] = [];
      const pale = tint===0 ? mid : sun;
      const low = tint===2 ? mid : deep;
      for (let i=0;i<count;i++) {
        const a = theta+(i+sign()*.142)*tau/count;
        skirt.push(shift(base,a,r*(.68+.32*rand()),h*(.187+sign()*.147)));
        crown.push(shift(top,a+.127,r*(.494+.214*rand()),-h*(.31+.197*sign())));
      }
      for (let i=0;i<count;i++) {
        const j = (i+1)%count;
        const a=skirt[i], b=skirt[j], c=crown[i], d=crown[j];
        const colour = rand()<.44 ? low : mid;
        low.triangle(base,a,b);
        colour.quad(a,c,d,b);
        (rand()<.78 ? pale : mid).triangle(top,d,c);
        if (hanging && i%2===0) {
          const angle = theta+tau*i/count;
          const tip = shift(a,angle,.11*r,-h*(.185+rand()*.369));
          const elbow = shift(a,angle,.14*r,-h*.113);
          mid.triangle(a,elbow,b);
          pale.triangle(elbow,tip,b);
        }
      }
    }
    // Locations follow visible breaks in the canopy. The row to the south
    // passes behind the timber turn and includes the old park seed at
    // (-3415.1,8276.9). Crown radii stay on land and within this reach.
    function tree(x:number,z:number,h:number,r:number,tint:number,willow=false) {
      const heel: Vec3 = [x,ground,z], angle = rand()*tau;
      const fork = shift(heel,angle,r*.098,h*.316);
      const peak = shift(fork,angle+.613,r*.074,h*.314);
      // Sweep a flared root with a horizontal lower cut. Extend the
      // branch ends beyond the fork before tapering inside each lobe.
      const extend = (a:Vec3,b:Vec3,t:number):Vec3 =>
        [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
      for (let j=0;j<6;j++) {
        const a = j*tau/6, b = (j+1)*tau/6;
        bark.quad(shift(heel,a,.022*h,0),shift(fork,a,.013*h,.16),
          shift(fork,b,.013*h,.16),shift(heel,b,.022*h,0));
      }
      bark.strut(extend(fork,peak,-.081),extend(fork,peak,1.097),.023*h,5);
      const arms = willow ? 6 : 5;
      for (let i=0;i<arms;i++) {
        const a = angle+tau*(i+.19*sign())/arms;
        const joint=shift(fork,a,r*.228,h*(.094+.054*sign()));
        const tip=shift(joint,a+.191*sign(),r*(.276+.1*sign()),h*(.138+.083*sign()));
        bark.strut(extend(fork,joint,-.186),extend(fork,joint,1.131),.017*h);
        bark.strut(extend(joint,tip,-.146),extend(joint,tip,1.156),.012*h);
        const rad = r*(.52+.101*sign());
        tuft(tip,rad,h*(.306+.061*sign()),tint,willow,8);
        const shoot = shift(tip,a-.41,.59*rad,h*.094);
        bark.strut(extend(tip,shoot,-.113),extend(tip,shoot,1.113),.0078*h);
        tuft(shift(shoot,a,0,-.024),.601*rad,h*.192,tint===2 ? 1 : tint,willow,5);
      }
      tuft(peak,.658*r,.383*h,tint,willow,8);
    }
    tree(-24.19,5.84,9.22,4.08,2,true);
    tree(-13.44,6.78,13.27,4.91,0);
    tree(-3.11,5.24,10.94,3.47,1);
    tree(-18.21,13.32,11.56,4.776,1);
    tree(-7.84,15.93,14.58,4.893,0);
    tree(-14.96,21.21,12.46,4.583,1);
    tree(-5.62,24.69,11.42,3.812,2);
    tree(-23.31,24.39,9.77,3.572,2,true);
    tree(-14.02,28.53,12.68,3.417,0);
    tree(-5.46,33.41,8.042,2.773,1);
    tree(4.45,54.59,9.64,3.475,2,true);
    tree(11.8,56.24,12.94,4.261,0);
    tree(20.36,54.26,10.71,3.734,1);
    tree(27.04,56.2,13.96,4.319,0);
    tree(34.9,56.9,11.93,4.76,1);
    tree(3.16,61.68,8.44,3.2,1,true);

    // Low thickets on the wooded bank give way to tawny sedges on the
    // open point. Leave a gap in the reeds at the small sandy inlet.
    const shrubs: Plan = [
      [-24,5],[-19.6,4.5],[-11,4.88],[-4.22,6.66],[-16,11.24],
      [-8.5,12.7],[-1.4,13.2],[-7.4,18.72],[-16,21],[-22.84,23],
      [-15.19,27.46],[-9,26.21],[-1,25.1],[-4.93,32.52],[-.54,35.09],
      [4.89,56.1],[10.2,54.1],[16.78,55.63],[23.09,56.9],[30,54.74],[37.48,56.73],
    ];
    for (const [x,z] of shrubs) {
      tuft([x,ground,z],2.82+rand()*1.25,1.211+rand()*1.46,rand()<.48 ? 0 : 1,false,7);
    }
    function reeds(x:number,z:number,r:number,h:number) {
      const base:Vec3 = [x,ground,z];
      // Overlapping fans fill the banks below the isolated tall plumes.
      // Their bases stay inside the clump, clear of the boardwalk.
      for (let j=0;j<12;j++) {
        const a = j*2.39996+rand();
        const heel = shift(base,a,.618*r,0);
        const b = shift(heel,a+1.571,.414*r,.027);
        const tip = shift(heel,a+.336*sign(),.668*r,(.42+rand()*.38)*h);
        (j%6===0 ? straw : j%3===0 ? sun : mid).triangle(heel,b,tip);
      }
      for (let j=0;j<7;j++) {
        const a = j*2.39996 + .7*sign();
        const heel = shift(base,a,r*rand()*.5,0);
        const stem = shift(heel,a,r*.391,h*(.611+.218*rand()));
        const tip = shift(stem,a,r*(.452+.321*rand()),(.036+.224*sign())*h);
        const l = shift(stem,a-1.571,r*.19,0), b = shift(stem,a+1.571,r*.19,0);
        const blade = rand()>.69 ? straw : rand()>.51 ? sun : mid;
        blade.triangle(heel,l,b);
        blade.triangle(l,tip,b);
        if (j%3===0) {
          const node = shift(stem,.843,.146,.308*h);
          const side = shift(node,2.01,.039,0);
          const head = shift(node,.843,r*.265,.194*h);
          const shoulder = shift(node,.843,.081,.114*h);
          straw.quad(heel,shift(heel,2.01,.041,0),side,node);
          silk.quad(node,shift(shoulder,2.41,.09,0),head,shift(shoulder,-.732,.09,0));
          silk.triangle(node,head,shift(shoulder,.843,.117,0));
        }
      }
    }
    const run = (path:Plan,t:number) => {
      const i = path.findIndex(p=>p[1]>=t);
      const [x,z] = path[i-1], [u,v] = path[i];
      return x+(u-x)*(t-z)/(v-z);
    };
    for (let k=0;k<35;k++) {
      const t = 1.71+1.931*k+.493*sign();
      if (t>10 && t<17) continue;
      // Widen the setback at the sharp return, where the next reed's tip
      // can be considerably closer to the river than its heel.
      const setback = t>29 && t<41 ? 4.33 : 2.12;
      reeds(run(river,t)+setback+.543*rand(),t,.712+.441*rand(),1.96+.978*rand());
    }
    for (let k=0;k<12;k++) {
      const z = 2.46+3.14*k;
      reeds(run(left,z)-1.813-rand()*.887,z,.702+.23*rand(),1.721+.92*rand());
    }
    for (const m of [iron,oak,bark,rock,deep,mid,sun,straw,silk]) m.flush();
    return group();
  },
};
