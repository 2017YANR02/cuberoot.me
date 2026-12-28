import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, localFace, onFace, panel, wordmark,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { east, eastLength, eastX, ed, floors, north, pi, plate, rect,
  soffits, south, tracks, west, galleryKit, type Kit } from './space-shanghai-map-gallery-kit';
import { centralGallery } from './space-shanghai-map-gallery-x';
import { exhibitions } from './space-shanghai-map-gallery-exhibits';
import plan from './space-shanghai-map-plan.json';

const wallX=-34.075, aEast=-23.404, aNorth=-18.38, aSouth=21.607;
const p=plan.outline as Plan, lo=plan.ground as Plan;
const westEdge=(i:number,j:number):Point=>[wallX,p[i][1]+(p[j][1]-p[i][1])*(wallX-p[i][0])/(p[j][0]-p[i][0])];

// The forecourt is a double-height space. museumArrival owns its suspended
// auditorium and the first stair up to the 2F opening, including the barrier.
// On 3F the sloping edge of the slab butts against the original window room.
function decks(k:Kit) {
  const eastWindow=44.6815;
  const d=(point:Point)=>((p[12][0]-point[0])*57.8-(p[12][1]-point[1])*33.9)/eastLength;
  const t=(56-d(p[9]))/(d(p[10])-d(p[9]));
  const join:Point=[p[9][0]+t*(p[10][0]-p[9][0]),p[9][1]+t*(p[10][1]-p[9][1])];
  const voidX=rect(west-.008,north-.008,eastX+.008,south+.008);
  const stair=(depth:number):Plan=>[ed(24,17.55),ed(41,17.55),ed(41,depth),ed(24,depth)];
  const w:Plan=[westEdge(1,2),...p.slice(2,10)];
  const head:Plan=[ed(eastLength,.231),...p.slice(14,20)];
  plate(k,[...w,join,ed(14.1,56),ed(14.1,.231),...head,lo[20],lo[21],[wallX,-28.2]],
    [voidX,stair(24.65)],floors[1],soffits[0]);
  const bottom:Plan=[...w,p[10],p[11],ed(0,.231)];
  const top:Plan=[...head,westEdge(19,0)];
  const windowCut:Plan=[ed(eastWindow-11.9,.231),ed(eastWindow-11.9,13.112),
    ed(eastWindow+11.9,13.112),ed(eastWindow+11.9,.231)];
  plate(k,[...bottom,...windowCut,...top],[voidX,stair(21.45)],floors[2],soffits[1]);
  // Gallery 3A reaches through 4F. There is no viewing floor in the void.
  plate(k,[...bottom,...top,[wallX,aNorth],[aEast,aNorth],[aEast,aSouth],[wallX,aSouth]],
    [voidX,stair(21.45)],floors[3],soffits[2]);
}

function lining({g,m}:Kit) {
  // Stop in front of the existing mirror structure, including its end piers.
  g.box([.144,26.754,56.193],[wallX-.066,13.518,-.104],m.white);
  g.box([.13,16.86,2.97],[wallX-.06,18.386,-29.54],m.white);
  for(const i of [1,2,4,5,8,10,13,14,15,16,17,18]) {
    const a=i===1?westEdge(1,2):p[i], b=p[i+1], w=length(a,b);
    const low=i===10?12.83:i>10?6.59:floors[0];
    panel(g,front(b,a),[w-.008,26.89-low,.055],[0,(26.89+low)/2,-.034],m.white);
  }
  // High service recess beside the original north outdoor stair.
  for(const pair of [[lo[19],lo[20]],[lo[21],[wallX,-28.2] as Point]]) {
    const [a,b]=pair;
    panel(g,front(b,a),[length(a,b)-.01,9.765,.071],[0,5.025,-.044],m.white);
  }
}

