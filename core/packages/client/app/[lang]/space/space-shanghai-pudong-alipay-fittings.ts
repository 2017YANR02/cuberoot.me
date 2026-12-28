import type { Plan } from './space-shanghai-block';
import { both, type Alipay, type Draft, type Paint } from './space-shanghai-pudong-alipay-kit';

export function cushion(f: Draft, p: Paint, x: number, y: number, z: number, w: number, h: number, d: number, radius: number) {
  const outline: Plan = [];
  for (let i=0; i<4; i++) {
    const x0 = x + (i === 0 || i === 3 ? 1 : -1)*(w/2-radius);
    const z0 = z + (i < 2 ? 1 : -1)*(d/2-radius);
    for (let j=0; j<=2; j++) {
      const a = (i+.5*j)*Math.PI/2;
      outline.push([x0+radius*Math.cos(a),z0+radius*Math.sin(a)]);
    }
  }
  f.slab(p,outline,y-h/2,y+h/2);
}

export function ficus(k: Alipay, f: Draft, y: number, h: number, tall = true) {
  const { m } = k;
  const s = h*(tall ? .135 : .221);
  f.drum(m.white,0,y+.128*h,0,s*.747,.256*h,s,9);
  f.drum(m.ink,0,y+.254*h,0,.897*s,.013*h,.892*s,8);
  if (tall) {
    f.bar(m.walnut,[0,y+.24*h,0],[0,y+.86*h,0],.033*h,5);
    f.bar(m.walnut,[0,y+.495*h,0],[.133*h,y+.723*h,.06*h],.023*h,5);
  }
  for (let i=0;i<(tall?23:10);i++) {
    const leaf = f.sub(0,0,i*2.398);
    const hinge = y+h*(tall ? .528+.339*i/23 : .252+i*.021);
    const tip = hinge+h*(tall ? .136 : .394+.158*Math.sin(2.164*i));
    const x = (.214+.055*Math.cos(i*5.69))*h, w = h*(tall ? .061 : .084);
    leaf.quad(m.fern,[0,hinge,0],[x*.561,tip+.022*h,w],[x,tip,0],[x*.53,tip+.043*h,-w]);
  }
}

export function bench(k: Alipay, f: Draft, y: number, seats: number, back: Paint) {
  const { m } = k;
  const w = seats*.772;
  f.box(m.ink,0,y+.091,0,w-.127,.139,.652);
  for (let j=0;j<seats;j++) {
    const x = (j-(seats-1)/2)*.772;
    cushion(f,m.felt,x,y+.273,0,.759,.302,.811,.085);
    cushion(f,back,x,y+.593,-.29,.758,.36,.231,.067);
  }
  for (const s of both) cushion(f,back,s*(w/2-.054),y+.571,.039,.124,.3,.57,.054);
}

export function laptop(k: Alipay, f: Draft, h: number) {
  const { m } = k;
  f.box(m.metal,0,h+.013,0,.382,.024,.249);
  f.box(m.ink,0,h+.027,-.022,.336,.007,.131);
  f.box(m.metal,0,h+.154,-.124,.382,.271,.018);
  f.box(m.ink,0,h+.155,-.113,.367,.251,.01);
  f.panel(m.sea,-.17,.17,h+.055,h+.262,-.107);
  f.panel(m.jade,-.152,-.046,h+.084,h+.183,-.105);
  f.panel(m.cyan,-.032,.137,h+.138,h+.176,-.105);
}

export function lifts(k: Alipay, f: Draft, y: number, high: boolean) {
  const { m } = k;
  for (let i=0;i<4;i++) {
    const x = (i-1.5)*2.961;
    f.box(m.ink,x,y+1.276,.031,1.909,2.543,.066);
    for (const s of both) {
      f.box(m.metal,x+s*.394,y+1.116,.081,.771,2.228,.053);
      f.box(m.sill,x+s*.855,y+1.161,.117,.113,2.312,.141);
      f.box(m.metal,x+s*.847,y+1.143,.193,.034,2.276,.019);
    }
    f.box(m.metal,x,y+2.278,.135,1.793,.092,.103);
    f.box(m.opal,x,y+2.426,.068,.257,.045,.032);
    f.box(m.ink,x+1.128,y+1.143,.067,.21,.467,.093);
    f.box(m.cyan,x+1.128,y+1.192,.115,.139,.107,.021);
    f.box(m.metal,x+1.128,y+1.042,.118,.066,.057,.019);
    f.box(m.sill,x,y+.013,.195,1.672,.023,.326);
  }
  f.label(m.ink,high?'20':'1',-6.102,y+1.524,.015,high ? .468 : .265,.463,.021);
  f.box(m.opal,0,y+2.798,.188,11.293,.061,.147);
  f.box(m.metal,0,y+2.871,.115,11.79,.083,.376);
}
