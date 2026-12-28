import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, localFace, onFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';

export type Kit = ReturnType<typeof hallKit>;
export type Mat = THREE.Material;
export const signs = [-1, 1] as const;
export const { PI } = Math;
export const ground = .284, rise = .139, tread = .31, treads = 15;
export const stairFoot = 14.73, stairHead = stairFoot + treads * tread;
export const landing = ground + (treads + 1) * rise, upper = 2 * landing - ground;
export const ceiling = 3.966;
export const east = (x:number, d:number) => localFace(x, d, 0);
export const west = (x:number, d:number) => localFace(x, d, PI);
export const side = (x:number, d:number) => localFace(x, d, Math.sign(x)*PI/2);

// Work in metres in a right-handed frame. Looking out of the front door
// +x goes to the left-hand stair wall (south), +z goes into the building.
export function hallKit(lots:Lot, material:MaterialFactory, font:Font) {
  const site = block('Bund 27 Stair Hall', [-1287.7, 1232.95], lots, material);
  const plan = site.outline(177930855);
  if (plan.length !== 14 || Math.abs(length(plan[10], plan[11])-47.233145)>.002 ||
      Math.abs(length(plan[4], plan[5])-15.25549)>.002) throw Error('Check the Jardine entrance and court edges');
  const angle = Math.atan2(plan[10][1]-plan[11][1], plan[10][0]-plan[11][0]);
  const c=Math.cos(angle), s=Math.sin(angle);
  const unpack=([x,z]:Point):Point=>[c*x+s*z,-s*x+c*z];
  const court = front(unpack(plan[5]), unpack(plan[4]));
  const courtSpan = length(plan[4],plan[5]);
  // The two landing lights centre the stair between the third and fourth
  // verticals of the five-bay west elevation, not on the east door axis.
  const axis = court(courtSpan/10,0,-.182)[0];
  const south = axis+2.443, north=axis-2.443;
  const {g,finish}=site;
  const tone=(name:string, color:number, role:Parameters<typeof regentFinish>[1],
              rough=.52, metal=.045, glow=.32) => regentFinish(finish(name,color,metal,rough,glow),role);
  const m={
    wall:tone('Honey marble',0xe3c9a3,'calacatta',.363),
    pale:tone('Sienna nosings',0xead6b9,'calacatta',.317,.062,.396),
    shade:tone('Carved recesses',0xc8ac89,'solid',.583,.034,.287),
    plaster:tone('Lime plaster',0xf6ebd8,'solid',.77,.02,.474),
    cream:tone('Cornice and inlay',0xfff0d4,'solid',.4,.046,.432),
    floor:tone('Chestnut breccia',0x674136,'rose',.222,.108,.282),
    black:tone('Black marble',0x2e2927,'calacatta',.231,.116,.252),
    copper:tone('Worn stair guards',0x534337,'metal',.312,.514,.238),
    iron:tone('Wrought scrolls',0x272122,'metal',.389,.446,.19),
    brass:tone('Polished brass',0xd6aa62,'metal',.268,.552,.435),
    wood:tone('Teak leaves',0x6c3b27,'walnut',.349,.09,.318),
    rail:tone('Hand polished timber',0x915436,'walnut',.251,.082,.378),
    ebony:tone('Stained mouldings',0x3f251f,'walnut',.39,.051,.232),
    bronze:tone('Lift bronze',0x8b7256,'metal',.311,.471,.321),
    mat:tone('Charcoal runner',0x393539,'cloth',.87,0,.21),
    print:tone('Oxblood stock',0x9d372b,'solid',.65,.016,.352),
    satin:tone('Brushed aluminium',0xc3bbb0,'metal',.387,.421,.372),
    opal:tone('Opaline shades',0xffedd0,'shade',.36,.052,1.04),
    screen:tone('Reeded screen',0xb7b8aa,'frost',.43,.104,.49),
    glass:regentGlass(finish('Clear landing glass',0xc8dbdf,.116,.173,.061)),
    ashlar:heritageFinish(finish('Court ashlar',0xc0b3a0,.027,.84,.052),'ashlar'),
    reveal:heritageFinish(finish('Court returns',0x796b5c,.021,.92,.031),'trim'),
  };
  // Large walls receive an illumination grid. Thin strips and reliefs only
  // need their exposed faces, collected by material before the final weld.
  const faces = new Map<Mat, number[]>();
  function quad(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    let dst=faces.get(mat);
    if(!dst){dst=[];faces.set(mat,dst);}
    dst.push(...a,...b,...c,...a,...c,...d);
  }
  function rect(f:Face,u:number,h:number,v:number,w:number,t:number,mat:Mat,step=Infinity) {
    const a=u-w/2,b=h-t/2,n=Math.ceil(w/step)||1,q=Math.ceil(t/step)||1;
    for(let i=0;i<n;i++)for(let j=0;j<q;j++){
      const x=a+i*w/n,y=b+j*t/q;
      quad(mat,f(x,y,v),f(x+w/n,y,v),f(x+w/n,y+t/q,v),f(x,y+t/q,v));
    }
  }
  function panel(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,back=false) {
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,e=z-d/2,q=z+d/2;
    quad(mat,f(a,l,q),f(b,l,q),f(b,t,q),f(a,t,q));
    quad(mat,f(a,l,e),f(a,l,q),f(a,t,q),f(a,t,e));
    quad(mat,f(b,l,q),f(b,l,e),f(b,t,e),f(b,t,q));
    quad(mat,f(a,l,e),f(b,l,e),f(b,l,q),f(a,l,q));
    quad(mat,f(a,t,q),f(b,t,q),f(b,t,e),f(a,t,e));
    if(back)quad(mat,f(b,l,e),f(a,l,e),f(a,t,e),f(b,t,e));
  }
  const flat:Face=(u,y,z=0)=>[u,y,z];
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat)=>
    panel(flat,x,y,z,w,h,d,mat,true);
  const deckFace:Face=(u,v,h=0)=>[u,h,-v];
  const deck=(x0:number,x1:number,z0:number,z1:number,y:number,mat:Mat,step=.56)=>
    rect(deckFace,(x0+x1)/2,-(z0+z1)/2,y,x1-x0,z1-z0,mat,step);
  function frame(f:Face,u:number,y:number,v:number,w:number,h:number,b:number,d:number,m:Mat) {
    for(const k of signs){
      panel(f,u+k*(w-b)/2,y,v,b,h,d,m);
      panel(f,u,y+k*(h-b)/2,v,w-b*2,b,d,m);
    }
  }
  function turn(x:number,y:number,z:number,path:Plan,mat:Mat,n=12) {
    const profile=path.map(([u,v])=>new THREE.Vector2(u,v));
    g.add(new THREE.LatheGeometry(profile,n),mat,[x,y,z]);
  }
  function tube(path:Vec3[],r:number,mat:Mat,steps=path.length*2,n=5) {
    const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    curve.getUtoTmapping=t=>t;
    g.add(new THREE.TubeGeometry(curve,steps,r,n),mat);
  }
  function word(f:Face,t:string,x:number,y:number,z:number,w:number,h:number,mat:Mat) {
    for(const l of t)if(!font.data.glyphs[l])throw Error('Missing Bund 27 glyph '+l);
    const geo=new THREE.ShapeGeometry(font.generateShapes(t,1),3);
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1);
    const keep:number[]=[],idx=geo.index!.array,p=geo.attributes.position;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const cross=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-
        (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if(Math.abs(cross)>1e-8)keep.push(a,b,c);
    }
    geo.setIndex(keep);
    onFace(g,f,geo.translate(x,y,z),mat);
  }
  const sources:Source[]=[];
  function ready() {
    for(const [mat,data] of faces){
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
      const uv=new Float32Array(data.length*2/3);
      for(let i=0;i<uv.length;i+=12)uv.set([0,0,1,0,1,1,0,0,1,1,0,1],i);
      geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      g.add(geometry,mat);
    }
    faces.clear();
    const group=site.group(), meshes=[...group.children] as THREE.Mesh<THREE.BufferGeometry,Mat>[];
    const outside=meshes.filter(({material})=>material===m.ashlar||material===m.reveal);
    group.remove(...outside);
    for(const {material,geometry} of meshes){
      if(material===m.glass||material===m.ashlar||material===m.reveal)continue;
      const uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,1,0);
    }
    bakeInterior(group,sources);
    group.add(...outside);
    for(const {geometry} of meshes){
      geometry.rotateY(-angle);
      geometry.computeBoundingSphere();
    }
    return group;
  }
  return { m,g,court,courtSpan,axis,north,south,quad,rect,panel,box,deck,frame,turn,tube,word,sources,ready };
}
