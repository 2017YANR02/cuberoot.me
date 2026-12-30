import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BundJourney } from './space-bund-journey';
import type { Swim } from './space-swim';
import type { RoadCar } from './road-fleet/assembly';
import type { Cybercab } from './cybercab/assembly';
import { eye } from './cybercab/kit';
import { buildMotorcycle, motorcycle } from './space-bund-motorcycle';
import { motorcycleLenses } from './space-motorcycle-mirrors';
import type { MotorcyclePart } from './cybercab/explorer';
import { bicycle, bicycleSize } from './space-bund-vehicles';
import { wheelShadow } from './space-wheel-shadow';
import { defaultOutfit, jackets, type Outfit } from './space-bund-outfit';

import { WalkGait } from './space-walk-gait';
export { STEP_METRES } from './space-walk-gait';

type P = [number, number, number];
type Part = THREE.Object3D;
const up = new THREE.Vector3(0, 1, 0);

// The body and vehicle use a floor datum and face -Z, just like a Three camera.
// Bake the static parts of each moving joint into material batches once on entry.
export class TravelKit {
  readonly root = new THREE.Group();
  readonly metal = this.paint(0xb6c5ce, .25, .82);
  readonly graphite = this.paint(0x272c37, .32, .58);
  readonly rubber = this.paint(0x10151c, .76);
  readonly enamel = this.paint(0x116269, .27, .41);
  readonly trim = this.paint(0xae7541, .33, .65);
  readonly cloth = this.paint(0x254369, .82);
  readonly jacket = this.paint(jackets.navy.color, .82);
  glasses?: THREE.Group;
  readonly cuff = this.paint(0x132c46, .78);
  readonly white = this.paint(0xe2ddcd, .68);
  readonly trouser = this.paint(0x343941, .92);
  readonly skin = this.paint(0xc38560, .71);
  readonly dial = this.paint(0x0b1626, .32, .25);
  readonly led = this.paint(0x9ae4f2, .4, .04, 1.1);

  paint(color: number, roughness: number, metalness=0, light=.134) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive: color, emissiveIntensity: light });
  }

  joint(parent:Part, x=0, y=0, z=0) {
    const g = new THREE.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }

  private place(parent:Part, geometry:THREE.BufferGeometry, m:THREE.Material, position:P) {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }

  box(parent:Part, m:THREE.Material, p:P, size:P, r=0) {
    const g = r ? new RoundedBoxGeometry(...size, 2, r) : new THREE.BoxGeometry(...size);
    return this.place(parent, g, m, p);
  }

  oval(parent:Part, m:THREE.Material, p:P, size:P) {
    const mesh=this.place(parent, new THREE.SphereGeometry(1,20,14), m,p);
    mesh.scale.set(...size);
    return mesh;
  }

  bar(parent:Part,m:THREE.Material,a:P,b:P,r:number,end=r,n=16) {
    const direction=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const mesh=this.place(parent,new THREE.CylinderGeometry(end,r,direction.length(),n),m,
      [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
    mesh.quaternion.setFromUnitVectors(up,direction.normalize());
    return mesh;
  }

  pipe(parent:Part,m:THREE.Material,points:P[],r:number) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return this.place(parent,new THREE.TubeGeometry(path,points.length*7,r,9,false),m,[0,0,0]);
  }

  ring(parent:Part,m:THREE.Material,p:P,r:number,tube:number) {
    return this.place(parent,new THREE.TorusGeometry(r,tube,10,60),m,p);
  }

  bake(group:THREE.Group) {
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
    for (const part of [...group.children]) {
      if (part instanceof THREE.Group) { this.bake(part); continue; }
      if (!(part instanceof THREE.Mesh)) continue;
      part.updateMatrix();
      const g:THREE.BufferGeometry=part.geometry;
      const flat=g.index ? g.toNonIndexed() : g;
      flat.applyMatrix4(part.matrix);
      flat.deleteAttribute('uv');
      if (!batches.has(part.material)) batches.set(part.material,[]);
      batches.get(part.material)!.push(flat);
      part.removeFromParent();
      if (flat!==g) g.dispose();
    }
    for (const [material,parts] of batches) {
      const mesh = new THREE.Mesh(mergeGeometries(parts),material);
      mesh.layers.mask = group.layers.mask;
      mesh.receiveShadow = true;
      group.add(mesh);
      parts.forEach(g=>g.dispose());
    }
  }
}

