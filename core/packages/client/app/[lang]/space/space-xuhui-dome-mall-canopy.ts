import type { Plan } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import { facade } from './space-xuhui-elements';
import { arc } from './space-xuhui-kit';
import { loop, plantRoom, segment } from './space-xuhui-dome-mall-common';
import { cap, corner, face, main } from './space-xuhui-dome-mall-one';
import type { Plot } from './space-xuhui-plot';
import { between, mix, right } from './space-xuhui-survey';

// The south roof carries a broad dark collector bank. Tilt the panels
// themselves, not the supporting grille, and keep the air gap visible.
function collectors(p:Plot) {
  const f=facade(p,...corner,face);
  p.paint('pv-blue',0x28394c,.448,.28,.014);
  const west=-41.553,w=2.11,rows=5,cols=18;
  const a=35.334,d=2.133;
  const h=cap+.928;
  const width=cols*w;
  f.box('smoked',west+width*.5,cap+.294,a+rows*d*.5,width+.377,.311,rows*d+.34);
  for(let j=0;j<rows;j++){
    const z=a+d*j;
    f.box('steel',west+width/2,h-.273,z+.908,width+.117,.456,.193);
    for(let i=0;i<cols;i++){
      const x=west+w*i;
      const at=(u:number,v:number,dy:number)=>f.at(x+w*u,h+(1-v)*.177+dy,z+d*v);
      p.quad((i+j*3)%7<3?'smoked':'pv-blue',at(0,0,0),at(0,1,0),at(1,1,0),at(1,0,0));
      f.beam('steel',[x,h+.193,z],[x,h+.017,z+d],.042);
      if(i===cols-1)f.beam('steel',[x+w,h+.193,z],[x+w,h+.017,z+d],.054);
    }
    f.box('zinc',west+width/2,h+.124,z,width+.069,.158,.05);
    f.box('steel',west+width/2,h-.042,z+d,width,.118,.042);
    for(let i=1;i<5;i++){
      const v=i/5;
      f.box('steel',west+width/2,h+(1-v)*.177+.006,z+d*v,width,.013,.014);
    }
  }
  for(const side of [-1,1]){
    const u=west+width/2+side*(width*.5+.179);
    f.box('pearl',u,h-.269,a+rows*d*.5,.116,.627,rows*d+.331);
  }
}

function service(p:Plot) {
  const path:Plan=[
    [-38.491,32.981],[-42.717,18.175],[-40.112,10.421],[-21.471,10.128],
    ...arc(-21.471,18.216,8.088,-right,.198,7).slice(1),[-18.497,33.108],
  ].map(([u,v])=>main(u,v));
  const f=facade(p,...corner,face);
  const top=cap+.521;
  p.slab('pearl',path,cap+.082,top);
  p.line('zinc',loop(path),top+.117,.169,.273);
  p.slab('precast',path.map(q=>between(q,main(-28.589,21.415),.061)),top-.042,top+.083);
  for(let i=0;i<10;i++){
    const x=-37.822+i*2.06;
    f.box('smoked',x,top+.094,22.555,.036,.024,19.752);
  }
  const room=(u:number,v:number,a:number,n:number)=>{
    const [x,z]=main(u,v);
    plantRoom(p,x,top+.103,z,face+a,n);
  };
  room(-31.871,14.264,0,5);
  room(-35.47,29.749,0,2);
  room(-24.718,29.749,0,3);
  room(-18.008,20.613,right,3);
  f.box('pearl',-30.824,top+.834,21.929,12.764,1.468,7.728);
  f.box('zinc',-30.824,top+1.619,21.929,12.841,.142,7.909);
  for(let i=0;i<18;i++)f.box('steel',-36.898+i*.711,top+1.728,21.932,.039,.084,7.909);
  for(const s of [-1,1]){
    const v=21.929+s*3.938;
    f.box('smoked',-30.824,top+.786,v,12.482,1.062,.091);
    for(let i=-2;i<=2;i++)f.box('steel',-30.824,top+.786+i*.221,v+s*.087,12.51,.089,.139);
  }
  f.box('zinc',-22.113,top+.422,22.518,4.919,.662,1.117);
  for(const u of [-34.381,-28.892])f.box('zinc',u,top+.493,16.577,1.169,.818,2.879);
}

export function oneRoof(p:Plot,plants:Plants){
  const radial:Plan=[
    [-42.312,46.581],[-.768,46.451],[-.693,1.708],[-32.068,2.456],[-42.413,9.397],
    [-48.436,14.747],[-50.983,19.879],[-49.001,34.643],
  ];
  const outline=radial.map(([x,z])=>main(x,z));
  p.slab('verge',outline,cap-.046,cap+.112);
  p.line('pearl',loop(outline),cap+.231,.279,.476);
  p.line('silver',loop(outline),cap+.494,.32,.047);
  const v=main(-24.561,22.53);
  const inset=(s:number):Plan=>outline.map(a=>between(a,v,s));
  p.line('granite-pavers',loop(inset(.114)),cap+.127,1.014,.057);
  p.line('smoked',loop(inset(.071)),cap+.144,.128,.093);
  for(let i=1;i<6;i++){
    const way=inset(.196);
    const f=segment(p,way[i],way[i+1]);
    const n=Math.ceil(f.width/.42);
    for(let j=0;j<n;j++){
      const [x,z]=f.pt(mix(-f.width/2,f.width/2,j/n),.158*p.random());
      plants.tuft(j%8===0?leaf.silver:leaf.privet,x,cap+.117,z,.947,.506+.283*p.random(),3);
    }
  }
  service(p);
  collectors(p);
}
