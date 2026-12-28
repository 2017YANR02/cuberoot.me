import { between, counterclockwise, front, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { at, floor, park, run, second, steps, third, turn, type Podium } from './space-shanghai-raffles-podium-kit';

// The three spokes join the courts around a diagonal retail island.
// Shop partitions follow these axes, not the edges of either office tower.
const units: Plan[]=[
  [[-58,-52],[-36,-43],[-9.75,-43],[-9.75,-34],[-16.7,-29.7],[-28,-29.7],[-48.1,-34.5],[-58,-39]],
  [[2.98,-47],[31.08,-48],[31.08,-27.6],[20.11,-27.6],[7.6,-28.5],[2.98,-31.02]],
  [[35.1,-48.2],[56.1,-50.7],[67.9,-50.7],[65.03,-45.1],[51.9,-35.16],[47.38,-28.02],[35.1,-28.02]],
  [[-56.64,-22.4],[-36.6,-18.27],[-29.89,-16.51],[-24.46,-11.51],[-21.49,-3.1],[-9.37,6.56],
    [-8.77,15.93],[-23.75,8.04],[-28.2,10.27],[-51,-7.81],[-48.67,-12.26]],
  [[10.75,1.43],[17.15,-7.31],[23.07,-10.23],[42.23,5.11],[41.84,10.11],[29.3,24.31],[10.63,12.13]],
  [[10.11,18.37],[13.4,18.6],[24.75,28.69],[22.8,33.695],[11.83,36.117],[9.88,34.202]],
  [[-29.1,71],[-13.24,65.04],[7.176,59.355],[21.746,55.199],[30.64,59.273],[31.1,78.18],[-29.16,77.292]],
  [[78.1,-12.17],[87.614,-29.501],[102.821,-33.65],[93.55,-21.76],[78.227,-5.857]],
  [[65.07,-55.37],[64.09,-69.9],[82.31,-75.227],[98.41,-60.812],[83.554,-51.214]],
  [[-95.28,-37.83],[-92.213,-40.72],[-82.463,-33.141],[-78.235,-24.425],[-85.083,-19.782],[-95.677,-29.34]],
  [[28.16,-14.5],[46.9,-18.875],[55.31,-19.164],[48.49,-.263],[43.539,-2.283]],
];

// Paired curved returns at the ends of the islands carry the shop fascias
// around a corner without introducing a freestanding screen in the aisle.
function tenant(k:Podium,points:Plan,seed:number,start=0) {
  const {m,box,face,mesh}=k;
  const plan=counterclockwise(points);
  const n=plan.length;
  const inset=(index:number,sign:number)=>{
    const a=plan[index],b=plan[(index+n+sign)%n];
    return between(a,b,Math.min(.197,1.214/length(a,b)));
  };
  const frontages:Plan=[];
  for(let i=0;i<n;i++) {
    const a=inset(i,-1), b=inset(i,1);
    frontages.push(a,between(between(a,b,.5),plan[i],.5),b);
  }
  for(let i=0;i<frontages.length;i++){
    const a=frontages[i],b=frontages[(i+1)%frontages.length], f=front(a,b),w=length(a,b);
    const left=-w/2,right=w/2;
    const style=(Math.floor(i/3)+seed)%5;
    const piers=Math.max(1,Math.round(w/2.22));
    for(let j=start;j<3;j++) {
      const y=steps[j],h=steps[j+1]-.762,top=y+(j===1?4.169:5.298);
      const light=style===3?m.honey:m.opal;
      const surf=[m.travertine,m.ivory,m.graphite,m.limestone,m.bronze][(style+j)%5];
      const window=[m.vitrine,m.charcoal,m.glass,m.dining,m.charcoal][(style+2*j)%5];
      if(window===m.dining)face(f,left,right,y,top,0,window,piers*1.49,5.136,seed*7.45);
      else face(f,left,right,y,top,0,window,piers,1,seed);
      face(f,left,right,top,h,0,surf);
      face(f,left+.009,right-.009,top-.119,top-.046,.038,light);
      if(w<2.61)continue;
      face(f,left+.021,left+.182,y,top,.067,m.steel);
      for(let l=0;l<piers;l++){
        const u=w*((l+.5)/piers-.5);
        const x0=u-.146,x1=u+.146,d=.892+(l%2)*.209,z=h-.053;
        mesh(m.opal).quad(f(x0,z,d),f(x1,z,d),f(x1,z,d+.263),f(x0,z,d+.263));
      }
      if(w<5.86)continue;
      const width=Math.min(3.13,w*.288),u=(i%2?1:-1)*w*.219;
      const shelf=(seed+i)%3;
      if((j+style)%3===1){
        const index=((seed+i+j)%3)*2;
        face(f,u-width/2,u+width/2,y+.371,y+3.613,.092,m.poster,1,1,index);
        box(f,u,y+.248,.125,width+.108,.302,.261,m.bronze);
      } else {
        const count=Math.min(3,Math.ceil(w/6));
        for(let t=0;t<count;t++){
          const p=(t-(count-1)/2)*w/count;
          face(f,p-.582,p+.591,y+.36,y+3.587,.103,j===1?m.ivory:m.timber);
          face(f,p-.428,p+.428,y+.422,y+3.551,.128,shelf===0?m.limestone:m.graphite);
          face(f,p-.39,p+.39,y+.582,y+3.325,.144,window);
        }
      }
      if(j===0&&w>9.117){
        // Stone portal and backlit reveal, with a set-back display case.
        const cx=-u;
        box(f,cx,top-.167,.143,3.494,.263,.455,surf);
        for(const side of [-1,1])box(f,cx+side*1.637,(y+top)/2,.093,.182,top-y,.325,m.bronze);
        face(f,cx-1.538,cx+1.538,y+.12,top-.297,.049,m.glass,2,1);
        face(f,cx-1.49,cx+1.49,y+.253,top-.419,.391,m.guard);
        box(f,cx,y+.393,.203,2.963,.496,.526,m.paving);
        for(let l=-1;l<2;l++){
          const q=l*.819+cx;
          face(f,q-.277,q+.277,y+.691,y+1.635+(l+1)*.22,.317,[m.honey,m.ivory,m.bronze][l+1]);
        }
      }
    }
  }
}

function lighting(k:Podium) {
  const {m,mesh,box}=k;
  const runs:[Point,Point][]=[
    [[-61.233,-30.6],[-20.7,-21.74]],[[9.171,-20.298],[54.002,-24.07]],
    [[54.754,-16.66],[13.235,-10.494]],[[7.132,4.158],[7.132,35.667]],
    [[-5.502,5.262],[-5.502,35.59]],[[57.7,-12.3],[46,14.85]],
    [[36,30.178],[12,43.145]],[[-18.983,56.99],[-29.909,64.038]],
  ];
  for(const [a,b] of runs) {
    const f=front(a,b),w=length(a,b),count=Math.floor(w/2.54);
    for(const h of [second,third,park]) {
      const y=h-.795;
      for(let i=0;i<count;i++) {
        const x=w*((i+.5)/count-.5);
        for(const d of [-.368,.368]) {
          mesh(m.opal).quad(f(x-.114,y,d-.116),f(x+.114,y,d-.116),f(x+.114,y,d+.116),f(x-.114,y,d+.116));
        }
      }
    }
    for(const d of [-.899,.899])box(f,0,second-.811,d,w,.075,.077,m.opal);
  }
}

function column(k:Podium,x:number,z:number) {
  k.drum([x,(park+floor)/2,z],.601,park-floor,k.m.ivory,12);
  for(const y of [floor,second,third]) {
    k.drum([x,y+.136,z],.625,.279,k.m.steel,12);
  }
}

// The plaza map uses a triangle of named circles with a separate, short
// branch to the metro. Here it is printed on a floor-mounted directory.
function directory(k:Podium,f:Face) {
  const {m,text,box,mesh}=k;
  box(f,0,.304,0,1.322,.197,.555,m.pavingDark);
  box(f,0,1.363,0,1.139,2.107,.193,m.bronze);
  box(f,0,1.423,.1,1.056,1.852,.038,m.ivory);
  text(f,'L1',-.278,2.133,.13,.242,.143,m.graphite);
  const a=f(-.216,1.751,.129),b=f(.304,1.848,.129),d=f(-.244,1.16,.129);
  mesh(m.pavingDark).chain([a,b,d],.049,4,true,.013);
  for(const [x,y,paint] of [[-.216,1.751,m.honey],[.304,1.848,m.bronze],[-.244,1.16,m.graphite]] as const){
    const segment=(i:number,r:number)=>f(x+Math.cos(i*Math.PI/6)*r,y+Math.sin(i*Math.PI/6)*r,.149);
    for(let i=0;i<12;i++)mesh(paint).quad(segment(i,.112),segment(i+1,.112),segment(i+1,.051),segment(i,.051));
  }
  for(let i=0;i<4;i++)faceRule(.814-.065*i,i%2?.248:.397);
  function faceRule(y:number,w:number) {
    k.face(f,-.359,-.359+w,y,y+.024,.139,m.graphite);
  }
}

// Face the two office cores from within the mall. The return panels stop
// short of the party walls and do not open through the existing towers.
function coreGallery(k:Podium,f:Face,w:number) {
  const {m,box,face}=k;
  for(const [j,y] of steps.slice(0,3).entries()) {
    const head=y+(j===1?4.071:5.219);
    const n=Math.floor(w/4.423),bay=(w-2.651)/n;
    const a=(w-2.651)/2;
    box(f,0,head+.152,.36,2*a,.334,.273,m.bronze);
    face(f,-a,a,head-.059,head+.016,.471,m.honey);
    for(let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*bay,l=x-bay*.5;
      const abstract=(i+j)%3===1;
      face(f,l,l+bay,y+.032,head,.288,m.charcoal,2,1,i*3);
      k.fin(f,l,y+.032,head,.266,.189,.12,m.steel);
      if(abstract){
        face(f,x-1.146,x+1.146,y+.741,y+3.713,.326,m.poster,1,1,2*((i+j)%3));
        face(f,x-1.18,x+1.18,y+.664,y+.717,.355,m.honey);
      } else {
        const w=bay*.341;
        for(const s of [-1,1]) {
          const u=x+s*w*.512;
          face(f,u-w*.476,u+w*.476,y+.079,y+3.153,.337,j===1?m.glass:m.vitrine);
          face(f,u-w*.476,u+w*.476,y+3.176,head-.121,.334,m.vitrine);
        }
      }
    }
    k.fin(f,a,y+.032,head,.266,.189,.12,m.steel);
  }
}

export function galleries(k:Podium) {
  units.forEach((p,i)=>tenant(k,p,i));
  // Enclose the deep shops above the ground floor restaurants separately.
  tenant(k,[[38.54,57.52],[44.65,53.68],[54.91,62.39],[56.14,72.1],[50.81,78.23],[37.85,78.215]],8,1);
  tenant(k,[[-54.9,64.82],[-31.26,51.507],[-25.351,54.442],[-50.31,73.137]],9,1);
  for(const [x,z] of [[-59.1,-30.942],[-30.139,-24.1],[8.519,-24.735],[20.623,-15.472],
    [49.484,-23.376],[83.046,-43.06],[66.626,-10.45],[32.232,35.405],[9.415,52.46],
    [-17.848,35.206],[-16.33,3.25],[-18.02,61.438],[-39.336,-19.58]]) column(k,x,z);
  for(const [a,b] of [[k.w[1],k.w[2]],[k.e[0],k.e[9]],[k.e[1],k.e[0]]]) {
    coreGallery(k,run(a,b),length(a,b));
  }
  lighting(k);
  directory(k,localFace(-15.9,-1.626,-2.658));
  directory(k,turn(at,19.84,48.015,-1.241));
}