function watch(k:TravelKit, arm:Part, p:P) {
  const band=k.joint(arm,...p);
  k.bar(band,k.cuff,[0,.014,0],[0,-.014,0],.044);
  k.bar(band,k.metal,[.03,0,0],[.048,0,0],.022,.022,32);
  k.bar(band,k.dial,[.048,0,0],[.049,0,0],.019,.019,32);
  for (let j=0;j<12;j++) {
    const a = j*Math.PI/6;
    k.box(band,k.white,[.0492,.015*Math.sin(a),.015*Math.cos(a)],[.001,.0012,.0025]).rotation.x=-a;
  }
  k.bar(band,k.led,[.05,0,0],[.05,.006,.011],.0011);
  k.bar(band,k.white,[.05,0,0],[.05,.009,-.004],.00125);
  return band;
}

function head(k:TravelKit) {
  // The head exists in the bathroom mirror, never between the eyes and the room.
  const face=k.joint(k.root,0,1.634,.116);
  face.layers.set(4);
  k.glasses = k.joint(face);
  k.glasses.layers.set(4);
  const hair=k.paint(0x241d1c,.89);
  k.bar(face,k.skin,[0,-.189,.012],[0,-.031,.01],.062,.049);
  k.oval(face,k.skin,[0,0,0],[.088,.127,.103]);
  k.oval(face,hair,[0,.055,.021],[.095,.093,.104]);
  k.oval(face,hair,[.023,.084,-.061],[.079,.038,.056]).rotation.z=.36;
  k.oval(face,k.skin,[0,-.022,-.099],[.014,.024,.014]);
  const red=k.paint(0x914f44,.67);
  k.pipe(face,red,[[-.023,-.056,-.089],[0,-.059,-.093],[.023,-.056,-.089]],.0029);
  for(const s of [-1,1]){
    k.oval(face,k.skin,[s*.088,-.013,0],[.014,.027,.019]);
    k.oval(face,hair,[s*.079,.035,.013],[.016,.059,.055]);
    k.oval(face,k.white,[s*.033,.004,-.095],[.013,.006,.006]);
    k.oval(face,hair,[s*.033,.004,-.1],[.005,.006,.003]);
    k.oval(face,hair,[s*.034,.021,-.09],[.021,.004,.004]).rotation.y=-s*.38;
    if (!k.glasses) continue;
    k.ring(k.glasses,k.graphite,[s*.035,.002,-.107],.025,.0024);
    k.pipe(k.glasses,k.graphite,[[s*.059,.006,-.106],[s*.087,.008,-.039],[s*.093,.011,.004]],.002);
  }
  if (k.glasses) k.bar(k.glasses,k.graphite,[-.01,.007,-.108],[.01,.007,-.108],.002);
  return face;
}

