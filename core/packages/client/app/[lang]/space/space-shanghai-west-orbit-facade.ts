import { front, wall, type Plan } from './space-shanghai-block';

import { G,L,R,axis,deg,edge,field,mix,pi,polar,ring,roofLine,skirt,tau,type OrbitKit } from './space-shanghai-west-orbit-kit';
import { firstCornice,flutes,glassRail } from './space-shanghai-west-orbit-steps';

function curtain(k:OrbitKit,upper:boolean){
  const {batch,g,m}=k;
  const bays=96, pitch=tau/bays;
  const line=upper?roofLine:skirt;
  const glass=batch(m.glass),frame=batch(m.bronze);
  for(let i=0;i<bays;i++){
    const a=i*pitch,b=(i+1)*pitch;
    const r=line(a),s=line(b);
    const quarter=bays/4;
    const sector=Math.round((i+.5)/quarter);
    const portal=upper?sector%2===0:sector%4!==3;
    const opening=portal&&Math.abs(i+.5-sector*quarter)<1;
    const bottom=(t:number)=>upper?firstCornice(t)-1.43:G;
    const top=(t:number)=>upper?R-.87:firstCornice(t)-1.404;
    const base=(t:number)=>opening?(upper?L+2.81:G+3.28):bottom(t);
    const h0=base(a),h1=base(b);
    // Keep a shallow dark room behind each curtain bay. The setback follows
    // the circular wall, so the glazing reads as depth from a moving camera.
    const mid=(a+b)*.5, radius=(r+s)*.5-.145;
    const roomBottom=(h0+h1)*.5, roomTop=(top(a)+top(b))*.5-.075;
    const bayWidth=Math.max(.16,radius*pitch-.045);
    k.box(Math.cos(mid)*radius,(roomBottom+roomTop)*.5,Math.sin(mid)*radius,
      bayWidth,Math.max(.12,roomTop-roomBottom),.034,m.dark,mid+pi/2);
    // A sparse warm strip gives the gallery a lived-in interior without
    // turning the facade into a uniformly lit ring.
    if ((i*17+(upper?5:0))%19===6) {
      k.box(Math.cos(mid)*(radius+.026),roomBottom+(roomTop-roomBottom)*.53,
        Math.sin(mid)*(radius+.026),bayWidth*.66,.026,.018,m.warm,mid+pi/2);
    }
    // Successive glass lights step back at a fin. The visible dark
    // return closes each sawtooth rather than hiding it with a transom.
    glass.quad(polar(a,r-.139,h0),polar(a,r-.139,top(a)),
      polar(b,s+.047,top(b)),polar(b,s+.047,h1),0,0,pitch*r,top(a)-h0);
    const low=portal&&i%quarter===0?h0:bottom(a);
    const pier=i%quarter===1||i%quarter===quarter-1;
    const p=polar(a,r-.052,low),q=polar(a,r-.052,top(a)+.023);
    k.box(p[0],(p[1]+q[1])/2,p[2],pier?.379:.244,q[1]-p[1],pier?.218:.09,m.bronze,a);
    frame.strut(polar(a,r-.14,top(a)),polar(b,s+.047,top(b)),.071);
    if(!opening)frame.strut(polar(a,r-.139,h0+.054),polar(b,s+.047,h1+.054),.083);
    const joint=upper?L+3.66:G+4.34;
    if(top(a)>joint+.12&&top(b)>joint+.12&&h0<joint&&h1<joint)
      batch(m.steel).strut(polar(a,r-.137,joint),polar(b,s+.048,joint),.021);
    if(!upper){
      const under=(a:number,offset:number)=>polar(a,roofLine(a)+offset,firstCornice(a)-1.411);
      batch(m.groove).quad(under(a,-.075),under(a,skirt(a)-roofLine(a)+.106),
        under(b,skirt(b)-roofLine(b)+.106),under(b,-.075));
    }
  }
  const entrance=(a:number)=>{
    const level=upper?L:G;
    const h=upper?2.81:3.28, r=line(a);
    const face=front(axis(a-.06,r),axis(a+.06,r));
    const half=r*Math.sin(pitch);
    for(const side of [-1,1]){
      const p=face(side*half,level);
      k.drum(p[0],p[2],level,level+h+.147,.135,m.bronze,12);
      // Fully open folding doors and full-height pulls against the
      // jambs. The two central bays remain clear into the ambulatory.
      const leaf=(u:number,v:number,y:number)=>face(side*(half-.058+u),level+y,v);
      glass.quad(leaf(0,0,.032),leaf(0,0,h-.018),leaf(-.17,-1.07,h-.018),leaf(-.17,-1.07,.032));
      for(const y of [.052,h-.056])frame.strut(leaf(0,0,y),leaf(-.17,-1.07,y),.053);
      frame.strut(leaf(-.17,-1.074,.03),leaf(-.17,-1.074,h),.063);
      batch(m.brass).strut(leaf(-.257,-.865,.42),leaf(-.257,-.865,h-.31),.034,6);
      for(const y of [.6,h-.53])batch(m.brass).strut(leaf(-.257,-.865,y),leaf(-.132,-.865,y),.032);
      // Rounded bronze haunch at each canopy support.
      const x=side*(upper?2.46:3.13);
      const fillet=(t:number,v:number)=>{
        const ang=t*pi/2;
        return face(x,level+h+v-.794*(1-Math.cos(ang)),.814*(1-Math.sin(ang))-.13);
      };
      frame.strut(face(x,level,-.143),face(x,level+h-.794,-.143),.215,8);
      for(let i=0;i<7;i++)frame.strut(fillet(i/7,0),fillet((i+1)/7,0),.211,6);
    }
    frame.strut(face(-half,level+h,-.046),face(half,level+h,-.046),.153);
    const w=upper?3.14:4.31,reach=upper?1.372:2.37;
    const brim:Plan=field(26).map(i=>{
      const a=i*pi/25;
      const [u,,v]=face(Math.cos(a)*w,0,reach*Math.sin(a)**.72-.487);
      return [u,v];
    });
    g.extrude({points:brim},level+h+.046,.187,m.bronze);
    wall(g,brim.slice(0,26),level+h+.199,level+h+.262,m.brass,brim,false);
    for(let i=-3;i<=3;i++){
      const [u,,v]=face(i*w/4.2,0,.58);
      k.drum(u,v,level+h+.021,level+h+.048,.056,m.warm,8);
    }
  };
  entrance(0);
  entrance(pi);
  if(!upper)entrance(pi/2);
}

