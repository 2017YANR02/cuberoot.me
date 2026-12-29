import { CylinderGeometry, Mesh } from 'three';
import { block, panel, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { TAU, axis, band, faceAt, polar } from './space-shanghai-pearl-base-kit';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The three 7 m supports follow the original tower.
// https://www.cnssce.org/52/201102/1152.html
// Cap profiles, joints, light recesses and drain spacing are visual estimates.
export const pearlDetail: ShanghaiSite = {
  key: 'pearlDetail',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Oriental Pearl footings and thresholds', [-365, 1280], lots, material);
    const silver = new Members(g, finish('Satin aluminium', 0xb8c1c4, .62, .34, .035));
    const steel = new Members(g, finish('Oxide steel', 0x586268, .72, .32, .018));
    const amber = new Members(g, finish('Recessed amber strip', 0xffbc69, .08, .34, .72));

    const footRadius = 58.275;
    const slope = (footRadius - 1.4) / (93 - 2);
    const stretch = Math.hypot(1, slope);
    for (let i = 0; i < 3; i++) {
      const entry = axis + i * TAU / 3;
      const bearing = entry + Math.PI;
      const [x,,z] = polar(bearing, footRadius, 0);
      const centre: Point = [x,z];
      // Match the existing 28-sided plinth. Both edges turn into its 3.8 m
      // top, leaving the concrete leg and the centre of the cap exposed.
      band(silver, [[5.74,3.72],[5.96,3.72],[5.96,3.84],[5.89,3.84]], 28, 0, TAU, centre);
      band(amber, [[5.89,3.84],[5.89,3.92]], 28, 0, TAU, centre);
      band(silver, [[5.89,3.92],[6.04,3.92],[6.04,3.97],[6,4.01],[5.58,4.01],[5.58,3.78]], 28, 0, TAU, centre);
      for (let j = 0; j < 28; j += 2) {
        const a = j * TAU / 28;
        g.add(new CylinderGeometry(.052, .057, .042, 6), steel.material, polar(a, 5.78, 4.021, centre));
        const seam = (h: number) => polar(a, 7.4 - 1.6 * h / 3.8, h, centre);
        g.beam(seam(.12), seam(3.74), .038, steel.material);
      }

      // A horizontal slice of the sloping tube is an ellipse. Its centre
      // moves inwards as the seal rises from the plinth to the shaft.
      const foot = faceAt(bearing, footRadius);
      const seal = (angle: number) => [[3.67,3.78],[3.67,3.84],[3.57,3.93],[3.46,3.98]].map(
        ([r,h]) => foot(Math.cos(angle) * r, h, Math.sin(angle) * r * stretch - (h - 2) * slope),
      );
      let prev = seal(0);
      for (let j = 1; j <= 56; j++) {
        const next = seal(j * TAU / 56);
        for (let k = 1; k < next.length; k++) steel.quad(prev[k-1], prev[k], next[k], next[k-1]);
        prev = next;
      }

      // The entrance paving is at .11 m. Keep the grates between the
      // canopy posts and the first inlaid ring, level with its .122 m lip.
      const drain = faceAt(entry, 29.2);
      panel(g, drain, [5.05,.014,.26], [0,.108,0], steel.material);
      for (const side of [-1,1]) {
        panel(g, drain, [5.08,.018,.032], [0,.113,side*.126], silver.material);
        panel(g, drain, [.034,.017,.22], [side*2.523,.113,0], silver.material);
      }
      for (let j = -31; j <= 31; j++) {
        const u = j * .08;
        silver.strut(drain(u,.115,-.115), drain(u,.115,.115), j % 9 === 0 ? .066 : .038, 4, .012);
      }
    }
    silver.flush();
    steel.flush();
    amber.flush();
    return group();
  },
};

