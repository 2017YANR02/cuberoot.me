import { between, length, localFace, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { anchor, safeSegments, sourceGuard } from './space-shanghai-qiantan-riverfront-public-safe';
import { hydrangeas } from './space-shanghai-friendship-garden-blooms';
import { Plants, leaf, type Species } from './space-xuhui-botany';
import { offset, tau } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';
import { heading, polar, polar3, segmentDistance } from './space-xuhui-survey';

// Local XZ metres from the mapped path junction shared with the river walk.
// The KPF aerial shows an open plaza inside the northern bridge loop, denser
// groves east of the walk and a clearing in front of the long hall.
// https://www.kpf.com/project/qiantan-media-port
// https://www.oldkids.cn/blog/view.php?bid=1254797
// https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2025/178/342021.html
// https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2026/43/351183.html
// Plant positions, shade-tree species and furniture dimensions are estimates.
const local = ([x,z]: Point): Point => [x-anchor[0], z-anchor[1]];
const seats = [
  [8.1,21.27,0], [22.24,16.23,Math.PI], [36.7,-13.53,Math.PI-.303],
  [64.7,-18.65,-.325], [16.73,-53.3,Math.PI*.608],
];
const sides = [-1,1];

function inside(x: number, z: number, ring: Plan) {
  let hit = false;
  for (let i=1; i<ring.length; i++) {
    const [u,v] = ring[i-1], [s,t] = ring[i];
    if ((v>z)!==(t>z) && x<u+(z-v)*(s-u)/(t-v)) hit=!hit;
  }
  return hit;
}

function nearLine(x: number, z: number, line: Plan, radius: number) {
  for (let i=1; i<line.length; i++) {
    const a = line[i-1], b = line[i];
    if (Math.min(a[0],b[0])>x+radius || Math.max(a[0],b[0])<x-radius ||
        Math.min(a[1],b[1])>z+radius || Math.max(a[1],b[1])<z-radius) continue;
    if (segmentDistance(x,z,a,b)<radius) return true;
  }
  return false;
}

function furniture(p: Plot) {
  p.surface('teak','wood',0xb37c52,.03,.62,.018);
  p.surface('graphite','steel',0x435052,.34,.49,.024);
  p.surface('stone','pavers',0xbab5a7,.04,.84,.025);
  p.paint('diffuser',0xffdaa0,.01,.53,1.17);
  for (const [x,z,a] of seats) {
    p.box('stone',x,.023,z,3.08,.138,1.5,a);
    p.bench(x,.092,z,a,2.54);
    const at = localFace(x,z,a);
    for (const side of sides) {
      const [u,v] = offset(x,z,a,side*.96,.254);
      p.box('graphite',u,.721,v,.068,.444,.073,a);
      const [s,t] = offset(x,z,a,side*.96,-.217);
      p.box('diffuser',s,.268,t,.101,.045,.107,a);
      const end = side*1.08;
      p.beam('graphite',at(end,.55,-.202),at(end,.742,-.224),.038,6);
      p.beam('graphite',at(end,.742,-.224),at(end,.806,-.172),.038,6);
      p.beam('graphite',at(end,.806,-.172),at(end,.806,.188),.038,6);
      p.beam('graphite',at(end,.806,.188),at(end,.55,.188),.038,6);
    }
    for (const y of [.728,.899]) {
      const [u,v] = offset(x,z,a,0,.187);
      p.box('teak',u,y,v,2.54,.144,.067,a);
    }
  }
}

// Low turf hummocks terminate below the existing grass plane. Keep the
// surface variation under nine centimetres and outside all paved areas.
function verge(p: Plot, x: number, z: number, size: number) {
  const phase = tau*p.random(), h = .052+.035*p.random();
  const edge = (t: number) => polar3(x,z,size*(.84+.085*Math.cos(3*t+phase)+.07*Math.sin(5*t)),t,-.02);
  for (let i=0; i<11; i++) {
    p.tri('turf',[x,h,z],edge(tau*i/11),edge(tau*(i+1)/11));
  }
}

// The distant trees retain taper and branch forks but use fewer leaf sprays.
// Alternating upright and spreading crowns break up the long river silhouette.
function canopy(p: Plot, plants: Plants, x: number, z: number, h: number, r: number, species: Species) {
  const angle = p.random()*tau, tile = leaf[species];
  const fork = polar3(x,z,h*.03,angle,h*(.304+.08*p.random()));
  p.taper('bark-ridge',[x,-.096,z],fork,h*.038,h*.021,6);
  for (let j=0; j<6; j++) {
    const t = angle+j*2.4, high = j===5;
    const tip = polar3(x,z,high ? r*.16 : r*(.5+.17*p.random()),t,h*(high ? .815 : .48+.051*j));
    p.taper('bark-ridge',fork,tip,h*.013,h*.004,4);
    for (let i=0; i<4; i++) {
      const a = -t+i*1.612+.4*p.random();
      const span = r*(1.09+.34*p.random());
      plants.spray(tile,'tree',tip[0],tip[1]-r*.32,tip[2],span,
        high ? h*.296 : h*(.234+.134*p.random()),a,r*(.29+.51*p.random()),
        (p.random()-.5)*.54,[Math.sin(t)*.66,high ? 1 : .46,Math.cos(t)*.66]);
    }
  }
}

export const friendshipGarden: ShanghaiSite = {
  key: 'qiantanFriendshipGarden', ways: [], requires: [865188886],
  build(lots,material,font,roads,map) {
    const p = new Plot(material,font,0,0,'Qiantan Friendship Park woodland');
    // Both the bootstrap green footprint and the Blender lawn are at -0.75.
    p.g.group.position.set(anchor[0],-.75,anchor[1]);
    const plants = new Plants(p);
    const hall = lots.get('way/'+sourceGuard.neighbour)!.points.map(local);
    const park = map?.find(s => s.id==='way/'+sourceGuard.park)?.points.map(local);
    // Include unnamed spurs as well as the two main routes. Filter by
    // segment bounds, since a long straight can cross the whole site.
    const paths = roads.filter(r => r.points.some(([x,z],i) => {
      if (!i) return false;
      const [u,v] = r.points[i-1];
      return Math.min(u,x)<anchor[0]+155 && Math.max(u,x)>anchor[0]-30 &&
        Math.min(v,z)<anchor[1]+120 && Math.max(v,z)>anchor[1]-155;
    })).map(r => ({ id:r.id, line:r.points.map(local), half:r.width/2, bridge:r.bridge }));
    const paved = safeSegments.map(s => [...s.points,s.points[0]]);
    // Keep the actual paved shapes, not rectangular stand-ins. Only high
    // leaves can reach over the path. The adjacent hall is independently
    // authored so its reserve includes the outermost sprays and wind.
    const clear = (x: number, z: number, radius: number, spread = radius) => {
      if (inside(x,z,hall) || nearLine(x,z,hall,sourceGuard.expandedBuildingClearance+spread+.24)) return false;
      if (park && (!inside(x,z,park) || nearLine(x,z,park,spread))) return false;
      if (paved.some(line => inside(x,z,line) || nearLine(x,z,line,radius))) return false;
      if (paths.some(r => nearLine(x,z,r.line,r.half+(r.bridge ? spread+.21 : radius)))) return false;
      return seats.every(([u,v]) => Math.hypot(x-u,z-v)>1.73+radius);
    };
    furniture(p);
    p.surface('bark-ridge','bark',0x655342,.01,.94,.006);
    p.surface('turf','verge',0x577444,0,.96,.006);
    const trunks: Plan = [];
    // Preserve the existing pair at (34,12) and (34,30), the stone
    // court and the two planted bands. Frame the open sides of the roof.
    const trees = [
      [6.2,11.7,10.1,3.5], [12.4,13.8,8.4,3.05], [18.3,11.9,10.6,3.8],
      [25.6,10.8,9.4,3.3], [7.8,27.1,7.8,2.84], [13.5,24.9,10.4,3.61],
      [22.6,26.2,9.7,3.51], [27.9,33.1,8.59,2.92], [40.6,10.74,8.72,2.88],
      [43.8,16.2,10.8,3.98], [41.8,29.1,10.2,3.78], [50.1,32.7,8.78,3.11],
      [52.1,14.2,11.82,3.87], [56.8,19.4,9.1,2.84], [54.2,27.8,8.6,2.93],
    ];
    for (const [i,[x,z,h,r]] of trees.entries()) {
      if (!clear(x,z,1.1,2.16*r)) continue;
      plants.tree(i%3===1 ? 'lime' : i%3===2 ? 'plane' : 'camphor',x,0,z,h,r,false,i<8);
      trunks.push([x,z]);
    }
    // Irregular stands separated by open lawn. Leave the bridge landing,
    // the existing bike lane tree rows and the west entry axis unobstructed.
    const stands = [
      [47,-122,13,12,13], [81,-93,24,11,23], [91,-68,17,8,11],
      [119,-76,14,27,26], [46,-57,20,19,32], [23,-32,11,17,16],
      [67,-35,24,12,21], [82,-10,17,13,18], [44,.2,25,9,25],
      [13,4,9,5,6], [55,5,9,7,9], [122,5,10,14,13], [118,34,9,14,9],
      [9,39,15,11,15], [33,40,16,7,13], [5,76,17,13,20], [31,81,12,16,17],
    ];
    for (const [cx,cz,rx,rz,count] of stands) {
      const a = p.random()*tau;
      for (let i=0; i<count; i++) {
        const t = a+i*2.4, d = Math.sqrt((i+.4)/count);
        const x = cx+Math.cos(t)*d*rx+p.random()*2-1, z = cz+Math.sin(t)*d*rz+p.random()*2-1;
        const h = 6.84+5.2*p.random(), r = h*(.269+.127*p.random());
        if (x<7-.205*z || (x>92 && x<112 && z>-40 && z<7)) continue;
        if (Math.abs(x-34)<7 && Math.abs(z-21)<13) continue;
        if (!clear(x,z,2.48,1.87*r) || trunks.some(q => length([x,z],q)<4.54)) continue;
        trunks.push([x,z]);
        canopy(p,plants,x,z,h,r,i%5<2 ? 'camphor' : i%5===2 ? 'lime' : 'plane');
      }
    }

    const bloom = hydrangeas(p,plants);
    // Follow the sides of the existing garden approach and the branches
    // of way/1038601332. Leave a gap at every junction and bench.
    function border(a: Point, b: Point, half: number, foreground: boolean) {
      const angle = heading(a,b), span = length(a,b);
      const pitch = foreground ? .596 : .843;
      for (const sign of sides) {
        for (let t=.68; t<span-.5; t+=pitch) {
          const bend = Math.sin(.39*t+sign)+.53*Math.sin(t*.74);
          if (!foreground && bend<-.78) continue;
          const h = .61+.17*p.random()+.069*bend;
          const d = half+.84+.19*bend+.11*p.random();
          const [x,z] = offset(...between(a,b,t/span),angle,p.random()*.17,sign*d);
          if (!clear(x,z,.87*h) || trunks.some(q => length(q,[x,z])<.76)) continue;
          const hue = Math.floor(t*(foreground ? .34 : .246)+sign+4)%4;
          bloom(x,z,h,hue,foreground && x>15.7);
          const [u,v] = offset(x,z,angle,.24,sign*(.69+.16*bend));
          if (clear(u,v,.82)) plants.bush(u,0,v,.574,h+.16+.15*bend,p.random()<.35);
        }
      }
    }
    const path = safeSegments.find(s => s.id==='garden-path')!;
    const centre = (path.z0+path.z1)/2;
    border([2.31,centre],[path.x1-.75,centre],(path.z1-path.z0)/2,true);
    const spur = paths.find(r => r.id===1038601332)?.line;
    if (spur) for (let i=1; i<spur.length; i++) {
      if (spur[i-1][0]>-.1) border(spur[i-1],spur[i],1,false);
    }

    // Wrap the ends of the existing clipped borders, allowing for both
    // of the older tree trunks on the garden court's north and south.
    for (const sign of sides) {
      for (let i=0; i<17; i++) {
        const x = 25.66+Math.max(0,i-2)*.83;
        const z = 21+sign*(9.1+.31*Math.cos(.8*i)-Math.max(0,2-i)*1.06);
        if (Math.abs(x-34)<.96 || !clear(x,z,.79)) continue;
        if (i<2) bloom(x,z,.73,i+1,true);
        else if (i%4===0) bloom(x,z,.82,i%3,false);
        else plants.bush(x,0,z,.68,.62+.29*Math.sin(.48*i),i%3===0);
      }
    }

    // A low verge ties together the two original rows of cycleway trees.
    // Reopen it at the path junction rather than crossing the riding line.
    const cycle = paths.find(r => r.id===sourceGuard.cycle)?.line;
    if (cycle) for (let i=1; i<cycle.length; i++) {
      const a = cycle[i-1], b = cycle[i];
      if (a[1]<-35 || b[1]>7) continue;
      for (const sign of sides) {
        for (let j=0; j<34; j++) {
          const d = 2.85+.79*Math.sin(j*.37+sign)+p.random()*.53;
          const [x,z] = offset(...between(a,b,(j+.5)/34),heading(a,b),0,sign*d);
          if (!clear(x,z,.97)) continue;
          if (j%4===0) plants.bush(x,0,z,.74,.63+.34*p.random(),j%3===0);
          else plants.tuft(j%3 ? leaf.silver : leaf.panicle,x,0,z,.93,.31+.33*p.random(),4);
          if (j%2===0) verge(p,x,z,.94);
        }
      }
    }

    // Perennial drifts start below the lawn and taper to short blades.
    // Concentrate detail along the walk, keeping the hall forecourt clear.
    for (const [x,z] of trunks) {
      const near = segmentDistance(x,z,[4,19],[44,21])<16;
      if (clear(x,z,2.96)) verge(p,x,z,2.93);
      const n = near ? 58 : 10;
      const a = tau*p.random();
      for (let j=0; j<n; j++) {
        const f = Math.sqrt((j+.5)/n);
        const [u,v] = polar(x,z,.36+(near ? 3.92 : 3)*f,a+j*2.4);
        if (!clear(u,v,.77) || (u>26 && u<38 && Math.abs(v-21)<8.1)) continue;
        const tile = f<.68 ? leaf.privet : near && j%5===2 ? leaf.panicle : leaf.blade;
        plants.tuft(tile,u,0,v,.53+.37*p.random(),(.74-.5*f)*(.8+.56*p.random()),near ? 3 : 2);
      }
    }
    // Soften the setback between the stone edge and the taller flowers.
    // Vary the clump width without placing a stem on a flagstone.
    for (const sign of sides) {
      for (let x=3; x<path.x1-.68; x+=.226) {
        const edge = sign<0 ? path.z0 : path.z1;
        const z = edge+sign*(.36+.063*Math.cos(1.3*x)+.12*p.random());
        if (!clear(x,z,.29)) continue;
        plants.tuft(leaf.blade,x,0,z,.34+.1*p.random(),.16+.17*p.random(),3,.19);
      }
    }
    plants.flush();
    return p.finish();
  },
};
