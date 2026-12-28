import * as THREE from 'three';
import { localFace, panel, planPoint, wall, type Face } from './space-shanghai-block';
import { ESCAPE_DOOR, GROUND, LEVELS, PLANT_LEVELS, glazing, guard, type Museum } from './space-shanghai-power-art-kit';
import { seam } from './space-shanghai-power-art-entry';

const BOILER = -7.82, STACK_ROOM = 34.588, RIDGE = 49.26;

function highGlass(k:Museum,f:Face,l:number,r:number,base:number,top:number) {
  const { g,mat }=k;
  const n=Math.round((r-l)/1.901), rows=Math.round((top-base)/2.662);
  wall(g,[planPoint(f,r),planPoint(f,l)],base,top,mat.high,undefined,false);
  for (let j=0;j<=n;j++) panel(g,f,[.117,top-base,.141],[l+(r-l)*j/n,(base+top)/2,0],mat.frame);
  for (let j=0;j<=rows;j++) panel(g,f,[r-l,.124,.156],[(l+r)/2,base+j*(top-base)/rows,0],mat.edge);
}

function endWalls(k:Museum) {
  const { g,mat,half,depth }=k;
  for (const side of [-1,1]) {
    const f=localFace(half*side,0,-side*Math.PI/2);
    const face=(z0:number,z1:number,y0:number,y1:number,m=mat.screen) =>
      panel(g,f,[z1-z0,y1-y0,.314],[-side*(z0+z1)/2,(y0+y1)/2,-.157],m);
    const clear=(z0:number,z1:number,y0:number,y1:number,n:number) =>
      glazing(k,f,side>0?-z1:z0,side>0?-z0:z1,y0,y1,n,1,mat.frame,-.159);
    if (side===1) {
      clear(-depth+.356,depth-.31,GROUND,4.097,32);
      for (let i=0;i<8;i++) panel(g,f,[.462,4.057,.552],[-28.997+i*8.331,2.127,-.327],mat.column);
    } else {
      face(-depth+.321,depth-.348,0,4.097);
      for (const z of [-19.37,-11.85,-4.41,3.37,10.828]) {
        panel(g,f,[3.421,3.926,.052],[z,2.049,.037],mat.louvre);
        panel(g,f,[3.762,.116,.437],[z,4.066,.186],mat.edge);
      }
    }
    face(-depth+.321,depth-.348,4.098,10.773);
    if(side===1) highGlass(k,f,-BOILER,depth-.321,10.773,47.542);
    else {
      face(-depth+.321,BOILER,10.773,34.526);
      highGlass(k,f,-depth+.321,BOILER,34.526,44.773);
      face(-depth+.321,BOILER,44.773,47.542);
    }
    face(-depth+.321,BOILER,47.542,RIDGE);
    face(BOILER,depth-.348,10.773,16.174);
    let prev=BOILER;
    for (let j=0;j<12;j++) {
      const z=BOILER+1.982+3.454*j;
      face(prev,z-.927,16.174,18.766);
      clear(z-.927,z+.927,16.174,18.766,1);
      panel(g,f,[2.134,.145,.523],[-side*z,16.135,-.113],mat.frame);
      panel(g,f,[1.919,.064,.161],[-side*z,17.406,-.147],mat.silver);
      prev=z+.927;
    }
    face(prev,depth-.348,16.174,18.766);
    face(BOILER,depth-.348,18.766,25.592);
    face(BOILER,10.235,25.592,STACK_ROOM);
    const last=side>0?10.772:34.511;
    for (let z=-depth+.51;z<depth-.37;z+=.383) {
      const x=-side*z;
      if (z<BOILER) seam(k,f,x,4.101,last);
      else {
        seam(k,f,x,4.101,16.171);
        seam(k,f,x,18.77,z<10.2?STACK_ROOM:25.511);
      }
    }
  }
}

