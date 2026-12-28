import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { letters, trim } from './space-shanghai-swfc-deck-kit';
import { gate } from './space-shanghai-swfc-transfer-plan';

// 95F ring lettering and the facing square sign above the paired escalators.
// The Chinese line is the stationary, legible part of the inner LED band.
// https://pimg.1px.tw/cow19852001/1471337344-2884925364.jpg
export function ringSign(k:Studio,font:Font) {
  const {m}=k;
  const center=29.146, y=2.772;
  k.turn(m.piano,center,y,0,[[2.14,.199],[2.035,.199],[2.035,-.199],[2.14,-.199],[2.14,.199]],1,80);
  for (const h of [-.195,.195])
    k.ring(m.silver,center,y+h,0,2.14,.012,2.14,false,76);
  k.ring(m.aqua,center,y+.136,0,2.029,.008,2.029,false,72);
  k.ring(m.aqua,center,y-.136,0,2.029,.008,2.029,false,72);
  // Each letter is fitted to a tangent plane. The inner row is read from
  // inside the circle, so increasing character indices turn the other way.
  const run=(line:string,a:number,inner:boolean,height:number,advance:number)=>{
    const r=inner ? -2.025 : 2.152;
    [...line].forEach((ch,i)=>{
      if (ch===' ') return;
      const t=a+(i-(line.length-1)/2)*advance/r;
      letters(k,font,ch,inner ? m.aqua : m.glow,center+r*Math.cos(t),y,-r*Math.sin(t),
        height,advance*.965,pi/2+t);
    });
  };
  run('SKY ARENA 94',-.074,false,.242,.208);
  for (const t of [-1.187,0,1.187]) run('上海环球金融中心观光厅',t,true,.174,.198);
  run('97-100F',-pi/2,false,.214,.192);
  run('SKY ARENA 94',pi-.074,false,.242,.208);
  for(const t of [.622,pi+.622]) {
    k.place(center+2.159*Math.cos(t),y,-2.159*Math.sin(t),-pi/2-t,()=>{
      trim(k,m.glow,0,0,0,.231,.044,.01);
      for(const s of both)
        trim(k,m.glow,.065,s*.049,.008,.153,.042,.011,0,-s*.761);
    });
  }
  for (let i=0;i<8;i++) {
    const x=center+2.08*Math.cos(i*pi/4),z=2.08*Math.sin(i*pi/4);
    k.rod(m.silver,[x,2.972,z],[x,3.13,z],.014);
  }
  trim(k,m.ink,gate+.022,2.727,0,.178,.731,3.34);
  trim(k,m.piano,gate+.119,2.746,0,.032,.572,3.245);
  letters(k,font,'97-100F',m.aqua,gate+.142,2.753,-.193,.326,1.971,pi/2);
  for (const s of both)for(const h of [2.635,2.777])
    trim(k,m.aqua,gate+.151,h,.991+.086*s,.018,.048,.223,s*.627);
}
