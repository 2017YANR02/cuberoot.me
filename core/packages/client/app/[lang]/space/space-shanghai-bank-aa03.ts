import type { BufferGeometry } from 'three';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { riverFinish } from './space-bund-river-finish';
import { block, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The view west of No. 16 is open grass. The dense strip and the taller,
// narrow trees follow the inland bend. Keep the cross path and the landing
// clear. Plant centres are estimates from the orthophoto and station aerial.
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214336/439044
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://www.openstreetmap.org/way/298135192
const centre: Point = [-2980,9700];
const north = 18.2, south = 115;
const cycle: Plan = [[28,north],[27.7,21],[23.9,32.7],[21.4,45.1],[21.4,57.9],
  [22.6,66.5],[23.3,71],[36,99.4],[49.92,south]];

// The two short extensions butt against the actual skew end sections of
// the track at No. 16. The station, benches and intermediate path already
// belong to the station model. Route 441860473 backs the wider cycle lane.
const upstream: Plan = [[-15,north],[-14.23,22.2],[-12.86,26.4],[-10.78,30.3],
  [-9,34.21],[-7.96,37.2],[-7.42,39.7],[-7.302599,42.434595]];
const downstream: Plan = [[.284677,74.60499],[1.8,77.63],[3.91,81.21],[6.34,85.33],
  [8.48,89.33],[10.03,93.12],[10.85,97.05],[10.56,101.02],[9.81,106.2],[9.55,109.62],[10.24,112.6],[12,south]];

export const bankAA03: ShanghaiSite = {
  key: 'bankAA03', ways: [],
  build(lots,material) {
    const {g,finish,group} = block('Yaohua riverside grove at station 16',centre,lots,material);
    const track = new Members(g,exteriorFinish(finish('Red running surface',0x974e43,.015,.88,.017),'tarmac'));
    const graphite = new Members(g,finish('Cycle lane and lamp housings',0x383334,.06,.79,.009));
    const trim = new Members(g,finish('Path edges',0xb1ada5,.035,.74,.025));
    const glow = new Members(g,finish('Recessed lamps',0xffe4b6,.06,.32,2.04));
    const bark = new Members(g,finish('Forked trunks',0x60523e,.004,.94,.014));
    const shade = new Members(g,huangpuParkFinish(finish('Deep canopy',0x375b37,.004,.92,.027),'shrub'));
    const leaf = new Members(g,huangpuParkFinish(finish('Upper canopy',0x688744,.004,.91,.032),'shrub'));
    const mature = new Members(g,plantMaterial(finish('Evergreen sprays',0xd2e4b3,0,.91,.018)));
    const lawn = new Members(g,riverFinish(finish('Lawn at the landing',0x718f45,.009,.94,.026),'grass'));

    function path(line: Plan, lane: boolean) {
      const paving = lane ? graphite : track;
      const point = (i: number, side: number, edge = 0, buried = false): Vec3 => {
        const [x,z] = line[i];
        const gap = line===upstream ? line.length-1-i : i;
        const t = lane ? 1 : Math.min(1,gap/3);
        const width = lane ? 2.36 : 1.04+.785*t;
        const inset = lane ? .18 : .165*t;
        const stripeHalf = lane ? .0465 : .031+.0095*t;
        const d = side*(edge ? width-inset+edge*stripeHalf : width);
        const [a,b] = z===north || z===south ? [x-d,z] : gap===0 && !lane ?
          [x-.95874186*d,z+.28427811*d] : offsetPoint(line,i,d);
        const y = lane ? .053 : -.036+.106*t;
        const paint = lane ? .011 : .031-.019*t;
        return [a,buried ? -.27 : y+(edge ? paint : 0),b];
      };
      for (let i=1;i<line.length;i++) {
        paving.quad(point(i-1,1),point(i,1),point(i,-1),point(i-1,-1));
        for (const s of [-1,1]) {
          const a = s===1 ? i-1 : i, b = s===1 ? i : i-1;
          paving.quad(point(a,s,0,true),point(b,s,0,true),point(b,s),point(a,s));
          trim.quad(point(a,s,1),point(b,s,1),point(b,s,-1),point(a,s,-1));
        }
      }
    }
    path(upstream,false);
    path(downstream,false);
    path(cycle,true);

    // Flat heads as seen beside the benches, with the light facing the
    // surface of the path. Bases extend into the existing grass plane.
    for (const [x,z,dir] of [[-46.4,27,-1],[-39.7,59,-1],[-35,77,-1],[-29.4,100,-1],
      [-14.15,31,1],[-10.45,43.61,1],[7.1,80,-1],[15.45,104,-1],[29.5,26,-1],
      [25.47,53,-1],[32.37,81,-1],[47.9,106,-1]]) {
      graphite.strut([x,-.3,z],[x,4.03,z],.107,6);
      graphite.strut([x,-.22,z],[x,.28,z],.176,6);
      g.box([.67,.104,.187],[x+.262*dir,4.05,z],graphite.material);
      g.box([.423,.038,.144],[x+.344*dir,3.981,z],glow.material);
    }

    // A cluster of offset lobes retains a silhouette below the cutout
    // texture's mip limit. Small lobes sit above each of the lateral forks.
    function head(mid: Vec3, r: number, h: number, a: number, core: Members, rnd: () => number, small: boolean) {
      const [x,y,z] = mid;
      const ring = (t: number, f: number, v: number): Vec3 =>
        [x+r*f*Math.cos(t),y+h*v,z+r*f*Math.sin(t)];
      const base = ring(a+2.9,.12,-.94), peak = ring(a+.1,.19,.99);
      base[1] = Math.max(-.32,base[1]);
      const low: Vec3[] = [], high: Vec3[] = [];
      for (let i=0;i<5;i++) {
        const t = a+2*Math.PI*i/5;
        low.push(ring(t,.86+.27*rnd(),(small ? -.21 : -.48)+.37*rnd()));
        if (!small) high.push(ring(t+.41,.58+.32*rnd(),.29+.33*rnd()));
      }
      for (let i=0;i<5;i++) {
        const j = (i+1)%5, top = small ? low : high;
        shade.triangle(base,low[i],low[j]);
        if (!small) core.quad(low[i],high[i],high[j],low[j]);
        core.triangle(top[i],peak,top[j]);
      }
    }

    const sprayNormals: Vec3[] = [];
    function crown(x: number, z: number, h: number, slender = false) {
      let seed = Math.round(4729*x+53921*z);
      const rnd = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const a = rnd()*Math.PI*2, light = rnd() < (slender ? .53 : .32);
      const spread = slender ? .209+.046*rnd() : .46+.111*rnd();
      const r = Math.min(h*spread, (z-north)*.81, (south-z)*.81);
      const rise = h*(slender ? .76 : .62), foot = h-rise;
      const dx = (rnd()-.5)*r*.34, dz = (rnd()-.5)*r*.31;
      const at = (angle: number, span: number, level: number): Vec3 => [
        x+dx*level+r*span*Math.cos(angle),foot+rise*level,z+dz*level+r*span*Math.sin(angle)];
      const fork: Vec3 = [x,.74*foot,z];
      bark.strut([x,-.32,z],fork,.038*h,5);
      bark.strut(fork,at(a,0,.56),.024*h,3);
      const core = light ? leaf : shade;
      head(at(a,0,.574),r*(slender ? .75 : .736),rise*.447,a,core,rnd,false);
      for (let i=0;i<3;i++) {
        const angle = a+2.094*i+.21*rnd();
        const branch = at(angle,slender ? .326 : .522,.245+.102*i+.047*rnd());
        bark.strut(fork,branch,h*.015,3);
        head(branch,r*(slender ? .49 : .57),rise*(.26+.08*rnd()),angle,i===2 && rnd()>.57 ? leaf : core,rnd,true);
      }
      const count = slender ? 20 : 29;
      for (let i=0;i<count;i++) {
        const t = a+i*2.39996, u = (i+rnd())/count;
        const flared = slender ? 1-u*.75 : Math.sin(Math.PI*(.09+.85*u));
        const span = flared*(.71+.24*rnd());
        const tip = at(t,span+.185,u+.049);
        const stem = at(t-.172,span*.38,u*.718-.034);
        const width = r*(.237+.141*rnd())*(slender ? 1.2-.67*u : 1);
        const skew = .76*(rnd()-.5);
        const move = (p: Vec3, d: number): Vec3 => [p[0]-d*Math.sin(t),p[1]+d*skew,p[2]+d*Math.cos(t)];
        const ny = 1.46*u-.48, radial = Math.sqrt(1-ny*ny);
        sprayNormals.push([Math.cos(t)*radial,ny,Math.sin(t)*radial]);
        mature.quad(move(stem,-width),move(tip,-width),move(tip,width),move(stem,width),.002,.995,.445,.005);
      }
    }

    // Individual centres keep a clear window across the lawn towards the
    // glass lounge. Heights, crown spread and planting density are estimates.
    const broadleaf: Vec3[] = [
      [-41,25,8.9],[-31,23,7.5],[-23,26,10.2],[-27,32,8.7],[-19,34,8.8],
      [-34,38,8.3],[-26,39,8.9],[-16,42,7.82],[-37,31,6.15],[-42,38,7.64],
      [-5,24,9.79],[1,26,10.6],[9,24,7.8],[16,27,9.1],[22,23,6.62],
      [-4,32,8.6],[3,34,10.8],[12,32,10.9],[18,36,8.11],[9,39,8.3],[1,39,6.44],
      [-33,61,7.76],[-25,65,8.21],[-17,66,6.9],[-10,69,6.53],[-5,72,5.77],
      [-35,68,8.75],[-29,73,8.21],[-20,74,7.18],[-31,81,6.47],
      [-22,88,7.6],[-12,84,8.8],[-4,82,8.42],[1,89,7.1],[2,97,11.16],
      [-7,94,10.75],[-13,100,9.53],[-3,102,10.75],[-7,108,8.2],[5,108,8.5],
      [11,76,6.77],[14,81,7.5],[18,88,8.8],[17,96,8.21],[20,104,8.9],
      [16,110,8.11],[24,97,9.45],[25,109,7.43],[31,106,8.65],[34,111,6.68],
      [34,23,7.8],[32,32,9.18],[30,40,8.24],[38,45,9.64],[34,52,9.31],
      [28,61,7.79],[38,65,10.22],[33,73,8.29],[42,78,7.9],[41,87,8.2],
      [49,91,7.93],[46,100,8.3],[54,103,7.94],[57,110,7.5],
      [27.81,47.86,7.69],[34.56,58.66,8.11],[41.59,72.75,9.69],[17.86,30.58,7.31],
    ];
    const spires: Vec3[] = [
      [37.4,28,11.1],[38,35,12.65],[36,40,10.03],[41.66,52,12.83],[40,58,11.94],
      [44,63,13.21],[46,69,10.67],[49,74,12.61],[52,80,13.25],[54,86,11.1],
      [56,91,10.3],[59,96,13.38],[62,102,12.5],[66,108,11.8],[69,112,10.6],
      [20,76,9.91],[22,81,11.74],[24,86,13.65],[27,91,11.54],[29,96,12.74],
      [32,100,11.14],[36,105,10.7],[40,110,11.46],[31.4,66.2,11.58],
    ];
    for (const [x,z,h] of broadleaf) crown(x,z,h);
    for (const [x,z,h] of spires) crown(x,z,h,true);

    // Individual grass banks die into the original park plane on all
    // four sides. The notch between the west lawns follows the diagonal
    // walk 1382603246. Keep the river-facing meadow low and unobstructed.
    function bank(rows: [z:number, west:number, east:number][], divisions: number, height: number) {
      const stripes: Vec3[][] = [];
      for (let i=0;i<rows.length;i++) {
        const [z,left,right] = rows[i], strip: Vec3[] = [];
        for (let j=0;j<=divisions;j++) {
          const u=j/divisions, x=left+u*(right-left);
          const edge=Math.sin(Math.PI*u)*Math.sin(Math.PI*i/(rows.length-1));
          const rise=.72+.32*Math.sin(.243*x+.157*z)+.19*Math.cos(.32*x-.18*z);
          strip.push([x,-.133+edge*height*rise,z]);
        }
        stripes.push(strip);
      }
      for (let i=1;i<stripes.length;i++) for (let j=1;j<=divisions;j++) {
        const u=stripes[i-1], v=stripes[i];
        lawn.quad(u[j-1],v[j-1],v[j],u[j]);
      }
    }
    bank([[18.26,-47.45,-17.3],[24,-47.4,-16.1],[31,-47,-13.2],[36,-45.7,-11.18],
      [40,-44.8,-9.96],[45,-43.6,-9.6],[49,-42.6,-9.33],[54,-41.29,-8.8],
      [58,-40.34,-8.43],[63,-39.1,-7.4],[69,-37.6,-5.75],[74.2,-36.43,-3.7],
      [77.4,-35.7,-11.2],[81.5,-34.6,-21.8],[85.4,-33.71,-31.52]],10,.33);
    bank([[80,-8.35,.3],[84,-18.4,2.93],[88,-28.9,5.02],[91,-32.2,6.51],
      [95,-31.6,7.84],[99,-30.41,8.23],[104,-29.2,7.51],[109,-27.91,7.16],
      [112,-27.26,7.34],[114.9,-26.55,8.85]],10,.47);
    bank([[18.26,-12.48,24.8],[22.5,-11.49,24.13],[27,-9.74,22.55],
      [31,-7.16,21.03],[35,-6.14,19.99],[39.8,-4.61,19.05]],8,.85);
    bank([[76,4.18,22.01],[81,7.06,24.45],[86,9.55,26.65],[91,12.1,28.61],
      [96,13.34,30.96],[101,12.94,33.27],[106,12.1,37.48],
      [111,12.51,41.9],[114.9,15.12,45.57]],6,.69);
    bank([[18.26,31.35,39.34],[24,30.26,40.54],[29,28.28,41.34],[33,27.44,42.03],
      [39,26.21,43.08],[45,24.77,43.97],[53,24.88,45.38],[59,25.18,46.1],
      [67,26.31,49.86],[72,27.38,52.38],[78,30.24,55.45],[85,33.61,58.83],
      [92,36.41,62.23],[99,40.57,65.83],[106,46.4,69.47],[114.9,54.38,73.88]],6,.78);

    // Low plants along the foot of the taller trees. Each patch leaves
    // the intervening lawn and the approach to the landing open.
    let seed = 865188876;
    const random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for (const [cx,cz,rx,rz,count] of [
      [-39,30,4.8,5.8,9],[-23,33,3.4,5.1,6],[-31.2,68,2.81,7.73,10],
      [-19.74,71.97,4.74,2.56,7],[-6.72,90.12,4.61,3.2,7],[.57,104,4.03,6.19,6],
      [20.9,89.36,2.4,6.71,7],[35.8,46.41,4.81,8.74,8],[42.9,74.28,3.62,7.2,7],
    ]) {
      for (let i=0;i<count;i++) {
        const t = 2.4*i, k=Math.sqrt((i+.23)/count);
        const x=cx+rx*k*Math.cos(t), z=cz+rz*k*Math.sin(t);
        const r=1.27+random()*.85, height=.63+random()*.58;
        head([x,.094,z],r,height,t,random()<.57 ? shade : leaf,random,true);
        for (let j=0;j<3;j++) {
          const a=t+2.09*j, c=Math.cos(a), s=Math.sin(a);
          const p = (d:number,v:number): Vec3 => [x+c*d-s*v,.04+height*d/r,z+s*d+c*v];
          sprayNormals.push([c*.8,.6,s*.8]);
          mature.quad(p(0,-.5),p(r,-.5),p(r,.5),p(0,.5),.002,.995,.445,.005);
        }
      }
    }

    // Feather each lobe's normals across its own shared ring vertices.
    // The trunk and path batches deliberately keep their hard edges.
    function soften(mesh: BufferGeometry) {
      const {position:p,normal:n} = mesh.attributes;
      const averages = new Map<string,Vec3>();
      const key = (i: number) => [p.getX(i),p.getY(i),p.getZ(i)].join('/');
      for (let i=0;i<p.count;i++) {
        const k = key(i), sum = averages.get(k) ?? [0,0,0];
        sum[0]+=n.getX(i); sum[1]+=n.getY(i); sum[2]+=n.getZ(i);
        averages.set(k,sum);
      }
      for (let i=0;i<p.count;i++) {
        const [x,y,z] = averages.get(key(i))!;
        const length = Math.hypot(x,y,z);
        n.setXYZ(i,x/length,y/length,z/length);
      }
    }
    for (const m of [track,graphite,trim,glow,bark,lawn]) m.flush();
    mature.flush(mesh => {
      const n = mesh.attributes.normal;
      sprayNormals.forEach((normal,j) => {
        for (let i=0;i<6;i++) n.setXYZ(j*6+i,...normal);
      });
    });
    shade.flush(soften);
    leaf.flush(soften);
    return group();
  },
};
