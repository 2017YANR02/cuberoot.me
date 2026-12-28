import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, planPoint, removeCollinearCaps, ribbon, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { balusters, grille, ionic, pediment, segment, surround } from './space-bund-telegraph-craft';
import { bankEntry, bronzeDoor, hedges } from './space-bund-telegraph-entry';
import { centreHalf, offset, pavilion, pitch, recess, signs, telegraphKit, terrace, trace, type Telegraph } from './space-bund-telegraph-kit';
import { telegraphRoof } from './space-bund-telegraph-roof';

// No. 7 Zhongshan East 1st Road. Widths come from the orthogonal view
// (Xiquinhosilva, 2016) scaled to OSM way 178408810. The May 2025 photograph
// and the 2024 night series show the shutters, castings and current signage.
type Bay = {
  x: number; b: number; t: number; w: number;
  kind?: 'door' | 'hall' | 'office' | 'stair'; rise?: number;
};
const levels = [[6.89,9.124],[11.08,14.013],[16.96,19.297]];
const sash = (x:number,level:number,w:number): Bay => {
  const [b,t] = levels[level];
  return {x,b,t,w,kind:level===1?'office':undefined};
};
const hall = (x:number,w:number,rise=0): Bay => ({x,b:1.22,t:4.379,w,kind:'hall',rise});
const portal: Bay = {x:0,b:.264,t:4.351,w:2.18,kind:'door'};

// U-sections let the black aluminium return to the glass. Ends terminate
// in adjacent sections or masonry. There are no hidden back caps per rail.
function sashBar(k:Telegraph,face:Face,x:number,y:number,z:number,w:number,h:number,d:number) {
  const end = (side:number) => {
    const point=(a:number,b:number) => w<h
      ? face(x+a*w/2,y+side*h/2,z+b*d/2)
      : face(x-side*w/2,y+a*h/2,z+b*d/2);
    return [point(-1,-1),point(-1,1),point(1,1),point(1,-1)];
  };
  ribbon(k.g,end(1),end(-1),k.m.iron);
}

function opening({x,b,t,w,rise}: Bay) {
  const path = new THREE.Path();
  path.moveTo(x-w/2,b).lineTo(x+w/2,b);
  if (rise) {
    const y = segment(w,t,rise);
    for (const [u,v] of trace(12,p => [w*(.5-p),y(w*(.5-p))])) path.lineTo(x+u,v);
  } else path.lineTo(x+w/2,t).lineTo(x-w/2,t);
  path.closePath();
  return path;
}

