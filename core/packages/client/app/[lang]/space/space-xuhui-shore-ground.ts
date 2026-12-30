import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { fieldAngle, fieldOrigin, towerAngle, towerOrigin } from './space-xuhui-airfield-layout';
import { runningPath } from './space-xuhui-running';
import { between, ease, heading, local, mix, plaza, segmentDistance, world } from './space-xuhui-survey';

// All dimensions here are in the tank survey frame. The visible quays and
// the movement index share these sections even when West Bund is unloaded.
function frame([x,z]:readonly [number,number],a:number) {
  const c=Math.cos(a),s=Math.sin(a);
  return (u:number,v:number):Point=>[x+c*u-s*v,z+s*u+c*v];
}

// Way 71118319. Keep the two crooked southern ends and the inlet between
// the running bridge and the flood wall.
const bank:Plan=[
  [181.629,-219.5],[188.44,-190.95],[213.85,-85.29],[220.88,-55.76],
  [233.73,5.57],[235.05,12.11],[246.13,67.98],[247.58,75.29],[248.48,80],
];
export const riverWalk:Plan=[[167.87,-219.5],...bank,
  [226.92,80],[222.819,64.162],[208.3,1.54],[213.694,-2.33],[206.8,-52.77],
  [198.921,-85.25],[198.44,-97.044],[195.503,-109.51],[186.102,-136.82]];
export const forecourt:Plan=[[169.17,11.94],[184.212,6.347],[212.6,-2.12],[215.11,9.1],
  [209.14,12.45],[207.651,2.4],[169.71,13.124]];
export function shore(z:number):Point {
  for(let j=1;j<bank.length;j++){
    const a=bank[j-1],b=bank[j];
    if(z<=b[1])return [mix(a[0],b[0],(z-a[1])/(b[1]-a[1])),z];
  }
  return bank[bank.length-1];
}
export function shoreHeading(z:number) {
  return heading(shore(z-.6),shore(z+.6));
}

export const coping={y:plaza+.091,height:.061,width:.692};
export function* dikeSpans() {
  const levels=[...bank.map(([,z])=>z),-123.628,-120.794,-114.184,-108.677,-94.172,-80.663,-32.516,
    -.857,5.15,16.72].sort((a,b)=>a-b);
  for(let i=1;i<levels.length;i++){
    const a=shore(levels[i-1]),b=shore(levels[i]),z=(a[1]+b[1])*.5;
    const open=z>67.98&&z<75.29||z>5.15&&z<16.72||
      z> -94.172&&z< -80.663||z> -123.628&&z< -120.794||z> -114.184&&z< -108.677;
    if(!open)yield {a,b};
  }
}
export const mooringCap={y:-.177,height:.186,width:2.552,offset:1.482};
export function* mooringPads() {
  for(let v=-211.65;v<65;v+=15.382) {
    const edge=shore(v),angle=heading(edge,shore(v+1));
    const [x,z]=frame(edge,angle)(0,-mooringCap.offset);
    const depth=v> -85 && v<3 ? 2.84 : 1.93;
    yield {edge,x,z,angle,depth,capDepth:depth+.045};
  }
}
type Stair=[start:Point,end:Point,bottom:number,top:number,width:number,count:number];
export const shoreStairs=[-117,10,71].map((z):Stair=>{
  const pt=frame(shore(z),shoreHeading(z));
  return [pt(0,-3.72),pt(0,-.34),plaza-.56,plaza,2.18,8];
});
export const platformLip={y:plaza-.095,height:.13,width:.236};
export const lowerPlatforms=[
  {z:10.94,width:3.78,depth:4.12,hasLampAndRing:true},
  {z:71.64,width:3.24,depth:3.68,hasLampAndRing:false},
].map(({z,width,depth,hasLampAndRing})=>{
  const edge=shore(z),a=heading(shore(z-.45),shore(z+.45)),pt=frame(edge,a);
  const plan=[pt(-width*.5,-.44),pt(width*.5,-.44),pt(width*.5,-depth),pt(-width*.5,-depth)];
  return {edge,a,width,depth,hasLampAndRing,plan,top:plaza-.15};
});

