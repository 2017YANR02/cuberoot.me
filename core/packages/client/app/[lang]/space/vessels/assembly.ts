import * as THREE from 'three';
import { batch } from './batch';
import type { Motion, ReadInstrument, Section, ShipKit, XYZ } from './kit';
import { vesselSpecs, type VesselKind } from './specs';

const sections:Record<Section,{zh:string; en:string}>={
  hull:{zh:'船体',en:'Hull'}, decks:{zh:'甲板',en:'Decks'}, interior:{zh:'舱室',en:'Interior'},
  navigation:{zh:'驾驶与导航',en:'Navigation'}, machinery:{zh:'动力与操舵',en:'Machinery'},
  cargo:{zh:'货舱',en:'Cargo'}, equipment:{zh:'甲板设备',en:'Equipment'},
};

export type VesselPart = {
  id:string;
  label:{zh:string; en:string};
  sectionKey:Section;
  section:{zh:string; en:string};
  node:THREE.Group;
  offset:THREE.Vector3;
  instruments:boolean;
  motions:Exclude<Motion,'slide'>[];
};

export type VesselModel = {
  readonly kind:VesselKind;
  readonly root:THREE.Group;
  readonly parts:VesselPart[];
  pose(shaftRadians:number,rudderRadians:number,open?:number):void;
  navigate(heading:number,speed:number,seconds:number,power?:number):void;
  setNight(amount:number):void;
  setCabin(active:boolean):void;
  explode(amount:number):void;
  separate(id:string,amount:number):void;
  reset():void;
  dispose():void;
};

type Joint = {
  node:THREE.Object3D;
  kind:Motion;
  move:(shaft:number,rudder:number,open:number)=>void;
};

export class Assembly implements ShipKit,VesselModel {
  readonly root=new THREE.Group();
  readonly parts:VesselPart[]=[];
  readonly glass:THREE.MeshStandardMaterial;
  readonly windshield:THREE.MeshStandardMaterial;
  private cabin=false;
  private readonly night=new THREE.Uniform(0);
  private readonly groups=new Map<string,VesselPart>();
  private readonly palette=new Map<string,THREE.MeshStandardMaterial>();
  private readonly joints:Joint[]=[];
  private readonly instruments=new Map<THREE.Object3D,ReadInstrument>();
  private lights?:THREE.MeshBasicMaterial;

  constructor(readonly kind:VesselKind,readonly detail:boolean,readonly ride=false) {
    this.root.name=kind;
    this.root.userData.vesselKind=kind;
    this.glass=new THREE.MeshStandardMaterial({
      color:0x25465b,metalness:.33,roughness:.16,transparent:true,opacity:detail ? .38 : .56,
      side:THREE.DoubleSide,depthWrite:false,
    });
    this.windshield=this.glass.clone();
  }

  part(id:string,section:Section,zh:string,en:string,offset:XYZ) {
    const existing=this.groups.get(id);
    if(existing) return existing.node;
    const node=new THREE.Group();
    node.name=id;
    node.userData.partId=id;
    const part:VesselPart={id,label:{zh,en},sectionKey:section,section:sections[section],node,offset:new THREE.Vector3(...offset),motions:[],instruments:false};
    this.root.add(node);
    this.groups.set(id,part);
    return node;
  }

  paint(color:number,roughness=.48,metalness=.12) {
    const key=[color,roughness,metalness].join('/');
    let material=this.palette.get(key);
    if(!material) {
      material=new THREE.MeshStandardMaterial({color,roughness,metalness});
      material.userData.coating=true;
      this.palette.set(key,material);
    }
    return material;
  }

  lamp(color:number,intensity=1.6) {
    const key='light/'+color+'/'+intensity;
    let material=this.palette.get(key);
    if(!material) {
      material=new THREE.MeshStandardMaterial({color,emissive:color});
      material.userData.lamp=intensity;
      this.palette.set(key,material);
    }
    return material;
  }

  motion(node:THREE.Object3D,kind:Motion,scale=1,axis?:XYZ) {
    const rest=node.quaternion.clone(),home=node.position.clone();
    const direction=new THREE.Vector3(...(axis ?? (kind==='shaft' ? [0,0,1] : kind==='rudder' ? [0,1,0] : [1,0,0]))).normalize();
    this.joints.push({node,kind,move:(shaft,rudder,open)=>{
      if(kind==='slide') node.position.copy(home).addScaledVector(direction,open*scale);
      else {
        const angle=kind==='shaft' ? shaft : kind==='rudder' ? rudder : open;
        node.quaternion.setFromAxisAngle(direction,angle*scale).premultiply(rest);
      }
    }});
  }

