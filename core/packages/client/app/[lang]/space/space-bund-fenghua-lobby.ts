import * as THREE from 'three';
import { ribbon, type Face, type Plan } from './space-shanghai-block';
import {
  floor, horizontal, light, linkDepth, pair, rect, reverse, series, turn, upper, type House,
} from './space-bund-fenghua-kit';
import { engravedFrame, grating } from './space-bund-fenghua-detail';

export function sconce(h: House, f: Face, x: number, y: number, z: number) {
  const {box,pane,strip,m}=h;
  box(f,x,y,z+.081,.213,.937,.149,m.bronze);
  box(f,x,y,z+.14,.162,.846,.118,m.lamp);
  for (const s of pair) {
    pane(f,x+s*.084,y,z+.203,.025,.884,m.iron);
    strip(f,series(5).map(i=>[x+s*(i%2?-.075:.075),y-.428+i*.214]),z+.208,.019,m.iron);
  }
}

export function pendant(h: House, f: Face, x: number, y: number, z: number, drop: number) {
  const {post,g,m}=h;
  const top=y-drop;
  post(f,x,y-.079,z,.124,.088,m.bronze);
  post(f,x,top+.03,z,.017,drop-.065,m.iron,.017,6);
  post(f,x,top-.309,z,.113,.311,m.lamp,.428,6);
  post(f,x,top-.019,z,.453,.048,m.bronze,.453,6);
  post(f,x,top-.395,z,.051,.105,m.bronze,.146,6);
  for (const i of series(6)) {
    const a=i*Math.PI/3;
    const end=f(x+.439*Math.sin(a),top,z+.439*Math.cos(a));
    g.beam(f(x,top+Math.min(.295,drop-.063),z),end,.025,m.iron);
    g.beam(f(x+.109*Math.sin(a),top-.337,z+.109*Math.cos(a)),end,.019,m.iron);
  }
}

function consoleTable(h: House) {
  const {m,axis:f,post,box,g}=h;
  const z=-20.861;
  post(f,0,floor+.786,z,.519,.117,m.timber,.581,18);
  post(f,0,floor+.891,z,.566,.046,m.stone,.566,18);
  for (const s of pair) for (const t of pair)
    post(f,s*.268,floor,z+t*.234,.039,.791,m.timber,.058,6);
  box(f,0,floor+.185,z,.614,.088,.495,m.timber);
  const profile=[[.099,.924],[.134,.981],[.19,1.317],[.157,1.389],[.129,1.416],[.202,1.548]];
  const vase=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),12);
  g.add(vase,m.bronze,f(0,floor,z));
  post(f,0,floor+1.536,z,.199,.024,m.brass,.214,12);
  // The flowers sit on the central table, leaving a generous passage
  // on either side of the old stair. No temporary event display in the nave.
  for (const i of series(33)) {
    const a=i*2.4, r=.288+.389*(i%7)/6;
    const x=r*Math.cos(a), v=z+r*Math.sin(a);
    const y=floor+2.628-.726*r+.157*Math.sin(i*3.11);
    const stem=f(0,floor+1.531,z), tip=f(x,y,v);
    const left=f(.53*x-.123*Math.sin(a),.51*y+.49*(floor+1.476),z+.56*r*Math.sin(a)+.119*Math.cos(a));
    const right=f(.54*x+.123*Math.sin(a),.583*y+.417*(floor+1.516),z+.57*r*Math.sin(a)-.119*Math.cos(a));
    g.beam(stem,tip,.012,m.green);
    ribbon(g,[stem,left],[right,tip],i%2?m.green:m.leaf);
    g.add(new THREE.IcosahedronGeometry(.074+.019*(i%4),0),[m.white,m.ochre,m.stone,m.cream,m.brick][i%5],tip);
  }
}

function stairs(h: House) {
  const {m,box,axis:f,beam}=h;
  const x=-2.151, w=1.817, d=7.09, run=.272, n=30, rise=(upper-floor)/n;
  const stair: Plan=[[d+n*run,upper-.484],[d+n*run,upper]];
  for (let i=n-1;i>=0;i--) stair.push([d+i*run,floor+(i+1)*rise],[d+i*run,floor+i*rise]);
  // Turn the stair profile along the long axis. The cut in the first
  // floor and the landing share its final riser and leave real headroom.
  const side=turn(f,1,x-w/2,0);
  h.skin(side,stair,w,m.marble);
  h.skin(side,stair,0,m.marble,[],true);
  h.jamb(side,stair,0,w,m.marble);
  for (const i of series(n)) {
    const z=-d-i*run, y=floor+(i+1)*rise;
    box(f,x,y-.034,z,w+.078,.055,.043,m.trim);
    box(f,x+w/2-.01,y+.446,z-.081,.052,.899,.052,m.iron);
    box(f,x+w/2-.013,y+.624,z-.079,.082,.087,.083,m.bronze);
  }
  for (const a of [0,.219,.94])
    beam(f,[x+w/2-.012,floor+rise+a,-d],[x+w/2-.012,upper+rise+a,-d-run*n],.068,a===.94?m.timber:m.iron);
  // A U-shaped landing wraps around the chandelier and balusters.
  box(f,1.837,upper-.174,-11.006,2.989,.348,8.49,m.marble);
  box(f,-3.069,upper-.175,-11.006,.21,.35,8.49,m.marble);
  box(f,-.449,upper-.175,-14.658,1.585,.35,1.184,m.marble);
  grating(h,f,-.452,upper,-14.137,1.609);
  grating(h,turn(f,-1,.395,-10.406),0,upper,0,7.211,false);
  grating(h,reverse(f,-6.864),1.341,upper,0,3.45,false);
}

