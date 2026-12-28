import * as THREE from 'three';
import { type Atelier, type Mat, pi, both } from './space-shanghai-bund-33-hall-kit';
import type { Vec3 } from './space-state';

// Crystal drops are cut solids on continuous scalloped chains. For the
// principal fitting only, a second tier rises to the ceiling medallion.
export function chandelier(k:Atelier,x:number,h:number,z:number,scale:number,arms:number,grand=false) {
  const {m,disc,place,mark,thread,turn,add,tube}=k;
  place(x,h,z,0,()=>{
    const bottom=-1.69*scale,top=-.49*scale;
    disc(m.plaster,0,-.04,0,.572*scale,.08,.572*scale,1,24);
    disc(m.gold,0,-.084,0,.403*scale,.025,.403*scale,.86,20);
    disc(m.walnut,0,-.097,0,.285*scale,.038,.285*scale,.8,14);
    thread(m.gold,[0,-.08,0],[0,bottom,0],.056*scale);
    turn(m.crystal,0,bottom,0,[[.045,-.18],[.14,-.108],[.239,.041],[.137,.158],
      [.083,.283],[.138,.462],[.051,.617],[.094,.802],[.027,.931]].map(([a,b])=>[a*scale,b*scale]),1,12);
    for(const y of [bottom+.045*scale,top])disc(m.gold,0,y,0,.251*scale,.044*scale,.251*scale,.83,16);
    mark(m.crystal,0,bottom-.23*scale,0,.077*scale,.135*scale,.077*scale);
    // A continuous chain shares joints between spans and closes into
    // the candle cups. No buried end caps between adjoining lengths.
    const chain=(points:Vec3[],r:number,n=3)=>{
      const curve=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)));
      add(m.gold,new THREE.TubeGeometry(curve,points.length-1,r,n,false));
    };
    const path:Vec3[]=[[.13,.081,0],[.391,.213,0],[.653,.137,0],[.83,.153,0],[.885,.326,0]];
    for(let i=0;i<arms;i++)place(0,bottom,0,2*pi*i/arms,()=>{
      const d=.885*scale,y=.332*scale;
      if(grand)tube(m.gold,path.map(([x,y,z])=>[x*scale,y*scale,z]),.017*scale,7);
      else chain(path.map(([u,v])=>[u*scale,v*scale,0]),.019*scale,4);
      add(m.gold,new THREE.CylinderGeometry(.091*scale,.073*scale,.056*scale,6,1,true),d,y);
      add(m.silk,new THREE.CylinderGeometry(.024*scale,.026*scale,.159*scale,6,1,true),d,y+.096*scale);
      mark(m.wick,d,y+.213*scale,0,.048*scale,.095*scale,.048*scale);
      const drop=(u:number,v:number,w:number,l:number)=>mark(m.crystal,u,v,w,.035*scale,l*scale,.035*scale);
      drop(.656*scale,.022*scale,0,.126);
      const a=2*pi/arms;
      const station=(t:number):Vec3=>[d*(1-t+t*Math.cos(a)),scale*(.325-.213*4*t*(1-t)),t*d*Math.sin(a)];
      const n=grand?6:3;
      chain(Array.from({length:n+1},(_,j)=>station(j/n)),.006*scale);
      for(let j=0;j<n;j++) {
        const a=station(j/n),b=station((j+1)/n);
        drop((a[0]+b[0])/2,(a[1]+b[1])/2-.075*scale,(a[2]+b[2])/2,.082+((j+1)%2)*.02);
      }
      if(grand) {
        const loop=(u:number):Vec3=>[scale*(.196+.689*u),scale*(1.207-.878*u-.176*4*u*(1-u)),0];
        chain(Array.from({length:6},(_,j)=>loop(j/5)),.007);
        for(let j=0;j<5;j++){
          const [a,b]=loop(j/5);drop(a,b-.05*scale,0,.067);
        }
        mark(m.crystal,.202*scale,1.288*scale,0,.067*scale,.149*scale,.064*scale);
      }
    });
  });
}

