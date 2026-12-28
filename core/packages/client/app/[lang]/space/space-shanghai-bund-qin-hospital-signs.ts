import { ShapeGeometry, type Material } from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Hospital } from './space-shanghai-bund-qin-hospital-kit';

// Monument and hospital names use the letterforms on the local street.
// Draw only the strokes missing from the city font, without a second atlas.
const strokes:Record<string,number[][]>={
  首:[[5,20,7,16.8],[15,20,13,16.8],[1,16.3,19,16.3],[9.8,16,8.1,13.4],
    [4,.4,4,13.3,16,13.3,16,.4],[4,9.5,16,9.5],[4,5.6,16,5.6],[4,1.6,16,1.6]],
  医:[[18.8,18.3,2.2,18.3,2.2,1.5,19.2,1.5],[8.1,17,5.4,11.4],[7,14.2,17,14.2],
    [11.8,14,11.3,10.2,10,7.3,7.8,5.1,4.8,3.7],[4.2,9.4,18.2,9.4],[12.1,9.1,14.4,5.7,18,3.7]],
  疗:[[1,15,3.4,10.9],[.3,5.4,4.2,8.2],[4.3,17.1,19.4,17.1],[10,20,12.4,17.2],
    [4.8,17,4.8,10.5,4,5.9,2.2,1.2],[7.2,13.4,17.5,13.4,12.9,9.4,12.9,1.5,9.2,1.5]],
  容:[[8.4,20,11,17.3],[2,13.6,2,17.3,18,17.3,18,13.6],[7.7,15.5,3.4,11.9],[12.5,15.6,16.9,12.2],
    [10,13.1,6.2,9.1,.4,6.7],[9.9,13.2,14,9.3,19.4,6.9],[4.9,.3,4.9,7.4,15.1,7.4,15.1,.3],[5,1.4,15,1.4]],
  黃:[[1,17.6,19,17.6],[6.5,19.8,6.5,14],[13.4,19.8,13.4,14],[.9,13.7,19.2,13.7],
    [4,11,16,11,16,4.1,4,4.1,4,11],[10,13.6,10,4.1],[4,7.6,16,7.6],[7,3,1.3,.7],[13,3,18.8,.7]],
  碼:[[.4,17.8,7.4,17.8],[4.4,17.7,3.2,12,.6,8.6],[2.6,2.4,2.6,11.1,6.6,11.1,6.6,3.3,2.6,3.3],
    [18.8,18.7,9,18.7,9,7.7,18.7,7.7,17.9,1.2,16,.9],[13.5,18.4,13.5,7.7],
    [9,15.1,18,15.1],[9,11.3,18,11.3],[9,6,7.7,1.4],[11,6,11,2.3],[13.1,6,13.8,2.7],[15.4,6,16.3,3.8]],
  頭:[[.3,17.9,9.2,17.9],[1.5,14.1,8,14.1,8,8.8,1.5,8.8,1.5,14.1],[2,7.1,3.1,3.7],[7.6,7.1,6,3.7],
    [.4,2.6,9.1,4],[10,18.4,19.7,18.4],[15,18.4,13.8,15.5],[11.2,4.4,11.2,15.5,18.4,15.5,18.4,4.4,11.2,4.4],
    [11.2,12,18.4,12],[11.2,8.1,18.4,8.1],[13.6,3.7,9.2,.5],[16.5,3.8,19.6,.8]],
};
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
