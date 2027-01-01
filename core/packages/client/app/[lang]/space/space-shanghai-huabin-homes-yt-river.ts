import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { huabinPaneStart, huabinReturns, panesPerStack } from './space-shanghai-huabin-homes-windows';
import { yingtaiElevation, type yingtaiFinishes, type YingtaiOpening } from './space-shanghai-huabin-homes-yt-bays';
import { yingtaiHomes } from './space-shanghai-huabin-homes-yt';
import {
  huabinYingtaiRiverKey, yingtaiBalcony, yingtaiRiver, yingtaiSouth, yingtaiWindow, type YingtaiTower as Tower,
} from './space-shanghai-huabin-homes-yt-plan';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

const stride = 12;


type Palette = ReturnType<typeof yingtaiFinishes>;
type Elevation = ReturnType<typeof yingtaiElevation>;

function endWidth(i:number,s:number) {
  if (i===6) return 3.446;
  if (i===5 || i===7) return 1.43;
  return (i===0 && s>0) || (i===4 && s<0) ? 2.017 : 0;
}

// The two colours of masonry, the stair panels and the windows partition
// the same wall. At a distance a continuous backing even 30 cm behind
// a pane would still break through the glass in the depth buffer.
function riverWall(m:Palette,b:Tower,f:Face,w:number,i:number,seed:number) {
  const stacks=new Map<number,YingtaiOpening>();
  const e=yingtaiElevation(m,b,f,w,seed,stacks);
  const {n,h,half,level,bottom:floor}=e;
  const base=level(2), crown=level(n-2), shoulder=level(n-4);
  const brick=(l:number,r:number,bottom=floor,top=h,d=0,spandrel?:Members)=>{
    const panel=(mat:Members,low=bottom,high=top,a=l,c=r)=>{
      const x=Math.max(l,a), y=Math.max(bottom,low), u=Math.min(r,c), v=Math.min(top,high);
      sheet(mat,f,y,v,x,u,d,x,y,u,v);
    };
    const middle=(lo:number,hi:number,x:number,width:number)=>{
      panel(m.clay,lo,hi,l,x-width/2);
      panel(m.ivory,lo,hi,x-width/2,x+width/2);
      panel(m.clay,lo,hi,x+width/2,r);
    };
    if (spandrel) return panel(spandrel===m.plum && bottom>=crown ? m.clay : spandrel);
    panel(m.stone,bottom,base);
    if (i===6) {
      middle(base,crown,0,4.162);
      middle(crown,h,0,11.04);
    } else if (i===2) {
      middle(base,shoulder,b.door.x,3.993);
      middle(shoulder,h,2.703,10.453);
    } else if (i===5) middle(base,h,0,2.144);
    else panel(m.clay,base,h);
  };
  riverBays(m,b,f,i,seed,e);
  let x=-half+endWidth(i,-1);
  const end=half-endWidth(i,1);
  for (const {l,r,depth,lights,spandrel} of [...stacks.values()].sort((a,b)=>a.l-b.l)) {
    if (l<x || r>end) throw new Error('Check Longteng Avenue bays at '+b.way+' edge '+i);
    brick(x,l);
    let y=floor;
    if (depth) huabinReturns(spandrel??m.reveal,f,l,r,y,h,depth);
    for (const [lo,hi] of lights) {
      brick(l,r,y,lo,depth,spandrel);
      y=hi;
    }
    brick(l,r,y,h,depth,spandrel);
    x=r;
  }
  brick(x,end);
}

