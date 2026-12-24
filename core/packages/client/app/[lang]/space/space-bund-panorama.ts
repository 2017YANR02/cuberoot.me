import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { panoramaFinish } from './space-bund-panorama-finish';
import { panoramaCrown } from './space-bund-panorama-crown';
import { panoramaPodium } from './space-bund-panorama-podium';

type Mat = THREE.Material;
export type PanoramaPaint = ReturnType<typeof palette>;

function palette(finish: ReturnType<typeof block>['finish']) {
  return {
    limestone: panoramaFinish(finish('buff limestone',0xcbb9a3,.046,.79,.038),'limestone'),
    pale: panoramaFinish(finish('cut stone',0xddd1bf,.064,.721,.058),'limestone'),
    bevel: panoramaFinish(finish('splayed reveals',0xad9986,.065,.742,.033),'sill'),
    shadow: panoramaFinish(finish('deep rustication',0x766453,.061,.798,.035),'sill'),
    bronze: finish('bronze cornice',0x5f4539,.453,.458,.072),
    gold: finish('raised gold letters',0xffc760,.537,.30,.759),
    zinc: finish('zinc parapet',0x898d8a,.48,.384,.093),
    dark: finish('frame gaskets',0x252b2d,.303,.549,.031),
    brass: finish('burnished brass',0xb68c58,.503,.387,.137),
    anodised: finish('anodised mullions',0x506268,.539,.39,.091),
    copper: panoramaFinish(finish('vault ribs',0x779998,.412,.52,.084),'copper'),
    cap: panoramaFinish(finish('copper seams',0xaec4b5,.446,.531,.103),'copper'),
    floor: panoramaFinish(finish('roof screed',0x77746b,.042,.824,.023),'sill'),
    glazing: panoramaFinish(finish('river curtain wall',0x4299b5,.315,.244,.015),'bay'),
    teal: panoramaFinish(finish('laminated panels',0x4b8693,.253,.247,.013),'bay'),
    roof: panoramaFinish(finish('barrel glazing',0x3d7a91,.36,.285,.042),'vault'),
    windows: [
      panoramaFinish(finish('dawn blue windows',0x316887,.28,.264,.019),'glass'),
      panoramaFinish(finish('blue green windows',0x3d858d,.286,.234,.039),'glass'),
      panoramaFinish(finish('pearl blinds',0x8e9d9b,.193,.281,.062),'glass'),
      panoramaFinish(finish('recessed suites',0x2a4652,.227,.29,.043),'glass'),
      panoramaFinish(finish('lamp lit rooms',0x657f85,.196,.279,.312),'glass'),
      panoramaFinish(finish('office light',0x5a8489,.233,.288,.452),'glass'),
    ],
    clear: architecturalGlass(finish('lobby glass',0x81a2a9,.218,.178,.001)),
    soffit: panoramaFinish(finish('cove lighting',0xb59871,.076,.671,.134),'soffit'),
    foyer: panoramaFinish(finish('lit travertine',0xd0b291,.058,.626,.096),'foyer'),
    lamp: panoramaFinish(finish('frosted lamps',0xffdeaa,.028,.338,1.832),'lantern'),
    signal: finish('beacons',0xf62c19,.078,.295,2.633),
    paving: panoramaFinish(finish('plaza granite',0xb3a799,.072,.769,.047),'sill'),
    oak: finish('lobby panelling',0x613d28,.106,.591,.126),
    leaf: finish('garden shrubs',0x46623a,.013,.86,.031),
    planters: finish('polished edging',0x604943,.213,.452,.046),
  };
}

// Frontage centred on the long southeast-facing edge of way/446943992.
// Treat the diagonal wings and the round base as separate real footprints.
// Their local +Z faces the river and the Regent's north-facing windows.
const anchor: Point = [-1126.2,784.1];
const around = [-1,1];
const pitch = 3.42, start = 25.6, rows = 17;
const sillTop = start + rows*pitch;
const cornice = sillTop + 5.86;
const roof = cornice + 6.277;

