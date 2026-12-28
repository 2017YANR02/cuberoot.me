import { ShapeUtils, Vector2 } from 'three';
import type { Face, Point } from './space-shanghai-block';
import { deck, tangent } from './space-shanghai-bund-landing-plan';
import { box, type Wharf } from './space-shanghai-bund-landing-kit';

// Adjacent halves roll away from one another. The slat section curls up
// into a back rest at the far end, leaving an open middle facing the river.
// Map the deck's recessed wood joints across the section at 43 mm centres.
function seat({m}:Wharf,f:Face,x:number,n:number) {
  const section=(i:number):Point[]=>{
    const t=(i-n/2)/(n/2), a=Math.abs(t);
    const c=-.264*Math.sin(Math.PI*2*a-.85);
    const t1=Math.min(1,Math.max(0,(a-.62)/.229));
    const r=.046+.129*(.5-.5*Math.cos(a*Math.PI))+.246*t1*t1*(3-2*t1);
    return [[c+.29,.352],[c+.326,.402],[c+.295,.445],[c-.124,.428],
      [c-.188,.441+r*.14],[c-.215-r*.148,.433+r],[c-.293-r*.158,.437+r],
      [c-.235,.337-.051*Math.sin(a*Math.PI*1.22)**2]];
  };
  const surface=(i:number,[z,h]:Point)=>f(x+(i-n/2)*.215,deck+h,z);
  for(let i=0;i<=n;i++) {
    const u=section(i);
    if(!i||i===n) {
      const poly=u.map(([z,h])=>new Vector2(z,h));
      for(const [a,b,c] of ShapeUtils.triangulateShape(poly,[])) {
        const order=i===0?[a,b,c]:[c,b,a];
        m.timber.triangle(surface(i,u[order[0]]),surface(i,u[order[1]]),surface(i,u[order[2]]));
      }
    }
    if(i===n)continue;
    const v=section(i+1);
    let l=0;
    for(let j=0;j<u.length;j++) {
      const k=(j+1)%u.length;
      const r=l+Math.hypot(u[k][0]-u[j][0],u[k][1]-u[j][1]);
      m.slats.quad(surface(i,u[j]),surface(i+1,v[j]),surface(i+1,v[k]),surface(i,u[k]),
        l,i*.77+.016,r,(i+1)*.77+.016);
      l=r;
    }
  }
  // The ten independent iron feet follow the undulating centre line.
  for(let j=0;j<10;j++) {
    const i=n*(j+.5)/10;
    const dx=x+(i-n/2)*.215, dz=section(i)[3][0]+.124;
    const p=(y:number,d:number)=>f(dx,deck+y,dz+d);
    box(m.root,f,dx,deck+.022,dz+.003,.072,.044,.556);
    m.root.strut(p(.032,-.012),p(.348,.018),.067,4,.061);
    m.root.strut(p(.327,-.165),p(.327,.201),.074,4,.064);
  }
}

function trough({m}:Wharf,f:Face,x:number,z:number,w:number,l:number,h:number,
  seed:number, arch=0, tall=false) {
  // The copper pots stand on a dark plinth; the front of the larger
  // groups bows out into the space between banks of seating.
  const val=(n:number)=>{
    const v=5163.418*Math.sin(seed*77.25+n*573.271);
    return v-Math.floor(v);
  };
  const y=deck+h;
  const dz=(t:number)=>z+arch*(1-t*t*4);
  const rim=(t:number,dy:number,d:number)=>f(x+w*t,y+dy,dz(t)+d*l);
  const segments=arch?5:1;
  for(let j=0;j<segments;j++) {
    const a=j/segments-.5,b=(j+1)/segments-.5;
    for(const side of [-.5,.5]) {
      const p=rim(a,-h+.042,side), q=rim(a,0,side), r=rim(b,0,side), k=rim(b,-h+.042,side);
      if(side<0)m.root.quad(p,q,r,k);
      else m.root.quad(k,r,q,p);
    }
    m.green.quad(rim(a,-.029,-.5),rim(a,-.029,.5),rim(b,-.029,.5),rim(b,-.029,-.5));
    for(const s of [-.5,.5]) {
      const d=s*.942;
      m.root.quad(rim(a,0,Math.min(s,d)),rim(a,0,Math.max(s,d)),rim(b,0,Math.max(s,d)),rim(b,0,Math.min(s,d)));
    }
  }
  for(const s of [-.5,.5]) {
    const a=rim(s,-h+.042,.5),b=rim(s,0,.5),c=rim(s,0,-.5),d=rim(s,-h+.042,-.5);
    if(s<0)m.root.quad(a,b,c,d);
    else m.root.quad(d,c,b,a);
  }
  box(m.rubber,f,x,deck+.022,z+arch*.58,w*.833,.046,l*.686);
  const n=Math.ceil(w*l*10);
  const petals=seed%3===1?m.gold:m.bloom;
  for(let i=0;i<n;i++) {
    const t=(i+val(i)*.83)/n-.5, a=(seed+i)*2.397;
    const d=val(i+37)*.76-.38;
    const dx=x+t*w, q=dz(t)+d*l;
    const ux=Math.cos(a),uz=Math.sin(a);
    const k=.216+val(i*3+9)*.206;
    const shrink=tall?1.22:1;
    const halfWidth=k*.805;
    const leaf=(r:number,k:number)=>f(dx+ux*r,y+k,q+uz*r);
    m.leaf.quad(leaf(-halfWidth,k*shrink),leaf(-halfWidth,-.09),
      leaf(halfWidth,-.09),leaf(halfWidth,k*shrink),.002,.005,.444,.995);
    if(i%2===0)continue;
    const base=k*shrink*.924+.028;
    // Small double-sided cups sit on the sprigs, open to the sky.
    const petal=(x:number,h:number,z:number)=>f(dx+x,y+base+h,q+z);
    const radius=.051+.026*val(i+31);
    const px=radius*ux, pz=radius*uz;
    const a1=petal(px,.027,pz),b1=petal(-pz,.06,px),c1=petal(-px,.035,-pz),d1=petal(pz,.042,-px);
    const core=petal(0,-.031,0);
    petals.triangle(a1,b1,core); petals.triangle(b1,c1,core);
    petals.triangle(c1,d1,core); petals.triangle(d1,a1,core);
  }
}

