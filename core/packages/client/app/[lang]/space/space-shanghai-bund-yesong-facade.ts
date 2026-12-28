import type { Face, Plan } from './space-shanghai-block';
import { front, sides } from './space-shanghai-block';
import { west, east, south, north, halfWidth, halfDepth, levels as storeys, moonZ, towerX, towerZ,
  towerRadius, seq, pair, rect, type Yard, type Mat } from './space-shanghai-bund-yesong-kit';

// Window groups counted on the restored north elevation and the ECADI
// axonometric. The end wall behind the former annex has narrower openings.
const height = [4.626,9.05,13.52,17.32,20.91];
const sills = [1.063,5.092,9.404,14.69,18.45];
const heads = [3.619,8.485,12.965,16.957,20.51];
const aligned = (n: number, pitch: number) => seq(n).map(i=>(i-(n-1)/2)*pitch);
const towerLeft = towerZ-towerRadius, towerRight = towerZ+towerRadius;

export function sash(yard: Yard, f: Face, x: number, base: number, head: number, z: number,
  w: number, mat: Mat, cols: number, rows: number) {
  const { m,panel,box }=yard;
  const h=head-base, y=(head+base)/2;
  panel(f,x,y,z,w,h,mat);
  const through = mat===m.clear;
  for (let i=0;i<=cols;i++) {
    const border = i===0 || i===cols;
    const u=x+w*(i/cols-.5);
    if (!border && !through && base>4.8) panel(f,u,y,z+.044,.028,h,m.iron);
    else box(f,u,y,z+.021,border ? .054 : .024,h+.012,.049,m.iron,through?'pier':'post');
  }
  for (let i=0;i<=rows;i++) {
    const thick = !i || i===rows || i===rows-2 || (rows>5 && i===1);
    if (!thick && !through && base>4.8) panel(f,x,base+i*h/rows,z+.05,w,.025,m.iron);
    else box(f,x,base+i*h/rows,z+.031,w+.032,thick ? .048 : .023,.044,m.iron,through?'beam':'rail');
  }
}

function segmentalHead(yard: Yard, f: Face, x: number, head: number, width: number) {
  const {m,quad}=yard;
  const radius=width*.555, rise=.225, depth=.161, n=17;
  const curve=(s:number,r:number,z:number)=>f(x+(radius+r)*s,head+rise*(1-s*s)+r,z);
  for (const j of seq(n)) {
    const a=j*2/n-1, b=(j+1)*2/n-1;
    const p=a+.006, q=b-.006;
    // Angled joints follow the fan of the header bricks over a flat sash.
    quad(m.voussoir,curve(p,0,.096),curve(q,0,.096),curve(q,depth,.096),curve(p,depth,.096));
    quad(m.red,curve(a,0,-.003),curve(b,0,-.003),curve(b,0,.096),curve(a,0,.096));
    quad(m.voussoir,curve(a,depth,.096),curve(b,depth,.096),curve(b,depth,0),curve(a,depth,0));
  }
  for (const s of pair) quad(m.voussoir,curve(s,0,.047+s*.049),curve(s,0,.047-s*.049),
    curve(s,depth,.047-s*.049),curve(s,depth,.047+s*.049));
}

