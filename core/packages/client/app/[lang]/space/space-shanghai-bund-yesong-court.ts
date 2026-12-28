import { ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark, type Plan } from './space-shanghai-block';
import { north, east, west, plan, halfWidth, halfDepth, moonZ, paving, pair, seq, type Yard } from './space-shanghai-bund-yesong-kit';
import type { Vec3 } from './space-state';

function palm(yard: Yard, x:number, y:number, z:number, h:number, lean:number) {
  const {m,g,quad,tri}=yard;
  g.beam([x,y,z],[x+lean,y+h,z+.127],.117,m.drain,.103,true);
  for (const j of seq(17)) {
    const phase=2.4*j, a=Math.cos(phase), b=Math.sin(phase);
    const size=.89+.18*Math.cos(j*.72), rise=.314+.63*j/17;
    const at=(t:number,u:number):Vec3=>[x+lean+size*t*a-u*b,
      y+h+.808*Math.sin(t*2.61)+rise*t-.975*t*t-.445*Math.abs(u),z+.127+size*t*b+u*a];
    for (const i of seq(4)) {
      const t=i/4, next=(i+1)/4, w=.086*(1+.32*i);
      if (i===3) tri(m.leaf,at(t,-w),at(next,0),at(t,w));
      else quad(m.leaf,at(t,-w),at(next,-w*.906),at(next,w*.906),at(t,w));
      for (const side of pair)
        tri(m.leaf,at(t,side*w*.76),at(next+.114,side*w*1.415),at(next,side*w*.615));
    }
  }
}

function courtGate(yard: Yard,font: Font) {
  const {g,m,box,panel,quad,drum}=yard;
  const street=north(-19.331,-22.05);
  // Shallow pitched glass over the vehicle gate, with the folding gates
  // drawn back so there is a pedestrian route through the forecourt.
  box(street,0,4.345,-.756,.086,.105,3.28,m.drain);
  for (const s of pair) {
    const x=s*3.524;
    box(street,x,1.768,-.437,.524,3.086,.674,m.timber);
    for (const i of seq(16)) panel(street,x,.44+i*.173,-.096,.521,.017,m.drain);
    box(street,x,3.273,-.437,.704,.156,.741,m.drain);
    box(street,x,3.312,-.756,.145,.118,3.367,m.drain);
    for (const side of pair)
      g.beam(street(x,2.916,-.437),street(x,3.278,-.437+side*.857),.069,m.drain);
    for (const z of [-2.392,-1.551,-.708,.111,.882]) {
      g.beam(street(0,4.348,z),street(x,3.317,z),.1,m.drain,.134);
    }
    for (const i of [1,2]) box(street,x*i/3,4.345-i*.345,-.756,.086,.105,3.28,m.drain);
    const p=street(.01*s,4.389,.893),q=street(x,3.366,.893);
    const r=street(x,3.366,-2.402),t=street(.01*s,4.389,-2.402);
    quad(m.clear,p,q,r,t);
    for (const j of seq(7)) {
      const u=s*(3.116-j*.137);
      box(street,u,.866,-.614,.031,1.288,.117,m.seams);
      if (j<6) for (const side of pair)
        g.beam(street(u,.897+side*.473,-.555),street(u-s*.136,.897-side*.473,-.555),.024,m.seams);
    }
    box(street,2.249*s,.851,-.582,.113,1.196,.141,m.seams);
    box(street,x,2.351,-.015,.178,.284,.152,m.opal);
    box(street,x,2.499,-.013,.223,.058,.179,m.drain);
  }
  const x=-4.685;
  box(street,x,1.703,-1.547,1.87,2.95,2.724,m.timber);
  for (const k of seq(16)) panel(street,x,.433+k*.166,-.18,1.84,.017,m.drain);
  box(street,x,3.138,-1.547,2.114,.16,2.991,m.drain);
  const casement=west(-18.303,-17.803);
  box(casement,0,1.879,0,2.115,1.323,.082,m.iron);
  for (const i of [-1,0,1]) panel(casement,i*.676,1.879,.051,.626,1.238,m.sheer);
  box(street,x,2.033,-.141,.821,.423,.079,m.brass);
  wordmark(g,street,font,'388',[x,2.038,-.1],.649,.241,m.iron,{weight:0,depth:.022,curveSegments:2,spacing:.13});
  box(plan,-15.286,.449,-17.824,2.363,.457,2.528,m.red);
  box(plan,-15.286,.688,-17.824,2.344,.105,2.511,m.leaf);
  palm(yard,-15.747,.73,-17.922,3.049,.144);
  palm(yard,-14.861,.73,-18.294,4.312,-.229);
  for (const u of [-1.19,1.19]) {
    const f=east(-25.732,-14.5+u);
    drum(f,0,.407,.086,.18,.364,m.drain,.213);
    drum(f,0,.581,.086,.223,.058,m.seams);
  }
}

export function planter(yard:Yard,x:number,y:number,z:number) {
  const {m,drum,tri}=yard;
  drum(plan,x,y+.053,z,.164,.104,m.navy,.229,14);
  drum(plan,x,y+.245,z,.229,.307,m.navy,.284,14);
  drum(plan,x,y+.45,z,.284,.124,m.navy,.256,14);
  drum(plan,x,y+.51,z,.274,.067,m.navy,.279,14);
  drum(plan,x,y+.494,z,.283,.014,m.brass,.285,14);
  for (const i of seq(19)) {
    const t=i*2.4, c=Math.cos(t), s=Math.sin(t);
    const p=(l:number,d:number,h:number):Vec3=>[x+l*c-s*d,y+h,z+l*s+c*d];
    const w=.39+.162*Math.cos(i*.29),h=.976+.242*Math.sin(i*.52);
    tri(m.leaf,p(0,0,.51),p(w*.449,-.095,h),p(w*.461,.093,h));
    tri(m.leaf,p(w*.449,-.095,h),p(w,0,h-.126),p(w*.461,.093,h));
  }
}

