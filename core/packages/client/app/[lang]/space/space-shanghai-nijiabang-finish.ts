import * as THREE from 'three';
import { BED_KEY } from './space-shanghai-garden';
import { LEAF_KEY } from './space-shanghai-planting';

type Plant = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

// Subdivide the existing grass only around the root crowns. Barycentric
// interpolation leaves its surface, outer edges and walking heights intact.
type RootFootprint = { at: THREE.Vector2; radius: number };
function rootShade(roots: RootFootprint[], turf: Set<number>, points: THREE.Vector3[],
  colors: THREE.Color[], normals: number[], index: number[]) {
  const end = index.length, sides = 10;
  for (let i = 0; i < end; i += 3) {
    if (!turf.has(index[i])) continue;
    const ids = index.slice(i,i+3);
    const rim = ids.map(j => new THREE.Vector2(points[j].x,points[j].z));
    const ab = rim[1].clone().sub(rim[0]), ac = rim[2].clone().sub(rim[0]);
    const area = ab.cross(ac);
    if (Math.abs(area) < 1e-6) continue;
    const weights = (p: THREE.Vector2) => {
      const d = p.clone().sub(rim[0]), b = d.cross(ac)/area, c = ab.cross(d)/area;
      return [1-b-c,b,c];
    };
    const inside = roots.filter(p => Math.min(...weights(p.at)) > .0001);
    if (!inside.length) continue;
    // Shrink just the edge-facing part of each footprint to stay on
    // this grass triangle. The ring matches its unshaded boundary.
    const holes = inside.map(({at:root,radius}) => {
      const w = weights(root);
      return Array.from({length:sides}, (_,k) => {
        const a = 2*Math.PI*k/sides;
        const p = new THREE.Vector2(Math.cos(a),Math.sin(a)).multiplyScalar(radius).add(root);
        // Ease toward the edge. Hard clipping would put several
        // consecutive ring samples on one line.
        const edge = Math.max(...weights(p).map((v,j) => 1-v/w[j]));
        return p.lerp(root,edge/(1+edge));
      });
    });
    const faces = THREE.ShapeUtils.triangulateShape(rim,holes);
    if (faces.length !== 1+inside.length*(sides+2)) continue;
    const vertex = (p: THREE.Vector2, shade: number) => {
      const pos = new THREE.Vector3(), color = new THREE.Color(0), normal = new THREE.Vector3();
      weights(p).forEach((w,j) => {
        const id = ids[j];
        pos.addScaledVector(points[id],w);
        color.add(colors[id].clone().multiplyScalar(w*shade));
        normal.addScaledVector(new THREE.Vector3().fromArray(normals,3*id),w);
      });
      normal.normalize();
      normals.push(normal.x,normal.y,normal.z);
      colors.push(color);
      return points.push(pos)-1;
    };
    const winding = (a:number,b:number,c:number) => area < 0 ? [a,c,b] : [a,b,c];
    inside.forEach((root,j) => {
      const center = vertex(root.at,.57), ring = holes[j].map(p => vertex(p,1));
      ids.push(...ring);
      ring.forEach((a,k) => index.push(...winding(center,a,ring[(k+1)%sides])));
    });
    faces.forEach(([a,b,c],k) => {
      const tri = winding(ids[a],ids[b],ids[c]);
      if (k) index.push(...tri);
      else index.splice(i,3,...tri);
    });
  }
}

