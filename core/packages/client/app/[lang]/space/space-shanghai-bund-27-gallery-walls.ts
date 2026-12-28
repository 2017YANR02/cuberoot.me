import { localFace, type Face } from './space-shanghai-block';
import { back, corridor, east, end, flank, floor, front, limit, main, middle, PI, pitch, side,
  signs, top, west, type Kit } from './space-shanghai-bund-27-gallery-kit';
import { sconce } from './space-shanghai-bund-27-gallery-lights';

function pilaster(k:Kit,f:Face,x:number,w:number){
  const {m,trim,rect}=k;
  trim(f,x,1.961,.004,w,3.922,.088,m.timber);
  rect(f,x,2.009,.095,w*.721,3.127,m.grain,.421);
  for(const [h,v,z,q] of [[.094,.188,.155,.069],[.216,.059,.174,.083],
    [.271,.062,.137,.036],[3.617,.053,.133,.023],[3.681,.084,.171,.066],
    [3.802,.162,.184,.086],[3.911,.074,.212,.133],[3.969,.042,.247,.161]])
    trim(f,x,h,.044,w+q,v,z-.044,m.timber);
  for(const s of signs) {
    trim(f,x+s*w*.405,1.934,.091,.023,3.215,.017,m.shadow);
    for(const t of signs) {
      const u=x+s*w*.29+t*.017;
      k.rail([f(u,3.747,.182),f(u+s*.032,3.803,.221),f(u+s*.012,3.857,.239),
        f(u-s*.045,3.866,.221),f(u-s*.058,3.827,.206)],.012,m.polish,4);
    }
  }
}

// The two openings on the sides use the existing 736 mm narrow lights.
// An independent 1461 mm central sash retains the original exterior bar.
function riverLights(k:Kit) {
  const {m,quad,trim,rect}=k;
  const b=9.624-floor,t=12.284-floor;
  const pane=1.622;
  for(let j=-2;j<=2;j++){
    const cx=j*pitch,f=east(cx,front);
    const a=j===-2?-end-cx:-pitch/2,right=j===2?end-cx:pitch/2;
    const mid=(a+right)/2,w=right-a;
    rect(f,mid,b/2,0,w,b,m.timber,.46);
    rect(f,mid,(t+top)/2,0,w,top-t,m.timber,.51);
    for(const [h,H,d] of [[.078,.156,.072],[.174,.054,.092],[3.201,.115,.089],[3.318,.128,.121],
       [3.436,.111,.142],[3.539,.103,.089],[3.981,.076,.146],[4.048,.068,.184],[4.132,.117,.211]])
      trim(f,mid,h,-.003,w,H,d,m.timber);
    for(const u of [-1.29,0,1.29]) {
      rect(f,u,.299,.009,1.205,.173,m.grain);
      k.frame(f,u,.301,.004,1.227,.19,.032,.024,m.shadow);
    }
    const reveal=east(cx,0);
    let left=a;
    for(const [u,W] of [[-1.402,.736],[0,1.461],[1.402,.736]]){
      const l=u-W/2,r=u+W/2;
      rect(f,(l+left)/2,(b+t)/2,0,l-left,t-b,m.timber,.439);
      rect(reveal,u,(b+t)/2,pane,W,t-b,m.clear);
      // Original iron reaches d=1.620. The glass is 2 mm behind it.
      // Inner timber returns continue from the original exterior reveal.
      quad(m.grain,reveal(l,b,1.609),reveal(l,t,1.609),reveal(l,t,front),reveal(l,b,front));
      quad(m.grain,reveal(r,b,front),reveal(r,t,front),reveal(r,t,1.609),reveal(r,b,1.609));
      quad(m.grain,reveal(l,b,front),reveal(r,b,front),reveal(r,b,1.609),reveal(l,b,1.609));
      quad(m.timber,reveal(l,t,1.609),reveal(r,t,1.609),reveal(r,t,front),reveal(l,t,front));
      k.frame(reveal,u,(b+t)/2,pane-.001,W+.013,t-b+.015,.057,.045,m.shadow);
      k.frame(f,u,(b+t)/2,-.014,W+.161,t-b+.146,.105,.086,m.timber);
      trim(f,u,b-.039,-.027,W+.231,.081,.182,m.polish);
      const latch=u+(u<0?1:-1)*(W/2-.047);
      trim(reveal,latch,1.349,1.659,.051,.158,.024,m.base);
      k.rail([reveal(latch,1.386,1.672),reveal(latch,1.386,1.737),
        reveal(latch+(u<0?-.082:.082),1.348,1.755)],.013,m.gold,6);
      left=r;
    }
    rect(f,(left+right)/2,(b+t)/2,0,right-left,t-b,m.timber,.429);
    for(const s of signs)trim(f,s*.875,1.801,.004,.151,2.681,.132,m.timber);
    k.sources.push({x:cx,y:1.589,z:2.453,power:.493},{x:cx,y:.601,z:2.805,power:.224});
  }
  for(const i of [-1.5,-.5,.5,1.5]){
    const x=i*pitch;
    const f=east(x,front);
    pilaster(k,f,0,.523);
    if(Math.abs(i)<1)sconce(k,f,0,2.039);
  }
  for(const s of signs)pilaster(k,east(s*(end-.338),front),0,.332);
}