// Gary Todd's street view shows the primary raised triangular frame, inset
// wine-coloured circular windows and folds in the pink gallery fronts.
// https://commons.wikimedia.org/wiki/File:2010_Oriental_Pearl_Tower,_Shanghai_01.jpg
// Keep the glass, emissive grid and openings of root/133. Profile depths,
// finishes and the curvature of the gallery panes are visual estimates.
function glazingCaps(silver: Members, shadow: Members, centre: number, radius: number,
  start: number, pitch: number, rows: number, bottom: number, top: number) {
  const shell = (y: number) => {
    const row = Math.min(rows-1, Math.floor((y-start)/pitch));
    const base = start + row*pitch;
    const r = (h: number) => Math.sqrt(radius*radius-(h-centre)**2);
    return r(base) + (r(base+pitch)-r(base))*(y-base)/pitch;
  };
  // The shader's two main diagonals have 36*u +/- 6*v integral.
  // Split them at every original lathe row and every 5 degree meridian,
  // so each straight segment stays on one of the actual GLB facets.
  const step = TAU/72, halfWidth = .046;
  const latitude = (y: number) => 6 + (y-centre)*6/radius;
  const cuts = [bottom,top];
  for (let j=1; j<rows; ++j) cuts.push(start+j*pitch);
  for (let j=Math.ceil(latitude(bottom)); j<latitude(top); ++j) {
    const y = centre + (j-6)*radius/6;
    cuts.push(y);
    const lip: Point = [shell(y-.024)+.081,y-.024];
    band(shadow, [[shell(y-.058)-.014,y-.058],lip], 72);
    band(silver, [lip,[shell(y+.071)-.014,y+.071]], 72);
    // Close the meeting of two diagonal caps with a small stamped node.
    // Alternate rows shift by one meridian, as in the underlying UV grid.
    for (let i=0; i<36; ++i) {
      const face = faceAt((2*i+j)*step,0);
      const crown = face(0,y,shell(y)+.123);
      const end = (w: number,h: number) => face(w,y+h,shell(y+h)-.008);
      const tips = [end(.155,0),end(0,.147),end(-.155,0),end(0,-.147)];
      for (let k=0; k<4; ++k) silver.triangle(crown,tips[k],tips[(k+1)%4]);
    }
  }
  // The upper shoulder contracts far enough for the last diagonal edge
  // of a lathe facet to shift a descending stripe by a cap's half width.
  // Its UV crossing is where the sector and row fractions are equal.
  const base = start + (rows-1)*pitch;
  const u0 = latitude(base);
  const crossing = base + (Math.ceil(u0)-u0)/(1/pitch+6/radius);
  const shoulder = (shell(base)-shell(base+pitch))*Math.sin(step/2) > halfWidth;
  for (const sign of [-1,1]) {
    const fold = sign<0 && shoulder && crossing>base && crossing<top ? crossing : undefined;
    const levels = (fold ? [...cuts,fold] : cuts).sort((a,b) => a-b);
    for (let i=0; i<36; ++i) {
      const section = (y: number) => {
        const u = 2*i + sign*latitude(y);
        const first = Math.floor(u), t = u-first, r = shell(y);
        const a = polar(first*step,y===fold ? shell(base) : r,y);
        const b = polar((first+1)*step,y===fold ? shell(base+pitch) : r,y);
        const c = Math.cos(u*step), s = Math.sin(u*step);
        const x = a[0]*(1-t)+b[0]*t, z = a[2]*(1-t)+b[2]*t;
        const p = (w: number,d: number): Vec3 => [x+w*s+d*c,y,z-w*c+d*s];
        return [p(-halfWidth,-.01),p(0,.049),p(halfWidth,-.01)];
      };
      let prev = section(levels[0]);
      for (let j=1; j<levels.length; ++j) {
        const next = section(levels[j]);
        silver.quad(prev[0],prev[1],next[1],next[0]);
        silver.quad(prev[1],prev[2],next[2],next[1]);
        prev = next;
      }
    }
  }
}

