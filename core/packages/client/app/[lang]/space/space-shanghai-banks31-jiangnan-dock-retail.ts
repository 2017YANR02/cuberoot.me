import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { signs, type Yard } from './space-shanghai-banks31-jiangnan-kit';

type Enamel=Record<'green'|'red'|'white'|'charcoal'|'silver'|'warm',Members>;

// OSM way 1518592750 records both names of this shop. The shopfront
// colours and striped lightbox are adapted from the Shanghai example.
// https://commons.wikimedia.org/wiki/File:Convenience_stores_in_Shanghai_02.jpg
// https://www.sohu.com/a/542466400_121221424
function oval(m:Members,f:Face,u:number,y:number,v:number,w:number,h:number) {
  const n=18;
  const at=(i:number)=>f(u+.5*w*Math.cos(2*Math.PI*i/n),y+.5*h*Math.sin(2*Math.PI*i/n),v);
  for(let j=0;j<n;j++)m.triangle(f(u,y,v),at(j),at(j+1));
}

export function identity(k:Yard,m:Enamel,f:Face,font:Font,pitch:number) {
  const {green,red,white,charcoal,silver,warm}=m;
  oval(charcoal,f,0,4.009,.78,.807,.501);
  oval(red,f,0,4.009,.796,.779,.479);
  for(const t of [-1,0,1]) {
    green.triangle(f(.109*t-.072,4.204,.807),f(.214*t,4.111+.036*Math.abs(t),.807),f(.109*t+.072,4.204,.807));
  }
  // The city glyph subset lacks 喜 and 多. Draw the three characters
  // in a single, small stroke grid, with a second depth at crossings.
  const strokes=[
    ['1 1 13 1','7 0 7 3','2 3 12 3','3 5 11 5 11 7 3 7 3 5','4 7 5 9',
      '10 7 9 9','0 9 14 9','3 11 11 11 11 14 3 14 3 11'],
    ['0 5 14 5','7 0 7 13','2 13 12 13'],
    ['6 0 4 2 1 4','5 1 11 1 9 4 6 6 1 8','4 4 7 6','9 6 7 8 3 10',
      '8 7 13 7 10 11 6 13 1 14','5 10 8 12'],
  ];
  for(const [i,letter] of strokes.entries())for(const line of letter) {
    const row=line.split(' ').map(Number);
    const p=(j:number,v:number)=>f((i-1)*.463+(row[j]-7)*.023,3.515+(7-row[j+1])*.024,v);
    for(let j=2;j<row.length;j+=2) {
      const v=row[j-2]===row[j] ? .811 : .806;
      green.strut(p(j-2,v),p(j,v),.033,4,.017);
    }
  }
  k.box(white,0,2.935,.247,pitch+.809,.563,.105,f);
  printSign(k.g,f,font,'C-STORE',[0,2.947,.321],pitch+.177,.293,red.material);
  k.box(silver,0,2.619,.299,pitch+.956,.091,.306,f);
  k.box(warm,0,2.561,.351,pitch+.686,.049,.064,f);
}

export function entry(k:Yard,m:Enamel,f:Face,font:Font,pitch:number) {
  const {green,red,white,charcoal,silver}=m;
  const {box}=k,half=pitch/2;
  // A shallow recessed threshold, rubber mat and steel reset plate.
  box(silver,0,.067,.297,pitch+.119,.139,.632,f);
  box(charcoal,0,.148,.447,pitch-.152,.029,.604,f);
  for(let j=0;j<9;j++)box(silver,0,.164,.193+j*.064,pitch-.217,.012,.021,f);
  for(const s of signs) {
    box(silver,s*(half-.06),1.363,.201,.093,2.46,.144,f);
    box(charcoal,s*(half-.097),1.367,.282,.037,2.34,.03,f);
    box(silver,s*half*.5,.262,.189,half-.097,.242,.107,f);
    box(charcoal,s*.038,1.397,.224,.022,2.278,.039,f);
    const u=s*.183;
    for(const h of [1.219,1.731]) {
      silver.strut(f(u,h,.164),f(u,h,.258),.105,9);
      silver.strut(f(u,h,.241),f(u,h,.33),.051,8);
      oval(silver,f,u,h,.339,.063,.065);
    }
    silver.strut(f(u,1.186,.322),f(u,1.764,.322),.053,9);
    const v=s*(half*.492+.119);
    box(white,v,1.397,.187,.218,.289,.034,f);
    printSign(k.g,f,font,'拉',[v,1.428,.215],.141,.149,green.material);
    box(red,v,1.286,.214,.172,.018,.019,f);
    box(silver,s*.037,1.392,.237,.038,2.36,.069,f);
    box(green,s*(half/2+.032),1.103,.191,half-.143,.119,.042,f);
    box(white,s*(half/2+.032),1.108,.22,half-.224,.026,.02,f);
    for(const y of [.568,2.203])box(charcoal,s*(half-.064),y,.277,.135,.161,.087,f);
  }
  box(charcoal,0,2.454,.295,pitch+.246,.116,.241,f);
  box(silver,0,2.419,.43,pitch*.84,.043,.047,f);
}

// A shallow display behind the clear sheet. Keep these objects and
// the doors on the facade side of the closed building footprint.
export function display(k:Yard,m:Enamel,i:number,f:Face,u:number,w:number) {
  const {green,red,white,charcoal,silver,warm}=m;
  const {box}=k;
  box(warm,u,2.272,.073,w-.197,.043,.083,f);
  box(silver,u,2.326,.076,w-.152,.048,.111,f);
  const colours=[white,green,red,green,silver,red,white];
  const left=u-(w-.236)/2,right=u+(w-.236)/2;
  for(let j=0;j<3;j++) {
    const h=1.182+.308*j;
    sheet(white,f,h,h+.039,left,right,.117);
    sheet(charcoal,f,h-.034,h,left,right,.109);
    const n=j===2?9:12;
    for(let t=0;t<n;t++) {
      const d=(right-left)/n,a=left+d*(t+.5);
      const tall=.172+.021*((i+j+t)%4),paint=colours[(i+2*j+Math.floor(t/2))%colours.length];
      sheet(paint,f,h+.045,h+tall,a-d*.392,a+d*.392,.078);
      sheet(white,f,h+tall,h+tall+.035,a-d*.196,a+d*.196,.079);
      if(t%3===0)sheet(white,f,h+.088,h+.125,a-d*.385,a+d*.385,.087);
    }
  }
  if(i%3!==0)return;

  const c=i%2===0?red:green;
  box(white,u,1.723,.188,.786,.968,.04,f);
  sheet(c,f,1.31,2.163,u-.352,u+.352,.218);
  sheet(white,f,1.362,1.423,u-.198,u+.198,.224);
  if(i%2===0) {
    white.quad(f(u-.129,1.53,.226),f(u+.129,1.53,.226),f(u+.18,1.926,.226),f(u-.18,1.926,.226));
    sheet(white,f,1.953,2.013,u-.197,u+.197,.227);
    oval(green,f,u,1.751,.239,.161,.159);
  } else {
    white.triangle(f(u-.259,1.579,.226),f(u+.264,1.579,.226),f(u,2.061,.226));
    sheet(charcoal,f,1.56,1.793,u-.086,u+.086,.237);
    oval(red,f,u,1.86,.242,.092,.093);
  }
}
