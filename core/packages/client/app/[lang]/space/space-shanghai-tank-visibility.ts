import { Box3, Mesh, type Object3D, type Vector3 } from 'three';
import { third, fourth, threeDoor, threeFront, fourDoor, fourFront, fourthWindows } from './space-shanghai-west-tank-plan';
import { deg, world } from './space-xuhui-survey';

// Use the same openings as the rolled steel in tankShell(). Bound every
// slot by its full developed width, even where its curved ends narrow.
function drum(nodes:Map<string,Object3D>, tank:typeof third | typeof fourth) {
  const site=nodes.get('authored/alibaba-west-bund/westBundTank'+tank.n);
  const shell=site?.getObjectByName('TANK '+tank.n+' shell');
  if (!(shell instanceof Mesh) || Array.isArray(shell.material) || shell.material.userData.spaceShaderKey!=='xuhui-enamel-v1') return;
  const [x,z]=world(tank.x,tank.z);
  const opening=(angle:number,half:number,low:number,high:number)=>{
    const [px,pz]=world(tank.x+Math.sin(angle)*tank.r,tank.z+Math.cos(angle)*tank.r);
    return { x:px, z:pz, radius:half+.18, low:low-.12, high:high+.12 };
  };
  const front=tank.n===3 ? threeFront : fourFront;
  const door=tank.n===3 ? threeDoor : fourDoor;
  const holes=[
    opening(0,tank.r*front.half,tank.base-.26,front.head),
    opening(door.t,door.width/2,door.y,door.y+door.h),
  ];
  if (tank.n===4) {
    for (const [a,y,w,h] of fourthWindows) holes.push(opening(a*deg,w/2,tank.base+y-h/2,tank.base+y+h/2));
  }
  return { shell, coarse:shell.geometry, x,z, holes, radius:tank.r-.16, low:tank.base, high:tank.eave-.12 };
}

type Tank=NonNullable<ReturnType<typeof drum>>;

// Conservative projection of an interval on an axis perpendicular to the
// sightline, over a range of positive depths.
function lower(a:number, near:number, far:number) { return a/(a<0 ? near : far); }
function upper(a:number, near:number, far:number) { return a/(a>0 ? near : far); }

// Every ray passing through the chord between the two tangency points of
// the inset drum crosses real steel first, unless it can enter an opening.
// Test the whole box against this wedge and every projected aperture.
function curtain(t:Tank, eye:Vector3) {
  if (eye.y<t.low || eye.y>t.high || t.shell.geometry===t.coarse ||
      !t.shell.material.visible || t.shell.material.transparent || !t.shell.layers.isEnabled(0)) return;
  const dx=t.x-eye.x,dz=t.z-eye.z,distance=Math.hypot(dx,dz);
  if (distance<t.radius+1 || distance>110) return;
  for (let p:Object3D|null=t.shell;p;p=p.parent) if (!p.visible) return;
  const x=dx/distance,z=dz/distance;
  const depth=distance-t.radius*t.radius/distance;
  const slope=t.radius/Math.sqrt(depth*distance);
  const openings:{left:number;right:number;bottom:number;top:number}[]=[];
  for (const hole of t.holes) {
    const vx=hole.x-eye.x,vz=hole.z-eye.z;
    const along=vx*x+vz*z,side=vx*z-vz*x;
    const near=along-hole.radius, far=along+hole.radius;
    if (near>depth || far<=0) continue;
    if (near<=0) return; // The eye overlaps a doorway. Keep the full view.
    openings.push({
      left:lower(side-hole.radius,near,far), right:upper(side+hole.radius,near,far),
      bottom:lower(hole.low-eye.y,near,far), top:upper(hole.high-eye.y,near,far),
    });
  }
  return ({min,max}:Box3)=>{
    const cx=(min.x+max.x)/2-eye.x,cz=(min.z+max.z)/2-eye.z;
    const halfX=(max.x-min.x)/2+.2,halfZ=(max.z-min.z)/2+.2;
    const mid=cx*x+cz*z,extent=halfX*Math.abs(x)+halfZ*Math.abs(z);
    const near=mid-extent;
    // Keep all geometry in the 165 m local reflection pass.
    if (near<180 || (eye.y-min.y+.2)*depth>(eye.y-t.low)*near ||
        (max.y+.2-eye.y)*depth>(t.high-eye.y)*near) return false;
    const side=cx*z-cz*x,half=halfX*Math.abs(z)+halfZ*Math.abs(x);
    if (Math.abs(side)+half>=slope*near) return false;
    const far=mid+extent;
    const left=lower(side-half,near,far), right=upper(side+half,near,far);
    const bottom=lower(min.y-.2-eye.y,near,far), top=upper(max.y+.2-eye.y,near,far);
    for (const h of openings) {
      if (left<=h.right && right>=h.left && bottom<=h.top && top>=h.bottom) return false;
    }
    return true;
  };
}

export class TankVisibility {
  private tanks:Tank[];
  private hidden:Mesh[]=[];
  private cache=new WeakMap<Mesh,{id:number;box:Box3}>();
  constructor(nodes:Map<string,Object3D>) {
    this.tanks=[drum(nodes,third),drum(nodes,fourth)].filter((t):t is Tank=>!!t);
  }

  begin(eye:Vector3,cells:readonly {detailed:boolean; sources:Mesh[]}[]) {
    for (const tank of this.tanks) {
      const covers=curtain(tank,eye);
      if (!covers) continue;
      for (const cell of cells) {
        if (!cell.detailed) continue;
        for (const mesh of cell.sources) {
          if (!mesh.visible || !mesh.parent?.visible) continue;
          const geometry=mesh.geometry;
          let bounds=this.cache.get(mesh);
          if (bounds?.id!==geometry.id) {
            if (!geometry.boundingBox) geometry.computeBoundingBox();
            bounds={id:geometry.id,box:geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld)};
            this.cache.set(mesh,bounds);
          }
          if (!covers(bounds.box)) continue;
          mesh.visible=false;
          this.hidden.push(mesh);
        }
      }
    }
  }

  end() {
    for (const mesh of this.hidden) mesh.visible=true;
    this.hidden.length=0;
  }
}
