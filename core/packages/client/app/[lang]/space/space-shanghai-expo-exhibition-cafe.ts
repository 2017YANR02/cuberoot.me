import type { Vec3 } from './space-state';
import { ends, ground, sides, type Pavilion } from './space-shanghai-expo-exhibition-kit';
import { planter } from './space-shanghai-expo-exhibition-arrival';

// GUSTO, south of the lift in the atrium. Serving counter, black
// canopy, menu lightboxes, timber banquette and enclosed rows of tables
// are based on the venue photographs. Table count and food displays
// are estimates, not a floor-by-floor tenancy map.
// https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20230314/d5e74b45c7a44d94b8e1823adba89c0f.html
// https://www.factec.com.cn/zh-cn/gyzh/faq0.html
export function gusto(kit: Pavilion) {
  const { m, box, floor, post, label, vertical } = kit;
  const x = 20.13, sign = ends(1,x,5.31);
  floor(m.wood,13.25,27.01,.53,19.52,ground+.013);
  // Slatted roof fixed to a preparation wall and the two steel jambs.
  box(m.dark,14.45,25.81,.71,1.004,ground+.016,ground+3.81);
  for (const a of [14.61,25.65]) {
    post(m.graphite,a,4.892,ground+.014,ground+3.83,.186);
    m.dark.strut([a,ground+3.71,.8],[a,ground+3.71,5.22],.21);
  }
  for (let i=0;i<11;i++) {
    const z=1.069+i*.39;
    m.dark.strut([14.517,ground+3.78,z],[25.745,ground+3.78,z],.243,4,.16);
    if (i%4===0) floor(m.lamp,15.38,24.88,z-.047,z+.047,ground+3.696);
  }
  box(m.dark,16.11,24.15,4.958,5.30,ground+3.42,ground+4.52);
  label(m.lamp,sign,'GUSTO',-1.677,ground+3.94,.021,3.39,.778);
  label(m.ice,sign,'COFFEE',2.19,ground+3.943,.021,2.31,.341);
  for (const s of sides) {
    const u=2.19+s*1.39;
    m.ice.chain([sign(u-.153*s,ground+3.58,.023),sign(u,ground+3.58,.023),
      sign(u,ground+4.3,.023),sign(u-.153*s,ground+4.3,.023)],.024);
  }
  // The backlit menu is above the worktop, behind the glazing.
  const menu=ends(1,x,1.049);
  for (let i=0;i<7;i++) {
    const u=(i-3)*1.438;
    vertical(i%2 ? m.wood:m.graphite,menu,u-.68,u+.68,ground+2.19,ground+3.36);
    vertical(m.gilt,menu,u-.565,u+.563,ground+3.168,ground+3.245,.013);
    for (let j=0;j<4;j++)
      vertical(m.ice,menu,u-.562,u+.226+.08*((j*3+i)%5),ground+2.362+.168*j,ground+2.395+.168*j,.021);
  }

  // Oak front and transparent pastry case on the left. Staggered
  // shelf heights keep the second tier visible from the dining area.
  box(m.wood,14.54,25.72,3.908,4.957,ground+.016,ground+1.064);
  box(m.dark,14.39,25.87,3.85,5.059,ground+1.064,ground+1.144);
  m.gilt.strut([14.58,ground+.16,4.976],[25.67,ground+.16,4.976],.046);
  for (let i=0;i<10;i++) {
    const a=14.66+i*1.074;
    m.graphite.strut([a,ground+.24,4.976],[a,ground+1.038,4.976],.019);
  }
  box(m.glass,14.72,18.943,4.032,4.988,ground+1.145,ground+1.953);
  for (const a of [14.72,16.84,18.945]) post(m.steel,a,4.987,ground+1.147,ground+1.96,.041);
  for (const height of [ground+1.174,ground+1.536,ground+1.955]) {
    floor(m.steel,14.68,18.981,4.017,5.011,height);
    m.lamp.strut([14.71,height+.017,5.024],[18.95,height+.017,5.024],.033);
    if (height>ground+1.82) continue;
    for (let i=0; i<8;i++) {
      const a=14.839+.511*i;
      box(i%3?m.wood:m.gilt,a,a+.37,4.412,4.805,height+.01,height+.172);
    }
  }
  // Espresso equipment, two cup stacks and the point of sale.
  box(m.steel,19.73,21.13,4.09,4.811,ground+1.149,ground+1.659);
  box(m.graphite,19.69,21.16,4.04,4.873,ground+1.648,ground+1.755);
  for (const a of [19.93,20.21]) post(m.ice,a,4.399,ground+1.752,ground+2.035,.164,7);
  post(m.graphite,23.676,4.501,ground+1.15,ground+1.506,.124);
  box(m.dark,23.314,24.064,4.412,4.605,ground+1.437,ground+1.924);

  // Low dividers and plant boxes leave a 3.6 m gap in the south rail.
  for (const a of [13.39,26.87]) {
    box(m.graphite,a-.091,a+.091,5.43,19.5,ground+.013,ground+1.082);
    m.wood.strut([a,ground+1.11,5.42],[a,ground+1.11,19.54],.114);
    const b = a<x ? a+.489 : a-.489;
    for (const z of [5.884,18.912]) planter(kit,b,z);
  }
  box(m.wood,26.061,26.739,6.93,17.72,ground+.02,ground+.471);
  box(m.wood,26.65,26.743,6.93,17.72,ground+.472,ground+.975);
  for (const s of sides) {
    const a=x+s*4.37;
    box(m.wood,a-2.407,a+2.407,19.19,19.468,ground+.015,ground+.946);
    vertical(m.dark,sign,a-x-1.164,a-x+1.164,ground+.118,ground+.919,14.172);
    label(m.ice,sign,'GUSTO',a-x,ground+.528,14.19,1.757,.416);
  }
  for (const z of [7.94,10.67,13.4,16.13]) {
    for (const a of [16.59,20.12,23.65]) table(a,z);
  }

  function table(a: number, z: number) {
    box(m.wood,a-1.15,a+1.15,z-.471,z+.471,ground+.741,ground+.818);
    for (const side of sides) {
      const u = a+.687*side;
      post(m.dark,u,z,ground+.014,ground+.771,.118);
      floor(m.graphite,u-.22,u+.22,z-.334,z+.334,ground+.023);
      for (const sign of sides) {
        const v=z+sign*.813;
        box(m.wood,u-.204,u+.204,v-.196,v+.196,ground+.414,ground+.465);
        // Two narrow bent legs, with a clear opening between.
        for (const d of sides) {
          const p=(s: number,y: number): Vec3 => [u+d*.16,ground+y,v+s*.179];
          m.dark.quad(p(-1,.016),p(-1,.421),p(1,.421),p(1,.016));
        }
      }
    }
  }
}
