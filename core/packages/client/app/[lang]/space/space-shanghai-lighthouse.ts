import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { counterclockwise, length, panel, sides, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { apartments, outside, sheet, type Plate } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { up } from './space-shanghai-tower-layout';
import survey from './space-shanghai-lighthouse.json';

export function lighthouse(lots:Lot,material:MaterialFactory) {
  const k=apartments('Binjiang lighthouse',[140.194,2576.751],lots,material);
  const {g,finish,post,trim,lamp}=k;
  const enamel=exteriorFinish(finish('red house',0xa12c2a,.383,.418,.196),'beacon');
  const ruby=finish('ruby diffuser',0xe3073e,.14,.277,1.81);
  const opal=finish('warm diffuser',0xfff5d5,.09,.343,1.65);
  const paint=exteriorFinish(finish('carmine stripes',0xbb1634,.291,.483,.155),'beacon');
  const ivory=exteriorFinish(finish('white stripes',0xf2f4ef,.239,.437,.252),'beacon');
  const cowl=finish('gunmetal',0x334252,.521,.326,.054);
  const blue=finish('lantern',0x536e7b,.71,.154,.105);
  const openings=new Members(g,blue);
  const taper=(p:Plate & {top?:number[][]},m:THREE.Material)=>{
    const ring=counterclockwise(p.xz as Plan),top=p.top as Plan;
    wall(g,ring,p.y[0],p.y[1],m,ring===p.xz?top:top.slice().reverse());
  };
  function band([lo,hi,r,R]:number[],m:THREE.Material) {
    g.add(new THREE.CylinderGeometry(R,r,hi-lo,48,1,true),m,[0,(lo+hi)/2,0]);
  }
  // The optical base is a tapered decagon enclosing four illuminated
  // diffusers. Above it the eight bands are opaque painted frusta.
  k.slab(survey.foot,cowl);
  survey.bands.forEach((p,i)=>band(p,i%2?opal:ruby));
  taper(survey.glass,k.rail);
  for(const h of survey.hoops)k.slab(h,k.alloy);
  for(const bar of survey.bars as Vec3[][])trim.chain(bar,.066);
  survey.shaft.forEach((p,i)=>band(p,i%2?ivory:paint));
  for(const [a,b,c,d] of survey.slits as Vec3[][]) {
    post.quad(a,b,c,d); post.quad(d,c,b,a);
    trim.chain([a,b,c,d],.041,4,true);
  }
  for(const bay of survey.balconies) {
    k.slab(bay.p,k.alloy);
    for(const h of bay.height)post.chain(bay.edge.map(p=>up(p,h)),.046,5,true);
    for(const p of bay.posts)post.strut(up(p,bay.p.y[1]),up(p,bay.height[2]),.057);
    for(const [a,b] of bay.braces as Vec3[][])trim.strut(a,b,.084,4,.096);
  }
  for(const light of survey.lights as Vec3[]) {
    g.add(new THREE.CylinderGeometry(.083,.109,.157,9),cowl,light);
    g.add(new THREE.CylinderGeometry(.074,.074,.027,9),opal,[light[0],light[1]+.083,light[2]]);
  }
  taper(survey.lantern,blue);
  for(const h of survey.rims)post.chain(survey.lantern.xz.map(p=>up(p,h)),.073,4,true);
  for(const p of survey.lantern.xz)post.strut(up(p,survey.lantern.y[0]),up(p,survey.lantern.y[1]),.043);
  for(const dome of survey.cap)band(dome,cowl);
  g.add(new THREE.CircleGeometry(.081,24).rotateX(-Math.PI/2),cowl,[0,survey.cap[3][1],0]);
  for(const run of survey.vane as Vec3[][])post.chain(run,.039,6);
  const [a,b]=survey.vane[1] as Vec3[];
  const c:Vec3=[a[0]*.738+b[0]*.262,a[1]+.137,a[2]*.738+b[2]*.262];
  const d:Vec3=[c[0],a[1]-.137,c[2]];
  post.triangle(a,c,d);post.triangle(d,c,a);

  const [foot,house,gable]=survey.wall;
  k.slab(foot,k.concrete);
  k.slab(house,enamel);
  taper(gable,enamel);
  k.slab({xz:gable.top!,y:[gable.y[1],gable.y[1]+.087]},cowl);
  for(const h of survey.joints) {
    post.chain(house.xz.map(p=>up(p,h)),.036,4,true,.028);
  }
  post.chain(house.xz.map(p=>up(p,house.y[1]+.019)),.071,4,true,.126);
  sides(gable.top as Plan,(p,q,_,w)=>{
    const n=Math.ceil(w/1.28);
    post.strut(up(p,7.653),up(q,7.653),.057);
    post.strut(up(p,7.356),up(q,7.356),.031);
    for(let i=0;i<n;i++){
      const v:Point=[p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n];
      post.strut(up(v,7.02),up(v,7.653),.046);
    }
  });
  const [l,r]=house.xz as Plan;
  const f=outside(l,r,survey.n);
  const width=length(l,r);
  for(let j=-6;j<=6;j++){
    const u=j*width/13;
    post.strut(f(u,.52,.014),f(u,5.264,.014),.017);
  }
  for(const [i,[v,w,h]] of ([survey.door,survey.upper] as Vec3[][]).entries()){
    const edge=outside([v[0],v[2]],[w[0],w[2]],survey.n),half=Math.hypot(v[0]-w[0],v[2]-w[2])*.5;
    const lo=v[1],hi=h[1];
    panel(g,edge,[half*2+.154,hi-lo+.144,.138],[0,(lo+hi)/2,.05],cowl);
    sheet(i?openings:post,edge,lo,hi,-half,half,.134);
    for(const u of [-half,0,half])post.strut(edge(u,lo,.151),edge(u,hi,.151),.063);
    for(const y of [lo,hi-.405,hi])post.strut(edge(-half,y,.151),edge(half,y,.151),.062);
    if(!i)panel(g,edge,[.085,.386,.088],[.145,1.648,.211],k.alloy);
    for(const sign of [-1,1])panel(g,edge,[.207,.247,.125],[sign*1.665,hi-.228,.079],cowl);
  }
  const outer=survey.outer as Vec3[], inner=survey.inner as Vec3[];
  const centre=inner.reduce<Vec3>((s,p)=>[s[0]+p[0]/inner.length,s[1]+p[1]/inner.length,s[2]+p[2]/inner.length],[0,0,0]);
  for(let i=0;i<inner.length;i++) {
    const j=(i+1)%inner.length;
    trim.quad(outer[i],inner[i],inner[j],outer[j]);
    trim.quad(outer[j],inner[j],inner[i],outer[i]);
    openings.triangle(centre,inner[i],inner[j]);
    openings.triangle(centre,inner[j],inner[i]);
  }
  post.chain(outer,.062,6,true);
  k.slab(survey.ledge,cowl);k.slab(survey.land,k.concrete);
  for(const step of survey.stair)k.slab(step,k.stone);
  for(const h of survey.rail)trim.chain(survey.balcony.map(p=>up(p,h)),.042);
  for(const p of survey.balcony)trim.strut(up(p,survey.ledge.y[1]),up(p,survey.rail[2]),.046);
  for(const [x,y,z] of survey.flood)lamp.strut([x-.087,y,z],[x+.087,y,z],.083);
  openings.flush();
  return k.build();
}
