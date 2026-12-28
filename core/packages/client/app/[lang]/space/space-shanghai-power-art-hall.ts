import * as THREE from 'three';
import { localFace, onFace, panel, ribbon, type Face, type Point } from './space-shanghai-block';
import { guard, GROUND, LEVELS, PLANT_LEVELS, print, type Museum } from './space-shanghai-power-art-kit';

// Transverse trusses over the 22 m turbine hall. The end gallery at the
// west has a lower ceiling. Steel trusses continue over the upper room.
function hallFrame(k:Museum) {
  const {g,mat,half,depth,pitch} = k;
  for (let i=0;i<=17;i++) {
    const x=(i-8.5)*pitch*.994;
    const girder=(y:number,w:number,h:number,m=mat.frame) => g.box([w,h,24.28],[x,y,22.32],m);
    for (const z of [10.014,depth-.545]) {
      g.box([.694,23.712-GROUND,.722],[x,(23.712+GROUND)/2,z],mat.column);
    }
    for (const y of [20.704,23.163]) girder(y,.356,.202);
    for (let j=0;j<10;j++) {
      const s=10.253+j*2.414, odd=j%2;
      g.beam([x,odd?23.189:20.705,s],[x,odd?20.705:23.189,s+2.414],.155,mat.frame);
      if (j%2===0) g.box([.126,2.46,.159],[x,21.934,s],mat.frame);
    }
    girder(20.394,.136,.18,mat.silver);
    for (let j=0;j<8;j++) g.box([.239,.123,1.571],[x,20.256,11.935+j*2.971],mat.lamp);
  }
  for (const x of [-7.61,0,7.61]) for (const s of [-1,1]) {
    const bottom=[x+s*3.72,GROUND+.06,depth-.652] as const;
    g.beam([...bottom],[x,5.183,depth-.652],.327,mat.column);
  }
  for (const z of [11.357,depth-1.32]) {
    g.box([half*1.99,.566,.584],[0,17.357,z],mat.column);
    g.box([half*1.985,.243,.35],[0,17.778,z],mat.frame);
    g.box([half*1.983,.117,.159],[0,17.956,z],mat.silver);
  }
  for(let j=0;j<17;j++) g.box([2*half-.561,.311,.178],[0,23.399,10.621+1.417*j],mat.frame);
  for (const z of [13.71,14.82,29.54]) {
    g.beam([-half+.28,22.047,z],[half-.28,22.047,z],.928,mat.screen,.928,true);
    for (let i=-7;i<=7;i+=2) g.box([.125,1.055,1.063],[i*pitch,22.046,z],mat.edge);
  }

  // The inlet and return grilles are recessed in the white gallery fascia.
  for (const y of [LEVELS[1],LEVELS[2]]) {
    const sections=y===LEVELS[1]?[[-12.98,42.93]]:[[-63.4,2.65],[14.17,42.59]];
    for (const [a,b] of sections) {
      const w=b-a, x=(a+b)/2;
      g.box([w,2.36,.275],[x,y-.148,10.405],mat.enamel);
      if (y===LEVELS[1]) {
        for (let u=a+1.12;u<b-.7;u+=1.74) g.box([1.188,.158,.038],[u,y-.341,10.559],mat.dark);
      }
      for (let u=a+1;u<b;u+=3.5) g.box([.386,.07,.213],[u,y-1.336,10.397],mat.lamp);
    }
  }
  g.box([64.67,.974,.377],[10.812,6.453,9.818],mat.frame);
  for (let j=0;j<8;j++) {
    const x=(j-2.5)*pitch;
    if (j===2 || j===5) continue;
    for(const s of [-1,1]) {
      g.beam([x,6.018,9.818],[x+s*3.41,.248,9.818],.32,mat.frame);
      g.box([.542,.106,.535],[x+s*3.41,GROUND+.05,9.818],mat.frame);
    }
  }
}

