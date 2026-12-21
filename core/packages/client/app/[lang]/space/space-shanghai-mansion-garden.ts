import type { MaterialFactory } from './space-shanghai-geometry';
import { between, front, length, panel, type Lot, type Plan } from './space-shanghai-block';
import { up } from './space-shanghai-tower-layout';
import { apartments, apartmentPool } from './space-shanghai-residential';
import { gardenTerrace } from './space-shanghai-garden-terrace';
import site from './space-shanghai-mansion-club.json';
import garden from './space-shanghai-mansion-land.json';

export function mansionClub(lots:Lot,material:MaterialFactory) {
  const k=apartments('Skyline Mansion garden',[219,2172],lots,material);
  const {g,trim,lamp,post,slab}=k;
  // Trace both retaining walls along the original water polygon. The
  // ornamental pond sits partway up the raised podium, above the river.
  gardenTerrace(k,site.pad,garden,[[0,-1],[0,1,1],[12,1,1],[18,-1,1]]);
  for(const [i,plate] of site.fish.entries())slab(plate,i?k.plaster:k.stone);
  slab({xz:site.fish[0].hole,y:[1.037,1.127]},apartmentPool(k));
  lamp.chain(site.fish[0].hole.map(p=>up(p,1.382)),.056,4,true);
  for(const [i,v] of site.volumes.entries())slab(v,i===1||i===3?k.foyer:i===5?k.plaster:k.stone);
  for(const [i,p] of site.pillars.entries()){
    trim.strut(up(p,1.872),up(p,9.91),i%4===0?.227:.107);
  }
  const outline=site.volumes[0].xz as Plan;
  for(const y of [2.344,5.192,5.994,6.827,9.161,9.92]) {
    (y===9.92?lamp:post).chain(outline.map(p=>up(p,y)),.138,4,true,.077);
  }
  slab(site.canopy,k.alloy);
  lamp.chain(site.canopy.xz.map(p=>up(p,5.16)),.094,4,true);
  const [a,b,c,d]=site.canopy.xz as Plan;
  for (const [v,w] of [[a,d],[b,c]]){
    trim.strut(up(v,7.115),up(between(v,w,.91),5.468),.072,6);
  }
  for(const p of site.portal)post.strut(up(p,1.901),up(p,5.211),.139);
  const f=front(b,a),w=length(a,b);
  for(const i of [-1,1]){
    panel(g,f,[1.322,3.087,.076],[.673*i,3.432,.311],k.rail);
    trim.strut(f(i*.148,2.561,.372),f(i*.148,3.849,.372),.054,8);
  }
  for(let i=0;i<3;i++)panel(g,f,[w,(3-i)*.135,.393],[0,1.5+(3-i)*.0675,.376+.38*i],k.stone);
  const south=front(outline[5],outline[4]);
  for(let i=0;i<3;i++)panel(g,south,[6.57,(3-i)*.135,.393],[0,1.5+(3-i)*.0675,.173+.38*i],k.stone);
  return k.build();
}
