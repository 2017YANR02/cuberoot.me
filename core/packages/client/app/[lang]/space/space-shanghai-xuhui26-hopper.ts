import { BufferAttribute, Mesh, type BufferGeometry } from 'three';
import { block, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bearing, grade, origin } from './space-shanghai-long-shore-survey';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Beipiao Wharf. West, courtyard and riverside cuts, respectively.
// Hufton + Crow, photographs 008/029, 006/007/012 and 002:
// https://www.huftonandcrow.com/projects/gallery/long-museum-west-bund/
// Deshaus, northwest elevation and views from the entrance:
// https://www.gooood.cn/long-museum-west-bund-deshaus.htm
// Keep the existing rails, columns, flanges and discharge gates. The two
// runs occupy bays 0..7 and 15..32 of museumHoppers. Only dress the three
// faces visible in the photographs. The depth of the broken edges is inferred.
const first = -7.4, last = 95.7, pitch = (last-first)/32;
const station = (i: 0 | 15 | 32) => first+i*pitch;
type Parts = { iron: Members; rust: Members; scale: Members };
type Corner = [height: number, out: number];
type Fold = [Corner,Corner,Corner,Corner];

// A folded channel is open at the back, where it seats on the girder.
function channel(m: Members, at: Face, a: number, b: number, section: Fold) {
  const p = section.map(([y,d]) => at(a,y,d)), q = section.map(([y,d]) => at(b,y,d));
  for (let i=1; i<p.length; i++) m.quad(p[i-1],q[i-1],q[i],p[i]);
  m.quad(p[0],p[1],p[2],p[3]);
  m.quad(q[3],q[2],q[1],q[0]);
}

// The original form marks stand 47 mm off the beam. Turn the lower edge
// of each scab into its face and tuck the sides behind the old vertical ribs.
function staining(m: Members, at: Face, from: number, to: number, seam: number, wash: number[],
  turn?: 'left' | 'right') {
  const edge = (i: number) => {
    const x = from + i/(wash.length-1)*(to-from);
    return [at(x,seam,.025),at(x,seam+.034,.063),
      at(x,wash[i],.069), at(x,7.452,.067)];
  };
  let a = edge(0);
  for (let i=1; i<wash.length; i++) {
    const b = edge(i);
    for (let j=1; j<a.length; j++) m.quad(a[j-1],b[j-1],b[j],a[j]);
    a = b;
  }
  if (turn) {
    const v = turn==='left' ? from : to;
    const lip = turn==='left' ? edge(0) : a.reverse();
    for (let i=1; i<lip.length; i++)
      m.quad(at(v,lip[i-1][1],-.011),lip[i-1],lip[i],at(v,lip[i][1],-.011));
  }
}

// Vary the wash across the existing bays without another detail texture.
// The outer end beside the old railway is much darker at its upper edge
// than the cut in the entrance court. Exposed aggregate stays pale there.
function runoff(geometry: BufferGeometry) {
  const p = geometry.getAttribute('position');
  const tint = new BufferAttribute(new Uint8Array(3*p.count),3,true);
  for (let i=0; i<p.count; i++) {
    const u = p.getX(i), y = p.getY(i), v = p.getZ(i);
    const court = Math.abs(u-station(15))<pitch;
    const wet = Math.abs(u-first)<pitch ? .77 : court ? .14 : .43;
    const track = .5+.31*Math.cos(v*5.17)+.19*Math.sin(v*2.21);
    const edge = Math.min(1,Math.max(0,(y-5.92)/1.45));
    const value = (court ? .34+.66*edge : .76) * (1-wet*edge*(.68+.55*track));
    tint.setXYZ(i,value*(court ? .84 : 1),value*(1-.24*wet*edge),value*(1-.35*wet*edge));
  }
  geometry.setAttribute('color',tint);
}

