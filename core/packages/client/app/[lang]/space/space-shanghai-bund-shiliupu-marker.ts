import { CatmullRomCurve3, CircleGeometry, Quaternion, TubeGeometry, Vector3 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { roundedPlan, wordmark } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { box, type Shiliupu } from './space-shanghai-bund-shiliupu-kit';
import { frontage, quay } from './space-shanghai-bund-shiliupu-plan';

const angle=.795;
export const marker:[number,number]=[-719.5,2390.5];

// A mooring horn on a broad square cap, not a clock. The two characters
// are stacked inside one cell. Each of the four faces also reads 16 / XVI.
export function mooringPost({m,g}:Shiliupu,font:Font) {
  const y=quay+.83;
  const f=frontage(...marker,angle);
  const plinth=roundedPlan(f,1.61,1.61,5.7,28);
  const top=y+6.53;
  g.extrude({points:plinth},y-.084,.362,m.stone.material);
  g.extrude({points:roundedPlan(f,1.53,1.53,6,28)},y+.278,.053,m.patina.material);
  box(m.bronze,f,0,y+3.397,0,2.116,6.18,2.116,false);
  box(m.patina,f,0,y+2.496,0,2.327,.099,2.327);
  box(m.dark,f,0,top-.098,0,2.344,.116,2.344);
  g.extrude({points:roundedPlan(f,2.059,2.059,6,44)},top-.046,.185,m.bronze.material);
  g.extrude({points:roundedPlan(f,2.001,2.001,6,44)},top+.139,.035,m.patina.material);

  for(let i=0;i<4;i++) {
    const face=frontage(...marker,angle+i*Math.PI/2);
    const pitch=.477;
    const cell=(u:number,v:number,z:number)=>face(u,y+.457+pitch*v,z);
    for(let row=0;row<12;row++) {
      for(let col=0;col<4;col++) {
        if(col>=1 && col<=2 && (row%4===1 || row%4===2)) continue;
        const u=(col-1.5)*pitch,v=row+.5;
        const a=cell(u-pitch*.47,v-.47,1.07),b=cell(u+pitch*.47,v-.47,1.07);
        const c=cell(u+pitch*.47,v+.47,1.07),d=cell(u-pitch*.47,v+.47,1.07);
        m.patina.quad(a,b,c,d);
        const inset=[cell(u,v-.439,1.102),cell(u+.212,v,1.102),
          cell(u,v+.439,1.102),cell(u-.212,v,1.102)];
        const bead=[cell(u,v-.376,1.106),cell(u+.181,v,1.106),
          cell(u,v+.376,1.106),cell(u-.181,v,1.106)];
        for(let j=0;j<4;j++) {
          const k=(j+1)%4;
          m.patina.quad(inset[j],inset[k],bead[k],bead[j]);
          m.bronze.triangle(bead[j],bead[k],cell(u,v,1.154));
          const p=[a,b,c,d][j];
          m.bronze.triangle(p,inset[j],inset[(j+3)%4]);
        }
      }
    }
    for (let row=0;row<3;row++) {
      const h=y+.457+pitch*(row*4+2);
      box(m.patina,face,0,h,1.078,.937,.937,.045);
      box(m.bronze,face,0,h,1.112,.886,.886,.048);
      const legend=(text:string,centre:number,width:number,height:number)=>
        wordmark(g,face,font,text,[0,centre,1.135],width,height,m.letters.material,
          {weight:0,depth:.081,curveSegments:2,spacing:.025});
      if(row===0) legend('XVI',h,.76,.535);
      if(row===1) legend('16',h,.763,.515);
      if(row===2) {legend('十',h+.185,.625,.33);legend('六',h-.191,.625,.334);}
    }
  }

  // A cast, bent terminal with a sealed, inclined end and a three-strand
  // mooring line dropping over the edge to a coil below the relief.
  const curve=(v:Vec3[])=>new CatmullRomCurve3(v.map(p=>new Vector3(...p)));
  const horn=curve([f(0,top+.071),f(0,top+.88),f(-.133,top+1.378),f(-.572,top+1.789)]);
  g.add(new TubeGeometry(horn,16,.51,16,false),m.dark.material);
  const cap=new CircleGeometry(.51,16);
  cap.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,0,1),horn.getTangent(1)));
  g.add(cap,m.patina.material,horn.getPoint(1).toArray());
  const route=curve([f(.246,top+.298,.434),f(.552,top+.278,.853),
    f(.584,top+.258,1.916),f(.587,top+.124,2.111),f(.593,top-.242,2.125),
    f(.602,y+3.34,1.839),f(.611,y+.887,1.651),f(.613,y+.379,1.585),
    f(.765,y+.353,1.413),f(1.266,y+.361,1.209),f(1.356,y+.364,.695)]);
  const divisions=128,frames=route.computeFrenetFrames(divisions,false);
  for(let j=0;j<3;j++) {
    const path=route.getSpacedPoints(divisions).map((v,i)=>{
      const a=(i/5+j/3)*2*Math.PI;
      return v.addScaledVector(frames.normals[i],.03*Math.cos(a))
        .addScaledVector(frames.binormals[i],.03*Math.sin(a));
    });
    g.add(new TubeGeometry(new CatmullRomCurve3(path),divisions,.029,4,false),
      j===1?m.bronze.material:m.patina.material);
  }
}