function teak(k:Kit,f:Face,w:number,n:number){
  const {m,rect,trim,frame}=k;
  rect(f,0,top/2,0,w,top,m.timber,.479);
  for(const [y,h,d] of [[.096,.192,.088],[.194,.037,.106],[.222,.019,.074],
    [.934,.051,.057],[.989,.059,.098],[1.058,.083,.073],[3.378,.061,.072],
    [3.522,.238,.046],[3.681,.082,.087],[3.792,.142,.11],[3.896,.084,.141],
    [3.974,.089,.186],[4.056,.091,.216],[4.129,.058,.246]])
    trim(f,0,y,-.006,w,h,d,m.timber);
  for(let i=0;i<n;i++){
    const a=w/n,x=(i+.5-n/2)*a;
    for(const [y,h] of [[.559,.576],[2.217,2.145]]) {
      rect(f,x,y,.009,a-.156,h-.048,m.grain,.425);
      frame(f,x,y,.003,a-.073,h,.052,.048,m.timber);
      frame(f,x,y,.006,a-.165,h-.092,.027,.021,m.shadow);
    }
    if(i)trim(f,x-a/2,2.194,.018,.034,2.194,.05,m.timber);
  }
}

function hatch(k:Kit,f:Face,u:number,v:number,z:number) {
  // Small horizontal observation shutter on a former directors' door.
  const {m,trim,frame}=k;
  frame(f,u,v,z,.263,.134,.039,.022,m.walnut);
  trim(f,u,v,z+.015,.225,.085,.004,m.noir);
  trim(f,u+.018,v,z+.024,.193,.086,.013,m.grain);
  trim(f,u-.059,v,z+.034,.013,.071,.021,m.gold);
}

function leaf(k:Kit,f:Face,w:number,s:number,open:boolean){
  const {m,rect,trim,frame,rail}=k;
  const h=2.57;
  trim(f,0,h/2+.012,-.034,w,h,.068,m.timber,true);
  const detailed=(g:Face,dir:number)=>{
    for(const [y,t] of [[.478,.624],[1.751,1.367]]){
      frame(g,0,y,.032,w-.203,t,.034,.027,m.shadow);
      rect(g,0,y,.038,w-.251,t-.051,m.grain,.327);
      frame(g,0,y,.033,w-.266,t-.061,.031,.023,m.timber);
    }
    if(!open)hatch(k,g,0,1.592,.042);
    const x=dir*(w/2-.112);
    trim(g,x,1.086,.034,.061,.321,.013,m.base);
    rail([g(x,.973,.042),g(x,.973,.095),g(x-.014*dir,1.001,.126),g(x-.014*dir,1.192,.126),
      g(x,1.227,.095),g(x,1.227,.04)],.015,m.gold,6);
    for(const y of [.236,.917,2.301])trim(g,-dir*(w/2-.015),y,.031,.053,.116,.027,m.gold);
  };
  detailed(f,s);
  if(open)detailed((x,y,z=0)=>f(-x,y,-z),-s);
}

function architrave(k:Kit,f:Face,w:number,open:boolean) {
  const {m,trim,rail,rect}=k;
  const t=w/2;
  for(const s of signs) {
    const u=s*(t+.086);
    trim(f,u,1.623,-.017,.179,3.246,.146,m.timber);
    trim(f,u,.168,.106,.239,.336,.072,m.walnut);
    for(const q of [-1,0,1])
      trim(f,u+.051*q,1.683,.121,.019,2.671,.024,m.shadow);
    trim(f,u,3.068,.109,.211,.068,.062,m.grain);
    trim(f,u,3.164,.086,.226,.127,.107,m.timber);
  }
  for(const [y,h,d,extra] of [[2.646,.115,.148,.045],[2.723,.034,.083,.035],[3.301,.152,.138,.401],
    [3.414,.066,.178,.543],[3.489,.089,.227,.664],[3.554,.036,.256,.718]])
    trim(f,0,y,-.014,w+extra,h,d,m.timber);
  const panes=w>1.25?2:1;
  if(!open)rect(f,0,2.975,.009,w,.535,m.frost);
  for(let j=0;j<panes;j++){
    const a=w/2-w*j/panes-.029,b=w/2-w*(j+1)/panes+.029;
    for(const s of signs)
      rail([f(a,2.973+s*.233,.06),f(b,2.973-s*.233,.06)],.021,m.timber,4);
    if(j)trim(f,a+.029,2.974,.021,.054,.551,.067,m.timber);
  }
}

