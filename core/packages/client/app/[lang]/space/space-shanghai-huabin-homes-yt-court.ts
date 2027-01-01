import { DodecahedronGeometry } from 'three';
import { between, block, front, length, localFace, offsetPoint, scaled, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import { yingtaiApron } from './space-shanghai-huabin-homes-yt';
import {
  yingtaiApproach, yingtaiCheeks, yingtaiCourtKey, yingtaiDrive, yingtaiDriveLevel, yingtaiBooth,
  yingtaiCourtPoint, yingtaiCourtSize, yingtaiFlare, yingtaiFlareBeds,
  yingtaiGrass, yingtaiIsland, yingtaiLights, yingtaiLodge, yingtaiPool, yingtaiRamp, yingtaiRearWing, yingtaiRoundel,
  yingtaiSchoolBump, yingtaiSchoolLane, yingtaiTurn, yingtaiTurnGrade, yingtaiTurnSides,
  yingtaiShore, yingtaiShoreLevel, yingtaiTreeHeight, yingtaiTrees, yingtaiWalks, yingtaiWaterBeds,
} from './space-shanghai-huabin-homes-yt-court-plan';
import { yingtaiBump, yingtaiEntrance } from './space-shanghai-huabin-homes-yt-gate';
import { yingtaiShopFront } from './space-shanghai-huabin-homes-yt-lodge';
import { yingtaiRiver, yingtaiSouth } from './space-shanghai-huabin-homes-yt-plan';
import { yingtaiBeds } from './space-shanghai-huabin-homes-yt-turf';
import { yingtaiPaths } from './space-shanghai-huabin-homes-yt-walks';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { longruiBearing, longruiMap, longruiOrigin, longruiSouth } from './space-shanghai-huabin-neighbors-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The public references span 2011–2025. See huabin-homes.md for the
// landmarks fixing the routes. Plant species and precise stems are
// estimates based on canopy cover. No photographs are packaged.
const towers = [...yingtaiSouth,...yingtaiRiver];
const anchor = longruiMap([[110,107]])[0];
const local = ([x,z]: Point): Point => [x-anchor[0],z-anchor[1]];
const point = ([x,y,z]: Vec3): Vec3 => [x-anchor[0],y+.65,z-anchor[1]];
const axis = localFace(...local(longruiOrigin),longruiBearing);
const at: Face = (u,y,v) => axis(u,y+.65,v);

function materials({g,finish}: ReturnType<typeof block>) {
  const city = civicFinishes(finish);
  const batch = (name:string) => new Members(g,city(name));
  const m = {
    stone:new Members(g,exteriorFinish(finish('Gate stone',0xaa927b,.046,.788,.054),'cladding')),
    warm:batch('cream-limestone'), fascia:batch('dark-teak'),
    pane:batch('olive-smoke-glass'), bronze:batch('dark-bronze'), steel:batch('charcoal'),
    lamp:batch('amber-light'), yellow:batch('tactile-yellow'), paint:batch('road-white'),
    road:batch('warm-grey-asphalt'), red:batch('red-canvas'),
  };
  return { city,m };
}
type Palette = ReturnType<typeof materials>['m'];
type Trees = ReturnType<typeof neighboringTrees>;

function pathLights(m:Palette) {
  for (const [x,z] of yingtaiLights.map(local)) {
    const p = (y:number):Vec3 => [x,y,z];
    m.bronze.strut(p(-.127),p(.296),.181,7);
    m.lamp.strut(p(.296),p(.541),.18,7);
    box(localFace(x,z,longruiBearing),m.steel,0,.573,0,.197,.066,.197);
  }
}

function pond({g}: ReturnType<typeof block>,city:ReturnType<typeof civicFinishes>,trees:Trees) {
  const outline = yingtaiPool.map(local);
  const centre = local(longruiMap([[125.19,84.736]])[0]);
  const inner = scaled(outline,.942,centre);
  const terrace=yingtaiShoreLevel+.65,water=terrace-.102;
  const coping=city('cream-limestone');
  g.extrude({points:outline,holes:[inner]},-.395,terrace+.037+.395,coping);
  g.extrude({points:inner},-.331,water+.331,city('garden-water'));
  // The two low planting pockets straddle the rim. Their elliptical
  // fronts follow the curve and leave the middle of the terrace open.
  for (const {points,centre} of yingtaiWaterBeds) {
    const outer=points.map(local),c=local(centre),core=scaled(outer,.841,c);
    g.extrude({points:outer,holes:[core]},water-.194,.493,coping);
    g.extrude({points:core},water-.193,.436,city('boxwood'));
    trees.plants.bush(c[0],terrace+.131,c[1],.755,.731);
    for (const j of [2,10]) {
      const [x,z]=between(c,core[j],.717);
      trees.plants.bush(x,terrace+.146,z,.396,.385);
    }
  }
  // The north lip against the plaza stays open. On the far bank use
  // irregular stones set partly under the water and small clipped shrubs.
  for (let i=yingtaiShore.length-1;i<outline.length;i++) {
    const a = inner[i], b = inner[(i+1)%inner.length];
    const count = Math.round(length(a,b)/.911);
    for (let j=0;j<count;j++) {
      const [x,z] = between(a,b,(j+.5)/count);
      const s = i*31+j*123;
      const r = .584+.149*Math.sin(s);
      const stone = new DodecahedronGeometry(r).scale(1.267,.632+.179*Math.sin(s+1),.931).rotateY(s);
      g.add(stone,s%5===1 ? city('concrete') : coping,[x,water+.052+.051*Math.cos(s),z]);
    }
    if (i%3===1) {
      const [x,z] = between(centre,outline[i],1.117);
      trees.plants.bush(x,-.071,z,.831,.854,i%5===0);
    }
  }
}

function schoolDrive(m:Palette) {
  const {v}=yingtaiSchoolBump;
  const road:Face=(x,y,z=0)=>at(x,yingtaiDriveLevel+y,z);
  yingtaiBump(road,m,yingtaiSchoolLane(v),yingtaiSchoolBump);
  const point=(u:number,z:number)=>road(yingtaiSchoolLane(z)+u,.013,z);
  for (let i=-4;i<=5;i++) if (i) {
    const z=v+i*5.45, a=z-1.168, b=z+1.168;
    m.yellow.quad(point(-.081,b),point(.081,b),point(.081,a),point(-.081,a));
  }
  for (const s of [-1,1]) {
    const mark=(u:number,d:number)=>point(s*(1.34-u),v+3.24-s*d);
    m.paint.quad(mark(-.087,.379),mark(.087,.379),mark(.087,-1.241),mark(-.087,-1.241));
    m.paint.triangle(mark(.327,.379),mark(-.327,.379),mark(0,1.238));
  }
}

function roundLawn(m:Palette) {
  const {half,north,south,radius}=yingtaiCourtSize;
  const circle = yingtaiRoundel.map(local);
  const centre = between(circle[0],circle[16],.5);
  const trim = scaled(circle,1.046,centre);
  const ring = scaled(circle,.993,centre);
  for (let i=0;i<circle.length;i++) {
    const j = (i+1)%circle.length;
    const p = ([x,z]:Point):Vec3 => [x,yingtaiDriveLevel+.671,z];
    m.paint.quad(p(ring[i]),p(ring[j]),p(trim[j]),p(trim[i]));
  }
  // The pale inlays turn at the entrance axis. Clip each diagonal
  // z = peak - |x| against both the paving and the round lawn.
  for (let i=-2;i<=4;i++) {
    const peak=i*3.154, start=Math.max(0,peak-south), end=Math.min(half,peak+north);
    const span=(l:number,r:number)=>{
      if (r<=l) return;
      for (const s of [-1,1]) {
        const corner=(x:number,d:number):Vec3=>{
          const z=Math.max(-north,Math.min(south,peak-x+d));
          const [a,b]=local(yingtaiCourtPoint(s*(peak+d-z),z));
          return [a,yingtaiDriveLevel+.663,b];
        };
        const h=s*.067;
        m.warm.quad(corner(l,h),corner(r,h),corner(r,-h),corner(l,-h));
      }
    };
    const det=2*(radius+.085)**2-peak*peak;
    if (det<0) span(start,end);
    else {
      span(start,Math.min(end,(peak-Math.sqrt(det))/2));
      span(Math.max(start,(peak+Math.sqrt(det))/2),end);
    }
  }
}

function courtMarkings(m:Palette) {
  const rim = yingtaiDrive.map(local), closed = [rim[rim.length-1],...rim,rim[0]];
  const kerb = rim.map((_,i) => offsetPoint(closed,i+1,.134));
  const edge = ([x,z]:Point):Vec3 => [x,yingtaiDriveLevel+.661,z];
  for (let i=1;i<rim.length;i++) {
    const j = (i+1)%rim.length;
    if (yingtaiDrive[i][1]>12623.4 && yingtaiDrive[j][1]>12623.4) continue;
    if (length(yingtaiTurn[0],yingtaiDrive[i])<.001) continue;
    m.paint.quad(edge(rim[i]),edge(kerb[i]),edge(kerb[j]),edge(rim[j]));
  }
  const stripe=(x:number)=>at(x,yingtaiDriveLevel+.019,40.1515);
  const other=(x:number)=>at(x,yingtaiDriveLevel+.019,40.0485);
  const dash=(x:number)=>m.yellow.quad(stripe(x-.958),stripe(x+.958),other(x+.958),other(x-.958));
  for (let j=0;j<11;j++) dash(74.6+3.92*j);
  for (let j=0;j<8;j++) dash(141.3+4.678*j);
  roundLawn(m);
  schoolDrive(m);
}

function borders(trees: Trees) {
  const edge = (u:number,v:number,x:number,z:number,count:number,r:number,h:number) => {
    for (let i=0;i<count;i++) {
      const t = i/(count-1), k = i*1.338+u;
      const [a,,b] = at(u+t*(x-u)+.073*Math.sin(k),0,v+t*(z-v)+.128*Math.cos(k));
      trees.plants.bush(a,-.084,b,r*(.885+.129*Math.cos(k)),h*(.881+.163*Math.sin(k)),i%7<2);
    }
  };
  edge(73.6,44.92,110.7,45.3,21,1.23,.83);
  edge(43.8,44.2,57.2,44.9,11,.997,.638);
  edge(127.7,70.1,132.6,69.4,5,1.12,.826);
  edge(114.5,82.1,115.1,89.4,6,1.037,.784);
  edge(119.4,64.3,122.7,71.5,6,1.084,.891);
  edge(121.63,76.83,118.6,78.1,5,.836,.735);
  edge(128.55,76.83,131.6,78.1,5,.794,.813);
  edge(115.9,54.7,116.4,65,9,.91,.572);
  edge(138.1,59.3,136.7,65.6,7,.81,.639);
  edge(50.6,69,50.2,81.3,8,1.204,.854);
  edge(3.86,44.21,3.47,28.95,11,1.17,.97);
  edge(26.9,29.1,27.7,41.4,9,1.04,.87);
  edge(12.4,49.7,7.4,54.1,5,1.431,1.214);
  edge(118.3,24.3,118.9,32.4,8,.896,1.16);
  edge(135.8,33.66,146.3,33.92,8,1.073,.886);
  edge(54.89,100.3,56.83,126.4,24,.826,.987);
  edge(56.98,128.8,58.25,149.6,20,.647,.857);
  edge(58.83,153.87,60.83,179.71,22,.608,.924);
  edge(66.04,148.8,68.23,145.22,5,1.168,1.127);
  edge(69.43,145.02,75.63,141.19,8,1.218,1.171);
  edge(64.97,131.1,68.66,134.29,5,1.145,.904);
}

export const huabinYingtaiCourt: ShanghaiSite = {
  key:yingtaiCourtKey, ways:[], requires:[longruiSouth,...towers.map(b => b.way)],
  build(lots,material,font) {
    const site = block('Yingtai south grounds',anchor,lots,material), {g} = site;
    const { city,m } = materials(site);
    const trees = neighboringTrees(material,font,'Yingtai south canopy');
    const paved = [yingtaiPool,yingtaiIsland,yingtaiTurn,yingtaiFlare].map(ring=>ring.map(local));
    for (const {points,y,material:name} of [...yingtaiWalks].sort((a,b) => b.y-a.y)) {
      const surface = points.map(local);
      for (const plot of yingtaiBeds(surface,paved))
        g.extrude(plot,-.379,y+.65+.379,city(name));
      paved.push(surface);
    }
    for (const path of yingtaiPaths) {
      const surface = path.map(local);
      for (const plot of yingtaiBeds(surface,paved)) g.extrude(plot,-.379,.299,city('park-paving'));
      paved.push(surface);
    }
    for (const p of [...towers.map(yingtaiApron),yingtaiApproach,yingtaiLodge,yingtaiRearWing]) paved.push(p.map(local));
    for (const bed of yingtaiBeds(yingtaiGrass.map(local),paved)) g.extrude(bed,-.443,.363,city('park-grass'));
    for (const [a,b,c] of [...yingtaiRamp,...yingtaiCheeks]) m.road.triangle(point(a),point(b),point(c));
    const walk = new Members(g,city('park-paving'));
    for (const [a,b,c] of [...yingtaiTurnGrade,...yingtaiTurnSides]) walk.triangle(point(a),point(b),point(c));
    walk.flush();
    g.extrude({points:yingtaiIsland.map(local)},-.403,yingtaiBooth.base+.65+.403,m.stone.material);
    yingtaiEntrance(at,m,g,font,trees);
    pathLights(m);
    yingtaiShopFront(site,front(local(yingtaiLodge[0]),local(yingtaiLodge[1])),m,font);
    pond(site,city,trees);
    for (const {points,centre} of yingtaiFlareBeds) {
      const outer=points.map(local), c=local(centre), inner=scaled(outer,.856,c);
      g.extrude({points:outer,holes:[inner]},-.372,.608,city('cream-limestone'));
      g.extrude({points:inner},-.339,.518,city('boxwood'));
      trees.plants.bush(c[0],.157,c[1],.938,.756);
      for (const j of [2,9]) {
        const [x,z]=between(c,inner[j],.742);
        trees.plants.bush(x,.151,z,.486,.461,j===2);
      }
    }
    courtMarkings(m);
    borders(trees);
    yingtaiTrees.forEach((p,i) => {
      const [x,z] = local(p), h = yingtaiTreeHeight(i);
      trees.tree([x,-.08,z],h,3.94+.688*Math.sin(i*109),i%5===0 ? 7 : 5,true);
      if (i%3!==2) trees.plants.bush(x,-.082,z,1.174+.216*(i%4),.692+.129*(i%3),i%6===4);
    });
    for (const a of Object.values(m)) a.flush();
    return site.group().add(...trees.finish());
  },
};