// The webs above the transverse walls were cut short. Two outer stubs
// already exist per end. Add only the intermediate broken sections.
function remnant(m: Parts, at: Face, x: number, y: number, side: 1 | -1) {
  const cut = (offset: number, loss: number, depth: number) => {
    const t = x+side*offset;
    return [at(t,7.44,-.354),at(t,7.44,-.067),at(t,y-loss,depth),at(t,y-loss*.34,-.354)];
  };
  const rows = [cut(-.116,.016,-.073),cut(-.029,0,-.067),
    cut(.061,.037,-.119),cut(.116,.106,-.073)];
  if (side<0) rows.reverse();
  for (let i=1; i<rows.length; i++) {
    const a = rows[i-1], b = rows[i];
    // Begin at the lower front edge, return down the back. Both lower
    // edges terminate inside the old wall.
    for (let j=1; j<4; j++) {
      const k = (j+1)%4;
      m.scale.quad(a[j],b[j],b[k],a[k]);
    }
  }
  const a = rows[0], b = rows[3];
  m.scale.quad(a[0],a[1],a[2],a[3]);
  m.scale.quad(b[3],b[2],b[1],b[0]);
  // Short broken bars terminate with a dark cut face. Bury the other
  // end beyond the deepest chip so it never floats above the concrete.
  for (const depth of [.013,-.032]) {
    const height = y-(depth>0 ? .197 : .097), v = x+.057*side;
    const ring = (a: number, h: number, d: number) => [
      at(a-.01,h-.01,d),at(a+.01,h-.01,d),at(a+.01,h+.01,d),at(a-.01,h+.01,d),
    ];
    const root = ring(v,height,-.142);
    const tip = ring(v+side*(depth+.012),height+(depth>0 ? .019 : -.024),depth);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      m.rust.quad(root[i],root[j],tip[j],tip[i]);
    }
    m.rust.quad(tip[0],tip[1],tip[2],tip[3]);
  }
}

// Photograph 012 shows two losses along the underside of the concrete
// coping at the entrance. Keep a continuous back edge against the slab.
function coping(m: Members, at: Face, bottom: number, court: boolean) {
  const section = (x: number, chip=0) => [
    at(x,bottom,-.148),at(x,bottom+.018+chip,.159-.44*chip),
    at(x,7.564-.13*chip,.149-.19*chip),at(x,7.581,-.148),
  ];
  const start = section(-4.779);
  let a = start;
  m.quad(a[0],a[1],a[2],a[3]);
  const breaks = court ? [[-4.358,0],[-4.202,.037],[-3.936,.046],[-3.899,.082],
    [-3.64,0],[-.721,.01],[-.376,.089],[-.215,.052],[-.064,.072],[.094,0]] : [];
  for (const [x,chip] of [...breaks,[4.768,0]]) {
    const b = section(x,chip);
    for (let i=1; i<4; i++) m.quad(a[i-1],b[i-1],b[i],a[i]);
    a = b;
  }
  m.quad(a[3],a[2],a[1],a[0]);
  // The old wall stops 115 mm below the back of the cap.
  m.quad(start[3],a[3],a[0],start[0]);
}

function bearingSeat(m: Parts, at: Face) {
  // The middle beam projects from the sawn face. The space between
  // the two angle flanges is dark, and remains open on either side.
  channel(m.rust,at,-.352,.352,[[4.991,.039],[5.014,.139],[5.27,.139],[5.298,.039]]);
  for (const y of [5.021,5.278])
    channel(m.iron,at,-.385,.385,[[y-.041,.031],[y-.041,.351],[y+.041,.351],[y+.041,.031]]);
  // Truncated angle above the north pier. The conduit bends around it.
  channel(m.rust,at,-4.92,-4.404,[[4.672,-.103],[4.693,-.012],[5.067,.126],[5.078,-.128]]);
  channel(m.iron,at,-4.946,-4.333,[[5.032,-.033],[5.031,.137],[5.114,.137],[5.119,-.033]]);
  // A galvanized conduit runs down the first pier, beside the old track.
  // Share one section at each elbow to keep the bends continuous.
  const section = (x: number, y: number, d: number, tilt=0, slope=0) => {
    const v = (a: number,b: number): Vec3 => at(x+a,y-a*tilt-b*slope,d+b);
    return [v(-.019,-.019),v(-.019,.019),v(.019,.019),v(.019,-.019)];
  };
  const tube = [
    section(-4.72,-.013,.023),section(-4.72,4.51,.023,0,.2),
    section(-4.72,4.842,.164,0,.2),section(-4.72,5.55,.164,.25),
    section(-4.516,5.934,.164,.25),section(-4.516,7.627,.164),
  ];
  for (let i=1; i<tube.length; i++) for (let j=0; j<4; j++) {
    const k = (j+1)%4;
    m.iron.quad(tube[i-1][j],tube[i-1][k],tube[i][k],tube[i][j]);
  }
  for (const y of [.63,2.402,4.068])
    channel(m.iron,at,-4.774,-4.666,[[y,-.009],[y,.051],[y+.033,.051],[y+.033,-.009]]);
  for (const h of [6.134,6.773])
    channel(m.rust,at,-4.596,-4.436,[[h-.047,-.024],[h-.047,.194],[h+.047,.194],[h+.047,-.024]]);
  channel(m.iron,at,-4.615,-4.417,[[7.55,-.051],[7.586,.193],[7.665,.218],[7.702,-.012]]);
}