// Apertures and reveals are cut into the same solid. All glazing is behind
// the masonry and the door leaves sit deeper than the line of the sashes.
function wall(k: Telegraph,face: Face,w: number,bays: Bay[],front = false) {
  const {m,g,plane,relief,strip} = k;
  const outline = new THREE.Shape([[-w/2,-.405],[-w/2,terrace],[w/2,terrace],[w/2,-.405]]
    .map(([x,y])=>new THREE.Vector2(x,y)));
  outline.holes = bays.map(opening);
  const mesh = new THREE.ExtrudeGeometry(outline,{depth:.797,bevelEnabled:false});
  removeCollinearCaps(mesh);
  onFace(g,face,mesh.translate(0,0,-.797),front?m.wall:m.ashlar);
  for (const bay of bays) {
    const {x,b,t,w,kind,rise} = bay;
    const f = offset(face,x);
    if (kind==='door') {
      bronzeDoor(k,f,w,t,front);
      continue;
    }
    const lobby = kind==='hall', slit = w<1;
    const z = lobby ? -.338 : -.306;
    const panes = lobby ? 4 : slit ? 1 : 2;
    const glass = lobby ? m.banking : kind==='office' && front ? m.blue : m.glass;
    const transom = t-(lobby ? 1.034 : kind==='stair' ? 1.22 : .79);
    const spring = t-(rise??0);
    const head = rise ? segment(w,t,rise) : () => t;
    if (rise) {
      const line = trace(12,p => [w*(.5-p),head(w*(.5-p))]);
      relief(f,[[-w/2,b],[w/2,b],...line],z,0,glass);
      strip(f,line.map(([u,v])=>[u,v-.042]),z+.045,.084,m.iron);
      // Splayed voussoirs meet the segmental arch, including its returns.
      for (let j=-4;j<=4;j++) {
        const l = (j-.478)/9, r = (j+.478)/9;
        const top = lobby ? 5.364 : t+.417, spread = 1.401*w;
        relief(f,[[l*spread,top],[r*spread,top],[r*w,head(r*w)],[j*w/9,head(j*w/9)],[l*w,head(l*w)]],
          -.034,j===0?.153:.107,j===0?m.trim:m.wall);
      }
    } else {
      if (!lobby && kind!=='stair' && glass!==m.blue) {
        // Partition the sash at the hem. Overlapping planes would fight
        // for depth in long river views as the slats approach pixel size.
        const [u,,v]=f(0,0);
        const blind = b+.061+(t-b)*(.27+.25*Math.sin(u*1.891+v*1.73+t*3.19));
        plane(f,0,(b+blind)/2,z,w,blind-b,glass);
        plane(f,0,(blind+t)/2,z,w,t-blind,m.blind);
      } else if (!(front && lobby && !rise)) {
        // Bund 7 supplies clear panes in the four flat-headed central bays.
        plane(f,0,(b+t)/2,z,w,t-b,glass);
      }
      sashBar(k,f,0,t-.042,z+.034,w,.087,.129);
    }
    for (let i=0;i<=panes;i++) {
      const u = (w-.076)*(i/panes-.5);
      const top = lobby || i===0 || i===panes ? head(u) : transom;
      sashBar(k,f,u,(b+top)/2,z+.052,lobby?.104:.077,top-b,.125);
    }
    sashBar(k,f,0,transom,z+.077,w+.007,lobby?.149:.119,.169);
    sashBar(k,f,0,b+.047,z+.05,w+.01,.1,.141);
    if (lobby) {
      for (const y of [1.804,2.371,2.921]) sashBar(k,f,0,y,z+.059,w,.061,.133);
      if (rise && front) {
        for (let j=0;j<27;j++) {
          const y = b+.115+j*.107;
          const width = y>spring ? w*Math.sqrt(Math.max(.024,(t-y)/rise)) : w;
          plane(f,0,y,z+.041,width-.066,.026,m.aged);
        }
      }
      if (!rise) sashBar(k,f,0,3.851,z+.045,w,.048,.111);
    }
    if (kind==='stair') {
      for(let y=b+.78;y<t-1.339;y+=.86) sashBar(k,f,0,y,z+.039,w,.053,.089);
    }
  }
}

// A stepped belt follows the recessed central bays around all four corners.
// One polygon per course keeps the mitres and their shadow lines continuous.
function entablatures(k: Telegraph) {
  const {east,half,depth,m,g,flank} = k;
  const course = (y:number,h:number,o:number,mat:THREE.Material) => {
    const a=half+o, j=centreHalf-o, b=pavilion+o, c=depth-pavilion-o, rear=depth+o;
    const right: Plan = [[j,recess+o],[j,o],[a,o],[a,-b],[a+recess,-b],[a+recess,-c],
      [a,-c],[a,-rear],[j,-rear],[j,-rear-recess]];
    const ring: Plan = [...right,...right.slice().reverse().map(([x,z]):[number,number]=>[-x,z])];
    g.extrude({points:ring.map(([x,z])=>planPoint(east,x,z))},y,h,mat);
  };
  const rows: [number,number,number,THREE.Material][] = [
    [5.349,.136,.133,m.aged],[5.484,.072,.261,m.trim],[5.554,.131,.339,m.wall],
    [5.686,.088,.393,m.trim],[5.774,.041,.413,m.aged],
    [14.765,.091,.117,m.trim],[14.857,.083,.221,m.aged],[14.944,.086,.291,m.trim],
    [15.03,.517,.189,m.wall],[15.546,.086,.273,m.trim],[15.631,.071,.323,m.aged],
    [15.701,.159,.267,m.shade],[15.858,.123,.401,m.trim],[15.982,.097,.512,m.aged],
    [16.081,.076,.566,m.trim],[16.156,.087,.624,m.aged],
    [19.776,.096,.188,m.wall],[19.874,.167,.292,m.trim],[20.041,.085,.373,m.aged],
    [20.125,.216,.225,m.wall],[20.339,.087,.321,m.aged],[20.429,.094,.417,m.trim],
  ];
  for (const [y,h,d,mat] of rows) course(y,h,d,mat);
  const dentils = (f:Face,width:number,y:number,z:number,step:number) => {
    const count = Math.round(width/step);
    for (let i=0;i<count;i++) k.dentil(f,width*((i+.5)/count-.5),y,z,.159,.169,.19);
  };
  for (const s of signs) {
    const face = offset(east,s*k.wing);
    dentils(face,pavilion,5.438,.161,.337);
    dentils(face,pavilion,15.782,.289,.409);
    const side=offset(flank(s),s*pavilion/2);
    dentils(side,pavilion-.549,5.438,.161,.337);
    dentils(side,pavilion-.394,15.782,.289,.409);
  }
  dentils(east,2*centreHalf,15.782,recess+.289,.409);
}

