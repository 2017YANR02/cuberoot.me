import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { length, lettering, panel, scaled, type Face, type Lot, type Plan } from './space-shanghai-block';
import { bank } from './space-shanghai-bank';
import { outside, sheet } from './space-shanghai-residential';
import { entrance } from './space-shanghai-retail';
import layout from './space-shanghai-ping-an.json';
import words from './space-shanghai-inscriptions.json';

export function pingAn(lots:Lot,material:MaterialFactory,font:Font){
  const k=bank('Ping An Finance Building',[-104.567,1321.041],lots,material,0x576577,'guestbay');
  const {g,slab,post,satin,granite,trim}=k;
  const {grid,plates}=layout;
  const red=k.finish('orange characters',0xf57623,.218,.324,1.583);
  const patina=k.finish('dark standing seam',0x5a6876,.437,.348,.098);
  const cap=k.finish('sandstone capitals',0xe3d6be,.182,.464,.086);

  function roundColumn(f:Face,u:number,d:number,lo:number,hi:number,r:number,fluted=false){
    const h=hi-lo;
    if(fluted){
      const geo=new THREE.CylinderGeometry(r*.95,r,h,40,1,true);
      const p=geo.getAttribute('position');
      for(let i=0;i<p.count;i++)if(i%2)p.setXYZ(i,p.getX(i)*.952,p.getY(i),p.getZ(i)*.952);
      geo.computeVertexNormals();
      g.add(geo,k.stone,f(u,(lo+hi)/2,d));
    }else granite.strut(f(u,lo,d),f(u,hi,d),2*r,10);
    for(const y of [lo+.117,hi-.174]){
      granite.strut(f(u,y-.116,d),f(u,y+.116,d),r*2.45,8);
    }
    if(fluted){
      panel(g,f,[2.53*r,.237,2.53*r],[u,hi-.094,d],cap);
      panel(g,f,[2.31*r,.26,2.31*r],[u,lo+.109,d],cap);
    }
  }
  // Rows of paired storeys are interrupted by a taller cornice at the
  // mechanical level. The four bays adjacent to the central slit are wider.
  for(const [side,q] of layout.facades.entries()){
    const [a,b]=q.edge as Plan,f=outside(a,b,q.n),r=length(a,b)/2;
    const long=side%2===0;
    const half=long?3.817:2.44;
    for(let i=8;i<37;i++){
      const lo=grid[i],hi=Math.min(grid[i+1],155.9);
      sheet(k.windows,f,lo,hi,-r,r,-.132,0,i,q.bays,i+1);
      post.strut(f(-r,hi-.42),f(r,hi-.42),.294,4,.76);
      k.trim.strut(f(-r,hi-.067,.064),f(r,hi-.067,.064),.187,4,.125);
    }
    for(let i=0;i<=q.bays;i++){
      const u=r*(2*i/q.bays-1);
      trim.strut(f(u,36,-.046),f(u,155.9,-.046),.137,4,.06);
    }
    const ends=[36,44.4,52.8,61.2,69.6,78,86.4,94.8,103.2,111.6,120,128.4,136.8,145.2,155.9];
    for(const sign of [-1,1]){
      const x=sign*half;
      panel(g,f,[2.89,125.5,1.87],[x-sign*1.35,98.75,.553],k.stone);
      const width=r-half;
      for(let j=1;j<ends.length;j++){
        const lo=ends[j-1],hi=ends[j],n=long?8:5;
        for(let i=0;i<=n;i++){
          const u=x+sign*(.331+(width-.64)*i/n);
          roundColumn(f,u,.689,lo+.19,hi-.353,.391);
        }
        const girder=hi===128.4||hi===155.9;
        const offset=girder?2.13:1.381;
        granite.strut(f(x,hi-.35,offset/2),f(r*sign,hi-.35,offset/2),offset,4,girder?2.18:.863);
        for(const [y,d] of [[hi+.069,offset+.089],[hi-.61,offset+.024],[hi-.99,offset-.104]]){
          satin.strut(f(x,y,d),f(r*sign,y,d),.271,4,.152);
        }
        if(girder||j%3===0)k.lamp.strut(f(x,hi-.821,offset),f(r*sign,hi-.821,offset),.06);
      }
      panel(g,f,[.369,119.9,.652],[sign*(half-2.72),95.95,1.42],cap);
    }
    if(long){
      sheet(k.cap,f,36,161.5,-1.03,1.03,1.064,0,0,2,31);
      trim.strut(f(0,36,1.122),f(0,161.5,1.122),.12);
    }
    // A later oblique river view shows a single orange inscription on
    // the short elevation, below the two inset rooftop service levels.
    if(!long) {
      panel(g,f,[2*r,7.734,.513],[0,149.859,1.489],k.stone);
      lettering(g,f,font,words.pingAn,[0,149.789,2.073],2*r-3.8,6.031,red,.498);
      for(const y of [145.93,153.894])granite.strut(f(-r,y,1.729),f(r,y,1.729),.944,4,.483);
    }
    for(const [level,h,depth,inset] of [[155.91,5.16,.131,0],[161.07,6.682,-2.347,2.591]]){
      const count=long?17:12;
      const w=(2*r-inset*2)/count;
      for(let j=0;j<count;j++){
        const u=(j+.5-count/2)*w;
        panel(g,f,[w*.472,h*.609,.223],[u,level+h*.473,depth],k.cladding);
        post.strut(f(u,level+h*.19,depth+.119),f(u,level+h*.762,depth+.119),.085);
        if(j%2)trim.strut(f(u-w/2,level,depth+.027),f(u-w/2,level+h,depth+.027),.127);
      }
      granite.strut(f(-r+inset,level+h,depth),f(r-inset,level+h,depth),2.024,4,.982);
      satin.strut(f(-r+inset,level+h+.49,depth+.86),f(r-inset,level+h+.49,depth+.86),.337,4,.231);
      k.lamp.strut(f(-r+inset,level+h-.515,depth+.892),f(r-inset,level+h-.515,depth+.892),.096);
      if(inset>0){
        for(const y of [168.32,169.97])post.strut(f(-r+inset,y,depth+.303),f(r-inset,y,depth+.303),.116);
        for(let j=0;j<=count*2;j++){
          const u=(j-count)*w*.5;
          granite.strut(f(u,168.197,depth+.291),f(u,170,depth+.291),.262);
        }
      }
    }
  }
  slab(plates[0],k.stone);
  slab(plates[3],k.stone);
  // Lower edge follows the map. Offset each upper face into the terrace,
  // keeping both shoulder roofs below the drum.
  slab({xz:plates[4].xz,y:[155.576,161.07]},cap);
  const topInset=(plates[6].xz as Plan).map((p,i)=>{
    const a=layout.facades[i].n,b=layout.facades[(i+3)%4].n;
    return [p[0]-2.51*(a[0]+b[0]),p[1]-2.51*(a[1]+b[1])];
  });
  slab({xz:topInset,y:[161.07,167.752]},k.stone);
  for(const [i,p] of topInset.entries()){
    const a=topInset[(i+1)%4],b=topInset[(i+3)%4];
    const f=outside(p as [number,number],a as [number,number],layout.facades[i].n);
    const x=(p[0]*.72+a[0]*.123+b[0]*.157),z=(p[1]*.72+a[1]*.123+b[1]*.157);
    const centre=f(0,0);
    panel(g,(u,y,d=0)=>{const q=f(u,y,d);return [q[0]-centre[0]+x,y,q[2]-centre[2]+z];},
      [4.468,.641,4.794],[0,168.036,0],k.shade);
  }
  g.add(new THREE.CylinderGeometry(20.413,20.413,2.27,72),k.stone,[0,168.871,0]);
  // Low wings use the actual curved NW alignment and a recessed glass
  // line. The colonnade extends through the two-storey entrance zone.
  const seen=new Set<string>();
  for(const [i,q] of layout.podium.entries()){
    const [a,b]=q.edge as Plan,f=outside(a,b,q.n),r=length(a,b)/2;
    const cornice=i<5?20.1:21.6;
    for(let j=1;j<=7;j++){
      const lo=j===1?1:grid[j-1],hi=j===7?34.95:grid[j];
      if(i===2&&hi<20)continue;
      sheet(k.entrance,f,lo,hi,-r,r,-1.224,0,j-1,q.bays,j);
      if(hi>cornice)granite.strut(f(-r,hi-.53,-.25),f(r,hi-.53,-.25),2.02,4,1.099);
      else post.strut(f(-r,hi-.176,-1.121),f(r,hi-.176,-1.121),.321,4,.46);
    }
    for(let j=0;j<=q.cols;j++){
      const u=r*(2*j/q.cols-1),p=f(u,1);
      const key=p[0].toFixed(2)+'/'+p[2].toFixed(2);
      if(seen.has(key))continue;
      seen.add(key);
      if(i!==2||Math.abs(u)>7)roundColumn(f,u,-.14,1,cornice,.889,true);
      panel(g,f,[.932,34.95-cornice,1.854],[u,(34.95+cornice)/2,-.425],k.stone);
    }
    for(const y of [cornice,32.44,34.82]){
      granite.strut(f(-r,y),f(r,y),2.41,4,1.283);
      satin.strut(f(-r,y+.643,1.25),f(r,y+.643,1.25),.274,4,.202);
      k.lamp.strut(f(-r,y-.669,1.03),f(r,y-.669,1.03),.057);
    }
  }
  for(const ring of layout.wings as Plan[]){
    const centre=ring.reduce<[number,number]>((p,q)=>[p[0]+q[0]/ring.length,p[1]+q[1]/ring.length],[0,0]);
    const top=scaled(ring,.886,centre),curb=scaled(ring,.837,centre);
    slab({xz:top,hole:curb,y:[36,37.89]},cap);
    for(const side of [-1,1]){
      const a=ring[0],b=ring[1];
      const f=outside(a,b,[a[0]-centre[0],a[1]-centre[1]]);
      panel(g,f,[8,.651,4.81],[side*8,36.37,-18],k.shade);
      for(let j=0;j<=4;j++)panel(g,f,[.19,.19,4.857],[side*8-4+j*2,36.79,-18],k.alloy);
    }
  }
  const [a,b,c,d]=layout.entry as Plan;
  const f=outside(a,b,[a[0]-d[0],a[1]-d[1]]);
  const rear=outside(c,d,[a[0]-d[0],a[1]-d[1]]);
  sheet(k.entrance,rear,1,19.78,-7.1,7.1,0,0,10,4);
  entrance(g,rear,1,9.6,4,4.383,1.43,{steel:k.alloy,dark:k.dark,door:k.foyer,lamps:k.light,clear:k.rail});
  panel(g,f,[17.18,.98,5.81],[0,.49,1.139],k.stone);
  for(let i=0;i<5;i++)panel(g,f,[17.37,1-i*.19,.417],[0,(1-i*.19)/2,4.21+i*.412],cap);
  panel(g,f,[17.79,1.819,6.318],[0,18.76,1.539],cap);
  for(let i=0;i<6;i++)roundColumn(f,(i-2.5)*3.128,3.561,1,17.94,.659,true);
  for(const dist of [-1.57,4.669]){
    const l=f(-9.18,19.65,dist),r=f(9.18,19.65,dist),t=f(0,23.566,dist);
    if(dist>0)granite.triangle(l,r,t);else granite.triangle(l,t,r);
    granite.chain([l,t,r,l],.383,4,false,.312);
    k.lamp.strut(l,r,.097);
  }
  for(const u of [-9.18,9.18])satin.quad(f(0,23.566,-1.57),f(0,23.566,4.669),f(u,19.65,4.669),f(u,19.65,-1.57));
  // The stone drum, dark cupola, lantern and finial use the same survey axis.
  for(const [i,[lo,hi,r,R]] of layout.dome.entries()){
    if(i>13)continue;
    const geo=new THREE.CylinderGeometry(R,r,hi-lo,72,1,i>=5);
    g.add(geo,i===2?k.cladding:i<5?k.stone:patina,[0,(lo+hi)/2,0]);
    if(i>=5&&i<15)g.add(new THREE.TorusGeometry(R,.041,4,72).rotateX(Math.PI/2),k.alloy,[0,hi,0]);
  }
  for(const [lo,hi,r,R] of [[198.62,199.07,3.36,3.36],[199.07,201.05,2.451,2.337],
    [201.05,201.37,2.87,2.83],[201.37,202.17,2.72,2.17],[202.17,202.81,2.17,.944],[202.81,203,.944,.53]]){
    g.add(new THREE.CylinderGeometry(R,r,hi-lo,32),hi<201.1?patina:k.alloy,[0,(lo+hi)/2,0]);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=2.477*Math.cos(a),z=2.477*Math.sin(a);
    trim.strut([x,199,z],[x,201.08,z],.18);
  }
  granite.chain(layout.drum.map(([a])=>[a[0]*1.026,174.19,a[2]*1.026]),.482,4,true,.472);
  for(const [i,[a,b]] of (layout.drum as Vec3[][]).entries()){
    granite.strut(a,b,i%3===0?1.469:.59,10);
    if(i%3===0)k.lamp.strut([a[0]*1.044,a[1],a[2]*1.044],[b[0]*1.044,b[1],b[2]*1.044],.078);
  }
  for(const [i,rib] of (layout.ribs as Vec3[][]).entries()){
    trim.chain(rib.slice(0,-1),i%3===0?.243:.099,4);
    if(i%3===0)k.lamp.chain(rib.slice(0,-1).map(([x,y,z])=>[x*1.009,y+.076,z*1.009]),.058);
  }
  return k.assemble();
}
