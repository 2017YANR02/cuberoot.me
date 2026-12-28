import * as THREE from 'three';
import { between, counterclockwise, front, length, type Face, type Plan } from './space-shanghai-block';
import { capsule, deck, fillet, inPlan, loop, move, pi, shift, shop, signs, street, type Port } from './space-shanghai-qiantan-media-kit';

export const laneFrame=(f:Face)=>shift(f,17,-1,pi/4);
export const flights = [
  { start:-28, d:4.88, bottom:street, end:shop, steps:34 },
  { start:-14.24, d:4.88, bottom:shop, end:deck, steps:32 },
];
const tread=.337;
const width=3.86;
const bridgeX=6.31;

function stair(k:Port,lane:Face) {
  const {m,box,g,band}=k;
  for(const {start,d,bottom,end,steps} of flights) {
    const q=shift(lane,start,d);
    const rise=(end-bottom)/steps;
    for(let j=0;j<steps;j++) {
      const x=(j+.5)*tread, y=bottom+(j+1)*rise;
      box(q,m.ecru,[tread,.231,width],[x,y-.1155,0]);
      box(q,m.rail,[.046,.006,width-.18],[x-.122,y+.002,0]);
      if(j%2===0)box(q,m.strip,[.018,.036,width-.361],[x-.171,y-.066,0]);
    }
    const r=steps*tread;
    for(const s of signs){
      const v=s*width*.495;
      g.beam(q(.42,bottom+.044,v),q(r,end-.149,v),.385,m.fin,.119);
      g.beam(q(0,bottom+1.186,v),q(r,end+1.186,v),.072,m.bronze);
      g.beam(q(0,bottom+.963,v-.069*s),q(r,end+.963,v-.069*s),.052,m.gold);
      for(let j=0;j<steps;j+=4) {
        g.beam(q(j*tread,bottom+j*rise,v),q(j*tread,bottom+j*rise+1.195,v),.05,m.rail);
      }
      const pa=q(0,bottom,v),pb=q(r,end,v);
      const verts=[...pa,...pb,pa[0],pa[1]+1.18,pa[2],...pb,pb[0],pb[1]+1.18,pb[2],pa[0],pa[1]+1.18,pa[2]];
      const wall=new THREE.BufferGeometry();
      wall.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      wall.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,r,0,0,1,r,0,r,1,0,1],2));
      wall.computeVertexNormals();
      g.add(wall,m.clear);
      const nose=start+r, finish=bottom===street?flights[1].start:bridgeX-1.83;
      const railStart=d+v;
      k.rail(inPlan(lane,[[nose,railStart],[finish,railStart]]),end);
    }
    for(const s of [-1,0,1])g.beam(q(.51,bottom+.072,s*1.46),q(r,end-.195,s*1.46),.279,m.fin,.184);
    const x=start+r, stop=bottom===street?flights[1].start:bridgeX-1.814;
    box(lane,m.fin,[stop-x+.022,.349,width],[(x+stop)/2,end-.176,d]);
    box(lane,m.ecru,[stop-x+.018,.071,width-.134],[(x+stop)/2,end-.033,d]);
    const bearing=bottom===street?x+.84:x+3.53;
    for(const s of signs){
      const z=d+s*1.461;
      k.spin(lane,m.fin,[bearing,(street+end-.33)/2,z],.239,.211,end-street-.326,10);
      band(inPlan(lane,[[bearing-.135,z-.203],[bearing+.135,z-.203]]),street+.042,.085,m.bronze);
    }
  }
}