function rustication(k:Telegraph,face:Face,width:number,wrap=0,omit=0) {
  const {m,box,g}=k;
  const w = 1.613;
  for(const s of signs) {
    if(s===omit) continue;
    const x=s*(width-w)/2;
    const row=(y:number,z:number,span:number,h:number,d:number,mat:THREE.Material)=>{
      if(s!==wrap) return box(face,x,y,z,span,h,d,mat);
      // One L-shaped quoin wraps the exposed street corner. The return
      // therefore omits this end of each course, including the plinth.
      const a=-(w+span)/2, b=z-d/2, c=z+d/2;
      const ring:Plan=[[a,b],[b,b],[b,a],[c,a],[c,c],[a,c]];
      const points=ring.map(([u,v])=>planPoint(k.east,s*(k.half+u),v));
      g.extrude({points},y-h/2,h,mat);
    };
    row(.315,.036,w,.675,.176,m.base);
    row(.724,.069,w,.152,.181,m.aged);
    for(let j=0;j<20;j++) {
      if (j===10) continue;
      row(.998+j*.471,.043,w,.444,.151,m.wall);
    }
    row(10.066,.129,w+.072,.153,.377,m.aged);
    row(10.189,.149,w+.139,.11,.452,m.trim);
  }
}

function plinth(k:Telegraph,face:Face,width:number) {
  k.box(face,0,.505,.014,width-.055,.614,.124,k.m.base);
  k.box(face,0,.855,.022,width-.075,.108,.147,k.m.aged);
}

function uplight(k:Telegraph,face:Face,x:number,y:number,z:number) {
  k.box(face,x,y,z,.073,.058,.092,k.m.zinc);
  k.box(face,x,y+.054,z+.02,.176,.071,.135,k.m.trim);
}

function spearScreen(k:Telegraph,face:Face,w:number) {
  const count=Math.floor(w/.148);
  for(let i=0;i<count;i++) {
    const u=((i+.5)/count-.5)*w;
    sashBar(k,face,u,2.137,-.123,.024,1.964,.031);
    k.relief(face,[[u-.032,3.097],[u,3.246],[u+.032,3.097]],-.106,0,k.m.iron);
  }
  for(const y of [1.432,2.676,2.966]) k.box(face,0,y,-.134,w+.075,.041,.063,k.m.iron);
}