export const track={half:1.62,edge:3.488,trim:.116,timber:-.016,base:plaza+.018};
export function runningSections() {
  // Keep one continuous pitch across the joined Beziers. Snap the last
  // station to the transverse expansion joint at the theatre.
  const pitch=1.921,route:Plan=[runningPath[0]];
  let next=pitch;
  for(let i=1;i<runningPath.length;i++) {
    const a=runningPath[i-1],b=runningPath[i],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(;next<=span;next+=pitch)route.push(between(a,b,next/span));
    next-=span;
  }
  const end=runningPath[runningPath.length-1];
  if(pitch-next>pitch*.45)route.push(end);
  else route[route.length-1]=end;
  return route.map((pt,i)=>{
    const prev=route[i-1]??pt,a=heading(prev,route[i+1]??pt);
    const v=pt[1],mid=(prev[1]+v)*.5;
    const h=track.base+1.247*ease(-98.83,-71,v)*ease(14.21,-16,v);
    const at=frame(pt,a);
    const xyz=(d:number,r=0):Vec3=>{
      const [x,z]=i===route.length-1?[pt[0]+d,pt[1]]:at(0,-d);
      return [x,h+r,z];
    };
    return {pt,a,h,xyz,onBridge:mid> -99&&mid<15};
  });
}

export const wharf=(()=>{
  const a=Math.PI/2-.2186,origin:Point=[222.08,-129.05],pt=frame(origin,a);
  const length=40.971,high=.504,half=4.729;
  const plan=[pt(0,-half),pt(length,-half),pt(length,half),pt(0,half)];
  const gangways=[[7.496,2.195],[18.441,4.882]].map(([u,w])=>({
    lo:pt(u-w*.5,18.114),hi:pt(u+w*.5,18.114),left:pt(u-w*.5,4.7),right:pt(u+w*.5,4.7),
    start:track.base+.054,
  }));
  const stair:Stair=[pt(4.25,4.67),pt(4.25,7.58),high-.53,high,1.78,8];
  return {a,origin,pt,length,half,high,plan,gangways,stair,beamWidth:.282,
    fenderOffset:-4.733,fenderWidth:.451,fenderDepth:.153+.272/2,bays:9};
})();

type Pave=(points:Plan,surface:(x:number,z:number)=>number)=>void;
type Edge=(a:Point,b:Point,from:number,to:number)=>void;
type Contains=(points:Plan,x:number,z:number)=>boolean;

const air=frame(fieldOrigin,fieldAngle),court=frame([132.36,.271],.0795);
const pumpAngle=Math.atan2(46.1,11.4),pump=frame([176.53,17.83],pumpAngle);
const hall=47.41,depth=9.184,pool=27.026,lip=26.141;