function end(m: Parts, index: 0 | 15 | 32, left: number[], right: number[]) {
  const at = localFace(station(index),59.8,index===32 ? -Math.PI/2 : Math.PI/2);
  const court = index === 15;
  const seam = court ? 6.219 : 5.734;
  staining(m.scale,at,-4.466,-4.024,seam,[6.76,6.5,6.93],'left');
  staining(m.scale,at,-4.009,-.621,seam,left);
  staining(m.scale,at,-.413,-.017,seam,[6.81,6.44,6.56],'right');
  staining(m.scale,at,.017,.413,seam,[6.39,6.63,6.91],'left');
  staining(m.scale,at,.621,4.009,seam,right);
  staining(m.scale,at,4.024,4.466,seam,[6.94,6.39,6.56],'right');
  // Broken coping and the shadow under its overhang.
  const bottom = court ? 7.221 : 7.384;
  channel(m.rust,at,-.023,.023,[[5.345,-.027],[5.345,.031],[bottom,.031],[bottom,-.027]]);
  channel(m.rust,at,-4.742,4.736,[[bottom-.069,-.031],[bottom-.047,.112],[bottom+.071,.112],[bottom+.073,-.031]]);
  coping(m.scale,at,bottom,court);
  for (const mid of [-2.33,2.33]) {
    channel(m.iron,at,mid-1.982,mid+1.982,[[5.019,-.097],[5.042,.122],[5.396,.122],[5.41,-.097]]);
  }
  if (index !== 0) remnant(m,at,-.598,7.994,-1);
  remnant(m,at,.526,index===0 ? 8.024 : 7.938,1);
  if (court) bearingSeat(m,at);
}

export const xuhuiHopperEnds: ShanghaiSite = {
  key: 'xuhuiHopperEnds', ways: [], requires: ['relation/9653742'],
  build(lots, material) {
    const { g, finish, group } = block('Beipiao hopper ends',origin,lots,material);
    const m = {
      iron: new Members(g,finish('Rolled iron',0x818788,.464,.625,.035)),
      rust: new Members(g,finish('Rusted flanges',0x513d33,.438,.774,.017)),
      scale: new Members(g,finish('Weathered aggregate',0xc5bcab,.067,.864,.028)),
    };
    m.iron.material.userData.spaceShaderKey = 'xuhui-steel-v1';
    m.scale.material.vertexColors = true;
    m.scale.material.userData.spaceShaderKey = 'xuhui-weathered-v1';
    end(m,0,[6.52,6.86,7.07,6.84,6.29,6.18,6.48,6.13,6.6],
      [6.35,6.93,6.5,6.12,6.87,6.41,6.32,6.71]);
    end(m,15,[6.71,6.89,6.72,6.97,6.92,6.71,6.73],
      [6.78,6.57,6.84,6.67,6.93,6.87,6.76,6.52,6.58]);
    end(m,32,[6.43,6.77,6.75,6.21,6.47,6.38,6.77,6.64],
      [6.25,6.5,6.7,6.31,6.53,6.56,6.46]);
    for (const batch of Object.values(m)) batch.flush(geo => {
      if (batch === m.scale) runoff(geo);
      geo.rotateY(-bearing).translate(0,grade,0);
    });
    const result = group();
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.castShadow = mesh.material === m.iron.material;
    return result;
  },
};
