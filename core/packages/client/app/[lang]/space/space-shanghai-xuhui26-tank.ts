import { Mesh } from 'three';
import { Plot, type plot } from './space-xuhui-plot';
import { bearing, world } from './space-xuhui-survey';

// Match the host tanks' Plot / Parcel finishes. A full landscape palette
// allocates a Members buffer for every finish, including unused planting.
class TankDetail extends Plot {
  private readonly pending = new Map<string, [number, number, number, number]>([
    ['chalk', [0xf1f0e9, .17, .46, .039]],
    ['zinc', [0xabb0b2, .54, .36, .025]],
    ['graphite', [0x283138, .4, .47, 0]],
  ]);

  protected override batch(key: string) {
    const finish = this.pending.get(key);
    if (finish) {
      this.paint(key, ...finish);
      this.pending.delete(key);
    }
    return super.batch(key);
  }
}

export const tankPlot: typeof plot = (title, center, build) => (lots, material, font, roads) => {
  const p = new TankDetail(material, font, ...center, title);
  build(p, lots, roads);
  const group = p.finish();
  const [x, z] = world(...center);
  group.position.set(x, 0, z);
  for (const mesh of group.children) if (mesh instanceof Mesh) {
    mesh.geometry.rotateY(-bearing);
    mesh.geometry.computeBoundingBox();
  }
  return group;
};
