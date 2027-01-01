import { block, front, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import {
  juxinCourt, juxinEast, juxinHeight, juxinKey, juxinPitch, juxinSouth, juxinSouthKey, juxinWest,
} from './space-shanghai-huabin-juxin-plan';
import { schoolCore } from './space-shanghai-huabin-school-window';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site=ReturnType<typeof block>;
function metals({g,finish}:Site,yellow:boolean) {
  const metal=(name:string,tint:number)=>new Members(g,finish(name,tint,.297,.402,.021));
  return {
    glass:new Members(g,curtain(finish('Juxin office lights',0x648293,.35,.239,.002),'laminate')),
    silver:metal('Aluminium fins',0x7c93a3),dark:metal('Black casements',0x283038),
    grille:metal('Service grilles',0x4b5d6d),seal:metal('Panel joints',yellow?0x9b8931:0x83394c),
    panels:yellow?metal('Lemon corner panels',0xe1ca3c):metal('Rose corner panels',0xc35671),
    chalk:metal('Zinc cappings',0xc4c3bc),
    roof:new Members(g,finish('Roof topping',0x908987,.038,.85,.018)),
  };
}
type Palette=ReturnType<typeof metals>;
const top=juxinHeight-.66;

// Each flank meets a folded metal cassette, with shallow black joints.
// The small returns at the courtyard stair are continuous solid panels.
function corner(m:Palette,f:Face,l:number,r:number,slots=false) {
  const n=slots?3:Math.max(1,Math.round((r-l)/1.368));
  if(slots){
    const a=l+(r-l)/3,b=r-(r-l)/3;
    sheet(m.panels,f,-.256,juxinHeight,l,a,0);
    sheet(m.panels,f,-.256,juxinHeight,b,r,0);
    let y=-.256;
    for(let j=0;j<6;j++){
      const base=j*juxinPitch;
      sheet(m.panels,f,y,base+1.5,a,b,0);
      sheet(m.glass,f,base+1.449,base+3.051,a-.061,b+.061,-.051,2,j,3,j+1);
      y=base+3;
    }
    sheet(m.panels,f,y,juxinHeight,a,b,0);
  } else sheet(m.panels,f,-.256,juxinHeight,l,r,0);
  for(let j=1;j<n;j++) {
    const u=l+(r-l)*j/n;
    sheet(m.seal,f,.01,juxinHeight,u-.009,u+.009,.027);
  }
  for(let j=1;j<19;j++) {
    const base=j*juxinPitch/3;
    sheet(m.seal,f,base-.011,base+.011,l,r,.026);
  }
}

// Street images show a narrow side-hung light above a fixed lower pane.
// A few sashes are open, with the reveal visible from the footbridge.
function casement(m:Palette,f:Face,x:number,run:number,lo:number,hi:number,k:number) {
  const s=k%2===0?1:-1;
  const hinge=x-s*run,spread=.653+.11*(k%4);
  const side:Face=(u,h,w=0)=>f(hinge+u*Math.cos(spread)-s*w*Math.sin(spread),h,
    -.085+s*u*Math.sin(spread)+w*Math.cos(spread));
  const a=Math.min(0,s*run),b=Math.max(0,s*run);
  for(const sign of [1,-1]) {
    const pane:Face=(u,h)=>side(sign>0?u:a+b-u,h,.028*sign);
    sheet(m.glass,pane,lo,hi,a,b,0,k,1,k+1,2);
  }
  for(const v of [a,b])box(side,m.dark,v,(lo+hi)/2,0,.067,hi-lo+.063,.084);
  for(const v of [lo,hi])box(side,m.dark,(a+b)/2,v,0,b-a-.067,.063,.084);
}

function facade(m:Palette,f:Face,width:number,count:number,seed:number,busy:boolean,slots:0|1|2=0) {
  const outside=width/2;
  if(!count){corner(m,f,-outside,outside);return;}
  const border=Math.min(3.452,(width-3.198*count)/2);
  const half=outside-border;
  const pitch=2*half/count;
  corner(m,f,-outside,-half,slots===1);
  corner(m,f,half,outside,slots===2);
  sheet(m.dark,f,-.36,.322,-half,half,0);
  sheet(m.silver,f,top-.025,juxinHeight,-half,half,0);
  const post=busy?.417:.357;
  for(let i=0;i<=count;i++){
    const x=i*pitch-half;
    cap(f,m.silver,x,(juxinHeight-.25)/2,-.023,post,juxinHeight+.25,.337);
    if(busy)sheet(m.grille,f,.02,juxinHeight,x+.102,x+.142,.18);
  }
  for(let j=0;j<6;j++){
    const floor=j*juxinPitch,lo=floor+.286,hi=floor+4.013;
    sheet(m.silver,f,hi,Math.min(hi+.779,top-.025),-half,half,-.035);
    if(busy)sheet(m.dark,f,hi,hi+.114,-half,half,.042);
    for(let i=0;i<count;i++){
      const l=i*pitch-half+.124,r=l+pitch-.248;
      const k=i+2*seed+7*j,sign=(i+seed)%2===0?1:-1;
      const x=sign>0?r-.941:l+.941;
      const sill=lo+.974,head=hi-.883;
      sheet(m.glass,f,lo,hi,l,r,-.131,seed+i*2,j,seed+i*2+2,j+1);
      for(const y of [sill,head])sheet(m.dark,f,y-.057,y+.057,l,r,-.027);
      sheet(m.dark,f,lo,head,x-.061,x+.061,-.031);
      if(busy){
        sheet(m.grille,f,lo-.024,lo+.091,l,r,-.021);
        if(j>0&&(k*13+seed)%7===1)casement(m,f,x,.734,sill+.044,head-.044,k);
      }
    }
  }
  box(f,m.chalk,0,juxinHeight-.037,-.045,width+.044,.081,.418);
}

function equipment(m:Palette,f:Face,u:number,z:number,n:number) {
  box(f,m.grille,u,top+.147,z,n*1.286+.22,.299,1.48);
  for(let i=0;i<n;i++) {
    const v=u+(i-(n-1)/2)*1.286;
    box(f,m.chalk,v,top+.872,z,1.142,1.234,1.287);
    box(f,m.grille,v,top+1.511,z,.874,.074,.807);
    for(const d of [-1,1])
      sheet(m.grille,(x,y,w=0)=>f(v+x*d,y,z+w*d),top+.426,top+1.278,-.481,.481,.678);
  }
}

function stair(m:Palette,f:Face,u:number,z:number) {
  box(f,m.panels,u,top+1.728,z,7.834,3.566,5.564);
  box(f,m.chalk,u,top+3.545,z,8.001,.154,5.783);
  box(f,m.grille,u,top+3.646,z,7.508,.081,5.202);
  for(let n=0;n<4;n++)
    sheet(m.dark,f,top+1.469,top+2.693,u-2.733+1.445*n,u-1.413+1.445*n,z+2.847);
}

// The river-facing roofs have a flush glass strip, a rear stair upstand
// and short runs of equipment. Keep the span between those runs unoccupied.
function roof(m:Palette,f:Face,east:boolean) {
  stair(m,f,east?-14.82:-22.27,east?-29.01:-39.1);
  if(east) {
    for(const x of [-17.2,21.7])for(const y of [-6.7,-9.15,-11.6])equipment(m,f,x,y,x>0?4:5);
    equipment(m,f,-6.317,-26.421,5);
  } else {
    equipment(m,f,10.3,-7.86,3);
    equipment(m,f,1.91,-20.689,5);
    equipment(m,f,6.13,-23.618,7);
    equipment(m,f,19.14,-20.455,4);
    equipment(m,f,-9.2,-9.14,3);
  }
}

const wings={
  east:{plan:juxinEast,bays:[16,8,16,8],street:[0],base:0},
  river:{plan:juxinWest,bays:[4,15,3,10,13,0,4],street:[0,1,2,6],base:1},
  south:{plan:juxinSouth,bays:[4,28,4,26],street:[0,1],base:1},
  court:{plan:juxinCourt,bays:[26,6,26,6],street:[0],base:0},
};
type Wing=keyof typeof wings;
function wing(site:Site,anchor:Point,m:Palette,name:Wing) {
  const {plan:lot,bays,street,base}=wings[name];
  const local=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
  const plan:Plan=lot.map(local);
  site.g.extrude({points:schoolCore(plan)},-.331,top+.215,m.grille.material);
  site.g.extrude({points:plan},top-.136,.136,m.roof.material);
  sides(plan,(a,b,i,w)=>{
    const f=front(a,b);
    // The south-west stair windows turn the corner onto Pingfu Road.
    const slots=name==='south'&&i===0?2:name==='south'&&i===3?1:0;
    facade(m,f,w,bays[i],i+base,street.includes(i),slots);
    sheet(m.grille,(x,y)=>f(-x,y,-.237),top-.036,juxinHeight-.061,-w/2,w/2,0);
    if(i!==base)return;
    if(name==='south'){
      stair(m,f,-47.632,-9.102);
      stair(m,f,46.804,-8.339);
      stair(m,f,-1.174,-6.077);
      for(const x of [-27.61,29.995])for(const z of [-11.29,-14.401])equipment(m,f,x,z,9);
      equipment(m,f,-7.171,-14.201,7);
      equipment(m,f,17.062,-13.973,6);
    } else if(name==='court') {
      stair(m,f,46.982,-23.976);
      stair(m,f,-46.452,-24.497);
      stair(m,f,.672,-7.228);
      equipment(m,f,-23.671,-11.78,5);
      for(const x of [21.774,33.832])for(const z of [-5.3,-8.19])equipment(m,f,x,z,6);
    } else roof(m,f,name==='east');
  });
  if(name==='south')return;
  const pane=name==='east'?localFace(...local([-5165.1,12629.472]),-.247):
    name==='court'?localFace(...local([-5156.203,12675.7]),-.274):
      localFace(...local([-5240.17,12648.29]),-.298);
  const steps=name==='east'?13:9;
  box(pane,m.grille,0,top+.063,0,10.191,.176,steps*1.926);
  for(let i=0;i<steps;i++){
    const z=(i-(steps-1)/2)*1.926;
    box(pane,m.silver,0,top+.169,z,9.896,.085,1.804);
    box(pane,m.grille,0,top+.224,z,.15,.061,1.861);
  }
}

export function juxinOffice(site:Site,anchor:Point,name:'east'|'river') {
  const m=metals(site,false);
  wing(site,anchor,m,name);
  for(const surface of Object.values(m))surface.flush();
}

export const juxinSite:ShanghaiSite={
  key:juxinKey,ways:[],
  build(lots,material) {
    const anchor:Point=[-5264,12661];
    const site=block('Juxin bend',anchor,lots,material);
    juxinOffice(site,anchor,'river');
    return site.group();
  },
};

export const juxinSouthSite:ShanghaiSite={
  key:juxinSouthKey,ways:[],
  build(lots,material) {
    const anchor:Point=[-5206,12713];
    const site=block('Juxin inner wings',anchor,lots,material);
    const m=metals(site,true);
    wing(site,anchor,m,'south');
    wing(site,anchor,m,'court');
    for(const surface of Object.values(m))surface.flush();
    return site.group();
  },
};