function tripleBay(k:Telegraph,face:Face,main:boolean,end:number) {
  const {box,m} = k;
  const bays = [hall(0,3.493,.481)];
  for(let i=0;i<3;i++) {
    if (!main && i===2) {
      bays.push(sash(0,i,1.621),sash(-2.047,i,1.173),sash(2.047,i,1.173));
      continue;
    }
    bays.push(sash(0,i,1.476),sash(-1.62,i,.75),sash(1.62,i,.75));
  }
  // The return ends just behind the outer face to keep its end cap clear
  // of the front masonry at the corner.
  const width = main?pavilion:pavilion-.044;
  wall(k,face,width,bays,main);
  rustication(k,face,width+.132,main?end:0,main?0:-end);
  plinth(k,face,width);
  box(face,0,1.157,.114,3.812,.161,.342,m.trim);
  for(const s of signs) {
    const x = s*.979;
    box(face,x,8.038,.148,.341,2.983,.433,m.wall);
    box(face,x,9.422,.179,.447,.189,.47,m.trim);
    box(face,x,6.62,.149,.417,.201,.49,m.trim);
    box(face,s*2.067,8.132,.11,.188,2.811,.285,m.trim);
    balusters(k,face,s*1.616,5.839,.851,false,!main);
    for(const level of [1,2]) {
      const high = level===2, lo=high?16.97:11.131, hi=high?19.783:14.755;
      if (high&&!main) {
        ionic(k,face,s*3.236,16.989,hi,.211,false);
        surround(k,face,s*2.047,16.96,19.297,1.173,true);
        continue;
      }
      ionic(k,face,x,lo,hi,high?.169:.198,main);
      for (const d of [2.968,3.545]) {
        ionic(k,face,s*d,high?16.989:10.24,hi,high?.199:.245,main||!high);
        if(main) uplight(k,face,s*d,high?17.006:10.339,high?.513:.497);
      }
    }
    grille(k,face,s*1.624,11.079,.81,main);
  }
  box(face,0,10.714,.061,4.61,.721,.282,m.wall);
  box(face,0,11.042,.121,4.738,.141,.373,m.trim);
  box(face,0,16.58,.085,pavilion-.051,.805,.269,m.wall);
  box(face,0,16.948,.157,pavilion-.037,.143,.417,m.trim);
  if(!main) surround(k,face,0,16.96,19.297,1.621,true);
  for (const s of signs) {
    box(face,s*3.225,16.602,.186,1.221,.805,.471,m.aged);
    box(face,s*3.225,16.946,.22,1.301,.122,.562,m.trim);
    box(face,s*3.225,10.279,.234,1.335,.117,.53,m.trim);
    box(face,s*1.013,10.826,.195,.505,.33,.091,m.trim);
    for (const y of [14.147,19.423]) {
      if(y>19&&!main) continue;
      const x = s*1.621;
      k.relief(face,[[x-.085,y-.154],[x+.085,y-.154],[x+.157,y+.223],[x-.157,y+.223]],-.026,.142,m.trim);
    }
  }
  for (const t of main?[14.013,19.297]:[14.013]) {
    box(face,0,t+.267,.027,4.212,.517,.154,m.wall);
    box(face,0,t+.013,.061,4.227,.067,.133,m.aged);
    k.relief(face,[[-.131,t-.047],[.131,t-.047],[.222,t+.554],[-.222,t+.554]],.039,.155,m.trim);
  }
  box(face,0,9.688,.163,4.732,.171,.446,m.trim);
  box(face,0,9.803,.17,4.86,.088,.552,m.aged);
  pediment(k,face,0,9.821,2.782,.832,true);
  balusters(k,face,0,5.839,1.681);
  grille(k,face,0,11.06,1.654,true);
}

function riverfront(k: Telegraph) {
  const {east,wing,box,m}=k;
  const face=offset(east,0,recess);
  for(const s of signs) tripleBay(k,offset(east,s*wing),true,s);
  const bays = [portal];
  for(let i=-2;i<=2;i++) {
    const x=i*pitch;
    if(i) bays.push(hall(i*2.629,1.764));
    bays.push(sash(x,0,1.365),sash(x,2,1.357));
    if(i) bays.push(sash(x,1,1.377));
    else bays.push(sash(-.512,1,.743),sash(.512,1,.743));
  }
  wall(k,face,2*centreHalf,bays,true);
  for (let j=-2;j<=2;j++) {
    const x=j*pitch;
    surround(k,face,x,6.89,9.124,1.365,false);
    pediment(k,face,x,9.667,j===0?2.712:2.33,j%2?.876:.807,Math.abs(j)===1);
    if(j) balusters(k,face,x,5.839,1.99);
    surround(k,face,x,11.08,14.013,j?1.377:1.797,true,true);
    if(j) grille(k,face,x,11.121,1.516,true);
    else for (const s of signs) grille(k,face,s*.511,11.124,.781,true);
    box(face,x,10.885,.122,j?1.697:2.018,.239,.42,m.wall);
    box(face,x,10.976,.152,j?1.742:2.061,.088,.48,m.trim);
    surround(k,face,x,16.96,19.297,1.357,true);
    balusters(k,face,x,16.212,1.373,true);
    box(face,x,16.919,.176,1.483,.103,.345,m.aged);
    if(j!==2) {
      const u=x+pitch/2;
      box(face,u,16.562,.118,pitch-1.369,.728,.3,m.wall);
      box(face,u,16.932,.163,pitch-1.402,.119,.351,m.trim);
      const big=Math.abs(u)>2;
      for(const d of big ? [-.241,.241] : [0]) ionic(k,face,u+d,11.119,14.758,big?.189:.221);
      const width=big?.996:.679;
      box(face,u,11.009,.175,width,.233,.468,m.wall);
      box(face,u,10.91,.202,width+.04,.072,.516,m.trim);
      uplight(k,face,u,11.115,.389);
      k.relief(face,[[u-width*.482,10.866],[u+width*.482,10.866],[u+.161,10.627],[u-.161,10.627]],.055,.305,m.aged);
      k.relief(face,[[u-.178,10.798],[u+.178,10.798],[u,10.438]],.136,.274,m.trim);
    }
  }
}