function walkBody(k:TravelKit) {
  const body=k.joint(k.root,0,0,.143);
  const face=head(k);
  k.oval(body,k.jacket,[0,1.281,.09],[.217,.277,.146]);
  k.bar(body,k.jacket,[0,.93,.09],[0,1.355,.09],.164,.183);
  k.bar(body,k.cuff,[0,.926,.09],[0,.961,.09],.165);
  k.bar(body,k.white,[0,.954,-.075],[0,1.344,-.094],.005);
  k.oval(body,k.trouser,[0,.913,.078],[.172,.15,.116]);
  const joints=[-1,1].map(s=>{
    const arm=k.joint(body,s*.193,1.411,.082);
    k.oval(arm,k.jacket,[s*.009,-.014,0],[.085,.102,.096]);
    k.bar(arm,k.jacket,[0,0,0],[s*.058,-.287,.019],.082,.057);
    k.oval(arm,k.jacket,[s*.058,-.287,.019],[.059,.061,.066]);
    const elbow=k.joint(arm,s*.058,-.287,.019);
    const fore=k.joint(elbow,-s*.058,.287,-.019);
    k.bar(fore,k.jacket,[s*.058,-.289,.019],[s*.055,-.531,-.109],.061,.042);
    k.bar(fore,k.cuff,[s*.055,-.506,-.093],[s*.055,-.544,-.116],.046,.043);
    const band=s<0 ? watch(k,fore,[-.055,-.552,-.12]) : null;
    if (band) band.rotation.x=.4;
    const wrist=k.joint(fore);
    wrist.pivot=new THREE.Vector3(s*.055,-.55,-.12);
    k.oval(wrist,k.skin,[s*.055,-.585,-.13],[.036,.071,.044]);
    for(let i=0;i<4;i++){
      const z=i*.018-.164;
      k.bar(wrist,k.skin,[s*.06,-.61,z],[s*.047,-.687+.006*Math.abs(i-1),z+.006],.011,.008);
    }
    k.oval(wrist,k.skin,[s*.031,-.595,-.17],[.018,.042,.015]);
    const hip=k.joint(body,s*.095,.91,.079);
    k.bar(hip,k.trouser,[0,0,0],[0,-.427,0],.092,.071);
    const knee=k.joint(hip,0,-.421,0);
    k.oval(knee,k.trouser,[0,0,0],[.071,.073,.072]);
    k.bar(knee,k.trouser,[0,0,0],[0,-.401,0],.072,.055);
    k.box(knee,k.white,[0,-.424,-.048],[.118,.105,.263],.045);
    k.box(knee,k.cuff,[0,-.462,-.05],[.122,.037,.268],.016);
    for(let i=0;i<4;i++)k.bar(knee,k.metal,[-.032,-.379,-.031-i*.019],[.032,-.379,-.039-i*.019],.003);
    return {s,arm,elbow,wrist,band,hip,knee};
  });
  return (gait:WalkGait, pitch:number,still:boolean,tuck:number,swim?:Swim) => {
    const phase = gait.phase;
    face.rotation.x=THREE.MathUtils.clamp(pitch,-.65,.47);
    const gain=still ? 0 : gait.swing;
    const wet=swim?.floating ?? 0;
    const t=still ? .08 : swim?.phase ?? 0;
    const effort=swim?.effort ?? 0;
    const ease=THREE.MathUtils.smoothstep;
    const sweep=ease(t,0,.27)-ease(t,.32,.61);
    const pull=ease(t,.15,.38)-ease(t,.39,.62);
    const kick=ease(t,.12,.44)-ease(t,.44,.71);
    // Pivot round the shoulders, leaving the head free to look around.
    // The hips rise behind the swimmer on the glide and drop when treading.
    // Fold both forearms before a stroke reaches a solid quay. Keep the
    // shoulder pivot and kick cadence while the camera follows the eyes.
    const brace=swim?.armBrace(k.root.rotation.y) ?? 0;
    const mix=THREE.MathUtils.lerp;
    const arms=mix(wet,ease(wet,.45,.83),brace);
    // Keep the elbows bent until the shoulders clear the lip on ascent.
    const release=Math.max(ease(wet,.02,.22),swim?.armHold ?? 0);
    const forearms=mix(wet,release,brace);
    // Draw the upper arms back briefly while the bent elbows straighten.
    // The fingertips otherwise swing through the quay between the two poses.
    const drawBack=.8*brace*release*(1-release);
    const lean=wet*mix(.46+effort*(.86-.22*pull),.84,brace);
    const reach=mix(1.49+.15*Math.cos(2*Math.PI*t)-.74*pull,.74+.025*pull,brace);
    const spread=mix(wet*(.05+.94*sweep),-.21*forearms,brace);
    const bend=forearms*mix(.15+.89*pull,1.7,brace);
    const curl=forearms*mix(-.62-1.42*pull,.66,brace);
    body.rotation.x=-lean;
    body.position.set(0,1.411*(1-Math.cos(lean)),.143+1.411*Math.sin(lean));
    // Solve to the wrist using the rig's two fixed links in the shoulder plane.
    const grip=swim?.stoneGrip;
    let press=0,upper=0,fore=0,plant=0,braceCuff=0;
    if (grip) {
      // Rest the underside of the palm on the stone. Keep the cuff outside.
      const depth=grip.reach+.143+.082*Math.cos(lean)-.035;
      const rise=grip.top+.036-(k.root.position.y+1.411+.082*Math.sin(lean));
      const progress=swim?.gripProgress ?? 0;
      press=ease(rise,-.92,-.46)*ease(progress,0,.125);
      // Pronate before contact, then unwind after lifting off the coping.
      // Keep this separate from the faster elbow fold at either end.
      plant=ease(progress,.105,.18)-ease(progress,.36,.59);
      braceCuff=ease(progress,0,.15)-ease(progress,.51,.8);
      if (press>0) {
        const inwards=ease(rise,.15,.40),outwards=ease(-rise,.15,.46);
        const run=depth-.235*(inwards+outwards);
        const height=THREE.MathUtils.clamp(rise,-.3,.415)+.085*inwards+.075*outwards;
        const a=Math.hypot(.287,.019),b=Math.hypot(.263,.139);
        const joint=Math.acos(THREE.MathUtils.clamp((run*run+height*height-a*a-b*b)/(2*a*b),-1,1));
        const axis=Math.atan2(run,-height)-Math.atan2(b*Math.sin(joint),a+b*Math.cos(joint));
        upper=axis+Math.atan2(.019,.287);
        fore=axis+joint-Math.atan2(.139,.263);
        // Fold inward on approach so the fingertips clear the fascia.
        const fold=1.6*(1-press)*ease(rise,.12,.20);
        upper+=fold;
        fore+=fold;
      }
    }
    for(const {s,arm,elbow,wrist,band,hip,knee} of joints) {
      const step=Math.sin(phase)*s*gain;
      arm.rotation.set(-step*.324+tuck*(.47+s*.12)+lean+arms*reach-drawBack,0,s*spread,'XZY');
      elbow.rotation.set(bend,0,s*curl,'ZXY');
      wrist.rotation.set(ease(press,.6,.98)*(Math.PI/2-fore-.18*plant),s*1.47*plant,0);
      // Flatten the rounded hand along the palm normal around its fixed pivot.
      wrist.scale.x=1-.28*plant;
      if (band) {
        // Pull the watch back with the cuff before the thumb rolls in.
        band.rotation.y=.3*plant;
        band.position.set(-.055,-.552+.035*braceCuff,-.12+.017*braceCuff);
      }
      if (press) {
        arm.rotation.x=mix(arm.rotation.x,lean+upper,press);
        arm.rotation.z*=1-press;
        elbow.rotation.x=mix(bend,Math.max(0,fore-upper),press);
        elbow.rotation.z*=1-press;
      }
      hip.rotation.set(step*.392+.068+tuck*(1.32-s*.09)+wet*.57*kick,0,s*wet*.57*kick);
      knee.rotation.x=-.097-Math.max(0,Math.cos(phase)*s)*.517*gain-tuck*2.34-wet*1.53*kick;
    }
  };
}

