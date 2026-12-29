import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { bankKit, move, pair, type BankKit } from './space-bund-indochine-kit';
import { bankFootprint } from './space-bund-indochine-service';
import { between, block, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Bund 29, the east elevation of the former Banque de l'Indochine.
// Match the five arches in the conservation photographs and the oblique
// view from the Clearing House. The clear roof lights belong to the gallery.
// https://m.thepaper.cn/baijiahao_16639070
// https://commons.wikimedia.org/wiki/File:Shanghai_Clearing_House.jpg

function lunette(k: BankKit, f: Face, radius: number, z: number) {
  const { g, m, place, box } = k;
  const spring = 13.039;
  // Bed the existing raised ring and scrolls in the recessed stone face.
  // The broad side bays have a longer return than the middle Palladian bay.
  const end = radius * .683;
  // Centreline, half-width and recess. Both ends tuck into the backing
  // so the tapered lower edge reads as one continuous piece of carving.
  const wing = [[.073,.413,.033,.084],[.177,.48,.078,.032],[.274,.525,.08,.026],
    [.355,.487,.094,.026],[.424,.391,.105,.024],[.495,.308,.092,.027],
    [end,.239,.064,.033],[end+.063,.223,.023,.084]];
  for (const s of pair) {
    const path = s<0 ? wing.slice().reverse() : wing;
    const ridge = path.map(([x,y,,d]) => f(s*x,spring+y,z-d));
    const bevel = path.map(([x,y,w,d]) => f(s*x,spring+y-w*.6,z-d-.017));
    ribbon(g, path.map(([x,y,w]) => f(s*x,spring+y+w,z-.087)), ridge, m.carving);
    ribbon(g, ridge, bevel, m.carving);
    ribbon(g, bevel, path.map(([x,y,w]) => f(s*x,spring+y-w,z-.087)), m.carving);
  }
  const boss = new THREE.SphereGeometry(1, 10, 4, 0, 2*Math.PI, 0, Math.PI/2)
    .rotateX(Math.PI/2).scale(.201,.179,.076);
  place(f, boss, [0,spring+.315,z-.078], m.carving);

  // The little floodlight stands on the outer roll. Keep the existing
  // grazing light in the facade shader as the only source of illumination.
  const seat = spring + radius + .099;
  box(f, 0, seat+.014, z+.246, .243,.054,.231, m.iron);
  place(f, new THREE.BoxGeometry(.345,.218,.172).rotateX(-.21),
    [0,seat+.138,z+.271], m.iron);
  box(f, 0, seat+.068, z+.356, .374,.038,.057, m.iron);
}

function transom(k: BankKit, f: Face, w: number, z: number, top: number,
  drop: number, glass?: THREE.Material) {
  // A shallow second light is let into the existing black frame. Leave
  // the original full-height glass, vertical mullions and drapes visible.
  const lo = top - drop + .046, hi = top - .1295;
  if (glass) k.pane(f, 0, (lo+hi)/2, z+.021, w-.127, hi-lo+.029, glass);
  for (const y of [lo+.008,hi-.008])
    k.strip(f, 0, y, z+.045, w-.119,.037,.064, k.m.iron, 'x');
  for (const s of pair)
    k.strip(f, s*(w/2-.088), (hi+lo)/2, z+.04, .031,hi-lo-.021,.051, k.m.iron, 'y');
}

export const indochine26: ShanghaiSite = {
  key: 'indochine26', ways: [], requires: [177930859],
  build(lots, material, font) {
    const way = 177930859, source = lots.get('way/' + way);
    if (!source || source.points.length !== 9) throw Error('Check Bund 29 bank and service wing footprint');
    const site = block('Bund 29 Indochine east order',
      between(source.points[7],source.points[6],.5), lots, material);
    site.g.group.position.y = -.44;
    const { east } = bankFootprint(site.outline(way));
    const k = bankKit(site,font);
    const glass = heritageFinish(site.finish('transom glass',0x92a6a4,.149,.327,.047),'window');
    for (const x of [-8.61,-4.444,0,4.444,8.61]) {
      const f = move(east,x), outer = Math.abs(x)>6;
      const width = outer ? 1.421 : 2.142;
      lunette(k,f,x===0 ? .76 : width/2+.137,x===0 ? .174 : outer ? .139 : .015);
      const depth = outer ? .026 : -.194;
      // Only the third-storey side lights split around a stone colonette.
      for (const upper of [false,true]) {
        const z = depth - (upper ? .407 : .336);
        const light = (u: number, w: number, out = z) => {
          // Keep the two occupied-room panes lit all the way to the head.
          const lit = upper ? x===-4.444 && u>0 : x===4.444;
          transom(k,move(f,u),w,out,upper ? 17.085 : 12.106,upper ? .55 : .824,lit ? undefined : glass);
        };
        if (x===0) {
          light(0,1.11,z+.118);
          for (const s of pair) light(s*1.224,.582);
        } else if (upper && !outer) {
          for (const s of pair) light(s*.258*(width+.172),.452*(width+.172));
        } else light(0,width);
      }
    }
    return site.group();
  },
};