export function hall(h: House) {
  const {m,box,pane,skin,axis:f,east,start,half}=h;
  const end=start+linkDepth;
  const c=new THREE.Vector3(...east(1,0)).dot(new THREE.Vector3(...f(1,0)));
  const s=Math.sqrt(1-c*c), wall=3.235;
  // Meet the flat Bund portal with a splayed floor and ceiling. The two
  // jambs end at different distances along the axis of the former warehouses.
  const offset=(x: number)=>(1.272+x*s)/c;
  const carpet: Plan=[[-wall,offset(-wall)],[wall,offset(wall)],[wall,end],[-wall,end]];
  skin(horizontal(f),carpet,floor,m.marble);
  const inside=reverse(east,-1.268);
  const outline=rect(-1.272*s/c,wall*2/c,.537,5.974);
  skin(inside,outline,0,m.cream,[light(0,1.454,.598,3.796,1.454,28)]);
  const front: Plan=[...carpet.slice(0,2),[wall,6.761],[-wall,6.761]];
  skin(horizontal(f),front,upper-.349,m.white,[],true);
  skin(horizontal(f),rect(0,wall*2,3.875,6.761),upper,m.marble);
  box(f,0,upper-.177,-(end+15.246)/2,6.489,.354,end-15.246,m.marble);
  box(f,0,10.981,-(end+3.691)/2,6.579,.348,end-3.691,m.white);
  box(f,0,8.527,-3.875,6.485,4.602,.162,m.cream);
  // The stairwell occupies the south half. The east gallery floor remains
  // uninterrupted on the right, between the Bund entrance and atrium.
  stairs(h);
  for (const side of pair) {
    const wallFace=turn(f,-side,side*wall,0), at=(depth: number)=>-side*depth;
    const length=end-offset(side*wall), centre=at(end-length/2);
    const highLength=end-3.875, highCentre=at(end-highLength/2);
    pane(wallFace,centre,3.201,0,length,5.412,m.marble);
    pane(wallFace,highCentre,8.517,0,highLength,5.275,m.marble);
    for (const [y,d,b,mat] of [
      [.764,.158,.192,m.trim],[1.678,.132,.124,m.cream],[1.782,.18,.063,m.white],
      [5.313,.14,.133,m.cream],[5.463,.196,.134,m.white],[5.604,.288,.145,m.trim],
      [6.341,.129,.21,m.cream],[7.208,.144,.112,m.trim],[10.449,.303,.214,m.cream],
    ] as const) {
      const high = y>upper;
      box(wallFace,high?highCentre:centre,y,d*.392,high?highLength:length,b,d,mat);
    }
    for (const cut of [2.594,6.321,10.304,14.371,18.223,22.181,26.173,28.99]) {
      const u=at(cut);
      box(wallFace,u,3.401,.093,.474,4.783,.237,m.cream);
      for (const j of [-1,0,1]) pane(wallFace,u+j*.106,3.422,.214,.03,4.214,m.trim);
      box(wallFace,u,1.17,.142,.554,.923,.271,m.marble);
      box(wallFace,u,5.211,.161,.685,.153,.318,m.trim);
      box(wallFace,u,5.013,.13,.604,.208,.236,m.white);
      if (side===1 || cut<6.4 || cut>14.8) sconce(h,wallFace,u,3.245,.245);
      if (cut<26.4) {
        for (const gap of [.965,2.698]) {
          if (!(side===-1 && cut>6 && cut<14.6)) {
            engravedFrame(h,wallFace,at(cut+gap),1.916,4.986,.011,1.188,m.cream);
            engravedFrame(h,wallFace,at(cut+gap),.878,1.53,.009,1.192,m.cream);
          }
          if (cut+gap>4.5) engravedFrame(h,wallFace,at(cut+gap),7.388,10.104,.012,1.189,m.cream);
        }
      }
    }
  }
  for (const depth of [4.416,17.217,21.131,25.124]) {
    for (const s of pair) {
      box(f,2.056*s,5.782,-depth,.142,.184,3.491,m.cream);
      box(f,1.911*s,5.86,-depth,.116,.074,3.484,m.lamp);
      box(f,0,5.779,-depth+1.691*s,4.205,.181,.122,m.white);
      box(f,2.536*s,5.845,-depth,.204,.043,.191,m.lamp);
    }
    if (depth<5 || depth===21.131) pendant(h,f,0,5.86,-depth,.982);
  }
  for (const z of [-7.163,-10.452,-13.851]) {
    box(f,0,10.627,z,6.446,.262,.248,m.white);
    for (const s of pair) box(f,s*2.6,10.483,z,.23,.067,.237,m.lamp);
  }
  pendant(h,f,-.473,10.499,-10.452,2.983);
  consoleTable(h);
  // A continuous wall hides the unmodelled service rooms at the far end of
  // the lobby. The five-metre opening between the returns stays clear.
  for (const s of pair) {
    box(f,s*2.719,3.26,-end,.984,5.243,.133,m.cream);
    box(f,s*2.735,8.535,-end,.956,4.634,.186,m.marble);
  }
  box(f,0,5.542,-end,4.65,.671,.269,m.cream);
  grating(h,f,0,upper,-end+.116,4.58);
  // The upper street windows have a back wall, floor, and two returns.
  for (const s of pair) box(east,s*(half-1.114),13.24,-1.349,.169,13.73,2.21,m.shade);
  box(east,0,19.993,-1.319,2*half-2.17,.127,2.158,m.stone);
}
