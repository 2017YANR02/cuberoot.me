import * as THREE from 'three';
import { localFace, ribbon } from './space-shanghai-block';
import { flat, pi, room, sequence, signs, type Dining } from './space-shanghai-bund05-kit';
import type { Vec3 } from './space-state';

function floor(k:Dining) {
  const {g,m,box}=k;
  // Finish on the existing Nissin roof slab. Its timber deck and zinc
  // door saddles stay with the host. A cut stone border surrounds the inlay.
  const x=(room.left+room.right)/2,z=room.rear/2;
  g.add(new THREE.PlaneGeometry(room.right-room.left+.068,room.rear+.036,48,48)
    .rotateX(-pi/2),m.marble,[x,0,z]);
  const cx=-.81,cz=3.177,w=4.209,d=4.958;
  g.add(new THREE.PlaneGeometry(w,d,32,36).rotateX(-pi/2),m.dark,[cx,.003,cz]);
  for (const s of signs) {
    box(flat,m.brass,[cx+s*(w/2+.029),.002,cz],[.011,.005,d+.068]);
    box(flat,m.brass,[cx,.002,cz+s*(d/2+.029)],[w+.046,.005,.011]);
    box(flat,m.dark,[cx+s*(w/2+.052),.002,cz],[.013,.006,d+.117]);
    box(flat,m.dark,[cx,.002,cz+s*(d/2+.052)],[w+.068,.006,.013]);
  }
  // Eight triangular petals around each polished floor star. They sit in
  // the slate inset only, leaving the lighter sofa aisle uninterrupted.
  const a=w/6,b=d/7;
  for (const i of sequence(6)) for (const j of sequence(7)) {
    const x=cx+(i-2.5)*a, z=cz+(j-3)*b;
    for (const q of sequence(4)) {
      const f=localFace(x,z,q*pi/2);
      for (const s of signs) {
        const p=[f(s*.012,.004,.013),f(s*.061,.004,.194),f(s*.013,.004,.323)];
        if (s>0) p.reverse();
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(p.flat(),3));
        geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,.5,0,1],2));
        geo.computeVertexNormals();
        g.add(geo,s>0 ? m.black : m.walnut);
      }
    }
  }
}

function northReturn(k:Dining) {
  const {m,box,plane,tube}=k;
  const left=localFace(room.left,0,-pi/2);
  const {lights,sideHalf}=room;
  // The pavilion's five north windows run in the reverse order. These
  // two blind boxes are mounted inside the preserved three-light sashes.
  let edge=0;
  for (const [i,z] of lights.entries()) {
    const lo=z-sideHalf, hi=z+sideHalf;
    plane(left,m.plaster,[-(edge+lo)/2,1.47,.009],lo-edge,2.94);
    plane(left,m.plaster,[-z,.265,.009],sideHalf*2,.53);
    plane(left,m.plaster,[-z,2.81,.009],sideHalf*2,.29);
    box(left,m.marble,[-z,.52,.063],[sideHalf*2+.15,.071,.165]);
    for (const hand of signs) {
      box(left,m.black,[-z+hand*(sideHalf-.041),1.602,.032],[.079,2.119,.047]);
      box(left,m.black,[-z+hand*sideHalf/3,1.592,.019],[.031,2.04,.034]);
    }
    for (const h of [.572,1.2417,1.9533,2.627])
      box(left,m.black,[-z,h,.021],[sideHalf*2-.086,.038,.032]);
    const hem=i===0 ? 2.093 : 1.882;
    box(left,m.walnut,[-z,2.713,.104],[1.663,.127,.215]);
    box(left,m.linen,[-z,(hem+2.687)/2,.088],[1.568,2.687-hem,.029]);
    for (const h of sequence(4)) {
      box(left,m.drape,[-z,hem+.043+h*.078,.137-.012*h],[1.578,.082,.051],.015,-.17);
    }
    box(left,m.black,[-z,hem,.12],[1.591,.033,.102]);
    tube(m.brass,[left(-z-.784,2.661,.162),left(-z-.802,1.483,.166),
      left(-z-.775,1.425,.162),left(-z-.738,1.486,.166),left(-z-.737,2.671,.162)],.005,20,4);
    edge=hi;
  }
  plane(left,m.plaster,[-(edge+room.rear)/2,1.47,.009],room.rear-edge,2.94);
  box(left,m.dark,[-room.rear/2,.066,.033],[room.rear,.132,.058]);
  box(left,m.brass,[-room.rear/2,.146,.045],[room.rear,.014,.05]);
}

