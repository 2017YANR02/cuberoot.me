import { createWaveField } from '@cuberoot/app-ui/wave-field';
import * as THREE from 'three';

// A metre-scale patch uses the same fixed-step gravity and capillary solver
// as the home pool. It runs only in wet weather, only near the surface.
// The field is in river coordinates, so moving the camera never drags drops.
export class RiverRain {
  private readonly field;
  private readonly pixels;
  readonly texture;
  private readonly envelope;
  private sequence = 0;
  private untilDrop = 0;
  private debt = 0;

  constructor(private readonly size: number) {
    this.field = createWaveField(size, size, { damping:.965 });
    this.envelope = Float32Array.from({length:size},(_,i)=>
      THREE.MathUtils.smoothstep(Math.min(i, size-1-i), 0, size*.1));
    this.pixels = new Uint8Array(size*size*2);
    this.pixels.fill(128);
    const texture=this.texture=new THREE.DataTexture(this.pixels,size,size,THREE.RGFormat);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.magFilter=THREE.LinearFilter;
    texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.needsUpdate=true;
  }

  update(dt:number, rain:number) {
    const {size,field,pixels,envelope}=this;
    this.debt+=dt;
    if (this.debt<1/40) return;
    const step=Math.min(this.debt,.1);
    this.debt=0;
    this.untilDrop-=step;
    while (this.untilDrop<=0) {
      // Deterministic positions. Pausing and taking a photo conserves phase.
      const n=++this.sequence;
      const x=(n*.754877666)%1, z=(n*.569840291)%1;
      field.drop(x*size,z*size,.52+.34*Math.sin(n*4.72));
      this.untilDrop+=(1+.35*Math.sin(n*1.039))/(rain*size*size*.004);
    }
    const {stride,pad}=field;
    const h=field.advance(step*.78);
    for (let z=0,i=0;z<size;z++) {
      let j=(z+pad)*stride+pad;
      for(let x=0;x<size;x++,j++) {
        const scale=240*envelope[x]*envelope[z];
        pixels[i++]=THREE.MathUtils.clamp(Math.round(128+scale*(h[j+1]-h[j-1])),0,255);
        pixels[i++]=THREE.MathUtils.clamp(Math.round(128+scale*(h[j+stride]-h[j-stride])),0,255);
      }
    }
    this.texture.needsUpdate=true;
  }

  dispose() { this.texture.dispose(); }
}
