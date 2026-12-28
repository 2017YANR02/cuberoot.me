import type { Group, Mesh, Material, BufferGeometry } from 'three';

// Authoring-only area shadows. The long room's ceiling rig is represented
// by three samples above the chairs, clear of the roof. Project actual
// tables, instruments and joinery into a small height field. Fold the result
// into the existing visibility channel before exporting the static meshes.
export function shadeJazz(group: Group) {
  const objects = (group.children as Mesh<BufferGeometry, Material>[]).filter(mesh =>
    !mesh.material.transparent && !/-(wick|shade|display)-v1$/.test(mesh.material.userData.spaceShaderKey));
  const width = 992, rows = 800, scale = 40;
  const depth = new Float32Array(width * rows);
  const n = Math.max(...objects.map(mesh => mesh.geometry.attributes.position.count));
  const u = new Float32Array(n), v = new Float32Array(n);
  const offsets = [0, width, -width, 1, -1, width*2+2, width*2-2, -width*2-2, -width*2+2];

  for (const [sx, sz] of [[-.211,.51],[.219,.411],[.061,.072]]) {
    depth.fill(0);
    for (const { geometry } of objects) {
      const p = geometry.attributes.position, indices = geometry.index!.array;
      for (let i=0; i<p.count; i++) {
        u[i]=(p.getX(i)+12-sx*p.getY(i))*scale;
        v[i]=(p.getZ(i)+4-sz*p.getY(i))*scale;
      }
      for (let i=0; i<indices.length; i+=3) {
        const a=indices[i], b=indices[i+1], c=indices[i+2];
        const h=p.getY(a), hb=p.getY(b), hc=p.getY(c);
        if (Math.max(h,hb,hc)>3.18 || Math.max(h,hb,hc)<.023) continue;
        const x=u[a], y=v[a], bx=u[b]-x, by=v[b]-y, cx=u[c]-x, cy=v[c]-y;
        const det=bx*cy-by*cx;
        if (Math.abs(det)<.00001) continue;
        const left=Math.ceil(Math.min(x,u[b],u[c])), right=Math.floor(Math.max(x,u[b],u[c]));
        const top=Math.ceil(Math.min(y,v[b],v[c])), bottom=Math.floor(Math.max(y,v[b],v[c]));
        for (let r=top;r<=bottom;r++) for (let j=left;j<=right;j++) {
          const alpha=((j-x)*cy-(r-y)*cx)/det, beta=((r-y)*bx-(j-x)*by)/det;
          if (alpha<0 || beta<0 || alpha+beta>1) continue;
          const id=r*width+j;
          depth[id]=Math.max(depth[id],h+(hb-h)*alpha+(hc-h)*beta);
        }
      }
    }
    for (const { geometry } of objects) {
      const { position:p, normal, uv }=geometry.attributes;
      for (let i=0;i<p.count;i++) {
        const y=p.getY(i);
        if (y>3.01) continue;
        const incidence=normal.getY(i)+normal.getX(i)*sx+normal.getZ(i)*sz;
        if (incidence<=.15) continue;
        const x=Math.round((p.getX(i)+12-sx*y)*scale), z=Math.round((p.getZ(i)+4-sz*y)*scale);
        const spot=x+z*width;
        let hits=0;
        for (const off of offsets) if (depth[spot+off]>y+.051) hits++;
        const strength=Math.min(1,incidence)*(.19+.125*Math.max(0,1-y));
        uv.setX(i,uv.getX(i)*(1-strength*hits/offsets.length));
      }
    }
  }
}