export function pilasters(k:Atelier) {
  const {m,bar,place,turn,thread,tube}=k;
  bar(m.plaster,-1.237,4.084,3.292,7.583,.616,.638);
  bar(m.walnut,-1.237,3.824,3.292,7.62,.103,.735);
  bar(m.gold,-1.237,3.912,3.292,7.609,.042,.713);
  for(const x of [-4.378,1.905])place(x,0,3.292,0,()=>{
    bar(m.shale,0,.107,0,.623,.22,.62);
    bar(m.shell,0,.259,0,.565,.107,.566);
    turn(m.shell,0,0,0,[[.256,.298],[.271,.341],[.237,.416],[.219,.56],[.181,3.177],
      [.192,3.296],[.21,3.342],[.204,3.412],[.271,3.503],[.261,3.61]],1,14);
    bar(m.walnut,0,3.702,0,.654,.147,.662);
    bar(m.gold,0,3.616,0,.697,.038,.705);
    for(let i=0;i<12;i++) {
      const a=i*pi/6;
      thread(m.linen,[.215*Math.sin(a),.569,.215*Math.cos(a)],
        [.18*Math.sin(a),3.16,.18*Math.cos(a)],.019);
    }
    for(const s of both)for(const t of both) {
      const spiral:Vec3[]=Array.from({length:13},(_,j)=>{
        const a=j*.757,r=.129-.009*j;
        return [s*(.238+r*Math.sin(a)),3.463+r*Math.cos(a),.249*t];
      });
      tube(m.gold,spiral,.023,12);
      bar(m.maple,s*.219,3.475,t*.194,.211,.21,.083);
    }
  });
}

// Original landscapes. The published subject of the private collection
// is Lake Geneva. Vary the shoreline, season and light between rooms.
export function lake(k:Atelier,x:number,y:number,z:number,angle:number,w:number,h:number,scene:'sails'|'fountain'|'evening'='sails') {
  const {bar,trim,m,place,add}=k;
  place(x,y,z,angle,()=>{
    bar(m.walnut,0,0,-.047,w+.058,h+.058,.098);
    bar(m.grey,0,0,0,w,h,.052);
    trim(m.walnut,0,0,.02,w+.179,h+.179,.108,.111);
    trim(m.gold,0,0,.083,w+.118,h+.118,.046,.031);
    trim(m.gold,0,0,.061,w-.032,h-.032,.032,.049);
    const layer=(mat:Mat,points:number[][],depth:number)=>{
      const shape=new THREE.Shape(points.map(([u,v])=>new THREE.Vector2(u*w,v*h)));
      add(mat,new THREE.ShapeGeometry(shape),0,0,depth);
    };
    if(scene==='evening') {
      layer(m.maple,[[-.479,.474],[.479,.474],[.479,.161],[.307,.201],[.105,.244],[-.318,.166],[-.479,.216]],.031);
      layer(m.ochre,[[-.479,.281],[.479,.304],[.479,.098],[.153,.075],[-.222,.081],[-.479,.112]],.032);
      add(m.silk,new THREE.CircleGeometry(.083*h,16),-.228*w,.136*h,.0328);
      layer(m.aqua,[[-.479,.152],[-.381,.188],[-.314,.092],[-.253,.111],[-.133,.044],[.038,.125],
        [.103,.079],[.237,.21],[.479,.147],[.479,-.033],[-.479,-.036]],.034);
      for(let j=0;j<8;j++)k.plane(j%2?m.maple:m.ochre,(-.225+.027*Math.cos(6*j))*w,(-.067-j*.047)*h,
        .036,(.121-.011*j)*w,.019*h);
      layer(m.wenge,[[.479,-.472],[.479,.224],[.369,.202],[.224,.036],[.117,.014],[.292,-.081],
        [.201,-.153],[.323,-.271],[-.099,-.471]],.038);
      for(const [u,v,a] of [[.124,-.355,1],[.211,-.326,.59],[.283,-.272,.82]]) {
        layer(m.aqua,[[u-.034,v],[u+.034,v],[u+.019,v+.24*a],[u+.021,v+.203*a],
          [u,v+.443*a],[u-.019,v+.172*a],[u-.013,v+.18*a]],.039);
      }
      return;
    }
    if(scene==='fountain') {
      layer(m.silk,[[-.479,.474],[.479,.474],[.479,.184],[.158,.126],[-.105,.225],[-.479,.18]],.031);
      layer(m.aqua,[[-.479,.026],[-.359,.118],[-.308,.079],[-.218,.184],[-.091,.062],[.082,.132],
        [.175,.11],[.281,.157],[.479,.048],[.479,-.018],[-.479,-.027]],.032);
      layer(m.silk,[[-.252,.141],[-.218,.184],[-.127,.104],[-.22,.145]],.033);
      layer(m.maple,[[-.478,-.013],[-.212,-.012],[-.138,-.044],[-.006,-.063],[-.176,-.077],[-.478,-.072]],.034);
      for(let i=0;i<4;i++) {
        const u=(-.41+i*.065)*w, ht=h*(.082+.03*Math.sin(2*i));
        k.plane(i%2?m.ochre:m.silk,u,-.03*h+.5*ht,.0348,.053*w,ht);
        k.plane(m.wenge,u,-.03*h+ht,.0358,.051*w,.007*h);
      }
      layer(m.wenge,[[-.479,-.476],[-.479,-.196],[-.278,-.236],[-.201,-.316],[.156,-.478]],.036);
      layer(m.silk,[[.238,-.164],[.228,.113],[.187,.278],[.155,.195],[.175,.237],[.219,.108],[.23,-.164]],.037);
      layer(m.silk,[[.149,-.157],[.213,-.139],[.229,-.156],[.266,-.147],[.326,-.17],[.215,-.174]],.038);
      for(let i=0;i<6;i++)k.plane(i%2?m.aqua:m.silk,(.232+.017*Math.cos(i*7))*w,(-.204-i*.042)*h,.039,
        (.127-.016*i)*w,.009*h);
      return;
    }
    layer(m.silk,[[-.479,.474],[.479,.474],[.479,.148],[.294,.191],[.142,.206],[-.131,.159],[-.479,.216]],.031);
    layer(m.aqua,[[-.479,.113],[-.319,.208],[-.188,.137],[-.119,.187],[.059,.083],[.203,.123],
      [.334,.288],[.479,.112],[.479,-.011],[-.479,-.021]],.032);
    layer(m.silk,[[.223,.147],[.334,.288],[.422,.181],[.31,.225]],.033);
    layer(m.wenge,[[-.478,-.471],[-.477,.068],[-.261,-.031],[-.188,-.141],[-.311,-.224],
      [-.091,-.352],[.097,-.476]],.035);
    layer(m.maple,[[.012,-.177],[.299,-.177],[.191,-.204],[.089,-.206]],.037);
    layer(m.silk,[[.136,.069],[.151,-.164],[.034,-.159]],.04);
    layer(m.silk,[[.159,.011],[.164,-.152],[.257,-.161]],.043);
    for(let j=0;j<7;j++)k.plane(j%2?m.aqua:m.silk,(.169+.042*Math.sin(j))*w,(-.239-j*.029)*h,.042,(.19-j*.018)*w,.008);
  });
}

