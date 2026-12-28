import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { sides, pi, type Kit } from './space-shanghai-shangri-lobby-kit';
import { hallFloor as F, salonAxis as A } from './space-shanghai-shangri-lobby-plan';
import { boxwood, hydrangea, tableLamp } from './space-shanghai-shangri-lobby-flowers';
import { wingChair } from './space-shanghai-shangri-lobby-salon';

// Inlaid, flat inscriptions use only glyphs present in the city sign font.
function inlay(k: Kit, font: Font, text: string, x: number, y: number, z: number,
  h: number, width: number, mat = k.m.gold) {
  for (const c of text) if (!font.data.glyphs[c]) throw new Error('Missing River Wing glyph ' + c);
  const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),2);
  geo.computeBoundingBox();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  geo.center().scale(width/size.x,h/size.y,1);
  k.add(mat,geo,x,y,z);
}

function station(k: Kit, x: number,y: number,z: number) {
  const { m, box }=k;
  box(m.piano,x,y+.027,z,.318,.054,.174);
  box(m.bronze,x,y+.165,z,.065,.293,.072);
  box(m.piano,x,y+.303,z,.449,.298,.045,0,-.103);
  box(m.aqua,x,y+.306,z+.031,.412,.254,.015,0,-.103);
  box(m.linen,x-.058,y+.337,z+.048,.219,.027,.011);
  box(m.satin,x-.073,y+.293,z+.041,.196,.018,.013);
  box(m.piano,x+.28,y+.051,z+.201,.126,.074,.183,0,.172);
  box(m.olive,x+.28,y+.098,z+.181,.096,.016,.103,0,.172);
  box(m.walnut,x-.469,y+.009,z+.125,.31,.019,.23);
  box(m.satin,x-.479,y+.024,z+.14,.276,.011,.173);
  box(m.gold,x-.298,y+.007,z+.138,.014,.014,.186);
}

function reception(k: Kit, font: Font) {
  const { box, m } = k;
  box(m.walnut,9.491,2.778,23.902,19.066,4.919,.308);
  box(m.shale,9.491,.51,24.134,19.062,.401,.224);
  for(let j=0;j<8;j++) {
    const x=1.153+2.381*j;
    box(m.gold,x,4.929,24.128,2.222,.162,.154);
    if (j!==3 && j!==4) {
      box(m.bronze,x,2.773,24.175,1.175,3.686,.159);
      box(m.shale,x,2.76,24.251,1.029,3.553,.045);
      box(m.glow,x,4.438,24.277,.948,.074,.147);
      box(m.maple,x,1.521,24.454,.96,.077,.381);
      k.turn(m.satin,x,1.562,24.405,[[.156,0],[.141,.152],[.222,.824],[.209,1.117],
        [.113,1.42],[.121,1.639],[.16,1.718]],1,11);
      k.disc(m.gold,x,3.29,24.405,.163,.021,12);
    }
    for(const s of sides) {
      box(m.bronze,x+s*1.099,2.749,24.214,.134,4.94,.22);
      box(m.glow,x+s*1.106,2.732,24.328,.038,4.418,.017);
    }
  }
  box(m.bronze,9.487,3.178,24.256,4.221,2.084,.226);
  box(m.walnut,9.487,3.176,24.386,4.117,1.982,.04);
  inlay(k,font,'浦江楼',9.487,3.441,24.422,.618,2.493);
  inlay(k,font,'RIVER WING',9.487,2.776,24.422,.264,2.781);
  function desk(w:number, n:number) {
    box(m.shale,0,F+.134,0,w-.139,.269,.76);
    box(m.maple,0,F+.619,0,w,.916,.83);
    box(m.walnut,0,F+.619,.426,w,.9,.047);
    box(m.gold,0,F+.989,.451,w,.111,.032);
    box(m.glow,0,F+.18,.457,w,.039,.023);
    box(m.shale,0,F+1.105,0,w+.024,.115,.973);
    for(let i=0;i<n;i++) {
      const u=w*((i+.5)/n-.5);
      box(m.maple,u,F+.58,.463,w/n-.039,.715,.069);
      box(m.gold,u,F+.936,.499,w/n-.038,.021,.023);
    }
  }
  const cx=9.491;
  k.place(cx,0,26.769,0,()=>{
    desk(12.787,16);
    for (const x of [-5.019,-2.719,2.719,5.019]) station(k,x,F+1.163,.023);
    for (const s of sides) {
      tableLamp(k,s*1.307,F+1.163,-.024);
      box(m.bronze,1.706*s,F+.377,-1.724,.064,.758,.073);
      box(m.bronze,1.706*s,F+.02,-1.724,.466,.04,.322);
      box(m.walnut,1.706*s,F+.765,-1.724,.587,.122,.447);
    }
    box(m.bronze,0,F+1.336,.276,1.704,.349,.097);
    inlay(k,font,'前台',-.539,F+1.331,.338,.161,.412,m.linen);
    inlay(k,font,'RECEPTION',.245,F+1.331,.338,.096,.954,m.linen);
  });
  for (const s of sides) {
    k.place(cx+s*7.551,0,26.337,-s*.356,()=>desk(2.527,3));
    boxwood(k,9.44+s*9.492,F,26.276,.659);
  }
  k.foot(cx,26.769,9.518,.887,.49);
  for (const x of [2.063,16.881]) {
    box(m.jade,x,2.737,29.36,.914,4.92,.926);
    box(m.shell,x,4.918,29.36,1.039,.298,1.047);
    box(m.shale,x,.516,29.36,1.037,.418,1.06);
    box(m.bronze,x,2.614,29.859,.486,1.651,.096);
    box(m.glow,x,2.601,29.942,.202,1.339,.101);
    k.foot(x,29.36,.933);
  }
}