function bay(yard: Yard, f: Face, level: number, x: number, span: number, width: number,
  index: number, tower=false, clear=false) {
  const {m,box,panel,top,quad}=yard;
  const low = level===0 ? .02 : storeys[level], high = tower && level===3?18.725:height[level];
  const sill = tower && level===3?14.47:sills[level], head = tower && level===3?17.425:heads[level];
  const h=head-sill, depth=level<3 ? .204 : .165;
  const pane=clear?m.clear:[m.sheer,m.window,m.window,m.occupied,m.sheer,m.window,m.sheer][(index*11+level*17)%7];
  const wall=(u: number, y1: number, y2: number, w: number, wash?:number, offset=0) => {
    panel(f,u,(y1+y2)/2,0,w,y2-y1,m.brick,wash,offset);
    if (level<2) panel(f,u,(y1+y2)/2,-.268,-w,y2-y1,m.pale);
  };
  const pier=(span-width)/2;
  for (const side of pair) {
    const u=x+side*width/2, v=x+side*(width+span)/4;
    const lampY=level===1?8.583:level>=2?high-.295:undefined;
    wall(v,low,high,pier,lampY,-side*pier/2);
    if (level===1 && side===-1) {
      const px=x-span/2+.123;
      box(f,px,8.694,.138,.145,.244,.197,m.stone);
      panel(f,px,8.626,.241,.091,.065,m.light);
    }
    const near=-.134-side*.134, far=-.134+side*.134;
    quad(m.red,f(u,sill,near),f(u,sill,far),f(u,head,far),f(u,head,near));
    if (level===2 && !tower) {
      // Projecting courses stop at every jamb. The gaps between courses
      // remain the same clay as the wall under the raised bands.
      for (const j of seq(6))
        box(f,v,10.29+j*.467,.023,pier,.091,.046,m.voussoir,'rail');
    }
  }
  wall(x,low,sill,width);
  wall(x,head,high,width);
  top(f,x,sill,-.134,width,.268,m.stone);
  top(f,x,head,-.134,-width,.268,m.red);
  const cols=width>1.87?6:width>1.21?4:2;
  sash(yard,f,x,sill,head,-depth,width,pane,cols,level===0?6:level<3?7:5);
  box(f,x,sill-.052,.029,width+.123,.111,.212,m.voussoir,'relief');
  if (level===0) segmentalHead(yard,f,x,head+.054,width);
  if (level===1 && !tower) {
    panel(f,x,(sill+low)/2,.012,width+.061,sill-low,m.stone);
    box(f,x,low+.011,.069,width+.279,.135,.209,m.voussoir,'relief');
    for (const side of pair)
      box(f,x+side*(width/2+.046),(sill+head)/2,.016,.09,h,.055,m.stone,'post');
  }
  if (tower && level>=2) {
    box(f,x,head+.267,.034,width+.204,.534,.1,m.stone,'relief');
    for (const side of pair)
      box(f,x+side*(width/2+.135),(high+low)/2,.023,.068,high-low,.069,m.red,'post');
  }
}

function row(yard:Yard, f: Face, level:number, start:number, end:number, n:number, seed:number, w=1.57, clear=false) {
  const step=(end-start)/n;
  for (const j of seq(n)) bay(yard,f,level,start+(j+.5)*step,step,w,seed+j,false,clear);
}

export function balcony(yard: Yard) {
  const {g,m,box,panel,quad,tri}=yard;
  const w=halfWidth+1.045,d=halfDepth+1.045;
  const edge: Plan = [[-w,-d],[w,-d],[w,d],[-w,d],[-w,18.23],[-16.42,18.23],
    [-16.42,13.21],[-w,13.21],[-w,towerRight+.974],[-18.24,towerRight+.974],
    [-18.24,towerLeft-.974],[-w,towerLeft-.974]];
  g.extrude({points:edge,holes:[rect(0,0,halfWidth-.035,halfDepth-.035)]},8.815,.235,m.soffit);
  sides(edge,(a,b,_,span)=>{
    const f=front(a,b), n=Math.max(2,Math.round(span/.463)), step=span/n;
    const y=9.413;
    box(f,0,9.832,-.085,span+.036,.118,.266,m.stone,'all');
    for (const i of seq(n)) {
      const x=(i+.5)*step-span/2;
      const carved = i===Math.floor(n/2) || (i%9===4 && n>14);
      box(f,x,y,-.096,step-(carved ? .026 : .109),.729,.177,m.stone,'pier');
      if (!carved) continue;
      panel(f,x,y,.002,.207,.207,m.drain);
      for (const j of seq(4)) {
        const p=(r: number,t: number)=>f(x+r*Math.cos(t+j*Math.PI/2),y+r*Math.sin(t+j*Math.PI/2),.012);
        quad(m.roll,p(.015,0),p(.06,-.695),p(.096,0),p(.06,.695));
      }
    }
    // Serrated celadon trim along the projecting slab, including its returns.
    const count=Math.round(span/.177), pitch=span/count;
    for (const i of seq(count)) {
      const x=i*pitch-span/2, end=x+pitch;
      const l=f(x,8.86,.042), c=f(x+pitch*.5,8.917,.072), r=f(end,8.86,.042);
      const p=f(x,9.005,.031), q=f(x+pitch*.5,9.05,.076), t=f(end,9.005,.031);
      quad(m.glaze,l,c,q,p); quad(m.roll,c,r,t,q);
      tri(m.jade,r,c,l);
    }
  });
}

function downpipe(yard:Yard,f:Face,x:number,base:number,end:number,out=.096) {
  const {box,g,m}=yard;
  const h=end-base;
  box(f,x,(end+base)/2,out,.104,h,.113,m.drain,'relief');
  for (let y=base+.411;y<end-.16;y+=2.615) box(f,x,y,out,.149,.083,.153,m.iron,'relief');
  box(f,x,end-.187,out,.17,.32,.165,m.drain);
  g.beam(f(x,end-.15,out),f(x,end+.142,.738),.119,m.drain);
  if (base<1) g.beam(f(x,base+.183,out),f(x,base,.318),.113,m.drain);
}

