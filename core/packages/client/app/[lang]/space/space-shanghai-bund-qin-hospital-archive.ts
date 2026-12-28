import inscriptions from './space-shanghai-inscriptions.json';
import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { end, length, lobby, sides, street, west, type Hospital } from './space-shanghai-bund-qin-hospital-kit';
import { galleryWall as wall, mural } from './space-shanghai-bund-qin-hospital-relief';
import { label } from './space-shanghai-bund-qin-hospital-signs';

function streetFurniture(k:Hospital){
  const {m,box,bar,disk}=k;
  for(const sign of sides){
    const z=sign*length/28;
    if(sign>0){
      for(const t of sides){
        const d=z+t*1.527;
        box(m.patina,-15.283,1.656,d,.166,2.774,.191);
        box(m.black,-15.283,.458,d,.334,.384,.349);
      }
      const f=localFace(-15.277,z,Math.PI/2);
      k.plate(m.patina,f,0,2.991,0,3.433,1.14,.189);
      k.plate(m.iron,f,0,3.592,0,3.557,.088,.254);
      k.plate(m.iron,f,0,2.428,0,3.549,.079,.232);
      for(const t of sides){
        const a=localFace(-15.277,z,t*Math.PI/2);
        label(k,a,m.white,inscriptions.bundHuangpuWharf,[0,3.127,.104],2.073,.367);
        label(k,a,m.white,'S.M.R. Wharf',[0,2.718,.105],2.289,.174);
      }
    }else{
      const x=-14.562;
      for(let i=-2;i<=2;i++)box(m.oak,x+i*.117,street+.433,z,.108,.066,2.817);
      for(const t of sides){
        box(m.iron,x,.501,z+t*1.047,.433,.453,.072);
        box(m.iron,x,.653,z+t*1.047,.572,.079,.098);
      }
    }
    for(let i=0;i<4;i++){
      const u=sign*(.616+i*1.164);
      const x=-15.373;
      disk(m.iron,x,.688,u,.094,.854,.074,8);
      disk(m.iron,x,1.103,u,.129,.069,.071,8);
      disk(m.iron,x,.336,u,.147,.119,.149,8);
      if(i===1&&sign>0)continue;
      if(i<3){
        for(let j=0;j<5;j++){
          const t=(v:number)=>[x,.945-.172*Math.sin(v*Math.PI),u+sign*v*1.164] as [number,number,number];
          bar(m.iron,t(j/5),t((j+1)/5),.021);
        }
      }
    }
  }
  // Street-side planters stop at the open south end of the exhibition.
  for(const z of [-32.888,-27.936,-22.806,22.829,27.921]){
    const x=-14.922;
    box(m.stone,x,.538,z,.747,.531,3.877);
    box(m.leaf,x,.922,z,.711,.414,3.779);
    for(let j=-7;j<=7;j++){
      const bud=new THREE.IcosahedronGeometry(.128,0).scale(1.042,.712,1.113);
      k.g.add(bud,j%3===0?m.red:m.leaf,[x+.219*Math.cos(j*1.52),1.163,z+j*.228]);
    }
  }
}

// Text-free exhibition panels use drawn port elevations, dates and map
// fragments rather than copying photographs or miniature dummy text.
function historyBoard(k:Hospital,f:Face,x:number,year:string,reverse=false){
  const {m,bar,plate,facePanel}=k;
  const c=reverse?-1:1;
  plate(m.patina,f,x,2.385,.101,4.442,2.368,.149);
  facePanel(m.copper,f,x,2.385,.183,4.334,2.257);
  for(const d of [-1.721,-.857,.88,1.713]){
    plate(m.iron,f,x+d,1.96,.043,.071,3.379,.076);
  }
  const a=x-c*1.158;
  facePanel(m.plaster,f,a,2.371,.194,1.703,1.74);
  for(let i=0;i<11;i++){
    const p=(t:number,y:number)=>f(a+(t-5.5)*.153,2.327+.341*Math.sin(t*.639)+y,.201);
    k.batch(m.slate).quad(p(i,-.154),p(i+1,-.154),p(i+1,.134),p(i,.134));
    if(i===4||i===8)bar(m.red,p(i,-.578),p(i,.489),.021,.04);
  }
  const b=x+.88*c;
  label(k,f,m.white,year,[b,2.912,.198],1.416,.379);
  facePanel(m.plaster,f,b,2.016,.201,2.074,.967);
  for(let j=-4;j<=4;j++){
    const h=.187+.398*Math.abs(Math.sin(j*2.147+x));
    facePanel(m.patina,f,b+j*.213,1.697+h*.5,.215,.184,h);
  }
  bar(m.edge,f(b-.91,1.681,.233),f(b+.918,1.681,.233),.034,.019);
}

function trackLights(k:Hospital) {
  const {m,bar,box,disk}=k;
  const lampX=-11.992;
  for(const x of [lampX,-14.451]){
    bar(m.zinc,[x,4.467,-34.746],[x,4.467,34.746],.071,.064);
    for(let j=-6;j<=6;j++)bar(m.iron,[x,4.471,j*5.072],[x,lobby-.334,j*5.072],.029);
  }
  for(let i=-22;i<=22;i++){
    const z=i*1.521;
    const x=i%4===1?-14.451:lampX;
    bar(m.zinc,[x,4.469,z],[x,4.301,z],.059);
    bar(m.white,[x-.036,4.35,z],[x+.069,4.145,z],.161,.154,7);
    disk(m.glow,x+.069,4.153,z,.074,.024,.079,8);
  }
  for(const z of [-29.785,-19.16,-10.126,10.126,19.16,29.785]){
    const x=-11.126;
    box(m.iron,x+.058,3.211,z,.304,.045,.086);
    disk(m.iron,x,3.489,z,.26,.136,.041,6);
    disk(m.glow,x,3.249,z,.11,.359,.205,6);
    disk(m.iron,x,3.047,z,.164,.061,.173,6);
    for(const s of sides)bar(m.iron,[x-.079,3.066,z+s*.081],[x-.151,3.426,z+s*.159],.022);
  }
}

export function streetArchive(k:Hospital){
  const {m,box,bar}=k;
  mural(k);
  streetFurniture(k);
  for(const s of sides) {
    for(const n of [2.5,3.5,4.5,5.5]){
      const z=s*n*length/14;
      historyBoard(k,wall,z,s<0?'1919':'1920',n===2.5||n===4.5);
    }
    for(const i of [2,3,4,5,6])box(m.cream,-10.985,2.581,s*i*length/14,.373,4.667,.298);
    box(m.cream,-13.017,4.588,s*(end-.329),4.702,.529,.519);
    box(m.cream,-11.181,4.459,s*19.902,.711,.418,19.724);
    for(const z of [5.075,20.29,30.437]){
      bar(m.iron,west(z*s+.282,street,.019),west(z*s+.282,lobby-.129,.019),.083,.083,6);
    }
    box(m.plaster,-13.317,.276,32.875*s,3.316,.012,.036);
  }
  trackLights(k);
}