function crane(k:Museum) {
  const { g, mat } = k;
  for (const x of [29.18,31.55]) {
    g.box([.562,1.23,22.327],[x,18.322,22.137],mat.orange);
    for(const y of [17.739,18.934]) g.box([.888,.139,22.411],[x,y,22.138],mat.orange);
    for(let i=0;i<12;i++) g.box([.664,1.124,.082],[x,18.326,11.428+1.945*i],mat.rust);
    g.box([.112,.083,22.23],[x,19.027,22.14],mat.frame);
  }
  for (const z of [11.35,33.423]) g.box([3.239,.87,.773],[30.377,18.49,z],mat.orange);
  const trolley=28.38;
  g.box([3.2,.337,3.836],[30.335,19.227,trolley],mat.rust);
  for (const x of [29.42,31.38]) g.beam([x,19.621,trolley-1.15],[x,19.621,trolley+1.066],.64,mat.orange,.64,true);
  guard(k,[28.712,19.395,trolley-1.772],[28.712,19.395,trolley+1.805],mat.orange);
  for (const z of [trolley-.405,trolley+.405]) {
    for (const s of [-1,1])
      g.beam([30.368+.492*s,19.103,z],[30.368+.143*s,14.846,z],.043,mat.dark);
  }
  g.box([.469,.714,1.052],[30.368,14.74,trolley],mat.rust);
  const hook = new THREE.TorusGeometry(.324,.088,8,20,1.633*Math.PI).rotateZ(1.84).rotateY(Math.PI/2);
  g.add(hook,mat.dark,[30.368,14.096,trolley]);
  // Glazed operator cab at one end of the travelling bridge.
  g.box([1.91,.443,1.69],[28.341,16.293,12.748],mat.orange);
  g.box([1.948,.184,1.733],[28.341,17.728,12.748],mat.orange);
  for(const x of [27.5,29.192]) for (const z of [11.978,13.512])
    g.box([.104,1.317,.115],[x,17.039,z],mat.orange);
  g.box([1.647,1.102,1.492],[28.349,17.064,12.747],mat.clear);
}

// A still architectural diagram on the projection wall. It uses the plant
// coordinates for the three roofs and the folded entrance.
function projection(k:Museum, f:Face) {
  const { g, mat, half, depth }=k;
  const project=(x:number,y:number,z:number)=>new THREE.Vector2(.055*x-.029*z,7.334+.056*y-.009*x-.025*z);
  const paint=(layer:number,m:THREE.Material,...pts:THREE.Vector2[])=>{
    const image=new THREE.ShapeGeometry(new THREE.Shape(pts));
    onFace(g,f,image.translate(0,0,3.777+.011*layer),m);
  };
  panel(g,f,[11.78,7.918,.013],[0,8.468,3.753],mat.lamp);
  const [cx,cz]=k.shaft;
  paint(0,mat.rust,project(cx-7,25,cz),project(cx+7,25,cz),project(cx+4,58,cz),project(cx-4,58,cz));
  const tiers=[[-depth,-7.82,49.26],[-7.82,10.24,34.59],[10.24,depth,25.59]];
  for(const [j,[back,front,h]] of tiers.entries()) {
    const at=(x:number,y:number)=>project(x,y,front);
    paint(j+1,mat.blue,project(half,0,back),project(half,h,back),at(half,h),at(half,0));
    paint(j+1,mat.fabric,project(-half,h,back),project(half,h,back),at(half,h),at(-half,h));
    paint(j+1,mat.edge,at(-half,0),at(half,0),at(half,h),at(-half,h));
    paint(j+2,mat.plaster,at(-half+2,h-6),at(half-2,h-6),at(half-2,h-4),at(-half+2,h-4));
  }
  const at=(x:number,y:number)=>project(x,y,depth);
  paint(5,mat.fabric,at(-18,8),at(-18,11),at(-2,11),at(18,4),at(half,4),at(half,0),at(6,0));
  paint(6,mat.orange,at(31,6),at(43,6),at(43,19),at(31,19));
}

