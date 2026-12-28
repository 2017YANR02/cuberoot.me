import { ShapeGeometry, Vector3 } from 'three';
import { onFace } from './space-shanghai-block';
import { at, cuts, deck, east, gallery, gates, intervals, level, low,
  rampBounds, rampSide, stairFoot, stairHead, tangent, west, wheels, type Gate } from './space-shanghai-bund-landing-plan';
import { box, floor, type Wharf } from './space-shanghai-bund-landing-kit';

function stairs({m}:Wharf,{stairs:[left,right],ramp}:Gate) {
  const rise=(deck-low)/6, tread=(stairFoot-stairHead)/5;
  for(let j=0;j<6;j++) {
    const h=deck-j*rise, d=stairHead+j*tread;
    m.wall.quad(at(left,d,h-rise),at(left,d,h),at(right,d,h),at(right,d,h-rise));
    // Warm lights fit inside the riser beneath the bullnose.
    if(j%2===0) for(const s of [left+.47,right-.47]) {
      const y=h-.077;
      m.light.quad(at(s-.161,d+.004,y-.016),at(s-.161,d+.004,y+.016),
        at(s+.161,d+.004,y+.016),at(s+.161,d+.004,y-.016));
    }
    if(j===5) continue;
    floor(m.coping,left,right,d,d+tread-.039,h-rise,h-rise);
    floor(m.band,left,right,d+tread-.039,d+tread,h-rise,h-rise);
  }
  // Close each sawtooth side against the correct adjoining surface.
  // The stair touches low paving along its whole length on the ramp side.
  for(const s of [left,right]) {
    const side=s===left?-1:1;
    const edges=[stairHead,23.58,...[1,2,3,4].map(j=>stairHead+j*tread),stairFoot].sort((a,b)=>a-b);
    intervals(edges,(d,e)=>{
      const here=(d+e)/2;
      const step=deck-rise*(1+Math.floor((here-stairHead)/tread));
      const beside=side===ramp||here>23.58 ? low : deck;
      const h=Math.min(step,beside), H=Math.max(step,beside);
      const a=at(s,d,H), b=at(s,d,h), c=at(s,e,h), k=at(s,e,H);
      if((step-beside)*side>0)m.wall.quad(a,b,c,k);
      else m.wall.quad(k,c,b,a);
    });
  }
  for(const [d,h] of [[stairHead-.61,deck],[stairFoot+.32,low]]) {
    floor(m.warning,left+.24,right-.24,d,d+.3,h+.003,h+.003);
  }
  const rails=[left+.117,right-.117];
  if(right-left>10) rails.push((left+right)/2-1.52);
  for(const s of rails) {
    const atD=(d:number,h:number)=>at(s,d,h);
    for(const dy of [.674,.938]) {
      m.steel.chain([atD(stairHead-.36,deck+dy),atD(stairHead,deck+dy),
        atD(stairFoot,low+dy),atD(stairFoot+.36,low+dy)],.052,6);
    }
    for(const [d,h] of [[stairHead-.36,deck],[stairFoot+.36,low]]) {
      m.steel.strut(atD(d,h+.672),atD(d,h+.944),.049);
    }
    for(const [d,h] of [[stairHead-.22,deck],[stairFoot+.22,low]]) {
      m.rail.strut(atD(d,h),atD(d,h+.936),.061,6);
      m.steel.strut(atD(d,h),atD(d,h+.053),.113,6);
    }
  }
}

