import * as THREE from 'three';
import type { Weather } from './space-state';
import { PlazaMist } from './space-xuhui-mist';
import { finishWestBund } from './space-xuhui-finishes';
import { WestBundWater } from './space-xuhui-water';

// The skyline and other districts do not need the plant atlas or the
// garden light bake. Create texture handles with the material but start
// reading the local files only when its detailed shader is first drawn.
export class WestBundRuntime {
  private field?:THREE.Texture;
  private atlas?:THREE.Texture;
  private loading=false;
  private disposed=false;
  private water:WestBundWater;
  private mist:PlazaMist;
  private wind={value:new THREE.Vector2(0,.2)};
  constructor(narrow:boolean,private redraw:()=>void,root:THREE.Group) {
    this.mist=new PlazaMist(root,narrow);
    this.water=new WestBundWater(narrow);
  }
  private sky() {
    if(!this.field){
      this.field=new THREE.TextureLoader().load('/assets/space/shanghai-v1/xuhui-light-v1.png?v=20261225-5',t=>this.loaded(t));
      this.field.flipY=false;
    }
    return this.field;
  }
  private loaded(t:THREE.Texture) {
    if(this.disposed)t.dispose();
    else this.redraw();
  }
  bind(m:THREE.MeshStandardMaterial,key:string) {
    finishWestBund(m,key,()=>{
      if(!this.atlas){
        this.atlas=new THREE.Texture();
        this.atlas.flipY=false;
        this.atlas.colorSpace=THREE.SRGBColorSpace;
      }
      return this.atlas;
    },()=>this.sky(),this.wind);
    if(m.map) {
      // In the editable Blender scene the exact same atlas is packed.
      // Use the GLB sampler directly and avoid a second fetch.
      m.map.anisotropy=4;
      if(m.map===this.atlas){
        const compile=m.onBeforeCompile;
        m.onBeforeCompile=(s,r)=>{
          if(!this.loading){
            this.loading=true;
            const atlas=this.atlas!;
            new THREE.ImageLoader().load('/assets/space/shanghai-v1/xuhui-botany-v1.png',image=>{
              atlas.image=image;atlas.needsUpdate=true;
              this.loaded(atlas);
            });
          }
          compile.call(m,s,r);
        };
      }
    }
    if(key==='xuhui-pool-v1'||key==='xuhui-deck-v1')this.water.bind(m,key==='xuhui-deck-v1');
  }
  weather(storm:boolean,windy:boolean,weather:Weather,night:number) {
    this.mist.weather(weather,night);
    this.wind.value.y=storm?.94:windy?.56:.19;
  }
  update(camera:THREE.PerspectiveCamera,time:number,elapsed:number,travelling:boolean){
    this.wind.value.x=elapsed;
    this.mist.update(camera.position,elapsed,this.wind.value.y);
    this.water.update(camera,time,elapsed,travelling);
  }
  dispose(){
    this.disposed=true;
    this.atlas?.dispose();this.field?.dispose();this.water.dispose();
  }
}
