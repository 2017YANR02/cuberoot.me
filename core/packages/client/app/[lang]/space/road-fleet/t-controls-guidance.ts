import { specs, type VehiclePose } from './kit';

type Point={x:number; forward:number};
type Context=CanvasRenderingContext2D;
const {width,wheelbase,axles}=specs.tractor;
const rearTrack=2*axles[1].x, height=301;

// Vehicle-relative dead reckoning, using the same wheelbase and midpoint
// convention as FleetDrive.
function slip(steer:number) {
  // The origin is halfway between the axles. Its velocity is angled to
  // the chassis, even before any heading change in the current step.
  return Math.atan(Math.tan(steer)/2);
}

export function guidance() {
  let metres=0, time=-Infinity, sampled=0, parked=true, wheelYaw=0;
  const trail:Point[]=[];
  function advance(p:VehiclePose) {
    const d=p.metres-metres;
    const elapsed=p.time-time;
    const continuous=elapsed>=0 && elapsed<=1;
    time=p.time; metres=p.metres; parked=p.gear==='P';
    if(!d && continuous) return;
    // Rear wheel travel includes only accepted moves, including guided tours
    // where the animated steering angle lags the turn. See advanceWheels.
    const yaw=p.wheels?(p.wheels.rr-p.wheels.rl)/rearTrack:0;
    let turn=yaw-wheelYaw;
    wheelYaw=yaw;
    if(!continuous || Math.abs(d)>18*elapsed+.4) {
      trail.length=0;
      sampled=metres;
      trail.push({x:0,forward:0});
      return;
    }
    let beta:number;
    if(p.wheels) beta=Math.asin(Math.max(-1,Math.min(1,turn*wheelbase/(2*d))));
    else {
      // The workshop spins the wheels without individual odometers.
      beta=slip(p.steer);
      turn=d*2*Math.sin(beta)/wheelbase;
    }
    const dx=-d*Math.sin(beta+turn/2),dz=d*Math.cos(beta+turn/2);
    const cos=Math.cos(turn),sin=Math.sin(turn);
    for(const point of trail) {
      const x=point.x-dx, z=point.forward-dz;
      point.x=cos*x+sin*z;
      point.forward=-sin*x+cos*z;
    }
    if(Math.abs(metres-sampled)>.35) {
      if(trail.length>=40) trail.shift();
      trail.push({x:0,forward:0});
      sampled=metres;
    }
  }

  // No field or AutoTrac line is configured on the road. Use a local grid
  // (2 m), with measured travel in cyan and the steering preview in magenta.
  function field(c:Context,steer:number,reverse:boolean,night:boolean) {
    c.save(); c.beginPath(); c.rect(0,0,468,height); c.clip();
    // Keep the vehicle pointing up. On reverse, look farther behind the hitch
    // instead of truncating the entire backing path at the bottom of the map.
    const dir=reverse?-1:1, origin=parked?height/2:190, near=parked?-7:-3.9;
    if(reverse) {c.translate(0,height); c.scale(1,-1);}
    c.fillStyle=night?'#172d29':'#c1d5cb'; c.fillRect(0,0,468,height);
    const project=(x:number,z:number,move=false,marks?:Path2D)=>{
      const scale=parked?1:1/(1+Math.max(near,z)*.095);
      const u=234+x*37*scale,v=origin-z*24*scale;
      if(marks) marks.rect(u-2,v-2,4,4);
      else if(move) c.moveTo(u,v);
      else c.lineTo(u,v);
    };
    const offset=parked?0:((dir*metres%2)+2)%2;
    const span=parked?4:14;
    c.beginPath();
    for(let i=-span;i<=span;i++) {
      project(i*2,near,true); project(i*2,35);
    }
    for(let i=-3;i<=span;i++) {
      const z=i*2-offset;
      project(-28,z,true); project(28,z);
    }
    c.strokeStyle=night?'#344e40':'#ecf2e6'; c.lineWidth=2; c.stroke();
    c.beginPath(); c.moveTo(234,origin);
    for(let i=trail.length-1;i>=0;i--) {
      const {x,forward}=trail[i];
      project(x,forward*dir);
      if(forward*dir<near) break;
    }
    c.lineJoin='round';
    c.strokeStyle='#07585b'; c.lineWidth=15; c.stroke();
    c.strokeStyle='#6ef7e4'; c.lineWidth=8; c.stroke();
    if(parked) {
      c.restore();
      return origin;
    }

    // Project the same constant-lock arc used by the moving midpoint. The
    // dotted boundaries show body width normal to the chassis at each point.
    const beta=slip(steer),k=2*Math.sin(beta)/wheelbase;
    const preview=Math.min(30,1.5/Math.max(.001,Math.abs(k)));
    const bounds=new Path2D();
    c.beginPath();
    for(let i=0;i<=32;i++) {
      const s=preview*i/32*dir,turn=k*s,mid=beta+turn/2;
      const length=Math.abs(k)<1e-5?s:2*Math.sin(turn/2)/k;
      const x=-length*Math.sin(mid),z=length*Math.cos(mid);
      project(x,z*dir,i===0);
      if(i%2===0) {
        for(const side of [-1,1]) {
          const edge=side*width/2;
          project(x+edge*Math.cos(turn),dir*(z+edge*Math.sin(turn)),false,bounds);
        }
      }
    }
    c.fillStyle=night?'#f5ffe0':'#166334'; c.fill(bounds);
    c.strokeStyle='#642951'; c.lineWidth=10; c.stroke();
    c.strokeStyle='#ff75e9'; c.lineWidth=6; c.stroke();
    c.restore();
    return reverse?height-origin:origin;
  }
  return {advance,field};
}
export type Guidance=ReturnType<typeof guidance>;
