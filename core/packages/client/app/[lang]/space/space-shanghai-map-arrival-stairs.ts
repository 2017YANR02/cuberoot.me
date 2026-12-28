import * as THREE from 'three';
import { localFace, ribbon } from './space-shanghai-block';
import { at, lobbyFloor as ground, galleryFloor as upper, ceiling, type ArrivalKit } from './space-shanghai-map-arrival-kit';
import { mapStone } from './space-shanghai-map-stone';
import { railing, spanDeck } from './space-shanghai-walkway';

type Station = [u:number,y:number];
const rise=upper-ground;

function stringer(k:ArrivalKit,stations:Station[],d:number,width:number,depth:number) {
  const edge=(e:number)=>stations.map(([u,h])=>at(u,e,h));
  spanDeck(k.g,k.m.shadow,edge(d+width/2),edge(d-width/2),depth);
}

function movingWalk(k:ArrivalKit,d:number) {
  const {g,m,box,slab,bar}=k;
  const start=25.82,end=39.19,n=36, run=(end-start)/n;
  const path:Station[]=[[24.88,ground],[start,ground],[end,upper],[40.41,upper]];
  const stepWidth=1.278;
  stringer(k,[[start+1.22,ground+rise*1.22/(end-start)-.053],[end,upper-.053],[40.941,upper-.053]],d,1.64,.479);
  // Individual level treads make the incline walkable in both directions.
  // Two thin comb strips mark the entry and the exit of the flight.
  for(let i=0;i<n;i++) {
    const u=start+i*run,y=ground+(i+1)*rise/n;
    slab(m.shadow,u,u+run,d-stepWidth/2,d+stepWidth/2,Math.max(ground,y-.278),y);
    box(m.bronze,u+.019,d,y+.003,.032,stepWidth-.021,.008);
    for(const s of [-1,1]) box(m.steel,u+run*.49,d+s*.608,y+.003,run-.012,.029,.008);
  }
  for(const [a,b,y] of [[24.15,start,ground+.015],[end,41,upper]]) {
    slab(m.steel,a,b,d-.724,d+.724,Math.max(ground,y-.106),y);
    for(let j=-12;j<=12;j++) box(m.shadow,(a+b)/2,d+j*.049,y+.002,b-a-.052,.009,.005);
  }
  for(const s of [-1,1]) {
    const edge=d+.724*s;
    const line=(h:number)=>path.map(([u,y])=>at(u,edge,y+h));
    ribbon(g,line(.224),line(1.04),m.clear);
    const skirt=new THREE.Shape();
    skirt.moveTo(24.587,ground+.039);
    skirt.lineTo(24.587,ground+.218);
    skirt.lineTo(start,ground+.218);
    skirt.lineTo(end,upper+.218);
    skirt.lineTo(40.754,upper+.218);
    skirt.lineTo(40.754,upper-.494);
    skirt.lineTo(end+.077,upper-.494);
    skirt.lineTo(start+1.114,ground+.039);
    const shell=new THREE.ExtrudeGeometry(skirt,{depth:.161,bevelEnabled:false});
    g.add(shell,m.steel,[0,0,-edge-(s>0?.139:.022)]);
    for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1], [x,y]=path[i];
      bar(m.dark,at(a,edge,b+1.054),at(x,edge,y+1.054),.09,.062);
      bar(m.steel,at(a,edge,b+.221),at(x,edge,y+.221),.095,.043);
      if(i===2) {
        // Short joints on the metal cheek follow the incline.
        for(let j=1;j<9;j++) {
          const u=a+(x-a)*j/9,h=b+(y-b)*j/9,z=edge+s*.142;
          bar(m.grey,at(u,z,h-.46),at(u,z,h+.201),.013,.011);
        }
      }
    }
    for(const [x,h,a] of [[24.88,ground,Math.PI/2],[40.41,upper,-Math.PI/2]]) {
      const center=at(x,edge,h+.701);
      g.add(new THREE.TorusGeometry(.353,.042,6,14,Math.PI).rotateZ(a),m.dark,center);
      g.add(new THREE.CircleGeometry(.349,14,a,Math.PI),m.clear,center);
      bar(m.dark,at(x,edge,h+.348),at(x+(a>0?.543:-.543),edge,h+.348),.09,.059);
      box(m.steel,x,edge,h+.292,.597,.137,.181);
    }
  }
}