export function elevations(yard: Yard) {
  const {m,box,panel}=yard;
  for (const level of seq(5)) {
    const tier=Math.max(0,level-2), w=[halfWidth,11.31,8.53][tier], d=[halfDepth,16.35,13.54][tier];
    const n=north(-d), s=south(d), e=east(w), a=west(-w);
    const low=level===0 ? .02 : storeys[level], high=height[level], middle=(low+high)/2;
    row(yard,n,level,-w,w,[8,6,4][tier],3,level===0?1.535:1.653);
    row(yard,e,level,-d,d,[9,8,7][tier],7,1.712);
    if (level!==4) row(yard,s,level,-w,w,tier===0?10:7,1,1.421);
    else {
      // Two windows each side of the projecting south roof bay.
      for (const side of pair) {
        const x=side*(w+3.36)/2;
        row(yard,s,level,x-(w-3.36)/2,x+(w-3.36)/2,2,side+2,1.357);
        const end=side>0?east(3.36,14.7):west(-3.36,14.7);
        panel(end,0,middle,0,2.32,high-low,m.brick);
      }
      row(yard,south(15.86),level,-3.36,3.36,2,6,1.962);
    }
    row(yard,a,level,-d,towerLeft,[3,2,2][tier],17,1.58,level<2);
    const stop = level===0?moonZ-3.37:level===1?moonZ-1.93:d;
    row(yard,a,level,towerRight,stop,level<2?4:[5,5,4][tier],22,1.66,level<2);
    if (level<2) {
      const x0=moonZ+1.93;
      if (level===1) box(a,(x0+d)/2,middle,-.137,d-x0,high-low,.274,m.brick);
      else for (const side of pair) {
        const u=moonZ+side*2.65;
        const f=west(-14.04,u);
        panel(f,0,.507,0,1.44,.974,m.brick);
        panel(f,0,4.149,0,1.44,.954,m.brick);
        for (const k of pair) {
          box(f,k*.524,2.343,-.121,.392,2.699,.242,m.brick);
          box(f,k*.524,2.343,-.256,.392,2.699,.032,m.pale);
        }
        panel(f,0,.507,-.268,-1.44,.974,m.pale);
        panel(f,0,4.149,-.268,-1.44,.954,m.pale);
        sash(yard,f,0,.994,3.672,-.135,.656,m.clear,2,5);
      }
      for (const side of pair) {
        const end=side>0?south(moonZ+1.93,-14.67):north(moonZ-1.93,-14.67);
        panel(end,0,middle,0,1.26,high-low,m.brick);
        panel(end,0,middle,-.247,-1.26,high-low,m.pale);
      }
      if (level===1) bay(yard,west(-15.3,moonZ),level,0,3.86,2.302,4,true,true);
    }
    if (level<4) {
      const tx=towerX-towerRadius;
      if (level>0) bay(yard,west(tx,towerZ),level,0,2*towerRadius,1.886,9,true,level===1);
      const limit=level===3?-11.76:-halfWidth;
      for (const sign of pair) {
        const f=sign>0?south(towerRight,(tx+limit)/2):north(towerLeft,(tx+limit)/2);
        bay(yard,f,level,0,limit-tx,level>1?1.81:1.39,sign+4,true,level<2);
      }
      if (level===3) {
        bay(yard,east(limit,towerZ),level,0,2*towerRadius,1.512,10,true);
        for (const side of pair) {
          const f=side>0?south(towerRight,-11.535):north(towerLeft,-11.535);
          panel(f,0,middle,0,.45,high-low,m.stone);
        }
      }
    } else {
      // The roof terrace looks back into two rooms at the top of the light well.
      row(yard,west(-8.53,towerZ),level,-towerRadius,towerRadius,2,3,1.574);
    }
    for (const [f,span,shifts] of [[n,w,2],[s,w,3],[e,d,3]] as const) {
      const count=f===n?[8,6,4][tier]:f===s?[10,7,4][tier]:[9,8,7][tier];
      if (level===0) for (const x of (f===e?[-10.606,-2.121,10.606]:aligned(shifts,2*span/count*(shifts===2?4:3))))
        downpipe(yard,f,x,.292,13.33);
      if (level>=3) {
        const pier=f===s && level===4?(span+3.36)/2:span*(1-2/count);
        for (const sign of pair) downpipe(yard,f,sign*pier,storeys[level]+.48,high-.189);
      }
    }
  }
  const a=west(-halfWidth);
  for (const x of [-11.724,1.316,9.05]) downpipe(yard,a,x,.32,13.33);
  balcony(yard);
}