function openedDoors(k:Dining) {
  const {m,box,plane}=k;
  const mid=room.bay, quarter=room.half/2;
  const top=2.865, header=2.274;
  for (const s of signs) {
    const x=mid+1.5*quarter*s;
    plane(flat,m.glass,[x,(header+.066)/2,0],quarter-.031,header-.066,3);
    box(flat,m.black,[mid+s*quarter,1.176,.008],[.048,2.217,.077]);
    box(flat,m.black,[mid+s*(room.half-.028),1.447,.01],[.055,2.815,.06]);
    for (const y of [.097,.976,1.919])
      box(flat,m.black,[x,y,.002],[quarter-.029,.039,.049]);
    // Paired leaves stand outside the threshold. Setting each hinge out
    // from the bronze stop keeps the moving pull clear of the fixed lite.
    const f=localFace(mid+s*(quarter-.032),-.046,s*(pi/2+.123));
    const w=quarter-.042, centre=-s*w/2;
    plane(f,m.glass,[centre,1.168,0],w-.064,2.056,3);
    for (const dx of signs) {
      const at=centre+dx*(w/2-.023);
      box(f,m.black,[at,1.168,0],[.047,2.167,.069]);
      box(f,m.brass,[at,1.161,.037],[.01,2.088,.009]);
    }
    for (const y of [.133,.976,1.919,2.211])
      box(f,m.black,[centre,y,0],[w-.079,y===.133 ? .099 : .048,.063]);
    for (const y of [.262,1.17,2.072])
      k.disc(m.brass,f(0,y,0),.026,.094,10);
    for (const door of signs) {
      const u=-s*(w-.092);
      box(f,m.brass,[u,1.166,door*.079],[.027,.56,.032],.008);
      for (const y of [.923,1.409]) box(f,m.brass,[u,y,door*.044],[.023,.023,.082]);
    }
  }
  plane(flat,m.glass,[mid,(top+header)/2,0],room.half*2-.041,top-header,4);
  for (const y of [header,2.827]) box(flat,m.black,[mid,y,0],[room.half*2,.064,.077]);
  for (const u of [-1,0,1]) box(flat,m.black,[mid+quarter*u,2.557,.001],[.036,.512,.051]);
}

