import type { Plan, Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { arc, offset } from './space-xuhui-kit';
import { arcade, channel, loop, panel, segment, shops, walk } from './space-xuhui-dome-mall-common';
import { cornerScreen, poster } from './space-xuhui-dome-mall-screen';
import { mix, plaza, right } from './space-xuhui-survey';

// Work in the local frame of the retained corner screen. The front
// curves step in and out independently from the original roof outline.
export const corner:Point=[137.331,301.16];
export const face=-.2668;
export const main=(x:number,z:number)=>offset(...corner,face,x,z);
export const cap=22.643;
const sill=13.771;
const angle=(d:number)=>arc(-11.623,11.623,10.412+d,0,-right,11);
const portico=(d:number):Plan=>[
  ...angle(d),[-32.543,1.211-d],[-42.396-d*.586,8.498-d*.766],
].map(([x,z])=>main(x,z));

export const bends:Plan=[
  [-32.586,.561],[-42.887,8.049],[-49.443,13.946],[-52.164,19.712],
  [-51.283,27.272],[-50.311,34.801],[-44.258,47.316],
];
const outer=bends.map(([x,z])=>main(x,z));
const inner:Plan=[
  [-42.396,8.498],[-48.568,14.881],[-50.692,19.828],[-50.025,27.263],
  [-49.158,34.438],[-43.156,46.53],[-1.211,46.53],[-1.211,11.623],
].map(([x,z])=>main(x,z));
const entrance=portico(0);
const glassLevel=4.63;

// A translucent outer pane over the frosted bronze shop screens. Four
// recessed door leaves follow the smaller radius below the copper hood.
function showroom(p:Plot,f:ReturnType<typeof segment>,i:number) {
  const w=f.width,r=w*.5;
  const open=i>=6&&i<=9;
  const threshold=plaza+3.239;
  panel(p,f,'rail',-r,r,plaza,glassLevel,.012);
  channel(p,f,'smoked',0,plaza+.053,.04,w,.114,.214);
  if(open){
    panel(p,f,'display',-r-.063,r+.063,plaza,glassLevel,-.374);
    channel(p,f,'smoked',0,threshold+.396,-.27,w,.762,.232);
    channel(p,f,'sconce',0,threshold-.117,-.19,w*.897,.043,.169);
    channel(p,f,'lattice',0,threshold,.096,w,.092,.119);
    const u=(i%2?1:-1)*(r-.171);
    f.pole('champagne',u,.223,plaza+.688,plaza+1.933,.042,6);
    for(const s of [-1,1]){
      channel(p,f,'lattice',s*(r-.062),plaza+1.626,.059,.074,3.261,.109);
      channel(p,f,'smoked',s*(r-.055),plaza+1.677,-.168,.084,3.311,.423);
      f.box('champagne',u,plaza+1.363+s*.529,.139,.045,.043,.151);
    }
    panel(p,f,'lattice',-r+.181,r-.181,plaza+1.116,plaza+1.159,.064);
    for(let j=0;j<3;j++)f.box('zinc',0,plaza+.026,.288+.173*j,w-.031,.034,.041);
  }else {
    panel(p,f,i<=5?'display':'spandrel',-r-.014,r+.014,plaza,glassLevel,-.079);
    if(i===5||i===10)channel(p,f,'brass',0,plaza+1.987,.009,.026,3.974,.112);
    if(i<5){
      channel(p,f,'sconce',0,threshold+.274,.017,w-.069,.064,.084);
      channel(p,f,'brass',0,plaza+1.117,.011,w-.032,.082,.079);
      channel(p,f,'honey',0,plaza+1.067,.024,w-.129,.024,.041);
    }
  }
}

// Gold mullions in the two upper glazed bands continue through the
// shallow curve. Recess the ground floor except for the corner doors.
function windows(p:Plot) {
  shops(p,inner,plaza,walk-.082,1.867);
  const all=[...entrance,...inner.slice(1)];
  p.slab('smoked',all,glassLevel-.145,glassLevel+.136);
  p.slab('smoked',all,sill-.246,sill+.128);
  for(let i=1;i<all.length;i++){
    const f=segment(p,all[i-1],all[i]),w=f.width,r=w/2;
    const n=Math.max(1,Math.round(w/1.738));
    const onCurve=i<12,front=i<=13,east=i===all.length-1;
    const low=front?glassLevel:walk;
    panel(p,f,'pane',-r,r,low,sill);
    if(front)showroom(p,f,i);
    // Vertical battens, horizontal floor-edge cover and warm soffit.
    for(let j=0;j<n;j++){
      const u=mix(-r,r,j/n);
      const y0=front?plaza:walk;
      channel(p,f,'champagne',u,(y0+sill)/2,.066,.074,sill-y0,.113);
      if(onCurve||i===12||east)channel(p,f,'sconce',u+.031,low+.568,.077,.102,.042,.138);
    }
    const wrap=front?4.944:5.169;
    channel(p,f,'spandrel',0,wrap,.081,w+.033,1.084,.139);
    channel(p,f,'champagne',0,wrap+.518,.181,w+.025,.054,.084);
    channel(p,f,'spandrel',0,9.941,.067,w+.011,.897,.111);
    channel(p,f,'champagne',0,10.378,.128,w+.017,.067,.057);
    if(i===12){
      f.box('spandrel',0,plaza+.141,.067,w,.229,.127);
      f.box('honey',0,plaza+.264,.146,w,.029,.037);
    }
  }
}

// Sweep the folded copper awning in section, keeping a separate edge
// joint at each sheet so it reads accurately from the steps below.
function hood(p:Plot) {
  const edges:Point[]=[[.013,4.009],[1.109,4.009],[1.109,4.089],[.541,4.693],[.103,4.693]];
  const bands=edges.map(([r,h])=>portico(r).map(([x,z])=>[x,h,z] as [number,number,number]));
  for(let j=1;j<bands.length;j++){
    const lower=bands[j-1],upper=bands[j];
    for(let i=1;i<lower.length;i++){
      p.quad(j===1?'spandrel':'copper',lower[i-1],lower[i],upper[i],upper[i-1]);
      if(j!==3)continue;
      const n=Math.ceil(Math.hypot(lower[i][0]-lower[i-1][0],lower[i][2]-lower[i-1][2])/1.914);
      for(let k=0;k<n;k++){
        const t=k/n;
        const sample=(side:typeof lower):[number,number,number]=>[
          mix(side[i-1][0],side[i][0],t),side[i][1]+.013,mix(side[i-1][2],side[i][2],t)];
        p.beam('brass',sample(lower),sample(upper),.022);
      }
    }
  }
  // Close both sheet edges so the stair and west entrance see a folded
  // copper return, including its narrow horizontal top flashing.
  const last=bands[0].length-1;
  for(const i of [0,last]){
    const [a,b,c,d,e]=bands.map(row=>row[i]);
    if(i===0){p.quad('copper',a,b,c,d);p.tri('copper',a,d,e);}
    else{p.quad('copper',a,d,c,b);p.tri('copper',a,e,d);}
  }
  p.line('sconce',portico(.956),3.986,.036,.033);
  const edge=portico(.559);
  for(let i=1;i<edge.length;i++){
    const side=segment(p,edge[i-1],edge[i]);
    const n=Math.max(1,Math.round(side.width/1.743));
    for(let j=0;j<n;j++) {
      const u=side.width*((j+.5)/n-.5);
      side.pole('smoked',u,0,3.965,4.033,.133,8);
      side.pole('light-box',u,0,3.954,3.983,.095,8);
    }
  }
}

const front:Plan=[[0,0],[-13.887,.079],[-20.474,-.217],bends[0]];
function wave(){
  const path:Plan=[main(...front[0])];
  for(let i=1;i<front.length;i++){
    const [a,b]=front[i-1],[c,d]=front[i];
    const n=i===2?5:9;
    for(let j=1;j<=n;j++){
      const t=j/n,h=4*t*(1-t)*(i===2?.372:.676);
      path.push(main(mix(a,c,t),mix(b,d,t)+h));
    }
  }
  return path;
}

function cladding(p:Plot) {
  const path=[...wave(),...outer.slice(1),main(0,47.316)];
  p.slab('foam-gold',path,sill-.079,cap);
  p.line('champagne',loop(path),cap-.067,.196,.142);
  p.line('zinc',loop(path),cap+.013,.067,.041);
  for(const n of [1,2,3,4,5]){
    p.line('spandrel',path,sill+n*1.452,.031,.023);
  }
  for(let i=1;i<outer.length;i++){
    const f=segment(p,outer[i-1],outer[i]),r=f.width*.5;
    const y=i===1?8.471:i===2?9.178:10.919;
    if(i<=2){
      panel(p,f,'foam-gold',-r,r,y,sill+.059);
      f.box('champagne',0,y-.054,-.267,r*2+.059,.113,.883);
    }
    if(i>=3){
      f.box('steel',0,12.281,-.509,2*r+.013,2.873,.981);
      f.box('pane',0,11.938,.014,2*r,3.581,.049);
    }
  }
  const south=segment(p,outer[outer.length-1],main(0,47.316));
  const r=south.width/2;
  panel(p,south,'pane',-r,r,walk,cap,.073);
  for(const y of [walk+.891,arcade,11.318,13.842,15.347,18.422,20.619]){
    channel(p,south,'smoked',0,y,.128,2*r,.058,.117);
  }
  for(let j=0;j<=27;j++)channel(p,south,'smoked',mix(-r,r,j/27),(cap+walk)/2,.109,.049,cap-walk,.127);
  const side=segment(p,main(0,47.316),main(0,12.149));
  side.box('foam-gold',0,12.503,-.624,side.width,2.507,1.237);
  side.box('honey',0,11.236,-.214,side.width,.072,.083);
}

function screens(p:Plot){
  cornerScreen(p,main(.539,-.561),face);
  for(const [a,b,y0,y1,i] of [
    [[-44.086,7.923],[-53.475,18.702],9.329,20.943,2],
    [[-51.081,35.217],[-45.796,46.351],7.687,21.566,1],
    [[-42.956,47.806],[-28.319,47.806],10.338,21.979,3],
    [[-19.114,47.729],[-6.447,47.729],9.969,21.694,4],
  ] as const)poster(p,main(a[0],a[1]),main(b[0],b[1]),y0,y1,i);
}

export function mallOne(p:Plot) {
  p.surface('spandrel','aluminium',0xb9a997,.418,.457,.068);
  p.surface('foam-gold','aluminium',0xe0c4a4,.362,.494,.046);
  windows(p);
  hood(p);
  cladding(p);
  screens(p);
}
