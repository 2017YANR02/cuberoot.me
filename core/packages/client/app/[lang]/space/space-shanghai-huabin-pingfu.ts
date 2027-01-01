import { ConeGeometry, CylinderGeometry } from 'three';
import { front, planPoint, sides, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import type { NeighborDistrict } from './space-shanghai-huabin-neighbors';
import {
  pingfuApron, pingfuApronLevel, pingfuHeights, pingfuNorth, pingfuSouth, terraceDeck,
  terraceFront, terraces, terraceTop, whiteHouse,
} from './space-shanghai-huabin-pingfu-plan';
import { schoolCore, schoolWindow } from './space-shanghai-huabin-school-window';
import { sheet } from './space-shanghai-residential';

// The lower terraces and the western stair tower are visible together
// from Huabin. The two east ends turn the corner in seven small bays.
function terracesBuilding({m,at,footprint,g}:NeighborDistrict) {
  const plan=footprint(pingfuNorth);
  const f=at(terraces.origin,terraces.angle);
  const local=([u,v]:Point)=>planPoint(f,u,v);
  const deck=terraceDeck.map(local),high=terraceTop.map(local);
  const low=10.453,tall=pingfuHeights[pingfuNorth];
  const roof=tall-.141;
  g.extrude({points:schoolCore(plan)},-.418,low+.31,m.ivory.material);
  g.extrude({points:schoolCore(high)},low-.164,roof-low+.145,m.ivory.material);
  g.extrude({points:deck},low-.142,.142,m.turf.material);
  g.extrude({points:high},roof,.141,m.steel.material);
  // The upper west wing has its own facade above the green roof.
  for(const [i,j] of [[0,1],[1,2]]) {
    const a=high[i],b=high[j],facet=front(a,b);
    const w=Math.hypot(a[0]-b[0],a[1]-b[1]);
    sheet(m.ivory,facet,low-.028,roof,-w/2,w/2,0);
    sheet(m.slate,facet,low+.793,roof-.547,-w/2+.426,w/2-.391,.073,2,1,6,2);
  }
  sides(plan,(a,b,i,width)=>{
    const p=terraceFront[i],q=terraceFront[(i+1)%plan.length];
    const x=.5*(p[0]+q[0]),v=.5*(p[1]+q[1]);
    const westWing=x<=terraceTop[1][0]+.001&&v>terraceTop[1][1]+.001;
    const level=westWing?tall:low;
    const facet=front(a,b),half=width/2;
    const corner=width<1.2;
    const bands=corner||x>.3&&v>.1&&v<22.1;
    const count=corner?1:Math.max(1,Math.round(width/(bands?4.2:3.9)));
    const d=width/count;
    for(let j=0;j<count;j++){
      const start=j*d-half,end=start+d;
      const margin=corner?.037:bands?.169:.674;
      const left=start+margin,right=end-margin;
      sheet(m.ivory,facet,-.371,level,start,left,0);
      sheet(m.ivory,facet,-.371,level,right,end,0);
      let y=-.371;
      const k=westWing?4:3;
      for(let n=0;n<k;n++){
        const bottom=1.161+3.181*n,top=bottom+(bands?2.124:1.768);
        sheet(m.ivory,facet,y,bottom,left,right,0);
        schoolWindow(facet,m.chalk,m.glass,left,right,bottom,top,corner?1:bands?4:2,1,i+j);
        if(!corner){
          sheet(m.steel,facet,bottom-.093,bottom,left-.047,right+.047,.084);
          sheet(m.chalk,facet,top-.393,top-.344,left+.073,right-.073,.029);
        }
        y=top;
      }
      sheet(m.ivory,facet,y,level,left,right,0);
    }
    for(let n=0;n<(westWing?4:3);n++) {
      const base=n*3.181;
      sheet(m.steel,facet,base+.359,base+.523,-half,half,.131);
      sheet(m.chalk,facet,base+.551,base+.777,-half,half,.107);
    }
    box(facet,m.ivory,0,level+.298,-.076,width+.037,.726,.229);
    sheet(m.chalk,facet,level+.632,level+.736,-half,half,.081);
  });
  for(const [u,v,h] of [[1.496,9.68,tall],[18.379,10.153,low],[18.864,1.292,low]]) {
    g.add(new CylinderGeometry(1.27,1.27,h+1.89,14),m.ivory.material,f(u,h*.5+.592,v));
    for(let n=1;n<=3;n++)
      g.add(new CylinderGeometry(1.303,1.303,.203,14),m.steel.material,f(u,n*3.181+.448,v));
    g.add(new ConeGeometry(1.498,3.821,18),m.tile.material,f(u,h+3.429,v));
  }
  const marks=Array.from({length:36},(_,i)=>{
    const t=i*Math.PI/18;
    return f(25.213+2.694*Math.cos(t),low+.048,4.537+2.879*Math.sin(t));
  });
  m.chalk.chain(marks,.099,4,true);
  m.chalk.chain([[11.271,10.813],[16.611,10.813],[16.611,15.462],[11.271,15.462]]
    .map(([x,z])=>f(x,low+.047,z)),.095,4,true);
  for(const x of [1.177,8.728]) {
    box(f,m.slate,x,tall+.589,15.233,1.896,1.192,7.623);
    box(f,m.chalk,x,tall+1.237,15.233,1.988,.103,7.834);
  }
  box(f,m.steel,4.594,tall+.618,12.677,3.592,1.271,1.522);
  box(f,m.chalk,4.594,tall+1.291,12.677,3.818,.116,1.787);
}

function whiteBuilding({m,at,g,footprint}:NeighborDistrict) {
  const points=footprint(pingfuSouth),h=pingfuHeights[pingfuSouth];
  const f=at(whiteHouse.origin,whiteHouse.angle);
  g.extrude({points:schoolCore(points)},-.439,h+.328,m.chalk.material);
  g.extrude({points},h-.229,.229,m.slate.material);
  sides(points,(a,b,i,width)=>{
    const side=front(a,b),n=Math.max(1,Math.round(width/3.339));
    const pitch=width/n;
    for(let j=0;j<n;j++){
      const x=(j+.5)*pitch-width/2;
      const half=Math.min(.926,pitch*.335);
      const l=x-half,r=x+half;
      sheet(m.chalk,side,-.374,h,x-pitch/2,l,0);
      sheet(m.chalk,side,-.374,h,r,x+pitch/2,0);
      let current=-.374;
      for(let row=0;row<3;row++){
        const door=!row&&i===5&&j===1;
        const lo=door?.047:1.061+row*3.163,hi=door?2.614:lo+1.618;
        sheet(m.chalk,side,current,lo,l,r,0);
        schoolWindow(side,m.ivory,m.window,l,r,lo,hi,2,1,j%5);
        current=hi;
        if(door) {
          box(side,m.steel,x,2.867,.526,2.251,.167,1.198);
          continue;
        }
        // The east elevation has three rows of small arched window heads.
        if(i===3||i===5||i===6){
          const p=side(l,hi-.042,.027),q=side(r,hi-.042,.027);
          const peak=side(x,hi+.29,.027);
          m.slate.triangle(p,q,peak);
          m.ivory.chain([p,side(l+.368,hi+.212,.094),side(r-.368,hi+.212,.094),q],.089,4);
        }
        sheet(m.ivory,side,lo-.099,lo,l-.117,r+.117,.123);
        if(i===3&&j===1&&row===1||i===6&&(row+j)%5===2) {
          box(side,m.chalk,x,lo-.339,.271,.801,.47,.463);
          sheet(m.slate,side,lo-.527,lo-.173,x-.317,x+.317,.516);
        }
      }
      sheet(m.chalk,side,current,h,l,r,0);
    }
    box(side,m.chalk,0,h+.174,-.083,width+.028,.497,.189);
    sheet(m.steel,side,h+.412,h+.482,-width/2,width/2,.063);
    sheet(m.slate,side,-.144,.359,-width/2,width/2,.039);
  });
  box(f,m.slate,18.497,h+.491,7.891,11.472,1.003,7.452);
  box(f,m.steel,18.497,h+1.006,7.891,11.594,.172,7.548);
  box(f,m.blue,7.463,h+.449,11.255,9.823,.924,7.266);
  box(f,m.steel,7.463,h+.97,11.255,10.077,.154,7.364);
  for(let row=0;row<3;row++){
    const v=16.27+1.983*row;
    for(let i=0;i<8;i++){
      const u=1.364+i*2.025;
      const a=f(u,h+.667,v),b=f(u+1.951,h+.667,v);
      const c=f(u+1.951,h+.246,v+1.743),d=f(u,h+.246,v+1.743);
      m.steel.quad(a,d,c,b);
      m.chalk.strut(a,b,.076,4);
      m.chalk.strut(a,d,.063,4);
    }
  }
}

export function pingfu(scene:NeighborDistrict,id:number) {
  const points=scene.local(pingfuApron(id));
  scene.g.extrude({points},-.297,.297+pingfuApronLevel,scene.m.slate.material);
  if(id===pingfuNorth)terracesBuilding(scene);
  else whiteBuilding(scene);
}