// Lay out the public galleries with full-depth jambs and clear door spans.
// span is measured on the front face and the body is entirely behind it.
type Gap = [a:number,b:number,height:number,label?:string];
function partition(k:Kit, f:Face, a:number, b:number, y:number, top:number, width:number, gaps:Gap[]) {
  const {g,m,font}=k;
  const fill=(u:number,v:number,base:number)=>{
    if(v>u+.0001)panel(g,f,[v-u,top-base,width],[(u+v)/2,(top+base)/2,-width/2],m.white);
  };
  let last=a;
  for(const [l,r,h,label] of gaps) {
    fill(last,l,y);
    fill(l,r,y+h);
    for(const x of [l+.024,r-.024]) {
      panel(g,f,[.066,h,.084],[x,y+h/2,-.108],m.silver);
      panel(g,f,[.041,h,.035],[x,y+h/2,-width+.061],m.steel);
    }
    panel(g,f,[r-l,.051,.088],[(l+r)/2,y+h-.022,-.108],m.silver);
    panel(g,f,[r-l-.132,.043,.047],[(l+r)/2,y+h-.039,-.201],m.lamp);
    if(label) {
      const u=l-.665;
      wordmark(g,f,font,label,[u,y+1.87,.008],.672,.353,m.dark,{weight:0,curveSegments:2,depth:.012});
      for(let j=0;j<3;j++) panel(g,f,[.36-.057*j,.02,.013],[u-.108-.0285*j,y+1.558-.066*j,.008],m.steel);
    }
    last=r;
  }
  fill(last,b,y);
}

function rooms(k:Kit) {
  const {g,m}=k;
  const faceA:Face=(u,y,d=0)=>[aEast+d,y,-u];
  for(const i of [0,1,2]) {
    const top=i===2?26.814:soffits[i], y=floors[i];
    const bottom=i===0?17.91:aSouth, back=i===0?-11.84:aNorth;
    const upper=i===0?6.1:10.54;
    partition(k,faceA,-bottom,-back,y,top,.404,[[-16.4,-13.7,3.35,(i+1)+'A'],[upper,upper+2.9,3.36]]);
    for(const [z,sign] of [[bottom,1],[back,-1]]) {
      g.box([aEast-wallX,top-y,.384],[(wallX+aEast)*.5,(top+y)*.5,z+sign*.192],m.white);
    }
  }
  // The lower staff zone is behind 1A. At higher levels B and the digital
  // centre have public passages on both long sides and an equipment core.
  g.box([19.92,6.204,.312],[-9.96,3.238,-8.356],m.white);
  g.box([.304,6.204,10.875],[-19.768,3.238,-13.946],m.white);
  for(let i=1;i<=3;i++) {
    const y=floors[i], top=soffits[i];
    partition(k,(u,v,d=0)=>[-19.547-d,v,u],-23.96,-8.22,y,top,.412,[[-15.22,-12.09,3.314]]);
    partition(k,(u,v,d=0)=>[-2.07+d,v,-u],8.22,23.96,y,top,.437,
      [[15.224,18.62,3.34,i===3?undefined:(i+1)+'B']]);
    for(const z of [-24.104,-8.075]) g.box([17.48,top-y,.304],[-10.81,(top+y)/2,z],m.white);
    // East gallery C wraps the recessed pre-existing third-floor window.
    // A transverse doorway links the stair landing to the old room's back.
    partition(k,(u,v,d=0)=>east(-u,v,-16.727-d),-62.841,-25.794,y,top,.327,
      [[-58.714,-55.641,3.22],[-47.526,-44.11,3.365,(i+1)+'C'],[-30.126,-27.12,3.254]]);
    for(const u of [25.62,63.003]) {
      panel(g,east,[.336,top-y,16.435],[u,(y+top)/2,-8.46],m.white);
    }
    if(i!==2) {
      // The high east slots belong to the shell. Leave the sills and
      // complete their inner returns without sealing the openings.
      for(const [a,b,sill,head] of i===1 ?
        [[30.533,34.044,6.64,11.034],[35.787,38.925,10.576,11.034],[40.982,46.502,10.576,11.034],
          [55.179,62.575,7.079,8.41]] :
        [[32.169,36.748,19.773,24.616],[43.174,53.262,19.55,21.016]]) {
        for(const side of [-1,1]) panel(g,east,[.096,head-sill,.485],[side<0?a-.047:b+.047,(sill+head)/2,-.526],m.white);
        for(const h of [sill-.043,head+.044]) if(h>y)
          panel(g,east,[b-a+.19,.08,.481],[(a+b)/2,h,-.522],m.white);
      }
    }
  }
  // Public opening to the south-side fourth floor rooms shown on the map.
  const screen:Face=(u,v,d=0)=>east(14.087+d,v,-u);
  partition(k,screen,7.255,74.621,floors[3],26.796,.486,
    [[26.518,30.188,3.329,'4B'],[41.254,44.525,3.267],[60.651,64.35,3.326,'4A']]);
  for(const d of [7.089,74.755]) panel(g,east,[10.763,7.26,.337],[8.279,23.18,-d],m.white);
}