function returnStair(k:ArrivalKit) {
  const {m,g,box,slab,bar}=k;
  const left=21.633,right=24.516,mid=(left+right)/2;
  const first=24.758,run=.338, half=20*run,rest=1.94,second=first+half+rest;
  const centre=ground+rise*.5, end=second+half;
  for(let f=0;f<2;f++) {
    const begin=f?second:first;
    for(let j=0;j<20;j++) {
      const u=begin+j*run,h=ground+(20*f+j+1)*rise/40;
      slab(m.stone,u,u+run,left,right,Math.max(ground,h-.271),h);
      box(m.steel,u+.031,mid,h+.003,.047,right-left-.047,.012);
    }
  }
  slab(m.stone,first+half,second,left,right,centre-.266,centre);
  slab(m.stone,end,41,left,right,upper-.266,upper);
  const stations:Station[]=[[first,ground],[first+half,centre],[second,centre],[end,upper],[41,upper]];
  stringer(k,[[first+.915,ground+rise*.915/(2*half)-.102],...stations.slice(1).map(([u,h]):Station=>[u,h-.102])],
    mid,right-left-.05,.281);
  for (const d of [left+.056,right-.056]) {
    const path=stations.map(([u,y])=>at(u,d,y));
    railing(g,m.steel,path,1.073,1.584,m.clear);
    for (let i=1;i<stations.length;i++) {
      const [a,b]=stations[i-1],[c,h]=stations[i];
      bar(m.walnut,at(a,d,b+1.084),at(c,d,h+1.084),.06,.042);
    }
  }
  // The 2F well continues to the next flight at the south end of the two
  // escalators. Guard only the stone stair here; keep u=41 open for egress.
  for(const d of [17.469,24.731])
    railing(g,m.steel,[at(24,d,upper),at(40.971,d,upper)],1.147,1.921,m.clear);
  railing(g,m.steel,[at(23.94,21.477,upper),at(23.94,24.662,upper)],1.147,1.594,m.clear);
}

// Freestanding rack photographed below the stair, with four rows of six
// folded visitor guides, a low MAP emblem and a separate directory.
function guides(k:ArrivalKit) {
  const {g,m,box,slab,label}=k;
  const u=35.741,d=25.447;
  slab(m.dark,u-.564,u+.564,d-.288,d+.148,ground,.179);
  box(m.dark,u,d-.061,.995,1.093,.067,1.675);
  mapStone(g,localFace(u,-(d+.158),Math.PI),1.109,.286,.679,m.dark,m.page,'banner');
  for (let r=0;r<4;r++) {
    const y=.709+r*.269;
    box(m.shadow,u,d+.035,y,1.074,.176,.016);
    for(let i=0;i<6;i++) {
      const x=u+(i-2.5)*.171;
      box(m.page,x,d+.033,y+.119,.109,.113,.221);
      box(m.red,x+.034,d+.091,y+.139,.017,.004,.166);
      box(m.dark,x-.011,d+.092,y+.185,.049,.004,.011);
    }
    box(m.steel,u,d+.102,y+.074,1.074,.012,.028);
  }
  const x=u+.927;
  box(m.dark,x,d+.046,.171,.439,.421,.059);
  for(const s of [-1,1]) box(m.dark,x+s*.122,d,.574,.025,.029,.782);
  box(m.dark,x,d,1.234,.488,.042,.631);
  box(m.page,x,d+.028,1.234,.446,.021,.582);
  for (let i=0;i<4;i++) {
    const y=1.424-i*.116;
    label((i+1)+'F',x+.137,d+.039,y,Math.PI,.065,.039,m.dark,.004);
    box(m.shadow,x-.043,d+.041,y,.209-i*.022,.007,.013);
  }
}

export function lobbyStairs(k:ArrivalKit) {
  for(const d of [18.538,20.478]) movingWalk(k,d);
  returnStair(k);
  guides(k);
  // A short glazed rail lines the western edge of the gallery over the lobby.
  railing(k.g,k.m.steel,[at(3.096,56.071,upper),at(13.907,56.071,upper)],1.147,1.824,k.m.clear);
  // Staggered black tracks in the common area stay clear of the 2F opening.
  for (const [x,d,u,e,n,width] of [
    [19.365,18.282,23.488,25.46,4,.268],[19.504,21.779,22.121,26.855,3,.098],
    [21.161,27.933,24.285,46.783,7,.274],[21.571,31.535,20.052,43.859,6,.093],
    [24.987,26.048,30.922,37.365,5,.425],[27.081,26.079,33.209,37.042,5,.154],
    [27.927,39.586,39.141,37.539,5,.213],[31.483,25.889,38.608,34.289,5,.337],
    [35.402,26.032,38.505,29.713,3,.095],[41.355,25.512,42.657,37.706,5,.264],
    [43.713,18.121,48.721,30.009,6,.185],[48.271,18.327,53.263,27.389,5,.248],
    [49.617,18.446,54.824,26.441,4,.123],[55.173,18.282,57.337,24.997,3,.308],
  ]) k.track(x,d,u,e,ceiling,n,width);
}