export function bouquet(k:Atelier,x:number,y:number,z:number,scale=1) {
  const {place,m,turn,thread,add,disc}=k;
  place(x,y,z,0,()=>{
    const s=scale;
    turn(m.shell,0,0,0,[[.09,.002],[.121,.028],[.165,.19],[.102,.264],[.112,.302],[.089,.302],[.08,.259]]
      .map(([a,b])=>[a*s,b*s]),1,10);
    disc(m.gold,0,.292*s,0,.115*s,.015*s,.115*s,1,10);
    for(let i=0;i<11;i++){
      const a=i*2.4,b=i%3===0?.115:.213,dx=s*b*Math.cos(a),dz=s*b*Math.sin(a);
      const height=s*(.693-.761*b+.054*Math.sin(a*4));
      thread(m.leaf,[dx*.127,.235*s,dz*.127],[dx,height,dz],.012*s);
      add(m.leaf,new THREE.OctahedronGeometry(1).scale(.066*s,.11*s,.031*s).rotateZ(.69).rotateY(-a),dx,height-.078*s,dz);
      add(i%3?m.petal:m.silk,new THREE.IcosahedronGeometry(1).scale(.087*s,.073*s,.093*s),dx,height,dz);
    }
  });
}

export function shade(k:Atelier,x:number,y:number,z:number) {
  const {m,turn,disc,bar}=k;
  disc(m.shale,x,y+.028,z,.105,.056,.105,.74,9);
  bar(m.gold,x,y+.245,z,.031,.49,.031);
  turn(m.glow,x,y,z,[[.171,.361],[.184,.376],[.108,.593],[.097,.609]],1,10);
  disc(m.silk,x,y+.381,z,.173,.008,.173,1,10);
  disc(m.gold,x,y+.608,z,.114,.018,.114,.9,10);
}