function cakeBar(k:Kit) {
  const { m, box, disc }=k;
  k.place(6.34,0,57.602,pi,()=>{
    box(m.jade,0,2.865,-2.312,15.138,5.194,.295);
    box(m.walnut,0,2.61,-2.018,13.922,4.582,.397);
    box(m.gold,0,4.939,-1.838,14.078,.068,.368);
    box(m.glow,0,4.884,-1.828,13.978,.056,.347);
    box(m.shell,0,F+.595,-1.625,13.697,1.165,.778);
    box(m.shale,0,F+1.227,-1.597,13.861,.098,.922);
    for(const s of sides) {
      const x=4.69*s;
      box(m.maple,x,3.032,-1.758,3.53,2.881,.144);
      for (let j=0; j<3; ++j) {
        const y=1.723+.798*j;
        box(m.walnut,x,y,-1.477,3.633,.075,.568);
        box(m.glow,x,y-.041,-1.208,3.609,.031,.029);
        for(let i=0; i<6; ++i) {
          const c=x+(i-2.5)*.491,h=.363+.104*((i+2*j)%3);
          const mat=[m.olive,m.satin,m.bronze,m.leaf,m.aqua,m.cabernet][(i+j)%6];
          disc(mat,c,y+.038+h*.341,-1.396,.088,h*.682,7,.937);
          disc(mat,c,y+.038+h*.832,-1.396,.051,h*.343,6,.697);
          box(m.linen,c,y+.073+h*.222,-1.319,.101,.134,.029);
        }
      }
    }
    box(m.inkWash,0,3.103,-1.763,5.3,2.552,.17);
    for (let j=0;j<5;j++) box(m.gold,-2.472+1.236*j,3.11,-1.643,.039,2.605,.068);
    for (const s of sides) {
      box(m.bronze,0,3.103+s*1.28,-1.607,5.357,.066,.173);
      box(m.silver,1.191*s,1.972,-1.481,1.469,.789,.694);
      box(m.piano,1.191*s,1.624,-1.024,1.403,.093,.46);
      box(m.piano,1.191*s,2.027,-1.091,1.436,.592,.107);
      for (const a of sides) {
        box(m.gold,1.191*s+a*.272,2.089,-1.018,.113,.212,.119);
        disc(m.satin,1.191*s+a*.272,1.741,-.992,.097,.143,9,1.085);
      }
    }
    const w=10.95;
    box(m.bronze,0,F+.153,0,w-.182,.286,.931);
    box(m.maple,0,F+.604,0,w,.893,1.013);
    box(m.glow,0,F+.941,.52,w,.057,.037);
    box(m.shale,0,F+1.079,0,w+.195,.118,1.199);
    for(let i=0;i<23;i++) box(m.walnut,(i-11)*.468,F+.563,.519,.039,.799,.048);
    box(m.walnut,0,F+1.854,0,4.036,.077,.963);
    box(m.gold,0,F+1.486,0,3.991,.032,.908);
    box(m.glow,0,F+1.794,-.328,3.938,.052,.159);
    k.pane(0,F+1.484,.455,4.008,.729);
    for(const s of sides) {
      k.place(s*1.999,0,0,pi/2,()=>k.pane(0,F+1.482,0,.928,.721));
      for(const b of sides) box(m.gold,s*1.997,F+1.48,b*.452,.039,.763,.039);
    }
    for(let i=0;i<9;i++) for(let j=0;j<2;j++) {
      const x=(i-4)*.421,y=F+(j?1.497:1.133);
      disc(m.satin,x,y+.013,.061,.161,.018,9);
      const colour=[m.cabernet,m.linen,m.ochre,m.olive,m.petal][(i+3*j)%5];
      if(j) disc(colour,x,y+.086,.061,.123,.136,10);
      else box(colour,x,y+.078,.063,.228,.126,.173);
      disc(m.satin,x,y+.148,.062,.103,.027,7,.662);
      k.add(m.garnet,new THREE.IcosahedronGeometry(.043),x,y+.182,.07);
    }
    station(k,3.98,F+1.139,0);
    tableLamp(k,-4.603,F+1.142,.142);
    for (const s of sides) for (let i=0;i<2;i++) {
      const x=s*(3.129+i*1.433),z=1.484;
      disc(m.bronze,x,F+.042,z,.219,.084,10);
      disc(m.gold,x,F+.39,z,.063,.753,9,.81);
      disc(m.cabernet,x,F+.789,z,.253,.094,12);
      k.ring(m.gold,x,F+.272,z,.179,.016,.179,false,10);
      box(m.gold,x,F+.272,z,.357,.021,.019);
      box(m.gold,x,F+.272,z,.02,.022,.357);
    }
  });
  k.foot(6.34,57.602,6.33,.937,.642);
}

