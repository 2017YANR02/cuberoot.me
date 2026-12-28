import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { broadwayHeading } from './space-bund-broadway-cladding';
import { storey, elbow, backset, turretX } from './space-bund-broadway-wall';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { suite } from './space-shanghai-broadway-room-plan';
import { joinery } from './space-shanghai-broadway-room-kit';
import { envelope } from './space-shanghai-broadway-room-shell';
import { foyer } from './space-shanghai-broadway-room-entry';
import { bathroom } from './space-shanghai-broadway-room-bath';
import { salon } from './space-shanghai-broadway-room-salon';
import { bedroom } from './space-shanghai-broadway-room-bed';

// Broadway Mansions, 20 North Suzhou Road. The 65 m² listing and the
// February 2026 photographs inform this representative corner suite.
// https://www.sohu.com/a/987276004_121124407
// https://hk.trip.com/hotels/shanghai-hotel-detail-375470/broadwaymansions-hotel-shanghai/
export function broadwayRoom(lots: Lot, material: MaterialFactory, _font: Font) {
  if (elbow !== suite.elbow[0] || backset !== suite.elbow[1] ||
      Math.abs(turretX-elbow-8.35) > .0001 || Math.abs(storey(suite.floor)-storey(suite.floor-1)-3.45) > .0001) {
    throw new Error('Review the Broadway Mansions corner window stations');
  }
  const c = Math.cos(broadwayHeading), s = Math.sin(broadwayHeading);
  const heading = broadwayHeading - Math.PI/4;
  const pivot = suite.width/2;
  const x = -1295.1 + elbow*c - backset*s + pivot*Math.cos(heading);
  const z = 787.9 + elbow*s + backset*c + pivot*Math.sin(heading);
  const site = block('Broadway Mansions Bund View Suite', [x,z], lots, material);
  // Keep the 2.92 m ceiling and the baked UVs in the existing guest-room
  // shading band. Only the baked vertices are rotated, never the root.
  const base = 39.15;
  site.g.group.position.y += storey(suite.floor-1) - base;
  const k = joinery(studio(site));
  const { m } = k;
  m.washed = regentFinish(site.finish('Wheat wallcovering',0xd8bda0,.02,.82,.349),'linen');
  m.plaster = regentFinish(site.finish('Ivory coving',0xfff5e8,0,.71,.389),'solid');
  m.grey = regentFinish(site.finish('Sand carpet',0xc4af96,0,.926,.328),'cloth');
  m.walnut = regentFinish(site.finish('Mahogany frames',0x653429,.031,.415,.303),'walnut');
  m.maple = regentFinish(site.finish('Cherry cabinet',0x974f32,.042,.343,.298),'walnut');
  m.wenge = regentFinish(site.finish('Ebonised details',0x372624,.052,.389,.185),'walnut');
  m.ink = m.wenge;
  m.shale = regentFinish(site.finish('Dark marble',0x413e39,.031,.225,.307),'calacatta');
  m.linen = regentFinish(site.finish('Honey drapes',0xc49a69,0,.794,.324),'linen');
  m.linen.side = THREE.DoubleSide;
  m.ochre = regentFinish(site.finish('Amber brocade',0xca8656,0,.616,.366),'velvet');
  m.cabernet = regentFinish(site.finish('Russet satin',0x813e27,0,.473,.327),'velvet');
  m.aqua = regentFinish(site.finish('Sage upholstery',0x9ea895,0,.772,.336),'cloth');
  m.petal = regentFinish(site.finish('Magenta orchids',0xb63e76,0,.627,.372),'peony');
  m.spa = regentFinish(site.finish('Bathroom silvering',0xc7c1b4,.87,.13,.122),'spa');
  m.duvet.side = THREE.DoubleSide;
  k.place(-pivot,base,0,0,()=>{
    envelope(k);
    foyer(k);
    bathroom(k);
    salon(k);
    bedroom(k);
  });

  // Wall and ceiling return around the actual fittings. No scene lights or
  // reflection textures are created here. Glazing retains its ordinary UVs.
  for (const [u,y,v,power] of [
    [2.535,1.62,-2.081,.15],[4.206,2.239,-1.865,.114],[2.068,1.707,-.515,.124],
    [1.92,2.177,.269,.147],[1.071,2.192,1.557,.146],[4.354,1.96,1.201,.142],
    [1.683,2.438,2.737,.133],[2.566,2.439,2.737,.133],[2.115,2.158,3.85,.247],
    [4.171,2.248,4.153,.129],[.821,1.26,7.974,.135],[2.633,2.276,7.714,.232],
    [4.247,2.434,7.274,.148],[4.251,2.445,8.164,.148],
  ]) k.sources.push({ x:u-pivot, y:y+base, z:v, power });

  const group = site.group();
  bakeInterior(group,k.sources);
  for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(-heading);
  return group;
}
