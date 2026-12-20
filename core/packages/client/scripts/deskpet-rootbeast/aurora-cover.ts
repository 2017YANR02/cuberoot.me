// Wide cover of the gallery's Aurora scene. Keep the solved cube, gaze,
// mountains and snow from the live shot. Frame a wider valley for the title.
import {
  Color, ConeGeometry, Mesh, PlaneGeometry, ShaderMaterial,
} from 'three';
import { ball, group, mesh } from '../../lib/rootbeast3d/kit';
import type { buildScene } from '../../lib/rootbeast3d/scene';

export function cover(view: ReturnType<typeof buildScene>, narrow: boolean) {
  const {scene,camera} = view;
  view.pose(.63);
  const width = narrow ? 6.9 : 13.6, height = narrow ? 4.4 : 3.57;
  const shift = narrow ? 1.34 : 3.04;
  camera.left = -width/2 - shift;
  camera.right = width/2 - shift;
  camera.top = height/2;
  camera.bottom = -height/2;
  camera.updateProjectionMatrix();
  // Only the circular night backdrop is replaced for this panoramic lens.
  const stage = scene.children[0];
  stage.children[1].visible = false;
  const sky = new Mesh(new PlaneGeometry(32,14),new ShaderMaterial({
    uniforms:{frame:{value:[width,height,shift]}},
    vertexShader:`
      varying vec2 pt;
      void main(){ pt=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`
      varying vec2 pt;
      uniform vec3 frame;
      float hash(vec2 uv){vec3 p = fract(vec3(uv.xyx)*vec3(.1031,.103,.0973));
        p += dot(p,p.yzx + 33.33);
        return fract((p.x+p.y)*p.z);}
      void main(){
        float x=pt.x, y=pt.y;
        float u=(x+frame.z)/frame.x+.5;
        vec3 c=mix(vec3(.025,.021,.155),vec3(.29,.43,.95),exp(-abs(y-.16)*.86));
        float ribbon = y-2.08-.53*cos(x*1.24+.3)-.29*sin(x*1.77+.54);
        float rays = .91+.035*sin(x*45.)+.043*sin(x*27.)+.028*sin(x*201.);
        c+=vec3(.018,.85,.63)*rays*exp(-abs(ribbon)*(ribbon<0.?12.:1.88));
        c+=vec3(.04,.37,.89)*exp(-abs(ribbon-.24)*3.1);
        c+=vec3(.46,.14,.8)*exp(-abs(ribbon-.54)*3.65);
        vec2 cell = vec2(x,y)*3.5;
        vec2 delta = fract(cell)-vec2(.16+.68*hash(floor(cell)),.17+.66*hash(floor(cell)+8.4));
        float lum = pow(hash(floor(cell)+33.),4.);
        c+=vec3(1.,.92,.71)*lum*(1.-smoothstep(.02,.074,length(delta))) * 2.;
        c+=vec3(.67,.81,1.)*lum*exp(-length(delta)*8.)*.55;
        c*=.33+.67*smoothstep(.16,.65,u);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.position.z = -5;
  scene.add(sky);
  for (let i=0;i<23;i++) {
    const x = -11 + .69*i;
    const height = 1.19+.45*Math.cos(i*3.336)+.17*Math.sin(i);
    const peak = group(scene,x,-.4,-2.8);
    peak.rotation.y = i;
    mesh(peak,new ConeGeometry(.93,height,6),0x384888,0,height*.5,0);
    mesh(peak,new ConeGeometry(.245,.26*height,6),0x92bbff,0,height*.87,0);
  }
  for (const side of [-1,1]) {
    for (let i=0;i<10;i++) {
      const tree = group(scene,side*(1.82+i*.26),-.16,-.4-.42*Math.cos(i));
      tree.scale.setScalar(.64+.28*Math.sin(i*7.9)+.096*i);
      for(let j=0;j<3;j++) {
        const w = .35-.05*j, y = .28+j*.22;
        mesh(tree,new ConeGeometry(w,.56,8),0x123467,0,y,0);
        mesh(tree,new ConeGeometry(w*.81,.46,8),0x93ccfc,0,y+.084,0);
      }
    }
    ball(scene,0x96c9f2,side*3.4,-.42,-.35,8,.46,1.2);
    ball(scene,0xeaf7ff,side*3.1,-.53,1.77,8,.43,1.2);
  }
  ball(scene,0xacd5ff,0,-.81,0,22,.64,3.2);
  for(let i=0;i<64;i++) {
    const x = Math.cos(i*7.3)*5;
    if(Math.abs(x)<1.34) continue;
    const flake = ball(scene,0xdbfbff,x,1.54+1.52*Math.sin(i*3.87),1.4+Math.sin(i),.012+.016*Math.cos(i)**4);
    flake.material.emissive.copy(new Color(0x92ceff));
  }
}
