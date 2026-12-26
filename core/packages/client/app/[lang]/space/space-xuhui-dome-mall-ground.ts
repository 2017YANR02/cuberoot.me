import type { Vec3 } from './space-state';
import type { Plan, Point } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import { facade, pathLight, utilityCover } from './space-xuhui-elements';
import { channel, handrail, loop, segment, walk } from './space-xuhui-dome-mall-common';
import { benchBed } from './space-xuhui-dome-mall-terrace';
import type { Plot } from './space-xuhui-plot';
import { between, heading, plaza } from './space-xuhui-survey';

const y=plaza-.007;
const east:Point=[168.184,434.08];
const roadside:Plan=[
  [62.004,300.77],[78.492,341.67],[83.638,355.6],[88.537,369.9],[92.699,384.41],
  [96.425,399.15],[99.359,413.69],[101.576,428.43],[102.789,438.314],
];

function cut(path:Plan,k:number,level:(q:Point)=>number):Point {
  let i=1;
  while(i<path.length-1&&level(path[i])<k)i++;
  const a=path[i-1],b=path[i];
  return between(a,b,(k-level(a))/(level(b)-level(a)));
}

function paving(p:Plot) {
  const west=[...roadside,east];
  const lane:Plan=[roadside[0],[east[0],roadside[0][1]],east];
  const course=([x,z]:Point)=>z+x*.125;
  const at=(a:Plan,k:number):Vec3=>{
    const [x,z]=cut(a,k,course);
    return [x,y,z];
  };
  // Match the granite inlays on the wide pedestrian street at u=168.
  const lines=new Set([...west,...lane].map(course));
  for(let i=311;i<455;i+=i<323?3:12){lines.add(i);lines.add(i+.443);}
  const sorted=[...lines].sort((a,b)=>a-b);
  for(let j=1;j<sorted.length;j++){
    const t=sorted[j-1],k=sorted[j],mid=(t+k)/2;
    const a=at(west,t),b=at(west,k),c=at(lane,k),d=at(lane,t);
    const material=mid>311&&(mid-311)%(mid<323?3:12)<.443?'stripe':'granite-pavers';
    if(j===1)p.tri(material,a,b,c);
    else if(j===sorted.length-1)p.tri(material,a,c,d);
    else p.quad(material,a,b,c,d);
  }
  for(let j=1;j<west.length;j++){
    const [x,z]=west[j-1],[u,v]=west[j];
    p.quad('precast',[x,y,z],[x,y-.81,z],[u,y-.81,v],[u,y,v]);
  }
}

function gardens(p:Plot,plants:Plants){
  const point=(z:number,w:number):Point=>[cut(roadside,z,a=>a[1])[0]+w,z];
  for(const [a,b,n] of [[307.661,344.81,6],[371.44,397.88,4],[400.35,430.131,5]]){
    const boundary:Plan=[point(a,2.018),point(a-.432,4.583),point(a+1.441,6.704),
      point((a+b)/2,6.943),point(b-1.952,6.513),point(b,4.211),point(b,2.039),point((a+b)/2,1.752)];
    p.slab('precast',boundary,y-.073,y+.157);
    p.slab('verge',boundary.map(q=>between(q,point((a+b)/2,4.34),.056)),y+.142,y+.183);
    p.line('zinc',loop(boundary),y+.174,.067,.052);
    for(let j=0;j<n;j++){
      const z=a+2.456+(b-a-4.829)*j/(n-1);
      const [x]=point(z,3.816);
      plants.tree((j+n)%3===0?'lime':'plane',x,y+.175,z,7.124+p.random()*1.757,2.043+p.random()*.898,true);
      p.pole('smoked',x+1.033,z,y+.142,y+.244,.329,10);
      p.pole('light-box',x+1.033,z,y+.239,y+.273,.261,10);
    }
    for(let j=0;j<Math.floor((b-a)*12.1);j++){
      const z=a+1.97+p.random()*(b-a-4.012);
      const [x]=point(z,2.477+p.random()*3.509);
      const tall=Math.sin(z*.584)>.53;
      const tile=tall?leaf.silver:j%5===2?leaf.spiraea:leaf.privet;
      plants.tuft(tile,x,y+.177,z,.803+p.random()*.435,tall?.69+p.random()*.359:.327+p.random()*.258,2);
    }
    pathLight(p,point(a+2.388,7.841)[0],y,a+2.388,4.748,1.024);
    const root=point(a+1.132,8.875);
    utilityCover(p,root[0],y,root[1],.237);
    const end=point(b-.683,8.875);
    p.stick('smoked',root,end,y+.018,.029,.093);
  }
  for(const [a,b,n] of [[88.056,355.23,6],[94.711,371.181,5]]){
    const end:Point=[a+7.576,b-2.551];
    const yaw=heading([a,b],end);
    for(let j=0;j<n;j++){
      const [x,z]=between([a,b],end,j/(n-1));
      p.box('steel',x,y+.301,z,.166,.631,.153,yaw);
      p.box('honey',x,y+.531,z,.176,.072,.165,yaw);
    }
  }
}

