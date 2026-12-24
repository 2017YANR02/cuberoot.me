import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

export function amenities(k: Studio) {
  const { m, box, add, ring, place, turn, disc, rod, tube } = k;

  function pump(x: number, y: number, z: number, h: number, glass = m.tea) {
    place(x,y,z,0,() => {
      const r=.182*h;
      turn(glass,0,0,0,[[.92*r,0],[r,.008],[r,.676*h],[.91*r,.713*h],[.41*r,.758*h],[.42*r,.801*h]],1,12);
      disc(m.silk,0,.384*h,0,r*1.018,.344*h,r*1.018,1,12);
      for(const i of [-1,0,1]) box(i?m.grey:m.ink,0,(.405+.043*i)*h,r*1.029,(i?.819:1.074)*r,.002,.001);
      disc(m.smoke,0,.795*h,0,r*.536,.086*h);
      disc(m.gold,0,.88*h,0,r*.217,.108*h);
      box(m.smoke,.011,.953*h,0,r*1.53,.078*h,.016);
      box(m.smoke,.008+r*.752,.918*h,0,.007,.107*h,.013,0,.42);
    });
  }

  function washTray(x: number, y: number, z: number, yaw: number) {
    place(x,y,z,yaw,() => {
      box(m.walnut,0,.01,0,.332,.022,.116,.009);
      box(m.gold,0,.021,0,.316,.004,.103);
      box(m.wenge,0,.025,0,.314,.005,.101);
      pump(.111,.028,0,.163);
      pump(.039,.028,0,.137,m.bronze);
      for (const a of [-.033,-.111]) {
        turn(m.glass,a,.028,0,[[.026,0],[.034,.009],[.037,.104],[.033,.104],[.03,.012]],1,12);
        ring(m.silver,a,.132,0,.035,.0016,.035,false,12);
        disc(m.crystal,a,.033,0,.031,.008);
      }
    });
  }

  function towelRoll(x: number, y: number, z: number, r: number, len: number) {
    add(m.duvet,new THREE.CylinderGeometry(r,r,len,14).rotateX(pi/2),x,y,z);
    const spiral=samples<Vec3>(29,t => {
      const a=t*4.6*pi, radius=r*(.16+.779*t);
      return [x+radius*Math.cos(a),y+radius*Math.sin(a),z+len/2+.0004];
    });
    tube(m.linen,spiral,.0026,33);
    for (const s of both) ring(m.silk,x,y,z+len*.373*s,r,.003,r,true,14);
  }

  // The lid of the velvet jewellery case stays raised on the wardrobe shelf.
  function jewelCase() {
    box(m.walnut,0,.044,0,.271,.088,.205,.013);
    box(m.gold,0,.088,0,.259,.006,.197);
    box(m.tea,0,.091,0,.25,.007,.188);
    box(m.walnut,0,.184,-.116,.271,.201,.026,.012,-.181);
    box(m.gold,0,.185,-.102,.247,.177,.006,0,-.181);
    box(m.mirror,0,.185,-.098,.238,.169,.005,0,-.181);
    box(m.gold,0,.074,.107,.043,.022,.015);
    for(let i=0;i<6;++i) {
      rod(m.olive,[-.117,.096,-.074+.029*i],[-.009,.096,-.074+.029*i],.022);
    }
    box(m.walnut,-.002,.101,0,.009,.017,.186);
    box(m.walnut,.061,.101,0,.116,.017,.008);
  }

  function wardrobe() {
    place(-.394,1.099,.28,0,jewelCase);
    box(m.grey,-.403,1.614,.268,.328,.158,.315,.018);
    box(m.wenge,-.403,1.614,.432,.301,.129,.016,.007);
    box(m.ink,-.349,1.614,.444,.136,.093,.011);
    disc(m.silver,-.35,1.694,.264,.027,.007);
    for(const i of [-1,0,1]) for(const j of [-1,0,1])
      box(m.grey,-.351+.032*i,1.612+.018*j,.451,.019,.011,.004);
    box(m.gold,-.493,1.62,.458,.069,.021,.038,.009);
    for (const s of both) towelRoll(-.401+.087*s,.802,.323,.079,.291);
  }

  function bathBridge() {
    box(m.walnut,-.402,.631,0,.308,.036,.847,.014);
    for (const a of both) {
      box(m.bronze,-.402+a*.144,.656,0,.018,.04,.85);
      box(m.gold,-.402+a*.144,.677,0,.009,.003,.819);
    }
    for (let i=0;i<7;++i) box(m.ink,-.402,.65,-.104+.031*i,.187,.003,.011);
    for(const s of both) towelRoll(-.402+.056*s,.7,.257,.051,.206);
    pump(-.472,.649,-.274,.151,m.bronze);
    // Citrus bath fizzer in a small porcelain bowl.
    turn(m.satin,-.36,.65,-.262,[[.012,0],[.029,.004],[.052,.031],[.049,.034],[.028,.012]],1,14);
    ring(m.gold,-.36,.684,-.262,.051,.002,.051,false,16);
    k.ball(m.linen,-.36,.699,-.262,.042,.042,.042,12);
    ring(m.grey,-.36,.7,-.262,.042,.002,.042,false,14);
  }

  return { pump, washTray, towelRoll, wardrobe, bathBridge };
}
