import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Market } from './space-shanghai-bund-fabric-kit';

// Seven characters on the two generations of the market's signs are not in
// sign-font.json. Draw these as metal strips on the fascia, without extending
// the shared typeface or asking the FontLoader to substitute a missing glyph.
const channels: Record<string, number[][]> = {
  量: [[2,.35,8,.35,8,3,2,3,2,.35],[2,1.67,8,1.67],[.28,4,9.72,4],
    [1.7,5,8.3,5,8.3,7.4,1.7,7.4,1.7,5],[1.7,6.22,8.3,6.22],[5,5,5,9.65],
    [1,8.52,9,8.52],[.2,9.65,9.8,9.65]],
  身: [[4.9,.1,4.33,1.35],[2.1,6.56,2.1,1.35,7.67,1.35,7.67,9.2,7.35,9.68,5.76,9.56],
    [2.1,3,7.67,3],[2.1,4.66,7.67,4.66],[.55,6.72,7.5,5.98],[9.58,3.92,7.55,6.05,5.3,7.6,.34,9.66]],
  定: [[4.6,.12,5.42,1.59],[.78,3.7,.78,1.71,9.2,1.71,9.2,3.7],[1.72,4.07,8.28,4.07],
    [5,4.1,5,8.81],[5,6.37,8.26,6.37],[2.45,5.73,2.16,7.19,1.33,8.74,.34,9.64],
    [2.2,7.02,3.49,8.25,5.06,9.01,7.06,9.36,9.64,9.36]],
  制: [[1.46,.66,1.06,2.24,.45,3.36],[1.13,2.1,6.06,2.1],[.11,4.03,6.43,4.03],
    [3.31,.18,3.31,9.92],[.98,9,.98,5.8,5.66,5.8,5.66,8.32,5.32,8.72,4.25,8.62],
    [7.18,1.31,7.18,7.24],[9.32,.17,9.32,9.11,8.94,9.64,7.37,9.56]],
  轻: [[.12,1.9,4.38,1.9],[2.65,.16,.76,5.01,4.43,5.01],[2.85,3.38,2.85,9.97],[.07,7.68,4.73,6.69],
    [4.47,.89,9.06,.89,7.82,2.34,6.26,3.68,4.29,4.67],[7.15,2.95,9.67,4.56],
    [5.08,5.87,9.24,5.87],[7.06,5.9,7.06,9.21],[4.29,9.27,9.83,9.27]],
  纺: [[2.9,.2,.56,4.11,2.98,3.84],[3.93,2.33,.94,6.57,4.12,5.96],[.28,9.04,4.08,8.02],
    [6.12,.1,7.04,1.88],[4.03,2.27,9.92,2.27],[5.92,2.37,5.61,5.91,5.07,7.86,3.89,9.76],
    [5.81,4.5,9.04,4.5,8.59,9.04,8.09,9.57,6.59,9.44]],
  料: [[2.61,.12,2.61,9.86],[.17,4.04,5.04,4.04],[.48,1,1.26,3.19],[4.73,.85,3.75,3.17],
    [2.42,4.11,1.4,6.6,.23,8.1],[2.73,4.67,4.22,6.51],[5.12,1.29,6.76,2.87],[4.96,4.02,6.57,5.35],
    [4.05,7.51,9.98,6.27],[8.1,.06,8.1,9.97]],
};

export function inscription(k: Market, b: Members, f: Face, text: string, u: number,
  y: number, d: number, w: number, h: number, spaced=false) {
  const {font} = k;
  const chars = Array.from(text);
  const widths = chars.map(c => {
    const letter = font.data.glyphs[c];
    if (!letter && !channels[c]) throw Error('Missing Lujiabang sign character ' + c);
    return letter ? letter.ha/font.data.resolution : 1.389;
  });
  const sx = w/widths.reduce((a,b) => a+b,0);
  let start = u-w/2;
  chars.forEach((c,i) => {
    const cx = start + widths[i]*sx/2;
    start += widths[i]*sx;
    if (c===' ') return;
    if (!font.data.glyphs[c]) {
      const width = Math.min(h*1.04,widths[i]*sx*.88);
      const at = (x:number,v:number) => f(cx+(x-5)*width/10,y+(5-v)*h/10,d);
      for (const run of channels[c]) for (let j=2; j<run.length; j+=2) {
        const x=run[j-2], v=run[j-1], dx=run[j]-x, dv=run[j+1]-v;
        const s=.356/Math.hypot(dx,dv), a=dx*s, p=dv*s;
        b.quad(at(x-p-a*.64,v+a-p*.64),at(run[j]-p+a*.64,run[j+1]+a+p*.64),
          at(run[j]+p+a*.64,run[j+1]-a+p*.64),at(x+p-a*.64,v-a-p*.64));
      }
      return;
    }
    const geo = new THREE.ShapeGeometry(font.generateShapes(c,1),h<.2 ? 1 : 2);
    geo.computeBoundingBox();
    const bounds=geo.boundingBox!, size=bounds.getSize(new THREE.Vector3());
    const scaleX=spaced ? Math.min(h/size.y,sx) : sx;
    const scaleY=spaced ? h/size.y : h;
    const x0=spaced ? cx-(bounds.max.x+bounds.min.x)*scaleX/2 : cx-widths[i]*scaleX/2;
    const y0=spaced ? y-(bounds.max.y+bounds.min.y)*scaleY/2 : y-h/2;
    const a=geo.getAttribute('position'), idx=geo.index!;
    const point = (j:number) => f(x0+a.getX(j)*scaleX,y0+a.getY(j)*scaleY,d);
    for (let j=0;j<idx.count;j+=3) {
      const i0=idx.getX(j), i1=idx.getX(j+1), i2=idx.getX(j+2);
      const area = (a.getX(i1)-a.getX(i0))*(a.getY(i2)-a.getY(i0)) -
        (a.getY(i1)-a.getY(i0))*(a.getX(i2)-a.getX(i0));
      if (Math.abs(area)*scaleX*scaleY > 1e-8) b.triangle(point(i0),point(i1),point(i2));
    }
    geo.dispose();
  });
}
