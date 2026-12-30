import * as THREE from 'three';
import { ShanghaiCanopy } from './space-shanghai-canopy';
import { TankVisibility } from './space-shanghai-tank-visibility';
import { releaseProxyAfterUpload, releaseShanghaiBuffer, trackShanghaiGeometry, writeWorldPositions } from './space-shanghai-buffer';
import { cityReflectionUniforms } from './space-shanghai-reflections';
import { curtain, curtainSystem } from './space-shanghai-curtain';
import { westBundExposure } from './space-xuhui-exposure';

// The GLB has an individual material on almost every pane, slab and rail.
// Keep the authored hierarchy for sampling floors, baking reflections and
// taking photos. Across the river, submit the same indexed silhouettes in
// spatial batches with the material parameters encoded per vertex.
type Face = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
type Cell = {
  sources: Face[];
  bounds: THREE.Box3;
  proxies: THREE.Group;
  detailed: boolean;
  sites: Set<string>;
  lod: Silhouette[];
  originals: THREE.BufferGeometry[];
};

type Silhouette = { mesh: Face; sources: Face[]; counts: Uint32Array; level:number };

// Per moving water reflection, independent of the main view. Transparent
// double-sided originals can take two draws. Merged layers are single-pass.
const nearPasses = 96;
const nearTriangles = 180_000;

function reflectionCost(faces:Face[], root:THREE.Group) {
  let passes=0, triangles=0;
  for (const face of faces) {
    // Borrowing a leaf directly bypasses its ancestors' visibility checks.
    // The river pass hides the city root itself, so stop just below it.
    let parent=face.parent;
    while (parent && parent!==root && parent.visible) parent=parent.parent;
    const m=face.material, g=face.geometry;
    if (parent!==root || !face.visible || !m.visible || !face.layers.isEnabled(0) ||
        !g.drawRange.count || g instanceof THREE.InstancedBufferGeometry) return;
    const draws=m.transparent && m.side===THREE.DoubleSide && !m.forceSinglePass ? 2 : 1;
    passes+=draws;
    triangles+=draws*(g.index?.count ?? g.attributes.position.count)/3;
  }
  return {passes,triangles};
}

function setSilhouetteRange(lod:Silhouette, level:number) {
  const count=lod.counts[level];
  // Three uploads and submits a visible mesh even for a zero-length range.
  // Only hide the proxy. Its source must stay masked for the entire draw.
  lod.mesh.visible=count>0;
  lod.mesh.geometry.setDrawRange(0,count);
}

// Project the area of each triangle into pixels at a reference distance.
// Keep narrow parapets and crown outlines even if their area is small.
// Sorting just the index buffer means changing LOD never uploads vertices.
const thresholds = [0,.025,.10,.4,1.6,6.4,25.6,102.4];
function silhouette(geometry:THREE.BufferGeometry, p:Float32Array, indices:Uint16Array|Uint32Array) {
  const levels=new Uint8Array(indices.length/3), counts=new Uint32Array(thresholds.length);
  for (let t=0;t<indices.length;t+=3) {
    const a=indices[t]*3, b=indices[t+1]*3, c=indices[t+2]*3;
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u;
    const area=.5*Math.sqrt(i*i+j*j+k*k);
    const longest=Math.max(x*x+y*y+z*z,u*u+v*v+w*w,(x-u)**2+(y-v)**2+(z-w)**2);
    const importance=Math.max(area,longest/100);
    let level=0;
    while (level+1<thresholds.length && importance>=thresholds[level+1]) level++;
    levels[t/3]=level;
    counts[level]+=3;
  }
  let offset=0;
  for (let i=counts.length-1;i>=0;i--) {
    const n=counts[i];
    counts[i]=offset;
    offset+=n;
  }
  const sorted=indices instanceof Uint16Array ? new Uint16Array(offset) : new Uint32Array(offset);
  for (let t=0;t<indices.length;t+=3) {
    const level=levels[t/3], start=counts[level];
    sorted[start]=indices[t]; sorted[start+1]=indices[t+1]; sorted[start+2]=indices[t+2];
    counts[level]+=3;
  }
  geometry.setIndex(new THREE.BufferAttribute(sorted,1));
  return counts;
}

