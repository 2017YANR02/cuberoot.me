import { at, cuts, east, intervals, level, tangent, west } from './space-shanghai-bund-landing-plan';
import { box, type Wharf } from './space-shanghai-bund-landing-kit';

// The upper knees cant slightly out over the working strip. The steel
// stringers kink in opposing pairs, opening a lozenge in each module.
// A deep timber rail caps the individual plug-in gates at exactly 1.20 m.
const toe=2.22;
function rake(y:number) {
  return toe-.165*y-.079*Math.max(0,(y-.964)/.192);
}
const point=(s:number,y:number)=>at(s,rake(y),level(s)+y);

function moduleRail({m}:Wharf,a:number,b:number) {
  const pitch=b-a;
  const sections=[0,.115,.266,.734,.885,1];
  const waves=[[.283,.426],[.418,.293],[.611,.746],[.746,.613]];
  // Ribbon bars show the same face on both sides. These short stamped
  // panels are open between every bar, including in the walking mesh.
  for(const [outer,inner] of waves) {
    for(let j=1;j<sections.length;j++) {
      const x=a+sections[j-1]*pitch, z=a+sections[j]*pitch;
      const left=j===3||j===4?inner:outer, right=j===2||j===3?inner:outer;
      const bias=inner>outer?.009:-.009;
      const end=(s:number,h:number)=>at(s,rake(h)+bias,level(s)+h);
      m.web.quad(end(x,left+.012),end(x,left-.012),end(z,right-.012),end(z,right+.012));
    }
  }
}

function socket({m}:Wharf,s:number) {
  const f=tangent(s,toe), y=level(s);
  // Set the thin socket plate into the paving at each removable post.
  const key=(u:number,d:number)=>f(u,y+.009,d);
  m.steel.quad(key(-.099,-.102),key(-.099,.102),key(.099,.102),key(.099,-.102));
  m.rail.strut(point(s,0),point(s,.98),.092,4,.069);
  m.rail.strut(point(s,.962),point(s,1.157),.091,4,.072);
}

// Metal caps close the two ends of the joinery. Its long sweeps
// have no coincident inner caps, even where the dock changes direction.
function cap({m}:Wharf,a:number,b:number) {
  const post=(s:number,d:number,h:number)=>at(s,rake(1.156)+d,level(s)+h);
  for(const y of [.158,.963]) m.rail.strut(point(a,y),point(b,y),.029,4,.037);
  const section=[[-.083,1.134],[-.083,1.191],[-.072,1.2],[.072,1.2],[.083,1.191],[.083,1.134]];
  for(let i=0;i<section.length;i++){
    const [d,h]=section[i], [e,k]=section[(i+1)%section.length];
    m.timber.quad(post(a,e,k),post(a,d,h),post(b,d,h),post(b,e,k),a,i*.064,b,(i+1)*.064);
  }
}

export function riverRail(site:Wharf) {
  const {m}=site;
  const start=west+.241,end=east-.18;
  // Preserve the surveyed bends while spacing 1.9–2.1 m bays within
  // each reach. The short Taiping return receives two separate panels.
  intervals(cuts(start,end,[],200),(a,b)=>{
    const n=Math.max(1,Math.round((b-a)/2.04)), w=(b-a)/n;
    for(let i=0; i<n; i++) {
      const x=a+i*w;
      socket(site,x);
      moduleRail(site,x,x+w);
      if(i%3===0) cap(site,x,a+Math.min(n,i+3)*w);
      // Keep small pools of amber light tucked under the timber lip.
      if (i%3===2) {
        const p=(v:number,y:number)=>at(v,rake(1.156)+.065,level(v)+y);
        const l=x+w*.21,r=x+w*.79;
        m.light.quad(p(l,1.106),p(l,1.135),p(r,1.135),p(r,1.106));
      }
      if (i%5===2) {
        const s=x+w/2, h=level(s), f=tangent(s,rake(.859));
        box(m.steel,f,0,h+.861,0,.422,.192,.018);
        const tile=(u:number,y:number)=>f(u,h+y,-.011);
        for (let k=0;k<4;k++) {
          const v=k===0?.111:.076, y=.911-k*.031;
          m.web.quad(tile(-v,y),tile(-v,y-.009),tile(v,y-.009),tile(v,y));
        }
      }
    }
  });
  socket(site,end);
  for(const s of [start,end]) {
    const f=tangent(s,rake(1.156));
    box(m.rail,f,0,level(s)+1.164,0,.023,.071,.17);
  }
}
