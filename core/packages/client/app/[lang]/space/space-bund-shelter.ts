// Model-space roof envelopes. Same metre data drives the CPU query and the
// particle shaders. Leave the river terraces and the tea deck open to rain.
const shelters = [
  // centre x,z, half width/depth, world height, plan rotation (radians)
  [-1115.5,849.1,20.8,10.9,46.07,0],
  [-1117.5,852,24.4,9.32,10.05,0],
  [-1120.6,851.59,20.42,13.91,9.77,0],
  [-1098.1,842.7,18.95,12.2,9.73,-.583],
  [-1081.55,841.54,13.11,16.56,11.61,-.583],
  [-1077.4,848.6,13.45,14.59,9.18,-.583],
  [-1295.1,791.9,14.94,12.43,54.84,0],
  [-1209.57,818.669,4.292,1.318,3.8,.17799],
  [-1205.103,810.048,12.6,8.38,20.8,.17799],
  [-1188.576,791.887,10.28,28.64,20.8,.17799],
  [-1020.891,831.465,11.17,1.585,18.90,-.58355159436583],
  [-1019.841,833.055,4.91,.33,18.90,-.58355159436583],
  [-1014.896,792.541,6.35,3.965,16.55,-.58355159436583],
  [-1021.335,804.06,3.43,1.77,16.072,-.58355159436583],
  [-972.438,782.344,13.97,9.26,16.09,-.58355159436583],
  [-1452.3744,920.0017,4.86,12.215,9.14,0.3729877218],
  [-1451.4981,917.7621,9.86,9.81,8.9,0.3729877218],
] as const;

// Keep the fast rejection outside all rotated roofs as the walk extends
// along both banks. The CPU and the particle passes use the same extents.
const corners=shelters.map(([x,z,w,d,,a])=>{
  const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  const dx=w*c+d*s, dz=d*c+w*s;
  return [x-dx,z-dz,x+dx,z+dz];
});
const [west,north,east,south]=[0,1,2,3].map(i=>{
  const values=corners.map(c=>c[i]);
  return i<2?Math.floor(Math.min(...values))-1:Math.ceil(Math.max(...values))+1;
});

// White Magnolia uses way/442978949 for its bearing, not its parcel outline.
// Inset the 51F ceiling and the inner crown slab (world Y includes -0.65 m).
// Give the tower its own bounds so it cannot widen the older 17-roof search.
const mx=-521.54, mz=236.7, mc=.95141698, ms=.30790538;
const officeTop=234.12, crownTop=305.70;
export function bundRoof(x:number,z:number) {
  if (Math.abs(z-mz)<32 && Math.abs(x-mx)<32) {
    const u=Math.abs((x-mx)*mc+(z-mz)*ms), v=Math.abs((z-mz)*mc-(x-mx)*ms);
    const side=Math.max(u,v), along=Math.min(u,v);
    if (side<=15.5) return crownTop;
    if (side<=Math.min(23.1+.005*along*along,24.35) && side+along<=47) return officeTop;
  }
  if (x<west || x>east || z<north || z>south) return -120;
  let top = -120;
  for (const [cx,cz,w,d,h,a] of shelters) {
    const c=Math.cos(a),s=Math.sin(a);
    if (Math.abs((x-cx)*c+(z-cz)*s) <= w && Math.abs((z-cz)*c-(x-cx)*s) <= d) top=Math.max(top,h);
  }
  return top;
}

export const bundRoofShader = /* glsl */ `
  if (abs(p.y - ${mz}) < 32. && abs(p.x - ${mx}) < 32.) {
    vec2 d = p - vec2(${mx}, ${mz});
    float u = abs(dot(d,vec2(${mc},${ms}))), v = abs(dot(d,vec2(${-ms},${mc})));
    float side = max(u,v), along = min(u,v);
    if (side <= 15.5) return ${crownTop};
    if (side <= min(23.1+.005*along*along,24.35) && side+along <= 47.) return ${officeTop};
  }
  if (p.x < ${east}. && p.x > ${west}. && p.y > ${north}. && p.y < ${south}.) {
    float roof = -120.;
    ${shelters.map(([x,z,w,d,h,a])=>{
      const c=Math.cos(a).toFixed(8),s=Math.sin(a).toFixed(8);
      return `{
        vec2 delta = p - vec2(${x.toFixed(3)},${z.toFixed(3)});
        if (abs(dot(delta, vec2(${c}, ${s}))) <= ${w.toFixed(3)} &&
            abs(dot(delta, vec2(${(-Math.sin(a)).toFixed(8)}, ${c}))) <= ${d.toFixed(3)}) roof=max(roof, ${h.toFixed(3)});
      }`;
    }).join('\n')}
    return roof;
  }
`;
