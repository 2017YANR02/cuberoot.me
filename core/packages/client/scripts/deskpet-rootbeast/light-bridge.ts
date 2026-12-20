// Offline set for the verification loop. The website only loads the film and poster.
import {
  CanvasTexture, Color, CubicBezierCurve3, DirectionalLight, HemisphereLight, ImageLoader,
  Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, PointLight,
  Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { Rig, paint } from '../../lib/rootbeast3d/rig';
import { ball, box, ease, group, pulse, star, TAU } from '../../lib/rootbeast3d/kit';
import { b2Angle } from '../../lib/rootbeast3d/b2';

function gradient(radial: boolean, stops: string[]) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const fill = radial ? ctx.createRadialGradient(128,128,0,128,128,128) : ctx.createLinearGradient(0,0,0,256);
  stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
  ctx.fillStyle = fill;
  ctx.fillRect(0,0,256,256);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export async function bridge(coat: string) {
  paint.image = await new ImageLoader().loadAsync(coat);
  paint.colorSpace = SRGBColorSpace;
  paint.anisotropy = 4;
  paint.needsUpdate = true;
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1080,648);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.background = gradient(false, ['#5697f2','#96ceff','#ffd9c8','#a1c7ff']);
  const camera = new OrthographicCamera(-3.5,3.5,2.1,-2.1,.1,60);
  camera.position.set(0,3.44,11);
  camera.lookAt(0,1.26,0);
  const sun = new DirectionalLight(0xffefda, 2.16);
  sun.position.set(-3,7,4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias = .009;
  sun.shadow.radius = 3;
  sun.shadow.intensity = .48;
  Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});
  sun.shadow.camera.updateProjectionMatrix();
  const rim = new DirectionalLight(0xffe5da,1.74);
  rim.position.set(2,3,-4);
  scene.add(sun,rim,new HemisphereLight(0xe7f7ff,0xbac3ff,1.16));

  const glow = gradient(true,['#ffffff','#fff9d68a','#fff1ba24','#ffe68a00']);
  function halo(x: number,y: number,z: number,size: number,color: number) {
    const sprite = new Sprite(new SpriteMaterial({map:glow,color,depthWrite:false}));
    sprite.position.set(x,y,z);
    sprite.scale.setScalar(size);
    scene.add(sprite);
    return sprite;
  }
  halo(-1.82,1.2,-6,4.8,0xffe6b3);
  const disc = ball(scene,0xfff6c3,-1.82,1.2,-6,.285);
  disc.material.emissive.setHex(0xffe7a4);
  // Two banks of billowing clouds at different depths frame the bridge.
  const clouds = [[-2.9,.42,-4,1.05],[2.84,.14,-4,1.2],[-1.84,-.52,-4,1.3],
    [.8,-.62,-4,1.3],[-3,-.35,-1,1.24],[3.33,-.18,-1.5,1.15],
    [-2.48,1.12,-5,.46],[2.73,1.36,-5,.35]].map(([x,y,z,s],i) => {
    const cloud = group(scene,x,y,z);
    cloud.scale.setScalar(s);
    for (const [u,v,w,r] of [[-.56,0,.02,.38],[-.15,.17,-.2,.55],[.33,.08,0,.43],[.7,-.1,-.21,.31],[0,-.23,.12,.7]]) {
      const puff = ball(cloud,0xe0e7ff,u,v,w,r,r*(s<1?.55:.81),r);
      puff.material.emissive.setHex(0x545a82);
    }
    return (t:number) => cloud.position.x = x + .095*Math.sin(TAU*t + i);
  });

  const motes = Array.from({ length: 25 }, (_,i) => {
    const x = 3.16*Math.sin(i*2.4), y = .78 + 1.87*((i*.618)%1);
    const mote = ball(scene,0xfffffb,x,y,-2,.019);
    mote.material.emissive.setHex(0xfff9dd);
    return (t:number) => {
      mote.position.y = y + .09*Math.sin(TAU*t+i);
      mote.scale.setScalar(.005+.018*(.5+.5*Math.cos(TAU*t*2+i))**3);
    };
  });

  const r = new Rig();
  scene.add(r.stage);
  r.stage.traverse(o => { if (o instanceof Mesh && o.material.isMeshStandardMaterial) o.castShadow = true; });
  const { actor,body,left,right,tail } = r;
  const pitch = 1.04, gap = -1.04;
  const ice = new Color(0x8dc9ff), honey = new Color(0xffad21);
  const blue = new Color(0x547bec), orange = new Color(0xfa782c);
  const slabs = Array.from({length:11},(_,j) => {
    const i = j-7;
    const slab = group(scene);
    const base = box(slab,blue,0,-.235,0,1,.26,2.68,.09);
    const top = box(slab,ice,0,-.084,0,1,.168,2.68,.074);
    top.receiveShadow = true;
    const jewel = star(slab,0xffe479,0,-.223,1.36,.094);
    jewel.material.emissive.setHex(0xffc339);
    return (t:number,height:number) => {
      // Advance exactly one period during flight. Both ends have the same missing stone.
      const move = ease(.584,.866,t);
      slab.position.x = gap + (i + 4*move)*pitch;
      const scale = i === 0 ? ease(.265,.343,t)-ease(.753,.857,t) : 1;
      slab.visible = (i === 0 || i%4 !== 0) && scale > 0;
      slab.scale.setScalar(scale);
      slab.rotation.z = i === 0 ? .48*(1-scale) : 0;
      slab.position.y = i === 0 ? height + .18*(1-scale) : 0;
      const beat = .424 + Math.abs(i)*.038;
      const light = i === 0 ? 1-ease(.51,.688,t) : pulse(beat,beat+.045,beat+.152,t);
      top.material.color.copy(ice).lerp(honey,light);
      base.material.color.copy(blue).lerp(orange,light);
      top.material.emissive.copy(honey).multiplyScalar(light*.31);
      jewel.scale.setScalar(light);
    };
  });

  const penumbra = gradient(true,['#ffffff','#ffffffbd','#ffffff46','#ffffff00']);
  const shadows = [left,right,r.backLeft,r.backRight].map(foot => {
    const patch = new Mesh(new PlaneGeometry(.62,.56),new MeshBasicMaterial({
      map:penumbra, transparent:true, color:0x22438c, depthWrite:false,
    }));
    patch.rotation.x = -Math.PI/2;
    scene.add(patch);
    return (lift:number) => {
      const pt = foot.getWorldPosition(new Vector3());
      const onBlock = pt.x < -.52;
      const ground = onBlock ? lift : 0;
      patch.visible = !onBlock || pt.x < -.66;
      patch.position.set(pt.x,ground+.003,pt.z);
      patch.material.opacity = .59*(1-ease(.14,.45,pt.y-ground));
    };
  });
  const spark = star(scene,0xffc64c,0,0,0,.195);
  spark.material.emissive.setHex(0xffb619);
  const bloom = halo(0,0,0,1.35,0xffcb43);
  const light = new PointLight(0xffad36,1,3);
  scene.add(light);
  const dust = Array.from({length:30},(_,i) => {
    const dot = ball(scene,0xffcb47,0,0,0,.025);
    dot.material.emissive.setHex(0xffb22a);
    return dot;
  });
  const flares = [[1.15,2.58,.09],[-.6,2.84,.15],[-1.69,1.54,.23],
    [-1.48,.38,.411],[-.87,.65,.434],[1.72,.74,.49],[-2.12,.85,.52]].map(([x,y,beat])=>{
    const flare = star(scene,0xffd136,x,y,.94,.095);
    flare.material.emissive.setHex(0xffae32);
    return (t:number) => {
      const a = ease(beat,beat+.182,t);
      flare.position.y = y+.37*a;
      flare.rotation.z = -2*a;
      flare.scale.setScalar(Math.sin(a*Math.PI));
    };
  });

  function pose(t:number) {
    r.reset(t);
    const reach = ease(.186,.34,t)-ease(.437,.56,t);
    const lift = .259*(ease(.19,.335,t)-ease(.34,.427,t));
    const press = pulse(.34,.427,.545,t);
    const squat = pulse(.49,.555,.59,t) + pulse(.866,.892,.962,t);
    const jump = Math.max(0,1-((t-.725)/.141)**2);
    const flick = pulse(.005,.068,.152,t);
    actor.position.set(.535-.085*reach,.61*jump,0);
    actor.rotation.y += .17*jump-.08*reach;
    body.position.set(-.082*reach,.977-.104*press-.145*squat+.018*Math.sin(TAU*t),0);
    body.rotation.z = .103*press-.091*lift-.044*jump;
    body.rotation.x += .095*reach-.09*jump;
    tail.position.x = .36;
    tail.rotation.y = .21;
    tail.rotation.z += .32*flick-.19*jump+.24*squat;
    tail.rotation.x += .33*press-.35*jump;
    left.position.x -= .464*reach+.08*jump;
    left.position.z += .17*reach+.14*jump;
    left.position.y += lift + .17*jump;
    left.rotation.set(-.6*lift-.65*jump,b2Angle,.39*reach);
    right.rotation.y = b2Angle;
    right.position.x -= .12;
    right.position.y += .12*jump;
    right.position.z -= .14*jump;
    r.backLeft.position.y += .14*jump;
    r.backRight.position.y += .09*jump;
    r.backRight.position.z -= .21*jump;
    r.lookX = .98*pulse(.01,.074,.159,t)-.92*pulse(.145,.27,.55,t)-.54*jump;
    r.lookY = .98*pulse(.01,.13,.259,t)-.96*pulse(.263,.38,.56,t);
    r.open = .48*pulse(.042,.15,.298,t)+.79*jump;
    r.blush = .63+.35*jump;
    r.lids = Math.max(pulse(.444,.464,.488,t),ease(.635,.682,t)-ease(.766,.821,t));
    r.smile = 1.12-.92*pulse(.152,.306,.449,t);
    r.finish();
    r.stage.updateMatrixWorld();
    return lift;
  }
  pose(.068);
  const origin = tail.localToWorld(new Vector3(.5,.63,0));
  const arc = new CubicBezierCurve3(origin,new Vector3(.82,3.34,.3),
    new Vector3(-1.86,3.26,1),new Vector3(gap,.49,.9));
  return (t:number) => {
    const lift = pose(t);
    shadows.forEach(f=>f(lift));
    clouds.forEach(f=>f(t));
    slabs.forEach(f=>f(t,lift));
    flares.forEach(f=>f(t));
    motes.forEach(f=>f(t));
    const fly = (t-.068)/.24;
    const size = ease(.006,.076,t)-ease(.265,.34,t);
    arc.getPoint(Math.max(0,Math.min(1,fly)),spark.position);
    spark.scale.setScalar(size);
    spark.rotation.z = -7*fly;
    bloom.position.copy(spark.position);
    bloom.position.z += .16;
    bloom.material.opacity = size;
    light.position.copy(spark.position);
    light.intensity = 1.1*size;
    dust.forEach((dot,i)=>{
      const u = fly-i*.011;
      dot.visible = u>0 && u<1;
      if (!dot.visible) return;
      arc.getPoint(u,dot.position);
      dot.scale.setScalar(.043*(1-i/dust.length)*(1-ease(.88,1,u)));
    });
    renderer.render(scene,camera);
    return renderer.domElement.toDataURL().split(',')[1];
  };
}
