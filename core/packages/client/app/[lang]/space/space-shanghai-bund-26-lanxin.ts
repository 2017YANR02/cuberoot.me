import * as THREE from 'three';
import { east, lyceumKit, pair, sequence, shaftZ, stair, type Lyceum } from './space-bund-lanxin-kit';
import { ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Lyceum Building, 185 Yuanmingyuan Road. The projecting sixth-floor
// balcony has a pair of Ionic columns below its triangular pediment.
// https://sghexport.shobserver.com/html/baijiahao/2022/11/13/900553.html
// https://xmwb.xinmin.cn/resfile/2013-12-20/B22/B22.pdf
function capital({ g, m, box }: Lyceum, x: number) {
  const z = shaftZ + .505, y = 20.997;
  // Set the rolls into the existing abacus and carry them round its sides.
  box(east,x,21.09,z,.448,.033,.443,m.trim);
  box(east,x,21.063,z+.209,.304,.019,.031,m.trim);
  for (const side of pair) {
    const centre = x + .152*side;
    const neck = [[.078,-.213],[.058,-.036],[.058,.036],[.078,.213]];
    const roll = new THREE.LatheGeometry(neck.map(([r,d]) => new THREE.Vector2(r,d)),12).rotateX(Math.PI/2);
    g.add(roll,m.cove,east(centre,y,z));
    for (const sign of pair) {
      const end = new THREE.CircleGeometry(.078,12);
      if (sign<0) end.rotateY(Math.PI);
      g.add(end,m.cove,east(centre,y,z+sign*.213));
    }
    // Sample by angle to preserve the tight inner turn. The fillet tapers
    // into a rounded eye and both its flanks run into the face of the roll.
    const spiral = (edge: number, depth: number) => sequence(25).map(i => {
      const t = (side>0 ? i : 24-i)/24, a = Math.PI*(.5-2.72*t);
      const r = .067-.056*t+edge*(1-.36*t);
      return east(centre+side*r*Math.cos(a),y+r*Math.sin(a),z+depth);
    });
    const outer = spiral(.003,.222), inner = spiral(-.003,.222);
    ribbon(g,spiral(.009,.21),outer,m.trim);
    ribbon(g,outer,inner,m.trim);
    ribbon(g,inner,spiral(-.009,.21),m.trim);
    const eye = new THREE.SphereGeometry(.019,8,3,0,Math.PI*2,0,Math.PI/2);
    g.add(eye.rotateX(Math.PI/2).scale(1,1,.76),m.trim,east(centre,y,z+.212));
  }
}

function gate({ g, m, box, prism }: Lyceum) {
  // Neighbouring diamonds in the original fanlight meet at a single
  // point. Bind each pair and tie the two ends into the iron jambs.
  for (const i of sequence(6)) {
    const x = stair+(i-2.5)*.248;
    prism(east,[[x-.023,3.069],[x,3.042],[x+.023,3.069],
      [x+.023,3.109],[x,3.136],[x-.023,3.109]],.066,.048,m.zinc);
  }
  for (const side of pair) {
    box(east,stair+side*.891,3.089,.078,.092,.037,.036,m.zinc);
    // Retaining rings wrap the existing opal cylinders. Leave the actual
    // diffusers open below and keep their original day and night response.
    const axis = stair+side*1.703;
    const rim = (profile: [number,number][]) => {
      const points = profile.map(([r,h]) => new THREE.Vector2(r,h));
      g.add(new THREE.LatheGeometry(points,12),m.zinc,east(axis,0,.453));
    };
    rim([[.078,2.623],[.078,2.612],[.094,2.612],[.099,2.617],[.099,2.637],[.084,2.639]]);
    rim([[.102,2.688],[.12,2.687],[.12,2.707],[.106,2.707]]);
  }
}

export const lanxin26: ShanghaiSite = {
  key: 'lanxin26', ways: [], requires: [446934736],
  build(lots, material, font) {
    const k = lyceumKit(lots,material,font);
    for (const s of pair) capital(k,stair+s*.909);
    gate(k);
    const group = k.build();
    const host = group.name;
    group.name = host + ' Ionic capitals and gate';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
