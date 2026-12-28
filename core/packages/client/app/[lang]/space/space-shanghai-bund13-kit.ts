import * as THREE from 'three';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { block, Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type Finish = Parameters<typeof regentFinish>[1];
type Local = (u: number, v: number, relief?: number) => Vec3;
const tau = Math.PI * 2;

// OSM clock axis in the east elevation frame. The native scene retains the
// small offset from the central grille, so the cup and vault share this datum.
export const cx = -1.361585, cz = 5.227915, floor = .305;
export const diagonal = Math.SQRT2 - 1;
export const octagon = (r: number, x = 0, z = 0): Plan => {
  const a = diagonal * r;
  return [[x-r,z-a],[x-a,z-r],[x+a,z-r],[x+r,z-a],
    [x+r,z+a],[x+a,z+r],[x-a,z+r],[x-r,z+a]];
};

export function maritimeKit(site: ReturnType<typeof block>) {
  const {g, finish} = site;
  const shade = (label: string, color: number, role: Finish = 'solid', light = .44, rough = .49, metal = .035) =>
    regentFinish(finish(label, color, metal, rough, light), role);
  const m = {
    clear: regentGlass(finish('Clear acrylic',0xc3d6dc,.13,.164,.001)),
    limestone: shade('Honey marble',0xe3d3b7,'calacatta',.44,.394),
    milk: shade('White stone',0xfff7e9,'calacatta',.48,.33),
    plaster: shade('Lime cornice',0xf3eadd,'solid',.45,.76),
    ivory: shade('Porcelain',0xf3ebda,'solid',.41,.31),
    black: shade('Obsidian tile',0x252329,'solid',.24,.286),
    shadow: shade('Slate reveal',0x565359,'solid',.29),
    caramel: shade('Bronze lining',0x774322,'metal',.435,.37,.33),
    gold: shade('Gilt tesserae',0xefbd68,'metal',.62,.33,.36),
    ochre: shade('Shell relief',0xbe703b,'metal',.53,.39,.23),
    navy: shade('Gunmetal',0x343536,'metal',.29,.348,.5),
    wood: shade('Ebony joinery',0x43312a,'walnut',.26,.38),
    silver: shade('Silvered plinth',0xb3b8bd,'metal',.39,.133,.72),
    wick: shade('Opal flame',0xffe2ac,'wick',1.42,.26),
    strip: shade('Cove strip',0xfff5e5,'shade',.905,.298),
    sky: shade('Blue smalti',0x8394b4,'solid',.58,.42),
    mist: shade('Grey sky',0xbec5cf,'solid',.56,.41),
    sea: shade('Sea green',0x587c80,'solid',.52,.365),
    wave: shade('Celadon',0xa4beb5,'solid',.54,.37),
    sail: shade('Unbleached sailcloth',0xffdaa3,'solid',.62,.43),
    rust: shade('Tanned sails',0xdd8448,'solid',.595,.418),
    red: shade('Lacquer red',0xaf4326,'solid',.5,.38),
    leaf: shade('Jade green',0x447462,'solid',.421,.37),
  };
  // A single buffer per colour for the numerous small inlaid faces. The
  // two UV channels carry ambient exposure and lamp bounce for regentFinish.
  const parts = new Map<Mat, number[]>();
  const tri = (mat: Mat, a: Vec3,b: Vec3,c: Vec3) => {
    let list = parts.get(mat);
    if (!list) parts.set(mat, list = []);
    list.push(...a,...b,...c);
  };
  const patch = (mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    tri(mat,a,b,c);
    tri(mat,a,c,d);
  };
  const draw = (map: Local) => {
    function shape(mat: Mat, plan: Plan, relief = 0) {
      const v = plan.map(([x,y]) => new THREE.Vector2(x,y));
      const p = plan.map(([x,y]) => map(x,y,relief));
      for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(v,[])) tri(mat,p[a],p[b],p[c]);
    }
    function rect(mat: Mat, x: number, y: number, w: number, h: number, relief = 0) {
      patch(mat,map(x-w/2,y-h/2,relief),map(x+w/2,y-h/2,relief),
        map(x+w/2,y+h/2,relief),map(x-w/2,y+h/2,relief));
    }
    function line(mat: Mat, path: Plan, width: number, relief = 0) {
      for (let i=1;i<path.length;i++) {
        const [a,b] = path[i-1], [c,d] = path[i];
        const k = width*.5 / Math.hypot(c-a,d-b), x=(b-d)*k, y=(c-a)*k;
        patch(mat,map(a-x,b-y,relief),map(c-x,d-y,relief),map(c+x,d+y,relief),map(a+x,b+y,relief));
      }
    }
    function disc(mat: Mat, x: number, y: number, w: number, h: number, relief = 0, n=12) {
      const point = (i: number) => map(x+w*Math.cos(tau*i/n),y+h*Math.sin(tau*i/n),relief);
      const start = point(0);
      for (let j=1;j<n-1;j++) tri(mat,start,point(j),point(j+1));
    }
    // Raised lobes catch the grazing light from the coves.
    function petal(mat: Mat, base: Point, tip: Point, width: number, z: number, rise: number) {
      const [x,y] = base, dx=tip[0]-x,dy=tip[1]-y, k=width*.5/Math.hypot(dx,dy);
      const centre = map(x+.54*dx,y+.54*dy,z+rise);
      const rim: Plan = [base,[x+.58*dx+dy*k,y+.58*dy-dx*k],
        [x+.865*dx+dy*k*.71,y+.865*dy-dx*k*.71],tip,
        [x+.865*dx-dy*k*.71,y+.865*dy+dx*k*.71],[x+.58*dx-dy*k,y+.58*dy+dx*k]];
      const p = rim.map(([a,b])=>map(a,b,z));
      for (let i=0;i<p.length;i++) tri(mat,p[i],p[(i+1)%p.length],centre);
    }
    return {shape,rect,line,disc,petal};
  };
  const spin = (mat: Mat,x: number,y: number,z: number,profile: Plan,count = 24) => {
    const geo = new THREE.LatheGeometry(profile.map(([a,b])=>new THREE.Vector2(a,b)),count);
    g.add(geo,mat,[x,y,z]);
  };
  const box = (mat: Mat,x: number,y: number,z: number,w: number,h: number,d: number) =>
    g.box([w,h,d],[x,y,z],mat);
  const source: Vec3[] = [];
  const light = (at: Vec3) => source.push(at);
  function finishGroup() {
    for (const [mat, xyz] of parts) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(xyz.length/3*2),2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const group=site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo=mesh.geometry;
      const {position:p,uv} = geo.attributes;
      for (let i=0;i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        let bounce=0;
        for(const [a,b,c] of source) bounce+=.112/(.31+(x-a)**2+(y-b)**2+(z-c)**2);
        const edge = Math.min(Math.abs(y-floor),Math.abs(6.15-Math.abs(x-cx)),Math.abs(9.55-z));
        const ao = .96-.156*Math.exp(-8*edge);
        const halo = .108*Math.exp(-2.2*(y-3.92)**2);
        uv.setXY(i,ao,Math.min(.54,bounce+halo+.058));
      }
      // Geometry is authored in east-front coordinates at real world Y.
      // Bake only the yaw and compensate for the standard block elevation.
      geo.rotateY(-Math.atan2(36.2,4.2)).translate(0,.65,0);
    }
    return group;
  }
  return {g,m,tri,patch,draw,spin,box,light,finishGroup};
}
export type Kit = ReturnType<typeof maritimeKit>;
export type Drawing = ReturnType<Kit['draw']>;
