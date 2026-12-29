// Regenerate the portrait and three plan poses from the official B2 pet rig.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '../../../..');
const { build } = createRequire(root + '/core/package.json')('esbuild');
const { chromium } = createRequire(root + '/core/packages/client/package.json')('@playwright/test');
const source = `import {WebGLRenderer,ImageLoader,SRGBColorSpace} from 'three';
import {buildScene} from './scene.ts';
import {gestures} from './gestures.ts';
import {paint} from './rig.ts';
import coat from '../../public/deskpet/rootbeast/coat.png';
export async function make(size){
 paint.image=await new ImageLoader().loadAsync(coat);
 paint.colorSpace=SRGBColorSpace;paint.anisotropy=4;paint.needsUpdate=true;
 const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(size,size,false);
 const out=document.createElement('canvas');
 out.width=size*4;out.height=size;
 const c=out.getContext('2d');
 for(let idx=0;idx<4;idx++){
 const plan=idx!==0;
 const view=buildScene('idle',false,rig=>{
   const move=gestures('idle',rig);
   return t=>{
    move(t);
    if(!plan)return;
    rig.actor.rotation.y=Math.PI;
    rig.body.rotation.y=0;
    rig.body.rotation.x=-.055;
    rig.tail.rotation.set(-1.23,Math.PI,-.04,'YXZ');
    rig.tail.position.set(.29,.75,-.82);

    for (const [side,paw] of [[-1,rig.left],[1,rig.right]]){
      const tap=(idx===2&&side===1)||(idx===3&&side===-1);
      paw.position.set(side*.48,tap?.62:.4,tap?1.17:1.02);
      paw.rotation.y=.025*side;
      paw.rotation.x=tap?-.72:-.48;
    }
   };
 });
 view.pose(.65,plan ? 0 : -.286, plan ? Math.PI/2-.001 : .126);
 if (!plan) view.camera.zoom=1.12;
 if (plan) {view.camera.zoom=1.23;view.camera.position.z=-.05;view.scene.traverse(n=>{if(n.material?.isShaderMaterial)n.visible=false;});}
 view.camera.updateProjectionMatrix();
 renderer.render(view.scene,view.camera);
 c.drawImage(renderer.domElement,idx*size,0);
 view.dispose();
 }
 renderer.dispose();
 return out.toDataURL();
}`;
const {
  outputFiles: [module],
} = await build({
  stdin: { resolveDir: root + '/core/packages/client/lib/rootbeast3d', contents: source },
  loader: { '.png': 'dataurl' },
  platform: 'browser',
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Pet',
});
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: module.text });
  const result = await page.evaluate(() => Pet.make(168));
  fs.writeFileSync(resolve(import.meta.dirname, 'worker-b2.png'), Buffer.from(result.split(',')[1], 'base64'));
} finally {
  await browser.close();
}