function northElevation(k:Museum) {
  const { g,mat,half,depth,pitch,portals }=k;
  const f=localFace(0,-depth,Math.PI);
  const bays=[...PLANT_LEVELS,GROUND+43.09,47.478];
  for(let i=0;i<bays.length-1;i++) {
    const y=bays[i],top=bays[i+1];
    const xmax=31.682;
    for(const s of [-1,1]) {
      const w=half-xmax,z=s*(half+xmax)/2;
      const wall=(low:number,high:number,m:THREE.Material) =>
        panel(g,f,[w,high-low,.313],[z,(low+high)/2,-.153],m);
      wall(y,top-1.942,mat.screen);
      glazing(k,f,z-w/2,z+w/2,top-1.942,top-.839,14,1,mat.frame,-.155);
      wall(top-.839,top,mat.screen);
    }
    if (i<portals.length) {
      const u=-portals[i];
      // Only the glass on either side is fixed. A 3.96 m opening faces
      // the corresponding bridge on each of the four public levels.
      const fixed=(a:number,b:number)=>glazing(k,f,a,b,y,top,Math.round((b-a)/2.04),3,mat.frame,-.146);
      for(const s of [-1,1]) {
        const a=s<0?-xmax:u+1.98, b=s<0?u-1.98:xmax;
        if (!i) { fixed(a,b); continue; }
        const x=s*ESCAPE_DOOR;
        fixed(a,x-.712);
        fixed(x+.712,b);
        glazing(k,f,x-.712,x+.712,y+2.513,top,1,1,mat.frame,-.146);
        for(const side of [-1,1])
          panel(g,f,[.101,top-y,.221],[x+side*.737,(y+top)/2,-.115],mat.frame);
        panel(g,f,[1.55,.17,.217],[x,y+2.513,-.12],mat.rust);
      }
      glazing(k,f,u-1.98,u+1.98,y+3.293,top,2,1,mat.frame,-.146);
      panel(g,f,[4.239,.182,.382],[u,y+3.286,-.086],mat.enamel);
      for(const s of [-1,1]) panel(g,f,[.151,top-y,.324],[u+s*2.04,(top+y)/2,-.118],mat.silver);
      panel(g,f,[3.81,.059,.164],[u,y+3.175,.088],mat.lamp);
    } else {
      glazing(k,f,-xmax,xmax,y,top,28,2,mat.frame,-.143);
      // The high service levels end at closed metal doors.
      if(i<PLANT_LEVELS.length) for(const side of [-1,1]) {
        const x=side*ESCAPE_DOOR;
        panel(g,f,[1.474,2.516,.174],[x,y+1.249,.038],mat.edge);
        panel(g,f,[1.129,.081,.112],[x,y+1.038,.158],mat.silver);
      }
    }
    panel(g,f,[2*xmax,.463,.371],[0,top-.323,-.102],mat.frame);
  }
  panel(g,f,[2*half,RIDGE-47.478,.329],[0,(RIDGE+47.478)/2,-.165],mat.screen);
  for(let j=0;j<18;j++) {
    const x=(j-8.5)*pitch*.994;
    panel(g,f,[.389,47.645,.521],[x,23.943,-.193],mat.frame);
    if (![0,4,12,16].includes(j)) continue;
    for(let h=0;h<6;h++) for(const s of [-1,1])
      g.beam(f(x+pitch*.5+s*3.671,h*7.701+.528,.107),f(x+pitch*.5-s*3.671,(h+1)*7.701+.457,.107),.221,mat.silver);
  }
}

function separators(k:Museum) {
  const { g,mat,pitch }=k;
  // Four surviving groups of pulverised fuel separators. A conical hopper,
  // inspection drum and folded pipe bends appear above the public terrace.
  for (const center of [-5.25,-1.75,1.75,5.25].map(t=>t*pitch)) {
    for (const s of [-1,1]) {
      const x=center+s*3.212, z=-1.83;
      g.add(new THREE.CylinderGeometry(2.198,.517,3.476,18),mat.edge,[x,36.764,z]);
      g.add(new THREE.CylinderGeometry(2.21,2.21,4.256,18),mat.screen,[x,40.625,z]);
      for(const h of [38.516,42.644]) g.add(new THREE.CylinderGeometry(2.339,2.339,.185,18),mat.silver,[x,h,z]);
      for(const side of [-1,1]) {
        const u=x+side*1.783, v=z+side*1.897;
        g.box([.277,4.41,.277],[u,36.71,v],mat.frame);
        g.beam([u,34.628,v],[x-side*1.39,38.391,v],.154,mat.silver);
      }
      for(const outer of [true,false]) {
        const a=center+s*(outer?5.608:1.069), b=x+s*(outer?.824:-.817);
        const t=outer?1.14:3.167;
        const spine=new THREE.CatmullRomCurve3([
          new THREE.Vector3(a,34.469,t), new THREE.Vector3(a,40.32,t),
          new THREE.Vector3(a-s*(outer?.94:-.41),44.047,t-.392),
          new THREE.Vector3(b,46.71,t-1.072), new THREE.Vector3(b,47.234,-2.479),
          new THREE.Vector3(b,47.105,BOILER-.142),
        ]);
        g.add(new THREE.TubeGeometry(spine,12,.741,8,false),mat.silver);
        for (const y of [35.092,39.312]) g.add(new THREE.CylinderGeometry(.829,.829,.202,10),mat.screen,[a,y,t]);
      }
      g.box([4.834,.197,5.741],[x,43.321,z],mat.frame);
      guard(k,[x-2.28,43.412,z+2.825],[x+2.28,43.412,z+2.825],mat.silver);
    }
  }
  g.beam([-49.16,34.808,5.172],[49.16,34.808,5.172],1.364,mat.silver,1.364,true);
  for (let j=-6;j<=6;j++) {
    const x=j*pitch;
    g.beam([x,31.778,4.712],[x,34.194,7.208],.201,mat.frame);
    g.box([.246,.367,3.772],[x,34.219,5.689],mat.frame);
  }
}

