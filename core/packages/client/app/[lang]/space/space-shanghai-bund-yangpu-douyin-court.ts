import { IcosahedronGeometry } from 'three';
import { front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { bay, both, box, halfPi, hallFloor, panel, plain, plaza, rim, row, toLocal, toWorld, type Shipyard } from './space-shanghai-bund-yangpu-douyin-kit';

// The 2024 plan shows an uncovered court between the two retail wings.
// Keep its east bypass and the footbridge open. No basement beyond the cut.
const well:Plan=[[14.83,55.18],[26.01,55.18],[26.01,71.63],[14.83,71.63]];
export const yangpuDouyinCourt:Plan[]=[well.map(toWorld)];
const yard:Plan=[
  [1721.36-.042*54.64,54.64],[1832.21,49.55],[1853.92,49.55],[1861.47,142.54],
  [1859.18,151.26],[1860,197],[1721.36-.042*197,197],
];
function sunkenCourt({m,g}:Shipyard) {
  const bottom=hallFloor-6.515;
  g.extrude({points:yard.map(toLocal),holes:[well]},-.318,plaza+.318,m.pave.material);
  g.extrude({points:well},bottom-.32,.32,m.pave.material);
  sides(well,(a,b,_,width)=>{
    const f=front(a,b), cells=Math.ceil(width/1.61), step=width/cells, d=width/2;
    bay(m.cast,f,-d,d,bottom,plaza,-.159,.04);
    box(m.grey,0,plaza+.079,-.04,width,.158,.34,f);
    box(m.coal,0,plaza+1.21,-.024,width,.063,.079,f);
    panel(m.glass,f,-d,d,plaza+.131,plaza+1.189,-.024);
    for(const j of row(cells)) {
      const x=-d+step*j+.071;
      box(m.grey,x,plaza+.684,-.039,.064,1.085,.065,f);
      box(m.grey,x,(bottom+plaza)/2,-.173,.071,plaza-bottom,.067,f);
    }
  });
}

// Fold the daylight storefronts back under the white exoskeleton on the
// two south corners. The narrow ends by the courtyard carry copper aprons.
function frontage(site:Shipyard,f:Face,width:number,terrace:boolean,accent:boolean) {
  const {m}=site, n=Math.max(1,Math.round(width/6.15)), w=width/n;
  const corner=width/2;
  for(const y of [5.051,9.952]) {
    box(m.shell,0,y,.02,width,.45,.615,f);
    box(m.lamp,0,y-.263,-.06,width-.16,.054,.086,f);
  }
  for(const i of row(n+1)) box(m.shell,i*w-corner,5.186,0,.39,9.854,.463,f);
  for(const i of row(n)) {
    const u=i*w-corner,v=u+w,c=u+w/2;
    panel(m.shop,f,u+.21,v-.21,.4,4.81,-.28);
    for(const off of [-.255,0,.255]) {
      const x=c+off*w;
      m.coal.strut(f(x,plaza,-.215),f(x,4.83,-.215),.085);
    }
    box(m.coal,c,3.612,-.214,w-.32,.086,.15,f);
    // Recessed upper rail and sash. Where the frontage is pulled forward
    // its metal cassette projects beyond the concrete column.
    const deck=terrace&&(i===0||i===n-1);
    const off=deck?-.68:accent?.48:.059;
    panel(m.shop,f,u+.218,v-.218,5.297,9.71,off);
    for(const s of [-1,0,1])
      m.coal.strut(f(c+s*w*.242,5.27,off+.05),f(c+s*w*.242,9.78,off+.05),.083);
    for(const y of [6.845,8.283]) box(m.coal,c,y,off+.052,w-.39,.082,.106,f);
    if(deck) {
      box(m.coal,c,5.37,.018,w-.35,.231,.156,f);
      panel(m.glass,f,u+.16,v-.16,5.45,6.44,.076);
      box(m.grey,c,6.46,.091,w-.29,.066,.073,f);
      box(m.foliage,c-.64,5.626,-.158,Math.max(.42,w*.49),.448,.41,f);
    } else {
      for(const x of [u+.201,v-.201])
        box(accent?m.copper:m.coal,x,7.49,off-.19,.13,4.53,.677,f);
      for(const y of [5.301,9.66])
        box(accent?m.copper:m.coal,c,y,off-.198,w-.36,.149,.697,f);
    }
    if(w>4&&i%2) {
      // Sloped textile awnings. Bottom edges fold over a thin front hem.
      m.grey.quad(f(u+.45,4.28,.21),f(u+.45,3.69,1.15),f(v-.45,3.69,1.15),f(v-.45,4.28,.21));
      box(m.coal,c,3.635,1.146,w-.9,.125,.078,f);
      for(const end of [u+.45,v-.45])
        m.grey.strut(f(end,3.68,1.18),f(end,4.32,.21),.07);
    }
  }
}
function retail(site:Shipyard,plan:Plan,roofX:number) {
  const {m,g}=site;
  // Draw the opaque inhabited core 0.93 m inside the surveyed perimeter.
  // Every corner is orthogonal, so an inset uses the two adjoining normals.
  const inset:Plan=plan.map(([x,z],i)=>{
    const a=plan[(i+plan.length-1)%plan.length],b=plan[(i+1)%plan.length];
    return [x+.95*(Math.sign(a[1]-z)+Math.sign(z-b[1])),z+.95*(Math.sign(x-a[0])+Math.sign(b[0]-x))];
  });
  g.extrude({points:inset},plaza,9.686,m.coal.material);
  g.extrude({points:plan},4.92,.292,m.shell.material);
  g.extrude({points:plan},9.732,.538,m.grey.material);
  sides(plan,(a,b,i,w)=>{
    frontage(site,front(a,b),w,a[1]>77&&b[1]>77||w>25,i%3===1);
  });
  // Finned plant enclosures visible above the setback terraces.
  box(m.coal,roofX,10.8,64.3,10.4,1.13,9.32);
  for(const s of both) {
    for(const y of [10.46,10.72,10.98,11.24,11.5]){
      box(m.grey,roofX,y,64.3+s*4.97,11.23,.118,.174);
      box(m.grey,roofX+s*5.61,y,64.3,.18,.108,9.813);
    }
    for(const k of [-1,0,1])box(m.coal,roofX+k*5.5,10.94,64.3+s*4.88,.138,1.46,.174);
  }
}
function shops(site:Shipyard) {
  const {m,sign,drum}=site;
  const w:Plan=[[-6.49,49.08],[18.01,49.08],[18.01,55.12],[11.87,55.12],
    [11.87,72.13],[18.18,72.13],[18.18,78.07],[-6.49,78.07]];
  const e:Plan=[[29.49,49.08],[54.08,49.08],[54.08,55.03],[41.97,55.03],[41.97,60.48],
    [54.08,60.48],[54.08,78.07],[29.49,78.07],[29.49,72.13],[35.44,72.13],[35.44,55.12],[29.49,55.12]];
  retail(site,w,3.01);
  retail(site,e,43.78);
  // Short bridge, with a clear ground-level passage from the old hall.
  bay(m.shell,plain,17.83,29.65,4.79,5.26,50.57,53.53);
  for(const z of [50.68,53.41]) {
    panel(m.glass,plain,18,29.5,5.18,6.38,z);
    box(m.coal,23.76,6.4,z,11.63,.066,.067);
    for(const x of [19.5,21,22.5,24,25.5,27,28.5])
      box(m.grey,x,5.808,z,.057,1.158,.066);
  }
  const aokka=localFace(-3.42,78.07,0);
  const mstand=localFace(50.99,78.07,0);
  for(const f of [aokka,localFace(-6.49,74.44,halfPi)]) {
    box(m.foliage,0,4.09,.112,5.64,.998,.225,f);
    sign(f,'AOKKA',[0,4.07,.253],2.3,.48,m.china);
  }
  box(m.grey,0,4.157,.29,5.57,.85,.333,mstand);
  sign(mstand,'M Stand',[0,4.135,.475],2.69,.526,m.china);
  // Parasol profiles taper in two pitches, supported on a single post.
  for(const x of [-4.56,-1.01,3.25]) {
    const z=80.6+x*.028;
    drum(m.coal,[x,.388,z],.258,.197,.22,8);
    m.grey.strut([x,.4,z],[x,3.16,z],.063,6);
    drum(m.coal,[x,2.79,z],1.53,.387,.29,10);
    drum(m.grey,[x,3.013,z],.328,.143,.047,10);
    drum(m.oak,[x,1.02,z],.563,.078,.562,12);
    for(const s of both) {
      box(m.oak,x+s*.73,.738,z,.41,.103,.45);
      box(m.coal,x+s*.73,.516,z,.124,.413,.246);
      box(m.oak,x+s*.938,.956,z,.057,.384,.42);
    }
  }
}
function tree({g,m}:Shipyard,x:number,z:number,i:number) {
  const h=3.88+.35*(i%4);
  m.oak.strut([x,plaza,z],[x+.11,h-.27,z-.06],.173,6);
  for(const j of row(4)) {
    const t=i*.758+j*halfPi,r=j===3?.24:1.057;
    const a=x+Math.cos(t)*r,b=z+Math.sin(t)*r;
    const y=h+(j===3?1.72:.45*Math.sin(t*5));
    m.oak.strut([x,2.15+.179*j,z],[a,y,b],.086);
    const crown=new IcosahedronGeometry(1,0).scale(1.36,1.517,1.19).rotateY(t).rotateZ(.21*j);
    g.add(crown,m.foliage.material,[a,y,b]);
  }
  for(const s of both) {
    m.bronze.strut([x+s*.61,.3,z+.43],[x,2.217,z],.047);
    m.bronze.strut([x+s*.61,.3,z-.43],[x,2.217,z],.047);
  }
}
function lamps({m}:Shipyard) {
  for(const x of [-2.78,7.03,15.43,32.31,41.01,51.65]) {
    const z=41.54;
    for(const side of both) {
      m.grey.chain([[x+side*.063,plaza,z],[x+side*.063,3.47,z],[x+side*.27,4.165,z],[x+side*.772,4.696,z]],.066);
    }
    m.grey.strut([x,3.898,z],[x,3.898,z+.207],.116);
    rim(m.lamp,[x,3.866,z+.845],.691,.042,12);
    rim(m.bronze,[x,3.91,z+.845],.705,.079,12);
    m.lamp.strut([x,3.904,z+.24],[x,3.904,z+1.45],.041);
  }
}
export function marketCourt(site:Shipyard) {
  const {m}=site;
  sunkenCourt(site);
  shops(site);
  lamps(site);
  // The west promenade meets the dock cap on its surveyed X(Z) line.
  for(const [i,z] of [61,72.3,83.6,94.9,106.2,117.5,128.8,140.1,151.4,162.7,174,185.3].entries()){
    const [x,u]=toLocal([1724.87-.042*z,z]);
    tree(site,x,u,i);
    box(m.cast,x,.354,u,1.79,.195,3.73);
    box(m.foliage,x,.521,u,1.61,.267,3.49);
  }
  for(const [i,x] of [-3.85,6.51,14.44,33.8,43.65,51.16].entries()) {
    tree(site,x,46.65,i+14);
    box(m.cast,x,.436,46.657,3.24,.354,1.98);
    box(m.foliage,x,.751,46.654,3.02,.41,1.83);
    box(m.oak,x,.707,45.582,2.93,.158,.423);
  }
}