export function orbitFacade(k:OrbitKit) {
  const {g,m,plate,strip,batch}=k;
  // The continuous first-floor surface includes the undercroft. The
  // coloured terrazzo finishes sit on this backing only inside the glass.
  const apron=ring(112,()=>32.1);
  g.extrude({points:apron},-.038,G+.038,m.paver);
  strip(m.paver,112,t=>[polar(t*tau,34.54,.084),polar(t*tau,32.1,G)]);
  for(const r of [30.73,31.67])k.band(m.slate,G+.003,r-.023,r+.023,112);
  // The upper floor stops at the glazing, leaving the public stairs and
  // the four transfer decks to the independent treads and landing surfaces.
  const upper=ring(128,a=>roofLine(a)+.012);
  plate(upper,L,m.mist);
  wall(g,ring(128,a=>roofLine(a)-.158),L-.315,L,m.groove);
  curtain(k,false);
  curtain(k,true);
  // The inner edge of the upper pair of flights is a level ribbon with
  // two open landings, facing the river and the development respectively.
  for(const center of [0,pi]){
    const sweep=(f:number):[number,number,number]=>{
      const a=center+(f*2-1)*74*deg;
      return [a,edge(3,a)+.093,R];
    };
    flutes(k,46,sweep,1.13,1.31);
    glassRail(k,32,sweep);
    for(let i=0;i<32;i++) {
      const [a,r]=sweep(i/32),[b,s]=sweep((i+1)/32);
      batch(m.warm).strut(polar(a,r-.24,R-.211),polar(b,s-.24,R-.211),.025);
    }
  }
  strip(m.bronze,96,t=>[polar(t*tau,roofLine(t*tau)-.055,R-.937),polar(t*tau,roofLine(t*tau)-.059,R-.118)]);
  // Above the first floor the soffit tilts with the gallery, while the
  // ceiling of the column-free central hall remains level.
  strip(m.pearl,96,t=>{
    const a=t*tau;
    return [polar(a,roofLine(a)-.037,mix(L,R,.712)),polar(a,roofLine(a)-.04,R-.089)];
  },true);
}
