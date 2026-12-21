import * as THREE from 'three';
import { between, front, length, localFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { tree } from './space-shanghai-planting';
import type { CivicWorks } from './space-shanghai-civic';

// Low light posts set into the planting edge leave the walking and crossing
// lines clear. The luminous collar sits directly under a dark rain cap.
function bollard({g,surface}: CivicWorks, [x,z]: Point, y: number, height: number) {
  const dark = surface('charcoal');
  g.add(new THREE.CylinderGeometry(.073,.113,height,8),dark,[x,y+height/2,z]);
  g.add(new THREE.CylinderGeometry(.092,.082,.179,8),surface('warm-linear'),[x,y+height+.087,z]);
  g.add(new THREE.CylinderGeometry(.147,.157,.053,10),dark,[x,y+height+.198,z]);
}

export function slattedSeat({g,surface}: CivicWorks, f: Face, width: number, base: number, depth: number) {
  const rail = surface('charcoal'), slats = surface('warm-ash');
  for (const sign of [-1,1]) {
    const x = sign*(width/2-.284);
    panel(g,f,[.137,.401,.485],[x,base+.2,depth],rail);
    panel(g,f,[.219,.039,.624],[x,base+.026,depth],rail);
  }
  for (let j=-2; j<=2; j++) panel(g,f,[width,.079,.101],[0,base+.431,depth+j*.113],slats);
  panel(g,f,[width-.271,.038,.067],[0,base+.355,depth+.09],surface('warm-linear'));
}

export function shrub({g,surface}: CivicWorks, p: Point, h: number, radius: number, m: string) {
  const [x,z] = p;
  const geo = new THREE.IcosahedronGeometry(radius,1).scale(1,.66,.871);
  geo.rotateY(x*.426+z*.113);
  g.add(geo,surface(m),[x,h,z]);
}

function centre(points: Plan) {
  const c: Point = [0,0];
  for (const p of points) { c[0]+=p[0]/points.length; c[1]+=p[1]/points.length; }
  return c;
}

export function planter(site: CivicWorks, m: string, y: number, points: Plan, index: number) {
  const {g,surface} = site;
  const c = centre(points);
  let a = points[0], b = points[1];
  points.forEach((p,i) => {
    const q = points[(i+1)%points.length];
    if (length(p,q) > length(a,b)) { a=p; b=q; }
  });
  const width = length(a,b);
  const f = front(a,b);
  if (m === 'park-grass') {
    const level = y-.34;
    // Stagger the shade trees on the large beds. Window boxes run parallel
    // to the arcade and are kept clear of the stair and court cuts.
    if (width>12 && width<24) {
      const point = between(c,points[1],.58);
      tree(g,[point[0],y-.034,point[1]],5.62+index%3*.46,2.18,surface('bark'),surface('sprays'));
    }
    const near = (s:number) => between(c,between(a,b,s),.796);
    for (let j=0; j<width/1.319; j++) {
      const t = (j+.5)*1.319/width;
      if (t>.97 || (t>.35 && t<.56)) continue;
      const r = .491+.135*Math.cos(8.28*j+index);
      shrub(site,near(t),y+.148,r,j%4===1?'boxwood':'low-shrub');
      shrub(site,between(near(t),c,.255),y+.232,r*.82,j%5===2?'pink-begonia':'golden-boxwood');
    }
    if (width>6.5) slattedSeat(site,f,Math.min(width*.425,3.2),level,.239);
    bollard(site,near(.05),y,.641);
    if (width>15) bollard(site,near(.957),y,.641);
  }
  if (m === 'mixed-flowers' || m === 'flowering-perennials') {
    const angle = Math.atan2(b[1]-a[1],b[0]-a[0]);
    const box = localFace(c[0],c[1],angle);
    const n = Math.ceil(width/.377);
    for (let j=0; j<n; j++) {
      const u = width*((j+.5)/n-.5);
      shrub(site,planPoint(box,u,.087),y+.093,.316,'boxwood');
      shrub(site,planPoint(box,u-.081,-.143),y+.148,.273,j%3===0?'pink-begonia':'magenta-impatiens');
    }
    for (const s of [-1,1]) {
      const r = width*.41;
      member(g,surface('warm-linear'),box(-r,y-.23,s*.409),box(r,y-.23,s*.409),.043,.044);
    }
  }
  if (m === 'warm-ash' && points.length===20) {
    const edge = localFace(c[0],c[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
    for (let j=-2; j<=2; j++) panel(g,edge,[width*.96,.037,.085],[0,y+.018,.107*j],surface('chocolate-ash'));
  }
}

// The long beds in the public paving and the planters along the private
// terraces were surveyed as rounded rectangles. Follow their long axis and
// keep both the trees and light fixtures within the stone kerb.
export function riverBed(site: CivicWorks, m: string, y: number, points: Plan, index: number) {
  const {g,surface}=site;
  const a=between(points[3],points[4],.5), b=between(points[11],points[12],.5);
  const w=length(a,b), f=front(a,b), full=length(points[3],points[4])>.465;
  const r=full?.489:.202;
  const count=Math.max(3,Math.floor(w/(r*1.461)));
  const flower=m==='red-geranium'?'red-geranium':index%3===2?'pink-begonia':'orange-begonia';
  for(let i=0;i<count;i++){
    const t=(i+.5)/count-.5;
    const size=r*(.93+.173*Math.sin(6.82*i+index));
    const p=planPoint(f,w*t,.34*r*Math.sin(i*5.127));
    shrub(site,p,y+.252*size,size,m==='red-geranium'?'low-shrub':i%4===0?'golden-boxwood':'boxwood');
    if(!full||i%3!==1){
      const point=planPoint(f,w*t+.124*r,full?.438:.053);
      const geo=new THREE.IcosahedronGeometry(size*.56,1).scale(1.172,.62,.775);
      g.add(geo,surface(flower),[point[0],y+size*(full?.479:.873),point[1]]);
    }
  }
  if(!full)return;
  const num=w>8.213?2:1;
  for(let i=0;i<num;i++){
    const h=4.12+Math.cos(index+2.7*i)*.72+(w>9.4?.85:0);
    tree(g,f(w*((i+.5)/num-.5),y-.111,-.092),h,h*.385,surface('bark'),surface('sprays'));
  }
  if(w>6.2){
    const v=planPoint(f,.457*w,-.105);
    bollard(site,v,y,.688);
  }
  if(length(points[3],points[4])>1){
    // Sit on the low side looking out to the river. The middle gap on
    // each long bed stays open to the café's stair.
    const side=planPoint(f,0,1)[0]<centre(points)[0]?1:-1;
    const offset=length(points[3],points[4])*.5+.928;
    slattedSeat(site,f,Math.min(3.317,w*.47),y-.234,side*offset);
  }
}

// The furniture schedules contain a tabletop and two benches per setting.
// Narrow rebates separate the board ends. The legs bear on the timber deck.
export function picnicTable({g,surface}: CivicWorks, y: number, points: Plan, index: number) {
  const [x,z]=centre(points);
  const f=localFace(x,z,Math.atan2(points[1][1]-points[0][1],points[1][0]-points[0][0]));
  const iron=surface('blackened-steel'),seam=surface('bronze-edging');
  panel(g,f,[.439,.032,.419],[0,y-.733,0],iron);
  for(const t of [-.221,0,.221])panel(g,f,[1.084,.007,.013],[0,y,t],seam);
  for(const sign of [-1,1]){
    const u=.69*sign;
    panel(g,f,[1.156,.009,.015],[0,y-.29,u],seam);
    for(const a of [-.407,.407]){
      panel(g,f,[.059,.387,.13],[a,y-.557,u],iron);
      panel(g,f,[.079,.042,.311],[a,y-.721,u],iron);
    }
  }
  if(index%4===0||index%7===1){
    const steel=surface('satin-stainless');
    panel(g,f,[.145,.017,.081],[.379,y+.011,.014],steel);
    panel(g,f,[.129,.158,.017],[.379,y+.095,.014],surface('cream-metal'));
    panel(g,f,[.094,.07,.02],[.379,y+.117,.014],surface(index%2?'cafe-amber':'parasol-pine-green'));
  }
}
