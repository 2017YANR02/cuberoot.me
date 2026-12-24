import * as THREE from 'three';
import { type Face } from './space-shanghai-block';
import { type House } from './space-bund-broadway-wall';

// Pen positions and stroke widths in a 100-unit signwriter's square.
// The individual raised strokes on the canopy have markedly different
// heights and slants. They read quite differently from the typeset name.
type Stroke = [x:number,y:number,width:number][];
const strokes: Record<string,Stroke[]> = {
  上:[
    [[46,27,2],[51,35,16],[49,51,17],[48,73,12],[47,90,10]],
    [[47,68,8],[60,62,14],[68,66,19],[68,74,9],[64,77,2]],
    [[8,81,3],[13,89,8],[31,93,6],[58,91,6],[84,88,8],[95,90,3]],
  ],
  海:[
    [[56,3,1],[50,20,5],[38,41,3]],
    [[37,39,1],[37,49,4],[32,65,5],[30,84,6],[33,93,2]],
    [[76,21,1],[67,25,5],[56,34,5],[42,49,3]],
    [[43,48,2],[50,49,4],[65,44,4],[74,43,2]],
    [[55,45,2],[46,57,4],[39,69,4],[36,79,3]],
    [[46,57,2],[61,51,4],[72,54,4],[72,71,4],[66,84,6],[57,90,5],[46,88,2]],
    [[61,50,1],[61,56,3],[56,59,4]],
    [[2,65,3],[9,66,6],[31,67,4],[62,65,4],[84,62,5],[98,60,6]],
    [[6,68,1],[22,73,3],[44,82,4],[54,87,3]],
    [[27,94,1],[34,98,3],[45,93,4],[63,78,4],[79,72,3]],
    [[45,78,2],[49,71,4],[60,69,2]],
    [[63,67,2],[69,70,3],[76,79,4]],
  ],
  大:[
    [[45,18,2],[50,25,11],[51,41,14],[44,58,11],[31,83,10],[25,95,4]],
    [[12,53,4],[21,51,10],[46,48,12],[74,44,12],[84,40,2]],
    [[51,54,3],[61,68,6],[68,78,13],[65,84,7],[59,85,2]],
  ],
  厦:[
    [[35,16,1],[40,8,4],[49,8,4],[67,12,2]],
    [[38,17,3],[47,16,4],[61,12,4],[70,11,2]],
    [[37,15,3],[32,39,4],[26,64,4],[15,86,5],[3,93,2]],
    [[37,33,2],[46,31,4],[58,27,6],[67,25,2]],
    [[53,20,1],[48,33,4],[45,40,2]],
    [[36,41,2],[38,51,4],[42,61,3]],
    [[37,40,2],[48,36,4],[60,37,3],[61,49,4],[58,62,3]],
    [[38,46,2],[47,44,4],[57,45,2]],
    [[40,54,3],[47,52,3],[57,52,2]],
    [[42,60,2],[49,58,4],[60,59,2]],
    [[49,56,1],[42,66,3],[33,80,3],[27,88,2]],
    [[42,66,2],[50,63,4],[58,64,5],[63,72,4],[59,81,4],[49,85,4],[35,83,2]],
    [[9,62,2],[19,62,4],[38,70,3],[57,79,4],[76,86,6],[89,89,9],[96,87,2]],
  ],
};

export function signature(h: House, face: Face, name: string, gold: THREE.Material) {
  const xyz:number[]=[],uv:number[]=[],tri:number[]=[];
  const profile=10;
  for (const [letterIndex,letter] of [...name].entries()) {
    const x=(letterIndex-1.5)*2.093;
    for (const [line,path] of strokes[letter].entries()) {
      const points=path.map(([u,v,r])=>new THREE.Vector3(x+(u-50)*.01761,6.152+(50-v)*.01732,r*.0088));
      const curve=new THREE.CatmullRomCurve3(points);
      const steps=3*(path.length-1);
      const depth=2.51+line*.001;
      const start=xyz.length/3;
      for (let i=0;i<=steps;i++) {
        const p=curve.getPoint(i/steps), t=curve.getTangent(i/steps);
        const ratio=Math.max(.006,p.z)/Math.hypot(t.x,t.y);
        for (let j=0;j<profile;j++) {
          const a=j*Math.PI*2/profile, w=ratio*Math.cos(a);
          const d=.026+Math.min(.068,p.z*.53);
          xyz.push(...face(p.x-t.y*w,p.y+t.x*w,depth+d*Math.sin(a)));
          uv.push(i/steps,j/profile);
          if (i===steps) continue;
          const u=start+profile*i+j, v=start+profile*i+(j+1)%profile;
          tri.push(u,v,u+profile,v,v+profile,u+profile);
        }
      }
      for (const i of [0,steps]) {
        const centre=xyz.length/3, p=curve.getPoint(i/steps);
        xyz.push(...face(p.x,p.y,depth));
        uv.push(i/steps,.5);
        for (let j=0;j<profile;j++) {
          const a=start+profile*i+j,b=start+profile*i+(j+1)%profile;
          if (i===0) tri.push(centre,b,a);
          else tri.push(centre,a,b);
        }
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(tri);
  geometry.computeVertexNormals();
  h.g.add(geometry,gold);
}
