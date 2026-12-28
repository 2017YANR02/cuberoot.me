import * as THREE from 'three';
import { onFace, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { RiverHotel } from './space-shanghai-bund-river-hotel-kit';

export function mark(k: RiverHotel, f: Face, label: string, at: Vec3, w: number, h: number, mat=k.m.sign, depth=.044) {
  if (h<.403) {
    // Fine lettering on a metal backplate needs no concealed return.
    const shape=new THREE.ShapeGeometry(k.font.generateShapes(label,1),2);
    shape.computeBoundingBox();
    const size=shape.boundingBox!.getSize(new THREE.Vector3());
    shape.center().scale(w/size.x,h/size.y,1);
    // The font contains straight runs sampled as Beziers. Remove
    // slivers in the glyph plane before the metre-space rotation.
    const p=shape.attributes.position, ids=shape.index!.array, keep:number[]=[];
    for(let i=0;i<ids.length;i+=3) {
      const a=ids[i],b=ids[i+1],c=ids[i+2];
      const dx=p.getX(b)-p.getX(a),dy=p.getY(b)-p.getY(a);
      const area=dx*(p.getY(c)-p.getY(a))-dy*(p.getX(c)-p.getX(a));
      if(Math.abs(area)>1e-8) keep.push(a,b,c);
    }
    shape.setIndex(keep);
    onFace(k.g,f,shape.translate(...at),mat);
  } else {
    wordmark(k.g,f,k.font,label,at,w,h,mat,{weight:0,spacing:.031,depth,curveSegments:2});
  }
}

// The fourth letter sits above the baseline on the two external signs,
// the canopy and the brass emblem behind reception.
export function maxx(k: RiverHotel, f: Face, [x,y,z]: Vec3, w: number, mat=k.m.sign, byline=false) {
  const h=w*.266, depth=Math.min(.157,.029*w);
  mark(k,f,'Max',[x-.105*w,y,z],w*.815,h,mat,depth);
  mark(k,f,'X',[x+.412*w,y+.063*w,z],w*.197,h*.769,mat,depth);
  if (byline) mark(k,f,'by STEIGENBERGER',[x,y-.205*w,z+.002],1.08*w,.079*w,mat,.037);
}

// Letters absent from the city sign font are built from short metal
// strips. The small plaques use a thinner profile than the main fascia.
const strokes: Record<string,Plan[]> = {
  住: [
    [[.308,.95],[.18,.651],[.037,.453]],[[.198,.683],[.198,.045]],
    [[.539,.958],[.682,.817]],[[.343,.747],[.925,.747]],
    [[.391,.466],[.89,.466]],[[.623,.746],[.623,.113]],[[.298,.108],[.966,.108]],
  ],
  意: [
    [[.467,.971],[.528,.904]],[[.144,.846],[.856,.846]],[[.317,.824],[.382,.712]],
    [[.703,.829],[.624,.712]],[[.081,.702],[.942,.702]],
    [[.224,.332],[.224,.601],[.793,.601],[.793,.332],[.224,.332]],[[.234,.467],[.778,.467]],
    [[.187,.253],[.068,.089]],[[.331,.261],[.331,.101],[.401,.063],[.693,.063],[.745,.148]],
    [[.448,.276],[.588,.167]],[[.798,.273],[.924,.111]],
  ],
  魔: [
    [[.482,.975],[.567,.902]],[[.939,.874],[.158,.874],[.158,.434],[.129,.196],[.052,.07]],
    [[.216,.741],[.547,.741]],[[.396,.826],[.396,.509]],[[.387,.729],[.217,.548]],[[.409,.708],[.532,.608]],
    [[.584,.741],[.941,.741]],[[.721,.826],[.721,.509]],[[.699,.706],[.536,.556]],[[.74,.726],[.916,.538]],
    [[.546,.541],[.478,.453]],[[.287,.244],[.287,.45],[.846,.45],[.846,.244],[.301,.244]],
    [[.302,.346],[.839,.346]],[[.562,.451],[.562,.281],[.451,.125],[.243,.043]],
    [[.581,.258],[.581,.083],[.65,.048],[.907,.048],[.956,.143]],[[.773,.251],[.681,.139],[.849,.159]],
  ],
  镜: [
    [[.208,.973],[.066,.689]],[[.155,.827],[.344,.827]],[[.126,.648],[.324,.648]],
    [[.073,.438],[.374,.438]],[[.206,.639],[.206,.087],[.365,.206]],
    [[.607,.966],[.686,.898]],[[.409,.851],[.895,.851]],[[.514,.829],[.587,.711]],
    [[.799,.829],[.724,.711]],[[.369,.696],[.958,.696]],
    [[.464,.297],[.464,.581],[.864,.581],[.864,.297],[.464,.297]],[[.468,.435],[.852,.435]],
    [[.571,.277],[.503,.141],[.331,.043]],[[.713,.271],[.713,.07],[.911,.07],[.949,.182]],
  ],
  餐: [
    [[.298,.981],[.298,.827]],[[.321,.922],[.521,.922]],
    [[.217,.829],[.474,.829],[.327,.648],[.118,.586]],[[.211,.817],[.093,.698]],[[.19,.754],[.283,.676]],
    [[.545,.899],[.891,.899],[.74,.712],[.607,.645]],[[.577,.838],[.774,.658],[.934,.584]],
    [[.526,.682],[.341,.543],[.062,.448]],[[.497,.674],[.661,.562],[.941,.454]],[[.459,.541],[.534,.48]],
    [[.251,.066],[.251,.436],[.759,.436],[.759,.224],[.266,.224]],[[.268,.334],[.74,.334]],
    [[.253,.068],[.438,.132]],[[.477,.219],[.689,.092],[.903,.053]],[[.83,.214],[.704,.132]],
  ],
  仑: [
    [[.51,.974],[.4,.838],[.268,.704],[.038,.553]],
    [[.483,.925],[.636,.771],[.791,.67],[.965,.581]],
    [[.321,.577],[.321,.178],[.358,.097],[.429,.069],[.778,.069],[.838,.104],[.875,.253]],
    [[.778,.521],[.569,.427],[.321,.345]],
  ],
  奂: [
    [[.36,.98],[.241,.827],[.091,.693]], [[.276,.868],[.691,.868],[.559,.678]],
    [[.209,.348],[.209,.678],[.79,.678],[.79,.348]], [[.041,.351],[.959,.351]],
    [[.503,.655],[.487,.437],[.444,.304],[.33,.183],[.209,.111],[.054,.054]],
    [[.535,.354],[.654,.212],[.817,.1],[.956,.052]],
  ],
};

export function plaque(k: RiverHotel,f: Face,label: string,[x,y,z]: Vec3,w: number,h: number,ink: THREE.Material) {
  const pitch=w/label.length;
  [...label].forEach((ch,j)=>{
    const u=x+(j+.5-label.length/2)*pitch;
    if(!strokes[ch]) {
      mark(k,f,ch,[u,y,z],pitch*.848,h,ink);
      return;
    }
    strokes[ch].forEach((line,p)=>{
      line.slice(1).forEach(([b,t],i)=>{
        const [a,s]=line[i],dx=pitch*.947*(b-a),dy=h*1.046*(t-s);
        const width=h*(ch==='住'?.082:.062);
        const strip=new THREE.PlaneGeometry(Math.hypot(dx,dy)+width*.574,width);
        const midX=u+pitch*.947*((a+b)/2-.5),midY=y+h*1.046*((s+t)/2-.5);
        onFace(k.g,f,strip.rotateZ(Math.atan2(dy,dx)).translate(midX,midY,z+.00018*(p+2*i)),ink);
      });
    });
  });
}

export function streetName(k: RiverHotel, f: Face, y: number) {
  const {m,g,box}=k;
  for (const dy of [-.351,.334]) box(f,[14.27,.032,.081],[0,y+dy,.344],m.iron);
  [...'东方美仑美奂酒店'].forEach((ch,j)=>{
    const x=(j-3.5)*1.79+(j<2?-.214:0);
    const size=1.237;
    const special=strokes[ch];
    if (!special) {
      mark(k,f,ch,[x,y,.38],1.341,1.156,m.sign,.073);
      return;
    }
    special.forEach((path,l)=>{
      path.slice(1).forEach(([b,v],i)=>{
        const [a,u]=path[i], width=.084*size;
        const midX=x+size*((a+b)/2-.5), midY=y+size*((u+v)/2-.5);
        const geo=new THREE.BoxGeometry(size*Math.hypot(b-a,v-u)+.034,width,.074);
        onFace(g,f,geo.rotateZ(Math.atan2(v-u,b-a)).translate(midX,midY,.417+.001*(i+3*l)),m.sign);
      });
    });
  });
}

