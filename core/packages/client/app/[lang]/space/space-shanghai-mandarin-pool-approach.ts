import * as T from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { type Pool, header, left, right, south } from './space-shanghai-mandarin-pool-kit';

// The photographed locker-room dressing counter is set in the return wall
// of the approach. The two stools leave the continuous marble path clear.
function counter(k:Pool) {
  const {m,box,wall,disc}=k;
  box(m.walnut,0,1.282,.218,4.91,2.564,.414);
  box(m.shell,0,.819,.43,4.773,.093,.504);
  box(m.dark,0,.747,.441,4.768,.062,.403);
  box(m.glow,0,.702,.479,4.63,.023,.071);
  for (const s of both) {
    box(m.amber,s*2.437,1.398,.317,.161,2.796,.645);
    box(m.brass,s*2.348,1.548,.487,.028,1.416,.064);
    box(m.bronze,s*1.904,.415,.542,.029,.677,.054);
    const x=s*1.122;
    wall(m.mirror,x-.899,x+.899,.437,.916,2.295);
    for(const t of both) {
      box(m.brass,x+.906*t,1.593,.456,.043,1.398,.054);
      box(m.glow,x+.968*t,1.583,.474,.064,1.326,.087);
      box(m.brass,x,1.604+.683*t,.45,1.83,.034,.064);
    }
    disc(m.dark,x,.205,.937,.228,.409,.218,1.03,12);
    box(m.sand,x,.42,.936,.51,.137,.43,.065);
    box(m.brass,x,.342,.94,.458,.028,.391);
    box(m.walnut,x+s*.502,.902,.552,.395,.075,.176,.012);
    for(let j=-1;j<=1;j++) {
      const bx=x+s*.494+.092*j;
      disc(j>0?m.amber:m.towel,bx,1.005,.542,.037,.137,.037,.913,8);
      disc(m.brass,bx,1.092,.542,.022,.04,.022,1,8);
    }
    k.place(x-s*.637,.868,.549,0,()=>{
      disc(m.steel,0,.014,0,.086,.026,.086,.73,12);
      disc(m.steel,0,.109,0,.012,.202,.012,1,8);
      k.ring(m.steel,0,.271,0,.109,.011,.109,true,16);
      k.add(m.mirror,new T.CircleGeometry(.104,16),0,.271,.004);
    });
  }
  disc(m.dark,0,.153,.948,.114,.306,.114,1.173,12);
  k.ring(m.steel,0,.289,.948,.132,.007,.132,false,12);
  box(m.glow,0,2.402,.472,4.62,.038,.134);
  box(m.walnut,0,2.502,.379,4.738,.146,.482);
}

function botanical(k:Pool) {
  const {m,box,patch}=k;
  box(m.brass,0,1.496,.021,1.331,1.69,.038);
  box(m.plaster,0,1.496,.045,1.274,1.627,.021);
  for(let i=0;i<4;i++) {
    const a=i*.253-.437,s=i%2?1:-1;
    const curve=(t:number)=>a+.103*Math.sin(4*t+i)+.163*s*t;
    const y=(t:number)=>.791+t*(1.171+.154*Math.sin(i*7.19));
    patch(m.deck,1,15,(u,v)=>[curve(v)+.011*u,y(v),.067]);
    for(let j=1;j<5;j++){
      const t=j*.192+.038,d=j%2?-1:1;
      patch(j%2?m.amber:m.deck,6,2,(u,v)=>[
        curve(t)+d*(.172*u+.032*v), y(t)+.126*u+.093*(v-.5)*Math.sin(pi*(.024+.952*u)),
        .072+.001*j+.0007*i],d<0);
    }
  }
}

