import { BufferAttribute, type BufferGeometry } from 'three';

// Surveyed verge axes from skyline-261218, in the same XZ system as the
// exported city. Preserve the original carriageways and crossing gaps.
export const longwuVerges = [
  // 47006792, 1077019214
  [-4917.6,12634, -4873.7,12763.6, 6.5,8.4],
  [-4878.5,12631.6, -4837.6,12755, 5.2,9.2],
  [-4872.1,12768.2, -4828.1,12898.4, 6.5,8.4],
  [-4835.3,12761.9, -4793.5,12888.1, 5.2,9.2],
  // 1077019232, 47005263
  [-4822.3,12915, -4784.1,13043.2, 5.5,9.9],
  [-4788.7,12902.9, -4748.5,13034.8, 5.3,7.7],
  [-4782,13050.2, -4743.7,13178.4, 5.5,9.9],
  [-4747.3,13038.6, -4708.5,13165.8, 5.3,7.7],
] as const;

// Each long strip consists of two slopes. Drop exactly four triangles
// sharing the ridge endpoints, and only after their tree layer is present.
// Never alter shared source buffers or vegetation in neighbouring blocks.
export function retireLongwuStrips(geometry: BufferGeometry) {
  const p = geometry.getAttribute('position'), index = geometry.index;
  if (!p || geometry.groups.length || geometry.drawRange.start || geometry.drawRange.count !== Infinity) return;
  const count = index?.count ?? p.count;
  const owner = new Map<number,number>();
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (z < 12631 || z > 13179) continue;
    const x = p.getX(i);
    if (x < -4918 || x > -4708) continue;
    const y = p.getY(i);
    const id = longwuVerges.findIndex(([a,b,c,d,,h]) =>
      Math.abs(y + .65 - h) < .015 && (Math.hypot(a-x,b-z)<.015 || Math.hypot(c-x,d-z)<.015));
    if (id >= 0) owner.set(i, id);
  }
  if (!owner.size) return;
  const spans = longwuVerges.map(() => [] as number[]);
  const vertex = (i: number) => index ? index.getX(i) : i;
  for (let i = 0; i < count; i++) {
    const id = owner.get(vertex(i));
    if (id === undefined) continue;
    const start = i - i%3;
    if (spans[id].at(-1) !== start) spans[id].push(start);
  }
  const cuts = new Set(spans.filter(span => span.length === 4).flat());
  if (!cuts.size) return;
  const output = new (p.count > 65535 ? Uint32Array : Uint16Array)(count - cuts.size * 3);
  let j = 0;
  for (let i = 0; i < count; i+=3) {
    if (cuts.has(i)) continue;
    output[j++] = vertex(i);
    output[j++] = vertex(i+1);
    output[j++] = vertex(i+2);
  }
  geometry.setIndex(new BufferAttribute(output,1));
}