  instrument(node:THREE.Object3D,read:ReadInstrument) {
    this.instruments.set(node,read);
  }

  // A slider crank constrains the piston pin to the bore axis; its stroke
  // and the connecting rod angle follow the same crank throw at every speed.
  crank(node:THREE.Object3D,angle:number,ratio:number,radius:number,length:number,piston:boolean) {
    const home=node.position.clone();
    this.joints.push({node,kind:'shaft',move:shaft=>{
      const phase=angle+shaft*ratio;
      const x=-radius*Math.sin(phase),y=radius*Math.cos(phase);
      if(piston) node.position.y=home.y+y+Math.sqrt(length*length-x*x);
      else {
        node.position.set(home.x+x,home.y+y,home.z);
        node.rotation.z=Math.asin(x/length);
      }
    }});
  }

  finish() {
    const frames=new Set(this.instruments.keys());
    const owner=(node:THREE.Object3D)=>{
      let parent:THREE.Object3D|null=node;
      while(parent && !parent.userData.partId) parent=parent.parent;
      return parent && this.groups.get(parent.userData.partId);
    };
    for(const node of frames) {
      const part=owner(node);
      if(part) part.instruments=true;
    }
    for(const {node,kind} of this.joints) {
      frames.add(node);
      const part=owner(node);
      const motion=kind==='slide' ? 'open' : kind;
      if(part && !part.motions.includes(motion)) part.motions.push(motion);
    }
    if(this.detail && !this.ride) for(const part of this.groups.values()) {
      if(!part.node.children.length) continue;
      frames.add(part.node);
      this.parts.push(part);
    }
    this.lights=batch(this.root,frames,this.detail,this.kind,this.night);
    this.parts.sort((a,b)=>Object.values(sections).indexOf(a.section)-Object.values(sections).indexOf(b.section));
    this.palette.clear();
    this.setNight(0);
    this.pose(0,0);
    this.navigate(0,0,0);
    this.root.updateMatrixWorld(true);
    return this;
  }

  pose(shaft:number,rudder:number,open=0) {
    const angle=THREE.MathUtils.clamp(rudder,-.611,.611);
    const amount=THREE.MathUtils.clamp(open,0,1);
    for(const joint of this.joints) joint.move(shaft,angle,amount);
  }

  // Heading is clockwise from grid north, speed in m/s and clock in seconds.
  navigate(heading:number,speed:number,seconds:number,power=speed/vesselSpecs[this.kind].ahead) {
    const order=THREE.MathUtils.clamp(power,-1,1);
    for(const read of this.instruments.values()) read(heading,speed,seconds,order);
  }

  setNight(amount:number) {
    const night=THREE.MathUtils.clamp(amount,0,1);
    this.night.value=night;
    this.lights?.color.setScalar(.45+night*1.36);
    this.glass.opacity=(this.detail ? .38 : .56)-night*.1;
    this.setCabin(this.cabin);
  }

  setCabin(active:boolean) {
    this.cabin=active;
    this.windshield.opacity=active ? .048 : this.glass.opacity;
  }

  explode(amount:number) {
    for(const part of this.parts) this.separate(part.id,amount);
  }

  separate(id:string,amount:number) {
    const part=this.groups.get(id);
    if(part) part.node.position.copy(part.offset).multiplyScalar(THREE.MathUtils.clamp(amount,0,1));
  }

  reset() {
    for(const part of this.parts) {
      part.node.visible=true;
      part.node.position.set(0,0,0);
    }
    this.pose(0,0);
    this.navigate(0,0,0);
  }

  dispose() {
    this.root.removeFromParent();
    const materials=new Set<THREE.Material>([this.glass,this.windshield]);
    if(this.lights) materials.add(this.lights);
    const textures=new Set<THREE.Texture>();
    this.root.traverse(o=>{
      if(!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for(const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
    });
    for(const material of materials) {
      for(const value of Object.values(material)) if(value instanceof THREE.Texture) textures.add(value);
      material.dispose();
    }
    textures.forEach(t=>t.dispose());
    this.root.clear();
    this.parts.length=this.joints.length=0;
    this.groups.clear();
    this.instruments.clear();
  }
}