// Rest both hands on the passenger's own knees. The knuckles slope towards
// the footwell.
function passenger(k:TravelKit, seat:THREE.Group) {
  for (const side of [-1,1]) {
    const x=eye[0]+side*.116;
    k.bar(seat,k.trouser,[x,.614,.17],[x,.621,-.215],.099,.09);
    k.oval(seat,k.trouser,[x,.618,-.212],[.09,.09,.092]);
    k.bar(seat,k.trouser,[x,.617,-.209],[x,.353,-.36],.083,.057);
    k.oval(seat,k.rubber,[x,.324,-.422],[.068,.053,.142]);
    const arm = k.joint(seat,eye[0],.73,.04);
    k.bar(arm,k.jacket,[side*.179,.28,.245],[side*.202,.051,.178],.09,.071);
    k.oval(arm,k.jacket,[side*.202,.051,.178],[.073,.072,.073]);
    k.bar(arm,k.jacket,[side*.202,.051,.178],[side*.145,-.001,-.089],.072,.051);
    k.bar(arm,k.cuff,[side*.149,.001,-.067],[side*.144,-.003,-.095],.052,.048);
    k.bar(arm,k.skin,[side*.144,-.003,-.095],[side*.128,-.01,-.153],.04,.034);
    if (side === -1) {
      const band = watch(k,arm,[-.139,-.003,-.115]);
      band.rotation.set(Math.PI/2,0,Math.PI/2,'ZYX');
    }
    const palm = k.joint(arm,side*.127,-.013,-.177);
    palm.rotation.set(-.08,side*.18,side*.07);
    k.oval(palm,k.skin,[0,0,0],[.049,.024,.064]);
    k.oval(palm,k.skin,[-side*.044,-.01,-.013],[.016,.017,.044]).rotation.y=side*.38;
    for (let i=0;i<4;i++) {
      const x=side*(i-1.5)*.021, z=-.119+[.009,0,.005,.022][i];
      k.bar(palm,k.skin,[x,0,-.033],[x*1.09,-.01,z+.032],.011,.009);
      k.bar(palm,k.skin,[x*1.09,-.01,z+.034],[x*1.1,-.022,z],.009,.007);
      k.oval(palm,k.skin,[x*1.1,-.022,z],[.007,.007,.008]);
    }
  }
}

