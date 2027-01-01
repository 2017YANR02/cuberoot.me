import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { surfaces } from './space-shanghai-huabin-longchuan-campus';
import {
  campusLot, depotLocal as local, depotOrigin, schoolTrees, schoolWall,
  zhenEnd, zhenLawn, zhenRoof, zhenTao, zhenTaoKey,
} from './space-shanghai-huabin-longchuan-depot-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const y0=.65+zhenLawn,ledge=4.813,dy=4.297;
function palette(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const clay=new Members(m.g,m.finish('Terracotta rainscreen',0xc07d53,.137,.741,.027));
  const rib=new Members(m.g,m.finish('Terracotta rails',0x875437,.113,.816,.034));
  const shade=new Members(m.g,m.finish('Charcoal fins',0x36333a,.241,.504,.022));
  const buff=new Members(m.g,m.finish('Ochre walls',0xd0a074,.058,.819,.023));
  const fence=new Members(m.g,m.finish('Courtyard wall',0xdccea4,.063,.924,.017));
  const sign=new Members(m.g,m.finish('Pale letters',0xe7e3d7,.342,.424,.132));
  m.batches.push(clay,rib,shade,buff,fence,sign);
  return {...m,clay,rib,shade,buff,fence,sign};
}
type Trim=ReturnType<typeof palette>;

// The glazed middle faces the road across the planted court. Dark
// spandrels turn past the pale first-floor fascia on the two returns.
function core(m:Trim,f:Face,w:number){
  const n=14,step=w/n,h=ledge+dy*3;
  for(let j=0;j<4;j++){
    const top=j?ledge+j*dy:ledge;
    const base=j?top-dy+.051:.072;
    sheet(m.glass,f,base,top-.119,-w/2,w/2,.142,0,j,n,j+1);
    box(f,m.dark,0,top-.103,.173,w+.062,.244,.237);
    sheet(m.side,f,top-.515,top-.237,-w/2,w/2,.208);
    sheet(m.silver,f,top-1.456,top-1.393,-w/2,w/2,.236);
  }
  for(let j=0;j<=n;j++){
    const x=-w/2+j*step;
    box(f,m.dark,x,h*.5,.192,.096,h,.271);
    box(f,m.silver,x,(ledge+h)*.5,.338,.041,h-ledge,.053);
  }
  box(f,m.stone,0,ledge-.084,.314,w+.092,.381,.766);
  box(f,m.buff,0,h+.368,.197,w,.836,.414);
  box(f,m.grey,0,h+.808,.198,w,.071,.491);
}

function classroom(m:Trim,f:Face,w:number,court:boolean,lettered:boolean,font:Font,west=false){
  const a=-w/2+.544,b=w/2-(lettered?3.659:.527);
  const n=Math.round((b-a)/(west?3.72:court?4.11:4.19));
  const step=(b-a)/n,fin=west?.743:court?.213:.446;
  sheet(m.blue,f,.068,ledge-.263,a,b,.106,0,0,n*2,1);
  box(f,m.white,0,ledge-.116,fin*.5,w+.21,.422,fin+.32);
  for(let j=0;j<n;j++){
    const x=a+(j+.5)*step;
    sheet(m.dark,f,.087,ledge-.206,x-.062,x+.062,.158);
    for(let i=0;i<3;i++){
      const lo=ledge+dy*i+.343,hi=lo+dy-.598,r=step/2-.288;
      box(f,m.dark,x,(lo+hi)/2,.067,r*2+.139,hi-lo+.093,.166);
      sheet(m.glass,f,lo,hi,x-r,x+r,.183,j*3,i,j*3+3,i+1);
      sheet(m.grey,f,lo,lo+.362,x-r,x+r,.223);
      sheet(m.dark,f,hi-1.107,hi-1.029,x-r,x+r,.248);
      for(const dir of [-1,1])sheet(m.dark,f,lo,hi,x+dir*r/3-.063,x+dir*r/3+.063,.248);
      if((i+j*3)%8===3){
        m.side.quad(f(x+r/3,lo+.392,.44),f(x+r/3,hi-1.183,.25),
          f(x-r/3,hi-1.183,.25),f(x-r/3,lo+.392,.44));
      }
      const u=(b+a)/2;
      if(!j)box(f,court||i===2?m.clay:m.white,u,hi+.14,.121,b-a,.248,.429);
    }
  }
  for(let j=0;j<=n;j++){
    const x=a+step*j;
    box(f,m.white,x,ledge/2,.172,.443,ledge,.532);
    const top=zhenRoof-(court?.511:4.511);
    box(f,court?m.clay:m.white,x,(top+ledge)/2,fin*.5,.409,top-ledge,fin+.074);
    if(!court)box(f,m.clay,x,top+2.022,.129,.409,4.09,.461);
  }
  if(lettered){
    box(f,m.clay,w/2-1.788,(zhenRoof+ledge)/2,.102,3.638,zhenRoof-ledge,.251);
    for(let j=0;j<25;j++){
      const y=ledge+.104+j*.544;
      sheet(m.rib,f,y,y+.014,w*.5-3.583,w*.5,.233);
    }
    [...'甄陶楼'].forEach((ch,j)=>paintedLetters(m.g,font,f,ch,w/2-1.953,16.266-j*2.832,.252,1.272,m.sign));
  }
}

