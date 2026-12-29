import { block, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The west end of Houtan ends at Nijiabang, rather than continuing over
// the inlet. The existing jog and cycle bridges are ~100 m farther east.
// https://sghexport.shobserver.com/html/baijiahao/2022/11/03/893818.html
// https://www.openstreetmap.org/way/484431111 (centreline, not in water mesh)
// https://www.openstreetmap.org/way/71118319 (Huangpu edge)
// https://expo.landscape.cn/project/detail/443.html
// https://www.51ldb.com/shsldb/xf/content/0189396b1ceec0010000df844d7e124a.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214313/439037
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214314/439037
// Stand edges and the pale openings through them follow the aerial.
// Estimate the bank section, maintenance path, individual crowns and heights.
const river: Plan = [[3.9,-10],[2.8,2.8],[.7,12.8],[.4,18.6],[-4.1,28.4],[-6.5,42.6],[-7,62]];
function line(points: Plan, z: number) {
  const i = points.findIndex((p,k) => k > 0 && z <= p[1]);
  const [x0,z0] = points[i-1], [x1,z1] = points[i];
  return x0 + (z-z0) * (x1-x0) / (z1-z0);
}
const shore = (z: number) => line(river,z);
const lip = 23.25, bend = shore(lip) + .024;
const north = (u: number) => 2.8 + (u-2.8)*11.9/115.6;
const south = (u: number) => lip + (u-bend)*(28-lip)/(50-bend);
const path: Plan = [[12,28.4],[12.8,30.7],[12.9,35.1],[11.8,42.6],[10,48.3],[11.7,52.3],[17.6,56.3],[24,60]];
const tau = 2*Math.PI;

export const bankAH03: ShanghaiSite = {
  key: 'bankAH03', ways: [],
  build(lots, material) {
    const {g,finish,group} = block('Nijiabang mouth woodland',[-3460,8300],lots,material);
    const point = (x: number, y: number, z: number): Vec3 => [x,y-g.group.position.y,z];
    const inlet = new Members(g, reflectivePool(finish('tidal inlet',0x637e79,.188,.261,.019)));
    const earth = new Members(g, exteriorFinish(finish('silt and crushed stone',0x91816a,.027,.91,.065),'tarmac'));
    const wood = new Members(g, finish('bark and timber edge',0x5b4634,.041,.86,.063));
    const meadow = new Members(g, bedding(finish('grassy berm',0x82994c,.014,.93,.067)));
    const low = new Members(g, bedding(finish('deep cover',0x254e35,.014,.94,.053)));
    const mid = new Members(g, bedding(finish('broadleaf canopy',0x4d793d,.018,.894,.056)));
    const high = new Members(g, bedding(finish('fresh growth',0x94af51,.013,.913,.059)));
    const leaf = new Members(g, plantMaterial(finish('outer twigs',0xb7d992,.009,.858,.026)));
    const straw = new Members(g, finish('reed heads',0xc7a665,.016,.851,.088));
    let seed = 484431111;
    const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const drift = () => random()*2-1;
    const radial = ([x,y,z]:Vec3, a:number, d:number, rise:number):Vec3 =>
      [x+d*Math.cos(a),y+rise,z+d*Math.sin(a)];

    // At this point the imported green stops on the north bank. The
    // unpolygonised reach lies over ordinary ground, at y=-1.002. Join the
    // surveyed Huangpu edge at its own level, with no overlapping water.
    const mouth: Plan = [[2.824,north(2.824)],[.724,12.8],[.424,18.6],[bend,lip],
      [50,28],[50,north(50)]];
    const base = -1.002;
    const center = point(22,-.5,15);
    for(let i=0;i<mouth.length;i++) {
      const [x,z]=mouth[i], [u,v]=mouth[(i+1)%mouth.length];
      const a=point(x,-.5,z), b=point(u,-.5,v);
      inlet.triangle(center,a,b);
      if(i!==3 && i!==5) inlet.quad(a,point(x,base,z),point(u,base,v),b);
    }
    // North side: low maintenance strip between trees and a reed shelf.
    const bands = [2.824,6.6,12.3,17.6,23.1,27.9,34.4,39.3,44.6,50];
    function northProfile(x:number): Vec3[] {
      const n = north(x), track = n-4.62+.37*Math.sin(x*.186);
      const toe = (z:number) => Math.max(x,shore(z)+.047);
      const q = (z:number,h:number) => point(toe(z),h,z);
      return [q(-10,base),q(-10,-.682),q(track-1.431,-.413),q(track-.968,-.388),
        q(track+.968,-.388),q(track+1.24,-.428),q(n-.753,-.392),q(n,-.479),q(n,base)];
    }
    function stitch(rows:Vec3[][], paints:Members[], reverse:boolean) {
      for(let i=1;i<rows.length;i++) for(let j=0;j<paints.length;j++){
        const a=rows[i-1][j],b=rows[i-1][j+1],c=rows[i][j+1],d=rows[i][j];
        if(reverse) paints[j].quad(d,c,b,a);
        else paints[j].quad(a,b,c,d);
      }
    }
    const terrace = bands.map(northProfile);
    stitch(terrace,[earth,meadow,low,earth,wood,meadow,earth,earth],false);
    for(const i of [0,terrace.length-1]){
      const cut=terrace[i];
      for(let j=1;j<cut.length-2;j++){
        const a=cut[j],b=cut[j+1],c=point(b[0],base,b[2]),d=point(a[0],base,a[2]);
        if(i) earth.quad(a,b,c,d);
        else earth.quad(b,a,d,c);
      }
    }

    // The south spit flares behind the first two kinks of the river.
    // A single piecewise section keeps each course joined along the curve.
    const toe = (z:number) => shore(z)+.049;
    const fan = [[bend,lip],[toe(28),28],[50,28]] as Plan;
    g.extrude({points:fan},base-g.group.position.y,-.46-base,meadow.material);
    // A worn apron where the narrow trail disappears into the reed bed.
    g.extrude({points:[[11.06,28.173],[10.68,27.12],[10.869,26.397],[11.94,26.134],
      [12.92,26.591],[13.16,27.188],[12.94,28.173]]},-.552-g.group.position.y,.119,earth.material);
    function southProfile(z:number):Vec3[] {
      const x=toe(z), w=line(path,Math.max(28.4,z));
      const t=Math.min(1,(z-28)/3);
      // Rise to AH04's 2.248 m timber walk at (-3436, .261, 8360).
      const ramp=Math.max(0,(z-48.3)/11.7);
      const p=(u:number,h:number) => point(u,-.46+(h+.46)*t+.477*ramp,z);
      const width=.94+.184*ramp;
      return [point(x,base,z),p(x,-.426),p(x+.88,-.392),p(x+2.382,-.248),
        p(w-2.65,-.126),p(w-width-.109,-.263),p(w-width,-.216),p(w+width,-.216),
        p(w+width+.109,-.263),p(w+4.579,-.081),p(30,-.113),p(40,-.352),p(50,-.861),point(50,base,z)];
    }
    const peninsula = [28,...path.map(p=>p[1])].map(southProfile);
    stitch(peninsula,[earth,earth,meadow,low,meadow,wood,earth,wood,meadow,mid,low,meadow,earth],true);
    const last=peninsula[peninsula.length-1];
    for(let i=1;i<last.length-2;i++){
      const a=last[i],b=last[i+1];
      earth.quad(a,point(a[0],base,60),point(b[0],base,60),b);
    }

    // Scalloped, asymmetric masses. Each lobe is a skewed six-sided
    // two-ring hull. Lit tips and shaded skirts meet on the same vertices.
    function tuft(center:Vec3,r:number,h:number,m:Members,count=6) {
      const angle=random()*tau;
      const top=radial(center,angle,r*.168,h*.917);
      const foot=radial(center,angle+2.13,r*.082,-h*.762);
      foot[1]=Math.max(foot[1],base-g.group.position.y);
      const edge:Vec3[]=[], shoulders:Vec3[]=[];
      for(let i=0;i<count;i++){
        const a=angle+(i+.16*drift())*tau/count;
        edge.push(radial(center,a,r*(.79+.31*random()),h*(-.194+.172*drift())));
        shoulders.push(radial(center,a+.349,r*(.533+.29*random()),h*(.355+.295*random())));
      }
      for(let i=0;i<count;i++) {
        const j=(i+1)%count;
        low.triangle(foot,edge[i],edge[j]);
        (i%4===1 ? mid : m).quad(edge[i],shoulders[i],shoulders[j],edge[j]);
        (i%3===2 && m!==low ? high : m).triangle(shoulders[i],top,shoulders[j]);
      }
    }
    function twigs(o:Vec3, angle:number,r:number,h:number) {
      const l=radial(o,angle-1.57,r*.357,.021),v=radial(o,angle+1.57,r*.357,-.05);
      const a=radial(l,angle,r*.861,h),b=radial(v,angle,r*.791,h*.887);
      leaf.quad(l,a,b,v,.002,.992,.444,.004);
    }
    function tree(x:number,z:number,h:number,r:number,spire=false) {
      const a=random()*tau,root=point(x,base,z);
      const joint=point(x,base+h*.391,z), head=radial(joint,a+.35,r*.114,h*.307);
      wood.strut(root,radial(joint,a,0,.416),h*.036,6);
      wood.strut(radial(joint,a,-.074,-.217),head,h*.021,5);
      const crown=spire?mid:random()<.47?mid:high;
      tuft(head,r*(spire?.68:.824),h*(spire?.379:.281),crown,7);
      for(let i=0;i<6;i++){
        const t=a+2.394*i, length=r*(.851-i*.059);
        const fork=radial(joint,t,length*.418,h*(.087+i*.025));
        const bud=radial(fork,t+.283*drift(),length*.62,h*(.052+i*.029));
        wood.strut(joint,radial(fork,t,.17,.083),h*.014);
        wood.strut(radial(fork,t,-.114,-.103),bud,h*.009);
        const b=spire?.571:.833;
        tuft(bud,r*b*(.821+.309*random()),h*(spire?.183:.197),i<2?mid:crown);
        for(let k=0;k<5;k++){
          const ang=t+k*1.257;
          twigs(radial(bud,ang,r*b*.398,h*(.028+.04*drift())),ang,r*.572,h*(.088+.122*random()));
        }
      }
    }

    // The open fan at the mouth breaks the two canopies. Stagger broad
    // crowns at the water, with taller, narrow trees behind the south bank.
    for(const [x,z,h,r,n] of [
      [10,-5.03,8.6,2.45,0],[17.86,-5.6,10.9,2.03,1],[25.12,-4.84,9.23,2.67,0],
      [34.38,-4.21,12.62,3.01,1],[40.1,-4.37,9.14,2.85,0],[46.53,-3.02,10.93,2.51,1],
      [2.72,33.84,10.23,3.435,0],[4.71,42.33,12.137,3.291,0],[-.09,48.27,7.63,2.473,0],
      [-1.322,55.11,8.721,2.691,0],[20.61,34.41,8.53,3.221,0],[28.4,35.91,12.8,3.147,1],
      [35.75,36.615,11.99,3.143,1],[43.29,35.46,9.84,3.752,0],
      [24.17,43.25,11.01,3.795,0],[32.83,44.92,14.127,3.148,1],[40.913,44.81,10.311,4.012,0],
      [18.939,51.68,9.878,3.722,0],[27.463,53.43,11.094,3.793,0],[36.473,54.412,12.879,3.324,1],
    ]) tree(x,z,h,r,!!n);

    // Former centroid tree at (-3415.9,8291.2). Lean the young crown
    // into the group, away from the boundary and the bank walk.
    const sapling=point(44.1,base,-8.8), knee=point(44.1,1.749,-8.8);
    wood.strut(sapling,knee,.214,6);
    for(let i=0;i<4;i++){
      const tip=point(43.72+i*.397,3.948+i*.643,-7.854+i*.361);
      wood.strut(point(44.113,1.396,-8.8),tip,.095);
      tuft(tip,1.224,1.421,i===3?high:mid);
    }
    for(let i=0;i<48;i++){
      const n=i%4===0;
      const z=n?-7.16+2.511*random():31.28+26.4*random();
      const x=n?7.43+39*random():i%4===1?shore(z)+3.33+2.073*random():line(path,z)+4.02+random()*24;
      const p=point(x,n?-.382:-.103,z);
      tuft(p,.799+1.172*random(),.487+.859*random(),i%3?mid:high,5);
    }

    // Individual tapering blades fold about a raised midrib. Vary both
    // the drift and the seed-head height across the tidal fringe.
    function reed(x:number,z:number,height:number) {
      const root=point(x,-.861,z);
      for(let i=0;i<8;i++) {
        const a=i*2.394+random(),h=height*(.42+random()*.633);
        const joint=radial(root,a,.113+.184*random(),h*.62);
        const tip=radial(joint,a,.234+.286*random(),h*.451);
        const l=radial(joint,a-1.57,.083,-.031),r=radial(joint,a+1.57,.083,-.031);
        const blade=i%3===0?mid:high;
        blade.triangle(root,joint,l);blade.triangle(root,r,joint);
        blade.triangle(l,joint,tip);blade.triangle(joint,r,tip);
      }
      const a=random()*tau;
      const bud=radial(root,a,.187,height*1.016);
      wood.strut(root,bud,.023,3);
      const spike=radial(bud,a,.167,.413);
      for(let k=0;k<5;k++){
        const p=radial(bud,k*tau/5,.066,.112), q=radial(bud,(k+1)*tau/5,.066,.112);
        straw.triangle(radial(bud,a,0,-.062),p,q);
        straw.triangle(p,spike,q);
      }
    }
    for(let i=0;i<49;i++){
      const u=4.72+random()*42.931;
      if(i%3===0) reed(u,north(u)-.822-random()*.838,1.354+random());
      else if(i%3===1) {
        // Keep the gravel apron open all the way to the end of the trail.
        const x=u>9.51 && u<14.54 ? u+6.87 : u;
        reed(x,south(x)+.969+random()*1.671,1.487+.941*random());
      }
      else {
        const z=29.028+29.33*random();
        reed(shore(z)+1.037+random()*.945,z,1.457+random()*.929);
      }
    }
    // Low, uneven hummocks at the river turn and loose edging on the
    // inside of the trail. Leave daylight between groups of taller reeds.
    for(let i=0;i<21;i++) {
      const z=30.51+1.336*i;
      const x=i%3 ? line(path,z)+2.234+.492*drift() : shore(z)+2.103;
      tuft(point(x,-.216,z),.612+.379*random(),.441+.524*random(),i%2?mid:high,5);
    }
    for(const x of [1.13,1.77,2.217,3.701,5.244,5.691,8.73,15.44,17.99,18.68,21.33,21.924]){
      reed(x,south(x)+.938+.352*random(),1.751+.717*random());
    }
    for(const batch of [inlet,earth,wood,meadow,low,mid,high,leaf,straw])batch.flush();
    return group();
  },
};