function terrace(k:Museum) {
  const {g, mat, slab, half, depth }=k;
  const y=LEVELS[3];
  slab(-half+.209,half-.209,10.24,depth-.278,y,mat.timber,.688);
  const f=localFace(0,10.244,0);
  glazing(k,f,-half+.293,32.025,y,y+4.222,46,2,mat.frame,-.273);
  glazing(k,f,36.42,half-.295,y,y+4.222,14,2,mat.frame,-.273);
  panel(g,f,[4.79,.165,.39],[34.226,y+4.122,-.212],mat.enamel);
  for (const x of [31.994,36.438]) panel(g,f,[.253,4.234,.361],[x,y+2.117,-.235],mat.frame);
  panel(g,f,[2*half-.112,2.455,.389],[0,29.632,-.205],mat.screen);
  glazing(k,f,-half+.319,half-.319,30.824,32.883,56,1,mat.frame,-.214);
  panel(g,f,[2*half-.106,1.669,.386],[0,33.723,-.211],mat.screen);
  for (let j=-7;j<=7;j++) {
    const x=j*7.61;
    const shade = new THREE.BoxGeometry(7.548,.149,2.298).rotateX(.324);
    g.add(shade,mat.blue,[x,28.561,11.583]);
    for (const s of [-1,1]) g.beam([x+s*3.68,27.102,10.217],[x+s*3.68,28.126,12.681],.116,mat.silver);
    g.box([6.884,.088,.091],[x,28.11,12.66],mat.lamp);
  }
  for(const [x,z] of [[-25,25],[-15,25],[-5,25],[5,25],[15,25],[25,25],[40,25]]) {
    g.box([4.953,.118,.997],[x,y+.441,z],mat.maple);
    for (const u of [-1.659,1.659]) g.box([.117,.401,.884],[x+u,y+.196,z],mat.frame);
  }
}

export function powerArtRoof(k:Museum) {
  const { g,mat,half,depth,pitch,slab }=k;
  endWalls(k);
  northElevation(k);
  terrace(k);
  slab(-half,half,BOILER,10.24,STACK_ROOM,mat.frame,.432);
  highGlass(k,localFace(0,BOILER,0),-half+.316,half-.316,STACK_ROOM,47.832);
  g.box([half*2-.01,1.433,.411],[0,48.548,BOILER-.177],mat.screen);
  // A shallow ridge and exposed triangular roof girders above the former
  // boiler room. Its roof is quite distinct from the low terrace in front.
  const center=(-depth+BOILER)/2, run=(depth+BOILER)/2;
  for(const s of [-1,1]) {
    const roof=new THREE.BoxGeometry(half*2-.434,.315,Math.hypot(run,1.317)).rotateX(-s*Math.atan2(1.317,run));
    g.add(roof,mat.screen,[0,48.287,center-s*run/2]);
  }
  for (let j=-8;j<=8;j++) {
    const x=pitch*j;
    g.box([.307,.258,26.86],[x,44.773,center],mat.frame);
    for (let i=0;i<8;i++) {
      const z=center-run+i*run*.25;
      const high=(v:number)=>48.911-Math.abs(v-center)*.098;
      const next=z+run*.25;
      g.beam([x,i%2?high(z):44.816,z],[x,i%2?44.816:high(next),next],.194,mat.frame);
    }
    g.box([.184,.128,20.693],[x,44.577,center],mat.lamp);
  }
  separators(k);
}