// Freestanding, folded directory plates stand clear of the stair and
// escalator landings. The concourse has identical markers on both levels.
function wayfinding(p:Plot){
  const marker=(x:number,z:number,angle:number,level:number,numeral:string)=>{
    const f=facade(p,x,z,angle);
    f.box('smoked',0,level+.053,0,.872,.108,.531);
    f.box('brass',0,level+.919,-.102,.791,1.812,.182);
    f.box('light-box',.026,level+.933,.012,.702,1.738,.068);
    f.label('smoked',numeral,.036,level+1.397,.079,.264,.435,.025);
    f.box('brass',.018,level+1.05,.061,.583,.033,.017);
    const a=level+.776;
    f.box('smoked',0,a-.147,.061,.042,.483,.026);
    for(const s of [-1,1])f.beam('smoked',[0,a+.082,.063],[s*.142,a-.069,.063],.043);
    f.box('champagne',0,level+.231,.059,.636,.098,.047);
    f.box('smoked',-.292,level+.981,-.148,.161,1.698,.168);
  };
  marker(143.277,302.609,2.875,y,'1');
  marker(93.643,363.166,1.663,y,'1');
  marker(166.924,357.059,-1.481,y,'1');
  marker(140.392,431.879,.087,y,'3');
  marker(156.911,366.057,-1.741,walk+.041,'3');
  const f=facade(p,89.316,356.161,1.89);
  f.pole('smoked',0,0,y-.104,y+3.268,.113,8);
  f.pole('zinc',0,0,y+.148,y+.229,.159,8);
  for(const side of [-1,1]){
    const h=y+2.491-.169*side;
    f.box(side===1?'steel':'smoked',side*.61,h,.024,1.216,.298,.131);
    f.label('light-box',side===1?'3':'1',side*.252,h,.099,.137,.189,.022);
    channel(p,f,'honey',side*.681,h,.094,.472,.026,.03);
    for(const s of [-1,1]){
      f.beam('light-box',[side*.979,h,.107],[side*.884,h+s*.072,.107],.033);
    }
  }
}

function skywalk(p:Plot) {
  const a:Point=[166.91,345.81],b:Point=[187.588,347.816];
  const f=segment(p,a,b),l=f.width;
  f.box('jade',0,walk-.39,0,l,.677,3.361);
  f.box('smoked',0,walk-.798,0,l,.164,3.081);
  f.box('granite-pavers',0,walk-.038,0,l,.076,3.431);
  for(const s of [-1,1]){
    handrail(p,[f.pt(-l/2,s*1.601),f.pt(l/2,s*1.601)],walk,1.197);
    f.box('sconce',0,walk-.667,s*1.666,l-.151,.036,.055);
    f.box('smoked',0,walk-.875,s*1.127,l,.11,.178);
  }
  for(let j=-4;j<=4;j++)f.box('zinc',j*2.224,walk-.859,0,.083,.132,2.961);
}

export function mallGround(p:Plot,plants:Plants){
  p.surface('stripe','pavers',0x757779,.128,.647,.012);
  p.surface('jade','gate',0x476964,.113,.355,.057);
  paving(p);
  gardens(p,plants);
  skywalk(p);
  wayfinding(p);
  // Low planting on the outside of the southern stair and beneath the
  // pergola. Keep the chamfer and the through route along 3 unobstructed.
  benchBed(p,plants,125.645,432.421,.086,7.441,y);
  benchBed(p,plants,134.591,432.943,.086,6.447,y);
  benchBed(p,plants,160.866,373.593,-.257,4.062,y);
  const f=facade(p,134.823,432.908,.086);
  for(let j=0;j<5;j++){
    const [x,,z]=f.at(-2.394+1.188*j,0,0);
    plants.tuft(leaf.silver,x,y+.453,z,.942,.745+p.random()*.182,3);
  }
}