function riverBays(m:Palette,b:Tower,f:Face,i:number,seed:number,e:Elevation) {
  const {n,h,half,level,service,glass,band,porch,bayWindow}=e;
  const base=level(2), crown=level(n-2);
  for (const [y,d,thick] of [[base-.246,.59,.247],[base+.046,.496,.173]]) {
    band(m.stone,0,2*half+.051,y,y+thick,d);
  }

  // Both adjoining faces finish at (half + projection). The bevels
  // under the sill and above the lintel stop on the diagonal.
  const corner = (side: number) => {
    const width=endWidth(i,side), depth=yingtaiWindow.corner, inset=.341;
    const bounds = (d: number) => side<0 ? [-half-d,-half+width] : [half-width,half+d];
    const [u,v] = bounds(inset);
    const setback=.093;
    const [a,c] = bounds(setback);
    const x = side*(half-width);
    band(m.clay,x-.086*side,.199,-.363,h,.491);
    const count = width>2.8 ? 4 : width>1.9 ? 3 : 2;
    // Reserve the last lighting cell of each face for its first
    // vertex. The adjoining pane then sees the very same light.
    const vertex = side<0 ? (i+1)%b.ring.length : i;
    const cell = seed+(vertex-i+1)*stride-1;
    const start = huabinPaneStart(cell*panesPerStack,count);
    let sill=-.36;
    for (let k=0;k<n;k++) {
      const upper=k>=n-2, wall=upper ? setback : inset, d=upper ? .187 : depth;
      const [l,r]=bounds(d), [p,q]=bounds(wall);
      const low = level(k)+.421, high = level(k+1)-.424;
      // The two surfaces meet at the same mitre on every storey.
      // Run the solid spandrel only between successive glass panels.
      const body=upper ? m.clay : m.plum;
      if (k===n-2) {
        // Fold the last dark course into the recessed top floors. Its
        // two mitres close both the front pane and the side return.
        m.plum.quad(f(v,sill,inset),f(c,low,setback),f(a,low,setback),f(u,sill,inset));
      } else sheet(body,f,sill,low,p,q,wall,p,sill,q,low);
      sill=high;
      if (k===n-1) sheet(body,f,sill,h-.183,p,q,wall,p,sill,q,h-.183);
      sheet(m.pane,f,low,high,l,r,d,start,k,start+count,k+1);
      m.plum.quad(f(p,low,wall),f(q,low,wall),f(r,low,d),f(l,low,d));
      m.plum.quad(f(l,high,d),f(r,high,d),f(q,high,wall),f(p,high,wall));
      if (!upper) {
        if (k<3) m.steel.strut(f(l,low+.58,d+.068),f(r,low+.58,d+.068),.052);
        else sheet(m.steel,f,low+.554,low+.611,l,r,d+.068);
        const sash=side*(half-width*.312);
        sheet(m.steel,f,low,high,sash-.029,sash+.029,d+.017);
        if (k<3) {
          for (const j of [-1,1]) {
            const u=(j<0?l:r)-j*.119;
            box(f,m.steel,u,low+.58,d+.033,.042,.048,.114);
          }
        }
      }
    }
  };

  if (i===6) {
    // The Longteng view shows a four-storey pair of stair slits above
    // the window ribbon. The side crowns only span the top two floors.
    const throat=level(n-4);
    for (const s of [-1,1]) {
      const a = s<0 ? 0 : 4;
      corner(s);
      bayWindow(a+1,11.456*s,2.329,false);
      // Narrow recessed balconies sit between the broader bays.
      // Running the piers forward keeps the rail inside the recess.
      const x=7.787*s;
      for (const s of [-1,1]) band(m.reveal,x+s*1.152,.087,base,h,.179);
      for (const side of [-1,1]) band(m.clay,x+side*1.28,.218,base,h,.489);
      for (let k=0;k<n;k++) {
        const y=level(k), upper=k>=n-2;
        const height=upper ? .308 : .561, low=y+height;
        const sill=y-.156;
        glass(a+2,k,x,2.232,low,level(k+1)-.492,2,.295,false,m.reveal,sill);
        band(k<2 ? m.stone : m.plum,x,2.326,y+.145,low,.316,k<2 ? 0 : .17);
        const trim=upper ? m.buff : k<2 ? m.stone : m.clay;
        band(trim,x,2.492,sill,y+.153,.518,.171);
        sheet(m.steel,f,low,level(k+1)-.49,x-.037,x+.037,.318);
        if (upper || (k+b.way)%4===0) {
          sheet(m.steel,f,y+1.079,y+1.146,x-1.233,x+1.233,.476);
          for (let j=-3;j<=3;j++) sheet(m.steel,f,y+.152,y+1.103,x+.32*j-.024,x+.32*j+.024,.469);
        }
      }
      bayWindow(a+3,3.817*s,2.976,false);
      for (let k=4;k<n-2;k+=2)
        band(m.buff,3.817*s,2.919,level(k)-.112,level(k)+.317,.502,yingtaiWindow.bay-.013);
      band(m.ivory,5.426*s,.344,crown-.19,h+.847,.518);
      band(m.ivory,3.817*s,.306,crown-.114,h+.772,.548);
      band(m.ivory,3.691*s,3.858,h-.177,h+.782,.564);
      for (const k of [n-2,n-1]) {
        const y=level(k);
        sheet(m.steel,f,y+1.865,y+1.945,3.817*s-1.488,3.817*s+1.488,.474);
      }
      band(m.ivory,1.746*s,.293,base,h+1.291,.512);
      band(m.ivory,3.615*s,3.899,crown-.19,crown+.102,.526);
      band(m.ivory,s*1.037,.174,throat-.128,h+1.532,.557);
      for (const x of [6.108,9.591,12.937]) band(m.clay,s*x,.331,base,h,.287);
    }
    for (let k=0;k<n;k++) {
      const y=level(k),low=y+(k<2 ? .408 : .124);
      glass(8,k,0,1.832,low,level(k+1)-.14,2,.38,false,m.steel);
      const trim=k<n-4 ? m.steel : m.buff;
      sheet(trim,f,y+.78,y+.849,-.931,.931,.394);
      if (k>2 && k<n-4) sheet(m.buff,f,y-.14,y+.128,-.948,.948,.393);
      if (k>=n-4) sheet(m.steel,f,level(k+1)-.513,level(k+1)-.44,-.936,.936,.396);
    }
    band(m.steel,0,.082,base,throat,.408);
    band(m.ivory,0,.33,throat-.129,h+.774,.477);
    for (const x of [-.89,.89]) band(m.steel,x,.057,base,h,.401);
    for (const y of [throat,h+.527]) band(m.ivory,0,2.315,y-.164,y+.117,.562);
    return;
  }
  if (i===5 || i===7) {
    corner(-1);
    corner(1);
    // The blank south-west gable can be seen in both the 2014
    // garden photograph and the aerial from above Longwu Road.
    if (i===7) return;
    band(m.ivory,0,2.129,h-.012,h+.888,.22);
    for (let k=0;k<n;k++) {
      const y=level(k);
      glass(2,k,0,1.714,y+.51,level(k+1)-.472,2,.392,false,m.ivory);
      band(m.buff,0,1.926,y+.353,y+.509,.443);
    }
    for (const s of [-1,1]) band(m.ivory,1.082*s,.173,base,h+.93,.414);
    return;
  }
  if (i===2) {
    porch();
    service(0,-8.264,1.48);
    // The two lights between the service window and the stair are
    // much narrower than the double sash beside them.
    service(1,-5.872,.623);
    service(2,-4.553,.623);
    band(m.reveal,-3.073,.949,base,h,.238);
    for (const s of [-1,1]) {
      const x = b.door.x+s*.731;
      for (let k=1;k<n;k++) glass(s<0 ? 3 : 4,k,x,.617,level(k)+.497,level(k+1)-.437,1,.361,false,m.ivory);
    }
    // Two return walls and a stack of open utility ledges flank
    // the pale stair. Let the grille stand proud of each condenser.
    const {x:centre,half:radius,rail}=yingtaiBalcony;
    for (const s of [-1,1]) band(m.ivory,centre+s*radius,.161,-.366,h,rail-.013);
    for (let k=0;k<n;k++) {
      const y = level(k);
      const sill=y-.029, top=y+.246;
      glass(5,k,centre,2.526,top,level(k+1)-.249,3,.242,false,m.reveal,sill);
      band(m.ivory,centre,2.633,sill,top,rail+.044);
      if ((k+b.way)%5) {
        box(f,m.silver,3.854,y+.603,.518,1.046,.697,.541);
        sheet(m.louvre,f,y+.336,y+.866,3.429,4.308,.801);
      }
      const l=centre-radius+.02,r=centre+radius-.03;
      if (k<2) m.steel.strut(f(l,y+1.218,rail),f(r,y+1.218,rail),.058);
      else sheet(m.steel,f,y+1.189,y+1.247,l,r,rail);
      for (const u of [2.456,3.317,4.091]) {
        if (k<2) m.steel.strut(f(u,y+.236,rail),f(u,y+1.216,rail),.048);
        else sheet(m.steel,f,y+.242,y+1.19,u-.024,u+.024,rail);
      }
    }
    for (const j of [0,1,2]) {
      const x = 5.663+1.463*j;
      for (let k=0;k<n;k++) glass(7+j,k,x,.837,level(k)+.535,level(k+1)-.483,1,.315,false,m.clay);
      band(m.clay,x-.683,.176,base,level(n-4),.28);
    }
    for (let k=2;k<=n-4;k+=2) band(k===n-4 ? m.ivory : m.buff,7.129,4.96,level(k)-.116,level(k)+.179,.347);
    return;
  }
  if (i===0 || i===4) {
    const side = i===0 ? 1 : -1;
    corner(side);
    bayWindow(1,side*(half-3.666),2.115,true);
    if (i===4) {
      service(2,2.122,1.073);
      service(3,3.721,.813);
      band(m.buff,.412,.351,base,h,.364);
    }
    return;
  }
  service(0,0,1.239);
}

