import * as THREE from 'three';
import { block, localFace, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { charteredHallFinish, hallHeading, type HallSurface } from './space-bund-chartered-hall-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const both = [-1, 1] as const;
export const pi = Math.PI;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const height = 3.245;
export const diningLevel = 23.613;
export type Finish = THREE.Material;

// Same axes as the existing banking hall. South is +X, towards the kitchens
// is +Z. Relative heights are measured from the finished parquet throughout.
export function roomKit(lots: Lot, material: MaterialFactory) {
  const site = block('Bund 18 Mr and Mrs Bund', [-1311.8, 1445.75], lots, material);
  const { g, finish } = site;
  const leaf = site.outline(1196704498);
  if (Math.abs(leaf[2][0]-1.2)>.002 || Math.abs(leaf[3][1]+14.95)>.002) {
    throw Error('Check Bund 18 dining room against the entrance edge');
  }
  const coat = (name: string, swatch: number, surface: HallSurface, metal=.044, rough=.59) =>
    charteredHallFinish(finish(name,swatch,metal,rough,.001),surface);
  const m = {
    ivory: coat('porcelain and architraves',0xf7f0df,'enamel',.092,.287),
    linen: coat('table linen',0xe6dfda,'cloth',.012,.885),
    silk: coat('pewter voile',0xb5aca0,'cloth',.046,.681),
    red: coat('host table velvet',0xb22936,'cloth',.016,.772),
    blue: coat('peacock mohair',0x416477,'cloth',.027,.745),
    olive: coat('fluted olive piers',0x645c55,'plaster'),
    wall: coat('French grey wainscot',0xaba399,'enamel',.09,.454),
    chalk: coat('ceiling paint',0xe0d7c8,'plaster'),
    gilt: coat('champagne brass',0xd2a15b,'metal',.61,.241),
    nickel: coat('cutlery',0xd2d3cf,'metal',.67,.185),
    ash: coat('ebonised ash',0x262427,'wood',.098,.317),
    marble: coat('polished seafood counter',0x36373b,'marble',.19,.197),
    stone: coat('pearl limestone',0xd9c8ae,'marble',.111,.33),
    walnut: coat('walnut',0x794932,'wood',.085,.341),
    oak: coat('stained oak',0x997253,'wood',.082,.413),
    straw: coat('blonde oak',0xb18b64,'wood',.068,.382),
    green: coat('bottle green lacquer',0x246344,'enamel',.156,.285),
    vermilion: coat('vermilion lacquer',0xd44929,'enamel',.109,.244),
    ice: coat('oyster ice',0xaddae0,'screen',.127,.282),
    bulb: coat('filaments',0xffe4af,'wick',.09,.34),
    opal: coat('opalescent drops',0xffdda2,'shade',.133,.256),
    glass: regentGlass(finish('crystal',0xb6d3de,.22,.174,.001)),
    tank: finish('marine backlight',0x33729a,.124,.281,.83),
    deck: heritageFinish(finish('teak terrace',0x755747,.048,.58,.109),'deck'),
  };
  const lights: Source[] = [];
  const light = (x: number,y: number,z: number,power: number) => lights.push({x,y,z,power});
  const add = (shape: THREE.BufferGeometry, at: Vec3, mat: Finish, yaw=0) => {
    if (yaw) shape.rotateY(-yaw);
    g.add(shape,mat,at);
  };
  const box = (x: number,y: number,z: number,w: number,h: number,d: number,mat: Finish,yaw=0) =>
    add(new THREE.BoxGeometry(w,h,d),[x,y,z],mat,yaw);
  const face = (x: number,z: number,yaw=0) => {
    const at = localFace(x,z,yaw);
    return {
      at, yaw,
      box: (u: number,y: number,v: number,w: number,h: number,d: number,mat: Finish) =>
        add(new THREE.BoxGeometry(w,h,d),at(u,y,v),mat,yaw),
      add: (shape: THREE.BufferGeometry,u: number,y: number,v: number,mat: Finish) =>
        add(shape,at(u,y,v),mat,yaw),
    };
  };
  const cup = (at: Vec3, r: number,h: number,mat: Finish,top=r,n=10,open=false) =>
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),mat,at);
  const disk = (at: Vec3,r: number,mat: Finish,n=10,up=true) =>
    g.add(new THREE.CircleGeometry(r,n).rotateX(up ? -pi/2 : pi/2),mat,at);
  const lathe = (at: Vec3, profile: Point[],mat: Finish,n=12) =>
    g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),n),mat,at);
  const spot = (x: number, y: number, z: number, power=.595) => {
    disk([x,y-.003,z],.095,m.ash,9,false);
    disk([x,y-.008,z],.057,m.bulb,9,false);
    light(x,y-.168,z,power);
  };

  // Joined strips carry the correct normals through every bend. A strip
  // can describe a curtain, a rolled seat or a pleated table skirt.
  function grid(n: number, rows: number, at: (i:number,j:number)=>Vec3, mat: Finish, flip=false) {
    const verts: number[] = [], uv: number[] = [], indices: number[] = [];
    for (let j=0; j<=rows; ++j) for (let i=0; i<=n; ++i) {
      const a = j*(n+1)+i;
      verts.push(...at(i,j)); uv.push(i/n,j/rows);
      if (i<n && j<rows) {
        const b=a+1,c=a+n+1,d=c+1;
        if (flip) indices.push(a,c,b,b,c,d);
        else indices.push(a,b,c,b,d,c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    g.add(geo,mat);
  }

  // Horizontal polygons are passed as a CCW plan in X/Z. The floor faces up.
  const slab = (points: Plan, y: number, mat: Finish, down=false) => {
    const shape = new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,down?z:-z)));
    const geo = new THREE.ShapeGeometry(shape).rotateX(down ? pi/2 : -pi/2);
    g.add(geo,mat,[0,y,0]);
  };
  const ready = () => {
    const group = site.group();
    const meshes = group.children as THREE.Mesh<THREE.BufferGeometry, Finish>[];
    for (const mesh of meshes) {
      if (!mesh.material.userData.spaceShaderKey?.startsWith('bund-chartered-hall-')) continue;
      const uv = mesh.geometry.attributes.uv;
      for (let i=0; i<uv.count; ++i) uv.setXY(i,1,0);
    }
    // Use the existing hall's ambient and contact-light bake before lifting
    // the finished floor. The 6F shell itself was authored at world Y = 0.
    bakeInterior(group,lights);
    for (const { geometry } of meshes) {
      geometry.rotateY(-hallHeading).translate(0,diningLevel-group.position.y,0);
      geometry.computeBoundingSphere();
    }
    return group;
  };
  return { g,m,add,box,face,cup,disk,lathe,light,spot,grid,slab,ready };
}
export type Room = ReturnType<typeof roomKit>;
export type Frame = ReturnType<Room['face']>;
