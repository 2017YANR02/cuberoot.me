import * as THREE from 'three';
import type { BundJourney } from './space-bund-journey';

// A single rear-facing camera feeds three cropped, horizontally reversed
// views. Rendering it separately from the post stack keeps the windshield
// at full frame rate and leaves the passenger free to turn their head.
export class PassengerDisplays {
  private readonly camera = new THREE.PerspectiveCamera(35, 2.8, .25, 238);
  private readonly rear = new THREE.WebGLRenderTarget(448, 160, { type: THREE.HalfFloatType });
  private readonly canvas = document.createElement('canvas');
  private readonly map = new THREE.CanvasTexture(this.canvas);
  private stamp = -Infinity;
  private readonly previous = new THREE.Vector3();

  constructor(private car: THREE.Group) {
    this.camera.userData.spaceRearView = true;
    const mirror = (x:number, y:number, z:number, yaw:number, w:number, h:number, offset:number) => {
      const r = h*.132;
      const shape = new THREE.Shape();
      shape.moveTo(r,0);
      shape.lineTo(w-r,0); shape.quadraticCurveTo(w,0,w,r);
      shape.lineTo(w,h-r); shape.quadraticCurveTo(w,h,w-r,h);
      shape.lineTo(r,h); shape.quadraticCurveTo(0,h,0,h-r);
      shape.lineTo(0,r); shape.quadraticCurveTo(0,0,r,0);
      const geometry = new THREE.ShapeGeometry(shape,5);
      const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
      const scale = x === 0 ? .654 : .496;
      for (let i=0;i<p.count;i++) {
        uv.setXY(i, .5 - offset - (p.getX(i)/w-.5)*scale, .482+(p.getY(i)/h-.5)*scale*2.8*h/w);
      }
      geometry.translate(-w*.5,-h*.5,0);
      const face = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:this.rear.texture,color:0xe2efff}));
      face.position.set(x||.004,y,z); face.rotation.y=yaw;
      face.translateZ(x===0?.0098:.0248);
      car.add(face);
    };
    mirror(0,1.386,-.44,-.22,.217,.055,0);
    for (const s of [-1,1]) mirror(s*1.044,1.027,-.582,-s*.269,.208,.103,s*.214);

    this.canvas.width=600; this.canvas.height=320;
    this.map.colorSpace=THREE.SRGBColorSpace;
    this.map.generateMipmaps=false;
    this.map.minFilter=THREE.LinearFilter;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(.294,.156),new THREE.MeshBasicMaterial({map:this.map}));
    panel.position.set(0,.948,-.376);
    car.add(panel);
  }

  // Draw the actual lane samples in the car's moving frame. A single map
  // follows bends, U-turns and jumps to stops without fetching map tiles.
  private directions(ride:BundJourney) {
    const c=this.canvas.getContext('2d');
    if (!c) return;
    const { path, speed, metres }=ride.instruments;
    c.fillStyle='#0b1c2b'; c.fillRect(0,0,600,320);
    c.save();
    c.translate(194,226);
    c.rotate(ride.rotation.y);
    c.scale(2.2,2.2);
    c.translate(-ride.base.x,-ride.base.z);
    c.strokeStyle='#1e3948'; c.lineWidth=1;
    c.beginPath();
    const x=32*Math.round(ride.base.x/32),z=32*Math.round(ride.base.z/32);
    for (let i=-256;i<=256;i+=32) {
      c.moveTo(x-256,z+i); c.lineTo(x+256,z+i);
      c.moveTo(x+i,z-256); c.lineTo(x+i,z+256);
    }
    c.stroke();
    c.lineCap='round'; c.lineJoin='round';
    c.beginPath();
    for (const {p} of path) c.lineTo(p.x,p.z);
    c.lineWidth=15; c.strokeStyle='#275776'; c.stroke();
    c.lineWidth=6; c.strokeStyle='#63dcf6'; c.stroke();
    c.restore();
    c.fillStyle='#eafaff';
    c.beginPath(); c.moveTo(194,195); c.lineTo(218,245); c.lineTo(194,236); c.lineTo(170,245); c.closePath(); c.fill();
    c.fillStyle='#102636'; c.fillRect(393,0,207,320);
    c.fillStyle='#f7fdff'; c.textAlign='center';
    c.font='600 86px system-ui'; c.fillText(String(speed),496,114);
    c.fillStyle='#97d8e6'; c.font='500 29px system-ui'; c.fillText('km/h',496,158);
    c.fillStyle='#284555'; c.fillRect(424,190,146,3);
    c.fillStyle='#a6e7f5'; c.font='500 36px system-ui';
    c.fillText(metres>=1000 ? (metres/1000).toFixed(2)+' km' : metres+' m',496,266);
    this.map.needsUpdate=true;
  }

  update(time:number, ride:BundJourney, renderer:THREE.WebGLRenderer, scene:THREE.Scene) {
    if (time-this.stamp<147 && this.previous.distanceToSquared(ride.base)<4) return;
    this.stamp=time;
    this.previous.copy(ride.base);
    this.directions(ride);
    this.camera.position.set(0,1.308,1.34).applyQuaternion(this.car.quaternion).add(this.car.position);
    this.camera.quaternion.copy(this.car.quaternion);
    this.camera.rotateY(Math.PI);
    this.camera.rotateX(-.067);
    const target=renderer.getRenderTarget();
    const shadows=renderer.shadowMap.needsUpdate;
    const visible=this.car.visible;
    try {
      // Do not render a mirror into its own framebuffer or consume a shadow
      // refresh requested by the main view.
      this.car.visible=false;
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(this.rear);
      renderer.clear();
      renderer.render(scene,this.camera);
    } finally {
      renderer.setRenderTarget(target);
      this.car.visible=visible;
      renderer.shadowMap.needsUpdate=shadows;
    }
  }

  dispose() {
    this.rear.dispose();
    this.map.dispose();
  }
}