// Follow the existing short barrel, with the outer return covering its
// 12-sided steel lip. The smoother bevel projects beyond the old end cap.
function portholes(silver: Members, shadow: Members, glass: Members) {
  const length = Math.hypot(.08,.05);
  const c = .08/length, s = .05/length;
  for (let i=0; i<36; ++i) {
    const angle = i*TAU/36;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const at = (a: number, r: number, depth: number): Vec3 => {
      const h = r*Math.cos(a), w = r*Math.sin(a);
      const d = 21.83 + c*depth + s*h;
      return [ca*d-sa*w,80.41-s*depth+c*h,sa*d+ca*w];
    };
    // The 12 original corners span r=.677-.682 at depths -.097 to -.047.
    // Allow for the inradius of the new 20-sided return at those depths.
    const profile = (a: number) => [
      at(a,.681,-.31), at(a,.714,.067), at(a,.595,.025),
    ];
    let prev = profile(0);
    const centre = at(0,0,.037);
    for (let j=1; j<=20; ++j) {
      const next = profile(j*TAU/20);
      silver.quad(prev[0],next[0],next[1],prev[1]);
      shadow.quad(prev[1],next[1],next[2],prev[2]);
      glass.triangle(centre,prev[2],next[2]);
      prev = next;
    }
  }
}

// Use the actual 24 x 16 meridians and parallels of the four metallic
// spheres. The fifth sphere has independent lodging windows and seals.
function linkSeams(shadow: Members) {
  for (let level=0; level<4; ++level) {
    const centre = 135.225+level*22.45;
    for (let i=0; i<24; ++i) {
      const a = i*TAU/24, c = Math.cos(a), s = Math.sin(a);
      // Fold the bearing into one sector to omit seams behind a 9 m shaft.
      const delta = Math.acos(Math.cos(3*(a-axis)))/3;
      if (9.1*Math.sin(delta)<4.5) continue;
      const at = (j: number, w: number): Vec3 => {
        const t = j*Math.PI/16, r = 7.376*Math.cos(t);
        return [c*r-s*w,centre+7.376*Math.sin(t),s*r+c*w];
      };
      for (let j=-6; j<6; ++j)
        shadow.quad(at(j,-.023),at(j+1,-.023),at(j+1,.023),at(j,.023));
    }
    for (const j of [-4,-2,0,2,4]) {
      const t = j*Math.PI/16;
      const edge = (d: number): Point => [7.393*Math.cos(t+d),centre+7.393*Math.sin(t+d)];
      // End each arc one station inside the shaft, keeping the original
      // 15-degree divisions. At the shoulders the exposed arc is wider.
      const inset = Math.abs(j)===4 ? 0 : 1;
      for (let k=0; k<3; ++k) {
        const first = k*8+inset, last = k*8+7-inset;
        band(shadow,[edge(-.0036),edge(.0036)],last-first,first*TAU/24,last*TAU/24);
      }
    }
  }
}

