import { at, cuts, east, gallery, gates, inland, intervals, level, low, masts,
  rampBounds, rampSide, stairHead, stairFoot, west, wheels } from './space-shanghai-bund-landing-plan';
import { course, floor, type Wharf } from './space-shanghai-bund-landing-kit';

// Footways 486271801 and 486271802 follow the shore below this raised
// working apron. Retain both mapped walks and all connecting roads.
function paving({m}:Wharf) {
  const transverse:number[]=[];
  for(let s=54;s<763;s+=21.6) transverse.push(s,s+.3);
  const lamps=masts.slice(1).map((s,i)=>(s+masts[i])/2);
  const stations=cuts(west,east,[...transverse,...lamps]);
  intervals(stations,(a,b)=>{
    const ha=level(a), hb=level(b);
    const stripe=transverse.some((x,i)=>i%2===0 && a>=x && b<=transverse[i+1]);
    const stone=stripe?m.band:m.flags;
    const field=(d:number,e:number,mat=stone)=>floor(mat,a,b,d,e,ha,hb,1.51,.608/.3);
    field(.35,1.59,m.band);
    // The open drain is recessed into the apron on both sides, with
    // aligned slots along the continuous chainage through the bends.
    course(m.rail,a,b,1.59,0,1.62,-.016);
    m.markers.quad(at(a,1.76,ha-.016),at(a,1.62,ha-.016),
      at(b,1.62,hb-.016),at(b,1.76,hb-.016),a,1,b,0);
    course(m.rail,a,b,1.76,-.016,1.79,0);
    field(1.79,2.4,m.edge);
    field(2.4,5.7);
    field(5.7,6.3,m.band);
    field(6.3,12.3,stripe?m.band:m.edge);
    // The existing plaza finish expects signed distance to the nearest
    // mast. Each section ends at a bisector, outside both pools of light.
    const mid=(a+b)/2;
    const pole=masts.reduce((p,q)=>Math.abs(q-mid)<Math.abs(p-mid)?q:p);
    if(stripe)field(12.3,19.8);
    else m.berth.quad(at(a,19.8),at(a,12.3),at(b,12.3),at(b,19.8),
      .74*(a-pole),19.7-19.8,.74*(b-pole),19.7-12.3);
    field(19.8,rampSide,m.band);
  });
}

// The open-ended quay apron resolves into a planted edge towards the park.
// The landing strip remains at the same datum as the adjacent running path.
function back({m}:Wharf) {
  const breaks=[west+.331,east-.261,...gallery,...wheels,...gates.flatMap(g=>[
    g.left,g.right,...g.stairs,...(g.ramp?rampBounds(g):[]),
  ])];
  const points=cuts(west,east,breaks);
  intervals(points,(a,b)=>{
    const y=level(a), z=level(b), s=(a+b)/2;
    const wheel=s>wheels[0]&&s<wheels[1];
    const through=s>gallery[0]&&s<gallery[1];
    const stairs=gates.some(g=>s>g.stairs[0]&&s<g.stairs[1]);
    const ramp=gates.some(g=>{
      if(!g.ramp)return false;
      const [u,,,v]=rampBounds(g);
      return s>Math.min(u,v) && s<Math.max(u,v);
    });
    if(!ramp&&!through) floor(m.flags,a,b,rampSide,stairHead,y,z,1.51,.608/.3);
    floor(m.paving,a,b,stairFoot,inland,low,low);
    if(stairs) return;
    if(ramp) {
      // Lower landing meets the park through the numbered gate. Behind
      // the ramp the wall is held further back than at the stair.
      floor(m.paving,a,b,stairHead,stairFoot,low,low);
      return;
    }
    // Leave footway 656626148 to the eastern gallery access slope.
    if (through) return;
    const depth=wheel?stairFoot:23.58;
    floor(m.flags,a,b,stairHead,depth,y,z,1.51,.608/.3);
    if (!wheel) floor(m.paving,a,b,depth,stairFoot,low,low);
    const p=at(a,depth,low), q=at(a,depth,y), u=at(b,depth,z), v=at(b,depth,low);
    // The breastwork closes the masonry at d=23.58 except at its two
    // end returns and the wider landing under the western gallery.
    if (!wheel && s>west+.331 && s<east-.261) return;
    if (y>low) m.wall.triangle(p,q,u,a,low,a,y,b,z);
    if (z>low) m.wall.triangle(p,u,v,a,low,b,z,b,low);
  });
}

// The front lip is a raised black and yellow wheelstop. Slant the colour
// changes on both vertical faces; each patch replaces the preceding paint.
function wheelstop({m}:Wharf) {
  intervals(cuts(west,east,[],24),(a,b)=>{
    const n=Math.max(2,2*Math.round((b-a)/1.13)), pitch=(b-a)/n;
    const slant=Math.min(.099,pitch*.34);
    for(let i=0;i<n;i++) {
      const x=a+i*pitch, z=a+(i+1)*pitch;
      const u=x+(i?slant:0),v=z+(i+1<n?slant:0);
      const stripe=i%2?m.yellow:m.rubber;
      const top=(s:number,d:number)=>at(s,d,level(s)+.187);
      stripe.quad(top(u,.35),top(u,0),top(v,0),top(v,.35));
      stripe.quad(top(u,0),at(x,0),at(z,0),top(v,0));
      stripe.quad(at(x,.35),top(u,.35),top(v,.35),at(z,.35));
    }
  });
  for(const s of [west,east]) {
    const a=at(s,0), b=at(s,0,low+.187), c=at(s,.35,low+.187), d=at(s,.35);
    if(s===west)m.rubber.quad(a,b,c,d);
    else m.rubber.quad(d,c,b,a);
  }
}

export function workingApron(site:Wharf) {
  const {m}=site;
  paving(site);
  back(site);
  wheelstop(site);
  intervals(cuts(west,east),(a,b)=>{
    course(m.armour,a,b,.178,-2.08,.178,-.432);
    course(m.rail,a,b,.178,-.432,.053,-.393);
    course(m.light,a,b,.053,-.393,.053,-.346);
    course(m.rail,a,b,.053,-.346,-.017,-.322);
    course(m.coping,a,b,-.017,-.322,-.017,-.046);
    course(m.band,a,b,-.017,-.046,0,0);
  });
  for(const s of [west,east]) {
    const cap=(a:number,b:number)=>{
      const p=at(s,a,low), q=at(s,b,low), u=at(s,b,-.56),v=at(s,a,-.56);
      if(s===west)m.wall.quad(p,q,u,v);
      else m.wall.quad(v,u,q,p);
    };
    cap(0,7); cap(7,14); cap(14,21); cap(21,28);
  }
}
