import { BufferAttribute, Mesh, type BufferGeometry, type Object3D } from 'three';

export type ShanghaiReplacement = {
  id: string;
  meshId: string;
  triangleRanges: { firstTriangle: number; triangleCount: number }[];
};

// During packaging the entire perimeter, roof, floor and both triangles
// of each wall are matched against the source GLB and city survey. The
// plain and Meshopt base retain that exact index order. Stage every edit
// before mutating a single geometry, so a stale download keeps the old city.
export function replaceSurveyShells(city: Object3D, rows: ShanghaiReplacement[], claims: Set<string>) {
  if (!Array.isArray(rows) || rows.length !== claims.size) throw Error('Invalid Shanghai lot list');
  const carriers = new Map(city.children.map(o => [o.userData.spaceId, o]));
  const edits = new Map<BufferGeometry, Set<number>>();
  for (const { id,meshId,triangleRanges } of rows) {
    const o=carriers.get(meshId);
    if (!claims.delete(id) || !triangleRanges.length || !(o instanceof Mesh) || !o.visible) {
      throw Error('Unknown Shanghai survey lot '+id);
    }
    const g: BufferGeometry=o.geometry;
    const index=g.index, data=g.getAttribute('_buildingdata');
    if (!index || !data || data.itemSize!==3 || g.groups.length ||
        g.drawRange.start || g.drawRange.count!==Infinity) throw Error('Changed city batch '+meshId);
    const cut=edits.get(g) ?? new Set<number>();
    edits.set(g,cut);
    const seed=[...id].reduce((hash,c)=>(hash*31+c.charCodeAt(0))%9973,0);
    for (const { firstTriangle:start,triangleCount:n } of triangleRanges) {
      if (!Number.isSafeInteger(start) || start<0 || !Number.isSafeInteger(n) || n<=0 || start+n>index.count/3)
        throw Error('Invalid Shanghai triangle range '+id);
      for (let j=start*3; j<(start+n)*3; j+=3) {
        if (cut.has(j) || data.getX(index.getX(j))!==seed || data.getX(index.getX(j+1))!==seed ||
            data.getX(index.getX(j+2))!==seed) throw Error('Changed Shanghai footprint '+id);
        cut.add(j);
      }
    }
  }
  const prepared: [BufferGeometry,BufferAttribute][]=[];
  for (const [g,cut] of edits) {
    const src=g.index!.array;
    const size=src.length-3*cut.size;
    const dst=src instanceof Uint32Array ? new Uint32Array(size) : new Uint16Array(size);
    for (let i=0,j=0;i<src.length;i+=3) if(!cut.has(i)) {
      dst[j++]=src[i]; dst[j++]=src[i+1]; dst[j++]=src[i+2];
    }
    prepared.push([g,new BufferAttribute(dst,1)]);
  }
  for (const [g,index] of prepared) g.setIndex(index);
}
