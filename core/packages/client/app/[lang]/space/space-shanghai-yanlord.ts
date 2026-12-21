import type { MeshStandardMaterial } from 'three';
import { podium, tennis, type BaseLevels } from './space-shanghai-housing-base';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, length, type Lot, type Point, type Plan } from './space-shanghai-block';
import { apartments, edgeStrip, outside, sheet, type Apartments, type Plate } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import { loggia } from './space-shanghai-ocean-floors';
import { gardenVault, steppedVault, tiledCaps, type Hip, type RaisedEnd } from './space-shanghai-yanlord-roofs';
import courts from './space-shanghai-yanlord-courts.json';
import garden from './space-shanghai-yanlord.json';

type Home = BaseLevels & {
  faces:number[][];
  arcs:{line:Plan;joints:Plan;n:Point}[]; rims:Plate[]; screens:Plate[]; roofs:Hip[];
  balc:Parameters<typeof loggia>[1][]; end?:RaisedEnd;
};

function facade(k:Apartments,q:Home,seed:number) {
  const {white,post,skin}=k;
  const start=q.floors[0][1],low=q.floors[0][0];
  const used=new Set<string>();
  function pier(p:Point,width:number) {
    const key=p.join('/');
    if(used.has(key))return;
    used.add(key);
    const m=width>.18?white:post;
    m.strut(up(p,start),up(p,q.top),width);
  }
  let u=seed*47;
  const lane=q.floors.length<=11;
  for(const [x,z,X,Z,nx,nz,n,columns,service] of q.faces) {
    const a:Point=[x,z],b:Point=[X,Z], f=outside(a,b,[nx,nz]),w=length(a,b);
    const l=-w/2,r=w/2;
    pier(a,w>2?.328:.207);
    if(service||w<1.42) {
      sheet(white,f,low,q.top,l,r,.025);
      if(w>2.24) for(const [i,[,,sill,head]] of q.floors.entries()) {
        sheet(skin,f,sill+.217,head-.255,-.371,.371,.043,u,i,u+1,i+1);
      }
    } else {
      for(let j=1;j<columns;j++)pier(between(a,b,j/columns),lane?.42:.339);
      for(let j=1;j<n;j++)if((j*columns)%n) pier(between(a,b,j/n),.063);
      for(const [i,[slab,,sill,head,next]] of q.floors.entries()) {
        sheet(skin,f,sill-.043,head+.081,l,r,0,u,i+.065,u+n,i+.952);
        sheet(white,f,slab-.25,sill,l,r,.046);
        white.quad(f(l,sill,.152),f(r,sill,.152),f(r,sill,-.021),f(l,sill,-.021));
        if(lane&&i%3===1)edgeStrip(post,f,w,slab+.088,.105,.092,.114);
        if(i===q.floors.length-1)sheet(white,f,head,q.top,l,r,.054);
        else if(head<next-.251)sheet(white,f,head,next-.25,l,r,.046);
      }
    }
    u+=n;
  }
  for(const arc of q.arcs) {
    const line=arc.line;
    for(const point of arc.joints)pier(point,.078);
    for(let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i],f=outside(a,b,arc.n), w=length(a,b);
      const n=(arc.joints.length-1)/(line.length-1);
      sheet(skin,f,low,q.top,-w/2,w/2,0,u,0,u+n,q.floors.length);
      for(const [slab,y] of q.floors) {
        sheet(white,f,slab-.176,y+.292,-w/2,w/2,.057);
        white.quad(f(-w/2,y+.292,.093),f(w/2,y+.292,.093),f(w/2,y+.292,-.041),f(-w/2,y+.292,-.041));
      }
      u+=n;
    }
  }
  for(const [j,b] of q.balc.entries()) {
    const [a,c]=b.back as Plan;
    const e=between(a,c,.5),o=between(b.front[0] as Point,b.front[1] as Point,.5);
    const n:Point=[o[0]-e[0],o[1]-e[1]];
    const f=outside(a,c,n),w=length(a,c);
    for(const [l,r] of b.sides as Plan[]) {
      const centre=between(l,r,.5);
      const side=outside(l,r,[e[0]-centre[0],e[1]-centre[1]]);
      sheet(white,side,low,q.top,-length(l,r)/2,length(l,r)/2,0);
      pier(l,.231);
    }
    for(const [i,[slab,y,,,next]] of q.floors.entries()) {
      const head=y+2.38;
      if(i)k.g.extrude({points:[...b.front,c,a] as Plan},slab,y-slab,k.plaster);
      sheet(skin,f,slab,next,-w/2,w/2,0,u,i,u+b.panes.length-1,i+1);
      sheet(white,f,head,next,-w/2,w/2,.034);
      loggia(k,b,[slab,y,y+.061,head,next,y+.101,y+1.14],i+1,seed+j);
    }
    u+=b.panes.length;
  }
}

function district(key:string,section:keyof typeof garden) {
  const q=garden[section];
  return {key, ways:q.ways, walks:q.walks, build(lots:Lot,material:MaterialFactory) {
    const k=apartments('Yanlord Garden '+section,q.at as Point,lots,material);
    (k.plaster as MeshStandardMaterial).color.set(section==='lanes'?0xe4bea4:0xe4c9b4);
    (k.windows as MeshStandardMaterial).color.set(0x495d5d);
    const tiling=tiledCaps(k);
    for(const [i,home] of (q.rows as unknown as Home[]).entries()) {
      podium(k,home,!!home.end);
      facade(k,home,i+1);
      for(const rim of home.rims) k.slab(rim,k.stone);
      for(const p of home.screens)k.slab(p,p.y[1]-p.y[0]>.48?k.stone:k.plaster);
      for(const cap of home.roofs)tiling.hip(cap);
      if(home.end)steppedVault(k,home.end,home.floors[0][1],home.top);
    }
    if('garden' in q) {
      gardenVault(k,q.garden.cols,q.garden.shell as [number,number,number][][]);
      tennis(k,q.garden.tennis);
    }
    tiling.finish();
    return k.build();
  }};
}
export const yanlordSites=[
  { key:'yanlordTennis',ways:[],build(lots:Lot,material:MaterialFactory){
    const k=apartments('Yanlord eastern tennis courts',courts.center as Point,lots,material);
    tennis(k,courts.tennis);
    return k.build();
  }},
  district('yanlordWest','arch'), district('yanlordRiver','front'), district('yanlordLanes','lanes'),
  district('yanlordEast','east'), district('yanlordCourt','court'),
];