// The atlas contains separated blades. Give each low spray a tapered
// woody axis exactly on its UV centre line, sharing the opaque bed pass.
function woodyShoots(cards: number[], pos: number[], points: THREE.Vector3[], colors: THREE.Color[],
  normal: number[], index: number[]) {
  const bark = new THREE.Color(0x5b4634), twig = new THREE.Color(0x635938);
  const up = new THREE.Vector3(0,1,0), offset = new THREE.Vector3();
  for (const start of cards) {
    const p = (i:number) => new THREE.Vector3().fromArray(pos,3*(start+i));
    const root = p(0).lerp(p(1),.5);
    const tip = p(2).lerp(p(3),.5).lerp(root,.035);
    const axis = tip.clone().sub(root);
    const radius = THREE.MathUtils.clamp(axis.length()*.014,.005,.012);
    axis.normalize();
    offset.crossVectors(axis,up);
    if (offset.lengthSq() < 1e-8) offset.set(1,0,0);
    offset.normalize();
    const base = points.length;
    for (let j = 0; j < 3; j++) {
      points.push(root.clone().addScaledVector(offset,radius));
      colors.push(bark);
      normal.push(offset.x,offset.y,offset.z);
      index.push(base+j,base+(j+1)%3,base+3);
      offset.applyAxisAngle(axis,2*Math.PI/3);
    }
    points.push(tip);
    colors.push(twig);
    normal.push(axis.x,axis.y,axis.z);
  }
}

