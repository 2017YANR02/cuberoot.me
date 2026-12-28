import * as THREE from 'three';
import { between, block, length, type Lot, type Point } from './space-shanghai-block';
import { centreHalf } from './space-bund-telegraph-kit';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const deckY=20.553;
export const signs=[-1,1] as const;
export type Terrace=ReturnType<typeof terraceKit>;
export type Surface=THREE.Material;

// Use the existing boards as y=0. The x axis points towards No. 9 and
// z increases towards the river. The clipped drums belong to greatNorthern.
export function terraceKit(lots:Lot,material:MaterialFactory) {
  const points=lots.get('way/178408810')!.points;
  const a=points[3], b=points[4];
  const heading=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const edge=(length(a,b)/2+centreHalf)/2-3.414;
  const {g,finish,group}=block('Bund 7 roof terrace',between(a,b,.5),lots,material);
  const metal=(name:string,color:number,r:number)=>heritageFinish(finish(name,color,.39,r,.054),'bronze');
  const leaf=(name:string,color:number)=>{
    const m=finish(name,color,.016,.68,.044);
    m.side=THREE.DoubleSide;
    return m;
  };
  const m={
    zinc:metal('weathered zinc',0x78736c,.55),
    verdigris:metal('seamed green flashing',0x426c6b,.65),
    iron:metal('black lacquer',0x28292b,.37),
    warm:heritageFinish(finish('sunlit cedar',0xad7449,.04,.51,.237),'wood'),
    cedar:heritageFinish(finish('smoked cedar',0x704433,.05,.46,.092),'wood'),
    shade:finish('end joints',0x38251d,.024,.88,.012),
    glow:finish('lamp lenses',0xffde9b,.084,.27,1.38),
    porcelain:finish('glazed porcelain',0xf5f1dd,.08,.245,.078),
    cobalt:finish('underglaze cobalt',0x225598,.126,.261,.071),
    clay:finish('terracotta',0xad6042,.051,.73,.054),
    red:finish('oxblood glaze',0x7d3128,.094,.33,.056),
    umber:finish('charcoal stoneware',0x3a3837,.065,.487,.041),
    soil:finish('compost',0x362e22,.012,.96,.023),
    bark:finish('bark',0x695236,.014,.78,.032),
    deep:leaf('evergreen leaves',0x224e30),
    green:leaf('spring leaves',0x547939),
    lime:leaf('young leaves',0x8aa647),
    stripe:leaf('cream leaf margins',0xd4da92),
    fruit:finish('orange citrus',0xf58816,.022,.53,.113),
    amber:finish('ripening citrus',0xe5ae2f,.019,.63,.091),
  };
  const turn=(p:Vec3,shape:Point[],mat:Surface,n=20) =>
    g.add(new THREE.LatheGeometry(shape.map(([x,y])=>new THREE.Vector2(x,y)),n),mat,p);
  const tube=(points:Vec3[],r:number,mat:Surface,n=9,radial=6)=>{
    const line=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(line,n,r,radial),mat);
  };
  const ready=()=>{
    const root=group();
    for(const child of root.children as THREE.Mesh<THREE.BufferGeometry,Surface>[]) {
      child.geometry.rotateY(-heading).translate(0,deckY,0);
      child.geometry.computeBoundingSphere();
    }
    return root;
  };
  return {g,m,edge,turn,tube,ready};
}