// Three dark grilles on each upper storey face the bus lay-by. The
// shorter grille stack on the outer side stops below an inset terrace.
function ends(m:Trim,f:Face,w:number,north:boolean){
  // The taller stacks turn in towards the glazed centre on both wings.
  const dir=north?-1:1,base=north?.771:-.681;
  const screen=north?.527:.639;
  const field=w*screen,mid=dir*(w-field)*.5;
  box(f,m.buff,mid,(zhenEnd+ledge)/2,.047,field,zhenEnd-ledge,.214);
  box(f,m.grey,mid,zhenEnd+.029,.077,field+.067,.087,.317);
  box(f,m.buff,mid,(zhenEnd+zhenRoof)/2,-2.171,field,zhenEnd-zhenRoof+.041,4.461);
  const l=-w*.5,r=w*.5;
  sheet(m.blue,f,.093,ledge-.283,l+.26,r-.26,.109,0,0,7,1);
  box(f,m.white,0,ledge-.115,.35,w+.186,.362,.805);
  for(let j=0;j<6;j++)box(f,m.stone,(j-2.5)*w/6,ledge*.5,.212,.356,ledge,.546);
  for(let i=0;i<3;i++){
    const y=ledge+i*dy+.43;
    for(let k=-1;k<=1;k++){
      const u=mid+base+k*2.671;
      const h=y+dy-.426;
      sheet(m.shade,f,y,h,u-.702,u+.702,.172);
      for(let j=0;j<9;j++){
        const x=u+(j-4)*.151;
        m.dark.strut(f(x,y,.223),f(x,h,.223),.051,4,.072);
      }
    }
    if(i<2)for(let k=0;k<2;k++){
      const u=-dir*(w*.5-1.589-2.413*k);
      sheet(m.shade,f,y,y+dy-.39,u-.65,u+.65,.156);
      for(let j=-3;j<=3;j++)sheet(m.grey,f,y,y+dy-.39,u+j*.16,u+j*.16+.031,.183);
    }
    for(let j=0;j<8;j++){
      const p=y-.063+j*.523;
      sheet(m.rib,f,p,p+.013,mid-field/2,mid+field/2,.161);
    }
  }
  const terrace=(w-field),u=-dir*field/2;
  box(f,m.buff,u,ledge+dy,.056,terrace,2*dy,.119);
  box(f,m.clay,u,zhenRoof-2.47,.046,terrace,3.756,.112);
  box(f,m.stone,u,zhenRoof-4.72,.193,terrace+.093,.411,.474);
  sheet(m.side,f,zhenRoof-4.527,zhenRoof-3.642,u-terrace*.5,u+terrace*.5,.371);
  box(f,m.silver,u,zhenRoof-3.618,.396,terrace,.079,.113);
  for(let i=0;i<6;i++)box(f,m.silver,u+(i-2.5)*terrace/6,zhenRoof-4.066,.411,.053,1.036,.061);
}

