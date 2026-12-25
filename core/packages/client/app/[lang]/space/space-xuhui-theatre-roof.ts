import type { Plan } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { facade } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import { cubic, plaza } from './space-xuhui-survey';
import { type Side, cladding, perimeter, ribbon, rotation, stagePoint } from './space-xuhui-theatre-shell';

function name(p:Plot,s:Side,origin:number,compact:boolean){
  const advance=(compact?1.731:2.168)*s.count/s.length;
  const width=compact?1.361:1.702;
  const level=plaza+(compact?21.526:22.031);
  [...'西岸大剧院'].forEach((c,i)=>{
    const u=origin+i*advance,[x,z]=s.point(u,.241);
    p.text('gold-title',c,x,level,z,width*1.08,width,s.angle(u),.111);
  });
  if(!compact)return;
  const u=origin+advance*2;
  const [x,z]=s.point(u,.293);
  p.text('gold-title','WEST BUND THEATRE',x,level-1.129,z,7.831,.377,s.angle(u),.063);
  // Slim return rails sit behind the letter faces.
  for(const y of [21.083,21.809])ribbon(p,s,'zinc',origin-.337,origin+advance*4+.343,y,y+.029,.218);
}

function clerestory(p:Plot){
  const {box,beam}=facade(p,...stagePoint(0,-20.45),rotation);
  const roof=plaza+27.426;
  box('liner',0,roof+.203,0,34.556,.406,18.508);
  box('steel',0,roof+.43,0,34.686,.112,18.566);
  // Diagonal roof ridges flank a narrow raised light well. Each glazed
  // cassette has its own low and high edge, not a texture on a flat panel.
  for(const z of [-3.118,3.118]){
    for(let i=-10;i<10;i++){
      const x=i*1.68;
      const a=offset(...stagePoint(0,-20.45),rotation,x+.018,z+.049);
      const b=offset(...stagePoint(0,-20.45),rotation,x+1.64,z+.049);
      const c=offset(...stagePoint(0,-20.45),rotation,x+1.64,z+5.901);
      const d=offset(...stagePoint(0,-20.45),rotation,x+.018,z+5.901);
      p.quad('azure',[a[0],roof+1.106,a[1]],[d[0],roof+.58,d[1]],
        [c[0],roof+.58,c[1]],[b[0],roof+1.106,b[1]]);
      beam('steel',[x,roof+1.135,z],[x,roof+.596,z+5.949],.058);
      if(i%4===0)box('graphite',x,roof+.69,z,.099,.539,.093);
    }
    for(let j=0;j<6;j++)box('steel',0,roof+1.12-j*.105,z+j*1.182,33.605,.052,.045);
    for(const x of [-16.8,16.8])beam('steel',[x,roof+1.103,z],[x,roof+.587,z+5.891],.124,4,.201);
    box('graphite',0,roof+.789,z,33.64,.608,.085);
  }
  box('ink',0,roof+1.127,-6.147,33.68,1.37,5.39);
  box('gfrc',0,roof+1.862,-6.146,33.82,.194,5.611);
  for(let j=0;j<6;j++)box('slate',0,roof+.64+j*.177,-8.885,33.571,.075,.112);
  for(let i=-5;i<=5;i++)box('steel',i*2.943,roof+1.978,-6.144,.063,.041,5.62);
  // Low plinths stand clear of the planted deck and conceal rooftop plant.
  for(const side of [-1,1]){
    const x=side*20.2;
    box('liner',x,roof+.241,-6.61,1.631,.501,6.203);
    box('zinc',x,roof+.519,-6.612,1.69,.111,6.295);
    for(let j=-8;j<=8;j++)box('liner',x,roof+.577,-6.608+j*.312,1.44,.033,.113);
  }
}

function terrace(p:Plot) {
  const path:Plan=[
    ...cubic([-30.2,27.2],[-28.1,25.9],[-25.65,27.1],[-20.9,27.7],9),
    ...cubic([-18.5,28.2],[.3,32.1],[22.1,31.8],[28.3,24.8],26),
  ].map(([x,z])=>stagePoint(x,z));
  const h=plaza+22.795;
  p.strip('plank',path,h+.12,2.681);
  p.line('zinc',path,h+.183,.103);
  for(const d of [-1.65,1.65]){
    const edge=path.map(([x,z],i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      return offset(x,z,Math.atan2(b[1]-a[1],b[0]-a[0]),0,d);
    });
    p.strip('ink',edge,h+.112,.197);
    p.line('zinc',edge,h+.138,.061);
  }
  for(let i=-4;i<=4;i++){
    const [x,z]=stagePoint(i*4.97,35.7-.0042*(i*4.97)**2);
    p.bench(x,h+.01,z,rotation-.041*i,2.716);
  }
}

export function roof(p:Plot,main:Side[]){
  const contour=(sides:Side[],d:number)=>sides.flatMap(s=>Array.from({length:s.count},(_,i)=>s.point(i,d)));
  const tower=perimeter(true);
  p.slab('tile',contour(main,-.121),plaza+22.471,plaza+22.795);
  p.slab('tile',contour(tower,-.067),plaza+27.17,plaza+27.426);
  for(const s of tower){
    // Low recessed skirt joins the concrete box to the roof. The front
    // opens to an additional outdoor gallery above the foyer.
    ribbon(p,s,'liner',0,s.count,22.67,23.392,-.149);
    ribbon(p,s,'zinc',0,s.count,23.346,23.346,-.239,.016);
    cladding(p,s,true);
  }
  clerestory(p);
  terrace(p);
  name(p,main[2],3.85,true);
  name(p,main[5],1.9,false);
}

