import * as THREE from 'three';
import { block, localFace, type Lot, type Point } from './space-shanghai-block';
import { hallHeading, charteredHallFinish, type HallSurface } from './space-bund-chartered-hall-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const both = [-1, 1] as const;
export const pi = Math.PI;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const level = 18.755;
export const ceiling = 4.265;
export type Finish = THREE.Material;

// The same local axes as the banking hall. South is +X, inland is +Z.
// Build and bake lighting at floor level before rotating into the street.
export function restaurantKit(lots: Lot, material: MaterialFactory) {
  const site = block('Bund 18 Hakkasan', [-1311.8, 1445.75], lots, material);
  const {g,finish} = site;
  const plot = site.outline(1196704498);
  if (Math.abs(plot[2][0]-1.2)>.002 || Math.abs(plot[3][1]+14.95)>.002) {
    throw Error('Check Bund 18 attic windows against the entrance edge');
  }
  const coat = (name:string, swatch:number, type:HallSurface, metal=.045, rough=.58) =>
    charteredHallFinish(finish(name,swatch,metal,rough,.001),type);
  const m = {
    lacquer: coat('black lacquer screens',0x2b2021,'wood',.116,.241),
    plum: coat('red sandalwood',0x6f3931,'wood',.074,.39),
    walnut: coat('tobacco oak',0x704e3c,'wood',.061,.412),
    bamboo: coat('woven bamboo',0xbb8c4e,'wood',.049,.492),
    charcoal: coat('charcoal plaster',0x373236,'plaster',.033,.83),
    slate: coat('smoked limestone',0x494954,'marble',.095,.422),
    stone: coat('black marble',0x262630,'marble',.148,.22),
    pearl: coat('travertine reveals',0xcdbca7,'marble',.103,.357),
    bronze: coat('patinated bronze',0x815436,'metal',.55,.266),
    gold: coat('spun brass',0xd1a05a,'metal',.652,.228),
    steel: coat('bar silver',0xbdb7b3,'metal',.736,.173),
    mint: coat('celadon velvet',0x96b2a3,'cloth',.014,.837),
    cream: coat('oatmeal upholstery',0xe1ccae,'cloth',.017,.799),
    teal: coat('petrol leather',0x295663,'cloth',.068,.554),
    blue: coat('indigo panels',0x26426a,'enamel',.124,.27),
    china: coat('bone china',0xf4eddf,'enamel',.078,.218),
    napkin: coat('cotton napkin',0xdbd5c8,'cloth',.021,.86),
    red: coat('orchid',0xd04b73,'cloth',.014,.617),
    leaf: coat('gardenia',0x476744,'enamel',.048,.49),
    amber: coat('amber glass',0xb16a28,'enamel',.183,.22),
    amberGlow: coat('bronze silk',0xffbb6c,'shade',.122,.385),
    lamp: coat('ivory light',0xffe4af,'wick',.067,.249),
    azure: finish('peacock cove',0x296da4,.168,.275,.795),
    crystal: regentGlass(finish('stemware',0xb2c3d1,.193,.169,.001)),
  };
  const light: Source[]=[];
  const bounce=(x:number,y:number,z:number,power:number) => light.push({x,y,z,power});
  const add=(shape:THREE.BufferGeometry,at:Vec3,mat:Finish,yaw=0) =>
    g.add(yaw?shape.rotateY(-yaw):shape,mat,at);
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:Finish,yaw=0) =>
    add(new THREE.BoxGeometry(w,h,d),[x,y,z],mat,yaw);
  function frame(x:number,z:number,yaw=0) {
    const at=localFace(x,z,yaw);
    return {
      at,yaw,
      box:(u:number,y:number,v:number,w:number,h:number,d:number,mat:Finish) =>
        box(...at(u,y,v),w,h,d,mat,yaw),
      add:(shape:THREE.BufferGeometry,u:number,y:number,v:number,mat:Finish) =>
        add(shape,at(u,y,v),mat,yaw),
    };
  }
  const disc=(at:Vec3,r:number,mat:Finish,n=12,down=false) =>
    g.add(new THREE.CircleGeometry(r,n).rotateX(down?pi/2:-pi/2),mat,at);
  const cone=(at:Vec3,r:number,h:number,mat:Finish,top=r,n=10,open=false) =>
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),mat,at);
  const spin=(at:Vec3,profile:Point[],mat:Finish,n=12) =>
    g.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),n),mat,at);
  function grid(n:number,rows:number,point:(i:number,j:number)=>Vec3,mat:Finish,flip=false) {
    const vertices:number[]=[],uvs:number[]=[],ids:number[]=[];
    for (let j=0;j<=rows;++j) for (let i=0;i<=n;++i) {
      const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
      vertices.push(...point(i,j));
      uvs.push(i/n,j/rows);
      if(i<n && j<rows) {
        if (flip) ids.push(a,c,b,b,c,d);
        else ids.push(a,b,c,b,d,c);
      }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    shape.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    shape.setIndex(ids);
    shape.computeVertexNormals();
    g.add(shape,mat);
  }
  function spot(x:number,y:number,z:number,power=.671) {
    disc([x,y-.003,z],.108,m.bronze,10,true);
    disc([x,y-.008,z],.062,m.lamp,10,true);
    bounce(x,y-.169,z,power);
  }
  function ready() {
    const group=site.group();
    const meshes=group.children as THREE.Mesh<THREE.BufferGeometry,Finish>[];
    for(const mesh of meshes) {
      if(!mesh.material.userData.spaceShaderKey?.startsWith('bund-chartered-hall-'))continue;
      const uv=mesh.geometry.attributes.uv;
      for(let i=0;i<uv.count;++i)uv.setXY(i,1,0);
    }
    bakeInterior(group,light);
    for(const mesh of meshes) {
      mesh.geometry.rotateY(-hallHeading).translate(0,level-group.position.y,0);
      mesh.geometry.computeBoundingSphere();
    }
    return group;
  }
  return {g,m,add,box,frame,disc,cone,spin,grid,spot,bounce,ready};
}
export type Room = ReturnType<typeof restaurantKit>;
export type Frame = ReturnType<Room['frame']>;