export class Traveller {
  private kit = new TravelKit();
  readonly root = this.kit.root;
  readonly cab?: Cybercab;
  readonly fleet?: RoadCar;
  readonly steps?: WalkGait;
  private gait?: ReturnType<typeof walkBody>;
  private vehicle?: ReturnType<typeof bicycle>;
  private bikeShadow?: ReturnType<typeof wheelShadow>;
  private motorbike?: ReturnType<typeof motorcycle>;
  private passenger?: THREE.Group;
  constructor(mode:'walk'|'bike'|'motorcycle'|Cybercab|RoadCar, outfit=defaultOutfit) {
    this.root.name='First person / '+(typeof mode==='string'?mode:'car');
    if (mode==='walk') {
      this.gait = walkBody(this.kit);
      this.steps = new WalkGait();
    }
    else if (mode==='bike') this.vehicle=bicycle(this.kit);
    else if (mode==='motorcycle') this.motorbike=motorcycle(this.kit);
    else if (!('model' in mode)) passenger(this.kit,this.passenger=this.kit.joint(this.root));
    this.kit.bake(this.root);
    if (this.vehicle) this.bikeShadow=wheelShadow(this.root,bicycleSize.wheelbase,.8);
    this.motorbike?.ready();
    this.dress(outfit);
    if (typeof mode!=='string') {
      if ('model' in mode) this.fleet=mode;
      else this.cab=mode;
      this.root.add(mode.root);
    }
  }

  dress(outfit:Outfit) {
    const {jacket,glasses}=this.kit;
    jacket.color.setHex(jackets[outfit.jacket].color);
    jacket.emissive.copy(jacket.color);
    if (glasses) glasses.visible=outfit.glasses;
  }

  walk(camera:THREE.PerspectiveCamera,still:boolean,tuck=0,swim?:Swim,overRail=false) {
    const euler=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');
    this.root.rotation.y=swim?.bodyYaw ?? euler.y;
    // Lean over the toes as the gaze goes down. The camera stays on the
    // checked standing point, including when standing right beside a sink.
    this.root.position.copy(camera.position);
    if (!swim) this.root.translateZ(.089*THREE.MathUtils.smoothstep(-euler.x,.7,1.39));
    this.root.position.y-=1.65;
    if (this.steps) this.gait?.(this.steps,euler.x,still,still && !overRail ? 0 : tuck,swim);
  }

  ride(route:BundJourney,pedal:number,steer:number,exterior:boolean,brake:boolean,parked=false) {
    this.root.position.copy(route.base);
    this.root.rotation.copy(route.rotation);
    // The close-up cockpit and eyes share the soft curb response. An
    // external camera sees the real wheel contacts throughout the step.
    if (!parked && !exterior && route.bikeStep) {
      this.root.position.y+=route.bikeStep.rise;
      this.root.rotation.x+=route.bikeStep.tilt;
    }
    if (this.passenger) this.passenger.visible=!exterior;
    this.fleet?.pose(route.roadPose(exterior,brake,parked));
    this.fleet?.mirrors?.update(route,exterior || parked);
    this.cab?.street(exterior,brake,route.odometer,steer);
    this.vehicle?.(pedal,steer,parked,exterior);
    if (this.bikeShadow) this.bikeShadow.root.rotation.z=-this.root.rotation.z;
    this.motorbike?.update(route,steer,exterior,brake,parked);
  }

  dispose() {
    this.fleet?.dispose();
    this.cab?.dispose();
    this.motorbike?.dispose();
    this.bikeShadow?.dispose();
    releaseTravelModel(this.root);
  }
}

function releaseTravelModel(root:THREE.Group) {
  root.removeFromParent();
  const materials=new Set<THREE.Material>();
  root.traverse(part=>{
    if (part instanceof THREE.Mesh) { part.geometry.dispose(); materials.add(part.material); }
  });
  materials.forEach(m=>m.dispose());
}

// Build the same joints without a rider, street reflections or a second world.
// attach() preserves their assembled transforms below independent picking roots.
export function motorcycleStudio() {
  const kit=new TravelKit(),root=kit.root;
  const {body,head,fork,stand,rear,wheels}=buildMotorcycle(kit);
  motorcycleLenses(kit,head);
  root.name='motorcycle';
  const pieces:Record<MotorcyclePart,THREE.Group>={
    motorFrame:body, motorBars:head, motorFork:fork, motorFront:wheels[0], motorRear:rear, motorStand:stand,
  };
  const groups=new Map<MotorcyclePart,THREE.Group>();
  for (const id of Object.keys(pieces) as MotorcyclePart[]) {
    const group=kit.joint(root);
    group.name=group.userData.partId=id;
    group.attach(pieces[id]);
    groups.set(id,group);
  }
  kit.bake(root);
  root.traverse(o=>{if (o instanceof THREE.Mesh) o.castShadow=true;});
  return {root,groups,pose:(angle:number)=>{for (const wheel of wheels) wheel.rotation.x=angle;},
    dispose:()=>releaseTravelModel(root)};
}