// AH03 uses the same four finishes for the slope, reeds and solid lobes.
// The GLB splits each face at its normal and UV seams. Weld exactly matching
// positions across these finishes, without touching the stream's buffers.
function woodland(parts: Plant[]) {
  const byPosition = new Map<string, number>();
  const points: THREE.Vector3[] = [], colors: THREE.Color[] = [];
  const index: number[] = [], edges: number[][] = [];
  const meadow = new Set<number>();
  for (const part of parts) {
    const {geometry:g, material:m} = part;
    const p = g.getAttribute('position'), map: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const key = x + ',' + y + ',' + z;
      let id = byPosition.get(key);
      if (id === undefined) {
        id = points.length;
        byPosition.set(key, id);
        points.push(new THREE.Vector3(x,y,z));
        colors.push(new THREE.Color(0));
        edges.push([]);
      }
      map.push(id);
      if (part === parts[0]) meadow.add(id);
    }
    for (let i = 0; i < g.index!.count; i += 3) {
      const a = map[g.index!.getX(i)], b = map[g.index!.getX(i+1)], c = map[g.index!.getX(i+2)];
      index.push(a,b,c);
      edges[a].push(b,c); edges[b].push(c,a); edges[c].push(a,b);
      colors[a].add(m.color); colors[b].add(m.color); colors[c].add(m.color);
    }
  }

  const bed = new THREE.BufferGeometry();
  bed.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => p.toArray()),3));
  bed.setIndex(index);
  bed.computeVertexNormals();
  const normal = bed.getAttribute('normal');
  const pos: number[] = [], normals: number[] = [], uv: number[] = [], leaves: number[] = [];
  const stems: number[] = [], roots: RootFootprint[] = [];
  const grass = parts[0].material.color, green = parts[1].material.color;
  const seen = new Uint8Array(points.length), band = new Uint8Array(points.length);
  for (let i = 0; i < points.length; i++) {
    if (seen[i]) continue;
    const ids = [i], bounds = new THREE.Box3();
    let corners = 0, slope = false;
    seen[i] = 1;
    for (const id of ids) {
      bounds.expandByPoint(points[id]);
      slope ||= meadow.has(id);
      corners += edges[id].length / 2;
      for (const j of edges[id]) if (!seen[j]) { seen[j] = 1; ids.push(j); }
    }
    // tuft() has two rings of 5, 6 or 7 vertices plus tip and foot.
    // Reeds have 33 vertices on an open fan and receive no branch cards.
    const hull = !slope && [12,14,16].includes(ids.length) && corners === 6*ids.length-12;
    const center = bounds.getCenter(new THREE.Vector3());
    const radius = (bounds.max.x-bounds.min.x + bounds.max.z-bounds.min.z)*.25;
    const shrub = ids.length === 12, height = bounds.max.y-bounds.min.y;
    const spreading = shrub && radius > height*.72;
    // The level south meadow reaches from the end of the inlet terrace
    // to the start of the ramp. Keep the tidal bank and the ramp intact.
    const verge = shrub && center.z >= 31 && center.z < 48.3 && center.x > 0 && center.x < 30;
    if (verge && hull) roots.push({ at:new THREE.Vector2(center.x,center.z), radius:Math.min(.49,.37*radius) });
    // Recover the planted centre from tuft()'s foot (-.762 h) and
    // tip (+.917 h). The lower row follows the path at y=.434.
    const low = bounds.min.y + height*(.762/1.679) < .5;
    const soil = low ? .434 : .547;
    const spanX = (bounds.max.x-bounds.min.x)*.5, spanZ = (bounds.max.z-bounds.min.z)*.5;
    const foot = ids.find(id => points[id].y === bounds.min.y)!;
    const top = ids.find(id => points[id].y === bounds.max.y)!;
    for (const id of ids) {
      if (!edges[id].length) continue;
      const tint = colors[id].multiplyScalar(2/edges[id].length);
      if (slope) { meadow.add(id); tint.lerp(grass,.42); }
      if (!hull) continue;
      const p = points[id];
      const axis = p.clone().sub(center).normalize();
      // A broad crown transmits skylight even on the lower ring. Keep a
      // continuous, gently upward leaf normal across all the old flat faces.
      const n = new THREE.Vector3().fromBufferAttribute(normal,id);
      n.y = .53 + .47*n.y;
      n.normalize();
      normal.setXYZ(id,n.x,n.y,n.z);
      tint.lerp(green, .23 + .43*Math.max(0,-axis.y));
      if (shrub && p.y === bounds.min.y) {
        if (verge) { p.x = center.x; p.z = center.z; }
        continue;
      }
      // Both layouts reuse the left 44.5% of tree_small_02.
      const phase = p.x*17.5 + p.z*11.7 + p.y*9.2;
      if (verge) {
        // Turn the former opaque cushion into a narrow root crown.
        // Keep its taper in the same shadow pass as the actual stems.
        const cap = id === top, skirt = edges[id].includes(foot);
        const sway = Math.sin(phase);
        p.lerp(center,cap ? .97 : skirt ? .90 : .93);
        p.y = soil + height*(cap ? .074 : skirt ? -.11+.02*sway : .020+.012*sway);
        tint.setHex(0x5b4634).multiplyScalar(skirt ? .59 : .83);
        // Branches fan out from the root, with a steeper second rank.
        // Keep the two edges parallel so their centre coincides with
        // the physical shoot at every height.
        const count = !cap && low && (spreading || !skirt) ? 2 : 1;
        for (let j = 0; j < count; j++) {
          const a = Math.atan2(axis.z,axis.x) + (j ? .31 : -.28) + .09*sway;
          const x = Math.cos(a), z = Math.sin(a);
          const start = pos.length/3, twist = Math.sin(phase+2*j);
          const width = (low && spreading ? .337 : .31) + .044*twist;
          const reach = cap ? .18 : skirt ? .625+.08*j : .46+.085*j;
          const rise = (cap ? .56 : skirt ? .45-.024*j : .50) + .042*twist + (low ? 0 : .048*sway);
          for (let k = 0; k < 4; k++) {
            const side = k & 1, tip = k >> 1;
            const lateral = (side-.5)*width + (tip ? .094 : .026)*twist;
            const d = (tip ? reach : .118) + lateral*.24*twist;
            const u = d*x-lateral*z, v = d*z+lateral*x;
            const y = soil + height*((tip ? rise : -.084)+lateral*.13*sway);
            pos.push(center.x+u*spanX,y,center.z+v*spanZ);
            n.set(-u,tip ? 1.4 : .83,-v).normalize();
            normals.push(n.x,n.y,n.z);
            uv.push(side === j ? .002 : .444,tip ? .004 : .992);
          }
          leaves.push(start,start+3,start+2, start,start+1,start+3);
          stems.push(start);
        }
        continue;
      }
      // Start with the same tangent sprays on the upper tree branches.
      const a = Math.atan2(axis.z,axis.x);
      const across = new THREE.Vector3(-Math.sin(a),0,Math.cos(a)).applyAxisAngle(axis,phase);
      const along = new THREE.Vector3().crossVectors(axis,across).multiplyScalar(.8).addScaledVector(axis,.46);
      let size = Math.min(shrub ? .72*height : 2.85, radius*(1 + .12*Math.cos(phase)));
      const anchor = p.clone().lerp(center,shrub ? .34 : .23);
      // Spread the lower sprays along the long foot-to-ring edges. On
      // broad shrubs cover each shoulder edge once and use the nearest
      // upper neighbour for the short sides. Retain compact, upright shrubs.
      const lower = edges[id].includes(foot), upper = edges[id].includes(top);
      if (!shrub || spreading) band[id] = lower ? 1 : upper ? 2 : 0;
      let end: number | undefined;
      if (!shrub && lower) end = foot;
      if (spreading && upper) end = edges[id].find(j => edges[j].includes(top) &&
        (points[j].x-center.x)*axis.z > (points[j].z-center.z)*axis.x);
      if (spreading && lower) for (const j of edges[id]) {
        if (!edges[j].includes(top)) continue;
        if (end === undefined || p.distanceToSquared(points[j]) < p.distanceToSquared(points[end])) end = j;
      }
      if (end !== undefined && end !== id) {
        const q = points[end], length = p.distanceTo(q);
        const dir = p.clone().sub(q).multiplyScalar(1/length);
        anchor.copy(q).lerp(p,.5 + .05*Math.cos(phase));
        across.copy(anchor).sub(center);
        across.addScaledVector(dir,-across.dot(dir)).normalize().applyAxisAngle(dir,.24*Math.cos(phase));
        along.copy(dir).multiplyScalar(.94).addScaledVector(across,.31);
        size = shrub ? Math.min(.8*height,.86*length) : Math.min(size*.88,.84*length);
        anchor.addScaledVector(across,.08*size).addScaledVector(along,-.48*size);
      }
      const start = pos.length/3;
      for (let k = 0; k < 4; k++) {
        const side = k & 1, tip = k >> 1;
        const v = anchor.clone().addScaledVector(along,tip*size).addScaledVector(across,(side-.5)*size*.5);
        // Keep low branches inside the planted bank along the narrow trail.
        if (shrub && !spreading) v.clamp(bounds.min,bounds.max).lerp(center,.12);
        if (spreading) {
          v.x = THREE.MathUtils.clamp(v.x,bounds.min.x,bounds.max.x);
          v.z = THREE.MathUtils.clamp(v.z,bounds.min.z,bounds.max.z);
          const inset = lower ? .025 : .08;
          v.x += (center.x-v.x)*inset;
          v.z += (center.z-v.z)*inset;
          v.y = Math.max(bounds.min.y,v.y);
        }
        pos.push(v.x,v.y,v.z);
        normals.push(n.x,n.y,n.z);
        uv.push(side ? .444 : .002, tip ? .004 : .992);
      }
      leaves.push(start,start+2,start+3, start,start+3,start+1);
    }
  }
  // Round the upright ribs between the two rings, keeping each new
  // point shared by both adjoining faces. Keep caps, turf and reeds
  // out of the rib split.
  const ribs = new Map<number, number>(), normalsOut = Array.from(normal.array);
  const originalLength = index.length;
  for (let i = 0; i < originalLength; i += 3) {
    if (!band[index[i]] || !band[index[i+1]] || !band[index[i+2]]) continue;
    // In each side quad the lone lower (or upper) corner leads to a
    // vertical rib in winding order. Keep the original diagonal intact.
    for (let j = 0; j < 3; j++) {
      const a = index[i+j], b = index[i+(j+1)%3], c = index[i+(j+2)%3];
      if (band[a] === band[b] || band[b] !== band[c]) continue;
      const reverse = b*band.length + a;
      let id = ribs.get(reverse);
      if (id === undefined) {
        const n = new THREE.Vector3().fromBufferAttribute(normal,a)
          .add(new THREE.Vector3().fromBufferAttribute(normal,b)).normalize();
        normalsOut.push(n.x,n.y,n.z);
        const out = n.setY(0).normalize();
        const rise = Math.min(.118,points[a].distanceTo(points[b])*.059);
        id = points.length;
        points.push(points[a].clone().lerp(points[b],.5).addScaledVector(out,rise));
        colors.push(colors[a].clone().lerp(colors[b],.5));
        ribs.set(a*band.length + b,id);
      } else ribs.delete(reverse);
      index[i] = a; index[i+1] = id; index[i+2] = c;
      index.push(id,b,c);
      break;
    }
  }
  // Keep the original closed hulls if a later export has an unpaired rib.
  if (ribs.size) colors.length = band.length;
  else {
    rootShade(roots,meadow,points,colors,normalsOut,index);
    woodyShoots(stems,pos,points,colors,normalsOut,index);
    bed.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(p => p.toArray()),3));
    bed.setAttribute('normal',new THREE.Float32BufferAttribute(normalsOut,3));
    bed.setIndex(index);
  }
  // Preserve the green material's illumination uniform at night. Vertex
  // multipliers use linear colour and may exceed one on the bright tips.
  bed.setAttribute('color',new THREE.Float32BufferAttribute(colors.flatMap(c =>
    [c.r/green.r,c.g/green.g,c.b/green.b]),3));
  const sprays = new THREE.BufferGeometry();
  sprays.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  sprays.setAttribute('normal', new THREE.Float32BufferAttribute(normals,3));
  sprays.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  sprays.setIndex(leaves);
  return {bed,sprays};
}

