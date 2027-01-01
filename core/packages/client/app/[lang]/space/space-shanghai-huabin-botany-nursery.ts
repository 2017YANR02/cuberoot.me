import { DoubleSide, type Mesh } from 'three';
import { block, front, sides, wall } from './space-shanghai-block';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { avenueSurface } from './space-shanghai-huabin-botany-avenue';
import { westNursery, type NurseryBank } from './space-shanghai-huabin-botany-nursery-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function finishes({g,finish}:ReturnType<typeof block>) {
  const city=civicFinishes(finish);
  const glass=new Members(g,curtain(finish('Cultivation glass',0x809490,.201,.29,.029),'pleat'));
  glass.material.side=DoubleSide;
  return {
    glass,frame:new Members(g,city('satin-steel')),vent:new Members(g,city('steel')),
    base:new Members(g,city('light-concrete')),soil:new Members(g,finish('Loam',0x7c6d5c,.01,.982,.011)),
    net:new Members(g,exteriorFinish(finish('Slats',0x4c5956,.044,.84,.021),'louvre')),
    cloth:new Members(g,finish('Shading cloth',0x38423f,.043,.861,.011)),
    opal:new Members(g,finish('White covering',0xc6c5b9,.041,.789,.049)),
    pink:new Members(g,exteriorFinish(finish('Rose roof',0xbd867a,.18,.726,.031),'aluminium')),
    blue:new Members(g,exteriorFinish(finish('Blue roof',0x517194,.164,.742,.021),'aluminium')),
  };
}
type Trim = ReturnType<typeof finishes>;

// The two end houses have low, dark shade covers. In the middle,
// repeated clear or white pitches run across the narrow site.
function greenhouse({g}:ReturnType<typeof block>, m:Trim, bank:NurseryBank) {
  const {x,z,w,d,points,height,bays,cover}=bank;
  const screen=cover==='screen', shed=bays===1, pitch=d/bays;
  const eave=height-(screen?.129:shed?.452:pitch*.211);
  const ribs=screen?m.vent:m.frame;
  const panel=cover==='opal'||cover==='sand'?m.opal:cover==='pink'?m.pink:
    cover==='shed'?m.base:screen?m.cloth:m.glass;
  const n=Math.round(w/(screen?6.2:4.21));
  botanySlab(g,points,.556,m.base.material);
  // Stand the shade layer behind the windows. Keep its flat top away
  // from the very shallow cloth pitches so the two do not flicker.
  const inset=screen||shed?0:.182;
  wall(g,points.map(([u,v])=>[u+(u===x?inset:-inset),v+(v===z?inset:-inset)]),
    .556,eave,shed?m.base.material:m.net.material);
  if(inset)g.box([w-inset*2,.062,d-inset*2],[x+w/2,eave-.19,z+d/2],m.cloth.material);
  sides(points,(a,b,i,len)=>{
    const f=front(a,b), count=Math.ceil(len/(screen?3.72:2.36));
    if(!shed && !screen) sheet(m.glass,f,.524,eave,-len/2,len/2,.019,0,0,count,3);
    for(let j=0;j<count;j++) {
      const u=(j/count-.5)*len;
      ribs.strut(f(u,.483,.039),f(u,eave,.039),j%2?.052:.087);
    }
    for(const y of [.524,1.17,eave-.618,eave])
      ribs.strut(f(-len/2,y,.036),f(len/2,y,.036),.073,4,y===eave?.159:.08);
    if (shed && !(i%2)) {
      const panes=Math.floor(len/2.83);
      for(let k=0;k<panes;k++) {
        const u=len*((k+.5)/panes-.5);
        box(f,m.vent,u,1.937,.066,1.875,1.292,.107);
        sheet(m.glass,f,1.366,2.51,u-.862,u+.862,.123,0,0,2,1);
        box(f,m.frame,u,1.94,.133,.045,1.237,.035);
        box(f,m.base,u,1.293,.087,2.026,.084,.243);
      }
    }
    if (!bank.door || i!==(bank.door.side==='east'?1:3)) return;
    const u=(z+len/2-bank.door.z)*(i===1?1:-1), hi=Math.min(eave-.162,2.96);
    box(f,m.vent,u,hi/2,.066,3.53,hi,.151);
    for(const side of [-1,1]) {
      sheet(m.glass,f,.375,hi-.151,u+side*.836-.761,u+side*.836+.761,.159,0,0,2,2);
      box(f,m.frame,u+side*.124,1.19,.177,.038,.758,.087);
    }
    box(f,m.frame,u,hi+.075,.318,3.835,.169,.736);
    for (const side of [-1,1]) {
      const drain=side*(len*.5-.398);
      m.frame.strut(f(drain,-.13,.129),f(drain,eave-.251,.129),.137,6);
      m.frame.strut(f(drain,eave-.251,.129),f(drain,eave,.021),.137,6);
    }
  });
  for(let i=0;i<bays;i++) {
    const at=(u:number,v:number):Vec3=>[x+u*w,eave+(1-Math.abs(2*v-1))*(height-eave),z+(i+v)*pitch];
    const slope=(skin:Members,l:number,r:number)=>{
      for(const v of [0,.5]) skin.quad(at(l,v),at(l,v+.5),at(r,v+.5),at(r,v),l*n,0,r*n,1);
    };
    if (cover==='mixed') {
      const division=(i%3===0?5:6)/n;
      slope(m.cloth,0,division);
      slope(m.glass,division,8/n);
      slope(m.opal,8/n,1);
    } else if (cover==='shed') {
      slope(m.base,0,.392); slope(m.blue,.392,.548); slope(m.opal,.548,1);
    } else slope(panel,0,1);
    for (const u of [0,1]) {
      const edge=screen||shed?m.base:m.glass;
      if(u) edge.triangle(at(u,0),at(u,.5),at(u,1));
      else edge.triangle(at(u,1),at(u,.5),at(u,0));
    }
    for(let k=0;k<=n;k++) ribs.chain([at(k/n,0),at(k/n,.5),at(k/n,1)],k===0||k===n?.102:.049);
    ribs.strut(at(0,.5),at(1,.5),screen?.05:.106);
    if(i) m.vent.strut(at(0,0),at(1,0),.134,4,.097);
  }
}

