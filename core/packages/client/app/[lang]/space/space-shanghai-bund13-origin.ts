import * as THREE from 'three';
import { cx,cz,floor,octagon,type Kit } from './space-shanghai-bund13-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Small cut strokes on the mirrored rim, read from the doors. There is no
// degree sign in the shared storefront font, so both rings are drawn here.
function inscription(k: Kit,y:number) {
  const glyphs: Record<string,Plan[]> = {
    '1':[[[.07,.77],[.33,1],[.33,0]]],
    '2':[[[0,.79],[.056,.926],[.17,1],[.415,1],[.538,.93],[.589,.78],
      [.57,.632],[.478,.509],[.013,.053],[.013,.012],[.601,.012]]],
    '3':[[[.014,.864],[.159,.98],[.366,.996],[.504,.939],[.573,.799],
      [.551,.65],[.456,.55],[.24,.506],[.439,.497],[.562,.43],[.59,.266],
      [.548,.117],[.413,.017],[.169,.011],[.031,.108]]],
    '4':[[[.485,0],[.485,1],[0,.303],[.671,.303]]],
    '9':[[[.07,.035],[.237,.008],[.396,.068],[.514,.2],[.566,.397],[.561,.728],
      [.514,.889],[.404,.987],[.217,.992],[.087,.918],[.016,.749],[.029,.589],
      [.158,.46],[.331,.428],[.449,.478],[.555,.611]]],
    'N':[[[0,0],[0,1],[.64,0],[.64,1]]],
    'E':[[[.595,1],[.012,1],[.012,.012],[.595,.012]],[[0,.512],[.482,.512]]],
    "'":[[[.143,1],[.054,.743]]],
    '°':[Array.from({length:13},(_,i)=>[.141+.125*Math.cos(i*Math.PI/6),.869+.122*Math.sin(i*Math.PI/6)])],
  };
  const d=k.draw((u,v,z=0)=>[cx-u,y+z,cz-.64+v]);
  let x=-.295;
  for(const s of "31°14'N 121°29'E"){
    const width=s===' '?.049:s==="'"||s==='°'?.027:.0395;
    for(const path of glyphs[s]??[]) d.line(k.m.ivory,path.map(([a,b])=>[x+a*.044,.044*b]),.0025,.0015);
    x+=width;
  }
}

export function originLamp(k:Kit) {
  const {m,g,spin}=k;
  const slab=(r:number,l:number,h:number,mat:THREE.Material,inner=0)=>
    g.extrude({points:octagon(r,cx,cz),holes:inner?[octagon(inner,cx,cz)]:undefined},floor+l,h,mat);
  slab(.828,-.007,.037,m.black);
  slab(.809,.028,.109,m.milk);
  slab(.819,.135,.022,m.limestone,.689);
  slab(.802,.156,.029,m.milk,.706);
  slab(.705,.133,.019,m.silver);
  inscription(k,floor+.152);
  // Carved pedestal and a fluted shaft. Four projecting feet meet the
  // lower drum below the continuous astragal.
  spin(m.milk,cx,floor,cz,[
    [.251,.143],[.251,.198],[.233,.203],[.215,.245],[.205,.296],[.18,.39],
    [.157,.444],[.167,.46],[.167,.481],[.149,.493],[.146,.575],[.121,.592],
    [.126,.627],[.149,.638],[.149,.676],[.124,.701],[.124,.733],
    [.094,.773],[.077,1.407],[.088,1.442],[.104,1.451],[.108,1.497],
    [.147,1.531],[.154,1.563],[.198,1.61],[.201,1.661],[.257,1.669],
  ],24);
  for(let i=0;i<16;i++) {
    const t=i*Math.PI/8,c=Math.cos(t),s=Math.sin(t);
    g.beam([cx+.093*c,floor+.779,cz+.093*s],[cx+.078*c,floor+1.403,cz+.078*s],.009,m.ivory,.011,true);
  }
  for(let i=0;i<4;i++){
    const ang=i*Math.PI/2,s=Math.sin(ang),c=Math.cos(ang);
    const to=(u:number,v:number,t:number):Vec3=>[cx+c*u+s*t,floor+v,cz-s*u+c*t];
    const foot: Plan=[[.127,.159],[.473,.159],[.49,.197],[.485,.224],[.46,.248],[.462,.279],
      [.446,.346],[.39,.382],[.338,.372],[.295,.389],[.247,.464],[.226,.512],[.154,.549]];
    const shape=new THREE.Shape(foot.map(([x,y])=>new THREE.Vector2(x,y)));
    const carving=new THREE.ExtrudeGeometry(shape,{depth:.125,bevelEnabled:false});
    // Local +X points along the post arm. Flip by rotating the entire
    // profile as a solid to keep the sculpted end faces outwards.
    carving.translate(0,0,-.0625).rotateY(ang-Math.PI/2);
    g.add(carving,m.milk,[cx,floor,cz]);
    for(const sign of [-1,1]){
      const face=k.draw((u,v,h=0)=>to(sign*(.063+h),v,.385-sign*u));
      const scroll:Plan=Array.from({length:32},(_,j)=>{
        const a=j*.294,r=.079*(1-.024*j);
        return [Math.sin(a)*r,.286+Math.cos(a)*r];
      });
      face.line(m.limestone,scroll,.015,.004);
      face.disc(m.ivory,0,.286,.019,.019,.018);
    }
    g.add(new THREE.SphereGeometry(.057,10,6).scale(.71,.34,1.26),m.milk,to(0,.383,.35));
    const flower=k.draw((u,v,h=0)=>to(u,v,.477+h));
    for(let n=-3;n<=3;n++)flower.petal(m.milk,[0,.216],[.015*n,.313-.008*Math.abs(n)],.018,.004,.012);
    for(const h of [.255,.273])k.g.beam(to(-.064,h,.477),to(.064,h,.477),.009,m.limestone);
  }
  // The exhibition views show a very dark bronze shallow bowl, on a pale
  // stem. No self-lit globe or extra ceiling chandelier is added.
  spin(m.navy,cx,floor,cz,[[.123,1.634],[.212,1.672],[.257,1.727],[.397,1.789],
    [.463,1.851],[.495,1.874],[.489,1.902],[.453,1.914],[.453,1.991],
    [.511,2.016],[.524,2.054],[.492,2.07],[.472,2.063],[.442,2.021],
    [.408,1.933],[.282,1.882],[.161,1.865]],48);
  g.add(new THREE.CircleGeometry(.166,32).rotateX(-Math.PI/2),m.shadow,[cx,floor+1.865,cz]);
  for(let i=0;i<56;i++){
    const a=i*Math.PI/28;
    const point=(r:number,y:number): Vec3=>[cx+r*Math.sin(a),floor+y,cz+r*Math.cos(a)];
    if(i%7===0) {
      const arm=new THREE.BoxGeometry(.054,.151,.099).rotateY(a);
      g.add(arm,m.navy,point(.512,1.982));
      g.add(new THREE.CylinderGeometry(.022,.022,.111,8).rotateX(Math.PI/2).rotateY(a),m.caramel,point(.511,2.021));
    } else g.beam(point(.458,1.912),point(.458,1.997),.018,m.caramel,.016);
    if(i%2===0) g.beam(point(.218,1.673),point(.444,1.846),.018,m.navy,.026);
  }
}
