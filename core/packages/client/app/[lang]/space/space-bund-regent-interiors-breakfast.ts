import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';

// The two near-side settings in the window booth are served to order.
// All heights in these helpers are relative to the tabletop.
export function breakfastService(k: Studio) {
  const { m, add, box, ring, disc, turn, ball, place, rod, tube } = k;

  function dumpling(x: number, z: number, angle: number) {
    // The same little folds spiral inwards from the belly to a gathered top.
    const profile = [[.002,.001],[.021,.001],[.029,.007],[.032,.017],[.03,.028],
      [.023,.036],[.013,.041],[.009,.046],[.004,.043],[.001,.036]];
    const skin = new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)),36);
    const p=skin.getAttribute('position');
    for (let i=0;i<p.count;++i) {
      const a=2*pi*Math.floor(i/profile.length)/36;
      const y=p.getY(i);
      const crest=Math.cos(12*a+83*y);
      const r=1+.167*crest*(y/.046)**2;
      p.setXYZ(i,r*p.getX(i),y+.0017*crest*(y/.046)**3,r*p.getZ(i));
    }
    skin.computeVertexNormals();
    add(m.silk,skin.rotateY(angle),x,.043,z);
  }

  function dimSum() {
    turn(m.maple,0,.026,0,[[.089,0],[.093,.005],[.093,.067],[.087,.067],
      [.087,.014],[.084,.01],[.005,.01]],1,32);
    for(const y of [.034,.077,.091]) ring(m.walnut,0,y,0,.093,.0016,.093,false,32);
    for (let i=-5;i<=5;++i) {
      const span=2*Math.sqrt(.084**2-(.014*i)**2);
      box(m.linen,i*.014,.039,0,.011,.004,span);
    }
    for (const side of both) for(const s of both)
      dumpling(.035*side,.035*s,.6*side+1.067*s);
    for (let i=0;i<6;++i) place(0,0,0,pi*i/3,() => {
      for (const s of both) box(m.bronze,.004*s,.057,.093,.002,.033,.002,0,0,.113*s);
    });
    // Vinegar and ginger, then the chopstick rest at the diner's right.
    turn(m.satin,-.112,0,-.133,[[.025,0],[.049,.03],[.047,.033],[.039,.033],[.018,.006]],1,14);
    disc(m.wenge,-.112,.024,-.133,.035,.003);
    for (let i=0;i<5;++i) {
      const x=-.122+.005*i;
      rod(m.maple,[x,.026,-.151],[x+.009*Math.sin(i),.027,-.118],.002,.002,false);
    }
    box(m.aqua,.176,.009,-.073,.051,.018,.021);
    for (const s of both) {
      const x=.176+s*.006;
      rod(m.wenge,[x,.024,-.13],[x+s*.002,.006,.123],.007,.007,false);
      box(m.gold,x+s*.002,.008,.089,.008,.008,.009);
    }
  }

  function waffle() {
    place(0,.027,0,.266,() => {
      box(m.bronze,0,.009,0,.152,.018,.152,.006);
      for(let i=-4;i<=4;++i) {
        const d=i*.018;
        box(m.maple,d,.02,0,.007,.013,.151);
        box(m.maple,0,.02,d,.151,.012,.007);
      }
      for(const side of both) {
        box(m.ochre,side*.075,.014,0,.004,.019,.151);
        box(m.ochre,0,.014,side*.075,.151,.019,.004);
      }
      ball(m.satin,-.019,.044,.018,.042,.025,.024,13,.24,.07);
      for (let i=0;i<6;++i) {
        const a=i*2.4, r=.012*Math.sqrt(i);
        const u=.042+r*Math.cos(a), v=.026+r*Math.sin(a);
        ball(i%2?m.piano:m.garnet,u,.037,v,.01,.012,.009,8);
        ball(m.bronze,u,.047,v,.003,.0015,.003,5);
      }
      for(const s of both) ball(m.leaf,.008+.012*s,.068,.024,.017,.003,.009,7,0,.41*s);
      for(let i=-1;i<2;++i) {
        const x=-.012+.017*i;
        ball(m.petal,x,.039,-.036,.012,.011,.023,9,-.366,.19);
        ball(m.silk,x,.046,-.04,.007,.006,.014,7,-.39);
      }
    });
    disc(m.satin,.111,.014,-.143,.033,.027,.033,1.24);
    disc(m.bronze,.111,.028,-.143,.038,.002);
  }

  function juice(x: number, y: number, z: number) {
    turn(m.glass,x,y,z,[[.032,0],[.036,.009],[.039,.148],[.036,.148],[.031,.01]],1,14);
    disc(m.crystal,x,y+.006,z,.033,.012);
    disc(m.maple,x,y+.064,z,.032,.106,.032,1.087,14);
    disc(m.linen,x,y+.118,z,.034,.002);
    ring(m.silver,x,y+.148,z,.038,.001,.038,false,14);
  }

  // A small warm bakery assortment on the sheltered breakfast counter.
  function croissant(x: number, y: number, z: number, angle: number) {
    place(x,y,z,angle,() => {
      const surface=(u:number,v:number,lift=0):Vec3 => {
        const a=2.18*(u-.5), b=2*pi*v;
        const r=(.004+.031*Math.sin(pi*u))*(1+.111*Math.cos(14*pi*u))+lift;
        return [(.108+r*Math.cos(b))*Math.sin(a),r*(.86+.853*Math.sin(b)),
          .108*(1-Math.cos(a))-1.14*r*Math.cos(a)*Math.cos(b)];
      };
      const pastry=new THREE.PlaneGeometry(1,1,28,8);
      const p=pastry.getAttribute('position');
      for(let i=0;i<p.count;++i) p.setXYZ(i,...surface(.5+p.getX(i),.5-p.getY(i)));
      pastry.computeVertexNormals();
      add(m.maple,pastry);
      for (let i=0;i<7;++i) k.strip(m.ochre,8,(t,high) => surface((i+.5)/7+(high?.009:-.009),t,.001));
    });
  }

  function pourOver(x: number, y: number, z: number) {
    // Thin layer of milk foam over the dark coffee with a rosetta and stem.
    disc(m.maple,x,y+.087,z,.039,.002,.039,1,16);
    for (let i=0;i<4;++i) for (const s of both)
      ball(m.silk,x+.009*s,y+.089,z-.015+i*.009,.014-.0011*i,.001,.0035,6,0,-.025*s);
    tube(m.silk,[[x-.011,y+.09,z-.024],[x,y+.09,z],[x+.002,y+.09,z+.021]],.0016,7);
  }
  return { dimSum, waffle, juice, croissant, pourOver };
}
