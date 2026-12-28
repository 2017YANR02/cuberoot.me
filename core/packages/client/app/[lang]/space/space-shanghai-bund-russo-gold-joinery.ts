import type { Face, Plan } from './space-shanghai-block';
import { arc, clipped, left, loop, pi, portal, rect, right, shift, signs, south, tau,
  type Paint, type Room } from './space-shanghai-bund-russo-gold-kit';

export const doorway=2.032,head=3.754,caseDepth=.274;
const lightW=1.661,low=.815,high=3.558;
export const recess=(u:number)=>rect(u,(low+high)*.5,lightW,high-low);

function pleat(k:Room,f:Face,w:number,a:number,b:number,depth:number,n:number,mat:Paint) {
  const {quad}=k;
  const point=(i:number,j:number)=>{
    const t=i/n,v=j/4;
    const phase=tau*(i/4+.081*Math.sin(v*pi)+.023*Math.sin(i));
    return f((t-.5)*w*(1-.074*v)+.003*Math.sin(phase),a+(b-a)*v+.006*Math.cos(phase),
      depth+.031*Math.cos(phase)+.009*Math.sin(5*v-t*7));
  };
  for(let i=0;i<n;i++)for(let j=0;j<4;j++)
    quad(mat,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
}

export function curtainedWindow(k:Room,f:Face) {
  const {m,part,sheet,quad,stroke,acanthus,fan}=k;
  sheet(f,0,2.193,-.158,1.791,2.935,m.border);
  for(const s of signs)part(f,s*.852,2.186,-.068,.08,2.787,.219,m.teak);
  part(f,0,3.554,-.036,1.764,.089,.137,m.teak);
  // A three-part radiator cover under each lowered curtain.
  part(f,0,.418,.047,1.923,.836,.223,m.plaster);
  part(f,0,.086,.162,1.993,.121,.089,m.relief);
  part(f,0,.751,.162,1.989,.13,.118,m.plaster);
  part(f,0,.824,.099,2.062,.067,.333,m.bronze);
  for(const [x,w] of [[-.682,.273],[0,.867],[.682,.273]]){
    sheet(f,x,.407,.162,w,.38,m.grille);
    stroke(f,loop(rect(x,.407,w+.05,.429)),.164,.029,m.relief);
    const n=x?7:19;
    for(let i=1;i<n;i++)sheet(f,x+w*(i/n-.5),.407,.169,.011,.369,m.bronze);
  }
  pleat(k,f,1.751,.854,3.613,.063,56,m.drape);
  // Thin woven stripes continue through the shallow folds.
  for(let i=-6;i<=6;i++){
    const x=i*.124;
    stroke(f,[[x,.863],[x*.982,1.539],[x*.97,2.231],[x*.929,3.401]],.111,.008,m.relief);
  }
  part(f,0,3.536,.089,1.933,.182,.216,m.border);
  part(f,0,3.636,.092,1.968,.057,.239,m.teak);
  for(let i=-2;i<=2;i++){
    const centre=i*.365;
    const p=(t:number,h:number,z:number)=>f(centre+(t-.5)*.369,
      3.289+.136*Math.cos(pi*2*t)+h,z+.023*Math.sin(7*t));
    for(let j=0;j<10;j++){
      const a=j/10,b=(j+1)/10;
      const top=(t:number)=>f(centre+(t-.5)*.369,3.607,.211+.014*Math.cos(t*9));
      quad(m.drape,p(a,0,.213),p(b,0,.213),top(b),top(a));
      quad(m.border,p(a,-.038,.237),p(b,-.038,.237),p(b,.006,.237),p(a,.006,.237));
      quad(m.gilt,p(a,-.008,.242),p(b,-.008,.242),p(b,.009,.242),p(a,.009,.242));
      const bottom=3.289+.136*Math.cos(pi*2*a);
      sheet(f,centre+(a-.5)*.369,bottom-.058,.25,.009,.047,m.brass);
    }
    fan(f,centre,3.411,.253,arc(centre,3.411,.037,.056,8),m.relief,.02);
    for(const s of signs)acanthus(f,[centre,3.403],[centre+.102*s,3.514],.028,.25,m.relief,.016);
  }
}

export function doorwayTrim(k:Room) {
  const {m,part,sheet,rod,stroke,fan,ring}=k;
  const salon=right(south,portal),outer=left(south+caseDepth,portal);
  const radius=doorway/2,spring=2.639;
  // Full-depth jambs on the two sides of the opening, with linen behind
  // the timber rails and a leaded transom visible from either room.
  for(const s of signs)part(salon,s*radius,head/2,-caseDepth/2,.112,head+.018,caseDepth+.093,m.teak);
  part(salon,0,head,-caseDepth/2,doorway+.093,.122,caseDepth+.095,m.teak);
  part(salon,0,spring,-caseDepth/2,doorway,.143,.18,m.inlay);
  for(const f of [salon,outer]){
    for(const s of signs){
      part(f,s*(radius+.055),head/2,.044,.119,head+.117,.084,m.inlay);
      part(f,s*(radius+.132),head/2,.031,.065,head+.143,.056,m.teak);
      part(f,s*(radius+.104),.146,.074,.223,.292,.127,m.inlay);
    }
    part(f,0,head+.037,.082,doorway+.405,.129,.135,m.teak);
    part(f,0,head+.128,.072,doorway+.496,.067,.171,m.inlay);
    sheet(f,0,head+.059,.155,doorway+.319,.021,m.brass);
    for(const u of [-.759,-.415,0,.415,.759]){
      const p:Plan=[[u-.138,3.144],[u,2.896],[u+.138,3.144],[u,3.402]];
      stroke(f,loop(p),-.093,.019,m.bronze);
      fan(f,u,3.144,-.091,arc(u,3.144,.044,.062,7),m.gilt,.009);
    }
    for(const y of [2.808,3.144,3.534])sheet(f,0,y,-.098,1.906,.022,m.bronze);
    for(let i=-4;i<=4;i++)sheet(f,i*.211,3.188,-.096,.019,.979,m.bronze);
  }
  sheet(salon,0,(head+spring)*.5,-caseDepth/2,1.948,head-spring,m.glass);
  const w=.944,leafH=2.537;
  for(const s of signs){
    // One leaf folds into the enclosed gallery, leaving a clear route
    // from the loggia to Room 300. The opening angle is an access choice.
    const a=s<0?0:1.477,c=Math.cos(a),t=Math.sin(a);
    const leaf:Face=(u,y,z=0)=>salon(.949*s+c*(u-s*w/2)-t*z,y,-caseDepth/2+t*(u-s*w/2)+c*z);
    part(leaf,0,.408,0,w,.762,.088,m.teak);
    part(leaf,0,leafH-.014,0,w,.122,.089,m.inlay);
    part(leaf,0,.78,0,w,.084,.106,m.inlay);
    for(const u of signs)part(leaf,u*(w/2-.038),1.337,0,.076,2.507,.091,m.inlay);
    for(const side of signs){
      const face:Face=(x,y,z=0)=>leaf(side*x,y,side*z);
      const rim=(q:number)=>loop(clipped(0,.418,.682+q,.491+q,.072));
      ring(face,rim(.067),rim(0),.052,.089,m.inlay);
      stroke(face,rim(-.022),.052,.013,m.brass);
      pleat(k,face,w-.109,.805,2.491,.046,28,m.linen);
      const x=-s*side*.405;
      part(face,x,1.166,.069,.065,.285,.037,m.brass);
      for(const h of [1.084,1.25])rod(face(x,h,.07),face(x,h,.146),.016,m.gilt,5);
      rod(face(x,1.072,.146),face(x,1.261,.146),.019,m.gilt,7);
    }
  }
}

// Filled returns between fields of panelling stop at the two door stiles.
export function dado(k:Room,f:Face,w:number) {
  const {m,part,mould,sheet,stroke}=k;
  part(f,0,.655,.033,w,1.311,.086,m.plaster);
  const n=Math.max(1,Math.round(w/1.339)),step=w/n;
  for(let i=0;i<n;i++){
    const u=(i-(n-1)*.5)*step;
    sheet(f,u,.699,.079,step-.111,.948,m.wall);
    stroke(f,loop(rect(u,.699,step-.134,.936)),.083,.024,m.relief);
    stroke(f,loop(rect(u,.699,step-.182,.89)),.086,.025,m.plaster);
  }
  for(const [y,h,z,mat] of [[.078,.156,.122,m.relief],[.169,.038,.135,m.plaster],
    [1.252,.039,.092,m.relief],[1.307,.089,.13,m.plaster],[1.357,.019,.133,m.relief],
    [1.389,.049,.151,m.plaster]] as const)mould(f,0,y,.06,w,h,z-.06,mat);
}

export function splitDado(k:Room,f:Face,l:number,r:number) {
  if(r>l+.25)dado(k,shift(f,(l+r)/2),r-l);
}