// Only called after the close tile has been installed. The original four
// meshes stay in the stream and own their buffers throughout the swap.
export function finishNijiabang(root: THREE.Object3D): () => void {
  const skip = () => {};
  if (root.userData.spacePudongSite !== 'bankAH03') return skip;
  const parts: Plant[] = [];
  const identity = new THREE.Matrix4();
  for (const role of ['grassy berm','broadleaf canopy','deep cover','fresh growth','outer twigs']) {
    const o = root.children.find(o => o.userData.spaceName === 'Nijiabang mouth woodland ' + role);
    if (!(o instanceof THREE.Mesh) || !o.visible || !o.matrix.equals(identity) ||
        !(o.material instanceof THREE.MeshStandardMaterial) || !o.geometry.index ||
        o.material.userData.spaceShaderKey !== (role === 'outer twigs' ? LEAF_KEY : BED_KEY)) return skip;
    parts.push(o);
  }
  const twigs = parts.pop()!;
  if (!twigs.material.map || !twigs.material.alphaTest || !twigs.material.alphaToCoverage) return skip;
  const {bed,sprays} = woodland(parts);
  if (!sprays.index!.count) { bed.dispose(); sprays.dispose(); return skip; }
  const source = parts[1], material = source.material.clone();
  material.vertexColors = true;
  material.onBeforeCompile = source.material.onBeforeCompile;
  material.customProgramCacheKey = source.material.customProgramCacheKey;
  // The atlas has a white glTF base factor. At night tint the city wash
  // with the sampled, colour-corrected leaf instead of that white factor.
  // Both sets of cutouts share this local material and the original maps.
  const original = twigs.material, leaves = original.clone();
  leaves.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader,renderer);
    // packedFoliage caps the sampled green at .56. Fade the local warm
    // bounce to zero at that cap and keep it inside the night term.
    shader.fragmentShader = shader.fragmentShader.replace(
      'diffuse*cityNight*cityIllumination',
      '(diffuseColor.rgb+vec3(.423,.55,.186)*(.56-diffuseColor.g))*cityNight*cityIllumination');
  };
  leaves.customProgramCacheKey = () => original.customProgramCacheKey() + '-nijiabang-leaf-v2';
  const cover = new THREE.Mesh(bed,material), fringe = new THREE.Mesh(sprays,leaves);
  cover.name = 'Nijiabang joined ground and lobes';
  fringe.name = 'Nijiabang outer foliage';
  cover.castShadow = source.castShadow;
  cover.receiveShadow = source.receiveShadow;
  fringe.receiveShadow = twigs.receiveShadow;
  twigs.material = leaves;
  root.add(cover,fringe);
  for (const part of parts) part.visible = false;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    cover.removeFromParent();
    fringe.removeFromParent();
    for (const part of parts) part.visible = true;
    twigs.material = original;
    bed.dispose(); sprays.dispose(); material.dispose(); leaves.dispose();
    // The original branch material and its textures still belong to the city.
  };
}
