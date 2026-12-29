import * as THREE from 'three';
import { box, mesh, rod } from '../vessels/kit';
import type { RoadKit } from './kit';
import { collar, cylinders, pipe, pivot, plate, tau, turned, type Finishes } from './t-engine-geometry';

const x=.285,y=1.23,cold=-1.154,hot=-1.011;

// A snail housing grows towards the tangential outlet. The compressor and
// turbine have opposite hands and share the centre bearing and impeller shaft.
function volute(parent:THREE.Group,mat:THREE.Material,z:typeof hot|typeof cold,detail:boolean) {
  const sections=detail ? 42 : 15, sides=detail ? 14 : 7;
  const path=new THREE.CatmullRomCurve3(Array.from({length:33},(_,i)=>{
    // Exhaust enters the wide end at -X travelling down. At +X the
    // compressor discharges upwards, with both flows turning about +Z.
    const sweep=tau*(1-i/32);
    const a=z===hot ? Math.PI+sweep : -sweep;
    const r=.053+.029*i/32;
    return new THREE.Vector3(x+r*Math.cos(a),y+r*Math.sin(a),z);
  }));
  const scroll=new THREE.TubeGeometry(path,sections,1,sides);
  const pos=scroll.getAttribute('position');
  const normal=scroll.getAttribute('normal');
  for(let i=0;i<=sections;i++) {
    const center=path.getPointAt(i/sections);
    const r=.016+.022*i/sections;
    for(let j=0;j<=sides;j++) {
      const v=i*(sides+1)+j;
      pos.setXYZ(v,center.x+r*normal.getX(v),center.y+r*normal.getY(v),z+r*normal.getZ(v));
    }
  }
  scroll.computeVertexNormals();
  mesh(parent,mat,scroll);
}

function variableTurbo(k:RoadKit,f:Finishes) {
  const turbo=k.part('turbo'),detail=!k.ride;
  volute(turbo,k.alloy,cold,detail);
  volute(turbo,f.iron,hot,detail);
  rod(turbo,f.steel,[x,y,cold+.013],[x,y,hot-.016],.049,detail ? 28 : 10);
  turned(turbo,k.alloy,[x,y,cold],[
    [.036,-.065],[.045,-.065],[.047,-.059],[.043,-.05],[.045,-.031],
    [.067,-.017],[.071,.012],[.059,.026],[.038,.024],[.036,-.065],
  ],detail ? 32 : 12,true);
  rod(turbo,f.iron,[x,y,hot-.025],[x,y,hot+.049],.059,detail ? 24 : 10);
  // Intake hose belongs to the filter so removing that assembly reveals the wheel.
  if(detail) {
    rod(turbo,k.black,[x,y,cold-.001],[x,y,cold+.018],.036,24);
    const shaft=pivot(turbo,x,y,cold);
    k.motion(shaft,'crank',9,[0,0,1]);
    turned(shaft,f.steel,[0,0,0],[[0,-.064],[.006,-.063],[.009,-.055],
      [.013,-.042],[.026,-.024],[.035,-.02],[.035,-.002],[0,-.002]],24,true);
    // Keep the pitched, bevelled tip inside the 36 mm inlet radius.
    const vane=plate([[.007,-.001],[.007,.003],[.016,.009],[.03,.012],[.032,.009],
      [.028,.01],[.018,.006]],.022,.00045);
    for(let i=0;i<12;i++) {
      const blade=pivot(shaft,0,0,-.053+(i%2)*.007);
      blade.rotation.z=tau*i/12;
      mesh(blade,k.alloy,vane).rotation.y=-.34;
    }
    for(const z of [cold+.029,hot-.032]) {
      rod(turbo,f.bronze,[x,y,z-.004],[x,y,z+.004],.058,24);
      for(let i=0;i<8;i++) {
        const a=tau*i/8,u=x+.053*Math.cos(a),v=y+.053*Math.sin(a);
        rod(turbo,f.steel,[u,v,z-.008],[u,v,z+.008],.005,6);
      }
    }
    box(turbo,f.steel,[.334,1.121,-1.056],[.094,.054,.127],[0,0,.24]);
    box(turbo,k.black,[.334,1.104,-1.056],[.081,.048,.115],[0,0,.24]);
    rod(turbo,k.alloy,[.31,1.138,-1.079],[.297,1.198,-1.091],.013,10);
    rod(turbo,k.alloy,[.371,1.124,-1.019],[.356,1.221,-1.012],.006,8);
    for(const z of [-1.103,-1.009]) {
      rod(turbo,k.alloy,[.366,1.131,z],[.386,1.136,z],.008,6);
      rod(turbo,f.steel,[.357,1.13,z],[.31,1.184,z],.008,8);
    }
    pipe(turbo,f.bronze,[[.273,1.262,-1.079],[.251,1.31,-1.079],
      [.167,1.295,-1.079],[.128,1.274,-1.085]],.007,true,f.steel);
    pipe(turbo,f.steel,[[.27,1.193,-1.082],[.243,1.146,-1.096],
      [.185,1.118,-1.134],[.13,1.104,-1.134]],.014,true,k.alloy);
  }
  // Exhaust ports, collector, turbine inlet and jacketed pipe to the A-post stack.
  rod(turbo,f.iron,[.197,1.371,-1.411],[.197,1.371,-.659],.032,detail ? 18 : 10);
  if(detail) for(const z of [-1.405,-1.208,-1.064,-.957,-.862,-.666])
    collar(turbo,f.iron,[.197,1.371,z],.036,.03,.013,18);
  for(const z of cylinders) {
    pipe(turbo,f.iron,[[.128,1.408,z],[.163,1.407,z],[.19,1.389,z],[.197,1.371,z]],.024,detail);
    if(detail) {
      box(turbo,f.steel,[.145,1.407,z],[.012,.071,.084]);
      for(const dz of [-.033,.033])
        rod(turbo,k.alloy,[.151,1.406,z+dz],[.157,1.406,z+dz],.006,6);
    }
  }
  pipe(turbo,f.iron,[[.197,1.371,hot],[.205,1.319,hot],[.203,y,hot]],.038,detail,f.steel);
  pipe(turbo,f.steel,[[x,y,hot+.038],[x,y,-.677],[x,y,-.59],[.336,y,-.534],[.44,y,-.534]],.045,detail,k.alloy);
  rod(turbo,f.steel,[x,y,-.93],[x,y,-.631],.08,detail ? 24 : 10);
  if(detail) {
    for(const z of [-.928,-.876,-.689,-.635])
      rod(turbo,k.alloy,[x,y,z-.007],[x,y,z+.007],.083,24);
    for(let i=0;i<10;i++) {
      const a=tau*i/10,u=x+.08*Math.cos(a),v=y+.08*Math.sin(a);
      rod(turbo,f.steel,[u,v,-.848],[u,v,-.717],.004,6);
    }
  }
  pipe(turbo,k.rubber,[[x+.082,y,cold],[.367,1.331,cold],[.36,1.417,-1.203],
    [.348,1.447,-1.361],[.345,1.447,-1.783]],.038,detail,k.alloy);
}

