import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import {
  huabinNeighborFootprints, huabinNeighborWays, westRows, westSurfaces, westVerge,
  yingtaiCircle, yingtaiLawn, yingtaiPaths, yingtaiTrees,
} from './space-shanghai-huabin-neighbors-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

// All four sites reuse the same foliage atlas as the neighbouring streets.
export function neighboringTrees(material: MaterialFactory, font: Font, title: string) {
  const plot=new Plot(material,font,0,0,title);
  const {plants,tree}=streetTrees(plot);
  return {plants,tree,finish() {
    plants.flush();
    return plot.finish().children;
  }};
}
type Canopy=ReturnType<typeof neighboringTrees>;

function planting(site: ReturnType<typeof block>, anchor: Point, canopy: Canopy) {
  const { g,finish }=site;
  const city=civicFinishes(finish);
  const local=(points:Plan):Plan=>points.map(([x,z])=>[x-anchor[0],z-anchor[1]]);
  function bed(points: Plan, top:number, material: string) {
    g.extrude({points:local(points)},-.42,top+.42,city(material));
  }
  function tree([x,z]: Point, seed:number, radius:number) {
    const u=x-anchor[0],v=z-anchor[1];
    canopy.tree([u,.02,v],6.53+(seed%12)/4,radius);
    canopy.plants.bush(u,.075,v,1.36+(seed%7)*.17,.64+seed%3*.13,seed%5===1);
  }
  return {city,local,bed,tree};
}

const west: Point=[-5310,12430], east: Point=[-4853,12294];
export const huabinNeighborGardens: ShanghaiSite[] = [{
  key:'huabinWestPlanting', ways: [],
  requires: [...huabinNeighborWays.huabinWestBank,...huabinNeighborWays.huabinWestSouth,...huabinNeighborWays.huabinWestNorth],
  build(lots,material,font) {
    const site=block('Chunshengang verges',west,lots,material);
    const canopy=neighboringTrees(material,font,'Chunshengang trees');
    const {city,tree,bed}=planting(site,west,canopy);
    const hedge=new Members(site.g,city('boxwood'));
    for (const id of westRows) {
      const lot=huabinNeighborFootprints[id] ?? lots.get('way/'+id)!.points;
      const {trunks,pitch,angle,grass,apron}=westVerge(id,lot);
      bed(apron,westSurfaces.apron,'grey-stone');
      bed(grass,westSurfaces.grass,'park-grass');
      trunks.forEach(([x,z],i)=>{
        const f=localFace(x-west[0],z-west[1],angle);
        tree([x,z],(i*71+id*13)%127,2.62);
        box(f,hedge,0,.29,0,pitch-.92,.58,1.27);
      });
    }
    hedge.flush();
    return site.group().add(...canopy.finish());
  },
},{
  key:'huabinYingtaiPlanting', ways: [],
  requires: [...huabinNeighborWays.huabinYingtai,...huabinNeighborWays.huabinYingtaiMiddle,...huabinNeighborWays.huabinYingtaiEast,
    ...huabinNeighborWays.huabinYingtaiNorth],
  build(lots,material,font) {
    const site=block('Yingtai walks',east,lots,material);
    const canopy=neighboringTrees(material,font,'Yingtai trees');
    const {city,tree,bed,local}=planting(site,east,canopy);
    bed(yingtaiLawn,.05,'park-grass');
    for (const {points,y,surface} of yingtaiPaths) bed(points,y,surface);
    bed(yingtaiCircle,.127,'pale-pavers');
    const trim=new Members(site.g,city('pepper-brown-granite'));
    const plot=local(yingtaiCircle);
    const cx=(plot[0][0]+plot[16][0])*.5, cz=plot[0][1];
    for (const scale of [.39,.91]) {
      trim.chain(plot.map(([x,z])=>[cx+(x-cx)*scale,.143,cz+(z-cz)*scale]),.094,4,true);
    }
    trim.flush();
    yingtaiTrees.forEach((point,i)=>tree(point,(37*i+15)%127,3.76+.53*Math.cos(i)));
    return site.group().add(...canopy.finish());
  },
}];