// Street mode and wheels also cross the two approaches to the quay.
// Follow lawnPlaza, pumpParking and the east apron, leaving the raised
// tank roof to BundWalk. No rendering or vegetation modules in terrain.
function shoreApproaches(slab:(plan:Plan,top:number,hole?:Plan)=>void,edge:Edge) {
  const grade=(outline:Plan,y:number)=>{
    for(let i=0;i<outline.length;i++)
      edge(world(...outline[i]),world(...outline[(i+1)%outline.length]),y,y);
  };
  const path=(plan:Plan,width:number,y:number,exposed=false)=>{
    const rows=plan.map((p,i)=>frame(p,heading(plan[i-1]??p,plan[i+1]??p)));
    const outline=[...rows.map(pt=>pt(0,-width/2)),...rows.reverse().map(pt=>pt(0,width/2))];
    slab(outline,y);
    if(exposed)grade(outline,y);
  };
  // Grass beneath the apron, clipped at the tank-side pavement.
  slab([[82.124,-225],[168.535,-225],[187.7,-138],[196.226,-108.929],[199.42,-93.171],
    [199.626,-84.406],[218.04,.491],[220.13,9.73],[208.621,3.78],[170.039,11.976],
    [140.67,16.04],[117.941,20.79],[117.92,-9.918],[82.124,-11.396]],plaza-.071);
  slab([air(-25,0),air(24.82,0),air(24.82,167.238),air(-26.631,167.238)],plaza+.023);
  path([air(26.583,-7.162),air(26.583,172.6),air(29.756,175.837)],3.174,plaza+.027);

  const drive=plaza+.009;
  const arc=(x:number,z:number,r:number,start:number,end:number,n:number)=>
    Array.from({length:n+1},(_,i)=>{
      const a=mix(start,end,i/n);
      return court(x+r*Math.cos(a),z+r*Math.sin(a));
    });
  slab([...arc(-2.547,0,7.783,Math.PI/2,1.5*Math.PI,26),
    ...arc(32.524,-5.482,2.301,-Math.PI/2,0,11),...arc(32.524,5.482,2.301,0,Math.PI/2,11)],drive);
  path([court(33.814,0),court(37.479,0),court(45.662,-.61),court(65.904,-2.79),court(85.316,-1.038)],5.146,drive+.005);
  for(const i of [1,10]) {
    const u=.091+(i+.5)*2.71;
    path([court(u,-7.665),court(u,-9.816)],2.49,drive-.016);
    path([court(u,7.665),court(u,i===1?16.208:11.228)],2.49,drive-.016);
  }

  const lawn:Plan=[[117.927,20.398],[140.847,15.51],pump(-9,5),pump(-8,-35),pump(56,-34),
    [142,85.16],[113,86.364],[107,84.4],[113.22,80],[142,80],[142,20.5],[118,20.5]];
  slab(lawn,plaza-.054,[pump(0,0),pump(hall,0),pump(hall,-depth),pump(pool,-depth),pump(pool,-lip),pump(0,-lip)]);
  grade(lawn,plaza-.054);
  slab([[145.13,21.519],pump(-4,2.59),pump(8,2.59),[152.41,44.03],[145.36,40.78]],plaza-.017);
  slab([[145.23,45.528],[177.1,33.6],pump(45.64,3.167),[148.51,74.563]],plaza-.021);
  // These two exposed ends leave the lawn footprint at the tank ramps.
  path([[141.43,33.45],[145.812,33.951],[151.74,43.391],[177.506,33.46],[179.223,30.914]],2.268,plaza+.001,true);
  path([[144.53,17.98],[144.09,36.954],[145,60.114],[146.284,75.074]],2.734,plaza+.009);
  path([[104.71,87.712],[128.64,86.432],[146.71,81.098],pump(51.436,0),pump(51.436,-35)],6.812,plaza+.005,true);
}

