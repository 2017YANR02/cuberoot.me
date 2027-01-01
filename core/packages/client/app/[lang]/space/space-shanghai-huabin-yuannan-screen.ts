import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import type { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import type { Crew } from './space-shanghai-huabin-yuannan-lane';
import {
  centralStrip, endBraces, noiseWalls, southShoulder, vergeStrip, type Span,
} from './space-shanghai-huabin-yuannan-lane-plan';
import { Members } from './space-shanghai-tower-members';
import { leaf } from './space-xuhui-botany';

type Canopy=ReturnType<typeof neighboringTrees>;

// 2019 westbound service road and 2020 inside carriageway. The concrete
// base rises on approach to the portal while the upper rim stays level.
function barrier({m,frame,site}:Crew,side:number,edge:Span) {
  const {a,width,angle}=edge, f=frame(a,angle);
  const panel=new Members(site.g,site.finish('Acoustic panel',0x61666c,.26,.63,.009));
  const stone=new Members(site.g,site.finish('Formed concrete',0xc4c2b8,.04,.81,.031));
  const rim=new Members(site.g,site.finish('Angled enamel',0xd7d9ce,.12,.52,.023));
  panel.material.userData.spaceShaderKey='xuhui-aluminium-v1';
  stone.material.userData.spaceShaderKey='xuhui-concrete-v1';
  rim.material.userData.spaceShaderKey='xuhui-enamel-v1';
  const hand=(y:number)=>side*y;
  const n=Math.round(width/2.668),pitch=(width-.126)/n;
  const ramp=width-7*pitch;
  const sill=(x:number)=>1.203+1.572*Math.max(0,x-ramp)/(width-ramp);
  const cap=4.737,top=5.348;
  const corners=[0,ramp,width];
  for(let i=1;i<corners.length;i++) {
    const l=corners[i-1], r=corners[i], a=sill(l), b=sill(r);
    // Segment the sloping sill and both faces together to keep the
    // wall closed even if all thin rails disappear in the distant mesh.
    for(const s of [-1,1]){
      const u=s<0?l:r,v=s<0?r:l,y=s<0?a:b,z=s<0?b:a;
      const wall=.174*s,face=.052*s;
      stone.quad(f(u,-.18,wall),f(u,y,wall),f(v,z,wall),f(v,-.18,wall));
      panel.quad(f(u,y,face),f(u,cap,face),f(v,cap,face),f(v,z,face));
      for(const t of [.267,.79]) {
        const w=.186*s;
        m.grey.quad(f(u,t,w),f(u,t+.027,w),f(v,t+.027,w),f(v,t,w));
      }
    }
    stone.quad(f(l,a,-.174),f(l,a,.174),f(r,b,.174),f(r,b,-.174));
    m.grey.strut(f(l,a+.025),f(r,b+.025),.392,4,.067);
    rim.strut(f(l,a+.071),f(r,b+.071),.425,4,.051);
  }
  for(const s of [-1,1]){
    const u=s<0?0:width,p=-.174*s,q=-.052*s;
    stone.quad(f(u,-.18,p),f(u,sill(u),p),f(u,sill(u),-p),f(u,-.18,-p));
    panel.quad(f(u,sill(u),q),f(u,cap,q),f(u,cap,-q),f(u,sill(u),-q));
  }
  box(f,stone,width/2,.114,0,width,.463,.527);
  box(f,m.grey,width/2,.355,0,width,.052,.563);
  const deflector=hand(.307);
  const p=f(0,cap),q=f(width,cap),r=f(width,top,deflector),t=f(0,top,deflector);
  rim.quad(p,q,r,t);
  rim.quad(t,r,q,p);
  for(const y of [1.728,2.314,2.818,3.443,4.104,cap]){
    const length=y>=sill(width)?width:ramp+(width-ramp)*(y-sill(0))/(sill(width)-sill(0));
    box(f,m.steel,length/2,y,0,length,.041,.162);
  }
  box(f,m.steel,width/2,top,deflector,width,.047,.076);
  for(let i=0;i<=n;i++) {
    const x=.063+pitch*i,y=sill(x);
    box(f,rim,x,(cap+y)/2,0,.126,cap-y,.196);
    box(f,m.steel,x,y+.114,0,.162,.112,.253);
    rim.strut(f(x,cap-.041),f(x,top+.021,deflector),.124,4,.12);
    box(f,m.steel,x,cap,0,.143,.184,.215);
    if(i===n)continue;
    for(const h of [x,x+pitch/2]) {
      const y=sill(h);
      for(const d of [-.188,.188]) {
        const w=d<0?-.012:.012;
        m.grey.quad(f(h+w,.375,d),f(h+w,y-.038,d),f(h-w,y-.038,d),f(h-w,.375,d));
      }
    }
  }
  panel.flush();
  stone.flush();
  rim.flush();
}

// The last low panels turn into angled concrete fins. Do not block the
// bend from the service lanes west of these fins.
function braces({m,frame}:Crew,edge:Span,side:number) {
  const {a,width,angle}=edge,f=frame(a,angle);
  box(f,m.grey,width/2,.078,0,width,.434,.408);
  box(f,m.steel,width/2,.699,0,width,.811,.144);
  box(f,m.white,width/2,1.108,0,width,.096,.239);
  for(let i=0;i<4;i++){
    const x=width*(i+.5)/4;
    for(const s of [-1,1]){
      const foot=f(x-.287,.701,.113*s);
      m.iron.strut(foot,f(x+.143,1.094,.113*s),.058);
      m.iron.strut(foot,f(x+.143,.308,.113*s),.058);
    }
    m.steel.strut(f(x-.284,.701,side*.127),f(x+.128,.702,side*.127),.071,4,.585);
  }
}

function hedge({frame,m}:Crew,trees:Canopy,edge:Span,middle=false) {
  const {a,width,angle}=edge, f=frame(a,angle);
  const top=middle?.576:.179, span=middle?.556:.534;
  box(f,m.grey,width/2,(top-.132)/2,0,width,top+.132,span);
  box(f,m.steel,width/2,top-.071,0,width,.073,span+.061);
  box(f,m.shade,width/2,top+.169,0,width,.376,span*.589);
  const n=Math.round(width/(middle?.486:.448));
  for(let j=0;j<n;j++) {
    const [x,,z]=f(width*(j+.5)/n,0);
    const h=(middle?.522:.71)+((j*43)%19)*.0048;
    trees.plants.tuft(leaf.privet,x,top-.031,z,middle?.818:.697,h,4,.113);
  }
}

function southVerge({local}:Crew,trees:Canopy) {
  const [a,b,c,d]=southShoulder;
  for(let j=0;j<171;j++) {
    const t=(j+.5)/171;
    const v0=a[1]+(b[1]-a[1])*t,v1=d[1]+(c[1]-d[1])*t;
    const [x,z]=local([a[0]+(b[0]-a[0])*t,(v0+v1)*.5]);
    trees.plants.tuft(leaf.privet,x,.079,z,v1-v0,.497+.502*t+.084*Math.cos(j*5.353),4,.18);
  }
}

function swanNeck({m}:Crew,f:Face,x:number) {
  const v=-.236;
  box(f,m.grey,x,.419,v,.545,.981,.486);
  box(f,m.steel,x,.974,v,.473,.149,.382);
  let foot=f(x,1.033,v);
  for(let i=1;i<=9;i++){
    const a=i*Math.PI/18;
    const end=f(x,1.033+7.721*Math.sin(a),v+3.87*(1-Math.cos(a)));
    m.white.strut(foot,end,.257-.163*i/9,7);
    foot=end;
  }
  box(f,m.iron,x,8.742,v+4.076,.307,.131,.793);
  box(f,m.lamp,x,8.666,v+4.076,.263,.059,.642);
}

function stripes({frame,m}:Crew) {
  const {a,width,angle}=centralStrip, f=frame(a,angle);
  for(const s of [-1,1]) {
    const run=width+1;
    for(const z of [.86,8.12])
      box(f,m.white,run/2,.045,z*s,run,.011,.121);
    for(let x=width+5-8.44;x>1.82;x-=8.44)
      box(f,m.white,x,.045,s*4.56,3.63,.011,.128);
  }
}

export function soundBarrier(scene:Crew,trees:Canopy) {
  const north=noiseWalls[0];
  for(let i=0;i<noiseWalls.length;i++) {
    const side=i===0?1:-1;
    barrier(scene,side,noiseWalls[i]);
    braces(scene,endBraces[i],side);
  }
  const f=scene.frame(north.a,north.angle);
  // The easternmost pole shares the portal's 34 m rhythm.
  for(let x=north.width+6-34;x>4;x-=34)swanNeck(scene,f,x);
  hedge(scene,trees,centralStrip,true);
  hedge(scene,trees,vergeStrip);
  southVerge(scene,trees);
  stripes(scene);
}