function lift(k: Kit, x: number) {
  const { m,box }=k;
  k.place(x,0,65.478,pi,()=>{
    box(m.walnut,0,2.426,.125,3.986,4.24,.231);
    box(m.shale,0,1.945,.292,2.401,3.277,.168);
    for (const s of sides) {
      box(m.bronze,.537*s,1.886,.406,1.055,3.151,.143);
      box(m.gold,.979*s,1.886,.491,.034,3.129,.047);
      box(m.gold,1.233*s,1.966,.401,.057,3.344,.089);
      box(m.glow,1.708*s,2.649,.269,.089,3.348,.103);
    }
    box(m.gold,0,3.647,.376,2.527,.068,.092);
    box(m.piano,0,3.937,.291,.874,.257,.128);
    box(m.glow,0,3.933,.364,.047,.144,.018);
    box(m.bronze,1.421,1.481,.306,.173,.398,.056);
    box(m.wick,1.42,1.548,.346,.059,.052,.031);
  });
}

function luggage(k: Kit) {
  const {m,box,line}=k;
  k.place(19.874,F,36.59,-.918,()=>{
    box(m.bronze,0,.198,0,1.357,.107,.711);
    box(m.cabernet,0,.28,0,1.331,.058,.684);
    for (const s of sides) {
      for (const t of sides) {
        k.add(m.piano,new THREE.CylinderGeometry(.095,.095,.056,10).rotateX(pi/2),s*.531,.098,t*.279);
        line(m.gold,[s*.611,.242,t*.303],[s*.586,1.587,t*.26],.039);
      }
      k.tube(m.gold,[[-.586,1.575,s*.26],[-.462,1.91,s*.184],[0,2.023,s*.065],
        [.462,1.91,s*.184],[.586,1.575,s*.26]],.026,12);
      line(m.gold,[s*.575,1.577,.262],[s*.575,1.577,-.262],.039);
      const h=s<0?.784:.618,x=s*.267;
      box(s<0?m.walnut:m.olive,x,.31+.5*h,.018,.5,h,.398,.064);
      for(const t of sides) {
        box(m.maple,x+t*.136,.306+.5*h,.018,.043,h+.009,.409);
        line(m.gold,[x+t*.102,.302+h,0],[x+t*.102,.427+h,0],.017);
      }
      box(m.walnut,x,.431+h,0,.247,.03,.037);
    }
    line(m.gold,[0,2.023,-.075],[0,2.023,.075],.041);
    k.ball(m.gold,0,2.084,0,.067,.07,.067,7);
    line(m.gold,[0,1.912,-.199],[0,1.912,.199],.031);
  });
  k.foot(19.874,36.59,.968);
}