function reception(k:Museum) {
  const { g, mat } = k;
  const f=localFace(42.818,21.87,Math.PI/2);
  panel(g,f,[16.48,16.874,3.754],[0,11.651,1.86],mat.plaster);
  for (const side of [-1,1]) panel(g,f,[1.51,3.026,3.717],[side*7.483,1.719,1.875],mat.plaster);
  panel(g,f,[13.442,2.797,.072],[0,1.799,.246],mat.edge);
  panel(g,f,[13.569,.062,3.875],[0,3.211,1.852],mat.enamel);
  panel(g,f,[13.425,.074,.187],[0,3.152,3.625],mat.lamp);
  projection(k,f);
  for(const h of [16.225,16.532]) panel(g,f,[11.624,.061,.067],[0,h,4.163],mat.frame);
  for(let i=-8;i<=8;i++) {
    const u=i*.71;
    panel(g,f,[.053,.276,.05],[u,16.384,4.16],mat.frame);
    if(i%4===0) {
      panel(g,f,[.047,.057,.444],[u,16.522,3.958],mat.frame);
      panel(g,f,[.265,.107,.267],[u,16.162,4.153],mat.lamp);
    }
  }
  panel(g,f,[13.971,.968,1.424],[0,.698,2.585],mat.enamel);
  panel(g,f,[13.994,.12,1.589],[0,1.218,2.578],mat.timber);
  panel(g,f,[13.964,.101,.065],[0,.294,3.323],mat.dark);
  for (let i=-2;i<=2;i++) {
    const u=i*2.437;
    panel(g,f,[.109,.379,.139],[u,1.442,2.47],mat.silver);
    panel(g,f,[.649,.395,.066],[u,1.669,2.502],mat.dark);
    panel(g,f,[.547,.065,.043],[u,1.664,2.557],mat.edge);
    panel(g,f,[1.469,.604,.078],[u,2.553,.378],mat.lamp);
    panel(g,f,[1.133,.042,.013],[u,2.574,.421],mat.blue);
    panel(g,f,[.743,.029,.015],[u-.192,2.414,.423],mat.edge);
  }
  print(k,f,'INFORMATION',[0,3.678,3.756],3.372,.247);
  for (const z of [15.212,28.501]) {
    for (let i=0;i<4;i++) {
      g.add(new THREE.CylinderGeometry(.159,.207,.055,10),mat.frame,[38.554-i*1.695,.238,z]);
      g.box([.064,.95,.067],[38.554-i*1.695,.721,z],mat.silver);
      if (i) g.box([1.686,.088,.02],[39.402-i*1.695,1.094,z],mat.dark);
    }
  }
}

// The machine hall and travelling crane date to the power plant. No
// biennale collection is embedded here. Machinery dimensions are estimates.
function generator(k:Museum) {
  const { g, mat }=k, x=-30.14, z=23.87;
  g.box([14.116,.609,5.032],[x,.513,z],mat.column);
  g.box([13.753,.334,3.932],[x,.981,z],mat.frame);
  const housing=(u:number,w:number,a:number,b:number,m:THREE.Material) => {
    g.add(new THREE.CylinderGeometry(a,b,w,24).rotateZ(-Math.PI/2),m,[x+u,2.465,z]);
  };
  housing(0,13.067,.414,.414,mat.silver);
  for (const [u,w,a,b] of [[-4.73,2.515,1.148,.816],[-1.85,3.109,1.575,1.23],[1.311,2.872,1.374,1.374],[4.26,2.158,1.048,1.168]])
    housing(u,w,a,b,mat.edge);
  for(const [u,r] of [[-5.89,.94],[-3.389,1.244],[-.24,1.617],[.013,1.46],[2.769,1.435],[3.139,1.26],[5.34,1.113]]) {
    housing(u,.145,r,r,mat.screen);
    for (let j=0;j<10;j++) {
      const theta=j*Math.PI/5;
      g.box([.216,.097,.096],[x+u,2.465+Math.sin(theta)*(r-.109),z+Math.cos(theta)*(r-.109)],mat.silver);
    }
  }
  for (const side of [-1,1]) {
    for(const u of [-4.342,-1.612,2.21,4.511]) g.box([.844,.982,.716],[x+u,1.589,z+side*1.132],mat.frame);
    const pipeZ=z+side*1.68;
    g.beam([x-5.962,1.673,pipeZ],[x+5.657,1.673,pipeZ],.236,mat.rust,.236,true);
    for (const u of [-5.916,5.597]) g.beam([x+u,.849,pipeZ],[x+u,1.728,pipeZ],.231,mat.rust,.231,true);
    guard(k,[x-7.486,GROUND,z+side*2.91],[x+7.486,GROUND,z+side*2.91],mat.frame,mat.clear);
  }
  g.box([1.183,1.161,1.172],[x+1.084,4.026,z],mat.frame);
  g.box([1.564,.086,1.516],[x+1.084,4.628,z],mat.silver);
  g.box([.997,.303,.834],[x+1.084,4.819,z],mat.louvre);
}