function batchMaterial(night:{value:number}, transparent:boolean) {
  const material = new THREE.MeshStandardMaterial({
    color:0xffffff, metalness:1, roughness:1, side:THREE.DoubleSide,
    transparent, depthWrite:!transparent, forceSinglePass:true,
  });
  material.name = 'Shanghai distant ' + (transparent ? 'glazing' : 'facades');
  material.onBeforeCompile = shader => {
    shader.uniforms.cityNight = night;
    shader.vertexShader = `
      attribute vec4 facadeColor;
      attribute vec3 facadeSurface;
      varying vec4 blockColor;
      varying vec3 blockSurface;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      blockColor = vec4(facadeColor.rgb * facadeColor.rgb, facadeColor.a);
      blockSurface = vec3(facadeSurface.rg, 8.0 * facadeSurface.b * facadeSurface.b);
    `);
    shader.fragmentShader = `
      varying vec4 blockColor;
      varying vec3 blockSurface;
      uniform float cityNight;
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor *= blockColor;\n#include <color_fragment>')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= blockSurface.r;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= blockSurface.g;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += blockColor.rgb * cityNight * blockSurface.b;');
  };
  material.customProgramCacheKey = ()=>'shanghai-distant-facades-1';
  return material;
}

function supports(o:THREE.Object3D):o is Face {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o instanceof THREE.SkinnedMesh ||
      o.children.length || !o.visible || !o.userData.spaceId || !o.layers.isEnabled(0) ||
      // Tree crowns remain visible outside the facade detail radius.
      o.userData.spaceName?.endsWith(' Forecourt bark') ||
      o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender ||
      o.onAfterRender !== THREE.Object3D.prototype.onAfterRender) return false;
  const m = o.material, g = o.geometry;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.map || m.emissiveMap || m.alphaMap || m.alphaTest ||
      m.polygonOffset || m.depthTest === false || m.blending !== THREE.NormalBlending ||
      !g.index || g.groups.length || g.drawRange.count !== Infinity || g.drawRange.start !== 0 ||
      !g.attributes.position || !g.attributes.normal || g.attributes.color) return false;
  const key = m.userData.spaceShaderKey ?? '';
  return !/skyline|distance-|water|traffic|mirror|clock|screen|planting|raised-bridge|pontoon-guides/i.test(key);
}

// Positions remain in metres. Packed colour is square-root encoded so dark
// glass and paving do not lose their hue. Use the actual inverse-transpose for
// normals, including rotated and non-uniformly scaled sites.
function merge(sources:Face[], material:THREE.MeshStandardMaterial):Silhouette {
  let vertices=0, indices=0;
  for (const {geometry:g} of sources) { vertices+=g.attributes.position.count; indices+=g.index!.count; }
  const p=new Float32Array(vertices*3), n=new Int8Array(vertices*3);
  const colors=new Uint8Array(vertices*4), surfaces=new Uint8Array(vertices*3);
  const hasPanes = !!curtainSystem(material.userData.spaceShaderKey);
  const uv=hasPanes ? new Float32Array(vertices*2) : null;
  const anchors=hasPanes ? new Float32Array(vertices*4) : null;
  const index=vertices<65535?new Uint16Array(indices):new Uint32Array(indices);
  const normal=new THREE.Matrix3(), v=new THREE.Vector3();
  let vi=0, ii=0;
  const pack=(x:number)=>Math.round(255*THREE.MathUtils.clamp(x,0,1));
  const box=new THREE.Box3(), bounds=new THREE.Box3();
  for (const mesh of sources) {
    const {geometry:g,material:m,matrixWorld:matrix}=mesh;
    const a=g.attributes.position, b=g.attributes.normal, ix=g.index!.array;
    const r=pack(Math.sqrt(m.color.r)), green=pack(Math.sqrt(m.color.g)), blue=pack(Math.sqrt(m.color.b));
    const opacity=pack(m.opacity), metal=pack(m.metalness), rough=pack(m.roughness);
    const brightness=westBundExposure(m.name,Number(m.userData.spaceIllumination)||0);
    const emit=pack(Math.sqrt(Math.max(0,brightness)/8));
    const anchor=hasPanes ? cityReflectionUniforms(m).pdAnchor.value : null;
    normal.getNormalMatrix(matrix);
    bounds.union(box.copy(g.boundingBox!).applyMatrix4(matrix));
    for (let j=0;j<ix.length;j++) index[ii++]=ix[j]+vi;
    writeWorldPositions(a,matrix,p,vi*3);
    for (let j=0;j<a.count;j++,vi++) {
      const i=vi*3, k=vi*4;
      v.fromBufferAttribute(b,j).applyNormalMatrix(normal);
      n[i]=Math.round(v.x*127); n[i+1]=Math.round(v.y*127); n[i+2]=Math.round(v.z*127);
      if (uv && anchors && anchor) {
        uv[vi*2]=g.attributes.uv.getX(j);
        uv[vi*2+1]=g.attributes.uv.getY(j);
        anchor.toArray(anchors,k);
      }
      colors[k]=r; colors[k+1]=green; colors[k+2]=blue; colors[k+3]=opacity;
      surfaces[i]=metal; surfaces[i+1]=rough; surfaces[i+2]=emit;
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));
  g.setAttribute('facadeColor',new THREE.BufferAttribute(colors,4,true));
  g.setAttribute('facadeSurface',new THREE.BufferAttribute(surfaces,3,true));
  if (uv && anchors) {
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    g.setAttribute('facadeAnchor',new THREE.BufferAttribute(anchors,4));
  }
  const counts=silhouette(g,p,index);
  releaseShanghaiBuffer(index.buffer);
  g.boundingBox=bounds;
  g.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
  releaseProxyAfterUpload(g);
  const mesh=new THREE.Mesh(g,material);
  mesh.matrixAutoUpdate=false;
  mesh.receiveShadow=true;
  return {mesh,sources,counts,level:0};
}

export class ShanghaiBatches {
  private cells:Cell[]=[];
  private canopy: ShanghaiCanopy;
  private tanks:TankVisibility;
  private active:Cell[]=[];
  private origin=new THREE.Vector3(Infinity,0,0);
  private lens=0;
  private detail=1;
  private geometryRevision=-1;
  private subject?:string;
  private capturing=false;
  constructor(private readonly root:THREE.Group, nodes:Map<string,THREE.Object3D>, night:{value:number}) {
    this.canopy = new ShanghaiCanopy(nodes);
    this.tanks = new TankVisibility(nodes);
    const solid=batchMaterial(night,false), glass=batchMaterial(night,true);
    const glassSystems=new Map<string,THREE.MeshStandardMaterial>();
    const materialFor=(f:Face)=>{
      const src=f.material;
      const system=curtainSystem(src.userData.spaceShaderKey);
      if (!system || !f.geometry.attributes.uv) return src.transparent ? glass : solid;
      const key=system+':'+src.side+':'+src.transparent;
      let m=glassSystems.get(key);
      if (!m) {
        m=batchMaterial(night,src.transparent);
        m.side=src.side;
        curtain(m,system,src);
        m.opacity=1; // Per-pane opacity is stored in facadeColor.
        m.name='Shanghai distant '+system;
        const program=m.customProgramCacheKey();
        m.customProgramCacheKey=()=>program+'-shared-probes';
        glassSystems.set(key,m);
      }
      return m;
    };
    const grid=new Map<string,Cell>();
    const center=new THREE.Vector3(), box=new THREE.Box3(), part=new THREE.Box3();
    for (const [id,site] of nodes) {
      const heritage=/^root\/147\/8\/\d+$/.test(id);
      if ((!id?.startsWith('authored/') && !heritage) || id==='authored/pudong/skyline' ||
          !site.visible || site.children.length<2) continue;
      const faces=site.children.filter(supports);
      if (faces.length<2) continue;
      box.makeEmpty();
      for (const mesh of faces) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(part.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld));
      }
      if (box.isEmpty() || box.max.x-box.min.x>820 || box.max.z-box.min.z>820) continue;
      box.getCenter(center);
      const key=Math.floor(center.x/125)+','+Math.floor(center.z/125);
      let cell=grid.get(key);
      if (!cell) {
        cell={sources:[],bounds:new THREE.Box3(),proxies:new THREE.Group(),detailed:true,sites:new Set(),lod:[],originals:[]};
        grid.set(key,cell);
      }
      cell.sources.push(...faces);
      cell.sites.add(site.userData.spaceBundSite ?? site.userData.spacePudongSite ?? id);
      cell.bounds.union(box);
    }
    // These faces already have their world transforms baked into the
    // proxies. Keep the source transforms for collisions and photos without
    // recomposing every static pane on each frame. Ancestor movement and
    // dynamic siblings (clock hands, gates, boats) still propagate normally.
    const fixed = new Set<THREE.Object3D>();
    for (const cell of grid.values()) {
      const {sources,proxies}=cell;
      if (sources.length<4) continue;
      cell.originals=sources.map(f=>f.geometry);
      for (const source of sources) {
        let node:THREE.Object3D|null = source;
        while (node && !fixed.has(node)) {
          fixed.add(node);
          if (node.matrixAutoUpdate) {
            node.updateMatrix();
            node.matrixAutoUpdate = false;
          }
          if (node === root) break;
          node = node.parent;
        }
      }
      const layers=new Map<THREE.MeshStandardMaterial,Face[]>();
      for (const source of sources) {
        const m=materialFor(source);
        const layer=layers.get(m);
        if (layer) layer.push(source);
        else layers.set(m,[source]);
      }
      // Changing the T2 crown tier invalidates the sun map. At wide angles
      // the three towers' originals are hidden during that redraw. Keep
      // authored shadows on their proxies, excluding non-casting glass.
      const crystal = [...cell.sites].every(site => /^bankE1[123]$/.test(site));
      for (const [material,faces] of layers) {
        const lod=merge(faces,material);
        if (crystal && faces.every(face => face.castShadow)) lod.mesh.castShadow=true;
        cell.lod.push(lod);
        proxies.add(lod.mesh);
      }
      proxies.visible=false;
      proxies.matrixAutoUpdate=false;
      proxies.name='Shanghai distant block';
      root.add(proxies);
      this.cells.push(cell);
    }
  }

  select(camera:THREE.PerspectiveCamera,subject?:string,detail=1,geometryRevision=0) {
    const lens=Math.max(1,camera.projectionMatrix.elements[5]*.42);
    if (this.subject===subject && this.lens===lens && this.detail===detail &&
        this.geometryRevision===geometryRevision && this.origin.distanceToSquared(camera.position)<4) return;
    this.geometryRevision=geometryRevision;
    this.origin.copy(camera.position);
    this.canopy.select(this.origin, lens);
    this.lens=lens;
    this.detail=detail;
    this.subject=subject;
    for (const c of this.cells) {
      const distance=c.bounds.distanceToPoint(this.origin);
      // A streamed facade, especially a pinned building on the opposite bank,
      // must not be silently replaced by its old skyline proxy.
      c.detailed=distance<lens*(c.detailed?275:225) || !!subject && c.sites.has(subject) ||
        c.sources.some((mesh,i)=>mesh.geometry!==c.originals[i]);
      if (c.detailed) continue;
      const scale=(distance/(lens*1000))**2;
      for (const lod of c.lod) {
        const cutoff=scale*(detail===1?.35:detail<.5?1.2:.75);
        let level=lod.level;
        while (level+1<thresholds.length && thresholds[level+1]<cutoff) level++;
        while (level && thresholds[level]>cutoff*1.21) level--;
        lod.level=level;
        setSilhouetteRange(lod,level);
      }
    }
  }

  reflect(run:()=>void) {
    // The mirror sees a different projection. The main draw list is already built.
    this.tanks.end();
    if (this.capturing) { run(); return; }
    try {
      for (const c of this.active) for (const lod of c.lod) {
        const level=Math.min(lod.level+1,lod.counts.length-1);
        setSilhouetteRange(lod,level);
      }
      run();
    } finally {
      for (const c of this.active) for (const lod of c.lod)
        setSilhouetteRange(lod,lod.level);
    }
  }

  // Called synchronously inside the water pass. Each selected layer replaces
  // exactly its own baked river faces, whether we borrow the current meshes
  // (including streamed detail) or the already merged base geometry.
  withNearbyReflections(eye:THREE.Vector3, radius:number,
    draw:(near:readonly THREE.Mesh[], replaced:ReadonlySet<THREE.Mesh>)=>void):boolean {
    if (this.capturing || this.detail===1 || !(radius>0)) return false;
    const candidates:{lod:Silhouette; distance:number}[]=[];
    for (const cell of this.cells) {
      if (!cell.detailed || cell.bounds.distanceToPoint(eye)>radius) continue;
      for (const lod of cell.lod) {
        const bounds=lod.mesh.geometry.boundingBox!;
        const distance=bounds.distanceToPoint(eye);
        if (distance<=radius && bounds.max.y>-.5) candidates.push({lod,distance});
      }
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    const near:Face[]=[], replaced=new Set<THREE.Mesh>();
    const restore:{mesh:Face; count:number; visible:boolean}[]=[];
    let passes=nearPasses, triangles=nearTriangles;
    try {
      for (const {lod,distance} of candidates) {
        if (!passes || triangles<1) break;
        const {mesh,sources,counts}=lod;
        const cost=reflectionCost(sources,this.root);
        if (!cost) continue;
        // A streamed interior can have over a million triangles. Reserve
        // room for adjacent wharves instead of spending the pass on one site.
        const allowance=Math.min(triangles,nearTriangles/5);
        if (distance<60 && cost.passes<=Math.min(passes,8) && cost.triangles<=allowance) {
          for (const face of sources) near.push(face);
          passes-=cost.passes;
          triangles-=cost.triangles;
        } else {
          let level=distance<120 ? 1 : 2;
          while (level<counts.length && counts[level]>allowance*3) level++;
          if (!counts[level]) continue;
          restore.push({mesh,count:mesh.geometry.drawRange.count,visible:mesh.visible});
          setSilhouetteRange(lod,level);
          near.push(mesh);
          passes--;
          triangles-=counts[level]/3;
        }
        for (const face of sources) replaced.add(face);
      }
      draw(near,replaced);
      return true;
    } finally {
      for (const {mesh,count,visible} of restore) {
        mesh.geometry.setDrawRange(0,count);
        mesh.visible=visible;
      }
    }
  }

  // Visibility changes are scoped to the draw. Selection, collision and LOD
  // swaps between frames continue to read the original authored meshes.
  draw(run:()=>void, eye?:THREE.Vector3) {
    if (this.capturing) { run(); return; }
    const restore=this.active;
    try {
      this.canopy.begin();
      for (const cell of this.cells) {
        if (cell.detailed || cell.sources.some(mesh=>!mesh.visible || !mesh.parent?.visible)) continue;
        // The whole cell passed the visibility check. Record it once for
        // reflection and restoration instead of pushing every pane per frame.
        restore.push(cell);
        cell.proxies.visible=true;
        for (const mesh of cell.sources) mesh.visible=false;
      }
      if (eye && this.detail<.8) this.tanks.begin(eye,this.cells);
      run();
    } finally {
      this.tanks.end();
      for (const cell of restore) {
        for (const mesh of cell.sources) mesh.visible=true;
        cell.proxies.visible=false;
      }
      this.canopy.end();
      restore.length=0;
    }
  }

  dispose() {
    this.canopy.dispose();
    const buffers=new Set<ArrayBuffer>();
    for (const cell of this.cells) for (const {mesh} of cell.lod) trackShanghaiGeometry(buffers,mesh.geometry);
    buffers.forEach(releaseShanghaiBuffer);
    this.cells.length=this.active.length=0;
  }

  original(run:()=>void) {
    this.capturing=true;
    try { run(); } finally { this.capturing=false; }
  }
}

// A first turn can reveal a dozen new stone, glazing or garden programs.
// Warm a single representative of each distinct variant without compiling
// every pane as a separate material. The renderer still chooses the definitive
// variant at draw time; this list is only a hint to the async compiler.
export function visitShanghaiFinishes(root:THREE.Group, visit:(item:THREE.Object3D)=>void) {
  const variants=new Set<string>();
  root.traverseVisible(object=>{
    // skylineDetail clears the camera layer on distant facades. A teleport
    // or the reverse camera can bring them straight back. Include authored
    // surfaces in the shader pass without re-enabling any drawing layers.
    if (!(object instanceof THREE.Mesh) || (!object.layers.isEnabled(0) &&
        !object.userData.spaceId && !object.parent?.userData.spaceId)) return;
    const m=object.material;
    if (!(m instanceof THREE.MeshStandardMaterial) || !m.visible) return;
    const key=[m.type,m.customProgramCacheKey(),m.side,+m.transparent,+m.flatShading,
      +(object instanceof THREE.InstancedMesh),+m.vertexColors,+!!m.alphaTest,
      m.map?.channel,m.alphaMap?.channel,m.normalMap?.channel,m.roughnessMap?.channel,
      m.metalnessMap?.channel,m.emissiveMap?.channel,m.aoMap?.channel,m.bumpMap?.channel,
      +!!object.geometry.attributes.tangent, +!!m.envMap].join('|');
    if (variants.has(key)) return;
    variants.add(key);
    visit(object);
  });
}