// Deere MY22 6R 165/185 replacement parts guide, items 5–6. PowerCore
// AL215053 has an obround face in a rectangular frame. The safety element
// AL215054 remains on the clean side while the primary is withdrawn.
function airCleaner(k:RoadKit,f:Finishes) {
  const air=k.part('intake'),body=pivot(air,-.177,1.603,-1.262);
  body.rotation.z=-.34;
  const cover=pivot(body,-.214,.097,0),slide=pivot(body,0,0,0);
  cover.name='Air cover';
  slide.name='Air cartridge';
  // Leave room for the side grille first. Reversing the same pose seats
  // the element before the lid closes, even during an interrupted opening.
  k.animate(cover,p=>{ cover.rotation.z=-2.18*THREE.MathUtils.smoothstep(p.open,.42,.77); });
  k.animate(slide,p=>{ slide.position.x=-.151*THREE.MathUtils.smoothstep(p.open,.74,.99); });

  // Moulded tray and two fixed guides, inclined over the front mudguard.
  box(body,k.black,[.002,0,0],[.028,.182,.361]);
  box(body,f.iron,[-.017,0,0],[.009,.149,.333]);
  for(let i=-17;i<=17;i++) box(body,f.bronze,[-.024,0,i*.009],[.007,.137,.004]);
  for(const s of [-1,1]) {
    box(body,k.black,[-.1,.091*s,0],[.203,.011,.364]);
    box(body,k.black,[-.099,0,.177*s],[.203,.176,.012]);
    box(body,f.steel,[-.116,.086*s,0],[.167,.006,.228]);
    const z=s*.116;
    box(body,f.steel,[-.037,-.106,z],[.056,.019,.024]);
    rod(body,f.steel,[-.024,-.11,z],[.016,-.164,z],.009,8);
    rod(body,k.alloy,[-.069,-.108,z],[-.062,-.108,z],.007,6);
    // Separate hinge knuckles on either side of the broad pull handle.
    collar(body,f.steel,[-.214,.097,.135*s],.009,.0045,.052,12);
    box(body,f.steel,[-.205,.088,.135*s],[.017,.007,.042]);
    rod(cover,k.black,[0,0,.055*s],[0,0,.108*s],.011,12);
    rod(cover,k.alloy,[0,0,.108*s],[0,0,.163*s],.004,10);
    box(cover,k.black,[-.012,-.09,s*.178],[.015,.173,.009]);
  }
  box(cover,k.black,[-.009,-.101,0],[.012,.181,.353]);
  for(let i=-4;i<=4;i++) box(cover,k.rubber,[-.016,-.089,i*.036],[.005,.131,.009]);
  box(cover,k.accent,[-.017,-.16,0],[.009,.022,.083]);
  box(cover,k.black,[-.022,-.157,0],[.002,.006,.055]);

  // Extrude the two nested racetracks along the direction of extraction.
  // The grille uses open diagonal ribs so the blue fluted media catches light.
  const blue=new THREE.MeshStandardMaterial({color:0x2e92ce,roughness:.76});
  const core=(mat:THREE.Material,r:number,start:number,end:number)=>{
    const shape=new THREE.Shape();
    shape.absarc(.086,0,r,-Math.PI/2,Math.PI/2,false);
    shape.absarc(-.086,0,r,Math.PI/2,Math.PI*1.5,false);
    shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:end-start,bevelEnabled:false,curveSegments:12});
    mesh(slide,mat,geo.rotateY(-Math.PI/2)).position.x=-start;
  };
  core(k.rubber,.075,.03,.055);
  core(blue,.068,.055,.181);
  core(k.black,.076,.169,.187);
  core(blue,.064,.187,.189);
  for(const y of [-.079,.079]) box(slide,k.black,[-.112,y,0],[.172,.005,.31]);
  for(const s of [-1,1]) {
    box(slide,k.black,[-.112,0,.162*s],[.172,.156,.009]);
    for(let i=0;i<7;i++) box(slide,k.rubber,[-.045-i*.022,0,.168*s],[.007,.14,.003]);
  }
  for(let i=-12;i<=12;i++) {
    const z=i*.012,half=Math.sqrt(.064**2-Math.max(0,Math.abs(z)-.086)**2);
    box(slide,f.steel,[-.19,0,z],[.002,half*2,.002]);
    if(i%2===0 && Math.abs(i)<11)
      rod(slide,k.black,[-.192,-.061,z-.012],[-.192,.061,z+.012],.0025,6);
  }
  for(const y of [-.058,0,.058])
    box(slide,k.black,[-.195,y,0],[.005,.006,y?.225:.311]);
}