export function paveXuhuiShore(pave:Pave,edge:Edge,contains:Contains) {
  const slab=(plan:Plan,top:number,hole?:Plan)=>{
    const outline=plan.map(pt=>world(...pt));
    const skip=hole?.map(pt=>world(...pt));
    pave(outline,(x,z)=>contains(outline,x,z)&&!(skip&&contains(skip,x,z))?top:-Infinity);
  };
  const strip=(a:Point,b:Point,width:number,top:number)=>{
    const pt=frame(a,heading(a,b)),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    slab([pt(0,-width/2),pt(length,-width/2),pt(length,width/2),pt(0,width/2)],top);
  };
  // The same A-C diagonal as Members.quad, including the skewed inner
  // corners of the hairpin. No nearest-segment extension into open water.
  const triangle=([u,h,v]:Vec3,[s,k,t]:Vec3,[m,l,n]:Vec3)=>{
    const a=world(u,v),b=world(s,t),c=world(m,n);
    const dx=b[0]-a[0],dz=b[1]-a[1],ex=c[0]-a[0],ez=c[1]-a[1];
    const det=dx*ez-dz*ex;
    if(Math.abs(det)<1e-9)return;
    const left=Math.min(a[0],b[0],c[0])-.0001,right=Math.max(a[0],b[0],c[0])+.0001;
    const near=Math.min(a[1],b[1],c[1])-.0001,far=Math.max(a[1],b[1],c[1])+.0001;
    pave([a,b,c],(x,z)=>{
      if(x<left||x>right||z<near||z>far)return -Infinity;
      const p=((x-a[0])*ez-(z-a[1])*ex)/det;
      const q=((z-a[1])*dx-(x-a[0])*dz)/det;
      return p< -1e-7||q< -1e-7||p+q>1.0000001 ? -Infinity : h+(k-h)*p+(l-h)*q;
    });
  };
  const quad=(a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{
    triangle(a,b,c);
    triangle(a,c,d);
  };

  shoreApproaches(slab,edge);
  // North and west sides of the Tencent entrance slab (tencentGarden).
  // Grade the bare verge to the granite so an approaching shoe clears
  // the 300–390 mm exposed side before the centre reaches its top.
  const corner=world(-408.8,405.2);
  edge(corner,world(-274.4,404.39),plaza,plaza);
  edge(corner,world(-408.25,511.69),plaza,plaza);
  slab(riverWalk,plaza);
  slab(forecourt,plaza-.042);
  // Terrain applies edge grades only on bare land. This also joins the
  // short dry seam at the southern stair without bridging any open water.
  for(let i=0;i<riverWalk.length;i++)
    edge(world(...riverWalk[i]),world(...riverWalk[(i+1)%riverWalk.length]),plaza,plaza);
  for(const {a,b} of dikeSpans())strip(a,b,coping.width,coping.y+coping.height/2);
  for(const {x,z,angle,capDepth} of mooringPads()) {
    const at=frame([x,z],angle);
    strip(at(-mooringCap.width/2,0),at(mooringCap.width/2,0),capDepth,mooringCap.y+mooringCap.height/2);
  }
  for(const {plan,top} of lowerPlatforms) {
    slab(plan,top);
    const crest=platformLip.y+platformLip.height/2;
    strip(plan[3],plan[2],platformLip.width,crest);
    edge(world(...plan[3]),world(...plan[2]),crest,crest);
  }
  for(const [start,end,bottom,top,width,count] of [...shoreStairs,wharf.stair]) {
    for(let i=0;i<count;i++) {
      const t=(i+1)/count;
      strip(between(start,end,i/count),between(start,end,t),width,mix(bottom,top,t));
    }
  }
  const route=runningSections();
  for(let j=1;j<route.length;j++){
    const A=route[j-1].xyz,{xyz:B,onBridge}=route[j];
    const band=(d:number,e:number,y=0)=>quad(A(d,y),B(d,y),B(e,y),A(e,y));
    band(-track.half,track.half);
    if(!onBridge)continue;
    const rim=track.edge+track.trim;
    band(-rim,-track.half,track.timber);
    band(track.half,rim,track.timber);
  }
  const {plan,high,gangways}=wharf;
  slab(plan,high);
  const at=([x,z]:Point,y:number):Vec3=>[x,y,z];
  for(const {lo,hi,right,left,start} of gangways)
    quad(at(lo,start),at(hi,start),at(right,high),at(left,high));
}

// The 148.5 mm slot behind the narrower mooring pads cannot admit the
// 274 mm swimmer (BundWalk). Clip to an actual coping span so breaks
// carrying the ramps, steps and running track remain open.
const walls=[...dikeSpans()];
const slots=[...mooringPads()].flatMap(({edge:[x,z],angle,capDepth})=>{
  const inner=coping.width/2,outer=mooringCap.offset-capDepth/2;
  const wall=walls.find(({a,b})=>a[1]<=z&&b[1]>=z);
  if(!wall||outer<=inner||outer-inner>=.274)return [];
  const c=Math.cos(angle),s=Math.sin(angle);
  const lo=Math.max(-mooringCap.width/2,(wall.a[1]-z)/s);
  const hi=Math.min(mooringCap.width/2,(wall.b[1]-z)/s);
  return [{x,z,c,s,lo,hi,inner,outer}];
});

// terrain.floor tests all the actual treads. These slots, fenders and side
// beams obstruct a swimmer but must never become standing surfaces.
export function xuhuiSwimClear(x:number,z:number) {
  const [u,v]=local(x,z);
  if(u<bank[0][0]||u>bank[bank.length-1][0]||v<bank[0][1]||v>bank[bank.length-1][1])return true;
  for(const gap of slots) {
    if(Math.abs(v-gap.z)>2)continue;
    const along=(u-gap.x)*gap.c+(v-gap.z)*gap.s;
    const out=(u-gap.x)*gap.s-(v-gap.z)*gap.c;
    if(along>=gap.lo&&along<=gap.hi&&out>=gap.inner&&out<=gap.outer)return false;
  }
  if(u<200||u>238||v< -131||v> -83)return true;
  const {a,origin,gangways,length,half,fenderOffset,fenderDepth,fenderWidth,bays,beamWidth}=wharf;
  const dx=u-origin[0],dz=v-origin[1];
  const along=dx*Math.cos(a)+dz*Math.sin(a),across=dz*Math.cos(a)-dx*Math.sin(a);
  if(across< -half&&across>=fenderOffset-fenderDepth&&along>=0&&along<=length) {
    const pitch=length/bays;
    if(Math.abs(along%pitch-pitch/2)<=fenderWidth/2)return false;
  }
  for(const {lo,hi,left,right} of gangways) {
    if(segmentDistance(u,v,lo,left)<=beamWidth/2||segmentDistance(u,v,hi,right)<=beamWidth/2)return false;
  }
  return true;
}

type Barrier={x:number;z:number;c:number;s:number;w:number;d:number;r:number};
const bin=(v:number)=>Math.floor(v/6);

// Only build the short runs of rail and the solid fittings once a vehicle
// reaches this quay. Use the survey's longitudinal axis for the index.
function vehicleBarriers() {
  const bins=new Map<number,Barrier[]>();
  function box([x,z]:Point,a:number,width:number,depth:number,r=0) {
    const c=Math.cos(a),s=Math.sin(a),w=width/2,d=depth/2;
    const span=w*Math.abs(s)+d*Math.abs(c)+r;
    const barrier={x,z,c,s,w,d,r};
    for(let i=bin(z-span);i<=bin(z+span);i++){
      let row=bins.get(i);
      if(!row)bins.set(i,row=[]);
      row.push(barrier);
    }
  }
  const post=(at:Point,r:number)=>box(at,0,0,0,r);
  // cableRail's base plates reach 108 + 105 mm from the rail line.
  // Use square ends at the actual breaks, without joining separate runs.
  const rail=(a:Point,b:Point,half=.213)=>
    box(between(a,b,.5),heading(a,b),Math.hypot(b[0]-a[0],b[1]-a[1]),half*2);
  box(pump(hall/2,-depth/2),pumpAngle,hall,depth);
  box(pump(pool/2,-(depth+lip)/2),pumpAngle,pool,lip-depth);
  // Separate runs preserve the south gate and the riverside tower gate.
  const tower=frame(towerOrigin,towerAngle);
  const fence=(points:Plan)=>{
    for(let j=1;j<points.length;j++)rail(points[j-1],points[j],.109);
  };
  fence([air(-28.739,166.891),air(-28.772,172.749),air(-19.71,170.44),air(-15,168.906),
    air(-11.35,168.009),air(-2.318,168.009),air(5.559,172.043),air(24.102,172.746)]);
  fence([air(28.795,173.651),air(53.61,174.514),air(57.916,176.335),[190.284,-1.127],[209.514,-2.954],[213.897,-4.088]]);
  fence([[168.588,-220],[186.664,-137.164],tower(23.102,-15.017),tower(24.1,-.711)]);
  fence([tower(25.628,11.987),tower(19.863,14.883),tower(19.956,24.898),[207.533,-51.145],[213.73,-25.415],[214.101,-4.073]]);
  for(const {a,b} of walls)rail(a,b,coping.width/2);
  // A utility plinth beyond an unbroken rail may support a swimmer
  // climbing out but cannot support both axles or an exit onto the quay.
  // The running bridge crosses a separate plinth at the northern break.
  for(const {edge,x,z,angle,capDepth} of mooringPads()) {
    if(walls.some(({a,b})=>a[1]<=edge[1]&&edge[1]<=b[1]))
      box([x,z],angle,mooringCap.width,capDepth);
    else post([x,z],.346/2);
  }
  for(const {plan,edge,a,width} of lowerPlatforms) {
    rail(plan[0],plan[3]);
    rail(plan[1],plan[2]);
    rail(plan[2],plan[3]);
    box(frame(edge,a)(0,-.94),a,width-1.04,.585);
  }
  for(const [start,end,,,width] of [...shoreStairs,wharf.stair]) {
    const a=heading(start,end),L=frame(start,a),R=frame(end,a);
    for(const side of [-1,1]) {
      const v=side*(width/2-.147);
      rail(L(0,v),R(0,v),.026);
    }
  }
  const cabin=shoreHeading(-55.4);
  box(frame(shore(-55.4),cabin)(0,4.7),cabin,2.35,1.72);
  box([225.831,27.425],1.354,.798,.109);
  box([193.464,-149],1.33,.798,.109);
  for(const z of [-212,-163.68,-135.93,38,65.06])post([shore(z)[0]-5.864,z],.245/2);

  // Only the projecting part of runner has side rails. Leave both ramp
  // ends open, including the transverse joint where it rejoins the bank.
  const route=runningSections();
  const xz=([x,,z]:Vec3):Point=>[x,z];
  for(let j=1;j<route.length;j++) {
    const {a,xyz:B,onBridge}=route[j];
    if(!onBridge)continue;
    const A=route[j-1].xyz;
    for(const side of [-1,1]) {
      const d=side*3.344;
      rail(xz(A(d)),xz(B(d)),.16);
      if(j%5===0)box(xz(B(side*2.374)),a,.64,.4);
    }
    if(j%9===2)post(xz(B(-2.985)),.245/2);
    if(j%17===6)post(xz(B(-2.54)),.161/2);
    if(j%23===8)box(xz(B(2.45)),a,2.24,.585);
  }

  const {pt,a,gangways,length,fenderOffset,fenderDepth,fenderWidth,bays}=wharf;
  for(const [lo,hi] of [[.32,15.76],[21.17,40.64]])rail(pt(lo,4.59),pt(hi,4.59));
  for(const {lo,hi,left,right} of gangways) {
    rail(lo,left);
    rail(hi,right);
  }
  for(let i=0;i<bays;i++) {
    const u=(i+.5)*length/bays;
    box(pt(u,fenderOffset-fenderDepth/2),a,fenderWidth,fenderDepth);
    if(i%2===0)for(const side of [-1,1])post(pt(u,4.138*side),.422/2);
  }
  for(const u of [10.834,26.681])box(pt(u,3.801),a,3.111,.585);
  box(pt(33.25,5.72),a,2.2,1.62);
  return bins;
}

let vehicleBins:ReturnType<typeof vehicleBarriers>|undefined;
const [west,north]=world(82.124,-225),[east,south]=world(...bank[bank.length-1]);

// ShanghaiTerrain samples the vehicle centreline through both bumpers.
// Radius is half the vehicle width. The broad phase is rejection only.
export function xuhuiVehicleBlocked(x:number,z:number,radius:number) {
  if(x<west-8-radius||x>east+8+radius||z<north-8-radius||z>south+8+radius)return false;
  const bins=vehicleBins??=vehicleBarriers();
  const [u,v]=local(x,z);
  const end=bin(Math.min(bank[bank.length-1][1]+8,v+radius));
  for(let i=bin(Math.max(bank[0][1]-8,v-radius));i<=end;i++) {
    const row=bins.get(i);
    if(!row)continue;
    for(const b of row) {
      const dx=u-b.x,dz=v-b.z,r=radius+b.r;
      const along=Math.max(0,Math.abs(dx*b.c+dz*b.s)-b.w);
      const across=Math.max(0,Math.abs(dz*b.c-dx*b.s)-b.d);
      if(along*along+across*across<=r*r)return true;
    }
  }
  return false;
}