// The third-floor public library opened in 2025. Reconstruct a window
// reading bay and adjacent stacks from the interior photographs. These
// book spines are anonymous bands, without reproducing any book artwork.
function readingRoom(k:Museum) {
  const { g,mat,slab }=k;
  const y=LEVELS[2]+.045;
  slab(43.091,64.37,10.311,34.429,y,mat.maple,.066);
  g.box([.242,4.172,24.151],[43.175,y+2.043,22.381],mat.plaster);
  g.box([21.251,.143,24.182],[53.796,y+3.927,22.384],mat.plaster);
  g.box([21.16,3.861,.176],[53.827,y+1.922,34.302],mat.plaster);
  // White returns to the existing east windows. Keep their daylight
  // openings aligned with the pier rhythm on the outside.
  g.box([.242,.929,24.147],[64.266,y+.454,22.354],mat.plaster);
  g.box([.241,.417,24.143],[64.266,y+3.714,22.354],mat.plaster);
  for(let i=0;i<7;i++) {
    const z=11.432+i*3.454;
    g.box([.235,2.592,1.598],[64.269,17.47,z+1.727],mat.plaster);
    g.box([.389,.085,1.882],[64.197,16.148,z],mat.enamel);
    for(const x of [60.271,63.922])
      g.add(new THREE.CylinderGeometry(.093,.093,3.862,8,1,true),mat.enamel,[x,y+1.931,z+1.727]);
    g.box([15.128,.057,.164],[51.404,y+3.831,z+.119],mat.lamp);
    for(const x of [60.877,63.196])
      g.add(new THREE.CircleGeometry(.084,9).rotateX(Math.PI/2),mat.lamp,[x,y+3.848,z+.063]);
  }
  const inks=[mat.fabric,mat.frame,mat.enamel,mat.blue,mat.screen,mat.plaster,mat.rust,mat.maple,mat.dark];
  for(const x of [45.94,50.424,54.908,59.392]) {
    const offset=13.28, length=18.016, h=.375;
    g.box([x>59?.537:.062,3.859,length],[x,y+1.919,offset+length/2],mat.plaster);
    for(let j=0;j<=10;j++)
      g.box([.743,.033,length],[x,y+.074+j*h,offset+length/2],mat.maple);
    for(let bay=0;bay<=13;bay++) {
      const z=offset+length*bay/13;
      g.box([.729,3.863,.034],[x,y+1.921,z],mat.plaster);
      if(bay===13||x<59) continue;
      for(let row=0;row<10;row++) {
        const seed=bay*17+row*7;
        const base=y+.089+row*h;
        let pos=z+.034;
        for(let book=0;book<9+seed%4;book++) {
          const id=(seed+3)^((book+1)*19);
          const w=.067+.012*((id*5+row)%7), top=base+.224+.019*(id%7);
          if(pos+w>z+1.35) break;
          const u=x+.288-.004*(id%3);
          ribbon(g,[[u,base,pos],[u,base,pos+w]],[[u,top,pos],[u,top,pos+w]],inks[id%inks.length]);
          pos+=w+.005;
        }
      }
    }
  }
  for(const z of [16.112,22.979,29.198]) {
    const x=62.088;
    g.add(new THREE.CylinderGeometry(.819,.819,.059,20),mat.enamel,[x,y+.736,z]);
    for(let j=0;j<4;j++) {
      const f=localFace(x,z,j*Math.PI/2);
      panel(g,f,[.058,.711,.064],[0,y+.355,.531],mat.silver);
      if(j===1) continue; // Leave the aisle beside the shelves clear.
      panel(g,f,[.454,.059,.418],[0,y+.439,.998],mat.maple);
      panel(g,f,[.478,.122,.048],[0,y+.807,1.186],mat.maple);
      for(const s of [-1,1]) {
        panel(g,f,[.04,.439,.044],[s*.196,y+.219,.832],mat.timber);
        panel(g,f,[.04,.816,.047],[s*.196,y+.406,1.169],mat.timber);
        panel(g,f,[.041,.036,.314],[s*.196,y+.174,1],mat.timber);
      }
    }
  }
}

