import { box, mesh, rod } from '../vessels/kit';
import type { RoadKit, XYZ } from './kit';
import { axisY, collar, pipe, pivot, plate, tau, turned, type Finishes } from './t-engine-geometry';

const fanY=1.218, crankPulley=.086, fanPulley=.09;

function fan(k:RoadKit,f:Finishes,at:XYZ,r:number,count:number,ratio:number) {
  const housing=k.part('radiator');
  const rotor=pivot(housing,...at);
  const segments=k.ride ? 18 : 48;
  k.motion(rotor,'crank',ratio,[0,0,1]);
  // Sweep and pitch change along the blade so its silhouette survives both
  // front views of the cooler and a side view of the lifted-out fan pack.
  const blade=plate([[.22,-.085],[.38,-.089],[.7,-.042],[.958,.046],[.987,.094],
    [.956,.256],[.923,.286],[.57,.147],[.2,.105]],.023,k.ride ? 0 : .005);
  const v=blade.attributes.position;
  for(let i=0;i<v.count;i++) {
    const u=v.getX(i),w=v.getY(i);
    // At +X the blade moves up. Its leading edge faces the grille (-Z)
    // so both fans move air aft through the cooler, towards the engine.
    v.setXYZ(i,u*r,w*r,(v.getZ(i)-(w-.13*u*u)*(.82-.39*u))*r);
  }
  blade.computeVertexNormals();
  for(let i=0;i<count;i++) mesh(rotor,k.black,blade).rotation.z=i*tau/count;
  collar(housing,k.black,at,r*1.047,r*1.011,r*.235,segments);
  rod(rotor,f.steel,[0,0,-.136*r],[0,0,.136*r],r*.255,segments);
  if(k.ride) return;
  for(const side of [-1,1]) {
    collar(housing,f.steel,[at[0],at[1],at[2]+side*.113*r],r*1.063,r*1.038,.023*r,segments);
    for(let i=0;i<6;i++) {
      const x=.185*r*Math.cos(i*tau/6),y=.185*r*Math.sin(i*tau/6);
      rod(rotor,k.alloy,[x,y,side*.135*r],[x,y,side*.17*r],r*.026,6);
    }
  }
}

function beltDrive(k:RoadKit,f:Finishes) {
  const block=k.part('block');
  const z=-1.551;
  const pulleys=[
    {x:0,y:axisY,r:crankPulley},{x:.199,y:1.225,r:.044},
    {x:0,y:fanY,r:fanPulley},{x:-.189,y:1.183,r:.052},
  ];
  // Exact external tangents meet the pulleys without gaps at the shoulders.
  const tangent=pulleys.map(({x,y,r},i)=>{
    const next=pulleys[(i+1)%pulleys.length];
    const dx=next.x-x,dy=next.y-y;
    const a=Math.atan2(dy,dx)-Math.acos((r-next.r)/Math.hypot(dx,dy));
    const c=Math.cos(a),s=Math.sin(a);
    const u=dx+(next.r-r)*c,v=dy+(next.r-r)*s;
    box(block,k.rubber,[x+r*c+u/2,y+r*s+v/2,z],[Math.hypot(u,v),.006,.028],[0,0,Math.atan2(v,u)]);
    return a;
  });
  for(const [i,{x,y,r}] of pulleys.entries()) {
    const rotor=pivot(block,x,y,z);
    k.motion(rotor,'crank',pulleys[0].r/r,[0,0,1]);
    rod(rotor,f.steel,[0,0,-.018],[0,0,.018],r-.002,28);
    rod(rotor,k.black,[0,0,-.021],[0,0,-.018],r*.79,24);
    rod(rotor,k.alloy,[0,0,-.028],[0,0,-.021],.015,6);
    const a=tangent[(i+pulleys.length-1)%pulleys.length];
    const wrap=turned(block,k.rubber,[x,y,z],[[r-.003,-.014],[r+.003,-.014],[r+.003,.014],
      [r-.003,.014],[r-.003,-.014]],16,true,(tangent[i]-a+tau)%tau);
    wrap.rotation.set(Math.PI/2,0,a+Math.PI/2,'ZXY');
    for(let j=0;j<6;j++) {
      const u=r*.55*Math.cos(j*tau/6),v=r*.55*Math.sin(j*tau/6);
      rod(rotor,f.steel,[u,v,-.025],[u,v,-.02],r*.073,6);
    }
    if(i>0) rod(block,k.paint,[x,y,-1.535],[x,y,-1.466],r*.79,20);
  }
  rod(block,k.alloy,[0,fanY,-1.644],[0,fanY,-1.568],.029,20);
  // Slotted alternator shell, copper windings and rear cap.
  rod(block,f.bronze,[.199,1.225,-1.49],[.199,1.225,-1.363],.059,22);
  for(const z of [-1.484,-1.372])
    rod(block,k.alloy,[.199,1.225,z-.014],[.199,1.225,z+.014],.075,24);
  for(let j=0;j<18;j++) {
    const a=tau*j/18;
    box(block,k.alloy,[.199+.068*Math.cos(a),1.225+.068*Math.sin(a),-1.43],[.014,.012,.103],[0,0,a]);
  }
  box(block,k.paint,[-.163,1.167,-1.437],[.099,.1,.094]);
}

export function cooling(k:RoadKit,f:Finishes) {
  const core=k.part('radiator');
  box(core,k.black,[0,1.194,-1.797],[.652,.709,.094]);
  for(const s of [-1,1]) {
    box(core,f.steel,[s*.348,1.195,-1.799],[.055,.734,.109]);
    box(core,k.black,[0,1.194+s*.365,-1.798],[.729,.038,.119]);
    box(core,f.green,[s*.244,.817,-1.77],[.084,.057,.131]);
  }
  if(k.ride) return;
  beltDrive(k,f);
  for(const s of [-1,1]) {
    for(let i=-27;i<=27;i++)
      box(core,f.steel,[i*.0117,1.194,-1.797+s*.048],[.003,.69,.004]);
    for(let i=-31;i<=31;i++)
      box(core,f.steel,[0,1.194+i*.011,-1.797+s*.049],[.652,.002,.004]);
    for(let i=0;i<9;i++) {
      const y=.867+i*.082;
      rod(core,k.alloy,[s*.348,y,-1.859],[s*.348,y,-1.844],.008,6);
    }
  }
  rod(core,k.accent,[-.249,1.573,-1.799],[-.249,1.596,-1.799],.031,12);
  fan(k,f,[0,fanY,-1.677],.302,9,crankPulley/fanPulley);
  fan(k,f,[.147,1.383,-1.886],.141,7,1.5);
  for(let j=0;j<4;j++) {
    const a=Math.PI/4+tau*j/4;
    rod(core,k.black,[.147,1.383,-1.913],
      [.147+.15*Math.cos(a),1.383+.15*Math.sin(a),-1.913],.007,8);
    const u=.326*Math.cos(a),v=.326*Math.sin(a);
    box(core,f.steel,[u,fanY+v,-1.705],[.034,.024,.101],[0,0,a]);
  }
  pipe(core,k.rubber,[[-.173,1.555,-1.79],[-.193,1.555,-1.634],
    [-.171,1.458,-1.59],[-.123,1.416,-1.475]],.028,true,k.alloy);
  pipe(core,k.rubber,[[.286,.902,-1.786],[.293,.907,-1.645],
    [.222,.911,-1.55],[.136,.984,-1.444]],.028,true,k.alloy);
}
