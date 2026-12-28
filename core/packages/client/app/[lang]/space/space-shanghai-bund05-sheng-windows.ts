import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { at } from './space-bund-nissin-kit';
import { ceiling, rear, grid, north, pair, range, type Hall } from './space-shanghai-bund05-sheng-kit';

// Return the two coordinates where inward offsets of consecutive original
// edges meet. Even the top light of the chamfer retains its oblique view.
export function meet(a:Face,b:Face,da:number,db:number) {
  const [x,z]=planPoint(a,0,da),[u,v]=planPoint(b,0,db);
  const [p,q]=planPoint(a,1,da),[r,s]=planPoint(b,1,db);
  const det=(p-x)*(s-v)-(r-u)*(q-z);
  return [((u-x)*(s-v)-(v-z)*(r-u))/det, ((u-x)*(q-z)-(v-z)*(p-x))/det];
}

const sill=19.355-18.78;
export function frame(k:Hall,f:Face,left:number,right:number,pane:number,depth:number,
  w:number,h:number,n:number,blind=false,guard=false) {
  const {m,lightbox,draw,box,lamp}=k;
  const wall=(a:number,b:number,c:number,d:number)=>lightbox(f,m.lime,a,b,c,d,depth);
  const low=guard ? 0 : sill,high=h,half=w/2;
  wall(left,-half,0,ceiling);
  wall(half,right,0,ceiling);
  wall(-half,half,0,low);
  wall(-half,half,high,ceiling);
  const q=draw(m.lime),back=pane+.007;
  // Glazing, iron lattice and external stone sill remain in the host.
  for(const s of pair) {
    const x=s*half;
    const a=s<0 ? back : depth,b=s<0 ? depth : back;
    q.quad(f(x,low,a),f(x,high,a),f(x,high,b),f(x,low,b));
    box(f,m.iron,[s*(half-.023),(low+high)/2,pane+.019],[.047,high-low,.031]);
  }
  q.quad(f(-half,high,back),f(half,high,back),f(half,high,depth),f(-half,high,depth));
  box(f,m.walnut,[0,low+.019,(depth+pane)/2+.024],[w+.061,.047,depth-pane+.056]);
  const height=high-low;
  for(const i of range(n-1)) {
    const u=w*((i+1)/n-.5);
    box(f,m.iron,[u,(low+high)/2,pane+.036],[i+1===n/2 ? (n===2 ? .042 : .057) : .037,height-.036,.019]);
  }
  const levels=guard ? [.214,.429,.643,.826] : [.264,.528,.792];
  for(const v of levels) {
    const y=low+height*v;
    box(f,m.iron,[0,y,pane+.039],[w-.022,v>.78 ? .069 : .036,.027]);
  }
  const y=low+height*levels[levels.length-1];
  if(blind)for(const i of range(10)) {
    const h=y+.055+(high-y-.075)*(i/10);
    box(f,m.oak,[0,h,pane+.057],[w-.053,.012,.054],0,-.694);
  }
  // Concealed light channel at the transom, noted in PROL's description.
  box(f,m.walnut,[0,y+.014,pane+.079],[w+.011,.078,.064]);
  box(f,m.opal,[0,y+.058,pane+.082],[w-.103,.011,.026]);
  lamp(f(0,y+.151,pane+.167),.174);
  if(n===4) {
    const y=low+.513*height;
    box(f,m.iron,[0,y,pane+.048],[.097,.156,.046]);
    for(const s of pair) {
      draw(m.iron).strut(f(s*.017,y+.014,pane+.078),f(s*.115,y-.079,pane+.083),.022);
      box(f,m.steel,[s*.038,y+.018,pane+.079],[.014,.014,.015]);
    }
  }
}

export function bow(k:Hall,f:Face,inset:number,blind:boolean) {
  const {m,box,lightbox}=k;
  // Same three facets as space-bund-nissin-front.ts, viewed from inside.
  const profile:Plan=[[-1.928,.741],[-.972,.016],[.972,.016],[1.928,.741]];
  const corners=profile.map(([u,d])=>planPoint(f,u,d));
  const sides=range(3).map(i=>front(corners[i+1],corners[i]));
  const depth=.282;
  const [a,b]=meet(sides[0],sides[1],depth,depth);
  const [c,d]=meet(sides[1],sides[2],depth,depth);
  const half=length(corners[1],corners[0])/2;
  const edge=.128;
  frame(k,sides[0],-half+edge,a,.184,depth,.797,2.594,2,blind);
  frame(k,sides[1],b,c,.184,depth,1.386,2.594,4,blind);
  frame(k,sides[2],d,half-edge,.184,depth,.797,2.594,2,blind);
  const e=sides[2](half-edge,0,depth);
  const o=f(0,0),p=f(1,0);
  const end=(e[0]-o[0])*(p[0]-o[0])+(e[2]-o[2])*(p[2]-o[2]);
  const frontDepth=(e[0]-o[0])*(o[2]-p[2])+(e[2]-o[2])*(p[0]-o[0]);
  for(const s of pair) {
    const face=s<0?front(planPoint(f,-end,frontDepth),planPoint(f,-1.93,inset)):
      front(planPoint(f,1.93,inset),planPoint(f,end,frontDepth));
    const w=Math.hypot(end-1.93,frontDepth-inset);
    lightbox(face,m.lime,-w/2,w/2,0,ceiling,0);
  }
  box(f,m.lime,[0,2.923,inset-.084],[3.856,.404,.168]);
  box(f,m.opal,[0,2.824,inset-.196],[3.667,.017,.051]);
  k.lamp(f(0,2.73,.591),.312);
}

export const eastInset=.966,cornerInset=.431,sideInset=.968;
export function diningWindows(k:Hall) {
  const {m,lightbox,box,oriels,bay,small,corner,side}=k;
  const [riverEnd,chamferStart]=meet(grid,corner,eastInset,cornerInset);
  const [chamferEnd,sideStart]=meet(corner,side,cornerInset,sideInset);
  const [width,start]=meet(north,grid,0,eastInset);
  const [stop,end]=meet(side,rear,sideInset,0);
  function pier(f:Face,a:number,b:number,depth:number) {
    lightbox(f,m.lime,a,b,0,ceiling,depth);
    box(f,m.walnut,[(a+b)/2,.048,depth+.014],[b-a,.096,.034]);
  }
  pier(grid,start,-3.36,eastInset);
  pier(grid,3.36,bay-1.93,eastInset);
  pier(grid,bay+1.93,riverEnd,eastInset);
  frame(k,at(grid,-small),-3.36+small,small,.82,eastInset,1.444,2.417,4);
  frame(k,at(grid,small),-small,3.36-small,.82,eastInset,1.444,2.417,4);
  bow(k,oriels[1],eastInset,false);
  bow(k,oriels[2],sideInset,true);
  frame(k,corner,chamferStart,chamferEnd,.216,cornerInset,1.61,2.594,4);
  pier(side,sideStart,-1.93,sideInset);
  const widthStreet=(length(k.local[4],k.local[1])-6.781*3)/8;
  const delta=(6.781+widthStreet)/2;
  frame(k,at(side,delta),1.93-delta,stop-delta,.82,sideInset,1.767,2.417,4,false,true);
  return {width,end};
}