function intake(k:RoadKit,f:Finishes) {
  const air=k.part('intake'),detail=!k.ride;
  airCleaner(k,f);
  rod(air,k.black,[-.188,1.603,-1.438],[-.188,1.603,-1.469],.048,20);
  pipe(air,k.rubber,[[-.188,1.603,-1.464],[-.188,1.593,-1.512],[-.16,1.565,-1.56],
    [.181,1.565,-1.56],[x,1.51,-1.492],[x,1.371,-1.361],[x,y,-1.289],[x,y,cold-.065]],.043,detail,k.alloy);
  if(detail) for(let i=0;i<7;i++) {
    const u=-.13+i*.014;
    rod(air,k.black,[u,1.565,-1.56],[u+.007,1.565,-1.56],.046,20);
  }
  // Return from the charge air cooler to the long plenum and six inlet ports.
  pipe(air,f.steel,[[-.346,1.374,-1.78],[-.346,1.37,-1.585],[-.292,1.38,-1.504],
    [-.222,1.4,-1.448],[-.222,1.4,-1.34]],.041,detail,k.alloy);
  rod(air,f.green,[-.222,1.4,-1.43],[-.222,1.4,-.64],.048,detail ? 24 : 10);
  for(const z of cylinders) {
    rod(air,k.paint,[-.224,1.4,z],[-.136,1.403,z],.033,detail ? 16 : 8);
    if(!detail) continue;
    box(air,f.green,[-.146,1.405,z],[.016,.084,.087]);
    collar(air,k.paint,[-.222,1.4,z],.052,.044,.012,16);
    for(const dz of [-.036,.036])
      rod(air,k.alloy,[-.159,1.433,z+dz],[-.152,1.433,z+dz],.006,6);
  }
}

export function induction(k:RoadKit,f:Finishes) {
  variableTurbo(k,f);
  intake(k,f);
}