// The black plaque on the street corner has a raised title, cast volutes
// and four brass studs. Keep fine-print baselines as relief at this scale.
function plaque(yard: Yard,font: Font) {
  const {m,skin,tri,quad,ball,panel}=yard;
  const f=north(-halfDepth,-halfWidth+.529), y=1.773;
  const quarter:Plan=[[0,.217],[.064,.208],[.119,.189],[.232,.189],[.253,.186],
    [.271,.166],[.288,.151],[.326,.137],[.341,.111],[.343,0]];
  const edge:Plan=[];
  for (const [a,b] of [[1,1],[1,-1],[-1,-1],[-1,1]]) {
    const points=a===b?quarter:quarter.slice().reverse();
    for (const [u,v] of points.slice(0,-1)) edge.push([a*u,y+b*v]);
  }
  skin(f,edge,.001,.042,m.ebony);
  function engrave(text:string,x:number,h:number,width:number,height:number) {
    const geometry=new ShapeGeometry(font.generateShapes(text,1),text.length>20?1:2);
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox!, positions=geometry.getAttribute('position');
    const ix=geometry.index!.array;
    const p=(i:number)=>{
      const v=height*((positions.getY(i)-min.y)/(max.y-min.y)-.5);
      return f(x+width*((positions.getX(i)-min.x)/(max.x-min.x)-.5)+(text.length>20 ? .2*v : 0),y+h+v,.044);
    };
    for (let i=0;i<ix.length;i+=3) {
      const a=p(ix[i]), b=p(ix[i+1]), c=p(ix[i+2]);
      if (Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))>1e-9) tri(m.brass,a,b,c);
    }
    geometry.dispose();
  }
  const line=(points:Plan,width:number,z=.044)=>{
    for (let i=1;i<points.length;i++) {
      const [x,h]=points[i-1],[u,v]=points[i], d=width/(2*Math.hypot(x-u,h-v));
      const a=(h-v)*d,b=(u-x)*d;
      quad(m.brass,f(x-a,y+h-b,z),f(u-a,y+v-b,z),f(u+a,y+v+b,z),f(x+a,y+h+b,z));
    }
  };
  engrave('SMART MUSEUM',0,.123,.198,.019);
  for (const [j,c] of ['松','船','旧','址'].entries()) engrave(c,[1,2,4,5][j]*.068-.17,.065,.048,.047);
  // These two cast characters are absent from the shared sign typeface.
  const stroke=(i:number,p:Plan)=>line(p.map(([u,v])=>[i*.068-.197+u*.054,.039+v*.054]),.004);
  stroke(0,[[.03,.89],[.529,.89]]);
  stroke(0,[[.143,.89],[.143,.207]]);
  stroke(0,[[.443,.89],[.443,.032]]);
  for (const v of [.662,.449]) stroke(0,[[.143,v],[.443,v]]);
  stroke(0,[[.019,.175],[.547,.279]]);
  stroke(0,[[.616,.031],[.616,.878],[.924,.878],[.785,.557],[.919,.409],[.943,.307],[.911,.216],[.806,.213],[.746,.244]]);
  stroke(3,[[.937,.88],[.246,.88],[.236,.485],[.17,.186],[.039,.05]]);
  for (const side of pair) {
    for (const k of pair) {
      ball(f,.264*side,y+.129*k,.048,.014,.014,.008,m.brass);
      const scroll:Plan=seq(18).map(i=>{
        const t=i*.297;
        return [side*(.296+(.016-.00061*i)*Math.cos(t)),k*(.021+(.016-.00061*i)*Math.sin(t))];
      });
      line([[side*.292,k*.099],[side*.304,k*.093],[side*.294,k*.064],...scroll],.0029);
    }
    line([[side*.218,.151],[side*.084,.154],[side*.039,.179],[side*.013,.165],[side*.033,.158]],.0026);
    line([[side*.125,-.153],[side*.026,-.155],[0,-.173]],.0024);
  }
  engrave('Former Site of Shanghai Dock & Engineering Company',0,.019,.39,.013);
  for (const [v,start,w,n] of [[-.037,-.209,.424,22],[-.057,-.234,.139,7],
    [-.082,-.216,.434,19],[-.101,-.233,.4,18],[-.122,-.231,.151,7]])
    for (const j of seq(n)) panel(f,start+w*(j+.5)/n,y+v,.044,w/n-.004,.004+.003*(j%3),m.brass);
  panel(f,.18,y-.136,.045,.044,.056,m.stone);
}

export function courtyard(yard:Yard,font: Font) {
  const {m,box,arch}=yard;
  box(plan,-6.341,paving-.111,-1.257,44.85,.222,41.114,m.paving);
  for (const z of [-11.153,1.85,11.09]) {
    box(plan,-20.296,paving+.003,z,.543,.01,.424,m.drain);
    for (const j of seq(8)) box(plan,-20.517+j*.063,paving+.013,z,.023,.012,.39,m.seams);
  }
  courtGate(yard,font);
  planter(yard,-15.021,paving,moonZ-2.316);
  plaque(yard,font);
  const n=north(-halfDepth);
  // Cast ring on the brick pier between the third and fourth bays.
  arch(n,-3.51,6.989,.007,.316,.316,.082,.063,m.stone,12,0,Math.PI-.001);
  arch(n,-3.51,6.989,.007,.316,.316,.082,.063,m.stone,12,Math.PI,2*Math.PI-.001);
}