function school(m:Trim,font:Font){
  const plan=zhenTao.map(local);
  botanySlab(m.g,plan,zhenRoof,m.clay.material);
  m.g.extrude({points:plan},zhenRoof-.013,.257,m.grey.material);
  for(const [i,p]of plan.entries()){
    const q=plan[(i+1)%plan.length],f=front(p,q),w=length(p,q);
    if(i===7)core(m,f,w);
    else if(i===1||i===5)ends(m,f,w,i===5);
    else classroom(m,f,w,i===0||i===6,i===6,font,i===3);
    box(f,m.silver,0,zhenRoof+.364,.015,w+.078,.128,.201);
  }
  // A glazed roof strip follows the central span behind the courtyard.
  const f=front(plan[7],plan[0]),h=zhenRoof+.244;
  box(f,m.side,0,h+.16,-5.937,23.811,.407,8.969);
  for(let i=0;i<12;i++)box(f,m.silver,1.962*(i-5.5),h+.429,-5.937,.091,.147,9.076);
  for(const i of [2,4]){
    const face=front(plan[i],plan[i+1]);
    for(const u of [-8.33,6.972]){
      box(face,m.grey,u,h+.366,-7.697,10.34,.797,5.093);
      box(face,m.rib,u,h+.779,-7.697,10.58,.112,5.277);
      for(let j=0;j<13;j++)box(face,m.dark,u+(j-6)*.749,h+.887,-7.697,.062,.134,5.187);
    }
  }
}
function wall(m:Trim){
  const edge=schoolWall.map(local);
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i],f=front(a,b),w=length(a,b);
    box(f,m.fence,0,1.327,0,w+.063,2.836,.276);
    box(f,m.stone,0,.207,.059,w,.466,.327);
    box(f,m.white,0,2.785,0,w+.087,.146,.382);
    for(const y of [.668,1.182,1.712,2.213])sheet(m.silver,f,y,y+.033,-w/2,w/2,.15);
    const n=Math.max(1,Math.round(w/4.603));
    for(let k=0;k<n;k++)box(f,m.rib,w*(k/n-.5),1.372,0,.298,2.902,.388);
  }
}
function planting(m:Trim,plot:Plot){
  const p=new Plants(plot);
  const grass=plot.surface('Courtyard grass','turf',0x717e51,.029,.926,.017);
  plot.surface('bark-ridge','bark',0x594837,.034,.913,.024);
  botanySlab(m.g,campusLot.map(local),y0,grass);
  const stepping=front(local([36.22,48.2]),local([36.22,24.081]));
  for(let j=0;j<24;j++)box(stepping,m.stone,(j-11.5)*.958,y0-.012,.137,.473,.083,1.647);
  for(const [j,at]of schoolTrees.entries()){
    const [x,z]=local(at);
    p.tree('lime',x,y0-.061,z,12.776+.94*Math.cos(j*4.622),1.437);
  }
  function border(a:Point,b:Point){
    const [x,z]=local(a),[u,v]=local(b),n=Math.ceil(length(a,b)/1.474);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n;
      p.tuft(i%4?leaf.privet:leaf.spiraea,x+(u-x)*t,y0-.044,z+(v-z)*t,1.557,.775+.162*Math.cos(i*4.1));
    }
  }
  border([17.972,26.162],[18.225,46.519]);
  border([19.117,25.428],[35.646,25.692]);
  border([19.308,46.682],[39.074,46.525]);
  p.flush();
  m.g.group.add(...plot.finish().children);
}
export const longchuanZhenTao:ShanghaiSite={
  key:zhenTaoKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan school courtyard',depotOrigin,lots,material);
    const m=palette(site);
    school(m,font);
    wall(m);
    planting(m,new Plot(material,font,0,0,zhenTaoKey+' trees'));
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
