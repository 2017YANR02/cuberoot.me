import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { bar, patch } from './space-shanghai-jhotel-sky-detail';

// Sculpted shell, low brass plinth, recessed cushion. The two-seat version
// has a rising centre and two swept armrests as in the hotel photographs.
function settee(k: Studio, material: THREE.Material, wide: boolean) {
  const { m, disc } = k;
  const w = wide ? .858 : .414, d = wide ? .441 : .403;
  const count = wide ? 22 : 14;
  const section = (i: number, j: number): Vec3 => {
    const f = i/count * 2 - 1, angle=f*(wide ? 1.791 : 1.961);
    const a = Math.sin(angle), b = -Math.cos(angle);
    const centre = Math.pow(Math.cos(f*pi/2),2);
    const peak = wide ? .718+.184*centre+.103*Math.cos(2*pi*f+.331) : .657+.225*centre;
    // Inner roll, piping line, back and underside, in that order.
    const radius = [-.092,-.076,-.063,-.034,-.004,0,-.014,-.071,-.092][j];
    const h = [.329,peak-.048,peak-.012,peak,peak-.014,peak-.072,.116,.106,.329][j];
    const flare = (h-.5)*.105;
    return [a*(w+radius+flare), h, b*(d+radius+flare)];
  };
  patch(k, material, count, 8, section);
  for (const side of both) {
    const index = side>0 ? count : 0;
    const vertices: number[] = [], uv: number[] = [];
    for (let i=0; i<8; ++i) {
      const a=section(index,i), b=section(index,i+1);
      const c=section(index,0); c[0]+=side*.054; c[1]=.446;
      vertices.push(...c, ...(side>0 ? b : a), ...(side>0 ? a : b));
      uv.push(0,0,1,0,0,1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    k.add(material,g);
  }
  disc(m.gold, 0, .052, .004, w-.078,.104, d-.074,.964,12);
  disc(material, 0,.221,.01,w-.065,.257,d-.066,1.005,12);
  disc(material, 0,.394,.043,w-.079,.126,d-.079,1.003,14);
  disc(material, 0,.453,.042,w-.083,.035,d-.081,.948,14);
  k.strip(material,count,(u,hi) => {
    const [x,y,z] = section(u*count,3);
    return [x,y+.002,z+(hi?.004:-.004)];
  });
  if (wide) {
    // A shadow at the joint between two upholstered pads.
    bar(k,m.mirror,0,.471,.028,.003,.002,.56);
  }
}

function leafPosy(k: Studio) {
  const { m, disc, ball } = k;
  disc(m.crystal, 0, .049, 0, .047,.096,.047,1.185,9);
  disc(m.silver, 0, .092, 0, .059,.009,.059,1,10);
  for (let j=0; j<7; j++) {
    const t=j*2.399, r=.024+.008*j;
    const x=r*Math.cos(t), z=r*Math.sin(t), y=.199-.008*j;
    ball(m.leaf,x,y,z,.046,.034,.038,6,.43,t);
  }
  disc(m.leaf, 0, .126, 0, .018,.092,.018,1,6);
}

export function cup(k: Studio, heading: number, full: boolean) {
  const { m, disc } = k;
  k.place(0,0,0,heading,() => {
    disc(m.satin, 0,.007,0,.071,.012,.071,1.16,14);
    disc(m.gold, 0,.014,0,.081,.003,.081,1,14);
    disc(m.satin, 0,.016,0,.078,.006,.078,1,14);
    disc(m.satin, 0,.052,0,.027,.067,.027,1.71,14);
    disc(m.gold, 0,.087,0,.047,.003,.047,1,14);
    disc(full ? m.walnut : m.satin, 0,.089,0,.041,.002,.041,1,14);
    if (full) {
      k.add(m.washed,new THREE.RingGeometry(.031,.037,12).rotateX(-pi/2),0,.0904,0);
      k.add(m.washed,new THREE.CircleGeometry(.013,9).scale(.72,1.3,1).rotateX(-pi/2),0,.0906,0);
    }
    k.tube(m.satin,[[.042,.074,0],[.061,.075,0],[.065,.052,0],[.039,.037,0]],.005,7);
    k.rod(m.silver,[-.065,.025,-.016],[-.034,.028,.091],.008,.005,false);
  });
}

function afternoonTea(k: Studio) {
  const { m, disc } = k;
  disc(m.gold,0,.184,0,.009,.369,.009,1,8);
  k.ring(m.gold,0,.403,0,.033,.004,.033,true,12);
  for (let n=0; n<3; n++) {
    const y=.028+n*.143, r=.154-n*.02;
    disc(m.satin,0,y,0,r,.014,r,1.02,16);
    disc(m.gold,0,y+.004,0,r+.004,.007,r+.004,1,16);
    for (let i=0; i<3; i++) {
      const a = 2*pi*i/3 + n*.7;
      const x = r*.583*Math.cos(a), z = r*.58*Math.sin(a);
      disc(n===0 ? m.ochre : m.walnut,x,y+.028,z,.037,.039,.035,1,8);
      disc(n===2 ? m.cabernet : m.satin,x,y+.056,z,.037,.019,.035,.88,8);
      k.ball(i===1 ? m.leaf : m.garnet,x,y+.078,z,.016,.013,.016,6);
    }
  }
}

function table(k: Studio, design: number, small = false) {
  const { m, disc, rod } = k;
  const r = small ? .319 : .421;
  disc(m.gold,0,.565,0,r,.067,r,.994,22);
  disc(m.shell,0,.612,0,r+.004,.037,r+.004,.987,24);
  for (let j=0; j<3; j++) {
    const p=2*pi*j/3;
    const s=Math.sin(p),c=Math.cos(p);
    const x=r*.7*c,z=r*.7*s;
    rod(m.bronze,[x,.014,z],[x*.92,.545,z*.92],.029,.026,false);
    rod(m.bronze,[0,.034,0],[x,.01,z],.024,.022,false);
  }
  if (design === 2) {
    k.place(.066,.631,.027,0,() => afternoonTea(k));
  } else {
    k.place(0,.631,0,0,() => leafPosy(k));
  }
  if (design) for (const s of both) {
    k.place(-.103*s,.631,s*r*.643,0,() => cup(k,s===1?.427:pi+.483,true));
  }
}

export function pair(k: Studio, x: number, z: number, heading: number, design = 0) {
  k.place(x,0,z,heading,() => {
    table(k,design,true);
    for (const side of both) k.place(0,0,side*.736,side===1 ? pi+.034 : -.042, () =>
      settee(k,k.m.ochre,false));
  });
}

export function pavilionSet(k: Studio) {
  table(k,1);
  for (let i=0; i<4; i++) {
    const a = .85+i*pi*.5;
    k.place(.824*Math.cos(a),0,.824*Math.sin(a),a+pi/2, () => settee(k,k.m.ochre,false));
  }
}

export function coffeeSet(k: Studio, x: number, z: number, heading: number, design = 0) {
  const { m }=k;
  k.place(x,0,z,heading,() => {
    const carpet = new THREE.CylinderGeometry(1.312,1.312,.013,32).scale(.934,1,1);
    k.add(m.rug,carpet,0,.0045,0);
    const trim = new THREE.RingGeometry(1.268,1.284,32).rotateX(-pi/2).scale(.934,1,1);
    k.add(m.washed,trim,0,.013,0);
    k.strip(m.washed,64,(u,high) => {
      const t = u*2*pi, r = 1.142+.063*Math.cos(16*t)+(high?.012:-.012);
      return [.934*r*Math.cos(t),.012,r*Math.sin(t)];
    });
    k.place(0,.012,0,0,() => {
      table(k,design);
      k.place(0,0,-.769,0,() => settee(k,m.cabernet,true));
      for (const d of both) k.place(.547*d,0,.698,pi-.5*d,() => settee(k,m.aqua,false));
    });
  });
}