// Three east towers facing Longteng Avenue. The long stacks of corner
// glass turn onto narrow end walls. The garden side exposes a paired
// stair, utility balconies and an inset darker base below two stone belts.
export const huabinYingtaiRiver = yingtaiHomes(huabinYingtaiRiverKey,'Longteng river flats',
  [-4666,12532],yingtaiRiver,yingtaiSouth.length,riverWall,(m,b,at) => {
    const h = b.height, u = -1.7-b.door.x;
    box(at,m.ivory,u,h+1.914,-4.633,4.034,3.921,5.839);
    box(at,m.buff,u,h+3.972,-4.633,4.312,.272,6.092);
    box(at,m.grey,u,h+4.118,-4.633,3.846,.077,5.704);
    box(at,m.buff,u,h+1.45,.241,8.273,2.965,4.315);
    box(at,m.grey,u,h+2.974,.241,8.062,.114,4.073);
    box(at,m.ivory,.35,h+.717,5.296,11.035,1.449,1.97);
    box(at,m.ivory,.35,h+1.108,5.413,3.843,2.232,2.198);
    box(at,m.buff,.35,h+2.234,5.413,3.934,.096,2.317);
    box(at,m.stone,.35,h+1.921,6.54,1.779,.132,.109);
    for (const s of [-1,1]) {
      box(at,m.louvre,u+s*.834,h+2.516,-7.588,1.289,1.526,.177);
      box(at,m.louvre,u+s*2.586,h+1.994,2.409,1.924,1.329,.172);
      if (s===1) box(at,m.ivory,.35+17.186,h+.527,1.1,1.139,1.187,2.363);
      box(at,m.stone,.35+s*11.82,h+.936,.687,2.917,1.873,3.068);
      box(at,m.ivory,.35+s*11.82,h+1.952,.687,3.258,.179,3.376);
      box(at,m.louvre,.35+s*11.82,h+2.062,.687,2.373,.063,2.754);
    }
  },stride);
