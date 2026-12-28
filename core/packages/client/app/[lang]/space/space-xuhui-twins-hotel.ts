import { facade, type Facade } from './space-xuhui-elements';
import { ring, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading, mix } from './space-xuhui-survey';
import type { Node } from './space-xuhui-twins-layout';

const [cx,cz]=[-496.821,172.611];

// Sweep the seated lion in horizontal sections. Offsetting the centre of
// the chest over the forelegs keeps its weight between the four paws.
type Course=[h:number,forward:number,width:number,depth:number];
function cast(p:Plot,f:Facade,courses:Course[],u:number,n:number,flute=0) {
  p.patch('gilding',n,courses.length-1,(a,v)=>{
    const [y,z,w,d]=courses[Math.round(v*(courses.length-1))];
    const t=a*tau;
    const r=1+flute*(.69*Math.cos(9*t-y*.93)+.31*Math.sin(t*6+y*2));
    return f.at(u+w*r*Math.sin(t),y,z+d*r*Math.cos(t));
  });
}

function lion(p:Plot){
  const f=facade(p,cx,cz,-1.98);
  const lump=(k:string,u:number,h:number,v:number,w:number,dy:number,d:number,n=8)=>{
    const [x,,z]=f.at(u,h,v);
    p.oval(k,x,h,z,d,dy,w,n);
  };
  cast(p,f,[[.316,-1.423,1.127,1.226],[.749,-1.433,1.29,1.477],[1.232,-1.292,1.351,1.509],
    [1.718,-1.074,1.351,1.753],[2.089,-.732,1.264,1.897],[2.506,-.416,1.19,1.907],
    [3.106,.003,1.085,1.604],[3.479,.628,1.124,1.044],[4.167,.818,.78,.715]],0,20);
  for(const side of [-1,1]){
    cast(p,f,[[.366,-1.349,.441,.874],[.613,-1.497,.73,1.127],
      [1.054,-1.648,.799,1.254],[1.651,-1.588,.679,1.105],
      [1.963,-1.584,.49,.838],[2.222,-1.562,.149,.26]],side*.84,16);
    lump('gilding',side*1.169,.579,-.811,.436,.297,.919,10);
    const arm=side*.894;
    cast(p,f,[[.571,1.676,.34,.397],[.837,1.64,.394,.427],[1.203,1.521,.311,.378],
      [1.764,1.369,.353,.395],[2.434,1.247,.514,.591],[3.273,1.063,.635,.713],
      [3.754,.929,.469,.465]],arm,13,.043);
    lump('gilding',arm,.667,1.896,.582,.343,.678,10);
    for(let j=0;j<4;j++){
      lump('gilding',arm+side*(j-1.5)*.262,.586,2.34-.046*Math.abs(j-1.5),.154,.205,.251);
    }
  }
  // Spiralling ridges break the mane into separate polished lobes.
  cast(p,f,[[2.392,1.476,.27,.274],[2.764,1.363,.822,.767],[3.117,1.117,1.268,1.109],
    [3.612,.989,1.529,1.265],[4.027,.826,1.695,1.461],[4.638,.821,1.661,1.568],
    [5.239,.862,1.451,1.331],[5.697,.891,1.239,1.126],[6.074,.979,.863,.767],
    [6.227,1.143,.418,.418],[6.279,1.123,.035,.031]],0,54,.127);
  for(let j=0;j<13;j++){
    // Each lock follows a tapered helical path into the shoulder.
    const angle=tau*(j+.5)/13;
    const hand=j<6?1:-1;
    const tip=3.059+.248*Math.sin(3*angle+.223);
    p.patch('gilding',12,9,(u,v)=>{
      const w=.005+.995*Math.sin(Math.PI*v);
      const theta=angle+hand*(.203*(v-.5)+.15*Math.sin(tau*v-.872));
      const h=mix(tip,5.38,v);
      const a=theta+.248*Math.sin(tau*u)*Math.pow(w,.67);
      const r=1.058+.548*w+.165*Math.cos(tau*u)*w;
      return f.at(r*Math.sin(a),h,mix(1.212,.78,v)+r*Math.cos(a));
    });
  }
  lump('gilding',0,5.034,1.777,1.093,.995,.943,16);
  for(const s of [-1,1]){
    lump('gilding',s*.956,5.727,1.684,.333,.282,.271);
    lump('bronze',s*.973,5.697,1.824,.199,.164,.131);
    lump('gilding',s*.497,5.266,2.433,.476,.176,.236);
    lump('bronze',s*.428,5.137,2.554,.208,.082,.104);
    lump('waist',s*.396,5.147,2.614,.079,.053,.068);
    lump('gilding',s*.226,4.718,2.639,.424,.278,.407);
  }
  lump('bronze',0,4.951,2.894,.282,.147,.195);
  lump('gilding',0,4.486,2.543,.563,.227,.384);
  f.beam('bronze',[-.401,4.559,2.827],[.401,4.559,2.827],.059);
}