// Low strips outside the shade house are visible in the western aisle.
// Leave a gap by the path junction and keep the bank free of hardscape.
function borders(p:Plot,m:Trim,{g}:ReturnType<typeof block>) {
  const plants=new Plants(p);
  for(let i=0;i<28;i++) {
    const z=-83.3+i*2.616, x=-34.98+.055*i;
    g.box([-23.96-x,.095,1.85],[(x-23.96)/2,-.0875,z+.925],m.soil.material);
    if(i%4===1)continue;
    for(let j=0;j<4;j++) {
      const u=x+(j+.5)*(-23.96-x)/4;
      plants.tuft(i%3 ? leaf.privet:leaf.spiraea,u,-.039,z+.96,2.633,.49+p.random()*.357,3,.164);
    }
  }
  for(let i=0;i<58;i++) {
    const z=-67+i*2.96;
    if(z> -41 && z< -11 || z>57 && z<76)continue;
    const x=32.36+Math.min(4.11,Math.max(0,(40-z)*.083));
    plants.tuft(i%3 ? leaf.privet:leaf.blade,x,-.099,z,3.37,.64+.63*p.random(),4,.177);
  }
  plants.flush();
}

export const westNurserySite:ShanghaiSite={
  key:westNursery.key, ways:[],requires:[163798693],
  build(lots,material,font) {
    const site=block('Western glasshouses',westNursery.origin,lots,material);
    const {g,finish}=site,m=finishes(site),walk=avenueSurface(finish);
    westNursery.paving.forEach((points,i)=>
      botanySlab(g,points,westNursery.grade,i?m.base.material:walk));
    for(const bank of westNursery.bodies) greenhouse(site,m,bank);
    const plot=new Plot(material,font,0,0,'Western nursery beds');
    borders(plot,m,site);
    for(const part of Object.values(m)) part.flush();
    g.group.add(...plot.finish().children);
    const group=site.group();
    for(const mesh of group.children as Mesh[])mesh.geometry.rotateY(westNursery.yaw);
    return group;
  },
};
