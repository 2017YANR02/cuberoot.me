import { riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { weishanFronts } from './space-shanghai-banks31-nanmatou-weishan-fronts';
import {
  weishanBlocks, weishanEaves, weishanOutline, weishanPeak,
} from './space-shanghai-banks31-nanmatou-weishan-plan';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

function weishanRoof(k:RiverLot,ring:Plan,seed:number,stairs:number) {
  const {g,m,frame,finish,band,box}=k;
  const r=new Members(g,finish('Clay roof tiles',[0x994940,0xaa4941,0xac4e40][seed%3],.043,.773,.038));
  const h=weishanEaves,cap=weishanPeak,ix=ring.length-2;
  const a=between(ring[0],ring[ix+1],.493),b=between(ring[1],ring[ix],.496);
  const rise=(p:Point,y:number)=>frame(p[0],y,p[1]);
  const l=between(a,b,.061),u=between(a,b,.947),L=rise(l,cap),R=rise(u,cap);
  const e=ring.map(q=>rise(q,h));
  band(m.fascia,ring,h-.257,.216,.146);
  band(m.trim,ring,h-.049,.143,.169);
  r.quad(e[0],L,R,e[1]);
  r.quad(e[ix],R,L,e[ix+1]);
  r.triangle(e[ix+1],L,e[0]);
  for (let j=1;j<ix;j++) r.triangle(e[j],R,e[j+1]);
  r.strut(L,R,.208);
  for (const j of [0,ix+1]) r.strut(e[j],L,.144);
  for (let j=1;j<=ix;j++) r.strut(e[j],R,.144);
  // Place each small stack on the landward pitch, keeping its base
  // below the tiles even where the front wall is skewed.
  for (let j=0;j<stairs;j++) {
    const t=(j+.493)/stairs;
    const [x,z]=between(between(ring[0],ring[1],t),between(a,b,t),.63);
    box(m.stone,x,z,h+1.537,.97,.862,1.412);
    box(m.grille,x,z,h+2.255,1.049,.896,.412);
    box(m.fascia,x,z,h+2.529,1.187,.982,.144);
  }
  r.flush();
}

// Assign a separate owner to each surveyed block. Only the active
// building can take its shell out of the city's fallback batch.
export const weishanSites=weishanBlocks.map<ShanghaiSite>(({way,stairs,key,seed})=>({
  key,ways:[way],
  build(lots,material) {
    const {ring,plan}=weishanOutline(lots.get('way/'+way)!.points);
    const n=ring.length;
    const k=riverLot('Weishan third village '+(seed+1),lots,material,way,n-1,0x697b8c,0xe3e0d6,0x50726a);
    const {m,face,band,slab}=k;
    const {north,south,end,plaster,finishFronts}=weishanFronts(k,seed);
    const [a,b]=ring,c=(b[0]-a[0])/length(a,b),s=(b[1]-a[1])/length(a,b);
    const local=([x,z]:Point):Point=>[(x-a[0])*c+(z-a[1])*s,(z-a[1])*c-(x-a[0])*s];
    const walls=plan.map(local),hat=ring.map(local);
    slab(plaster,walls,.151,weishanEaves-.021);
    band(m.stone,walls,.156,.644,.061);
    for (let i=0;i<n;i++) {
      const left=walls[i],right=walls[(i+1)%n];
      const f=face(...left,...right),w=length(left,right);
      if (i===0) north(f,w,stairs);
      else if (i===n-2) south(f,w,stairs);
      else if (w>6) end(f,w);
    }
    slab(m.fascia,hat,weishanEaves-.128,weishanEaves);
    weishanRoof(k,hat,seed,stairs);
    return finishFronts();
  },
}));