function fountain(p:Plot) {
  p.box('liner',cx,-.135,cz,12.96,.347,16.447);
  p.box('waist',cx,.042,cz,12.389,.081,15.903);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const x=cx+5.105*side,z=cz+(i-2)*2.944;
    const height=.372+.783*Math.cos(.643*(i-2));
    p.pole('steel',x,z,.078,.112,.213,8);
    p.pole('halo',x,z,.105,.141,.118,7);
    p.taper('rail',[x,.141,z],[x,height,z],.145,.053,6);
    p.band('halo',x,z,.228,.088,.044,.019,15);
    p.taper('blade',[x,.149,z],[x,height-.017,z],.053,.018,4);
  }
  p.slab('liner',ring(cx,cz,3.342,42),.046,.411);
  p.band('steel',cx,cz,3.374,.344,.114,.103,42);
  p.band('honey',cx,cz,3.354,.119,.105,.053,42);
  lion(p);
}

function portico(p:Plot,ring:Node[]){
  const a=ring[16].base,angle=heading(ring[18].base,ring[13].base);
  const f=facade(p,...a,angle);
  const front=8.279;
  // Keep the five original faces of the vestibule. Its front, centre
  // mullion and door leaves are fitted around the MGM arrival passage.
  const side=(u:number,v:number)=>f.at(u,-.28,v);
  const up=(u:number,v:number)=>f.at(u,7.98,v);
  const w2=8.3145;
  const b=side(-w2,-.059),c=side(w2,-.059),e=side(w2,8.059),g=side(-w2,8.059);
  const B=up(-w2,-.059),C=up(w2,-.059),E=up(w2,8.059),G=up(-w2,8.059);
  p.quad('bay',b,c,e,g); p.quad('bay',B,G,E,C);
  p.quad('bay',b,B,C,c); p.quad('bay',c,C,E,e); p.quad('bay',g,G,B,b);
  for(let i=-5;i<=5;i++){
    if(i)f.box('waist',1.637*i,3.877,8.139,.104,8.264,.168);
  }
  for(const side of [-1,1]){
    const u=side*4.202;
    f.box('bronze',u,3.785,8.522,1.158,8.217,1.107);
    f.box('gilding',u+side*.527,3.71,9.081,.06,7.921,.059);
    for(let i=0;i<4;i++){
      f.box('waist',side*8.367,3.861,1.76*i+1.629,.128,8.297,.102);
    }
    f.beam('bronze',[u,6.858,8.993],[u,4.993,13.59],.104,7);
    f.box('light',side*3.604,3.331,8.927,.039,7.009,.046);
    for(let i=0;i<3;i++){
      const x=side*(i+.5)*1.102;
      f.box('steel',x+side*.537,1.713,front+.099,.071,3.923,.062);
    }
  }
  f.box('bronze',0,7.283,8.569,9.562,1.236,1.214);
  f.label('honey','上海西岸美高梅酒店',0,7.288,9.262,5.624,.555,.083);
  const w=6.774,d=3.23;
  const q=(i:number,h:number,k=1)=>f.at(w*k*Math.sin(tau*i/48),h,11.96+d*k*Math.cos(tau*i/48));
  for(let i=0;i<48;i++){
    const j=i+1;
    p.quad('bronze',q(i,4.563),q(j,4.563),q(j,5.012),q(i,5.012));
    p.quad('gilding',q(i,4.937,1.004),q(j,4.937,1.004),q(j,5.02,1.004),q(i,5.02,1.004));
    p.quad('bronze',q(i,4.563),q(i,4.563,.799),q(j,4.563,.799),q(j,4.563));
    p.beam('honey',q(i,4.521,.792),q(j,4.521,.792),.072);
    p.tri('bronze',q(i,5.011),q(j,5.011),f.at(0,5.011,11.96));
    p.tri('light',q(j,4.561,.802),q(i,4.561,.802),f.at(0,4.561,11.96));
  }
  f.box('bronze',0,4.842,15.101,4.183,.748,.397);
  f.label('light','MGM',0,4.889,15.362,2.966,.592,.087);
  for(let i=-3;i<=3;i++) {
    f.beam('steel',[i*1.032,4.535,9.972],[i*1.032,4.535,13.98],.053);
  }
}

export function hotel(p:Plot,ring:Node[]){
  p.paint('gilding',0xe7a935,.728,.234,.162);
  p.paint('bronze',0x94603c,.54,.337,.153);
  portico(p,ring);
  fountain(p);
}