// Parallel offset for convex corners. This keeps a belt equally deep
// along both tapered wings instead of shrinking the narrow northern end.
function loft(plan:Plan, offset:number):Plan {
  const n=plan.map((a,i):Point=>{
    const b=plan[(i+1)%plan.length],w=length(a,b);
    return [(b[1]-a[1])/w,(a[0]-b[0])/w];
  });
  return plan.map(([x,z],i):Point=>{
    const a=n[(i+n.length-1)%n.length],b=n[i];
    const t=offset/(1+a[0]*b[0]+a[1]*b[1]);
    return [x+t*(a[0]+b[0]),z+t*(a[1]+b[1])];
  });
}

function tower(g: CityGeometry,plan: Plan,m: PanoramaPaint) {
  const band=(offset:number,base:number,height:number,finish:Mat)=>
    g.extrude({points:loft(plan,offset)},base,height,finish);
  // Deep backing, not a second facade filling the reveals. The individual
  // openings below have a real jamb, stepped spandrel, cill and glazing.
  band(-.819,start-.442,roof-start+.211,m.dark);
  const coat = (p:Face,u:number,h:number,d:number,w:number,height:number,depth:number,finish:Mat) =>
    panel(g,p,[w,height,depth],[u,h,d],finish);

  function window(face:Face,u:number,base:number,w:number,h:number,seed:number,showOpen:boolean) {
    const variety=(seed*101+seed*seed*31+23)%83;
    const pane=m.windows[variety<5?5:variety<15?4:variety<24?3:variety<32?2:variety%2];
    const y=base+h/2;
    // A small integer offset on the spare U channel identifies this
    // opening, keeping the blind and lamp stable across the entire pane.
    const glass=new THREE.BoxGeometry(w+.083,h+.052,.104).translate(u,y,-.276);
    const uv=glass.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)+2*(seed+1));
    onFace(g,face,glass,pane);
    // The bronze sash stands in front of its tinted pane. A few top-hung
    // lights sit off the plane, as seen from the opposite riverbank.
    for(const side of around)coat(face,u+side*(w/2-.036),y,-.169,.07,h,.1,m.anodised);
    const narrow=w<1.529;
    if(!narrow)for(const side of around)coat(face,u+side*w*.259,y,-.183,.044,h-.029,.062,m.anodised);
    if(narrow && h>3.2)coat(face,u,y,-.177,.048,h+.02,.069,m.anodised);
    coat(face,u,base+.086,-.117,w,.132,.227,m.anodised);
    coat(face,u,base+h-.041,-.173,w,.081,.11,m.dark);
    if(showOpen) {
      const top=base+h-.287;
      const awning=(x:number,y:number,d=0)=>face(u+x,top+y*.961,-.109+d-.276*y);
      coat(awning,0,-.526,.059,w*.506,1.053,.071,m.teal);
      coat(awning,0,-1.031,.115,w*.54,.081,.092,m.zinc);
      for(const s of around)coat(awning,s*(w*.264),-.526,.104,.053,1.047,.086,m.anodised);
    } else {
      coat(face,u,base+.475,-.17,w,.047,.094,m.anodised);
    }
  }

  function elevation(a:Point,b:Point,index:number) {
    const face=front(a,b),span=length(a,b);
    const river=index===2,north=index===0;
    const n=north?4:river?8:9;
    const spacing=north?2.841:river?3.574:4.148;
    const stations=Array.from({length:n},(_,i)=>{
      if(river) return (i<4?-1:1)*(4.937+spacing*(i<4?3-i:i-4));
      return (i-(n-1)/2)*spacing;
    });
    const widths=stations.map((_,i)=>north?(i===0||i===3?1.221:2.132):river?2.116:2.253);
    const ends=span/2;
    const faceOffset=river?-.031:.012;
    function stone(l:number,r:number,base:number,top:number,depth:number,finish:Mat) {
      if(r-l<.01 || top-base<.01)return;
      coat(face,(l+r)/2,(base+top)/2,depth/2-.462,r-l,top-base,depth+.924,finish);
    }
    let prev=-ends-.148;
    for(const [i,u] of stations.entries()) {
      const width=widths[i],left=u-width/2,right=u+width/2;
      if(river && i===4) {
        stone(prev,-3.012,start-.071,cornice,faceOffset,m.limestone);
        prev=3.012;
      }
      const occupied=north && (i===0 || i===3);
      const offset=occupied?7:0;
      const low=start+pitch*offset;
      stone(prev,left,start-.078,cornice,faceOffset,m.limestone);
      if(occupied)stone(left,right,start-.078,low-.011,faceOffset-.011,m.limestone);
      for(const d of around) {
        coat(face,u+d*(width/2+.025),(low+cornice)/2,-.191,.067,cornice-low,.434,m.bevel);
      }
      for(let k=offset;k<rows;k++) {
        const h=start+k*pitch;
        const flush=river||north;
        const y=flush?.896:1.065;
        const seed=257*index+47*i+k;
        const open=river && ((i===1&&k===10)||(i===6&&k===7)||(i===5&&k===12)||(i===2&&k===13));
        stone(left,right,h-.04,h+y,flush?.024:.142,m.pale);
        coat(face,u,h+y+.011,flush?-.016:.021,width+.108,.083,flush?.301:.396,m.bevel);
        coat(face,u,h-.043,-.046,width+.064,.076,.292,m.shadow);
        window(face,u,h+y+.054,width,pitch-y-.136,seed,open);
      }
      stone(left,right,sillTop-.062,sillTop+.355,.063,m.pale);
      window(face,u,sillTop+.357,width,cornice-sillTop-.721,27*i+index*724,false);
      prev=right;
    }
    stone(prev,ends+.15,start-.078,cornice,faceOffset,m.limestone);

    // The shoulder above the tall window band hosts two pairs of windows
    // below the Chinese sign. Both run back into the sloping wings.
    if(river) {
      for(const side of around) {
        const center=side*(ends+9.617)/2;
        const l=center-2.765,r=center+2.765,wl=1.82;
        const edge=side>0?9.627:-ends-.12;
        const stop=side>0?ends+.12:-9.627;
        stone(edge,l,cornice+.095,roof,-.263,m.pale);
        stone(l+wl,r-wl,cornice+.095,roof,-.263,m.pale);
        stone(r,stop,cornice+.095,roof,-.263,m.pale);
        for(const u of [l+wl/2,r-wl/2]) {
          const deep:Face=(x,y,d=0)=>face(x,y,d-.32);
          window(deep,u,cornice+.253,wl,2.516,index+49,false);
          stone(u-wl/2,u+wl/2,cornice+2.792,roof,-.263,m.pale);
        }
      }
    }
    if(!river) {
      // On the two diagonal elevations and the short back, a second
      // bank of tall windows replaces the signs on the river frontage.
      const setback:Face=(u,y,d=0)=>face(u,y,d-.317);
      const low=cornice+.519, high=roof-1.066;
      const size=north?1.722:1.961;
      let end=-ends-.129;
      for (const [j,u] of stations.entries()) {
        const a=u-size/2,b=u+size/2;
        stone(end,a,cornice+.058,roof,-.271,m.pale);
        stone(a,b,cornice+.058,low,-.238,m.limestone);
        stone(a,b,high,roof,-.253,m.bevel);
        window(setback,u,low,size,high-low,37*index+j+851,false);
        coat(face,u,high-.042,-.249,size+.091,.146,.223,m.bronze);
        end=b;
      }
      stone(end,ends+.125,cornice+.058,roof,-.271,m.pale);
      coat(face,0,roof-.788,-.11,span+.145,.179,.454,m.shadow);
      coat(face,0,sillTop+.165,.103,span+.361,.309,.583,m.bronze);
    }
    if(river) {
      // Narrow central spine, including the three low fins and the
      // transition to the wide blue lancet at crown height.
      const foot=start+2*pitch;
      const span=6.172;
      coat(face,0,(start+cornice)/2,-.279,span,cornice-start+.31,.257,m.glazing);
      for(const side of around) {
        coat(face,side*1.619,(start+foot)/2,.074,.556,foot-start,.468,m.pale);
        coat(face,side*3.023,(foot+cornice)/2,-.047,.101,cornice-foot,.177,m.anodised);
      }
      coat(face,0,(start+foot)/2,.069,.346,foot-start,.463,m.pale);
      coat(face,0,foot+.106,.11,9.768,.527,.618,m.bevel);
      for(let i=-2;i<=2;i++)coat(face,i*1.013,(foot+cornice)/2,-.117,.039,cornice-foot,.073,m.anodised);
      for(let i=0;i<30;i++)coat(face,0,foot+.47+i*pitch/2,-.109,6.097,i%2?.034:.061,.081,m.anodised);
      for (const s of around) {
        const u=s*(ends+3.012)*.5;
        coat(face,u,cornice,.174,ends-2.535,.474,.969,m.bronze);
        coat(face,u,cornice+.306,.193,ends-2.289,.16,1.137,m.bevel);
        coat(face,s*(ends+9.599)*.5,roof-.224,.009,ends-9.094,.541,1.064,m.bronze);
      }
    } else {
      coat(face,0,cornice,.096,span+.678,.474,.891,m.bronze);
      coat(face,0,cornice+.306,.114,span+.814,.16,1.09,m.bevel);
      coat(face,0,roof-.224,.015,span+.64,.541,1.051,m.bronze);
    }
    for(const row of [3,6,9,12,15,17]) {
      const y=start+row*pitch;
      const lip=(u:number,w:number)=>{
        coat(face,u,y-.421,.079,w,.072,.255,m.shadow);
        coat(face,u,y-.069,.112,w,.117,.399,m.bevel);
        coat(face,u,y+.048,.021,w,.12,.331,m.pale);
      };
      if(!river)lip(0,span+.231);
      else for(const s of around) {
        const q=row===9?3.038:10.165;
        lip(s*(ends+q)/2,ends-q+.128);
      }
    }
  }
  plan.forEach((a,i)=>elevation(a,plan[(i+1)%plan.length],i));
  band(-.149,roof-.13,.378,m.zinc);
  band(-.308,roof+.245,.151,m.floor);
  g.extrude({points:loft(plan,-.142),holes:[loft(plan,-.543)]},roof+.232,.476,m.shadow);
  g.extrude({points:loft(plan,-.091),holes:[loft(plan,-.589)]},roof+.701,.098,m.zinc);
}

export function panorama(lots:Lot,material:MaterialFactory,font:Font) {
  const {g,finish,group,outline}=block('Panorama Shanghai',anchor,lots,material);
  const plan=outline(446943992);
  const podium=outline(293504473);
  if(plan.length!==4||podium.length!==15)throw Error('Review Panorama Shanghai footprints');
  const angle=Math.atan2(plan[2][1]-plan[3][1],plan[2][0]-plan[3][0]);
  const c=Math.cos(angle),s=Math.sin(angle);
  const local=([x,z]:Point):Point=>[c*x+s*z,c*z-s*x];
  const m=palette(finish);
  panoramaPodium(g,podium.map(local),m,font,start);
  tower(g,plan.map(local),m);
  panoramaCrown(g,m,font,cornice,roof);
  const result=group();
  // Bake the surveyed bearing into the editable meshes, leaving the
  // exported collection in its original surveyed translation-only frame.
  for(const part of result.children as THREE.Mesh[])part.geometry.rotateY(-angle);
  return result;
}
