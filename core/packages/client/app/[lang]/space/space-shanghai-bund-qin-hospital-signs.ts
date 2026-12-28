import artwork from './space-shanghai-bund-qin-hospital-signs.json';
import { ShapeGeometry, type Material } from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Hospital } from './space-shanghai-bund-qin-hospital-kit';

// Monument and hospital names use the letterforms on the local street.
// Draw only the strokes missing from the city font, without a second atlas.
const strokes:Record<string,number[][]>= artwork.strokes;
export function label(k:Hospital,f:Face,mat:Material,text:string,[u,y,d]:Vec3,w:number,h:number){
  const ink=k.batch(mat),font=k.font;
  const pitch=w/text.length;
  for(const [i,ch] of [...text].entries()){
    if(ch===' ')continue;
    const x=u+(i-(text.length-1)*.5)*pitch;
    const paths=strokes[ch];
    if(paths){
      for(const path of paths)for(let j=2;j<path.length;j+=2){
        const a=path[j-2],b=path[j-1],dx=path[j]-a,dy=path[j+1]-b;
        const t=.802/Math.hypot(dx,dy);
        const point=(p:number,q:number)=>f(x+(a-10+dx*p-dy*t*q)*.043*pitch,
          y+(b-10+dy*p+dx*t*q)*.047*h,d);
        ink.quad(point(-t*.52,-1),point(1+t*.52,-1),point(1+t*.52,1),point(-t*.52,1));
      }
      continue;
    }
    if(!font.data.glyphs[ch])throw Error('Missing Warehouse B sign glyph '+ch);
    const geo=new ShapeGeometry(font.generateShapes(ch,1),3);
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox!,v=geo.attributes.position,idx=geo.index!;
    const height=ch==='.'?.16*h:/[a-z]/.test(ch)?.818*h:h;
    const width=Math.min(pitch*.892,height*(max.x-min.x)/(max.y-min.y)*1.223);
    const point=(j:number)=>f(x+((v.getX(idx.getX(j))-min.x)/(max.x-min.x)-.5)*width,
      y-.5*h+height*(v.getY(idx.getX(j))-min.y)/(max.y-min.y),d);
    for(let j=0;j<idx.count;j+=3){
      const a=point(j),b=point(j+1),c=point(j+2);
      const dx=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const dz=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]);
      if(Math.hypot(dx,dz)>4e-8)ink.triangle(a,b,c);
    }
    geo.dispose();
  }
}