function crossing(k:Pool) {
  const {m,box,plane,wall,place,spot}=k;
  const x=(left+right)/2;
  plane(m.shell,left,.121,right,5.039,0);
  plane(m.shell,left,6.068,right,south,0);
  plane(m.plaster,left,.121,right,south,header,false);
  // The recessed wet grate supports the feet. The deeper pools alone use the
  // non-walkable reflective water material.
  plane(m.pale,left,5.039,right,6.068,-.051);
  wall(m.tile,left,right,5.039,-.051,0);
  wall(m.tile,left,right,6.068,-.051,0,false);
  for(let j=0;j<17;j++) {
    const u=5.047+j*.0614;
    plane(m.tile,left+.108,u,right-.108,u+.018,-.049,true,2.4);
  }
  for(const s of both) {
    const tx=s<0?left:right;
    place(tx,0,(south+.121)/2,s*pi/2,()=>wall(m.shell,-3.041,3.041,0,-.059,header));
    box(m.brass,tx-s*.036,1.327,3.155,.071,.042,5.841);
    box(m.deck,tx-s*.023,.062,3.155,.046,.125,5.882);
    box(m.glow,tx-s*.071,header-.09,3.155,.062,.046,5.906);
    const rx=tx-s*.196;
    k.tube(m.steel,[[rx,0,4.765],[rx,.784,4.765],[rx,.891,4.882],[rx,.89,6.137],[rx,.814,6.287],[rx,0,6.287]],.022,15);
    for(const z of [4.765,6.287])k.disc(m.steel,rx,.012,z,.068,.025,.068,.767,9);
    for(let j=0;j<5;j++)box(m.deck,tx-s*.004,1.468,.531+1.126*j,.01,2.715,.009);
  }
  place(left+.039,0,2.757,-pi/2,()=>botanical(k));
  for(const z of [1.335,3.118,5.346])spot(x,header,z,.072);
  box(m.amber,x,2.619,south-.123,right-left-.188,.439,.23);
  box(m.glow,x,2.397,south-.123,right-left-.237,.02,.108);
}

export function approach(k:Pool) {
  const {m,wall,plane,box,place,spot}=k;
  const a=17.87,b=37.98,z=-2.18,p=.121;
  const gate=36.84,lo=gate-1.81/2,hi=gate+1.81/2;
  // z=-2.44 meets the existing spa floor exactly at world Z=875. The two
  // reveals meet the existing jambs without rebuilding the original frame.
  plane(m.shell,lo,-2.44,hi,z,0);
  plane(m.walnut,lo,-2.337,hi,z,2.6,false);
  plane(m.shell,a,z,b,p,0);
  plane(m.plaster,a,z,b,p,header,false);
  wall(m.shell,a,lo,z,0,header);
  wall(m.shell,hi,b,z,0,header);
  wall(m.walnut,lo,hi,z,2.6,header);
  wall(m.shell,a,left,p,0,header,false);
  wall(m.shell,right,b,p,0,header,false);
  for(const s of both) {
    place(s<0?lo:hi,0,-2.259,s*pi/2,()=>wall(m.walnut,-.079,.079,0,0,2.602));
    place(s<0?a:b,0,(p+z)/2,s*pi/2,()=>wall(m.shell,(z-p)/2,(p-z)/2,0,0,header));
    const w=s<0?z+.163:p-.161;
    box(m.glow,(a+b)/2,header-.053,w,b-a-.078,.046,.075);
    box(m.plaster,(a+b)/2,header-.079,w-.054*s,b-a-.066,.094,.072);
  }
  place(a+.011,0,-1.003,-pi/2,()=>botanical(k));
  for(let j=0;j<14;j++) {
    const x=a+.653+j*1.351;
    spot(x,header,-1.108,.057);
    if (x<lo)box(m.deck,x,header/2,z+.003,.009,header-.043,.008);
    plane(m.deck,x,z,x+.006,p,.001,true,3);
  }
  box(m.deck,(a+lo)/2,.068,z+.046,lo-a,.136,.091);
  box(m.walnut,(a+lo)/2,1.087,z+.016,lo-a,.031,.039);
  for(let i=0;i<12;i++) {
    const x=27.96+.636*i;
    box(m.walnut,x,1.27,-.077,.632,2.54,.393);
    box(m.shell,x,1.278,-.286,.594,2.451,.023);
    box(m.brass,x-.228,1.226,-.322,.021,.343,.052);
    box(m.dark,x-.154,1.306,-.303,.057,.077,.018);
  }
  box(m.walnut,31.46,2.597,-.087,7.634,.113,.538);
  box(m.glow,31.46,2.528,-.294,7.549,.026,.057);
  place(24.22,0,p-.013,pi,()=>counter(k));
  crossing(k);
}
