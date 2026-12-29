import { CatmullRomCurve3, Mesh, Vector3 } from 'three';
import { block, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// ECADI's oblique of the Juss sandstone garden, the twin entrance islands
// and the planted walk beside Tongyao Road. All dimensions in metres in
// the same rotated frame as the G09 grandstand. Keep the original track.
// https://www.thepaper.cn/newsDetail_forward_27463710
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107158/219523
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107159/219524
const way=1341490851;
const curve=(points:Plan,steps:number,closed=false):Plan=>{
  const line=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),closed);
  return Array.from({length:steps+(closed?0:1)},(_,i)=>{
    const p=line.getPoint(i/steps);
    return [p.x,p.z];
  });
};

export const bankAJ09:ShanghaiSite={
  key:'bankAJ09',ways:[],requires:[way],
  build(lots,material) {
    const {g,finish,group,outline}=block('Juss entrance gardens',[-2696,8553],lots,material);
    const stone=new Members(g,exteriorFinish(finish('Sandstone walks',0xb8b3a5,.025,.86,.071),'court'));
    const terra=new Members(g,exteriorFinish(finish('Folded terracotta',0xbd7055,.021,.8,.098),'cladding'));
    const pale=new Members(g,exteriorFinish(finish('Light granite margins',0xdccbb5,.015,.84,.083),'ashlar'));
    const dark=new Members(g,finish('Shaded bronze and trunks',0x43423b,.147,.76,.036));
    const lens=new Members(g,finish('Low garden lamps',0xffd19b,.06,.49,1.92));
    const grass=new Members(g,bedding(finish('Grass slopes',0x759343,.01,.95,.044)));
    const pine=new Members(g,bedding(finish('Shaded hedges',0x294e32,.008,.94,.034)));
    const leaf=new Members(g,bedding(finish('Broadleaf crowns',0x547a3b,.01,.94,.042)));
    const sprays=new Members(g,plantMaterial(finish('Leaf sprays',0xcbdcab,.01,.86,.016)));
    const pad=(m:Members,points:Plan,top:number,base=-.36)=>g.extrude({points},base,top-base,m.material);
    // Horizontal ribbons retain the bends of the teardrop gardens and
    // the double return of the long red wall. Every strip shares mitres.
    function ribbon(path:Plan,width:number,h:number,m:Members,rise=0,closed=false) {
      const rails=path.map(([x,z],i)=>{
        const p=path[i-1]??(closed?path[path.length-1]:path[0]);
        const q=path[i+1]??(closed?path[0]:path[path.length-1]);
        const scale=width*.5/Math.hypot(q[0]-p[0],q[1]-p[1]);
        return (s:number,dy=0):Vec3=>[x+s*scale*(q[1]-p[1]),h+dy,z-s*scale*(q[0]-p[0])];
      });
      for(let i=0;i<path.length-(closed?0:1);i++) {
        const a=rails[i],b=rails[(i+1)%path.length];
        m.quad(a(-1),b(-1),b(1),a(1));
        if(rise){
          m.quad(a(-1,-rise),b(-1,-rise),b(-1),a(-1));
          m.quad(a(1),b(1),b(1,-rise),a(1,-rise));
        }
      }
    }
    // Plaza boundary lies inside Jiming Road (-134), Tongyao Road (+131)
    // and the northern pedestrian link. Ground around the stadium is open.
    pad(stone,[[-120,-91],[-70,-91],[-32,-74],[106,-65],[113,-52],[112,81],
      [94,99],[-106,101],[-122,67]],-.16);
    const north=curve([[-121,-88],[-85,-92],[-50,-77],[-3,-71],[53,-66],
      [100,-60],[109,-58],[99,-56],[20,-59],[-40,-61],[-91,-61]],32,true);
    pad(dark,north,-.048);
    const garden=(p:Plan,n:number,h=.025)=>{
      const rim=curve(p,n,true);
      pad(grass,rim,h);
      ribbon(rim,.38,h+.075,pale,.25,true);
    };
    // Two rounded triangular entries are separated by the arrival drive.
    const drive=curve([[-121,-99],[-117,-124],[-91,-135],[-67,-120],[-58,-93],
      [-64,-65],[-85,-43],[-98,-12],[-104,42],[-111,37],[-113,-27],[-115,-68]],40,true);
    pad(stone,drive,-.032);
    ribbon([[-122,-99],[-71,-99],[-59,-92]],6.4,.014,dark);
    for(const s of [-1,1]) {
      const loop:Plan=[[-108,-99+s*6],[-101,-99+s*17],[-91,-99+s*22],[-80,-99+s*18],
        [-73,-99+s*7],[-89,-99+s*5]];
      const border=curve(loop,26,true);
      pad(pale,border,.078);
      const inner:Plan=loop.map(([x,z])=>[-91+(x+91)*.71,-99+s*12+(z+99-s*12)*.69]);
      const bed=curve(inner,26,true);
      pad(pine,bed,.25);
      ribbon(bed,.91,.91,pale,.89,true);
      ribbon(bed,.43,.945,stone,0,true);
      ribbon(curve([[-121,-99+s*6],[-110,-99+s*22],[-94,-99+s*29],
        [-76,-99+s*24],[-65,-99+s*9]],16),3.18,.046,pale);
    }
    garden([[-121,-79],[-116,-73],[-103,-26],[-108,15],[-109,61],[-118,77],[-122,63]],28);
    garden([[-83,88],[-58,81],[3,83],[47,79],[90,85],[99,97],[77,104],[-38,105],[-82,102]],36);
    const west=curve([[-123,-61],[-103,-51],[-90,-29],[-91,6],[-92,54],[-91,76],[-100,89],[-110,100]],32);
    ribbon(west,7.35,.059,pale);
    ribbon(curve([[-121,92],[-106,90],[-91,78],[-85,74],[-63,72],[-36,78],[12,77],
      [39,71],[57,65],[71,69],[98,80],[112,79]],46),4.27,.084,pale);
    garden([[-118,96],[-108,84],[-99,88],[-98,99],[-108,108],[-118,106]],18);
    // Gallery approach follows the open space between the projecting
    // terrace and the service court. The sloping parapet returns north.
    const walk=curve([[-72,72],[-50,71],[-24,72],[7,70],[33,63],[51,51],
      [61,27],[65,9],[74,1],[95,-4],[110,-5]],44);
    ribbon(walk,10.6,.018,pale);
    const wall=curve([[-69,75],[-50,76],[-16,78],[13,75],[40,67],[57,51],
      [64,33],[70,12],[78,4],[99,1]],40);
    ribbon(wall,1.04,1.23,terra,1.48);
    ribbon(wall,.92,1.29,pale,.06);
    ribbon(curve([[42,44],[51,29],[55,15],[57,6],[66,-2],[87,-7],[106,-8]],26),2.12,.18,terra,.33);
    const island=curve([[44,39],[50,23],[55,6],[61,-1],[65,2],[61,12],[56,28],[51,37]],22,true);
    pad(pine,island,.24);
    ribbon(island,.4,.32,terra,.45,true);
    // Light-coloured narrow yard visible immediately east of the ring.
    const court=curve([[81,6],[99,5],[105,9],[104,59],[98,68],[81,65],[75,57],[75,15]],30,true);
    pad(pale,court,.03);
    ribbon(court,.57,.26,stone,.38,true);
    garden([[67,32],[71,20],[72,41],[76,57],[87,70],[72,69],[63,57]],22);
    ribbon(curve([[108,-55],[111,-33],[112,-7],[112,45],[111,79]],18),4,.043,stone);
    // Keep the existing three gallery steps clear. Low timber seats
    // and shielded posts mark the two branches of the pedestrian loop.
    for(const [x,z] of [[-65,81],[-43,81],[-10,81],[18,79],[89,83],[-115,46],[-110,-20]]) {
      for(const sign of [-1,1]) g.box([.22,.53,.65],[x+sign*1.32,.29,z],dark.material);
      for(const d of [-.26,0,.26]) g.box([3.7,.12,.215],[x,.6,z+d],terra.material);
    }
    for(const [x,z] of [[-116,-92],[-118,-108],[-68,-91],[-82,-57],[-93,-32],[-96,-8],[-96,17],
      [-96,44],[-94,68],[-74,79],[-47,78],[-23,81],[3,79],[31,75],[58,70],[81,79],[105,73],
      [108,49],[108,21],[108,-4],[56,27],[51,47],[71,-5]]) {
      dark.strut([x,-.22,z],[x,3.81,z],.11,6);
      dark.strut([x,-.18,z],[x,.47,z],.24,4);
      lens.strut([x,3.79,z],[x,4.24,z],.315,5);
      g.box([.43,.098,.43],[x,4.28,z],dark.material);
    }
    let seed=1341490851;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const offset=([x,y,z]:Vec3,a:number,r:number,h:number):Vec3=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
    function tree(x:number,z:number,h:number,r:number) {
      const phase=rand()*6.28, fork=offset([x,0,z],phase,.19,h*.37);
      dark.strut([x,-.29,z],fork,.038*h,5);
      for(let k=0;k<3;k++) {
        const a=phase+k*2.37, d=k===0?.72:.55;
        const head=offset(fork,a,(k===0?.15:.53)*r,h*(k===0?.33:.155+.07*rand()));
        const base=offset(head,a,-.09*r,-h*d*.335), top=offset(head,a+.7,.124*r,h*d*.41);
        dark.strut(fork,head,.022*h,3);
        const ring:Vec3[]=[];
        for(let j=0;j<6;j++) ring.push(offset(head,a+j*Math.PI/3,r*d*(.84+.3*rand()),h*(rand()-.5)*.18));
        const hue=k===1?pine:rand()<.24?grass:leaf;
        for(let j=0;j<6;j++) {
          const next=(j+1)%6;
          pine.triangle(base,ring[j],ring[next]);
          hue.triangle(top,ring[next],ring[j]);
          if(j%2===0) continue;
          const side=a+j*Math.PI/3;
          const tip=offset(ring[j],side,.37*r,.19*h);
          const root=offset(ring[j],side,-.35*r,-.06*h);
          const p=(v:Vec3,s:number)=>offset(v,side+Math.PI/2,s*.28*r,0);
          sprays.quad(p(root,-1),p(tip,-1),p(tip,1),p(root,1),.002,.995,.445,.005);
        }
      }
      const center:Vec3=[x,.09,z];
      for(let j=0;j<6;j++) pine.triangle(center,offset(center,phase+(j+1)*Math.PI/3,r*.75,-.086),
        offset(center,phase+j*Math.PI/3,r*.75,-.086));
    }
    for(const [x,z] of [[-120,-61],[-117,-52],[-121,-36],[-116,-23],[-122,-13],[-116,3],[-122,12],
      [-115,24],[-122,32],[-120,50],[-116,63],[-119,70],[-106,95],[-112,101],[-91,-110],[-86,-87],
      [-100,-87],[-97,-115],[-76,92],[-64,95],[-54,90],[-47,99],[-35,92],[-22,98],[-16,90],[-4,97],
      [5,91],[16,97],[26,87],[35,92],[46,85],[54,96],[68,94],[77,100],[90,94],
      [68,40],[71,51],[74,61],[80,69],[63,60],[50,31],[54,20],[58,10],[62,3]]) {
      const h=6.1+rand()*4.1;
      tree(x,z,h,h*(.399+.145*rand()));
    }
    for(const m of [stone,terra,pale,dark,lens,grass,pine,leaf,sprays]) m.flush();
    const result=group(), [,a,,b]=outline(way);
    const angle=Math.atan2(a[1]-b[1],b[0]-a[0]);
    for(const mesh of result.children) if(mesh instanceof Mesh) mesh.geometry.rotateY(angle);
    return result;
  },
};
