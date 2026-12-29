import { block, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jingbin Apartments, east garden of plot 10-2. The completed court has
// sinuous walks and a green beside the market, in place of the play area
// drawn in the early site plan. Photographs 4 and 7 show the path fork,
// young staked trees and low groundcover along the market elevation.
// https://www.shzjy.com/Project/Info/10198
// https://www.shzjy.com/UploadFiles/2024-09-09/4mp37nsejfbwwxt8.jpg
// https://www.shzjy.com/UploadFiles/2024-09-09/7segdwyrv5tnyewq.jpg
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439049
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214330/439050
// Local metres. OSM 1269024700, 1269024701, 1269024703 and 1269024713
// are left to their respective towers and market. The Jiming tree row
// stops before footway 1315476086. Plant sizes and path lights estimated.
const anchor: Point = [-2625, 9335];
const at = (x: number, y: number, z = 0): Vec3 => [x,y,z];
const tau = Math.PI * 2;
type Tree = [x: number, z: number, height: number, radius: number];

export const bankAI02: ShanghaiSite = {
  key: 'bankAI02', ways: [],
  build(lots, material) {
    const { g, group, finish } = block('Jingbin east garden', anchor, lots, material);
    const m = {
      grass: new Members(g, bedding(finish('Garden turf', 0x587638, .012, .93, .023))),
      deep: new Members(g, bedding(finish('Understorey', 0x193e2e, .008, .942, .014))),
      green: new Members(g, bedding(finish('Camphor canopy', 0x406536, .006, .908, .017))),
      lime: new Members(g, bedding(finish('Young foliage', 0x7e983e, .005, .91, .026))),
      leaf: new Members(g, plantMaterial(finish('Perimeter sprays', 0xcce3a3, .005, .855, .018))),
      bark: new Members(g, finish('Bark and stakes', 0x624b38, .021, .882, .019)),
      walk: new Members(g, exteriorFinish(finish('Garden granite', 0xd2d1c9, .031, .733, .063), 'court')),
      iron: new Members(g, finish('Charcoal metal and drive', 0x424748, .24, .712, .039)),
      glow: new Members(g, finish('Opal path lamps', 0xffdc97, .055, .267, 2.543)),
    };
    const slab = (p: Plan, y: number, b: Members = m.grass) =>
      g.extrude({points:p}, -.241, y + .241, b.material);
    // One continuous lawn wraps the three inhabited sides of this court.
    // The west ends of both paths match the centre lines of the next lot.
    slab([[-50,-45],[-42,-45],[-39,-54.8],[-20.85,-54.8],[-20.85,-15.75],
      [34.2,-15.75],[42.4,-12],[43.7,-4.2],[40.8,1.7],[.86,1.7],[.86,16.85],
      [-12.4,16.85],[-12.4,15.64],[-47.5,15.64],[-50,11]], .075);
    const pave = (line: Plan, radius: number, level: number) => {
      const right = line.map((_,i) => offsetPoint(line,i,radius));
      const left = line.map((_,i) => offsetPoint(line,i,-radius));
      for (let i = 1; i < line.length; i++) {
        const point = (a: Point, y: number):Vec3 => [a[0],y,a[1]];
        const a = point(right[i-1],level), b = point(right[i],level);
        const c = point(left[i],level), d = point(left[i-1],level);
        m.walk.quad(a,b,c,d);
        m.walk.quad(a,point(right[i-1],-.09),point(right[i],-.09),b);
        m.walk.quad(d,c,point(left[i],-.09),point(left[i-1],-.09));
        if (i===1 && line[0][0]!==-50) m.walk.quad(d,point(left[0],-.09),point(right[0],-.09),a);
        if (i===line.length-1) m.walk.quad(b,point(right[i],-.09),point(left[i],-.09),c);
      }
    };
    pave([[-50,-36],[-46.2,-36],[-42.5,-35.24],[-38,-32.84],[-34,-30.46],
      [-30.67,-29.73],[-25.84,-29.73]],1.4,.115);
    pave([[-50,-10],[-46.17,-10],[-41.38,-11.62],[-36.24,-13.4],[-31.4,-13.5],
      [-25.8,-11.9],[-21,-10.19],[-17.44,-9.52],[19.22,-9.52],[32.36,-10.22],[40.82,-12.72]],1.4,.115);
    pave([[-26.1,-54.97],[-26.1,-29.2],[-26.69,-25.34],[-28.42,-19.23],
      [-28.1,-15.29],[-26.1,-12.12]],1.68,.128);
    pave([[-40.52,-33.49],[-42.59,-29.1],[-42.63,-24.2],[-40.53,-19.92],
      [-37.62,-17.08],[-32.82,-13.16]],1.16,.121);
    pave([[-28.76,-12.56],[-24,-8.49],[-20.2,-3.2],[-19.24,1.35],[-19.32,7.73],
      [-20.6,12.24],[-24.5,15.33]],1.65,.134);
    pave([[15.2,-9.65],[16.21,-6.34],[16.82,1.94]],1.85,.132);
    // Short flush aprons to the glazed doors, clear of the stone plinth.
    for (const z of [-35.35,-23.42]) pave([[-26.5,z],[-20.59,z]],1.04,.146);
    // Tree strips continue south of 6 and turn along Jiming. The break
    // in the southern verge is the entrance on the satellite photograph.
    slab([[2.42,18.63],[38.91,18.54],[43.23,20.15],[44.58,23.28],[40.62,25.98],
      [8.86,32.04],[2.5,30.54]],.082);
    slab([[29.15,-54.85],[39.57,-54.85],[47.73,-32.5],[49.56,-18.5],[49.56,31.67],
      [45.7,32.38],[45.36,19.9],[43.56,16.87],[43.56,-9.03],[39.2,-17.65]],.066);
    slab([[-49.84,51.22],[-35.46,48.01],[-34.27,54.96],[-49.84,54.96]],.059);
    slab([[-24.36,45.46],[44.55,30.32],[48.83,34.39],[48.53,41.78],[42.05,45.21],
      [3.66,53.93],[-22.17,54.9]],.061);
    // The darker service apron between the towers and the Deheng verge
    // leaves the centre of the drop-off and both pedestrian exits clear.
    slab([[-49.66,33.28],[-14.07,32.98],[-10.44,29.32],[-10.44,17.74],[-.37,17.74],
      [-.37,30.27],[3.07,33.64],[39.59,25.53],[43.86,27.65],[43.88,30.24],
      [-25.54,45.74],[-24.23,54.85],[-33.11,54.85],[-34.48,47.79],[-49.66,51.08]],.039,m.iron);
    for (let i=0;i<12;i++) {
      const x = -19.48 + i * 5.29, z = 43.98 - (x+19.48)*.22;
      m.walk.quad(at(x,.054,z),at(x+.084,.054,z-.018),at(x-.57,.054,z-2.99),at(x-.654,.054,z-2.972));
    }

    let state = 1269024713;
    const rand = () => ((state = (Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const vary = () => 2*rand()-1;
    const clumps = new Map<Members,number[][]>([[m.deep,[]],[m.green,[]],[m.lime,[]]]);
    // Round the light over each crown rather than smoothing unrelated
    // neighbouring trees. The lower ring stays broad in the shadows.
    function clump(b: Members, x: number, y: number, z: number, r: number, h: number, n=5) {
      const a = tau*rand(), tilt = vary()*.22;
      const lo: Vec3[] = [], hi: Vec3[] = [];
      for (let i=0;i<n;i++) {
        const angle = a + (i + .081*vary()) * tau / n;
        const w = (.83+vary()*.13)*r, d=(.714+vary()*.17)*r;
        lo.push([x + w*Math.cos(angle), y - h*(.292+vary()*.13), z + w*Math.sin(angle)]);
        hi.push([x + d*Math.cos(angle+.29), y + h*(.461+vary()*.122), z + d*Math.sin(angle+.29)]);
      }
      const bottom:Vec3 = [x-.55*tilt*r,y-h,z-.04*r], top:Vec3=[x+tilt*r,y+h,z+vary()*.18*r];
      for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        b.triangle(bottom,lo[i],lo[j]);
        b.quad(lo[i],hi[i],hi[j],lo[j]);
        b.triangle(top,hi[j],hi[i]);
      }
      clumps.get(b)!.push([x,y,z,r,h,n*12]);
    }
    function plant([x,z,h,r]:Tree, staked=false) {
      const a=rand()*tau, base=at(x,-.22,z);
      const fork=at(x+.048*r*vary(),h*.303,z+.061*r*vary());
      m.bark.strut(base,fork,.034*h,5);
      const leaf = rand()<.31 ? m.lime : m.green;
      for(let j=0;j<3;j++) {
        const w=j===0?.1:.47, t=a+j*2.34;
        const u=x+r*w*Math.cos(t), v=z+r*w*Math.sin(t);
        const y=(.742-j*.077+.036*vary())*h;
        m.bark.strut(fork,at(u,y,v),h*(j===0?.021:.015));
        clump(j===0 ? leaf : j===1 ? m.green : m.deep, u,y,v,
          r*(j===0?.867:.584+.083*vary()),h*(j===0?.241:.194+.022*vary()),j===0?6:5);
      }
      if(staked) for(let j=0;j<3;j++) {
        const t=a+j*tau/3;
        m.bark.strut(at(x+.735*Math.cos(t),.026,z+.735*Math.sin(t)),at(x,h*.245,z),.073);
      }
      for(let i=0;i<9;i++) {
        const t=a+2.4*i, u=Math.cos(t),v=Math.sin(t);
        const level=rand(),s=.863-level*.34;
        const shoot=(sign:number,dy:number):Vec3=>[
          x + r*((s+.171*dy)*u-.301*sign*v),
          h*(.559+.277*level+.144*dy),
          z + r*((s+.171*dy)*v+.301*sign*u),
        ];
        m.leaf.quad(shoot(-1,-1),shoot(-1,1),shoot(1,1),shoot(1,-1),.002,.994,.444,.006);
      }
    }
    const garden: Tree[] = [
      [-46.1,-40.82,7.28,2.91],[-39.7,-42.18,9.64,3.08],[-33.78,-49.01,8.72,3.28],
      [-31.93,-39.1,7.41,2.74],[-46.76,-30.2,6.48,2.1],[-37.65,-27.61,7.34,2.75],
      [-32.49,-23.32,9.72,3.12],[-46,-20.6,8.77,3.38],[-39.91,-15.46,5.72,1.83],
      [-23.24,-45.6,8.37,1.87],[-23.07,-39.76,5.43,1.38],[-23.28,-31.83,8.73,1.982],
      [-23.44,-19.35,8.92,2.042],[-46,-4.62,8.34,3.11],[-38.11,-7.01,9.74,3.29],
      [-31.58,-6.38,8.06,2.76],[-24.77,.02,6.58,2.34],[-41.57,9.55,9.78,3.406],
      [-31.27,6.72,10.66,3.61],[-24.71,12.42,6.93,1.87],[-14.29,1.91,8.76,3.17],
      [-8.09,8.93,8.81,3.31],[-2.82,4.08,6.58,2.55],
      [-16.56,-13.03,8.72,1.91],[-9.12,-13.19,8.67,2.01],[-2.61,-13.21,7.71,1.83],
      [6.37,-13.04,9.31,1.94],[13.42,-13.12,7.46,1.68],[21.26,-13.42,8.27,1.88],
      [28.51,-13.49,7.65,1.82],[-5.21,-4.25,7.81,2.35],[3.72,-3.58,9.6,3.14],
      [10.23,-3.03,8.76,2.73],[22.19,-4.57,8.34,2.67],[29.11,-4.1,8.91,2.84],
      [36.91,-3.71,7.38,2.74],
    ];
    garden.forEach(tree=>plant(tree,tree[0]>-25 && tree[0]<-22 && tree[1]<-18));
    const street: Tree[] = [
      [34.76,-51.71,8.81,2.73],[37.73,-43.68,9.37,3.09],[40.6,-34.92,9.14,2.891],
      [43.32,-26.75,8.27,3.137],[45.84,-18.45,9.76,2.871],[46.63,-7.2,8.76,2.882],
      [46.74,1.15,8.35,2.398],[46.69,10.1,7.64,2.193],[46.64,18.53,8.64,2.543],
      [47.16,26.14,8.67,2.242],[7.36,24.41,8.03,3.17],[14.09,24.72,9.09,3.41],
      [27.11,23.76,8.27,2.861],[36.29,22.33,7.85,2.626],[-44.23,52.2,7.27,2.21],
      [-38.52,51.66,9.52,2.763],
    ];
    for(let j=0;j<12;j++) {
      const x=-19.21+j*5.61;
      street.push([x,50.78- (x+19.21)*.216 + vary()*.74,8.67+vary()*1.79,3.36+.45*vary()]);
    }
    street.forEach(tree=>plant(tree));
    // Low clipped beds stop at the two doors, leaving the main grass
    // opening opposite the white-clad end of the community building.
    for(const [a,b] of [[-54.43,-36.78],[-34,-24.83],[-21.67,-16.45]]) {
      const n=Math.ceil((b-a)/1.56);
      for(let i=0;i<n;i++) clump(i%4===1?m.green:m.deep,-22.62,.381,(i+.5)*(b-a)/n+a,
        1.219+.144*vary(),.545+.086*vary(),4);
    }
    for(let i=0;i<16;i++) {
      const x=-20.78+i*4.101;
      clump(i%3 ? m.deep : m.green, x,.436,51.33-(x+19)*.215+vary()*1.251,2.489,.98+.21*vary(),4);
    }
    const lamps: Plan = [
      [-43.19,-37.68],[-34.6,-28.15],[-23.95,-48.53],[-24.08,-27.21],[-30.98,-11.43],
      [-21.57,5.57],[-14.5,-7.41],[1.34,-7.47],[19.65,-7.53],[34.1,-8.43],
      [41.07,-24.58],[44.73,6.21],[5.55,29.11],[-22.75,47.23],[11.9,39.66],[39.4,33.51],
    ];
    for(const [x,z] of lamps) {
      const h = x>40 || z>25 ? 3.68 : 1.012;
      drum(m.iron,at,x,z,-.174,h,.098,.081,5,false,false);
      drum(m.glow,at,x,z,h,h+.257,.132,.181,6,false,false);
      drum(m.iron,at,x,z,h+.257,h+.331,.214,.128,5);
    }
    for(const b of Object.values(m)) {
      const shapes=clumps.get(b);
      if(!shapes){ b.flush(); continue; }
      b.flush(geo=>{
        const p=geo.attributes.position, normal=geo.attributes.normal;
        let i=0;
        for(const [x,y,z,r,h,count] of shapes) {
          for(let k=0;k<count;k++,i++) {
            const u=(p.getX(i)-x)/r+.23*normal.getX(i);
            const v=(p.getY(i)-y)/h+.23*normal.getY(i);
            const w=(p.getZ(i)-z)/r+.23*normal.getZ(i);
            const len=Math.hypot(u,v,w);
            normal.setXYZ(i,u/len,v/len,w/len);
          }
        }
      });
    }
    return group();
  },
};
