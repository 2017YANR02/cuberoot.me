import { localFace, type Face } from './space-shanghai-block';
import { axis, fill, grid, guard, sheet, strip, upper, type Hall } from './space-shanghai-west-art-centre-kit';

// The mezzanine is confined to the 24 m bay. At its eastern end, alternate
// flights rise in opposite directions. Level turning landings have no rail
// across the travel line. Ramp geometry itself is the walking surface.
const run0=20, run1=50.6, turn0=16.2, turn1=54.4, rise=upper/3;
function parapet(p:Hall,at:Face,l:number,r:number,d:number) {
  fill(p.chalk,l,r,-.239,1.043,d-.063,d+.063,at);
  fill(p.rail,l+.004,r-.004,1.027,1.069,d-.081,d+.081,at);
  fill(p.honey,l+.116,r-.116,.076,.112,d-.067,d+.067,at);
}

function ramp(p:Hall) {
  for(let j=0;j<3;j++){
    const z=-9-j*3.75;
    const level=(x:number)=>{
      const f=(x-run0)/(run1-run0);
      return rise*(j+(j===1?f:1-f));
    };
    const slope:Face=(x,y,v=0)=>[x,level(x)+y,v];
    if(j===0){
      // The shallow first flight sits on a solid wedge all the way to its toe.
      const wedge:Face=(x,y,v=0)=>[x,y<0?-.071:level(x),v];
      fill(p.floor,run0,run1,-1,0,z-1.875,z+1.875,wedge);
    }else{
      fill(p.floor,run0,run1,-.267,0,z-1.875,z+1.875,slope);
      for(const x of [30.2,40.4]){
        const h=level(x);
        fill(p.frame,x-.156,x+.156,-.039,h-.258,z-.239,z+.239);
        fill(p.steel,x-.18,x+.18,h-.487,h-.213,z-1.802,z+1.802);
      }
    }
    for(const s of [-1,1]){
      const d=z+s*1.784;
      parapet(p,slope,run0,run1,d);
      const u=d-s*.139;
      p.rail.strut(slope(run0,.91,u),slope(run1,.91,u),.044,8);
      for(let i=0;i<=12;i++){
        const x=run0+i*(run1-run0)/12;
        p.steel.chain([slope(x,.912,u),slope(x,.831,u),slope(x,.831,d)],.028);
      }
    }
  }
  fill(p.frame,turn0,run0,-.044,rise,-14.625,-7.125);
  fill(p.floor,run1,turn1,rise*2-.267,rise*2,-18.375,-10.875);
  fill(p.floor,turn0,run0,upper-.271,upper,-18.375,-14.625);
  for(const v of [-11.185,-18.041]){
    fill(p.frame,53.958,54.253,-.014,rise*2-.237,v-.178,v+.178);
  }
  for(const d of [-7.216,-14.534])parapet(p,(x,y,z=0)=>[x,rise+y,z],turn0,run0,d);
  for(const d of [-10.966,-18.284])parapet(p,(x,y,z=0)=>[x,rise*2+y,z],run1,turn1,d);
  for(const d of [-14.716,-18.284])parapet(p,(x,y,z=0)=>[x,upper+y,z],turn0,run0,d);
  const first=localFace(turn0+.092,-10.875,Math.PI/2);
  const second=localFace(turn1-.092,-14.625,-Math.PI/2);
  parapet(p,(u,y,d=0)=>first(u,rise+y,d),-3.701,3.701,0);
  parapet(p,(u,y,d=0)=>second(u,rise*2+y,d),-3.703,3.703,0);
  // Short concrete partition under the lowest turn, where a visitor could
  // otherwise walk beneath less than a full storey of clearance.
  fill(p.wall,run0-.017,24.891,-.018,1.622,-14.594,-10.896);
  fill(p.frame,19.537,19.926,-.033,upper-.218,-18.173,-17.895);
  fill(p.frame,19.564,19.884,rise-.021,upper-.241,-14.996,-14.551);
  fill(p.steel,19.612,19.896,upper-.514,upper-.202,-18.183,-14.667);
  for(const [x,z,y] of [[18,-10.875,rise],[52.36,-14.625,rise*2],[18.04,-16.496,upper]]){
    fill(p.rail,x-.031,x+.031,y-.016,y+.006,z-1.306,z+1.306);
  }
}