function sunflower({m}:Wharf,f:Face,x:number,z:number,y:number,angle:number) {
  const u=Math.cos(angle), v=Math.sin(angle);
  const point=(a:number,h:number,d=0)=>f(x+a*u-d*v,y+h,z+a*v+d*u);
  m.leaf.quad(point(-.208,0),point(-.208,-.63),point(.208,-.63),point(.208,0),
    .002,.005,.444,.995);
  const petal=(a:number,r:number,d:number)=>point(Math.sin(a)*r,Math.cos(a)*r,d);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7,b=(i+1)*Math.PI*2/7;
    m.gold.triangle(petal(a-.085,.094,0),petal((a+b)*.5,.127,.013),point(0,0));
    m.gold.triangle(petal((a+b)*.5,.127,.013),petal(b+.085,.094,0),point(0,0));
  }
  m.root.quad(point(-.035,.031,.012),point(-.035,-.033,.012),point(.035,-.033,.012),point(.035,.031,.012));
}

// Each raised group mixes bedding plants with a clipped conical shrub.
function topiary({m}:Wharf,f:Face,x:number,z:number,h:number) {
  const point=(i:number,r:number,dy:number)=>f(x+r*Math.cos(i*Math.PI/4),deck+h+dy,z+r*Math.sin(i*Math.PI/4));
  const tiers=[[.24,.01],[.321,.27],[.266,.45],[.123,.856],[.059,.898]];
  for(let i=0;i<8;i++) {
    for(let j=1;j<tiers.length;j++) {
      const [r,y]=tiers[j-1], [r2,y2]=tiers[j];
      m.green.quad(point(i,r,y),point(i,r2,y2),point(i+1,r2,y2),point(i+1,r,y));
    }
    m.green.triangle(point(i,.059,.898),point(0,0,.92),point(i+1,.059,.898));
  }
}

function island(site:Wharf,s:number,d:number,seed:number) {
  const f=tangent(s,d);
  seat(site,f,0,24);
  for(const i of [-1,1]) {
    trough(site,f,i*1.34,-1.163,2.65,1.02,.782,seed+i,.154);
    trough(site,f,i*3.852,-.477,2.302,1.184,.542,seed+i+3,.489,true);
  }
  topiary(site,f,2.198,-1.11,.734);
  topiary(site,f,-3.489,-.13,.513);
  for(let i=0;i<5;i++) {
    const u=i*.293+.801;
    sunflower(site,f,-u,-.855,deck+1.27+.141*Math.sin(i*41+seed),Math.sin(i+seed)*.742);
  }
}

export function seats(site:Wharf) {
  // Group portable planters in drifts along the view walk. Keep open
  // sight lines at both boarding galleries, then resume east of each.
  const views=[76,129,221,254,302,344,353,360,379,390,398,415,452,489,550,580,626,688,719,759];
  for(let i=0;i<views.length;i++) {
    const s=views[i],f=tangent(s,4.567);
    for(const x of [-1,1]) {
      trough(site,f,x*1.42,-.095,1.497,.675,.362,i+x);
      trough(site,f,x*.325,.093,.618,.869,x<0?.67:.494,i+4+x);
    }
  }
  const gardens=[114,232,350,408,492,569,631,703];
  gardens.forEach((s,i)=>island(site,s,10.22+(i%3)*.44,i));
  for(const s of [66,149,289,444,553,680,758]) seat(site,tangent(s,8.96),0,24);
}