function ramp({m}:Wharf, gate:Gate) {
  const [start,lo,hi,end]=rampBounds(gate);
  const sign=gate.ramp;
  const grade=(s:number)=>low+(deck-low)*Math.max(0,Math.min(1,(s-lo)/(hi-lo)));
  const stops=cuts(Math.min(start,end),Math.max(start,end),[lo,hi],2.22);
  intervals(stops,(a,b)=>{
    const p=grade(a), q=grade(b);
    floor(m.paving,a,b,rampSide,stairHead,p,q);
    const side=(d:number,h:number,up:boolean)=>{
      const A=at(a,d,p),B=at(b,d,q),C=at(b,d,h),D=at(a,d,h);
      // Taper to a single triangle at each corner of the sloping landing.
      if(p!==h && up) m.wall.triangle(A,D,B);
      if(q!==h && up) m.wall.triangle(B,D,C);
      if(p!==h && !up) m.wall.triangle(D,A,B);
      if(q!==h && !up) m.wall.triangle(D,B,C);
    };
    side(rampSide,deck,true); side(stairHead,low,false);
    for(const d of [rampSide+.086,stairHead-.086]) {
      const outer=d<21;
      if (outer ? (a+b-2*hi)*sign>0 : (a+b-2*lo)*sign<0) continue;
      const high=(s:number)=>outer?deck:grade(s);
      for (const h of [.679,.94]) m.steel.strut(at(a,d,high(a)+h),at(b,d,high(b)+h),.048);
      const from=sign>0?a:b;
      const to=sign>0?b:a;
      m.rail.strut(at(from,d,grade(from)),at(from,d,high(from)+.944),.053);
      if(Math.abs(to-(outer?hi:end))<.0001)m.rail.strut(at(to,d,grade(to)),at(to,d,high(to)+.944),.053);
      if(outer) {
        // The strip sits on the vertical face, ending where the ramp
        // would bury it. Keep both handrail return landings clear.
        const light=(s:number)=>at(s,rampSide+.019,deck-.039);
        m.light.strut(light(a),light(b),.031);
      }
    }
  });
  // A short cheek closes the low end where it adjoins the nearest stair.
  const a=at(start,rampSide,low),b=at(start,rampSide,deck);
  const c=at(start,stairHead,deck),d=at(start,stairHead,low);
  if(sign<0)m.wall.quad(a,b,c,d);
  else m.wall.quad(d,c,b,a);
  // At the upper landing the low service strip behind the ramp ends
  // against the full-height platform on the far side of the gate.
  const p=at(end,stairHead,deck),q=at(end,stairHead,low);
  const r=at(end,23.58,low),t=at(end,23.58,deck);
  if(sign<0)m.wall.quad(p,q,r,t);
  else m.wall.quad(t,r,q,p);
}

function gallerySlope({m}:Wharf) {
  const [a,b]=gallery;
  m.paving.quad(at(a,stairFoot,low),at(a,rampSide,deck),at(b,rampSide,deck),at(b,stairFoot,low),a,stairFoot,b,rampSide);
  for(const s of gallery) {
    const p=at(s,rampSide,deck), q=at(s,23.58,deck), r=at(s,23.58,low), t=at(s,stairFoot,low);
    const y=deck-(deck-low)*(23.58-rampSide)/(stairFoot-rampSide);
    const u=at(s,23.58,y);
    if (s===a) { m.wall.triangle(q,p,u); m.wall.triangle(t,r,u); }
    else { m.wall.triangle(p,q,u); m.wall.triangle(r,t,u); }
    // Return a rail along each exposed edge of the service slope.
    const x=s===a?s+.124:s-.124;
    for(const h of [.675,.961])m.steel.strut(at(x,rampSide,deck+h),at(x,stairFoot,low+h),.053);
    for(const ratio of [0,.5,1]) {
      const d=rampSide+(stairFoot-rampSide)*ratio,base=deck-(deck-low)*ratio;
      m.rail.strut(at(x,d,base),at(x,d,base+.962),.058);
    }
  }
}

function screen(site:Wharf,a:number,b:number,d:number) {
  const {m}=site;
  const mid=(a+b)/2;
  const onRamp=gates.some(g=>{
    if(!g.ramp)return false;
    const [p,,,q]=rampBounds(g);
    return (mid-p)*(mid-q)<0;
  });
  const face=(u:number,h:number,v:number,k:number) => {
    const A=at(a,u,level(a)+h), B=at(b,u,level(b)+h);
    const C=at(b,v,level(b)+k), D=at(a,v,level(a)+k);
    return {A,B,C,D};
  };
  // Faces at opposite grades. The land-side stone courses
  // continue down beside the ramp. Gate leaves slide parallel to this wall.
  const front=(s:number)=>at(s,d-.2,onRamp?low:level(s));
  const top=(s:number)=>at(s,d-.2,level(s)+.386);
  m.wall.quad(top(a),front(a),front(b),top(b),a,.386,b,0);
  const {A,B,C,D}=face(d-.2,.386,d+.15,.386);
  m.coping.quad(D,A,B,C,a,0,b,.35);
  m.wall.quad(at(a,d+.15,low),D,C,at(b,d+.15,low),a,0,b,1.3);
  const n=Math.ceil((b-a)/2.7);
  for(const h of [.429,1.126,1.193]) {
    const w=h>1.15?.084:.048;
    m.steel.strut(at(a,d,level(a)+h),at(b,d,level(b)+h),w,4,h>1.15?.056:.041);
  }
  // Mesh panels remain open between the metal uprights.
  for(let i=0;i<n;i++) {
    const s=a+(b-a)*i/n;
    m.steel.strut(at(s,d,level(s)+.386),at(s,d,level(s)+1.18),.055);
    for(let j=1;j<=5;j++) {
      const x=s+(b-a)*j/(6*n), h=level(x);
      m.web.quad(at(x-.012,d,h+.43),at(x-.012,d,h+1.13),
        at(x+.012,d,h+1.13),at(x+.012,d,h+.43));
    }
  }
}