function sideWalls(k:Telegraph) {
  const {depth,flank,west,box,m,g}=k;
  const middle = depth/2-pavilion;
  for(const s of signs) {
    const f=flank(s), front=offset(f,s*pavilion/2);
    tripleBay(k,front,false,s);
    if(s<0) {
      spearScreen(k,front,3.491);
      g.beam(front(2.416,3.721,.042),front(2.416,3.941,.477),.048,m.zinc);
      g.beam(front(2.281,4.036,.462),front(2.577,3.947,.545),.157,m.trim,.161);
      g.beam(front(2.562,3.954,.547),front(2.616,3.933,.565),.104,m.iron);
    }
    const face=offset(f,s*depth/2,recess);
    const bays:Bay[]=[];
    for(let j=-1;j<=1;j++) {
      const x=j*2.646;
      bays.push(hall(x,1.551),sash(x,0,1.266),sash(x,1,1.317),sash(x,2,1.461));
      if(s<0) spearScreen(k,offset(face,x),1.551);
      pediment(k,face,x,9.647,2.258,j===0?.766:.704,j!==0);
      surround(k,face,x,6.89,9.124,1.266,false);
      surround(k,face,x,11.08,14.013,1.317,true,true);
      surround(k,face,x,16.96,19.297,1.461,true);
      balusters(k,face,x,5.839,1.624,false,true);
      grille(k,face,x,11.074,1.413,false);
    }
    wall(k,face,2*middle,bays);
    plinth(k,face,2*middle);
    const rear=offset(f,s*(depth-pavilion/2));
    const openings: Bay[]=[];
    if(s>0) {
      // The north stair bay terminates in a taller round gable. The entrance
      // on this side also received a cast-bronze screen in the restoration.
      openings.push({...portal,w:1.991},{x:0,b:6.051,t:12.745,w:1.156,kind:'stair'},
        {x:0,b:16.364,t:19.417,w:1.098,rise:.537,kind:'stair'});
      const arch=segment(5.941,22.602,2.124);
      k.relief(rear,trace(18,t=>[(t-.5)*5.941,arch((t-.5)*5.941)]),-2.545,2.612,m.roof);
      pediment(k,rear,0,20.482,5.973,2.138,true);
      box(rear,0,4.66,.24,2.715,.259,.697,m.trim);
      box(rear,0,4.873,.259,2.91,.133,.815,m.aged);
      for(const sign of signs) {
        const pier=offset(rear,sign*2.684);
        box(pier,0,.566,.197,2.391,.877,.474,m.base);
        box(pier,0,1.054,.207,2.378,.135,.503,m.aged);
        box(pier,0,10.551,.131,.357,19.081,.406,m.wall);
        box(rear,sign*2.68,20.172,.213,.596,.455,.533,m.trim);
        box(rear,sign*2.683,4.454,.18,.582,.303,.387,m.aged);
        box(rear,sign*1.174,2.38,.101,.33,4.329,.279,m.wall);
        box(rear,sign*1.173,4.458,.193,.539,.145,.629,m.trim);
        box(rear,sign*.713,17.623,.068,.151,2.648,.184,m.wall);
        box(rear,sign*.715,18.838,.103,.227,.096,.223,m.trim);
        box(rear,sign*.709,20.537,.121,.099,3.217,.263,m.trim);
      }
      surround(k,rear,0,6.051,12.745,1.156,true);
      box(rear,0,16.309,.091,1.71,.152,.235,m.trim);
    } else {
      for(const sign of signs) {
        const x=1.091*sign;
        openings.push(hall(x,1.419),sash(x,0,1.351),sash(x,1,1.421),sash(x,2,1.315));
        spearScreen(k,offset(rear,x),1.419);
        surround(k,rear,x,6.89,9.124,1.351,false);
        surround(k,rear,x,11.08,14.013,1.421,true);
        surround(k,rear,x,16.96,19.297,1.315,true);
        ionic(k,rear,sign*2.663,10.281,14.742,.249,false);
        ionic(k,rear,sign*2.73,16.998,19.751,.209,false);
        grille(k,rear,x,11.074,1.553,false);
        for(const y of [10.237,16.972]) {
          box(rear,sign*2.684,y-.369,.158,.948,.812,.402,m.wall);
          box(rear,sign*2.684,y+.011,.216,1.032,.139,.542,m.trim);
        }
      }
      plinth(k,rear,pavilion);
      box(rear,0,6.264,.082,4.674,.917,.224,m.wall);
      box(rear,0,6.763,.157,4.711,.173,.376,m.trim);
      box(rear,0,9.417,.147,4.807,.175,.369,m.trim);
      box(rear,0,9.562,.169,4.834,.136,.435,m.aged);
      pediment(k,rear,0,9.671,3.337,.797,true);
      rustication(k,rear,pavilion+.087);
    }
    wall(k,rear,pavilion-.044,openings);
    for(const j of [-1,1]) {
      const x=s*(depth/2+j*(middle-.16));
      g.beam(f(x,.23,.163),f(x,20.437,.163),.087,m.zinc,.087,true);
      for (let i=0;i<6;i++) box(f,x,1.187+i*3.181,.105,.216,.087,.21,m.zinc);
    }
  }
  for(const j of [-1,0,1]) {
    const face=offset(west,j*k.wing,j?0:recess);
    const bays:Bay[]=[];
    const n=j?1:2;
    for(let i=-n;i<=n;i++) {
      const x=i*(j?2.29:2.611);
      bays.push(hall(x,1.372));
      box(face,x,1.143,.066,1.619,.169,.271,m.aged);
      for(let l=0;l<3;l++) {
        bays.push(sash(x,l,1.262));
        box(face,x,levels[l][0]-.068,.062,1.575,.138,.214,m.trim);
        box(face,x,levels[l][1]+.064,.063,1.538,.12,.162,m.wall);
      }
    }
    wall(k,face,j?pavilion:2*centreHalf,bays);
    plinth(k,face,j?pavilion:2*centreHalf);
    box(face,0,16.776,.114,(j?pavilion:2*centreHalf)-.019,.138,.29,m.aged);
  }
  for(const s of signs) {
    const drain=offset(west,s*6.532,recess);
    g.beam(drain(0,.239,.18),drain(0,20.437,.18),.109,m.zinc,.109,true);
    for(let j=0;j<8;j++) box(drain,0,1.244+j*2.577,.097,.201,.094,.219,m.zinc);
  }
}