function opening(k:Kit,x:number,width:number){
  const {m,quad,rect}=k;
  const f=west(x,back),g=east(x,corridor);
  const t=width/2;
  for(const q of [f,g]){
    architrave(k,q,width,true);
    rect(q,0,(top+3.239)/2,0,width,top-3.239,m.timber,.521);
  }
  for(const q of [f,g])rect(q,0,2.967,(back-corridor)/2+.004,width,.581,m.frost);
  for(const s of signs){
    const u=x+s*t,ca=s>0?back:corridor,cb=s>0?corridor:back;
    quad(m.walnut,[u,0,ca],[u,0,cb],[u,3.241,cb],[u,3.241,ca]);
    const len=t-.012,angle=-PI/2+s*.244;
    const hinge=localFace(u+len*Math.cos(angle)/2,back+len*Math.sin(angle)/2,angle);
    leaf(k,hinge,len,1,true);
  }
  quad(m.walnut,[x-t,2.603,back],[x+t,2.603,back],
    [x+t,2.603,corridor],[x-t,2.603,corridor]);
}

function officeScreens(k:Kit,f:Face,w:number,panes:number){
  const {trim,rect,m,frame,rail}=k;
  rect(f,0,.492,0,w,.984,m.timber,.429);
  rect(f,0,2.116,0,w,2.276,m.frost,.511);
  rect(f,0,3.761,0,w,1.052,m.plaster,.471);
  for(const [h,H,z] of [[.081,.162,.094],[.187,.047,.121],[.86,.055,.063],[.936,.094,.115],
    [1.027,.099,.079],[2.666,.119,.085],[3.209,.141,.107],[3.322,.091,.142],[3.392,.061,.197]])
    trim(f,0,h,-.003,w,H,z,m.timber);
  const pitch=w/panes;
  for(let i=0;i<panes;i++){
    const x=pitch*(i+.5-panes/2);
    rect(f,x,.524,.012,pitch-.139,.535,m.grain);
    frame(f,x,.524,0,pitch-.091,.547,.041,.039,m.shadow);
    for(const s of signs)
      rail([f(x+pitch/2-.052,2.939+s*.218,.037),f(x-pitch/2+.052,2.939-s*.218,.037)],.018,m.timber,4);
    for(const s of signs)
      rect(f,x+s*(pitch/2-.154),1.83,.012,.012,1.327,m.coving);
  }
  for(let j=0;j<=panes;j++)trim(f,(j-panes/2)*pitch,2.098,-.006,j===0||j===panes?.132:.081,2.195,.082,m.timber);
}

function gallery(k:Kit) {
  // Opposite the three river-facing rooms, only the corridor side of
  // the historic glass partitions is visible. The office doors stay shut.
  const {m,trim,rect}=k;
  let start=-end;
  for(const x of [-pitch,0,pitch]){
    const w=x===0?1.921:1.421;
    const a=x-w/2-.172,b=x+w/2+.172;
    officeScreens(k,west((start+a)/2,limit),a-start,Math.round((a-start)/.994));
    const f=west(x,limit);
    rect(f,0,(top+3.232)/2,0,b-a,top-3.232,m.plaster);
    architrave(k,f,w,false);
    for(const s of signs)leaf(k,(u,y,z=0)=>f(u+s*w/4,y,.011+z),w/2-.009,-s,false);
    start=b;
  }
  officeScreens(k,west((start+end)/2,limit),end-start,Math.round((end-start)/.994));
  const entrance=(a:number,b:number)=>{
    const w=b-a,x=(a+b)/2;
    const f=east(x,corridor);
    rect(f,0,2.627,0,w,3.32,m.plaster,.426);
    rect(f,0,.484,0,w,.971,m.timber);
    for(const [y,h,d] of [[.091,.182,.089],[.871,.062,.066],[.947,.098,.095],[1.029,.071,.143]])
      trim(f,0,y,-.005,w,h,d,m.timber);
    const n=Math.round(w/.895);
    for(let j=0;j<n;j++)k.frame(f,w*((j+.5)/n-.5),.505,.003,w/n-.068,.528,.033,.048,m.grain);
    if(w>4)for(const s of signs)sconce(k,f,s*w*.269,2.038);
  };
  const outer=pitch*2;
  let edge=-end;
  for(const x of [-outer,0,outer]){
    const w=x===0?2.122:1.503;
    entrance(edge,x-w/2);
    opening(k,x,w);
    edge=x+w/2;
  }
  entrance(edge,end);
  for(const s of signs){
    const f=side(s*end,(corridor+limit)/2);
    officeScreens(k,f,limit-corridor,3);
  }
}

export function walls(k:Kit) {
  riverLights(k);
  for(const s of signs){
    teak(k,side(s*main,middle),back-front,6);
    officeScreens(k,side(s*end,middle),back-front,7);
    teak(k,side(s*flank,middle,-s),back-front,6);
    for(const [a,b,n] of [[1.061,main,6],[flank,2*pitch-.7515,2],[2*pitch+.7515,end,2]])
      teak(k,west(s*(a+b)/2,back),b-a,n);
  }
  gallery(k);
}