// Continuous deck surface between the two low retail wings. The bridge
// ends coincide with the straight sections of their terrace perimeters.
function cross(k:Port,lane:Face,x:number,y:number,top:boolean) {
  const {m,box,g}=k;
  const w=top?3.71:3.51, extent=top?10.34:7.74;
  const q=shift(lane,x,0);
  box(q,m.fin,[w,.437,2*extent],[0,y-.285,0]);
  box(q,m.ecru,[w-.057,.141,2*extent],[0,y-.07,0]);
  for(const sign of signs){
    box(q,m.edge,[.183,.391,2*extent],[sign*w*.5,y-.217,0]);
    box(q,m.cove,[.052,.041,2*extent-.055],[sign*(w*.5+.086),y-.245,0]);
    box(q,m.intrados,[.307,.256,2*extent],[sign*1.26,y-.573,0]);
    const x=sign*(w*.5-.063);
    if(top&&sign===-1) {
      k.rail(inPlan(q,[[x,-extent],[x,2.97]]),y);
      k.rail(inPlan(q,[[x,6.789],[x,extent]]),y);
    }else k.rail(inPlan(q,[[x,-extent],[x,extent]]),y);
  }
  for(const s of [-1,0,1])g.beam(q(-1.48,y-.527,s*5.36),q(1.48,y-.527,s*5.36),.112,m.strip);
}

function retail(k:Port,lane:Face,side:number) {
  const {m,box,plate,panes,lip,rail,g}=k;
  const out=side===1?23.2:26.34;
  const corners=(d:number,tip:number):Plan=>{
    const ring=side===1
      ? [[-11.4,d],[tip,d],[tip,23.04],[16.6,29.4],[-11.4,24.9]]
      : [[-14,d],[tip,d],[tip-4.7,-19.5],[7.4,-29.31],[-13.2,-22.67]];
    return counterclockwise(fillet(inPlan(lane,ring as Plan),[3.23,4.38,3.04,3.28,2.78]));
  };
  for(let level=0;level<2;level++) {
    const y=level?shop:street,top=level?deck:shop;
    const edge=level?10.3:7.68;
    const plan=corners(side*edge,out-level*1.2);
    const glass=corners(side*(edge+.94),out-1.48-level*1.28);
    plate(plan,top,.683,m.fin);
    lip(plan,top);
    panes(loop(glass),y,top-y-.661,m.retail,1.49,level,1);
    for(let j=0;j<glass.length;j++){
      const a=glass[j],b=glass[(j+1)%glass.length],l=length(a,b);
      const n=Math.max(1,Math.round(l/3));
      for(let i=0;i<n;i++) {
        const [x,z]=between(a,b,i/n);
        g.box([.182,top-y-.652,.179],[x,(y+top-.652)/2,z],m.gold);
      }
    }
    const clip=level?bridgeX:14.854;
    const r=level?1.81:1.694;
    const low=level?-7.256:-7.68, high=out-4.67-level*1.2;
    rail(inPlan(lane,[[low,side*(edge+.1)],[clip-r,side*(edge+.1)]]),top);
    rail(inPlan(lane,[[clip+r,side*(edge+.1)],[high,side*(edge+.1)]]),top);
    // Return the guard along the outer curves. The open gap belongs to
    // the bridge, never the overhanging side of the walkway.
    const guard=move(plan,-.097);
    const seam=guard.findIndex((a,i)=>length(a,guard[(i+1)%guard.length])>23);
    if(seam>=0)rail([...guard.slice(seam+1),...guard.slice(0,seam+1)],top,false);
    const q=shift(lane,0,side*(edge+.914),side<0?0:pi);
    box(q,m.rail,[24.72,.154,.125],[-4.12*side,y+3.803,.068]);
    box(q,m.cove,[24.63,.035,.057],[-4.12*side,y+3.747,.135]);
    for(let j=0;j<4;j++) {
      const u=side*(5.11-j*6.007);
      for(const a of signs)box(q,m.bronze,[.081,3.317,.14],[u+a*1.296,y+1.653,.187]);
      box(q,m.veneer,[2.881,.431,.241],[u,y+3.515,.188]);
      box(q,m.strip,[2.64,.036,.043],[u,y+3.316,.316]);
      for(const a of signs) {
        box(q,m.rail,[.048,3.27,.082],[u+a*.059,y+1.641,.044]);
        box(q,m.gold,[.035,.61,.035],[u+a*.21,y+1.191,.151]);
        for(const h of [.92,1.468])box(q,m.gold,[.031,.034,.14],[u+a*.21,y+h,.087]);
      }
      if(level===0) {
        box(q,m.bronze,[.083,.073,.442],[u+1.814,y+3.189,.227]);
        box(q,m.bronze,[.116,.447,.16],[u+1.814,y+2.955,.37]);
        box(q,m.strip,[.078,.408,.167],[u+1.814,y+2.956,.37]);
      }
    }
  }
  // A short stepped office annex on each side, set back from the
  // commercial walkway and framed in single-storey, narrow white bays.
  const q=shift(lane,side===1?3.77:1.24,side*19.45);
  const ring=capsule(q,0,0,20.43,10.71,3.67,5);
  const lo=deck, h=4.19, count=side===1?3:4;
  panes(loop(ring),lo,count*h,m.glass,1.498,6,count);
  for(let j=1;j<=count;j++) {
    const y=lo+j*h;
    plate(move(ring,.288),y,.346,m.fin);
  }
  for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length],l=length(a,b),f=front(a,b);
    const n=Math.max(1,Math.round(l/1.501));
    for(let i=0;i<n;i++)box(f,m.edge,[.18,h*count,.22],[(i/n-.5)*l,lo+h*count/2,.057]);
  }
  k.verge(capsule(q,0,0,17.63,7.95,2.77),lo+h*count,.241);
  const x0=side>0?-.13:12.645;
  for(const j of [-1,1]){
    const f=shift(lane,x0+j*1.414,side*12.527);
    k.spin(f,m.rail,[0,deck+.357,0],.069,.085,.721);
    k.spin(f,m.veneer,[0,deck+.726,0],.494,.494,.052,14);
    for(const a of signs){
      box(f,m.veneer,[.704,.116,.53],[0,deck+.457,.843*a]);
      for(const b of signs)box(f,m.rail,[.053,.426,.406],[b*.27,deck+.202,.843*a]);
    }
  }
}

