import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three';
import { between, block, length, localFace, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { elevation, type Mat } from './space-bund-yokohama-kit';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const hands = [-1,1] as const;
export const spans = [-1,0,1] as const;
export const topSill = 29.438;
export const lowerSill = 8.904;
export const sideSill = 8.817;
export const facing = .014;
export type WindowKit = ReturnType<typeof windowKit>;
export type { Mat };

// The original front uses +u north and +z towards the river. Elevations
// refer to the original block, including its translation of -0.65 m.
export function windowKit(lots:Lot, material:MaterialFactory) {
  const p=lots.get('way/177993356')!.points;
  const [a,b]=[p[2],p[4]], origin=between(a,b,.5);
  if (length(p[3],origin)>.005 || Math.abs(length(a,b)-Math.hypot(4,27.4))>.01)
    throw Error('No. 24 river windows need the original five bays');
  const { g,finish,group }=block('Bund 24 river windows',origin,lots,material);
  const heading=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const face=localFace(0,0,heading);
  const placed=(u:number,z:number,angle:number) => {
    const [x,,d]=face(u,0,z);
    return elevation(g,localFace(x,d,heading+angle));
  };
  const coat=(name:string,color:number,metal:number,rough:number,light:number,
    kind:Parameters<typeof heritageFinish>[1]) => heritageFinish(finish(name,color,metal,rough,light),kind);
  const m={
    flag:coat('Honed window stones',0xc0b5a2,.018,.792,.071,'granite'),
    second:coat('Pale sill return',0xd1c4ae,.022,.723,.074,'granite'),
    edge:coat('Limestone moulded arris',0xded2bf,.027,.698,.086,'trim'),
    weather:coat('Rain washed reveals',0x928678,.024,.805,.037,'granite'),
    crease:coat('Shadow joints',0x514b42,.014,.883,.022,'trim'),
    frame:coat('Painted steel',0x323231,.44,.419,.039,'bronze'),
    patina:coat('Patinated bronze',0x5b5044,.56,.438,.058,'bronze'),
    brass:coat('Rubbed hardware',0x947656,.59,.361,.092,'bronze'),
    bright:coat('Metal highlights',0xba9c6f,.615,.312,.124,'bronze'),
    iron:coat('Iron fixings',0x1f2021,.469,.582,.035,'bronze'),
    seal:finish('Rebated gaskets',0x252224,.04,.819,.025),
    screen:regentGlass(finish('Exterior sash lights',0xa4b7be,.09,.121,.001)),
    ivory:regentFinish(finish('Ivory pleats',0xe3dbcb,.023,.83,.21),'linen'),
    umber:regentFinish(finish('Ochre curtains',0x9c7753,.034,.851,.136),'cloth'),
    hem:regentFinish(finish('Woven headings',0xb69d7d,.021,.72,.182),'linen'),
  };
  for (const mat of [m.ivory,m.umber,m.hem]) mat.side=DoubleSide;
  const tube=(a:Vec3,b:Vec3,gauge:number,mat:Mat) => g.beam(face(...a),face(...b),gauge,mat,gauge,true);

  // Folded textiles use the same baked contact and warm return UV pair
  // as the interior. Shared edge normals preserve the fold at grazing angles.
  const cloth=(position:number[],uv:number[],index:number[],mat:Mat) => {
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(position,3));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setIndex(index);geo.computeVertexNormals();g.add(geo,mat);
  };
  return {...elevation(g,face),m,group,tube,placed,cloth};
}