// The three shafts have seven ties per side. Only six are fully exposed
// below the 45 m sphere. Preserve all of the original transverse beams.
// https://www.jfdaily.com/wx/detail.do?id=12785
function bridgeFrames(silver: Members, shadow: Members, rose: Members, pickets: Members) {
  const wall = [[-6.1,8.7],[-5,9.3],[-3.7,7.85],[0,8.4],[3.7,7.85],[5,9.3],[6.1,8.7]];
  for (let side=0; side<3; ++side) {
    const angle = axis + (side+.5)*TAU/3;
    const frame = faceAt(angle,0);
    for (let tier=0; tier<6; ++tier) {
      const y = 124 + tier*22.45;
      for (let j=1; j<wall.length; ++j) {
        const [u,v] = wall[j-1], [w,d] = wall[j];
        const at = (t: number,h: number,out: number,offset=0) =>
          frame(-(u+(w-u)*t+offset),y+h,v+(d-v)*t+out);
        const span = Math.hypot(w-u,d-v);
        // Six subtly faceted panes bow out from the two central chords.
        // Keep the original burgundy reveals in the folded side returns.
        if (j===3 || j===4) {
          const point = (t: number,h: number,d=0,offset=0) => at(t,h,.055+.29*t*(1-t)+d,offset);
          for (let k=0; k<3; ++k) {
            const a = k/3, b = (k+1)/3;
            rose.quad(point(a,-.79),point(a,.79),point(b,.79),point(b,-.79));
            shadow.quad(at(a,-.79,-.012),point(a,-.79),point(b,-.79),at(b,-.79,-.012));
            silver.quad(point(a,.79),at(a,.79,-.012),at(b,.79,-.012),point(b,.79));
            if (k || j===4) {
              // Fold the cover into each adjacent pane. The concealed
              // backs of the mullions do not need a separate surface.
              const seal = (i: number,h: number) => point(a,h,i ? -.012 : .034,i*.029);
              for (const i of [-1,0])
                silver.quad(seal(i,-.802),seal(i,.802),seal(i+1,.802),seal(i+1,-.802));
            }
          }
        }
        if (j===1 || j===2 || j===6) shadow.strut(at(0,-.805,.02),at(0,.805,.02),.057);
        if (j===6) shadow.strut(at(1,-.805,.02),at(1,.805,.02),.057);
        if (j===3 || j===5) {
          const [start,end] = j===3 ? [.065,-.01] : [-.01,.065];
          shadow.quad(at(0,-.79,start),at(0,-.79,end),at(0,.79,end),at(0,.79,start));
          silver.strut(at(0,-.802,.057),at(0,.802,.057),.042);
        }
        // The lowest rail is sparse. Higher decks use closely spaced
        // pickets between the original posts, without a horizontal midrail.
        if (tier) {
          // Use both strands of the existing 17/m filtered screen along
          // the same axis. Two adjacent lines resolve as one 27 mm blade.
          const n = Math.ceil(span/.22)/17, shift = .058/17;
          const a = at(0,1.944,0), b = at(0,2.597,0);
          const c = at(1,2.597,0), e = at(1,1.944,0);
          pickets.triangle(a,b,c,0,shift,0,shift,n,n+shift);
          pickets.triangle(a,c,e,0,shift,n,n+shift,n,n+shift);
        } else {
          const count = Math.ceil(span/1.35);
          for (let k=1; k<count; ++k) {
            const t = k/count;
            silver.strut(at(t,1.944,0),at(t,2.597,0),.042,3);
          }
        }
        // Recessed soffit and chamfered drip edge below each glazed fold.
        shadow.quad(at(0,-1.906,-.04),at(0,-1.906,.184),at(1,-1.906,.184),at(1,-1.906,-.04));
        silver.quad(at(0,-1.906,.184),at(0,-1.79,.142),at(1,-1.79,.142),at(1,-1.906,.184));
        silver.quad(at(0,-1.79,.142),at(0,-1.764,-.02),at(1,-1.764,-.02),at(1,-1.79,.142));
      }
    }
  }
}

// Separate from the already baked pearlDetail site and its entrance grates.
export const pearlTowerDetail: ShanghaiSite = {
  key: 'pearlTowerDetail',
  ways: [],
  build(lots, material) {
    const { g,finish,group } = block('Oriental Pearl glazing caps',[-365,1280],lots,material);
    const silver = new Members(g,finish('Satin aluminium',0xd2d6da,.36,.39,.25));
    const shadow = new Members(g,finish('Anodised recess',0x525f69,.39,.42,.092));
    const glass = new Members(g,finish('Burgundy lenses',0x642d3c,.29,.2,.128));
    const rose = new Members(g,finish('Gallery panes',0xd77195,.4,.23,.32));
    const pickets = new Members(g,wireNet(finish('Gallery pickets',0xd2d6da,.32,.4,.25)));
    pickets.material.forceSinglePass = true;
    glazingCaps(silver,shadow,93,25,85,5/3,3,85.10,89.87);
    glazingCaps(silver,shadow,93,25,93.65,9.35/5,5,93.82,102.91);
    glazingCaps(silver,shadow,272.5,22.5,271.4,2.3,7,271.415,287.39);
    portholes(silver,shadow,glass);
    linkSeams(shadow);
    bridgeFrames(silver,shadow,rose,pickets);
    silver.flush();
    shadow.flush();
    glass.flush();
    rose.flush();
    pickets.flush();
    const result = group();
    // These four skins can share a depth sample with their substrate
    // when the camera uses the walking near plane. Keep depth testing,
    // but let the skins win ties regardless of tile loading order.
    const skins = [silver.material,shadow.material,glass.material,rose.material];
    for (const mesh of result.children) {
      // The tower already casts its silhouette into the city shadow map.
      mesh.castShadow = false;
      if (mesh instanceof Mesh && !Array.isArray(mesh.material) && skins.includes(mesh.material))
        mesh.renderOrder = 1;
    }
    return result;
  },
};
