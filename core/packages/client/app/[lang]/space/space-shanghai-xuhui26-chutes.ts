import { BufferAttribute, Mesh, type BufferGeometry } from 'three';
import { block, localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bearing, grade, origin } from './space-shanghai-long-shore-survey';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The discharge mouths seen from longMuseumHoppers, looking inland.
// Wang Yu, 2021: https://imagepphcloud.thepaper.cn/pph/image/126/757/125.jpg
// StudioSZ, 2020, photos 02 and 12:
// https://apalmanac.com/architecture/architecture-that-endures-capturing-shanghais-long-museum-six-years-on-11921
// Fit the pale returns to the two existing flanges at each chute in the
// river run of museumHoppers. Their depth is estimated from the side view.
const start = -7.4, pitch = (95.7-start)/32, lane = 57.48;
type Section = [along: number, across: number, height: number, light: number];
const section: Section[] = [
  [.616,.582,4.089,.14], // buried in the old splayed concrete
  [.694,.596,3.916,.44],
  [.679,.582,3.899,.91],
  [.372,.334,3.899,1],
  [.356,.318,3.916,.64],
  [.351,.313,4.052,.09], // return into the recessed, original gate
];

function rim(m: Members, u: number) {
  const ring = ([a,b,h]: Section): Vec3[] => [
    [u-a,h,lane-b],[u+a,h,lane-b],[u+a,h,lane+b],[u-a,h,lane+b],
  ];
  let a = ring(section[0]);
  for (let j=1; j<section.length; j++) {
    const b = ring(section[j]);
    for (let k=0; k<4; k++) {
      const next = (k+1)%4;
      m.quad(a[k],a[next],b[next],b[k],section[j-1][3],0,section[j][3],1);
    }
    a = b;
  }
  // Short rusted channels between the projecting ends of the original
  // flanges. Both ends terminate inside the steel at v = lane +/- .485.
  for (const side of [-1,1]) {
    const at = localFace(u,lane,side*Math.PI/2);
    const fold = (v: number) => [
      at(v,3.945,.642),at(v,3.945,.723),at(v,4.045,.723),at(v,4.045,.602),
    ];
    const l = fold(-.5), r = fold(.5);
    for (let j=1; j<l.length; j++) m.quad(l[j-1],r[j-1],r[j],l[j],.125,0,.19,1);
  }
}

// The profile coordinate separates the washed underside from the darker
// inside of the opening. The weathered finish uses world-space grain.
function patina(geometry: BufferGeometry) {
  const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  const tint = new BufferAttribute(new Uint8Array(3*p.count),3,true);
  for (let i=0; i<p.count; i++) {
    const t = uv.getX(i);
    const shade = t*(.87+.13*Math.cos(1.6*p.getX(i)+3.2*p.getZ(i)));
    tint.setXYZ(i,shade,shade*(.78+.22*t),shade*(.64+.36*t));
  }
  geometry.setAttribute('color',tint);
  geometry.rotateY(-bearing).translate(0,grade,0);
}

export const xuhuiChuteRims: ShanghaiSite = {
  key: 'xuhuiChuteRims', ways: [], requires: ['relation/9653742'],
  build(lots, material) {
    const { g, finish, group } = block('Beipiao chute rims',origin,lots,material);
    const concrete = new Members(g,finish('Weathered aggregate',0xc5bcab,.067,.864,.028));
    concrete.material.userData.spaceShaderKey = 'xuhui-weathered-v1';
    concrete.material.vertexColors = true;
    for (let i=15; i<32; i++) rim(concrete,start+(i+.5)*pitch);
    concrete.flush(patina);
    const result = group();
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.castShadow = false;
    return result;
  },
};
