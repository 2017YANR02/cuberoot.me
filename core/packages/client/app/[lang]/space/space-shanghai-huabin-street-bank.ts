import { between, length, ribbon, type Plan } from './space-shanghai-block';
import {
  courtPoint, courtRails, courtY, eastBankGround, eastBankRails, eastBankRamps, eastBankToe, eastBankTrees, quayLine,
  sluiceAngle, sluiceHalf, sluicePiers, sluicePoint, xitaiBeds, xitaiShore, yingtaiShore,
} from './space-shanghai-huabin-street-bank-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Keep the water itself in the city's animated river. These walls stand
// astride its outline, just beyond the existing bridge and road surfaces.
function banks(p:Plot) {
  const sill=[xitaiShore[0],yingtaiShore[0]];
  p.line('stone',sill,-.845,.31,.74);
  p.line('cap',sill,-.52,.326,.09);
  for (const shore of [xitaiShore,yingtaiShore]) {
    const band=(d:number):Plan=>[...quayLine(shore,d),...quayLine(shore,-d).reverse()];
    p.slab('stone',band(.209),-1.164,-.375);
    p.slab('cap',band(.248),-.375,-.254);
  }
  for(const shore of eastBankRails) {
    for (const y of [-.052,.159,.357]) p.line('steel',shore,y,.035);
    p.line('steel',shore,.52,.076);
    for(let i=1;i<shore.length;i++){
      const a=shore[i-1],b=shore[i],n=Math.ceil(length(a,b)/3.24);
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      for(let j=0;j<n;j++) {
        const [x,z]=between(a,b,j/n);
        p.box('cap',x,.144,z,.152,.83,.187,angle);
      }
    }
  }
}

// Eight dark openings, a pale wall and low red gable in the view west
// from the bridge. Only the visible envelope is represented here.
function sluice(p:Plot) {
  p.surface('gable','terracotta',0xa34f3a,.021,.864,.031);
  p.paint('render',0xe1ded3,.029,.811,.032);
  p.paint('window',0x465960,.282,.279,.021);
  const at=(u:number,y:number,v:number):Vec3=>{
    const [x,z]=sluicePoint(u,v);
    return [x,y,z];
  };
  const box=(key:string,u:number,y:number,v:number,w:number,h:number,d:number)=>
    p.box(key,...at(u,y,v),w,h,d,sluiceAngle);
  const half=sluiceHalf,r=half+.318;
  for(const pier of sluicePiers)p.slab('stone',pier,-1.43,1.818);
  box('stone',0,1.998,0,half*2+.342,.438,6.413);
  box('render',0,3.581,0,half*2,2.836,5.436);
  box('cap',0,4.936,0,r*2,.187,6.231);
  for(const side of [-1,1]) {
    const y=4.991,d=3.188*side;
    p.quad('gable',at(-r*side,y,d),at(r*side,y,d),at(r*side,6.171,0),at(-r*side,6.171,0));
    p.tri('render',at(half*side,y,-2.71*side),at(half*side,6.138,0),at(half*side,y,2.71*side));
    box('gable',0,y,d,r*2,.137,.136);
    for(let i=0;i<8;i++) {
      const u=((i+.5)/4-1)*half;
      box('steel',u,3.58,side*2.729,1.983,1.584,.035);
      box('window',u,3.58,side*2.763,1.832,1.441,.044);
      box('cap',u,2.765,side*2.817,2.078,.119,.268);
      box('steel',u,3.58,side*2.802,.057,1.491,.047);
      box('steel',u,3.911,side*2.803,1.882,.056,.045);
    }
  }
  box('gable',0,6.16,0,r*2+.173,.174,.197);
}

function court(p:Plot) {
  const wire=wireNet(p.paint('wire',0x344946,.16,.76));
  p.paint('posts',0x345445,.24,.71);
  p.paint('chalk',0xe5e3d9,.01,.84,.054);
  for (const rail of courtRails) {
    const [a,b]=rail, n=Math.ceil(length(a,b)/3.17);
    const layer=(y:number)=>rail.map(([x,z])=>p.point(x,y,z));
    ribbon(p.g,layer(3.103),layer(-.497),wire,(u,v)=>[u,3.6*v]);
    for(const y of [-.467,1.06,3.115]) p.line('posts',rail,y,.065);
    for(let i=0;i<=n;i++) {
      if ((i===0||i===n) && Math.abs(a[1]-b[1])>10) continue;
      const [x,z]=between(a,b,i/n);
      p.box('posts',x,1.31,z,.084,3.688,.084);
    }
  }
  const white=(a:number,b:number,c:number,d:number)=>
    p.strip('chalk',[courtPoint(a,b),courtPoint(c,d)],courtY+.014,.052);
  for(const side of [-1,1]) {
    white(side*11.85,-5.473,side*11.85,5.473);
    white(side*6.368,-4.059,side*6.368,4.059);
    for(const u of [4.089,5.459]) white(-11.818,side*u,11.818,side*u);
    const [x,z]=courtPoint(0,6.396*side);
    p.box('posts',x,courtY+.542,z,.107,1.133,.107);
  }
  white(-6.336,0,6.336,0);
  const tape:Vec3[]=[],net:Vec3[]=[];
  for(let i=-10;i<=10;i++) {
    const [x,z]=courtPoint(0,.6396*i);
    const top:Vec3=[x,courtY+.914+.156*(i/10)**2,z];
    if(tape.length)p.beam('chalk',tape[tape.length-1],top,.052,4,.026);
    tape.push(top);
    net.push(p.point(x,courtY+.022,z));
  }
  ribbon(p.g,tape.map(v=>p.point(...v)),net,wire);
}

export const huabinEastBank: ShanghaiSite = {
  key:'huabinEastBank',ways:[],requires:[865171521,1303420396],
  build(_lots,material,font) {
    const p=new Plot(material,font,-4854,12137,'Chunshengang east of Longwu Road');
    p.surface('stone','concrete',0x8b8b80,.03,.87,.012);
    p.surface('cap','concrete',0xc3c0b3,.035,.8,.027);
    p.surface('grass','turf',0x76894e,0,.95,.007);
    p.surface('flags','pavers',0xbdb7aa,.039,.826,.023);
    p.surface('yard','concrete',0xaca696,.02,.933,.012);
    p.surface('bank','verge',0x928c74,.012,.942,.008);
    p.paint('steel',0x878f91,.43,.48,.031);
    p.paint('red',0xa7614b,.018,.9,.016);
    p.paint('court',0x437662,.018,.92,.014);
    for (const {finish,points,y} of eastBankGround) p.slab(finish,points,-.822,y);
    for (const tri of eastBankRamps) p.tri('flags',...tri);
    for (const tri of eastBankToe) p.tri('grass',...tri);
    banks(p);
    sluice(p);
    court(p);
    const {tree,plants}=streetTrees(p);
    for (const {point:[x,z],h,r} of eastBankTrees) {
      tree([x,-.655,z],h,r,5);
      plants.tuft(leaf.privet,x,-.658,z,1.98,.59+p.random()*.46);
    }
    for(const [a,b] of xitaiBeds) {
      const n=Math.round(length(a,b)/1.42);
      for(let i=0;i<n;i++) {
        const [x,z]=between(a,b,(i+.5)/n);
        plants.tuft(i%6===3 ? leaf.silver : leaf.privet,x,-.636,z,1.6+ p.random()*.33,.58+p.random()*.39,4);
      }
    }
    plants.flush();
    return p.finish();
  },
};