function drapery(k:Dining) {
  const {m,box,g}=k;
  // The doorsills and iron exterior lights have their backs open in
  // nissinBund. Close those narrow returns, never the four view openings.
  box(flat,m.plaster,[0,1.418,.028],[.18,2.836,.088]);
  for (const h of signs) {
    box(flat,m.walnut,[h*.086,1.414,.074],[.026,2.728,.015]);
    box(flat,m.black,[-room.bay+h*(room.half-.032),1.418,.022],[.056,2.758,.053]);
    box(flat,m.black,[-room.bay+h*room.half/2,1.418,.019],[.034,2.758,.032]);
  }
  for (const y of [.103,.9757,1.9203,2.813])
    box(flat,m.black,[-room.bay,y,.022],[room.half*2-.071,y>1.8 ? .063 : .035,.042]);
  box(flat,m.black,[-room.bay,1.442,.026],[.054,2.755,.044]);
  box(flat,m.dark,[-room.bay,.061,.053],[room.half*2-.02,.119,.091]);
  for (const s of signs) {
    for (const t of signs) {
      const edge=(y:number):Vec3[]=>sequence(47).map(i=>{
        const w=(.347+(2.59-y)*.021), phase=i*pi/3;
        const u=3.065-(t===1 ? .265 : 0)-w*(i/46);
        return [s*u,y+.004*Math.sin(phase),.148+t*.043+Math.cos(phase)*.031+.015*Math.sin(3*y+i*.183)];
      });
      const mat=t===1 ? m.drape : m.linen;
      let lower=edge(.028);
      for (const h of [.124,.385,1.344,2.233,2.668]) {
        const upper=edge(h);
        ribbon(g,s>0 ? lower : upper,s>0 ? upper : lower,mat);
        lower=upper;
      }
    }
    box(flat,m.walnut,[s*2.802,2.522,.227],[.578,.18,.233]);
    box(flat,m.brass,[s*2.802,2.443,.351],[.578,.012,.018]);
  }

  // The photograph shows a dark, stepped lambrequin rather than a
  // horizontal pelmet. The line follows every second half-light.
  const edge:THREE.Vector2[]=[new THREE.Vector2(-3.106,2.452)];
  for (const i of sequence(6)) {
    const x=(i-2.5)*1.012;
    edge.push(new THREE.Vector2(x-.328,2.452),new THREE.Vector2(x-.243,2.568),
      new THREE.Vector2(x+.243,2.568),new THREE.Vector2(x+.328,2.452));
  }
  edge.push(new THREE.Vector2(3.096,2.452));
  const profile=new THREE.Shape([...edge,new THREE.Vector2(3.096,2.813),new THREE.Vector2(-3.106,2.813)]);
  g.add(new THREE.ExtrudeGeometry(profile,{depth:.077,bevelEnabled:false}),m.drape,[0,0,.307]);
  const trim=(y:number):Vec3[]=>edge.map(p=>[p.x,p.y+y,.388]);
  ribbon(g,trim(.052),trim(-.012),m.black);
  ribbon(g,trim(.059),trim(.052),m.brass);
}

function backWall(k:Dining) {
  const {box,m,plane}=k;
  const wall=localFace(0,room.rear,pi);
  // A closed service door keeps the adjoining part of the historic
  // floor, whose current partitions are unknown, outside the visit.
  const cx=-1.408;
  plane(wall,m.plaster,[.009,1.483,0],6.226,2.966);
  box(wall,m.walnut,[cx,1.167,.032],[1.278,2.334,.065]);
  for (const s of signs) {
    box(wall,m.black,[cx+s*.612,1.179,.093],[.072,2.358,.111]);
    box(wall,m.brass,[cx+s*.567,1.157,.077],[.012,2.27,.031]);
    for (const y of [.464,1.583]) {
      const h=y<1 ? .686 : 1.329;
      box(wall,m.walnut,[cx+s*.268,y,.068],[.508,h,.029]);
      box(wall,m.brass,[cx+s*.268,y-h/2,.086],[.494,.008,.019]);
    }
  }
  box(wall,m.black,[cx,2.329,.094],[1.316,.08,.111]);
  box(wall,m.brass,[cx+.48,1.096,.105],[.062,.234,.041],.011);
  box(wall,m.brass,[cx+.421,1.124,.152],[.16,.024,.047],.009);
  for (const [lo,hi] of [[-room.right,cx-.643],[cx+.643,-room.left]]) {
    box(wall,m.dark,[(lo+hi)/2,.065,.026],[hi-lo,.13,.055]);
    box(wall,m.brass,[(lo+hi)/2,.139,.04],[hi-lo,.014,.036]);
  }
  const south=localFace(room.right,0,pi/2);
  for (const j of sequence(5)) {
    const z=(j+.5)*room.rear/5;
    plane(south,m.marble,[z,1.436,.006],room.rear/5,2.872);
    if (j>0) box(south,m.pewter,[j*room.rear/5,1.427,.009],[.006,2.854,.007]);
  }
  box(south,m.dark,[room.rear/2,.069,.034],[room.rear,.138,.067]);
}

export function diningRoom(k:Dining) {
  floor(k);
  northReturn(k);
  openedDoors(k);
  drapery(k);
  backWall(k);
}