function gateLeaf({m,font,g}:Wharf,j:Gate) {
  const sign=j.ramp||-1, width=j.right-j.left;
  const end=sign<0?j.left:j.right;
  const u=end+sign*(width/2+.31);
  // Trackless flood gates are shown fully parked on the dry side. No rail
  // or threshold crosses the accessible opening.
  const f=tangent(u,24.088);
  box(m.steel,f,0,low+.424,0,width,.69,.23);
  box(m.rail,f,0,low+.153,0,width+.011,.065,.244);
  box(m.buff,f,0,low+.818,0,width+.055,.116,.272);
  box(m.steel,f,0,low+1.172,0,width+.026,.078,.135);
  for(const side of [-1,1]){
    const x=side*(width/2-.32);
    box(m.rubber,f,x,low+.043,0,.241,.086,.122);
    box(m.rail,f,x,low+.091,-.07,.303,.066,.027);
  }
  const count=Math.ceil(width/.371);
  for(let k=0;k<=count;k++) {
    const x=width*(k/count-.5);
    m.steel.strut(f(x,low+.862),f(x,low+1.172),.031);
  }
  for(const s of [j.left-.13,j.right+.13]) {
    const p=tangent(s,23.611);
    box(m.buff,p,0,1.285,0,.281,2.16,.604);
    box(m.coping,p,0,2.392,0,.302,.066,.648);
    box(m.rail,p,0,1.582,.31,.208,.318,.043);
    box(m.light,p,0,1.651,.335,.147,.042,.011);
  }
  if(j.number) {
    const f=tangent(j.right+.744,23.302);
    box(m.rail,f,0,1.915,.024,.653,.647,.132);
    box(m.steel,f,0,1.915,-.098,.372,.359,.157);
    box(m.steel,f,0,1.915,-.217,.072,.805,.082);
    box(m.light,f,0,2.203,.105,.592,.026,.033);
    // Numbers follow the Hongkou entrance map, west to east.
    const geo=font.generateShapes(String(j.number),1);
    const plaque=new ShapeGeometry(geo,2);
    plaque.computeBoundingBox();
    const size=plaque.boundingBox!.getSize(new Vector3());
    plaque.center().scale(.294/size.y,.294/size.y,1);
    onFace(g,f,plaque.translate(0,1.901,.102),m.ivory.material);
  }
}

export function entrances(site:Wharf) {
  for(const gate of gates) {
    stairs(site,gate);
    if(gate.ramp) ramp(site,gate);
    gateLeaf(site,gate);
  }
  gallerySlope(site);
  const {m}=site;
  for(const s of wheels) {
    const a=at(s,23.58,deck), b=at(s,23.58,low), c=at(s,stairFoot,low), d=at(s,stairFoot,deck);
    if(s===wheels[1])m.wall.quad(a,b,c,d);
    else m.wall.quad(d,c,b,a);
    const f=tangent(s,24.192);
    box(m.wall,f,0,deck+.183,0,.334,.37,1.381);
    box(m.coping,f,0,deck+.375,0,.357,.043,1.416);
    for(const h of [.429,1.126,1.193])m.steel.strut(f(0,deck+h,-.618),f(0,deck+h,.618),.069);
    for(const d of [-.616,-.221,.221,.616])
      m.steel.strut(f(0,deck+.385,d),f(0,deck+1.197,d),.048);
  }
  for(const x of [...gallery,west+.331,east-.261]) {
    const f=tangent(x,23.58),h=level(x);
    box(m.coping,f,0,(low+h+.407)/2,0,.155,h-low+.407,.383);
    box(m.steel,f,0,h+.807,0,.089,.813,.09);
  }
  const stops=cuts(west+.331,east-.261,[...wheels,...gallery,...gates.flatMap(g=>[
    g.left,g.right,...(g.ramp?rampBounds(g):[]),
  ])],27);
  intervals(stops,(a,b)=>{
    const s=(a+b)/2;
    if(s>gallery[0]&&s<gallery[1])return;
    if(gates.some(g=>s>g.left&&s<g.right))return;
    screen(site,a,b,s>wheels[0]&&s<wheels[1]?stairFoot+.2:23.58);
  });
}