export function greatNorthern(lots: Lot, material: MaterialFactory, font: Font) {
  const k = telegraphKit(lots,material);
  const {east,half,depth,m,group}=k;
  // Leave the other five faces of the dark backing intact. Only the lower
  // centre of the river-facing sheet opens behind the banking hall windows.
  const width = 2*half-2.121;
  const backing = new THREE.BoxGeometry(width,20.625,depth-2.121);
  backing.setIndex(Array.from(backing.index!.array).filter(i => backing.attributes.normal.getZ(i)<.5));
  onFace(k.g,east,backing.translate(0,9.912,-depth/2),m.shade);
  const side = width/2-6.72;
  for (const s of signs) k.plane(east,s*(6.72+side/2),9.912,-1.0605,side,20.625,m.shade);
  k.plane(east,0,(5.32+20.2245)/2,-1.0605,13.44,20.2245-5.32,m.shade);
  k.plane(east,0,(.24-.4005)/2,-1.0605,13.44,.24+.4005,m.shade);
  entablatures(k);
  riverfront(k);
  sideWalls(k);
  bankEntry(k,font);
  hedges(k);
  telegraphRoof(k);
  const building=group();
  // Let the shared pool pick out the paired orders, metallic name band and
  // cool backlight at the warrant. The distant wash remains on the stone.
  building.userData.facadeLighting={
    width:2*half,height:terrace,centre:east(0,9.427),
    lamps:signs.flatMap(s=>[
      {position:east(s*10.64,5.978,5.275),target:east(s*10.824,12.265,.245),
        color:[1,.607,.277],intensity:64,distance:15.016,angle:.859,penumbra:.891},
      {position:east(s*4.631,3.016,4.871),target:east(s*4.3,5.151,.217),
        color:[1,.771,.506],intensity:13.75,distance:8.519,angle:.81,penumbra:.912},
      {position:east(s*1.205,6.621,1.064),target:east(s*.151,8.177,.073),
        color:[.344,.724,1],intensity:7.161,distance:5.137,angle:.876,penumbra:.823},
    ]),
  };
  return building;
}