// A separate, low triangular pavilion, visible between T3 and the
// existing hotel wing in the built river-view photograph.
function pavilion(k:Port) {
  const {m,f,plate,panes,g,box}=k;
  const ring=fillet(inPlan(f,[[-36.6,5.2],[-35.1,58.8],[-61.32,58.8]]),[5.03,4.83,7.72],8);
  const facade=move(ring,-.641);
  const y=street+6;
  plate(ring,y-.112,.736,m.fin);
  panes(loop(facade),street,5.172,m.retail,1.441,3);
  for(let j=0;j<facade.length;j++){
    const a=facade[j],b=facade[(j+1)%facade.length],n=Math.max(1,Math.ceil(length(a,b)/2.44));
    for(let i=0;i<n;i++){
      const [x,z]=between(a,b,i/n);
      g.box([.128,5.192,.128],[x,street+2.593,z],m.bronze);
    }
  }
  k.band(loop(ring),y-.845,.845,m.edge);
  k.band(loop(move(ring,.041)),y-.811,.047,m.cove);
  plate(move(ring,-.254),y-.069,.068,m.zinc);
  for(let i=0;i<9;i++){
    const z=25+3.47*i, width=.431*z-5.59;
    box(f,m.rail,[width,.173,2.917],[-36.657-width/2,y-.006,z]);
    for(let j=0;j<5;j++)box(f,m.fin,[width,.1,.069],[-36.657-width/2,y+.07,z+(j-2)*.511]);
  }
  box(f,m.zinc,[3.307,.523,14.65],[-43,y+.222,47.21]);
}
export function retailCourt(k:Port) {
  const lane=laneFrame(k.f);
  retail(k,lane,1);
  retail(k,lane,-1);
  cross(k,lane,14.854,shop,false);
  cross(k,lane,bridgeX,deck,true);
  stair(k,lane);
  pavilion(k);
}