export function powerArtHall(k:Museum) {
  const {g, mat, half, depth, pitch, slab} = k;
  const [,first,second,roof] = LEVELS;
  slab(-half,half,-depth,depth,GROUND,mat.floor,.368);
  // North atrium. Leave a continuous clear perimeter inside the stack
  // portals, with a floor-to-floor view through the string of landings.
  for (const y of PLANT_LEVELS.slice(1)) {
    const upper=y>roof;
    slab(-half+.218,half-.218,-depth+.128,-29.486,y,mat.floor);
    for (const [a,b] of [[-half+.218,-12.983],[12.983,half-.218]]) slab(a,b,-29.486,-8,y,mat.floor);
    if (y===roof) {
      slab(-half+.218,half-.218,-8,-.186,y,mat.floor);
      slab(-half+.218,17.062,-.186,4.378,y,mat.floor);
      slab(32.99,half-.218,-.186,4.378,y,mat.floor);
      slab(-half+.218,half-.218,4.378,10.24,y,mat.floor);
    } else if (y<roof) slab(-half+.218,half-.218,-8,10.24,y,mat.floor);
    if (upper) continue;
    guard(k,[-12.996,y,-29.544],[12.996,y,-29.544]);
    guard(k,[-12.996,y,-7.952],[12.996,y,-7.952]);
    for(const x of [-13.03,13.03]) guard(k,[x,y,-29.45],[x,y,-8.014]);
  }
  slab(42.96,half-.218,10.24,depth-.283,second,mat.floor);
  for(let i=0;i<17;i++) {
    const x=(i-8)*pitch;
    for (const z of [-28.752,-8.565]) {
      if (Math.abs(x)<12.98) continue;
      g.box([.572,46.764,.693],[x,23.589,z],mat.column);
    }
    for (const y of [first,second,roof]) {
      g.box([5.677,.093,.168],[x,y-.526,7.302],mat.lamp);
      if(Math.abs(x)>13.2) g.box([.204,.178,15.82],[x,y-.525,-18.92],mat.lamp);
    }
  }
  for (const x of [-13.429,13.429]) {
    for (const z of [-28.652,-8.637]) g.box([.728,46.926,.758],[x,23.544,z],mat.column);
    for (let j=0;j<4;j++) {
      const y=LEVELS[j]+.216, peak=PLANT_LEVELS[j+1]-.367;
      g.beam([x,y,-28.581],[x,peak,-18.577],.271,mat.frame);
      g.beam([x,peak,-18.577],[x,y,-8.782],.271,mat.frame);
      g.box([.413,.157,1.022],[x,peak,-18.577],mat.frame);
    }
  }
  // Infill small service rooms within the deep central spine. Doorways
  // stay on the circulation axis and the last upper flight stays clear.
  for (const [a,b] of [[-64.26,-25.92],[-21.74,-3.84],[3.76,9.38],[36.783,46.52]]) {
    g.box([b-a,22.916,.38],[(a+b)/2,11.665,-4.348],mat.plaster);
    for (const y of [3.98,11.98,18.98]) g.box([b-a-.093,.737,.078],[(a+b)/2,y,-4.127],mat.louvre);
  }
  for (const [a,b] of [[-62.8,-27.39],[-24.57,-18.284],[44.82,61.384]]) {
    g.box([b-a,7.566,.272],[(a+b)/2,3.974,10.355],mat.plaster);
  }
  for (const [x,z] of [[-47.849,17.74],[-47.849,25.28],[-33.102,31.17],[13.851,12.965],[25.26,12.965]] as Point[]) {
    g.box([4.511,.157,.926],[x,.571,z],mat.timber);
    for(const s of [-1,1]) g.box([.146,.301,.811],[x+s*1.772,.36,z],mat.frame);
  }
  for(const x of [-59.6,-51.988,-44.376,-36.764,-29.151,-21.539])
    g.box([.214,.107,17.028],[x,first-.526,22.648],mat.lamp);
  hallFrame(k);
  crane(k);
  reception(k);
  generator(k);
  readingRoom(k);
}