function serviceFront(k:Kit) {
  const {g,m}=k;
  // Only the public fronts of the lift and service blocks are modelled.
  // The recessed two-leaf panels stay shut, separate from the walking doors.
  function bank(f:Face,y:number,top:number,w:number,count:number) {
    panel(g,f,[w,top-y,.59],[0,(top+y)/2,-.295],m.white);
    for(let i=0;i<count;i++) {
      const u=(i-(count-1)*.5)*3.563;
      panel(g,f,[2.108,2.946,.064],[u,y+1.473,.03],m.silver);
      panel(g,f,[1.934,2.718,.054],[u,y+1.359,.091],m.dark);
      for(const s of [-1,1]) panel(g,f,[.948,2.703,.036],[u+.481*s,y+1.352,.132],m.silver);
      panel(g,f,[.322,.136,.032],[u,y+2.82,.085],m.dark);
      panel(g,f,[.104,.039,.02],[u,y+2.821,.105],m.lamp);
      panel(g,f,[.115,.511,.045],[u+1.22,y+1.241,.027],m.silver);
      for(const h of [1.13,1.32]) panel(g,f,[.052,.047,.019],[u+1.22,y+h,.057],m.lamp);
    }
  }
  bank(localFace(-11.689,20.15,pi),floors[0],soffits[0],23.378,3);
  for(let i=1;i<=3;i++) {
    const f:Face=(u,y,d=0)=>east(17.947+d,y,-u-62.167);
    bank(f,floors[i],soffits[i],16.28,2);
    for(const s of [-1,1]) {
      panel(g,f,[.237,soffits[i]-floors[i],3.157],[s*8.027,(soffits[i]+floors[i])/2,-2.161],m.white);
    }
    panel(g,f,[16.244,soffits[i]-floors[i],.32],[0,(soffits[i]+floors[i])/2,-3.886],m.white);
  }
}

function stair(k:Kit, level:1|2) {
  const {g,m}=k;
  const y=floors[level], h=floors[level+1], n=36;
  const lower=25.708, upper=39.318;
  const rise=(h-y)/n, run=(upper-lower)/n;
  // The sawtooth outline has many collinear nosings. Separate the steps
  // from the four-sided stringer so its end caps cannot make sliver faces
  // when the completed section is rotated onto the oblique facade grid.
  const profile=new THREE.Shape();
  profile.moveTo(lower,y-.033); profile.lineTo(upper,h-.033);
  profile.lineTo(upper,h-.565); profile.lineTo(lower,y-.565); profile.closePath();
  onFace(g,east,new THREE.ExtrudeGeometry(profile,{depth:3.872,bevelEnabled:false}).translate(0,0,-21.436),m.dark);
  panel(g,east,[lower-24,.565,3.894],[(24+lower)/2,y-.2825,-19.5],m.dark);
  panel(g,east,[41-upper,.565,3.894],[(41+upper)/2,h-.2825,-19.5],m.dark);
  for(let i=0;i<n;i++) {
    panel(g,east,[run,rise+.051,3.893],[lower+run*(i+.5),y+rise*(i+.5)-.0255,-19.5],m.dark);
  }
  for(const v of [18.522,20.478]) {
    for(let j=0;j<n;j++) {
      panel(g,east,[.058,.016,1.523],[lower+run*j+.038,y+(j+1)*rise+.005,-v],m.silver);
    }
    for(const [u,a] of [[24.843,y],[40.157,h]]) {
      panel(g,east,[1.66,.021,1.582],[u,a+.004,-v],m.steel);
      for(let j=-4;j<=4;j++)panel(g,east,[1.644,.012,.018],[u,a+.018,-v-.158*j],m.silver);
    }
  }
  for(const d of [17.696,19.5,21.304]) {
    const side=(shape:THREE.Shape,thickness:number,material:THREE.Material)=>{
      const geo=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
      onFace(g,east,geo.translate(0,0,-d-thickness/2),material);
    };
    const edge=new THREE.Shape();
    edge.moveTo(24.181,y-.284); edge.lineTo(lower+.056,y-.284); edge.lineTo(upper+.06,h-.284);
    edge.lineTo(40.812,h-.284); edge.lineTo(40.812,h+.237); edge.lineTo(upper-.035,h+.237);
    edge.lineTo(lower-.091,y+.237); edge.lineTo(24.181,y+.237); edge.closePath();
    side(edge,.243,m.silver);
    // The glass follows the hand belt all the way to each rounded return.
    const pane=new THREE.Shape();
    pane.moveTo(24.794,y+.215); pane.lineTo(lower,y+.215); pane.lineTo(upper,h+.215);
    pane.lineTo(40.186,h+.215); pane.lineTo(40.186,h+1.127);
    pane.lineTo(upper,h+1.127); pane.lineTo(lower,y+1.127); pane.lineTo(24.794,y+1.127);
    pane.closePath();
    onFace(g,east,new THREE.ShapeGeometry(pane).translate(0,0,-d),m.glass);
    const rail=new THREE.Shape();
    rail.moveTo(24.794,y+.184);
    rail.absarc(24.794,y+.677,.493,-pi/2,-pi*1.5,true);
    rail.lineTo(lower-.006,y+1.17); rail.lineTo(upper-.006,h+1.17); rail.lineTo(40.186,h+1.17);
    rail.absarc(40.186,h+.677,.493,pi/2,-pi/2,true);
    rail.lineTo(40.186,h+.265); rail.absarc(40.186,h+.677,.412,-pi/2,pi/2,false);
    rail.lineTo(upper+.008,h+1.089); rail.lineTo(lower+.008,y+1.089); rail.lineTo(24.794,y+1.089);
    rail.absarc(24.794,y+.677,.412,pi/2,pi*1.5,false);
    rail.closePath();
    side(rail,.103,m.dark);
    for(const [u,h0] of [[24.787,y],[40.206,h]]) {
      panel(g,east,[.197,.088,.263],[u,h0+.194,-d],m.dark);
      panel(g,east,[.053,.034,.268],[u,h0+.205,-d],m.lamp);
    }
  }
  // A plaster cheek along the elevated floor screens the descending void.
  for(const s of [-1,1]) {
    const d=19.5+s*2.05;
    panel(g,east,[16.923,1.196,.189],[32.5,h+.598,-d],m.white);
    panel(g,east,[16.931,.053,.204],[32.5,h+1.202,-d],m.silver);
  }
  if(level===2) {
    panel(g,east,[.207,1.204,4.277],[23.889,h+.602,-19.5],m.white);
    panel(g,east,[.224,.065,4.284],[23.889,h+1.211,-19.5],m.silver);
  }
}