function gallery(p:Hall) {
  fill(p.floor,-59.802,turn0,upper-.327,upper,-26.83,-3.241);
  fill(p.underside,-59.78,turn0-.039,upper-.385,upper-.311,-26.772,-3.219);
  fill(p.steel,-59.736,turn0-.01,upper-.416,upper-.146,-3.296,-3.162);
  fill(p.honey,-59.713,turn0-.021,upper-.199,upper-.165,-3.166,-3.143);
  // Keep an actual opening above the performance steps and the arrival
  // of the ramp. The balustrades are not used to mask solid gallery walls.
  guard(p,axis,-59.57,-47.925,upper,-3.387);
  guard(p,axis,-30.085,16.158,upper,-3.387);
  const east=localFace(16.079,0,-Math.PI/2);
  guard(p,east,3.301,14.718,upper);
  guard(p,east,18.26,26.577,upper);
  for(const z of [-23.061,-15,-7.014]){
    for(let j=0;j<12;j++){
      const x=-54+j*6;
      strip(p,axis,x,5.212,z,3.372);
    }
  }
  for(let i=0;i<=12;i++){
    const x=-57+6*i;
    fill(p.steel,x-.124,x+.124,4.943,5.362,-26.581,-3.347);
    for(const z of [-19,-11]){
      fill(p.frame,x-.189,x+.189,-.025,5.153,z-.211,z+.211);
      fill(p.shadow,x-.246,x+.246,4.8,4.986,z-.305,z+.305);
    }
  }
  for(const z of [-25.92,-19,-11,-4.01]){
    fill(p.chords,-59.779,16.112,5.088,5.345,z-.116,z+.116);
  }

  // Enclosed auxiliary strip under the mezzanine. The screened plant and
  // meeting-room fronts remain closed. No unverified private route inside.
  const back=localFace(-21.04,-18.881,0);
  for(const s of [-1,1])fill(p.wall,35.819*s-.118,35.819*s+.118,0,5.321,-7.933,.131,back);
  for(let i=0;i<12;i++){
    const x=-36+i*6;
    if(i<5){
      fill(p.shadow,x+.104,x+5.896,0,5.327,-.249,.061,back);
      sheet(p.mesh,back,x+.191,x+5.811,.242,4.803,.089);
      for(let j=0;j<7;j++)fill(p.steel,x+.161,x+5.84,.348+.688*j,.423+.688*j,.065,.147,back);
    }else{
      fill(p.chalk,x+.087,x+5.917,0,1.08,-.218,.134,back);
      fill(p.chalk,x+.092,x+5.909,3.321,5.342,-.195,.143,back);
      grid(p,back,x+.147,x+5.852,1.054,3.339,4,1,.011,true);
      for(let j=0;j<9;j++){
        const y=1.205+.237*j;
        fill(p.linen,x+.195,x+5.805,y,y+.171,-.121,-.075,back);
      }
    }
  }
}

const stairFront=12.65, depth=.349, landing=1.504;
const tread=upper/36, end=stairFront-depth*36-landing;
function steps(p:Hall) {
  // Central walking stair, two oak seating banks and a level half landing.
  // Each seating course spans two real treads, not a non-walkable incline.
  const a=-40.938,b=-37.062;
  for(let half=0;half<2;half++){
    const front=stairFront-half*(18*depth+landing);
    const rear=front-18*depth;
    for(let i=0;i<18;i++){
      const y=tread*(half*18+i+1),z=front-i*depth;
      fill(p.frame,a,b,-.047,y-.038,z-depth,z);
      fill(p.oak,a-.009,b+.009,y-.05,y,z-depth+.001,z+.017);
      fill(p.rail,a+.042,b-.042,y-.016,y+.004,z-.019,z+.012);
      if(i%2===0)for(const x of [a+.216,b-.216]){
        fill(p.honey,x-.106,x+.106,y-.115,y-.079,z-.013,z+.011);
      }
    }
    for(const [l,r] of [[-48,a],[b,-30]]){
      for(let j=0;j<9;j++){
        const z=front-j*depth*2, y=tread*(half*18+j*2+2);
        fill(p.walnut,l,r,-.054,y-.053,z-2*depth,z-.007);
        fill(p.shadow,l+.021,r-.021,y-.105,y-.044,z-.03,z+.007);
        for(let k=0;k<4;k++){
          const back=z-(k+1)*.1745;
          fill(p.oak,l+.013,r-.013,y-.064,y,back+.003,back+.173);
        }
        fill(p.walnut,l+.022,r-.022,y-.09,y-.026,z-.036,z+.021);
      }
    }
    for(const x of [-47.913,a-.079,b+.079,-30.087]){
      const height=(k:number)=>.96+tread*(half*18+k+.914);
      const bar=(k:number):[number,number,number]=>[x,height(k),front-depth*k];
      const outer=x<-41.6||x>-36.4;
      for(const j of [0,4,8,13,18]){
        const pivot=bar(j);
        p.steel.strut([x,pivot[1]-1.103,pivot[2]],pivot,.052);
      }
      const r=half===1?-3.236:rear-landing;
      p.rail.chain([bar(0),bar(18),[x,height(18),r]],.066,8);
      if(outer){
        const side:Face=(u,y,d=0)=>[x+d,height(u/depth)-.96+y,front-u];
        fill(p.steel,0,depth*18,-.324,.14,-.07,.07,side);
        fill(p.steel,0,depth*18,.835,.926,-.034,.034,side);
        for(let j=0;j<6;j++){
          sheet(p.pane,side,j*3*depth+.007,(j+1)*3*depth-.007,.091,.883,0);
        }
      }
    }
  }
  fill(p.oak,-48,-30,-.012,upper/2,stairFront-18*depth-landing,stairFront-18*depth);
  fill(p.frame,-48,-30,-.017,upper-.072,-3.269,end);
  fill(p.oak,-47.994,-30.006,upper-.082,upper,-3.241,end);
  for(const x of [-47.965,-30.035]){
    for(const [z,l,y] of [[stairFront-depth*18,landing,upper/2],[end,end+3.241,upper]]){
      const edge=localFace(x,z,-Math.PI/2);
      sheet(p.pane,edge,0,l,y+.064,y+1.017,0);
      fill(p.steel,0,l,y-.081,y+.107,-.042,.042,edge);
    }
  }
}

export function route(p:Hall) {
  gallery(p);
  steps(p);
  ramp(p);
}