export function service(k: Kit, font: Font) {
  const { m, box, disc } = k;
  reception(k,font);
  cakeBar(k);
  luggage(k);
  for(const x of [2.836,8.571,14.306]) lift(k,x);
  boxwood(k,20.14,F,31.67,.749);
  boxwood(k,20.43,F,60.29,.698);
  boxwood(k,18.12,F,64.416,.684);
  for(const x of [1.45,6.88,11.97]) {
    k.place(x,0,60.031,0,()=>{
      box(m.walnut,0,2.553,0,4.623,4.498,.326);
      box(m.inkWash,0,2.415,.224,3.379,2.719,.139);
      box(m.glow,0,3.856,.235,3.511,.089,.155);
      for (const s of sides) box(m.gold,s*1.732,2.415,.219,.084,2.792,.121);
    });
  }
  // The floral table sits on the rose of the lower lobby. Visitors can
  // pass on both sides between the reception, entrance and tea platform.
  disc(m.bronze,8.33,F+.095,A,.916,.193,18,.816);
  disc(m.maple,8.33,F+.581,A,.612,.821,18,.773);
  disc(m.gold,8.33,F+.952,A,1.042,.091,18,1.094);
  disc(m.shale,8.33,F+1.055,A,1.166,.131,22);
  hydrangea(k,8.33,F+1.121,A,.97,4);
  k.foot(8.33,A,1.527,1.527,.844);
  // A printed menu in a bronze frame beside the lounge steps.
  k.place(1.139,0,A+3.774,-1.77,()=>{
    box(m.bronze,0,F+.031,0,.651,.063,.436);
    box(m.bronze,0,F+.419,0,.071,.776,.081);
    box(m.gold,0,F+1.065,0,.751,.966,.123);
    box(m.linen,0,F+1.068,.076,.69,.899,.046);
    inlay(k,font,'LOBBY LOUNGE',0,F+1.364,.107,.044,.536,m.shale);
    box(m.inkWash,0,F+1.091,.109,.493,.279,.014);
    for(let j=0;j<4;j++) box(m.bronze,0,F+.891-j*.047,.111,.419-j*.057,.013,.011);
  });
  for(const z of [32.838,54.249]) {
    box(m.river,17.544,F+.012,z,4.18,.024,3.251);
    for (const s of sides) wingChair(k,17.521+s*1.269,F+.024,z,s*pi/2,m.linen,m.olive,1.16);
    disc(m.bronze,17.521,F+.34,z,.151,.631,9,.819);
    disc(m.jade,17.521,F+.681,z,.427,.087,14);
    tableLamp(k,17.521,F+.729,z);
  }
}