function publicLights(k:Kit) {
  const {g,m}=k;
  for(let i=0;i<4;i++) {
    const y=soffits[i];
    // Straight tracks converge and cross on the two skew building grids.
    for(const [x,z,u,v,n] of [
      [-21.552,-16.754,-21.552,16.921,12],[-18.914,-6.014,-3.163,-6.014,8],
      [-18.581,16.374,-12.981,14.987,4],[-12.915,15.762,-5.222,18.663,4],
      [-7.82,15.374,-1.854,15.374,4],
    ])tracks(k,y,[x,z],[u,v],n);
    if(i===0)continue;
    for(const [u,d,v,e,count] of [
      [21.5,13.812,21.5,24.528,5],[22.718,30.84,22.718,41.365,5],
      [27.14,26.783,38.523,26.783,6],[32.54,30.582,41.378,25.357,5],
      [41.81,23.324,45.491,29.686,4],[43.253,23.224,43.253,15.723,4],
      [54.014,21.832,61.085,21.832,4],
    ])tracks(k,y,ed(u,d),ed(v,e),count);
    for(const [u,d,across] of [[36.27,33.013,1],[26.715,42.187,0],[49.347,22.117,0]]) {
      const w=across?4.121:2.379, h=across?2.379:4.121;
      panel(g,east,[w,.073,h],[u,y-.035,-d],m.dark);
      for(let j=-1;j<=1;j++) for(let l=-1;l<=1;l++) {
        panel(g,east,[.176,.058,.176],[u+j*w*.301,y-.082,-d+l*h*.301],m.lamp);
      }
    }
  }
}

export function museumGallery(lots:Lot, material:MaterialFactory, font:Font) {
  const k=galleryKit(lots,material,font);
  decks(k);
  lining(k);
  centralGallery(k);
  rooms(k);
  serviceFront(k);
  stair(k,1);
  stair(k,2);
  publicLights(k);
  exhibitions(k);
  const result=k.group();
  for(const child of result.children) {
    if(child instanceof THREE.Mesh && (child.material===k.m.glass || child.material===k.m.fluid))child.castShadow=false;
  }
  return result;
}
