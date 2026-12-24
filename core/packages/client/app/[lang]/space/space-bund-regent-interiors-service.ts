import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Small fittings share the architectural finishes. Keep even the painted
// lines as part of their owner's material batch, with no texture requests.
export function guestService(k: Studio) {
  const { m, add, place, box, ball, disc, turn, ring, rod, tube } = k;

  function teaPot(x: number, y: number, z: number, yaw: number) {
    place(x,y,z,yaw,() => {
      turn(m.satin,0,0,0,[[.046,0],[.05,.011],[.074,.026],[.081,.064],
        [.067,.091],[.048,.099],[.05,.107],[.036,.113],[.006,.116]],1,18);
      ring(m.gold,0,.102,0,.049,.002,.049,false,18);
      ring(m.aqua,0,.023,0,.069,.003,.069,false,18);
      ball(m.gold,0,.122,0,.013,.011,.013,8);
      tube(m.satin,[[.059,.081,0],[.104,.096,0],[.12,.069,0],[.109,.043,0],[.073,.037,0]],.009,10);
      // Taper from the belly to a small flared spout.
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.057,.049,0), new THREE.Vector3(-.092,.066,0),
        new THREE.Vector3(-.107,.095,0), new THREE.Vector3(-.132,.106,0),
      ]);
      const spout = new THREE.TubeGeometry(path,9,1,9);
      const p = spout.getAttribute('position');
      for (let i=0;i<p.count;++i) {
        const u=Math.floor(i/10)/9;
        const centre=path.getPointAt(u);
        const rim=new THREE.Vector3().fromBufferAttribute(p,i);
        const radius=.009+.022*(1-u)**2+.004*u**8;
        const v=centre.lerp(rim,radius);
        p.setXYZ(i,v.x,v.y,v.z);
      }
      spout.computeVertexNormals();
      add(m.satin,spout);
      ball(m.wenge,-.131,.106,0,.004,.009,.009,7,0,-.38);
    });
  }

  function teaBowl(x: number, y: number, z: number) {
    turn(m.satin,x,y,z,[[.023,0],[.024,.007],[.038,.018],[.046,.052],[.041,.052],[.031,.013]],1,14);
    ring(m.gold,x,y+.052,z,.044,.0017,.044,false,14);
    disc(m.bronze,x,y+.041,z,.04,.002,.04,1,14);
    disc(m.aqua,x,y+.002,z,.023,.004);
  }

  function gull(x: number, y: number, z: number, scale: number) {
    for (const side of both) {
      k.strip(m.bronze,6,(t,high) => {
        const u=side<0?1-t:t;
        return [x+side*scale*u, y+scale*(u*(1.39-u)+(high?.073:-.073)*(1.2-u)), z];
      });
    }
  }
  function card() {
    box(m.linen,0,.044,-.025,.151,.1,.003,0,.507);
    box(m.silk,0,.047,0,.151,.094,.003);
    for (const s of both) box(m.gold,0,.047+.039*s,.00276,.139,.002,.001);
    gull(-.004,.049,.0027,.036);
    gull(.035,.067,.0027,.014);
    for (let j=0;j<3;++j) k.strip(j===0?m.gold:m.aqua,16,(u,high) =>
      [.133*(u-.5), .016+.006*j+.003*Math.cos(11*u+j*.32)+(high?.002:0), .0027]);
  }

  function teaTable(rose: boolean) {
    box(m.wenge,0,.015,0,.511,.026,.461,.012);
    for (const s of both) {
      box(m.walnut,0,.034,.222*s,.505,.016,.011);
      box(m.walnut,.248*s,.034,0,.011,.016,.432);
      box(m.gold,.248*s,.043,0,.009,.003,.186);
    }
    teaPot(.029,.028,-.08,rose?.21:-.31);
    teaBowl(-.151,.028,.026);
    teaBowl(.165,.028,.069);
    // Two wooden room keys next to the folded welcome card.
    place(.004,.028,.141,.224,card);
    place(-.103,.03,-.151,-.149,() => {
      for (let i=0;i<2;++i) {
        box(i?m.maple:m.walnut,.009*i,.003*i,.013*i,.087,.0025,.054);
        box(m.gold,.009*i,.0015+.003*i,.013*i-.017,.07,.001,.002);
      }
    });
  }

  function nightstand(u: number) {
    place(u,.6,.402,0,() => {
      box(m.piano,-.018,.027,0,.184,.047,.123,.013,.23);
      box(m.bronze,.014,.05,-.037,.084,.019,.031,0,.23);
      box(m.tea,.014,.061,-.035,.078,.005,.026,0,.23);
      for (let i=0;i<4;++i) for (let j=0;j<3;++j)
        box(m.grey,-.022+.031*j,.053-.0037*i,-.007+.016*i,.024,.006,.011,0,.23);
      // Separate receiver, earpieces and coiled lead.
      box(m.smoke,-.077,.077,0,.034,.024,.167,.012,.17);
      for (const s of both) box(m.smoke,-.077,.069-.011*s,.068*s,.047,.041,.042,.013,.17);
      tube(m.ink,samples<Vec3>(18,t => [-.075-.056*Math.sin(pi*t),.058-.049*t,.064-.061*t+.006*Math.cos(35*t)]),.004,19);
      box(m.smoke,.149,.016,.008,.052,.029,.164,.012);
      disc(m.garnet,.135,.031,-.048,.005,.003);
      disc(m.silver,.149,.031,-.014,.018,.004);
      disc(m.ink,.149,.034,-.014,.011,.002);
      for (let i=0;i<4;++i) for(const s of both)
        box(i===3?m.grey:m.bronze,.149+.009*s,.032,.019+.015*i,.014,.004,.008);
    });
  }

  function water(x: number, y: number, z: number, h: number) {
    const r=h*.139;
    turn(m.glass,x,y,z,[[r*.86,0],[r,.006],[r,h*.614],[r*.93,h*.717],[r*.47,h*.784],[r*.42,h*.952]],1,12);
    disc(m.crystal,x,y+h*.306,z,r*.892,h*.574,r*.892,1,12);
    disc(m.silk,x,y+h*.445,z,r*1.027,h*.323,r*1.027,1,12);
    for (const s of both) disc(m.aqua,x,y+h*(.446+.132*s),z,r*1.032,.003,r*1.032,1,12);
    disc(m.silver,x,y+h*.956,z,r*.509,h*.087);
    disc(m.gold,x,y+h*.904,z,r*.534,.003);
    box(m.bronze,x,y+h*.456,z+r*1.048,r*.83,.004,.001);
    gull(x,y+h*.49,z+r*1.055,r*.41);
  }

  function espresso(x: number, y: number, z: number) {
    place(x,y,z,0,() => {
      box(m.satin,0,.184,0,.245,.369,.396,.056);
      box(m.piano,0,.188,.175,.197,.312,.074,.032);
      box(m.smoke,0,.265,.212,.159,.116,.046,.022);
      disc(m.gold,0,.224,.252,.037,.033);
      disc(m.silver,0,.207,.252,.021,.018);
      disc(m.ink,0,.196,.252,.008,.013);
      box(m.shale,0,.015,.235,.236,.029,.182,.008);
      for (let i=-5;i<=5;++i) box(m.silver,.018*i,.032,.26,.009,.004,.107);
      for (const s of both) {
        ball(m.silver,.036*s,.286,.235,.012,.012,.006,8);
        ball(m.silk,.036*s,.286,.24,.007,.007,.002,7);
        box(m.bronze,.046*s,.384,.098,.008,.041,.126,.004,-.32);
      }
      rod(m.silver,[-.053,.408,.153],[.053,.408,.153],.014);
      box(m.ink,0,.37,.113,.074,.005,.097);
      // A demitasse with golden crema sits directly on the drip grid.
      turn(m.satin,0,.034,.256,[[.022,0],[.023,.006],[.032,.023],[.036,.068],[.032,.068],[.026,.018]],1,14);
      ring(m.satin,.038,.074,.256,.016,.004,.019,true,10);
      disc(m.bronze,0,.089,.256,.031,.002);
      ring(m.maple,0,.09,.256,.027,.002,.027,false,12);
    });
  }

  return { teaPot, teaBowl, teaTable, nightstand, water, espresso, gull };
}
